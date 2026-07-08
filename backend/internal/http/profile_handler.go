package http

import (
	"fmt"
	"net/http"
	"strconv"

	db "gym-app-backend/internal/db"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"
)

type ProfileHandler struct {
	Queries *db.Queries
}

type UpdateProfileRequest struct {
	DisplayName         *string `json:"display_name"`
	ExperienceLevel     *string `json:"experience_level"`
	Goal                *string `json:"goal"`
	BodyWeightKg        *float64 `json:"body_weight_kg"`
	ProteinTargetG      *int32  `json:"protein_target_g"`
	TrainingDaysPerWeek *int16  `json:"training_days_per_week"`
	OnboardingCompleted *bool   `json:"onboarding_completed"`
}

type ProfileResponse struct {
	UserID              string   `json:"user_id"`
	DisplayName         *string  `json:"display_name,omitempty"`
	ExperienceLevel     *string  `json:"experience_level,omitempty"`
	Goal                *string  `json:"goal,omitempty"`
	BodyWeightKg        *float64 `json:"body_weight_kg,omitempty"`
	ProteinTargetG      *int32   `json:"protein_target_g,omitempty"`
	TrainingDaysPerWeek *int16   `json:"training_days_per_week,omitempty"`
	OnboardingCompleted bool     `json:"onboarding_completed"`
	CreatedAt           string   `json:"created_at"`
	UpdatedAt           string   `json:"updated_at"`
}

func RegisterProfileRoutes(app fiber.Router, h *ProfileHandler) {
	profile := app.Group("/profile")
	profile.Get("", h.GetProfile)
	profile.Patch("", h.UpdateProfile)
}

func NewProfileHandler(q *db.Queries) *ProfileHandler {
	return &ProfileHandler{Queries: q}
}

func (h *ProfileHandler) GetProfile(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "UNAUTHORIZED", "message": err.Error()}})
	}

	profile, err := h.Queries.GetUserProfile(c.UserContext(), userID)
	if err != nil {
		return c.Status(http.StatusNotFound).JSON(fiber.Map{"error": fiber.Map{"code": "NOT_FOUND", "message": "profile not found"}})
	}

	return c.JSON(toProfileResponse(profile))
}

func (h *ProfileHandler) UpdateProfile(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "UNAUTHORIZED", "message": err.Error()}})
	}

	var req UpdateProfileRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": fiber.Map{"code": "BAD_REQUEST", "message": "invalid request body"}})
	}

	existing, err := h.Queries.GetUserProfile(c.UserContext(), userID)
	if err != nil {
		return c.Status(http.StatusNotFound).JSON(fiber.Map{"error": fiber.Map{"code": "NOT_FOUND", "message": "profile not found"}})
	}

	params := db.UpdateUserProfileParams{
		UserID:              userID,
		DisplayName:         existing.DisplayName,
		ExperienceLevel:     existing.ExperienceLevel,
		Goal:                existing.Goal,
		BodyWeightKg:        existing.BodyWeightKg,
		ProteinTargetG:      existing.ProteinTargetG,
		TrainingDaysPerWeek: existing.TrainingDaysPerWeek,
		OnboardingCompleted: existing.OnboardingCompleted,
	}

	if req.DisplayName != nil {
		params.DisplayName = pgtype.Text{String: *req.DisplayName, Valid: true}
	}
	if req.ExperienceLevel != nil {
		var expErr error
		params.ExperienceLevel, expErr = stringToExperienceLevel(*req.ExperienceLevel)
		if expErr != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": fiber.Map{"code": "VALIDATION_ERROR", "message": expErr.Error()}})
		}
	}
	if req.Goal != nil {
		var goalErr error
		params.Goal, goalErr = stringToFitnessGoal(*req.Goal)
		if goalErr != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": fiber.Map{"code": "VALIDATION_ERROR", "message": goalErr.Error()}})
		}
	}
	if req.BodyWeightKg != nil {
		params.BodyWeightKg = numericFromFloat64(*req.BodyWeightKg)
		if req.ProteinTargetG == nil {
			computed := int32(*req.BodyWeightKg * 1.6)
			params.ProteinTargetG = pgtype.Int4{Int32: computed, Valid: true}
		}
	}
	if req.ProteinTargetG != nil {
		params.ProteinTargetG = pgtype.Int4{Int32: *req.ProteinTargetG, Valid: true}
	}
	if req.TrainingDaysPerWeek != nil {
		params.TrainingDaysPerWeek = pgtype.Int2{Int16: *req.TrainingDaysPerWeek, Valid: true}
	}
	if req.OnboardingCompleted != nil {
		params.OnboardingCompleted = *req.OnboardingCompleted
	}

	updated, err := h.Queries.UpdateUserProfile(c.UserContext(), params)
	if err != nil {
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": fiber.Map{"code": "INTERNAL_ERROR", "message": "unable to update profile"}})
	}

	return c.JSON(toProfileResponse(updated))
}

