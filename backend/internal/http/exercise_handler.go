package http

import (
	"fmt"
	"math/rand"
	"net/http"
	"regexp"
	"strconv"
	"strings"

	db "gym-app-backend/internal/db"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"
)

type ExerciseHandler struct {
	Queries *db.Queries
}

type ExerciseListResponse struct {
	Data []ExerciseListItem `json:"data"`
	Meta ExerciseMeta       `json:"meta"`
}

type ExerciseMeta struct {
	Page  int32 `json:"page"`
	Limit int32 `json:"limit"`
	Total int32 `json:"total"`
}

type ExerciseListItem struct {
	ID              string              `json:"id"`
	Slug            string              `json:"slug"`
	Name            string              `json:"name"`
	Difficulty      string              `json:"difficulty"`
	MovementPattern string              `json:"movement_pattern"`
	PrimaryMuscles  []ExerciseMuscleInfo `json:"primary_muscles"`
	Equipment       []ExerciseEquipment `json:"equipment"`
	ThumbnailURL    string              `json:"thumbnail_url"`
}

type ExerciseDetailResponse struct {
	ID              string               `json:"id"`
	Slug            string               `json:"slug"`
	Name            string               `json:"name"`
	Description     string               `json:"description"`
	Difficulty      string               `json:"difficulty"`
	MovementPattern string               `json:"movement_pattern"`
	MediaURL        string               `json:"media_url"`
	PrimaryMuscles  []ExerciseMuscleInfo  `json:"primary_muscles"`
	SecondaryMuscles []ExerciseMuscleInfo `json:"secondary_muscles"`
	Equipment       []ExerciseEquipment   `json:"equipment"`
	FormCues        []string             `json:"form_cues"`
	CommonMistakes  []string             `json:"common_mistakes"`
	Variations      []ExerciseVariation   `json:"variations"`
}

type ExerciseMuscleInfo struct {
	Name  string `json:"name"`
	Slug  string `json:"slug"`
	Group string `json:"group"`
}

type ExerciseEquipment struct {
	Name string `json:"name"`
	Slug string `json:"slug"`
}

type ExerciseVariation struct {
	Slug          string `json:"slug"`
	Name          string `json:"name"`
	VariationType string `json:"variation_type"`
	Difficulty    string `json:"difficulty"`
}

func RegisterExerciseRoutes(app fiber.Router, h *ExerciseHandler) {
	exercises := app.Group("/exercises")
	exercises.Get("", h.ListExercises)
	exercises.Get("/:slug", h.GetExercise)
	exercises.Post("", h.CreateExercise)
	exercises.Put("/:slug", h.UpdateExercise)
	exercises.Delete("/:slug", h.DeleteExercise)
}

func NewExerciseHandler(q *db.Queries) *ExerciseHandler {
	return &ExerciseHandler{Queries: q}
}

