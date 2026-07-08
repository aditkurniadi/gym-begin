-- +goose Up
ALTER TABLE exercises ADD COLUMN IF NOT EXISTS created_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE exercises ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE workout_templates ADD COLUMN IF NOT EXISTS created_by_user_id UUID REFERENCES users(id) ON DELETE CASCADE;

CREATE TABLE user_workout_schedules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    day_of_week SMALLINT NOT NULL CHECK (day_of_week >= 0 AND day_of_week <= 6),
    routine_id UUID NOT NULL REFERENCES workout_templates(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, day_of_week)
);

CREATE INDEX IF NOT EXISTS idx_exercises_created_by ON exercises (created_by_user_id);
CREATE INDEX IF NOT EXISTS idx_workout_templates_created_by ON workout_templates (created_by_user_id);
CREATE INDEX IF NOT EXISTS idx_user_workout_schedules_user ON user_workout_schedules (user_id);

-- +goose Down
DROP INDEX IF EXISTS idx_user_workout_schedules_user;
DROP INDEX IF EXISTS idx_workout_templates_created_by;
DROP INDEX IF EXISTS idx_exercises_created_by;
DROP TABLE IF EXISTS user_workout_schedules;
ALTER TABLE workout_templates DROP COLUMN IF EXISTS created_by_user_id;
ALTER TABLE exercises DROP COLUMN IF EXISTS notes;
ALTER TABLE exercises DROP COLUMN IF EXISTS created_by_user_id;
