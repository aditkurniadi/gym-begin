package http

import (
	"net/http"
	"strings"
	"time"

	db "gym-app-backend/internal/db"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"
)

type NutritionHandler struct {
	Queries *db.Queries
}

type NutritionSearchResponse struct {
	Data []FoodItemResponse `json:"data"`
	Meta NutritionMeta      `json:"meta"`
}

type NutritionMeta struct {
	Page  int32 `json:"page"`
	Limit int32 `json:"limit"`
	Total int32 `json:"total"`
}

type FoodItemRequest struct {
	ExternalID   *string  `json:"external_id"`
	Name         string   `json:"name"`
	Brand        *string  `json:"brand"`
	ServingSizeG float64  `json:"serving_size_g"`
	ProteinG     float64  `json:"protein_g"`
	CarbsG       float64  `json:"carbs_g"`
	FatG         float64  `json:"fat_g"`
	Calories     float64  `json:"calories"`
}

type FoodLogRequest struct {
	FoodItemID *string         `json:"food_item_id"`
	FoodItem   *FoodItemRequest `json:"food_item"`
	LoggedDate *string         `json:"logged_date"`
	MealType   string          `json:"meal_type"`
	Servings   float64         `json:"servings"`
	Notes      *string         `json:"notes"`
}

type FoodLogResponse struct {
	ID          string          `json:"id"`
	FoodItem    FoodItemResponse `json:"food_item"`
	LoggedDate  string          `json:"logged_date"`
	MealType    string          `json:"meal_type"`
	Servings    float64         `json:"servings"`
	Notes       string          `json:"notes,omitempty"`
	CreatedAt   string          `json:"created_at"`
}

type FoodSummaryResponse struct {
	Date                string  `json:"date"`
	TotalProteinG       float64 `json:"total_protein_g"`
	TotalCalories       float64 `json:"total_calories"`
	TotalCarbsG         float64 `json:"total_carbs_g"`
	TotalFatG           float64 `json:"total_fat_g"`
	HighProteinServings float64 `json:"high_protein_servings"`
}

type FoodItemResponse struct {
	ID              string  `json:"id"`
	ExternalID      string  `json:"external_id,omitempty"`
	Name            string  `json:"name"`
	Brand           string  `json:"brand,omitempty"`
	ServingSizeG    float64 `json:"serving_size_g"`
	ProteinG        float64 `json:"protein_g"`
	CarbsG          float64 `json:"carbs_g"`
	FatG            float64 `json:"fat_g"`
	Calories        float64 `json:"calories"`
	IsHighProtein   bool    `json:"is_high_protein"`
}

func RegisterNutritionRoutes(app fiber.Router, h *NutritionHandler) {
	nutrition := app.Group("/nutrition")
	nutrition.Get("/foods", h.SearchFoods)
	nutrition.Post("/logs", h.CreateFoodLog)
	nutrition.Get("/summary", h.GetSummary)
	nutrition.Get("/logs", h.ListFoodLogs)
	nutrition.Get("/recent", h.GetRecentFoods)
	nutrition.Patch("/logs/:food_log_id", RequireOwnership(h.foodLogOwnerResolver("food_log_id")), h.UpdateFoodLog)
	nutrition.Delete("/logs/:food_log_id", RequireOwnership(h.foodLogOwnerResolver("food_log_id")), h.DeleteFoodLog)
}

func NewNutritionHandler(q *db.Queries) *NutritionHandler {
	return &NutritionHandler{Queries: q}
}

func (h *NutritionHandler) SearchFoods(c *fiber.Ctx) error {
	page := parseInt32Query(c.Query("page"), 1)
	limit := parseInt32Query(c.Query("limit"), 20)
	if limit > 50 {
		limit = 50
	}
	if page < 1 {
		page = 1
	}

	params := db.SearchFoodItemsParams{
		Search:      pgtype.Text{},
		HighProtein: pgtype.Bool{},
		PageOffset:  (page - 1) * limit,
		PageLimit:   limit,
	}
	if value := strings.TrimSpace(c.Query("search")); value != "" {
		params.Search = pgtype.Text{String: value, Valid: true}
	}
	if value, ok := boolParam(c.Query("high_protein")); ok {
		params.HighProtein = value
	}

	rows, err := h.Queries.SearchFoodItems(c.UserContext(), params)
	if err != nil {
		return internalError("unable to search food items")
	}

	items := make([]FoodItemResponse, 0, len(rows))
	for _, row := range rows {
		items = append(items, mapFoodItem(row))
	}

	return c.JSON(NutritionSearchResponse{Data: items, Meta: NutritionMeta{Page: page, Limit: limit, Total: int32(len(items))}})
}

