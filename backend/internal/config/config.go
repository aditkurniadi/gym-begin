package config

import (
	"fmt"
	"os"
	"time"
)

type Config struct {
	Port           string
	DatabaseURL    string
	CORSOrigin     string
	JWTSecret      string
	AccessTokenTTL time.Duration
	RefreshTokenTTL time.Duration
	RefreshCookie  string
	FoodAPIKey     string
}

func Load() Config {
	return Config{
		Port:           getEnv("PORT", "8080"),
		DatabaseURL:    mustEnv("DATABASE_URL"),
		CORSOrigin:     mustEnv("CORS_ORIGIN"),
		JWTSecret:      mustEnv("JWT_SECRET"),
		AccessTokenTTL: durationEnv("JWT_ACCESS_TTL", 15*time.Minute),
		RefreshTokenTTL: durationEnv("JWT_REFRESH_TTL", 7*24*time.Hour),
		RefreshCookie:  getEnv("REFRESH_COOKIE_NAME", "refresh_token"),
		FoodAPIKey:     getEnv("FOOD_API_KEY", ""),
	}
}

func mustEnv(key string) string {
	value := os.Getenv(key)
	if value == "" {
		panic(fmt.Sprintf("missing required environment variable %s", key))
	}
	return value
}

func getEnv(key, fallback string) string {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	return value
}

func durationEnv(key string, fallback time.Duration) time.Duration {
	value := os.Getenv(key)
	if value == "" {
		return fallback
	}
	duration, err := time.ParseDuration(value)
	if err != nil {
		return fallback
	}
	return duration
}