func toProfileResponse(profile *db.UserProfile) ProfileResponse {
	response := ProfileResponse{
		UserID:              pgUUID(profile.UserID).String(),
		OnboardingCompleted: profile.OnboardingCompleted,
		CreatedAt:           timestamptzString(profile.CreatedAt),
		UpdatedAt:           timestamptzString(profile.UpdatedAt),
	}

	if profile.DisplayName.Valid {
		value := profile.DisplayName.String
		response.DisplayName = &value
	}
	if profile.ExperienceLevel.Valid {
		value := string(profile.ExperienceLevel.ExperienceLevel)
		response.ExperienceLevel = &value
	}
	if profile.Goal.Valid {
		value := string(profile.Goal.FitnessGoal)
		response.Goal = &value
	}
	if value, ok := numericToFloat64(profile.BodyWeightKg); ok {
		response.BodyWeightKg = &value
	}
	if value, ok := int32FromInt4(profile.ProteinTargetG); ok {
		response.ProteinTargetG = &value
	}
	if value, ok := int16FromInt2(profile.TrainingDaysPerWeek); ok {
		response.TrainingDaysPerWeek = &value
	}

	return response
}

func stringToExperienceLevel(value string) (db.NullExperienceLevel, error) {
	switch value {
	case "beginner", "intermediate", "advanced":
		return db.NullExperienceLevel{ExperienceLevel: db.ExperienceLevel(value), Valid: true}, nil
	default:
		return db.NullExperienceLevel{}, fiber.NewError(http.StatusBadRequest, "invalid experience_level: must be beginner, intermediate, or advanced")
	}
}

func stringToFitnessGoal(value string) (db.NullFitnessGoal, error) {
	switch value {
	case "muscle_gain", "general_fitness", "fat_loss":
		return db.NullFitnessGoal{FitnessGoal: db.FitnessGoal(value), Valid: true}, nil
	default:
		return db.NullFitnessGoal{}, fiber.NewError(http.StatusBadRequest, "invalid goal: must be muscle_gain, general_fitness, or fat_loss")
	}
}

func numericToFloat64(value pgtype.Numeric) (float64, bool) {
	converted, err := value.Value()
	if err != nil || converted == nil {
		return 0, false
	}
	switch typed := converted.(type) {
	case float64:
		return typed, true
	case int64:
		return float64(typed), true
	case []byte:
		parsed, parseErr := strconv.ParseFloat(string(typed), 64)
		return parsed, parseErr == nil
	case string:
		parsed, parseErr := strconv.ParseFloat(typed, 64)
		return parsed, parseErr == nil
	default:
		parsed, parseErr := strconv.ParseFloat(fmt.Sprint(typed), 64)
		return parsed, parseErr == nil
	}
}

func int32FromInt4(value pgtype.Int4) (int32, bool) {
	converted, err := value.Value()
	if err != nil || converted == nil {
		return 0, false
	}
	switch typed := converted.(type) {
	case int64:
		return int32(typed), true
	case int32:
		return typed, true
	case int:
		return int32(typed), true
	default:
		return 0, false
	}
}

func int16FromInt2(value pgtype.Int2) (int16, bool) {
	converted, err := value.Value()
	if err != nil || converted == nil {
		return 0, false
	}
	switch typed := converted.(type) {
	case int64:
		return int16(typed), true
	case int16:
		return typed, true
	case int:
		return int16(typed), true
	default:
		return 0, false
	}
}

func timestamptzString(value pgtype.Timestamptz) string {
	if !value.Valid {
		return ""
	}
	return value.Time.UTC().Format("2006-01-02T15:04:05Z07:00")
}
