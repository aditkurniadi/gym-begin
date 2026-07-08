package http

import (
	"context"
	"fmt"
	"net/http"
	"strings"
	"time"

	db "gym-app-backend/internal/db"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"
	"github.com/jackc/pgx/v5/pgxpool"
)

type ScheduleHandler struct {
	Queries *db.Queries
	Pool    *pgxpool.Pool
}

type GeneratePlanRequest struct {
	WeekStartDate *string `json:"week_start_date"`
	TemplateID    *string `json:"template_id"`
}

type SessionExerciseUpdateRequest struct {
	ExerciseID  string `json:"exercise_id"`
	OrderIndex  int16  `json:"order_index"`
	TargetSets  int16  `json:"target_sets"`
	TargetReps  int16  `json:"target_reps"`
	RestSeconds int16  `json:"rest_seconds"`
}

type SessionUpdateRequest struct {
	Exercises []SessionExerciseUpdateRequest `json:"exercises"`
}

type WorkoutStartResponse struct {
	ID               string `json:"id"`
	UserID           string `json:"user_id"`
	PlannedSessionID string `json:"planned_session_id"`
	Status           string `json:"status"`
	StartedAt        string `json:"started_at"`
}

type WorkoutSetLogRequest struct {
	ExerciseID string `json:"exercise_id"`
	SetNumber  int16  `json:"set_number"`
	Reps       int16  `json:"reps"`
	WeightKg   float64 `json:"weight_kg"`
	RPE        *int16 `json:"rpe"`
}

type WorkoutSessionResponse struct {
	ID               string                 `json:"id"`
	UserID           string                 `json:"user_id"`
	PlannedSessionID string                 `json:"planned_session_id"`
	Status           string                 `json:"status"`
	StartedAt        string                 `json:"started_at"`
	CompletedAt      string                 `json:"completed_at,omitempty"`
	SetLogs          []WorkoutSetLogResponse `json:"set_logs,omitempty"`
}

type WorkoutSetLogResponse struct {
	ID               string `json:"id"`
	WorkoutSessionID string `json:"workout_session_id"`
	ExerciseID       string `json:"exercise_id"`
	SetNumber        int16  `json:"set_number"`
	Reps             int16  `json:"reps"`
	WeightKg         string `json:"weight_kg"`
	RPE              *int16 `json:"rpe,omitempty"`
	CompletedAt      string `json:"completed_at"`
}

type PlannedSessionResponse struct {
	ID            string                        `json:"id"`
	WeeklyPlanID  string                        `json:"weekly_plan_id"`
	ScheduledDate string                        `json:"scheduled_date"`
	Name          string                        `json:"name"`
	Status        string                        `json:"status"`
	Exercises     []PlannedSessionExerciseResponse `json:"exercises"`
}

type PlannedSessionExerciseResponse struct {
	ID          string `json:"id"`
	ExerciseID  string `json:"exercise_id"`
	Slug        string `json:"slug"`
	Name        string `json:"name"`
	OrderIndex  int16  `json:"order_index"`
	TargetSets  int16  `json:"target_sets"`
	TargetReps  int16  `json:"target_reps"`
	RestSeconds int16  `json:"rest_seconds"`
}

type WeeklyPlanResponse struct {
	ID            string                  `json:"id"`
	UserID        string                  `json:"user_id"`
	TemplateID    string                  `json:"template_id"`
	WeekStartDate string                  `json:"week_start_date"`
	Status        string                  `json:"status"`
	Sessions      []PlannedSessionResponse `json:"sessions"`
}

