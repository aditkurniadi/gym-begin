package http

import (
	"net/http"
	"strconv"
	"strings"
	"time"

	db "gym-app-backend/internal/db"

	"github.com/gofiber/fiber/v2"
)

type RoutineHandler struct {
	Queries *db.Queries
}

type RoutineResponse struct {
	ID            string                `json:"id"`
	Name          string                `json:"name"`
	Description   string                `json:"description"`
	ExerciseCount int64                 `json:"exercise_count"`
	Exercises     []RoutineExerciseItem `json:"exercises,omitempty"`
}

type RoutineExerciseItem struct {
	ID        string `json:"id"`
	ExerciseID string `json:"exercise_id"`
	Slug      string `json:"slug"`
	Name      string `json:"name"`
	MediaURL  string `json:"media_url"`
	Sets      int16  `json:"sets"`
	Reps      int16  `json:"reps"`
	RestSecs  int16  `json:"rest_seconds"`
	Order     int16  `json:"order"`
}

type ScheduleResponse struct {
	DayOfWeek   int16            `json:"day_of_week"`
	RoutineID   string           `json:"routine_id"`
	RoutineName string           `json:"routine_name"`
	Exercises   []RoutineExerciseItem `json:"exercises,omitempty"`
}

func NewRoutineHandler(q *db.Queries) *RoutineHandler {
	return &RoutineHandler{Queries: q}
}

func RegisterRoutineRoutes(app fiber.Router, h *RoutineHandler) {
	r := app.Group("/routines")
	r.Get("", h.ListRoutines)
	r.Post("", h.CreateRoutine)
	r.Get("/:id", h.GetRoutine)
	r.Put("/:id", h.UpdateRoutine)
	r.Delete("/:id", h.DeleteRoutine)

	r.Post("/:id/exercises", h.AddExercise)
	r.Put("/:id/exercises/:exerciseId", h.UpdateExercise)
	r.Delete("/:id/exercises/:exerciseId", h.RemoveExercise)

	sched := app.Group("/schedule")
	sched.Get("", h.GetSchedule)
	sched.Put("", h.SetSchedule)
	sched.Get("/today", h.GetTodaySchedule)
	sched.Delete("/:day", h.ClearDay)
}

func (h *RoutineHandler) CreateRoutine(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	var req struct {
		Name        string  `json:"name"`
		Description *string `json:"description"`
	}
	if err := c.BodyParser(&req); err != nil {
		return badRequest("invalid request body")
	}

	req.Name = strings.TrimSpace(req.Name)
	if req.Name == "" {
		return badRequest("routine name is required")
	}

	routine, err := h.Queries.CreateRoutine(c.UserContext(), db.CreateRoutineParams{
		Name:            req.Name,
		Description:     textPtrToPg(req.Description),
		CreatedByUserID: userID,
	})
	if err != nil {
		return internalError("unable to create routine")
	}

	h.Queries.CreateDefaultSession(c.UserContext(), routine.ID)

	return c.Status(http.StatusCreated).JSON(fiber.Map{
		"data": RoutineResponse{
			ID:            uuidString(routine.ID),
			Name:          routine.Name,
			Description:   textOrEmpty(routine.Description),
			ExerciseCount: 0,
		},
	})
}

func (h *RoutineHandler) ListRoutines(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	routines, err := h.Queries.ListUserRoutines(c.UserContext(), userID)
	if err != nil {
		return internalError("unable to load routines")
	}

	items := make([]RoutineResponse, 0, len(routines))
	for _, r := range routines {
		items = append(items, RoutineResponse{
			ID:            uuidString(r.ID),
			Name:          r.Name,
			Description:   textOrEmpty(r.Description),
			ExerciseCount: r.ExerciseCount,
		})
	}

	return c.JSON(fiber.Map{"data": items})
}

