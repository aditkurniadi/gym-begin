-- +goose Up
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_profiles (
    user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    display_name VARCHAR(100),
    experience_level experience_level,
    goal fitness_goal,
    body_weight_kg DECIMAL(5,2) CHECK (body_weight_kg IS NULL OR (body_weight_kg >= 30.00 AND body_weight_kg <= 300.00)),
    protein_target_g INTEGER CHECK (protein_target_g IS NULL OR protein_target_g > 0),
    training_days_per_week SMALLINT CHECK (training_days_per_week IS NULL OR (training_days_per_week >= 2 AND training_days_per_week <= 6)),
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash VARCHAR(255) NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE muscles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    "group" muscle_group NOT NULL
);

CREATE TABLE equipment (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) UNIQUE NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL
);

CREATE TABLE exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug VARCHAR(150) UNIQUE NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    difficulty difficulty_level NOT NULL DEFAULT 'beginner',
    movement_pattern movement_pattern NOT NULL,
    form_cues JSONB NOT NULL DEFAULT '[]'::jsonb,
    common_mistakes JSONB NOT NULL DEFAULT '[]'::jsonb,
    media_url VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE exercise_muscles (
    exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    muscle_id UUID NOT NULL REFERENCES muscles(id) ON DELETE CASCADE,
    role muscle_role NOT NULL,
    PRIMARY KEY (exercise_id, muscle_id)
);

CREATE TABLE exercise_equipment (
    exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    equipment_id UUID NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    PRIMARY KEY (exercise_id, equipment_id)
);

CREATE TABLE exercise_variations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    variation_exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    variation_type variation_type NOT NULL,
    UNIQUE (parent_exercise_id, variation_exercise_id)
);

CREATE TABLE workout_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    description TEXT,
    split_type split_type NOT NULL,
    days_per_week SMALLINT NOT NULL,
    experience_level experience_level NOT NULL DEFAULT 'beginner',
    is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE template_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_id UUID NOT NULL REFERENCES workout_templates(id) ON DELETE CASCADE,
    day_index SMALLINT NOT NULL,
    name VARCHAR(100) NOT NULL,
    focus VARCHAR(200)
);

CREATE TABLE template_session_exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    template_session_id UUID NOT NULL REFERENCES template_sessions(id) ON DELETE CASCADE,
    exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
    order_index SMALLINT NOT NULL,
    default_sets SMALLINT NOT NULL DEFAULT 3,
    default_reps SMALLINT NOT NULL DEFAULT 10,
    rest_seconds SMALLINT NOT NULL DEFAULT 90
);

CREATE INDEX idx_exercises_name_trgm ON exercises USING gin (name gin_trgm_ops);
CREATE INDEX idx_exercises_pattern ON exercises (movement_pattern);
CREATE INDEX idx_exercises_difficulty ON exercises (difficulty);

-- +goose Down
DROP INDEX IF EXISTS idx_exercises_difficulty;
DROP INDEX IF EXISTS idx_exercises_pattern;
DROP INDEX IF EXISTS idx_exercises_name_trgm;
DROP TABLE IF EXISTS template_session_exercises;
DROP TABLE IF EXISTS template_sessions;
DROP TABLE IF EXISTS workout_templates;
DROP TABLE IF EXISTS exercise_variations;
DROP TABLE IF EXISTS exercise_equipment;
DROP TABLE IF EXISTS exercise_muscles;
DROP TABLE IF EXISTS exercises;
DROP TABLE IF EXISTS equipment;
DROP TABLE IF EXISTS muscles;
DROP TABLE IF EXISTS refresh_tokens;
DROP TABLE IF EXISTS user_profiles;
DROP TABLE IF EXISTS users;
