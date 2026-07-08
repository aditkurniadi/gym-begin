package http

import (
	"net/http"

	"github.com/gofiber/fiber/v2"
)

func badRequest(message string) error {
	return fiber.NewError(http.StatusBadRequest, message)
}

func unauthorized(err error) error {
	return fiber.NewError(http.StatusUnauthorized, "unauthorized")
}

func notFound(message string) error {
	return fiber.NewError(http.StatusNotFound, message)
}

func internalError(message string) error {
	return fiber.NewError(http.StatusInternalServerError, message)
}