func (h *RoutineHandler) GetRoutine(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	routineID, err := uuidFromString(c.Params("id"))
	if err != nil {
		return badRequest("invalid routine id")
	}

	routine, err := h.Queries.GetRoutineByID(c.UserContext(), db.GetRoutineByIDParams{ID: routineID, CreatedByUserID: userID})
	if err != nil {
		return notFound("routine not found")
	}

	session, err := h.Queries.GetRoutineSession(c.UserContext(), routine.ID)
	if err != nil {
		return internalError("unable to load routine session")
	}

	exercises, err := h.Queries.ListRoutineExercises(c.UserContext(), session.ID)
	if err != nil {
		exercises = []*db.ListRoutineExercisesRow{}
	}

	items := make([]RoutineExerciseItem, 0, len(exercises))
	for _, ex := range exercises {
		items = append(items, RoutineExerciseItem{
			ID:        uuidString(ex.ID),
			ExerciseID: uuidString(ex.ExerciseID),
			Slug:      ex.Slug,
			Name:      ex.Name,
			MediaURL:  textOrEmpty(ex.MediaUrl),
			Sets:      ex.DefaultSets,
			Reps:      ex.DefaultReps,
			RestSecs:  ex.RestSeconds,
			Order:     ex.OrderIndex,
		})
	}

	return c.JSON(fiber.Map{
		"data": RoutineResponse{
			ID:            uuidString(routine.ID),
			Name:          routine.Name,
			Description:   textOrEmpty(routine.Description),
			ExerciseCount: int64(len(items)),
			Exercises:     items,
		},
	})
}

func (h *RoutineHandler) UpdateRoutine(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	routineID, err := uuidFromString(c.Params("id"))
	if err != nil {
		return badRequest("invalid routine id")
	}

	var req struct {
		Name        *string `json:"name"`
		Description *string `json:"description"`
	}
	if err := c.BodyParser(&req); err != nil {
		return badRequest("invalid request body")
	}

	updated, err := h.Queries.UpdateRoutine(c.UserContext(), db.UpdateRoutineParams{
		ID:              routineID,
		Name:            derefString(req.Name),
		Description:     textPtrToPg(req.Description),
		CreatedByUserID: userID,
	})
	if err != nil {
		return notFound("routine not found or not owned by you")
	}

	return c.JSON(fiber.Map{
		"data": RoutineResponse{
			ID:          uuidString(updated.ID),
			Name:        updated.Name,
			Description: textOrEmpty(updated.Description),
		},
	})
}

func (h *RoutineHandler) DeleteRoutine(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	routineID, err := uuidFromString(c.Params("id"))
	if err != nil {
		return badRequest("invalid routine id")
	}

	rows, err := h.Queries.DeleteRoutine(c.UserContext(), db.DeleteRoutineParams{ID: routineID, CreatedByUserID: userID})
	if err != nil {
		return internalError("unable to delete routine")
	}
	if rows == 0 {
		return notFound("routine not found or not owned by you")
	}

	return c.SendStatus(http.StatusNoContent)
}

func (h *RoutineHandler) AddExercise(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	routineID, err := uuidFromString(c.Params("id"))
	if err != nil {
		return badRequest("invalid routine id")
	}

	_, err = h.Queries.GetRoutineByID(c.UserContext(), db.GetRoutineByIDParams{ID: routineID, CreatedByUserID: userID})
	if err != nil {
		return notFound("routine not found")
	}

	var req struct {
		ExerciseID string `json:"exercise_id"`
		Sets       int16  `json:"sets"`
		Reps       int16  `json:"reps"`
		RestSecs   int16  `json:"rest_seconds"`
	}
	if err := c.BodyParser(&req); err != nil {
		return badRequest("invalid request body")
	}

	if req.Sets < 1 {
		req.Sets = 3
	}
	if req.Reps < 1 {
		req.Reps = 10
	}
	if req.RestSecs < 1 {
		req.RestSecs = 90
	}

	exerciseID, err := uuidFromString(req.ExerciseID)
	if err != nil {
		return badRequest("invalid exercise_id")
	}

	session, err := h.Queries.GetRoutineSession(c.UserContext(), routineID)
	if err != nil {
		return internalError("unable to get routine session")
	}

	existing, err := h.Queries.ListRoutineExercises(c.UserContext(), session.ID)
	if err != nil {
		return internalError("unable to list exercises")
	}
	nextOrder := int16(len(existing))

	added, err := h.Queries.AddRoutineExercise(c.UserContext(), db.AddRoutineExerciseParams{
		TemplateSessionID: session.ID,
		ExerciseID:        exerciseID,
		OrderIndex:        nextOrder,
		DefaultSets:       req.Sets,
		DefaultReps:       req.Reps,
		RestSeconds:       req.RestSecs,
	})
	if err != nil {
		return internalError("unable to add exercise")
	}

	return c.Status(http.StatusCreated).JSON(fiber.Map{
		"data": RoutineExerciseItem{
			ID:        uuidString(added.ID),
			ExerciseID: uuidString(added.ExerciseID),
			Sets:      added.DefaultSets,
			Reps:      added.DefaultReps,
			RestSecs:  added.RestSeconds,
			Order:     added.OrderIndex,
		},
	})
}

