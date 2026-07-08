-- +goose Up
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

-- +goose Down
DROP TYPE IF EXISTS meal_type;
DROP TYPE IF EXISTS workout_status;
DROP TYPE IF EXISTS session_status;
DROP TYPE IF EXISTS plan_status;
DROP TYPE IF EXISTS split_type;
DROP TYPE IF EXISTS variation_type;
DROP TYPE IF EXISTS muscle_role;
DROP TYPE IF EXISTS muscle_group;
DROP TYPE IF EXISTS difficulty_level;
DROP TYPE IF EXISTS movement_pattern;
DROP TYPE IF EXISTS fitness_goal;
DROP TYPE IF EXISTS experience_level;
DROP EXTENSION IF EXISTS pg_trgm;
DROP EXTENSION IF EXISTS pgcrypto;