func (h *ExerciseHandler) ListExercises(c *fiber.Ctx) error {
	userID, _ := CurrentUserID(c)

	if c.Query("created_by_me") == "true" {
		rows, err := h.Queries.ListUserExercises(c.UserContext(), userID)
		if err != nil {
			return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": fiber.Map{"code": "INTERNAL_ERROR", "message": "unable to load your exercises"}})
		}
		items := make([]ExerciseListItem, 0, len(rows))
		for _, row := range rows {
			muscles, err := h.Queries.GetExercisePrimaryMuscles(c.UserContext(), row.Slug)
			if err != nil {
				muscles = []*db.Muscle{}
			}
			equip, err := h.Queries.GetExerciseEquipment(c.UserContext(), row.Slug)
			if err != nil {
				equip = []*db.Equipment{}
			}
			items = append(items, ExerciseListItem{
				ID:              uuidString(row.ID),
				Slug:            row.Slug,
				Name:            row.Name,
				Difficulty:      string(row.Difficulty),
				MovementPattern: string(row.MovementPattern),
				PrimaryMuscles:  mapMuscles(muscles),
				Equipment:       mapEquipment(equip),
				ThumbnailURL:    textOrEmpty(row.MediaUrl),
			})
		}
		return c.JSON(ExerciseListResponse{Data: items, Meta: ExerciseMeta{Page: 1, Limit: int32(len(items)), Total: int32(len(items))}})
	}

	page := parseInt32Query(c.Query("page"), 1)
	limit := parseInt32Query(c.Query("limit"), 20)
	if limit > 50 {
		limit = 50
	}
	if page < 1 {
		page = 1
	}

	params := db.ListExercisesByFiltersParams{
		Search:     pgtype.Text{},
		Difficulty: db.NullDifficultyLevel{},
		Pattern:    db.NullMovementPattern{},
		Muscle:     pgtype.Text{},
		Equipment:  pgtype.Text{},
		PageOffset: (page - 1) * limit,
		PageLimit:  limit,
	}

	if value := strings.TrimSpace(c.Query("search")); value != "" {
		params.Search = pgtype.Text{String: value, Valid: true}
	}
	if value := strings.TrimSpace(c.Query("difficulty")); value != "" {
		params.Difficulty = db.NullDifficultyLevel{DifficultyLevel: db.DifficultyLevel(value), Valid: true}
	}
	if value := strings.TrimSpace(c.Query("pattern")); value != "" {
		params.Pattern = db.NullMovementPattern{MovementPattern: db.MovementPattern(value), Valid: true}
	}
	if value := strings.TrimSpace(c.Query("muscle")); value != "" {
		params.Muscle = pgtype.Text{String: value, Valid: true}
	}
	if value := strings.TrimSpace(c.Query("equipment")); value != "" {
		params.Equipment = pgtype.Text{String: value, Valid: true}
	}

	rows, err := h.Queries.ListExercisesByFilters(c.UserContext(), params)
	if err != nil {
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": fiber.Map{"code": "INTERNAL_ERROR", "message": "unable to load exercises"}})
	}

	items := make([]ExerciseListItem, 0, len(rows))
	for _, row := range rows {
		muscles, err := h.Queries.GetExercisePrimaryMuscles(c.UserContext(), row.Slug)
		if err != nil {
			muscles = []*db.Muscle{}
		}
		equip, err := h.Queries.GetExerciseEquipment(c.UserContext(), row.Slug)
		if err != nil {
			equip = []*db.Equipment{}
		}
		items = append(items, ExerciseListItem{
			ID:              uuidString(row.ID),
			Slug:            row.Slug,
			Name:            row.Name,
			Difficulty:      string(row.Difficulty),
			MovementPattern: string(row.MovementPattern),
			PrimaryMuscles:  mapMuscles(muscles),
			Equipment:       mapEquipment(equip),
			ThumbnailURL:    textOrEmpty(row.MediaUrl),
		})
	}

	return c.JSON(ExerciseListResponse{Data: items, Meta: ExerciseMeta{Page: page, Limit: limit, Total: int32(len(items))}})
}

func (h *ExerciseHandler) GetExercise(c *fiber.Ctx) error {
	slug := strings.TrimSpace(c.Params("slug"))
	if slug == "" {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": fiber.Map{"code": "BAD_REQUEST", "message": "missing exercise slug"}})
	}

	exercise, err := h.Queries.GetExerciseBySlug(c.UserContext(), slug)
	if err != nil {
		return c.Status(http.StatusNotFound).JSON(fiber.Map{"error": fiber.Map{"code": "EXERCISE_NOT_FOUND", "message": "exercise not found"}})
	}

	primaryMuscles, err := h.Queries.GetExercisePrimaryMuscles(c.UserContext(), slug)
	if err != nil {
		primaryMuscles = []*db.Muscle{}
	}
	secondaryMuscles, err := h.Queries.GetExerciseSecondaryMuscles(c.UserContext(), slug)
	if err != nil {
		secondaryMuscles = []*db.Muscle{}
	}
	equipment, err := h.Queries.GetExerciseEquipment(c.UserContext(), slug)
	if err != nil {
		equipment = []*db.Equipment{}
	}
	variations, err := h.Queries.GetExerciseVariations(c.UserContext(), slug)
	if err != nil {
		variations = []*db.GetExerciseVariationsRow{}
	}

	response := ExerciseDetailResponse{
		ID:               uuidString(exercise.ID),
		Slug:             exercise.Slug,
		Name:             exercise.Name,
		Description:      textOrEmpty(exercise.Description),
		Difficulty:       string(exercise.Difficulty),
		MovementPattern:  string(exercise.MovementPattern),
		MediaURL:         textOrEmpty(exercise.MediaUrl),
		PrimaryMuscles:   mapMuscles(primaryMuscles),
		SecondaryMuscles: mapMuscles(secondaryMuscles),
		Equipment:        mapEquipment(equipment),
		FormCues:         decodeStringSlice(exercise.FormCues),
		CommonMistakes:   decodeStringSlice(exercise.CommonMistakes),
		Variations:       mapVariations(variations),
	}

	return c.JSON(response)
}

