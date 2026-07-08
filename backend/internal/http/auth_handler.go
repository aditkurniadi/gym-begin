package http

import (
	"net/http"
	"regexp"
	"strings"
	"time"

	appauth "gym-app-backend/internal/auth"
	"gym-app-backend/internal/config"
	db "gym-app-backend/internal/db"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/limiter"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgtype"
)

type AuthHandler struct {
	Queries *db.Queries
	Auth    appauth.Manager
	Config  config.Config
}

type RegisterRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

func RegisterAuthRoutes(app fiber.Router, h *AuthHandler) {
	auth := app.Group("/auth", limiter.New(limiter.Config{
		Max:        10,
		Expiration: 60 * time.Second,
	}))
	auth.Post("/register", h.Register)
	auth.Post("/login", h.Login)
	auth.Post("/refresh", h.Refresh)
}

func (h *AuthHandler) Register(c *fiber.Ctx) error {
	var req RegisterRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": fiber.Map{"code": "BAD_REQUEST", "message": "invalid request body"}})
	}

	req.Email = strings.TrimSpace(req.Email)
	req.Password = strings.TrimSpace(req.Password)

	if req.Email == "" || !regexp.MustCompile(`^[^\s@]+@[^\s@]+\.[^\s@]+$`).MatchString(req.Email) {
		return c.Status(http.StatusUnprocessableEntity).JSON(fiber.Map{"error": fiber.Map{"code": "VALIDATION_ERROR", "message": "invalid email format"}})
	}
	if len(req.Password) < 8 {
		return c.Status(http.StatusUnprocessableEntity).JSON(fiber.Map{"error": fiber.Map{"code": "VALIDATION_ERROR", "message": "password must be at least 8 characters"}})
	}

	hash, err := appauth.HashPassword(req.Password)
	if err != nil {
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": fiber.Map{"code": "INTERNAL_ERROR", "message": "unable to hash password"}})
	}

	ctx := c.UserContext()
	user, err := h.Queries.CreateUser(ctx, db.CreateUserParams{Email: req.Email, PasswordHash: hash})
	if err != nil {
		return h.mapDBError(c, err)
	}

	_, err = h.Queries.CreateUserProfile(ctx, db.CreateUserProfileParams{
		UserID:              user.ID,
		OnboardingCompleted: false,
	})
	if err != nil {
		return h.mapDBError(c, err)
	}

	accessToken, err := h.Auth.CreateAccessToken(pgUUID(user.ID), user.Email)
	if err != nil {
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": fiber.Map{"code": "INTERNAL_ERROR", "message": "unable to create access token"}})
	}

	refreshToken, refreshHash, err := h.Auth.NewRefreshToken()
	if err != nil {
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": fiber.Map{"code": "INTERNAL_ERROR", "message": "unable to create refresh token"}})
	}

	if _, err := h.Queries.CreateRefreshToken(ctx, db.CreateRefreshTokenParams{UserID: user.ID, TokenHash: refreshHash, ExpiresAt: pgtype.Timestamptz{Time: time.Now().UTC().Add(h.Auth.RefreshTTL), Valid: true}}); err != nil {
		return h.mapDBError(c, err)
	}

	h.setRefreshCookie(c, refreshToken)
	return c.Status(http.StatusCreated).JSON(fiber.Map{"access_token": accessToken, "user": fiber.Map{"id": pgUUID(user.ID).String(), "email": user.Email}})
}

func (h *AuthHandler) Login(c *fiber.Ctx) error {
	var req LoginRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(http.StatusBadRequest).JSON(fiber.Map{"error": fiber.Map{"code": "BAD_REQUEST", "message": "invalid request body"}})
	}

	ctx := c.UserContext()
	user, err := h.Queries.GetUserByEmail(ctx, req.Email)
	if err != nil {
		return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "INVALID_CREDENTIALS", "message": "invalid email or password"}})
	}

	if err := appauth.ComparePassword(user.PasswordHash, req.Password); err != nil {
		return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "INVALID_CREDENTIALS", "message": "invalid email or password"}})
	}

	accessToken, err := h.Auth.CreateAccessToken(pgUUID(user.ID), user.Email)
	if err != nil {
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": fiber.Map{"code": "INTERNAL_ERROR", "message": "unable to create access token"}})
	}

	refreshToken, refreshHash, err := h.Auth.NewRefreshToken()
	if err != nil {
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": fiber.Map{"code": "INTERNAL_ERROR", "message": "unable to create refresh token"}})
	}

	if _, err := h.Queries.CreateRefreshToken(ctx, db.CreateRefreshTokenParams{UserID: user.ID, TokenHash: refreshHash, ExpiresAt: pgtype.Timestamptz{Time: time.Now().UTC().Add(h.Auth.RefreshTTL), Valid: true}}); err != nil {
		return h.mapDBError(c, err)
	}

	h.setRefreshCookie(c, refreshToken)
	return c.JSON(fiber.Map{"access_token": accessToken})
}

