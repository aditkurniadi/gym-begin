package http

import (
	"bytes"
	"net/http"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"
)

type OwnershipResolver func(*fiber.Ctx) (pgtype.UUID, error)

func RequireOwnership(resolver OwnershipResolver) fiber.Handler {
	return func(c *fiber.Ctx) error {
		currentUserID, err := CurrentUserID(c)
		if err != nil {
			return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "UNAUTHORIZED", "message": err.Error()}})
		}

		ownerID, err := resolver(c)
		if err != nil {
			return c.Status(http.StatusNotFound).JSON(fiber.Map{"error": fiber.Map{"code": "NOT_FOUND", "message": "resource not found"}})
		}

		if !ownerID.Valid || !bytes.Equal(ownerID.Bytes[:], currentUserID.Bytes[:]) {
			return c.Status(http.StatusForbidden).JSON(fiber.Map{"error": fiber.Map{"code": "FORBIDDEN", "message": "resource does not belong to the current user"}})
		}

		return c.Next()
	}
}

func RequireUserParamOwnership(paramName string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		currentUserID, err := CurrentUserID(c)
		if err != nil {
			return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "UNAUTHORIZED", "message": err.Error()}})
		}

		paramID, err := parseUUIDParam(c, paramName)
		if err != nil {
			return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": fiber.Map{"code": "BAD_REQUEST", "message": "invalid identifier"}})
		}

		if !paramID.Valid || !bytes.Equal(paramID.Bytes[:], currentUserID.Bytes[:]) {
			return c.Status(http.StatusForbidden).JSON(fiber.Map{"error": fiber.Map{"code": "FORBIDDEN", "message": "resource does not belong to the current user"}})
		}

		return c.Next()
	}
}

func parseUUIDParam(c *fiber.Ctx, paramName string) (pgtype.UUID, error) {
	return uuidFromString(c.Params(paramName))
}
