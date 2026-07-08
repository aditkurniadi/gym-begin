-- +goose Up
-- Add index for user profile lookups by user_id
CREATE INDEX IF NOT EXISTS idx_user_profiles_user_id ON user_profiles (user_id);

-- Add index for frequent exercise lookups by slug or name
CREATE INDEX IF NOT EXISTS idx_exercises_slug ON exercises (slug);
CREATE INDEX IF NOT EXISTS idx_exercises_name ON exercises USING btree (name);

-- Add index for template queries by split type and experience level
CREATE INDEX IF NOT EXISTS idx_workout_templates_split_exp ON workout_templates (split_type, experience_level);

-- Add index for finding planned sessions by weekly plan
CREATE INDEX IF NOT EXISTS idx_planned_sessions_weekly_plan_id ON planned_sessions (weekly_plan_id);

-- Add index for finding logged sets by session
CREATE INDEX IF NOT EXISTS idx_set_logs_workout_session_id ON set_logs (workout_session_id);

-- Add index for nutrition lookups by user and date
CREATE INDEX IF NOT EXISTS idx_food_logs_user_date ON food_logs (user_id, logged_date);

-- Add index for fast food search by name
CREATE INDEX IF NOT EXISTS idx_food_items_name ON food_items USING btree (name);


-- +goose Down
DROP INDEX IF EXISTS idx_food_items_name;
DROP INDEX IF EXISTS idx_food_logs_user_date;
DROP INDEX IF EXISTS idx_set_logs_workout_session_id;
DROP INDEX IF EXISTS idx_planned_sessions_weekly_plan_id;
DROP INDEX IF EXISTS idx_workout_templates_split_exp;
DROP INDEX IF EXISTS idx_exercises_name;
DROP INDEX IF EXISTS idx_exercises_slug;
DROP INDEX IF EXISTS idx_user_profiles_user_id;