func RegisterScheduleRoutes(app fiber.Router, h *ScheduleHandler) {
	plans := app.Group("/plans")
	plans.Post("/generate", h.GenerateWeeklyPlan)
	plans.Get("/current", h.GetCurrentPlan)

	sessions := app.Group("/sessions")
	sessions.Get("/:session_id", RequireOwnership(h.plannedSessionOwnerResolver("session_id")), h.GetSession)
	sessions.Patch("/:session_id", RequireOwnership(h.plannedSessionOwnerResolver("session_id")), h.UpdateSession)
	sessions.Post("/:session_id/start-workout", RequireOwnership(h.plannedSessionOwnerResolver("session_id")), h.StartWorkout)

	workouts := app.Group("/workouts")
	workouts.Get("/history", h.GetWorkoutHistory)
	workouts.Get("/:workout_session_id", RequireOwnership(h.workoutSessionOwnerResolver("workout_session_id")), h.GetWorkoutSession)
	workouts.Post("/:workout_session_id/set-logs", RequireOwnership(h.workoutSessionOwnerResolver("workout_session_id")), h.CreateSetLog)
	workouts.Post("/:workout_session_id/complete", RequireOwnership(h.workoutSessionOwnerResolver("workout_session_id")), h.CompleteWorkout)
}

func NewScheduleHandler(q *db.Queries, pool *pgxpool.Pool) *ScheduleHandler {
	return &ScheduleHandler{Queries: q, Pool: pool}
}

func (h *ScheduleHandler) GenerateWeeklyPlan(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	profile, err := h.Queries.GetUserProfile(c.UserContext(), userID)
	if err != nil {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": fiber.Map{"code": "PROFILE_REQUIRED", "message": "profile must be completed before plan generation"}})
	}
	if !profile.ExperienceLevel.Valid || !profile.TrainingDaysPerWeek.Valid {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": fiber.Map{"code": "PROFILE_REQUIRED", "message": "profile must include experience level and training days"}})
	}

	var req GeneratePlanRequest
	if err := c.BodyParser(&req); err != nil {
		return badRequest("invalid request body")
	}

	weekStart := isoWeekStart(time.Now())
	if req.WeekStartDate != nil && strings.TrimSpace(*req.WeekStartDate) != "" {
		parsed, parseErr := time.Parse("2006-01-02", *req.WeekStartDate)
		if parseErr != nil {
			return badRequest("invalid week_start_date")
		}
		weekStart = parsed.UTC()
	}

	template, err := h.resolveTemplate(c.UserContext(), req.TemplateID, profile)
	if err != nil {
		return c.Status(http.StatusNotFound).JSON(fiber.Map{"error": fiber.Map{"code": "TEMPLATE_NOT_FOUND", "message": "no workout template available for this profile"}})
	}

	tx, err := h.Pool.Begin(c.UserContext())
	if err != nil {
		return internalError("unable to start transaction")
	}
	defer func() { _ = tx.Rollback(c.UserContext()) }()

	qtx := h.Queries.WithTx(tx)
	_, _ = qtx.SupersedeWeeklyPlan(c.UserContext(), db.SupersedeWeeklyPlanParams{UserID: userID, WeekStartDate: dateFromTime(weekStart)})

	plan, err := qtx.CreateWeeklyPlan(c.UserContext(), db.CreateWeeklyPlanParams{
		UserID:        userID,
		TemplateID:    template.ID,
		WeekStartDate: dateFromTime(weekStart),
		Status:        db.PlanStatusActive,
	})
	if err != nil {
		return internalError("unable to create weekly plan")
	}

	templateSessions, err := qtx.ListTemplateSessions(c.UserContext(), template.ID)
	if err != nil {
		return internalError("unable to load template sessions")
	}

	for _, templateSession := range templateSessions {
		scheduledDate := weekStart.AddDate(0, 0, int(templateSession.DayIndex))
		plannedSession, createErr := qtx.CreatePlannedSession(c.UserContext(), db.CreatePlannedSessionParams{
			WeeklyPlanID:      plan.ID,
			TemplateSessionID: templateSession.ID,
			ScheduledDate:     dateFromTime(scheduledDate),
			Name:              templateSession.Name,
			Status:            db.SessionStatusScheduled,
		})
		if createErr != nil {
			return internalError("unable to create planned session")
		}

		templateExercises, loadErr := qtx.ListTemplateSessionExercises(c.UserContext(), templateSession.ID)
		if loadErr != nil {
			return internalError("unable to load template exercises")
		}
		for _, templateExercise := range templateExercises {
			if _, insertErr := qtx.CreateSessionExercise(c.UserContext(), db.CreateSessionExerciseParams{
				PlannedSessionID: plannedSession.ID,
				ExerciseID:       templateExercise.ExerciseID,
				OrderIndex:       templateExercise.OrderIndex,
				TargetSets:       templateExercise.DefaultSets,
				TargetReps:       templateExercise.DefaultReps,
				RestSeconds:      templateExercise.RestSeconds,
			}); insertErr != nil {
				return internalError("unable to create session exercise")
			}
		}
	}

	if err := tx.Commit(c.UserContext()); err != nil {
		return internalError("unable to commit plan generation")
	}

	return h.renderWeeklyPlan(c, userID, weekStart, http.StatusCreated)
}

