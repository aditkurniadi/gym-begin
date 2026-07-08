package db_test

import (
	"context"
	"testing"
	"time"
	"os"

	"gym-app-backend/internal/config"
	"gym-app-backend/internal/database"
	"gym-app-backend/internal/db"
)

func TestExerciseContentCompleteness(t *testing.T) {
	// Only run this test if DATABASE_URL is set (e.g. locally or in CI where db is up)
	dbURL := os.Getenv("DATABASE_URL")
	if dbURL == "" {
		// Fallback to default for local dev if config allows, or skip
		cfg := config.Load()
		if cfg.DatabaseURL != "" {
			dbURL = cfg.DatabaseURL
		} else {
			t.Skip("DATABASE_URL not set, skipping database content validation test")
		}
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	pool, err := database.NewPool(ctx, dbURL)
	if err != nil {
		t.Fatalf("Failed to connect to database: %v", err)
	}
	defer pool.Close()

	queries := db.New(pool)

	// Fetch all exercises
	exercises, err := queries.ListExercises(ctx, db.ListExercisesParams{
		PageLimit:  1000,
		PageOffset: 0,
	})
	if err != nil {
		t.Fatalf("Failed to fetch exercises: %v", err)
	}

	if len(exercises) == 0 {
		t.Logf("No exercises found in database, ensure seed data is run if expecting content.")
		return
	}

	for _, ex := range exercises {
		if ex.Name == "" {
			t.Errorf("Exercise %s has empty name", ex.Slug)
		}
		if ex.Slug == "" {
			t.Errorf("Exercise with ID %s has empty slug", ex.ID.Bytes)
		}
		if !ex.Description.Valid || ex.Description.String == "" {
			t.Errorf("Exercise %s is missing a description", ex.Slug)
		}
		
		// Optional but good to check if form cues exist for real content
		if len(ex.FormCues) == 0 {
			t.Logf("Warning: Exercise %s has no form cues", ex.Slug)
		}
	}
}