func (h *NutritionHandler) CreateFoodLog(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	var req FoodLogRequest
	if err := c.BodyParser(&req); err != nil {
		return badRequest("invalid request body")
	}

	loggedDate := dateFromTime(time.Now())
	if req.LoggedDate != nil && strings.TrimSpace(*req.LoggedDate) != "" {
		parsed, parseErr := time.Parse("2006-01-02", *req.LoggedDate)
		if parseErr != nil {
			return badRequest("invalid logged_date")
		}
		loggedDate = dateFromTime(parsed.UTC())
	}

	mealType, ok := parseMealType(req.MealType)
	if !ok {
		return badRequest("invalid meal_type")
	}

	var foodItem *db.FoodItem
	if req.FoodItemID != nil && strings.TrimSpace(*req.FoodItemID) != "" {
		foodItemID, parseErr := uuidFromString(*req.FoodItemID)
		if parseErr != nil {
			return badRequest("invalid food item id")
		}
		foodItem, err = h.Queries.GetFoodItemByID(c.UserContext(), foodItemID)
		if err != nil {
			return notFound("food item not found")
		}
	} else if req.FoodItem != nil {
		foodItem, err = h.Queries.CreateFoodItem(c.UserContext(), db.CreateFoodItemParams{
			ExternalID:      textPtrToPg(req.FoodItem.ExternalID),
			Name:            req.FoodItem.Name,
			Brand:           textPtrToPg(req.FoodItem.Brand),
			ServingSizeG:    numericFromFloat64(req.FoodItem.ServingSizeG),
			ProteinG:        numericFromFloat64(req.FoodItem.ProteinG),
			CarbsG:          numericFromFloat64(req.FoodItem.CarbsG),
			FatG:            numericFromFloat64(req.FoodItem.FatG),
			Calories:        numericFromFloat64(req.FoodItem.Calories),
			CreatedByUserID: userID,
		})
		if err != nil {
			return internalError("unable to create food item")
		}
	} else {
		return badRequest("food_item_id or food_item is required")
	}

	logRow, err := h.Queries.CreateFoodLog(c.UserContext(), db.CreateFoodLogParams{
		UserID:     userID,
		FoodItemID: foodItem.ID,
		LoggedDate: loggedDate,
		MealType:   mealType,
		Servings:   numericFromFloat64(req.Servings),
		Notes:      textPtrToPg(req.Notes),
	})
	if err != nil {
		return internalError("unable to create food log")
	}

	return c.Status(http.StatusCreated).JSON(FoodLogResponse{
		ID:         uuidString(logRow.ID),
		FoodItem:   mapFoodItem(foodItem),
		LoggedDate: logRow.LoggedDate.Time.Format("2006-01-02"),
		MealType:   string(logRow.MealType),
		Servings:   interfaceToFloat64(logRow.Servings),
		Notes:      textOrEmpty(logRow.Notes),
		CreatedAt:  timestamptzString(logRow.CreatedAt),
	})
}

func (h *NutritionHandler) GetSummary(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	loggedDate := dateFromTime(time.Now())
	if value := strings.TrimSpace(c.Query("date")); value != "" {
		parsed, parseErr := time.Parse("2006-01-02", value)
		if parseErr != nil {
			return badRequest("invalid date")
		}
		loggedDate = dateFromTime(parsed.UTC())
	}

	summary, err := h.Queries.GetFoodSummaryForDate(c.UserContext(), db.GetFoodSummaryForDateParams{UserID: userID, LoggedDate: loggedDate})
	if err != nil {
		return internalError("unable to load summary")
	}

	return c.JSON(FoodSummaryResponse{
		Date:                loggedDate.Time.Format("2006-01-02"),
		TotalProteinG:       interfaceToFloat64(summary.TotalProteinG),
		TotalCalories:       interfaceToFloat64(summary.TotalCalories),
		TotalCarbsG:         interfaceToFloat64(summary.TotalCarbsG),
		TotalFatG:           interfaceToFloat64(summary.TotalFatG),
		HighProteinServings: interfaceToFloat64(summary.HighProteinServings),
	})
}