func (h *ScheduleHandler) GetCurrentPlan(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	weekStart := isoWeekStart(time.Now())
	if value := strings.TrimSpace(c.Query("week_start_date")); value != "" {
		parsed, parseErr := time.Parse("2006-01-02", value)
		if parseErr != nil {
			return badRequest("invalid week_start_date")
		}
		weekStart = parsed.UTC()
	}

	return h.renderWeeklyPlan(c, userID, weekStart, http.StatusOK)
}

func (h *ScheduleHandler) GetSession(c *fiber.Ctx) error {
	sessionID, err := uuidFromString(c.Params("session_id"))
	if err != nil {
		return badRequest("invalid session id")
	}

	session, err := h.Queries.GetSessionByID(c.UserContext(), sessionID)
	if err != nil {
		return notFound("session not found")
	}

	return c.JSON(h.mapPlannedSession(c.UserContext(), session))
}

func (h *ScheduleHandler) UpdateSession(c *fiber.Ctx) error {
	sessionID, err := uuidFromString(c.Params("session_id"))
	if err != nil {
		return badRequest("invalid session id")
	}

	var req SessionUpdateRequest
	if err := c.BodyParser(&req); err != nil {
		return badRequest("invalid request body")
	}
	if len(req.Exercises) == 0 {
		return badRequest("at least one exercise is required")
	}

	tx, err := h.Pool.Begin(c.UserContext())
	if err != nil {
		return internalError("unable to start transaction")
	}
	defer func() { _ = tx.Rollback(c.UserContext()) }()

	qtx := h.Queries.WithTx(tx)
	if _, err := qtx.ReplaceSessionExercises(c.UserContext(), sessionID); err != nil {
		return internalError("unable to replace session exercises")
	}

	for _, exercise := range req.Exercises {
		exerciseID, parseErr := uuidFromString(exercise.ExerciseID)
		if parseErr != nil {
			return badRequest("invalid exercise id")
		}
		if _, err := qtx.CreateSessionExercise(c.UserContext(), db.CreateSessionExerciseParams{
			PlannedSessionID: sessionID,
			ExerciseID:       exerciseID,
			OrderIndex:       exercise.OrderIndex,
			TargetSets:       exercise.TargetSets,
			TargetReps:       exercise.TargetReps,
			RestSeconds:      exercise.RestSeconds,
		}); err != nil {
			return internalError("unable to update session exercises")
		}
	}

	if err := tx.Commit(c.UserContext()); err != nil {
		return internalError("unable to commit session update")
	}

	session, err := h.Queries.GetSessionByID(c.UserContext(), sessionID)
	if err != nil {
		return notFound("session not found")
	}
	return c.JSON(h.mapPlannedSession(c.UserContext(), session))
}

