CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TYPE experience_level AS ENUM ('beginner', 'intermediate', 'advanced');
CREATE TYPE fitness_goal AS ENUM ('muscle_gain', 'general_fitness', 'fat_loss');
CREATE TYPE movement_pattern AS ENUM ('push', 'pull', 'hinge', 'squat', 'carry', 'core');
CREATE TYPE difficulty_level AS ENUM ('beginner', 'intermediate', 'advanced');
CREATE TYPE muscle_group AS ENUM ('chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'full_body');
CREATE TYPE muscle_role AS ENUM ('primary', 'secondary');
CREATE TYPE variation_type AS ENUM ('regression', 'progression', 'alternate');
CREATE TYPE split_type AS ENUM ('full_body', 'upper_lower', 'push_pull_legs');
CREATE TYPE plan_status AS ENUM ('active', 'superseded', 'completed');
CREATE TYPE session_status AS ENUM ('scheduled', 'in_progress', 'completed', 'skipped');
CREATE TYPE workout_status AS ENUM ('in_progress', 'completed', 'abandoned');
CREATE TYPE meal_type AS ENUM ('breakfast', 'lunch', 'dinner', 'snack');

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
    notes TEXT,
    created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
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
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_by_user_id UUID REFERENCES users(id) ON DELETE CASCADE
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

CREATE TABLE weekly_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    template_id UUID REFERENCES workout_templates(id) ON DELETE SET NULL,
    week_start_date DATE NOT NULL,
    status plan_status NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_weekly_plans_user_week_active ON weekly_plans (user_id, week_start_date) WHERE status = 'active';

CREATE TABLE planned_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    weekly_plan_id UUID NOT NULL REFERENCES weekly_plans(id) ON DELETE CASCADE,
    template_session_id UUID REFERENCES template_sessions(id) ON DELETE SET NULL,
    scheduled_date DATE NOT NULL,
    name VARCHAR(100) NOT NULL,
    status session_status NOT NULL DEFAULT 'scheduled'
);

CREATE TABLE session_exercises (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    planned_session_id UUID NOT NULL REFERENCES planned_sessions(id) ON DELETE CASCADE,
    exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
    order_index SMALLINT NOT NULL,
    target_sets SMALLINT NOT NULL,
    target_reps SMALLINT NOT NULL,
    rest_seconds SMALLINT NOT NULL
);

CREATE TABLE workout_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    planned_session_id UUID REFERENCES planned_sessions(id) ON DELETE SET NULL,
    started_at TIMESTAMPTZ NOT NULL,
    completed_at TIMESTAMPTZ,
    status workout_status NOT NULL DEFAULT 'in_progress'
);

CREATE TABLE set_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workout_session_id UUID NOT NULL REFERENCES workout_sessions(id) ON DELETE CASCADE,
    exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT,
    set_number SMALLINT NOT NULL,
    reps SMALLINT NOT NULL,
    weight_kg DECIMAL(6,2) NOT NULL DEFAULT 0,
    rpe SMALLINT CHECK (rpe IS NULL OR (rpe >= 1 AND rpe <= 10)),
    completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (workout_session_id, exercise_id, set_number)
);

CREATE TABLE food_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    external_id VARCHAR(100) UNIQUE,
    name VARCHAR(300) NOT NULL,
    brand VARCHAR(200),
    serving_size_g DECIMAL(8,2) NOT NULL,
    protein_g DECIMAL(8,2) NOT NULL,
    carbs_g DECIMAL(8,2) NOT NULL,
    fat_g DECIMAL(8,2) NOT NULL,
    calories DECIMAL(8,2) NOT NULL,
    is_high_protein BOOLEAN GENERATED ALWAYS AS (
        protein_g >= 20 OR (serving_size_g > 0 AND protein_g / serving_size_g >= 0.20)
    ) STORED,
    created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE food_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    food_item_id UUID NOT NULL REFERENCES food_items(id) ON DELETE RESTRICT,
    logged_date DATE NOT NULL,
    meal_type meal_type NOT NULL,
    servings DECIMAL(6,2) NOT NULL CHECK (servings > 0),
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE user_favorite_exercises (
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exercise_id UUID NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, exercise_id)
);

CREATE INDEX idx_exercises_name_trgm ON exercises USING gin (name gin_trgm_ops);
CREATE INDEX idx_exercises_pattern ON exercises (movement_pattern);
CREATE INDEX idx_exercises_difficulty ON exercises (difficulty);
CREATE INDEX idx_food_logs_user_date ON food_logs (user_id, logged_date);
CREATE INDEX idx_food_items_name_trgm ON food_items USING gin (name gin_trgm_ops);
CREATE INDEX idx_food_items_high_protein ON food_items (is_high_protein) WHERE is_high_protein = TRUE;
CREATE INDEX idx_planned_sessions_date ON planned_sessions (scheduled_date);
CREATE INDEX idx_workout_sessions_user ON workout_sessions (user_id, started_at DESC);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);

CREATE TABLE user_workout_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day_of_week SMALLINT NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
    routine_id UUID NOT NULL REFERENCES workout_templates(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, day_of_week)
);

CREATE INDEX idx_user_workout_schedules_user ON user_workout_schedules (user_id);