func (h *NutritionHandler) ListFoodLogs(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	loggedDate := dateFromTime(time.Now())
	if value := strings.TrimSpace(c.Query("date")); value != "" {
		parsed, parseErr := time.Parse("2006-01-02", value)
		if parseErr != nil {
			return badRequest("invalid date")
		}
		loggedDate = dateFromTime(parsed.UTC())
	}

	rows, err := h.Queries.ListFoodLogsForDate(c.UserContext(), db.ListFoodLogsForDateParams{UserID: userID, LoggedDate: loggedDate})
	if err != nil {
		return internalError("unable to load food logs")
	}

	type FoodLogEntry struct {
		ID        string          `json:"id"`
		FoodItem  FoodItemResponse `json:"food_item"`
		MealType  string          `json:"meal_type"`
		Servings  float64         `json:"servings"`
		LoggedAt  string          `json:"logged_at"`
	}

	type MealGroup struct {
		MealType string         `json:"meal_type"`
		Items    []FoodLogEntry `json:"items"`
		Calories float64        `json:"calories"`
		Protein  float64        `json:"protein_g"`
	}

	mealGroups := make(map[string]*MealGroup)
	for _, row := range rows {
		foodItem, _ := h.Queries.GetFoodItemByID(c.UserContext(), row.FoodItemID)
		mealType := string(row.MealType)

		entry := FoodLogEntry{
			ID:       uuidString(row.ID),
			FoodItem: mapFoodItem(foodItem),
			MealType: mealType,
			Servings: interfaceToFloat64(row.Servings),
			LoggedAt: timestamptzString(row.CreatedAt),
		}

		group, ok := mealGroups[mealType]
		if !ok {
			group = &MealGroup{MealType: mealType, Items: []FoodLogEntry{}}
			mealGroups[mealType] = group
		}
		group.Items = append(group.Items, entry)
		if foodItem != nil {
			group.Calories += interfaceToFloat64(foodItem.Calories) * entry.Servings
			group.Protein += interfaceToFloat64(foodItem.ProteinG) * entry.Servings
		}
	}

	mealOrder := []string{"breakfast", "lunch", "dinner", "snack"}
	groups := make([]*MealGroup, 0, len(mealOrder))
	for _, mt := range mealOrder {
		if g, ok := mealGroups[mt]; ok {
			groups = append(groups, g)
		}
	}

	return c.JSON(fiber.Map{"data": groups})
}

func (h *NutritionHandler) GetRecentFoods(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	rows, err := h.Queries.ListRecentFoodItems(c.UserContext(), db.ListRecentFoodItemsParams{UserID: userID, Limit: 10})
	if err != nil {
		return internalError("unable to load recent foods")
	}

	items := make([]FoodItemResponse, 0, len(rows))
	for _, row := range rows {
		items = append(items, mapFoodItem(row))
	}
	return c.JSON(fiber.Map{"data": items})
}

