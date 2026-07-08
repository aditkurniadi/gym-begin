package http

import (
	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgxpool"
)

func RegisterAPIRoutes(app *fiber.App, pool *pgxpool.Pool, authHandler *AuthHandler, profileHandler *ProfileHandler, exerciseHandler *ExerciseHandler, scheduleHandler *ScheduleHandler, nutritionHandler *NutritionHandler, routineHandler *RoutineHandler) {
	api := app.Group("/api/v1")
	RegisterAuthRoutes(api, authHandler)
	api.Get("/healthz", func(c *fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok"})
	})
	api.Get("/readyz", func(c *fiber.Ctx) error {
		if err := pool.Ping(c.Context()); err != nil {
			return c.Status(fiber.StatusServiceUnavailable).JSON(fiber.Map{"status": "unavailable", "error": err.Error()})
		}
		return c.JSON(fiber.Map{"status": "ready"})
	})
	protected := api.Group("", RequireAuth(authHandler.Auth))
	RegisterProfileRoutes(protected, profileHandler)
	RegisterExerciseRoutes(protected, exerciseHandler)
	RegisterScheduleRoutes(protected, scheduleHandler)
	RegisterNutritionRoutes(protected, nutritionHandler)
	RegisterRoutineRoutes(protected, routineHandler)
}