func (h *RoutineHandler) UpdateExercise(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	routineID, err := uuidFromString(c.Params("id"))
	if err != nil {
		return badRequest("invalid routine id")
	}

	exerciseID, err := uuidFromString(c.Params("exerciseId"))
	if err != nil {
		return badRequest("invalid exercise id")
	}

	_, err = h.Queries.GetRoutineByID(c.UserContext(), db.GetRoutineByIDParams{ID: routineID, CreatedByUserID: userID})
	if err != nil {
		return notFound("routine not found")
	}

	session, err := h.Queries.GetRoutineSession(c.UserContext(), routineID)
	if err != nil {
		return internalError("unable to get routine session")
	}

	var req struct {
		Sets     int16 `json:"sets"`
		Reps     int16 `json:"reps"`
		RestSecs int16 `json:"rest_seconds"`
		Order    int16 `json:"order"`
	}
	if err := c.BodyParser(&req); err != nil {
		return badRequest("invalid request body")
	}

	if req.Sets < 1 {
		req.Sets = 3
	}
	if req.Reps < 1 {
		req.Reps = 10
	}
	if req.RestSecs < 1 {
		req.RestSecs = 90
	}

	updated, err := h.Queries.UpdateRoutineExercise(c.UserContext(), db.UpdateRoutineExerciseParams{
		ID:                exerciseID,
		TemplateSessionID: session.ID,
		DefaultSets:       req.Sets,
		DefaultReps:       req.Reps,
		RestSeconds:       req.RestSecs,
		OrderIndex:        req.Order,
	})
	if err != nil {
		return notFound("exercise not found in this routine")
	}

	return c.JSON(fiber.Map{
		"data": RoutineExerciseItem{
			ID:        uuidString(updated.ID),
			ExerciseID: uuidString(updated.ExerciseID),
			Sets:      updated.DefaultSets,
			Reps:      updated.DefaultReps,
			RestSecs:  updated.RestSeconds,
			Order:     updated.OrderIndex,
		},
	})
}

func (h *RoutineHandler) RemoveExercise(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	routineID, err := uuidFromString(c.Params("id"))
	if err != nil {
		return badRequest("invalid routine id")
	}

	exerciseID, err := uuidFromString(c.Params("exerciseId"))
	if err != nil {
		return badRequest("invalid exercise id")
	}

	_, err = h.Queries.GetRoutineByID(c.UserContext(), db.GetRoutineByIDParams{ID: routineID, CreatedByUserID: userID})
	if err != nil {
		return notFound("routine not found")
	}

	session, err := h.Queries.GetRoutineSession(c.UserContext(), routineID)
	if err != nil {
		return internalError("unable to get routine session")
	}

	rows, err := h.Queries.RemoveRoutineExercise(c.UserContext(), db.RemoveRoutineExerciseParams{
		ID:                exerciseID,
		TemplateSessionID: session.ID,
	})
	if err != nil {
		return internalError("unable to remove exercise")
	}
	if rows == 0 {
		return notFound("exercise not found in this routine")
	}

	return c.SendStatus(http.StatusNoContent)
}

func (h *RoutineHandler) GetSchedule(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	schedule, err := h.Queries.GetUserWorkoutSchedule(c.UserContext(), userID)
	if err != nil {
		return internalError("unable to load schedule")
	}

	items := make([]ScheduleResponse, 0, len(schedule))
	for _, s := range schedule {
		items = append(items, ScheduleResponse{
			DayOfWeek:   s.DayOfWeek,
			RoutineID:   uuidString(s.RoutineID),
			RoutineName: s.RoutineName,
		})
	}

	return c.JSON(fiber.Map{"data": items})
}

