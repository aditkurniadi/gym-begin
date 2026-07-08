-- name: CreateUser :one
INSERT INTO users (email, password_hash)
VALUES ($1, $2)
RETURNING id, email, password_hash, created_at, updated_at;

-- name: GetUserByEmail :one
SELECT id, email, password_hash, created_at, updated_at
FROM users
WHERE email = $1;

-- name: GetUserByID :one
SELECT id, email, password_hash, created_at, updated_at
FROM users
WHERE id = $1;

-- name: CreateUserProfile :one
INSERT INTO user_profiles (user_id, onboarding_completed)
VALUES ($1, $2)
RETURNING user_id, display_name, experience_level, goal, body_weight_kg, protein_target_g, training_days_per_week, onboarding_completed, created_at, updated_at;

-- name: GetUserProfile :one
SELECT user_id, display_name, experience_level, goal, body_weight_kg, protein_target_g, training_days_per_week, onboarding_completed, created_at, updated_at
FROM user_profiles
WHERE user_id = $1;

-- name: UpdateUserProfile :one
UPDATE user_profiles
SET display_name = $2,
    experience_level = $3,
    goal = $4,
    body_weight_kg = $5,
    protein_target_g = $6,
    training_days_per_week = $7,
    onboarding_completed = $8,
    updated_at = NOW()
WHERE user_id = $1
RETURNING user_id, display_name, experience_level, goal, body_weight_kg, protein_target_g, training_days_per_week, onboarding_completed, created_at, updated_at;

-- name: MarkOnboardingComplete :one
UPDATE user_profiles
SET onboarding_completed = TRUE,
    updated_at = NOW()
WHERE user_id = $1
RETURNING user_id, display_name, experience_level, goal, body_weight_kg, protein_target_g, training_days_per_week, onboarding_completed, created_at, updated_at;

-- name: CreateRefreshToken :one
INSERT INTO refresh_tokens (user_id, token_hash, expires_at)
VALUES ($1, $2, $3)
RETURNING id, user_id, token_hash, expires_at, created_at;

-- name: GetRefreshTokenByHash :one
SELECT id, user_id, token_hash, expires_at, created_at
FROM refresh_tokens
WHERE token_hash = $1;

-- name: DeleteRefreshTokenByID :execrows
DELETE FROM refresh_tokens
WHERE id = $1;

-- name: DeleteRefreshTokensForUser :execrows
DELETE FROM refresh_tokens
WHERE user_id = $1;