func (h *ScheduleHandler) StartWorkout(c *fiber.Ctx) error {
	sessionID, err := uuidFromString(c.Params("session_id"))
	if err != nil {
		return badRequest("invalid session id")
	}

	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	// Check if there's already a workout for this planned session
	var existingCount int64
	err = h.Pool.QueryRow(c.UserContext(), "SELECT COUNT(*) FROM workout_sessions WHERE planned_session_id = $1", sessionID).Scan(&existingCount)
	if err == nil && existingCount > 0 {
		return c.Status(http.StatusConflict).JSON(fiber.Map{
			"error": fiber.Map{"code": "WORKOUT_EXISTS", "message": "this session already has a workout started or completed"},
		})
	}

	session, err := h.Queries.CreateWorkoutSession(c.UserContext(), db.CreateWorkoutSessionParams{
		UserID:           userID,
		PlannedSessionID: sessionID,
		StartedAt:        pgtype.Timestamptz{Time: time.Now().UTC(), Valid: true},
		Status:           db.WorkoutStatusInProgress,
	})
	if err != nil {
		return internalError("unable to start workout")
	}

	return c.Status(http.StatusCreated).JSON(WorkoutStartResponse{
		ID:               uuidString(session.ID),
		UserID:           uuidString(session.UserID),
		PlannedSessionID: uuidString(session.PlannedSessionID),
		Status:           string(session.Status),
		StartedAt:        timestamptzString(session.StartedAt),
	})
}

func (h *ScheduleHandler) GetWorkoutSession(c *fiber.Ctx) error {
	workoutID, err := uuidFromString(c.Params("workout_session_id"))
	if err != nil {
		return badRequest("invalid workout session id")
	}

	session, err := h.Queries.GetWorkoutSession(c.UserContext(), workoutID)
	if err != nil {
		return notFound("workout session not found")
	}

	logs, _ := h.Queries.ListWorkoutSetLogs(c.UserContext(), workoutID)
	return c.JSON(WorkoutSessionResponse{
		ID:               uuidString(session.ID),
		UserID:           uuidString(session.UserID),
		PlannedSessionID: uuidString(session.PlannedSessionID),
		Status:           string(session.Status),
		StartedAt:        timestamptzString(session.StartedAt),
		CompletedAt:      timestamptzString(session.CompletedAt),
		SetLogs:          mapWorkoutSetLogs(logs),
	})
}

func (h *ScheduleHandler) CreateSetLog(c *fiber.Ctx) error {
	workoutID, err := uuidFromString(c.Params("workout_session_id"))
	if err != nil {
		return badRequest("invalid workout session id")
	}

	var req WorkoutSetLogRequest
	if err := c.BodyParser(&req); err != nil {
		return badRequest("invalid request body")
	}

	exerciseID, err := uuidFromString(req.ExerciseID)
	if err != nil {
		return badRequest("invalid exercise id")
	}

	logRow, err := h.Queries.CreateSetLog(c.UserContext(), db.CreateSetLogParams{
		WorkoutSessionID: workoutID,
		ExerciseID:       exerciseID,
		SetNumber:        req.SetNumber,
		Reps:             req.Reps,
		WeightKg:         numericFromFloat64(req.WeightKg),
		Rpe:              int16ToNull(req.RPE),
	})
	if err != nil {
		return internalError("unable to create set log")
	}

	return c.Status(http.StatusCreated).JSON(mapWorkoutSetLog(logRow))
}

func (h *ScheduleHandler) CompleteWorkout(c *fiber.Ctx) error {
	workoutID, err := uuidFromString(c.Params("workout_session_id"))
	if err != nil {
		return badRequest("invalid workout session id")
	}

	// Check if already completed
	current, err := h.Queries.GetWorkoutSession(c.UserContext(), workoutID)
	if err != nil {
		return notFound("workout session not found")
	}
	if current.Status == db.WorkoutStatusCompleted {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": fiber.Map{"code": "VALIDATION_ERROR", "message": "workout is already completed"}})
	}

	logs, err := h.Queries.ListWorkoutSetLogs(c.UserContext(), workoutID)
	if err != nil {
		return internalError("unable to load workout logs")
	}
	if len(logs) == 0 {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": fiber.Map{"code": "VALIDATION_ERROR", "message": "workout cannot be completed without set logs"}})
	}

	session, err := h.Queries.CompleteWorkoutSession(c.UserContext(), db.CompleteWorkoutSessionParams{ID: workoutID, CompletedAt: pgtype.Timestamptz{Time: time.Now().UTC(), Valid: true}})
	if err != nil {
		return internalError("unable to complete workout")
	}

	return c.JSON(WorkoutSessionResponse{
		ID:               uuidString(session.ID),
		UserID:           uuidString(session.UserID),
		PlannedSessionID: uuidString(session.PlannedSessionID),
		Status:           string(session.Status),
		StartedAt:        timestamptzString(session.StartedAt),
		CompletedAt:      timestamptzString(session.CompletedAt),
		SetLogs:          mapWorkoutSetLogs(logs),
	})
}

