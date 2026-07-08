package http

import (
	"net/http"
	"strings"

	appauth "gym-app-backend/internal/auth"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgtype"
)

const currentUserIDKey = "current_user_id"

func RequireAuth(authManager appauth.Manager) fiber.Handler {
	return func(c *fiber.Ctx) error {
		authorization := c.Get("Authorization")
		if authorization == "" || !strings.HasPrefix(strings.ToLower(authorization), "bearer ") {
			return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "UNAUTHORIZED", "message": "missing bearer token"}})
		}

		tokenString := strings.TrimSpace(authorization[7:])
		claims, err := authManager.ParseAccessToken(tokenString)
		if err != nil {
			return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "TOKEN_EXPIRED", "message": "access token is invalid or expired"}})
		}

		userID, err := uuid.Parse(claims.Subject)
		if err != nil {
			return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "UNAUTHORIZED", "message": "invalid access token subject"}})
		}

		c.Locals(currentUserIDKey, userID.String())
		c.Locals("current_user_email", claims.Email)
		return c.Next()
	}
}

func CurrentUserID(c *fiber.Ctx) (pgtype.UUID, error) {
	value, ok := c.Locals(currentUserIDKey).(string)
	if !ok || value == "" {
		return pgtype.UUID{}, fiber.NewError(http.StatusUnauthorized, "missing current user context")
	}

	parsed, err := uuid.Parse(value)
	if err != nil {
		return pgtype.UUID{}, err
	}

	var result pgtype.UUID
	copy(result.Bytes[:], parsed[:])
	result.Valid = true
	return result, nil
}