type ExerciseCreateRequest struct {
	Name            string  `json:"name"`
	Description     *string `json:"description"`
	Difficulty      string  `json:"difficulty"`
	MovementPattern string  `json:"movement_pattern"`
	MediaURL        *string `json:"media_url"`
	Notes           *string `json:"notes"`
}

type ExerciseUpdateRequest struct {
	Name            *string `json:"name"`
	Description     *string `json:"description"`
	Difficulty      *string `json:"difficulty"`
	MovementPattern *string `json:"movement_pattern"`
	MediaURL        *string `json:"media_url"`
	Notes           *string `json:"notes"`
}

func (h *ExerciseHandler) CreateExercise(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	var req ExerciseCreateRequest
	if err := c.BodyParser(&req); err != nil {
		return badRequest("invalid request body")
	}

	req.Name = strings.TrimSpace(req.Name)
	if req.Name == "" {
		return badRequest("exercise name is required")
	}

	difficulty := db.DifficultyLevel(strings.ToLower(strings.TrimSpace(req.Difficulty)))
	if difficulty != db.DifficultyLevelBeginner && difficulty != db.DifficultyLevelIntermediate && difficulty != db.DifficultyLevelAdvanced {
		difficulty = db.DifficultyLevelBeginner
	}

	pattern := db.MovementPattern(strings.ToLower(strings.TrimSpace(req.MovementPattern)))
	if pattern != db.MovementPatternPush && pattern != db.MovementPatternPull && pattern != db.MovementPatternHinge &&
		pattern != db.MovementPatternSquat && pattern != db.MovementPatternCarry && pattern != db.MovementPatternCore {
		return badRequest("invalid movement_pattern")
	}

	slug := slugify(req.Name)

	exercise, err := h.Queries.CreateExercise(c.UserContext(), db.CreateExerciseParams{
		Slug:            slug,
		Name:            req.Name,
		Description:     textPtrToPg(req.Description),
		Difficulty:      difficulty,
		MovementPattern: pattern,
		MediaUrl:        textPtrToPg(req.MediaURL),
		Notes:           textPtrToPg(req.Notes),
		CreatedByUserID: userID,
	})
	if err != nil {
		if strings.Contains(err.Error(), "duplicate key") {
			slug = slug + "-" + fmt.Sprint(rand.Intn(99999))
			exercise, err = h.Queries.CreateExercise(c.UserContext(), db.CreateExerciseParams{
				Slug:            slug,
				Name:            req.Name,
				Description:     textPtrToPg(req.Description),
				Difficulty:      difficulty,
				MovementPattern: pattern,
				MediaUrl:        textPtrToPg(req.MediaURL),
				Notes:           textPtrToPg(req.Notes),
				CreatedByUserID: userID,
			})
			if err != nil {
				return internalError("unable to create exercise")
			}
		} else {
			return internalError("unable to create exercise")
		}
	}

	return c.Status(http.StatusCreated).JSON(fiber.Map{
		"data": fiber.Map{
			"id":               uuidString(exercise.ID),
			"slug":             exercise.Slug,
			"name":             exercise.Name,
			"description":      textOrEmpty(exercise.Description),
			"difficulty":       string(exercise.Difficulty),
			"movement_pattern": string(exercise.MovementPattern),
			"media_url":        textOrEmpty(exercise.MediaUrl),
			"notes":            textOrEmpty(exercise.Notes),
		},
	})
}