func (h *NutritionHandler) UpdateFoodLog(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	logID, err := uuidFromString(c.Params("food_log_id"))
	if err != nil {
		return badRequest("invalid food log id")
	}

	var req FoodLogRequest
	if err := c.BodyParser(&req); err != nil {
		return badRequest("invalid request body")
	}

	mealType, ok := parseMealType(req.MealType)
	if !ok {
		return badRequest("invalid meal_type")
	}

	var foodItemID pgtype.UUID
	if req.FoodItemID != nil && strings.TrimSpace(*req.FoodItemID) != "" {
		foodItemID, err = uuidFromString(*req.FoodItemID)
		if err != nil {
			return badRequest("invalid food item id")
		}
	} else if req.FoodItem != nil {
		foodItem, createErr := h.Queries.CreateFoodItem(c.UserContext(), db.CreateFoodItemParams{
			ExternalID:      textPtrToPg(req.FoodItem.ExternalID),
			Name:            req.FoodItem.Name,
			Brand:           textPtrToPg(req.FoodItem.Brand),
			ServingSizeG:    numericFromFloat64(req.FoodItem.ServingSizeG),
			ProteinG:        numericFromFloat64(req.FoodItem.ProteinG),
			CarbsG:          numericFromFloat64(req.FoodItem.CarbsG),
			FatG:            numericFromFloat64(req.FoodItem.FatG),
			Calories:        numericFromFloat64(req.FoodItem.Calories),
			CreatedByUserID: userID,
		})
		if createErr != nil {
			return internalError("unable to create food item")
		}
		foodItemID = foodItem.ID
	} else {
		return badRequest("food_item_id or food_item is required")
	}

	loggedDate := dateFromTime(time.Now())
	if req.LoggedDate != nil && strings.TrimSpace(*req.LoggedDate) != "" {
		parsed, parseErr := time.Parse("2006-01-02", *req.LoggedDate)
		if parseErr != nil {
			return badRequest("invalid logged_date")
		}
		loggedDate = dateFromTime(parsed.UTC())
	}

	updated, err := h.Queries.UpdateFoodLog(c.UserContext(), db.UpdateFoodLogParams{
		ID:         logID,
		UserID:     userID,
		FoodItemID: foodItemID,
		LoggedDate: loggedDate,
		MealType:   mealType,
		Servings:   numericFromFloat64(req.Servings),
		Notes:      textPtrToPg(req.Notes),
	})
	if err != nil {
		return internalError("unable to update food log")
	}

	foodItem, _ := h.Queries.GetFoodItemByID(c.UserContext(), foodItemID)
	return c.JSON(FoodLogResponse{
		ID:         uuidString(updated.ID),
		FoodItem:   mapFoodItem(foodItem),
		LoggedDate: updated.LoggedDate.Time.Format("2006-01-02"),
		MealType:   string(updated.MealType),
		Servings:   interfaceToFloat64(updated.Servings),
		Notes:      textOrEmpty(updated.Notes),
		CreatedAt:  timestamptzString(updated.CreatedAt),
	})
}

func (h *NutritionHandler) DeleteFoodLog(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	logID, err := uuidFromString(c.Params("food_log_id"))
	if err != nil {
		return badRequest("invalid food log id")
	}

	rows, err := h.Queries.DeleteFoodLog(c.UserContext(), db.DeleteFoodLogParams{ID: logID, UserID: userID})
	if err != nil {
		return internalError("unable to delete food log")
	}
	if rows == 0 {
		return notFound("food log not found")
	}
	return c.SendStatus(http.StatusNoContent)
}

func (h *NutritionHandler) foodLogOwnerResolver(paramName string) OwnershipResolver {
	return func(c *fiber.Ctx) (pgtype.UUID, error) {
		currentUserID, err := CurrentUserID(c)
		if err != nil {
			return pgtype.UUID{}, err
		}
		logID, err := uuidFromString(c.Params(paramName))
		if err != nil {
			return pgtype.UUID{}, err
		}
		row, err := h.Queries.GetFoodLogByID(c.UserContext(), db.GetFoodLogByIDParams{ID: logID, UserID: currentUserID})
		if err != nil {
			return pgtype.UUID{}, err
		}
		return row.UserID, nil
	}
}

func mapFoodItem(item *db.FoodItem) FoodItemResponse {
	if item == nil {
		return FoodItemResponse{}
	}
	return FoodItemResponse{
		ID:            uuidString(item.ID),
		ExternalID:    textOrEmpty(item.ExternalID),
		Name:          item.Name,
		Brand:         textOrEmpty(item.Brand),
		ServingSizeG:  interfaceToFloat64(item.ServingSizeG),
		ProteinG:      interfaceToFloat64(item.ProteinG),
		CarbsG:        interfaceToFloat64(item.CarbsG),
		FatG:          interfaceToFloat64(item.FatG),
		Calories:      interfaceToFloat64(item.Calories),
		IsHighProtein: item.IsHighProtein.Valid && item.IsHighProtein.Bool,
	}
}

func parseMealType(value string) (db.MealType, bool) {
	switch strings.ToLower(strings.TrimSpace(value)) {
	case "breakfast":
		return db.MealTypeBreakfast, true
	case "lunch":
		return db.MealTypeLunch, true
	case "dinner":
		return db.MealTypeDinner, true
	case "snack":
		return db.MealTypeSnack, true
	default:
		return "", false
	}
}

func textPtrToPg(value *string) pgtype.Text {
	if value == nil || strings.TrimSpace(*value) == "" {
		return pgtype.Text{}
	}
	return pgtype.Text{String: strings.TrimSpace(*value), Valid: true}
}

func derefString(value *string) string {
	if value == nil {
		return ""
	}
	return *value
}
