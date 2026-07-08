-- +goose Up
CREATE TABLE weekly_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    template_id UUID REFERENCES workout_templates(id) ON DELETE SET NULL,
    week_start_date DATE NOT NULL,
    status plan_status NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Partial unique index: only one active plan per user per week, allows superseded plans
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

CREATE INDEX idx_planned_sessions_date ON planned_sessions (scheduled_date);
CREATE INDEX idx_workout_sessions_user ON workout_sessions (user_id, started_at DESC);
CREATE INDEX idx_food_logs_user_date ON food_logs (user_id, logged_date);
CREATE INDEX idx_food_items_name_trgm ON food_items USING gin (name gin_trgm_ops);
CREATE INDEX idx_food_items_high_protein ON food_items (is_high_protein) WHERE is_high_protein = TRUE;
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens (user_id);

-- +goose Down
DROP INDEX IF EXISTS idx_weekly_plans_user_week_active;
DROP INDEX IF EXISTS idx_refresh_tokens_user;
DROP INDEX IF EXISTS idx_food_items_high_protein;
DROP INDEX IF EXISTS idx_food_items_name_trgm;
DROP INDEX IF EXISTS idx_food_logs_user_date;
DROP INDEX IF EXISTS idx_workout_sessions_user;
DROP INDEX IF EXISTS idx_planned_sessions_date;
DROP TABLE IF EXISTS user_favorite_exercises;
DROP TABLE IF EXISTS food_logs;
DROP TABLE IF EXISTS food_items;
DROP TABLE IF EXISTS set_logs;
DROP TABLE IF EXISTS workout_sessions;
DROP TABLE IF EXISTS session_exercises;
DROP TABLE IF EXISTS planned_sessions;
DROP TABLE IF EXISTS weekly_plans;