func (h *ExerciseHandler) UpdateExercise(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	slug := strings.TrimSpace(c.Params("slug"))
	if slug == "" {
		return badRequest("missing exercise slug")
	}

	var req ExerciseUpdateRequest
	if err := c.BodyParser(&req); err != nil {
		return badRequest("invalid request body")
	}

	params := db.UpdateExerciseParams{
		Slug:            slug,
		Name:            "",
		Description:     pgtype.Text{},
		Difficulty:      db.DifficultyLevelBeginner,
		MovementPattern: db.MovementPatternPush,
		MediaUrl:        pgtype.Text{},
		Notes:           pgtype.Text{},
		CreatedByUserID: userID,
	}

	if req.Name != nil {
		params.Name = strings.TrimSpace(*req.Name)
	}
	if req.Difficulty != nil {
		params.Difficulty = db.DifficultyLevel(strings.ToLower(strings.TrimSpace(*req.Difficulty)))
	}
	if req.MovementPattern != nil {
		params.MovementPattern = db.MovementPattern(strings.ToLower(strings.TrimSpace(*req.MovementPattern)))
	}
	params.Description = textPtrToPg(req.Description)
	params.MediaUrl = textPtrToPg(req.MediaURL)
	params.Notes = textPtrToPg(req.Notes)

	updated, err := h.Queries.UpdateExercise(c.UserContext(), params)
	if err != nil {
		return notFound("exercise not found or not owned by you")
	}

	return c.JSON(fiber.Map{
		"data": fiber.Map{
			"id":               uuidString(updated.ID),
			"slug":             updated.Slug,
			"name":             updated.Name,
			"description":      textOrEmpty(updated.Description),
			"difficulty":       string(updated.Difficulty),
			"movement_pattern": string(updated.MovementPattern),
			"media_url":        textOrEmpty(updated.MediaUrl),
			"notes":            textOrEmpty(updated.Notes),
		},
	})
}

func (h *ExerciseHandler) DeleteExercise(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	slug := strings.TrimSpace(c.Params("slug"))
	if slug == "" {
		return badRequest("missing exercise slug")
	}

	rows, err := h.Queries.DeleteExercise(c.UserContext(), db.DeleteExerciseParams{
		Slug:            slug,
		CreatedByUserID: userID,
	})
	if err != nil {
		return internalError("unable to delete exercise")
	}
	if rows == 0 {
		return notFound("exercise not found or not owned by you")
	}

	return c.SendStatus(http.StatusNoContent)
}

func slugify(name string) string {
	re := regexp.MustCompile(`[^a-z0-9]+`)
	slug := re.ReplaceAllString(strings.ToLower(name), "-")
	slug = strings.Trim(slug, "-")
	if slug == "" {
		slug = "exercise"
	}
	return slug
}

func mapMuscles(muscles []*db.Muscle) []ExerciseMuscleInfo {
	items := make([]ExerciseMuscleInfo, 0, len(muscles))
	for _, muscle := range muscles {
		items = append(items, ExerciseMuscleInfo{Name: muscle.Name, Slug: muscle.Slug, Group: string(muscle.Group)})
	}
	return items
}

func mapEquipment(items []*db.Equipment) []ExerciseEquipment {
	result := make([]ExerciseEquipment, 0, len(items))
	for _, item := range items {
		result = append(result, ExerciseEquipment{Name: item.Name, Slug: item.Slug})
	}
	return result
}

func mapVariations(items []*db.GetExerciseVariationsRow) []ExerciseVariation {
	result := make([]ExerciseVariation, 0, len(items))
	for _, item := range items {
		result = append(result, ExerciseVariation{Slug: item.Slug, Name: item.Name, VariationType: string(item.VariationType), Difficulty: string(item.Difficulty)})
	}
	return result
}

func parseInt32Query(value string, fallback int32) int32 {
	if strings.TrimSpace(value) == "" {
		return fallback
	}
	parsed, err := strconv.ParseInt(value, 10, 32)
	if err != nil {
		return fallback
	}
	return int32(parsed)
}

func textOrEmpty(value pgtype.Text) string {
	if !value.Valid {
		return ""
	}
	return value.String
}