func (h *ScheduleHandler) renderWeeklyPlan(c *fiber.Ctx, userID pgtype.UUID, weekStart time.Time, statusCode int) error {
	plan, err := h.Queries.GetCurrentWeeklyPlan(c.UserContext(), db.GetCurrentWeeklyPlanParams{UserID: userID, WeekStartDate: dateFromTime(weekStart)})
	if err != nil {
		if errorsIsNoRows(err) {
			return notFound("weekly plan not found")
		}
		return internalError("unable to load weekly plan")
	}

	sessions, err := h.Queries.ListWeeklyPlanSessions(c.UserContext(), plan.ID)
	if err != nil {
		return internalError("unable to load plan sessions")
	}

	response := WeeklyPlanResponse{
		ID:            uuidString(plan.ID),
		UserID:        uuidString(plan.UserID),
		TemplateID:    uuidString(plan.TemplateID),
		WeekStartDate: plan.WeekStartDate.Time.Format("2006-01-02"),
		Status:        string(plan.Status),
		Sessions:      make([]PlannedSessionResponse, 0, len(sessions)),
	}

	for _, session := range sessions {
		response.Sessions = append(response.Sessions, h.mapPlannedSession(c.UserContext(), session))
	}

	return c.Status(statusCode).JSON(response)
}

func (h *ScheduleHandler) mapPlannedSession(ctx context.Context, session *db.PlannedSession) PlannedSessionResponse {
	exercises, err := h.Queries.ListPlannedSessionExercisesWithExercise(ctx, session.ID)
	if err != nil {
		exercises = []*db.ListPlannedSessionExercisesWithExerciseRow{}
	}
	mappedExercises := make([]PlannedSessionExerciseResponse, 0, len(exercises))
	for _, exercise := range exercises {
		mappedExercises = append(mappedExercises, PlannedSessionExerciseResponse{
			ID:          uuidString(exercise.ID),
			ExerciseID:  uuidString(exercise.ExerciseID),
			Slug:        exercise.Slug,
			Name:        exercise.Name,
			OrderIndex:  exercise.OrderIndex,
			TargetSets:  exercise.TargetSets,
			TargetReps:  exercise.TargetReps,
			RestSeconds: exercise.RestSeconds,
		})
	}

	return PlannedSessionResponse{
		ID:            uuidString(session.ID),
		WeeklyPlanID:  uuidString(session.WeeklyPlanID),
		ScheduledDate: session.ScheduledDate.Time.Format("2006-01-02"),
		Name:          session.Name,
		Status:        string(session.Status),
		Exercises:     mappedExercises,
	}
}

func (h *ScheduleHandler) resolveTemplate(ctx context.Context, templateID *string, profile *db.UserProfile) (*db.WorkoutTemplate, error) {
	if templateID != nil && strings.TrimSpace(*templateID) != "" {
		parsedID, err := uuidFromString(*templateID)
		if err != nil {
			return nil, err
		}
		return h.Queries.GetWorkoutTemplateByID(ctx, parsedID)
	}

	return h.Queries.GetActiveTemplateBySplitType(ctx, db.GetActiveTemplateBySplitTypeParams{
		SplitType:       splitTypeForDays(profile.TrainingDaysPerWeek.Int16),
		ExperienceLevel: profile.ExperienceLevel.ExperienceLevel,
	})
}

func (h *ScheduleHandler) plannedSessionOwnerResolver(paramName string) OwnershipResolver {
	return func(c *fiber.Ctx) (pgtype.UUID, error) {
		sessionID, err := uuidFromString(c.Params(paramName))
		if err != nil {
			return pgtype.UUID{}, err
		}
		return h.Queries.GetPlannedSessionOwner(c.UserContext(), sessionID)
	}
}