func (h *AuthHandler) Refresh(c *fiber.Ctx) error {
	plainToken := c.Cookies(h.Config.RefreshCookie)
	if plainToken == "" {
		return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "UNAUTHORIZED", "message": "missing refresh token"}})
	}

	ctx := c.UserContext()
	tokenHash := appauth.HashRefreshToken(plainToken)
	tokenRow, err := h.Queries.GetRefreshTokenByHash(ctx, tokenHash)
	if err != nil {
		return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "TOKEN_EXPIRED", "message": "refresh token is invalid or expired"}})
	}
	if !tokenRow.ExpiresAt.Valid || time.Now().UTC().After(tokenRow.ExpiresAt.Time) {
		_, _ = h.Queries.DeleteRefreshTokenByID(ctx, tokenRow.ID)
		return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "TOKEN_EXPIRED", "message": "refresh token is invalid or expired"}})
	}

	user, err := h.Queries.GetUserByID(ctx, tokenRow.UserID)
	if err != nil {
		return c.Status(http.StatusUnauthorized).JSON(fiber.Map{"error": fiber.Map{"code": "TOKEN_EXPIRED", "message": "refresh token is invalid or expired"}})
	}

	_, _ = h.Queries.DeleteRefreshTokenByID(ctx, tokenRow.ID)
	refreshToken, refreshHash, err := h.Auth.NewRefreshToken()
	if err != nil {
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": fiber.Map{"code": "INTERNAL_ERROR", "message": "unable to create refresh token"}})
	}
	if _, err := h.Queries.CreateRefreshToken(ctx, db.CreateRefreshTokenParams{UserID: user.ID, TokenHash: refreshHash, ExpiresAt: pgtype.Timestamptz{Time: time.Now().UTC().Add(h.Auth.RefreshTTL), Valid: true}}); err != nil {
		return h.mapDBError(c, err)
	}

	accessToken, err := h.Auth.CreateAccessToken(pgUUID(user.ID), user.Email)
	if err != nil {
		return c.Status(http.StatusInternalServerError).JSON(fiber.Map{"error": fiber.Map{"code": "INTERNAL_ERROR", "message": "unable to create access token"}})
	}

	h.setRefreshCookie(c, refreshToken)
	return c.JSON(fiber.Map{"access_token": accessToken})
}

func (h *AuthHandler) setRefreshCookie(c *fiber.Ctx, value string) {
	c.Cookie(&fiber.Cookie{
		Name:     h.Config.RefreshCookie,
		Value:    value,
		HTTPOnly: true,
		Secure:   h.Config.FoodAPIKey != "", // secure in production (when API key is set)
		SameSite: "Strict",
		Path:     "/api/v1/auth",
		Expires:  time.Now().UTC().Add(h.Auth.RefreshTTL),
	})
}

func (h *AuthHandler) mapDBError(c *fiber.Ctx, err error) error {
	code := "INTERNAL_ERROR"
	status := http.StatusInternalServerError
	message := "database operation failed"

	// Extract useful info from DB errors
	errStr := err.Error()
	if strings.Contains(errStr, "unique") || strings.Contains(errStr, "duplicate") {
		if strings.Contains(errStr, "email") {
			code = "EMAIL_EXISTS"
			status = http.StatusConflict
			message = "email already registered"
		}
	}

	return c.Status(status).JSON(fiber.Map{"error": fiber.Map{"code": code, "message": message}})
}

func pgUUID(value pgtype.UUID) uuid.UUID {
	return uuid.UUID(value.Bytes)
}

func NewAuthHandler(q *db.Queries, authManager appauth.Manager, cfg config.Config) *AuthHandler {
	return &AuthHandler{Queries: q, Auth: authManager, Config: cfg}
}