type SetScheduleRequest struct {
	Schedules []DaySchedule `json:"schedules"`
}

type DaySchedule struct {
	DayOfWeek int16  `json:"day_of_week"`
	RoutineID string `json:"routine_id"`
}

func (h *RoutineHandler) SetSchedule(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	var req SetScheduleRequest
	if err := c.BodyParser(&req); err != nil {
		return badRequest("invalid request body")
	}

	_, _ = h.Queries.ClearAllSchedules(c.UserContext(), userID)

	for _, s := range req.Schedules {
		if s.DayOfWeek < 0 || s.DayOfWeek > 6 {
			continue
		}
		routineID, parseErr := uuidFromString(s.RoutineID)
		if parseErr != nil {
			continue
		}
		_, _ = h.Queries.UpsertWorkoutSchedule(c.UserContext(), db.UpsertWorkoutScheduleParams{
			UserID:    userID,
			DayOfWeek: s.DayOfWeek,
			RoutineID: routineID,
		})
	}

	schedule, _ := h.Queries.GetUserWorkoutSchedule(c.UserContext(), userID)
	items := make([]ScheduleResponse, 0, len(schedule))
	for _, s := range schedule {
		items = append(items, ScheduleResponse{
			DayOfWeek:   s.DayOfWeek,
			RoutineID:   uuidString(s.RoutineID),
			RoutineName: s.RoutineName,
		})
	}

	return c.JSON(fiber.Map{"data": items})
}

func (h *RoutineHandler) GetTodaySchedule(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	dayOfWeek := int16(time.Now().Weekday())

	schedule, err := h.Queries.GetScheduleForDay(c.UserContext(), db.GetScheduleForDayParams{
		UserID:    userID,
		DayOfWeek: dayOfWeek,
	})
	if err != nil || len(schedule) == 0 {
		return c.JSON(fiber.Map{"data": nil})
	}

	s := schedule[0]
	session, err := h.Queries.GetRoutineSession(c.UserContext(), s.RoutineID)
	if err != nil {
		return c.JSON(fiber.Map{"data": nil})
	}

	exercises, err := h.Queries.ListRoutineExercises(c.UserContext(), session.ID)
	if err != nil {
		exercises = []*db.ListRoutineExercisesRow{}
	}

	items := make([]RoutineExerciseItem, 0, len(exercises))
	for _, ex := range exercises {
		items = append(items, RoutineExerciseItem{
			ID:        uuidString(ex.ID),
			ExerciseID: uuidString(ex.ExerciseID),
			Slug:      ex.Slug,
			Name:      ex.Name,
			MediaURL:  textOrEmpty(ex.MediaUrl),
			Sets:      ex.DefaultSets,
			Reps:      ex.DefaultReps,
			RestSecs:  ex.RestSeconds,
			Order:     ex.OrderIndex,
		})
	}

	return c.JSON(fiber.Map{
		"data": ScheduleResponse{
			DayOfWeek:   s.DayOfWeek,
			RoutineID:   uuidString(s.RoutineID),
			RoutineName: s.RoutineName,
			Exercises:   items,
		},
	})
}

func (h *RoutineHandler) ClearDay(c *fiber.Ctx) error {
	userID, err := CurrentUserID(c)
	if err != nil {
		return unauthorized(err)
	}

	day, err := parseInt32(c.Params("day"))
	if err != nil || day < 0 || day > 6 {
		return badRequest("invalid day of week")
	}

	_, err = h.Queries.ClearDaySchedule(c.UserContext(), db.ClearDayScheduleParams{
		UserID:    userID,
		DayOfWeek: int16(day),
	})
	if err != nil {
		return internalError("unable to clear schedule")
	}

	return c.SendStatus(http.StatusNoContent)
}

func parseInt32(value string) (int32, error) {
	if strings.TrimSpace(value) == "" {
		return 0, fiber.NewError(http.StatusBadRequest, "empty value")
	}
	parsed, err := strconv.ParseInt(strings.TrimSpace(value), 10, 32)
	if err != nil {
		return 0, err
	}
	return int32(parsed), nil
}
