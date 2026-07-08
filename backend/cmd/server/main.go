package main

import (
	"context"
	"log"
	"os"
	"os/signal"
	"time"

	"gym-app-backend/internal/config"
	"gym-app-backend/internal/database"
	db "gym-app-backend/internal/db"
	appauth "gym-app-backend/internal/auth"
	httpapp "gym-app-backend/internal/http"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/joho/godotenv"
)

func main() {
	_ = godotenv.Load()
	cfg := config.Load()
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	pool, err := database.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatal(err)
	}
	defer pool.Close()

	queries := db.New(pool)
	authManager := appauth.NewManager(cfg.JWTSecret, cfg.AccessTokenTTL, cfg.RefreshTokenTTL)
	authHandler := httpapp.NewAuthHandler(queries, authManager, cfg)
	profileHandler := httpapp.NewProfileHandler(queries)
	exerciseHandler := httpapp.NewExerciseHandler(queries)
	scheduleHandler := httpapp.NewScheduleHandler(queries, pool)
	nutritionHandler := httpapp.NewNutritionHandler(queries)
	routineHandler := httpapp.NewRoutineHandler(queries)

	app := fiber.New(fiber.Config{AppName: "GymBegin Backend"})
	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins:     cfg.CORSOrigin,
		AllowHeaders:     "Authorization, Content-Type",
		AllowMethods:     "GET,POST,PATCH,DELETE,OPTIONS",
		AllowCredentials: true,
	}))

	httpapp.RegisterAPIRoutes(app, pool, authHandler, profileHandler, exerciseHandler, scheduleHandler, nutritionHandler, routineHandler)

	// Graceful shutdown
	c := make(chan os.Signal, 1)
	signal.Notify(c, os.Interrupt)
	go func() {
		<-c
		log.Println("shutting down gracefully...")
		_ = app.Shutdown()
	}()

	if err := app.Listen(":" + cfg.Port); err != nil {
		log.Fatal(err)
	}
}