func (h *ScheduleHandler) workoutSessionOwnerResolver(paramName string) OwnershipResolver {
	return func(c *fiber.Ctx) (pgtype.UUID, error) {
		workoutID, err := uuidFromString(c.Params(paramName))
		if err != nil {
			return pgtype.UUID{}, err
		}
		session, err := h.Queries.GetWorkoutSession(c.UserContext(), workoutID)
		if err != nil {
			return pgtype.UUID{}, err
		}
		return session.UserID, nil
	}
}

func splitTypeForDays(days int16) db.SplitType {
	switch {
	case days >= 2 && days <= 3:
		return db.SplitTypeFullBody
	case days == 4:
		return db.SplitTypeUpperLower
	default:
		return db.SplitTypePushPullLegs
	}
}

func mapWorkoutSetLogs(logs []*db.SetLog) []WorkoutSetLogResponse {
	items := make([]WorkoutSetLogResponse, 0, len(logs))
	for _, logRow := range logs {
		items = append(items, mapWorkoutSetLog(logRow))
	}
	return items
}

func mapWorkoutSetLog(logRow *db.SetLog) WorkoutSetLogResponse {
	response := WorkoutSetLogResponse{
		ID:               uuidString(logRow.ID),
		WorkoutSessionID: uuidString(logRow.WorkoutSessionID),
		ExerciseID:       uuidString(logRow.ExerciseID),
		SetNumber:        logRow.SetNumber,
		Reps:             logRow.Reps,
		WeightKg:         formatNumeric(logRow.WeightKg),
		CompletedAt:      timestamptzString(logRow.CompletedAt),
	}
	if logRow.Rpe.Valid {
		value := logRow.Rpe.Int16
		response.RPE = &value
	}
	return response
}

func formatNumeric(value pgtype.Numeric) string {
	converted, err := value.Value()
	if err != nil || converted == nil {
		return "0"
	}
	formatted := fmt.Sprintf("%v", converted)
	formatted = strings.TrimRight(strings.TrimRight(formatted, "0"), ".")
	if formatted == "" {
		return "0"
	}
	return formatted
}

func int16ToNull(value *int16) pgtype.Int2 {
	if value == nil {
		return pgtype.Int2{}
	}
	return pgtype.Int2{Int16: *value, Valid: true}
}

func errorsIsNoRows(err error) bool {
	return err == pgx.ErrNoRows
}

type WorkoutHistoryResponse struct {
	ID                 string `json:"id"`
	PlannedSessionID   string `json:"planned_session_id,omitempty"`
	PlannedSessionName string `json:"planned_session_name,omitempty"`
	StartedAt          string `json:"started_at"`
	CompletedAt        string `json:"completed_at,omitempty"`
	Status             string `json:"status"`
}

func (h *ScheduleHandler) GetWorkoutHistory(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	page := parseInt32Query(c.Query("page"), 1)
	limit := parseInt32Query(c.Query("limit"), 20)
	if limit > 50 {
		limit = 50
	}
	offset := (page - 1) * limit

	rows, err := h.Queries.ListWorkoutSessionsHistory(c.UserContext(), db.ListWorkoutSessionsHistoryParams{
		UserID: userID,
		Limit:  limit,
		Offset: offset,
	})
	if err != nil {
		return internalError("unable to fetch workout history")
	}

	history := make([]WorkoutHistoryResponse, 0, len(rows))
	for _, row := range rows {
		item := WorkoutHistoryResponse{
			ID:                 uuidString(row.ID),
			PlannedSessionID:   uuidString(row.PlannedSessionID),
			PlannedSessionName: textOrEmpty(row.PlannedSessionName),
			StartedAt:          row.StartedAt.Time.Format(time.RFC3339),
			Status:             string(row.Status),
		}
		if row.CompletedAt.Valid {
			item.CompletedAt = row.CompletedAt.Time.Format(time.RFC3339)
		}
		history = append(history, item)
	}

	return c.JSON(fiber.Map{"data": history, "page": page, "limit": limit})
}
