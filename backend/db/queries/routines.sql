-- name: CreateRoutine :one
INSERT INTO workout_templates (name, description, split_type, days_per_week, experience_level, created_by_user_id)
VALUES ($1, $2, 'full_body', 1, 'beginner', $3)
RETURNING id, name, description, split_type, days_per_week, experience_level, created_by_user_id, is_active;

-- name: ListUserRoutines :many
SELECT wt.id, wt.name, wt.description, wt.split_type, wt.days_per_week, wt.experience_level, wt.created_by_user_id, wt.is_active,
       COALESCE(ec.exercise_count, 0) AS exercise_count
FROM workout_templates wt
LEFT JOIN (
    SELECT ts.template_id, COUNT(tse.id) AS exercise_count
    FROM template_sessions ts
    LEFT JOIN template_session_exercises tse ON tse.template_session_id = ts.id
    GROUP BY ts.template_id
) ec ON ec.template_id = wt.id
WHERE wt.created_by_user_id = $1
ORDER BY wt.name ASC;

-- name: GetRoutineByID :one
SELECT id, name, description, split_type, days_per_week, experience_level, created_by_user_id, is_active
FROM workout_templates
WHERE id = $1 AND created_by_user_id = $2;

-- name: UpdateRoutine :one
UPDATE workout_templates
SET name = $2,
    description = $3
WHERE id = $1 AND created_by_user_id = $4
RETURNING id, name, description, split_type, days_per_week, experience_level, created_by_user_id, is_active;

-- name: DeleteRoutine :execrows
DELETE FROM workout_templates
WHERE id = $1 AND created_by_user_id = $2;

-- name: CreateDefaultSession :one
INSERT INTO template_sessions (template_id, day_index, name, focus)
VALUES ($1, 0, 'Workout', NULL)
RETURNING id, template_id, day_index, name, focus;

-- name: AddRoutineExercise :one
INSERT INTO template_session_exercises (template_session_id, exercise_id, order_index, default_sets, default_reps, rest_seconds)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id, template_session_id, exercise_id, order_index, default_sets, default_reps, rest_seconds;

-- name: ListRoutineExercises :many
SELECT tse.id, tse.template_session_id, tse.exercise_id,
       e.slug, e.name, e.media_url, e.difficulty,
       tse.order_index, tse.default_sets, tse.default_reps, tse.rest_seconds
FROM template_session_exercises tse
JOIN exercises e ON e.id = tse.exercise_id
WHERE tse.template_session_id = $1
ORDER BY tse.order_index ASC;

-- name: GetRoutineSession :one
SELECT id, template_id, day_index, name, focus
FROM template_sessions
WHERE template_id = $1
LIMIT 1;

-- name: UpdateRoutineExercise :one
UPDATE template_session_exercises
SET default_sets = $3,
    default_reps = $4,
    rest_seconds = $5,
    order_index = $6
WHERE id = $1 AND template_session_id = $2
RETURNING id, template_session_id, exercise_id, order_index, default_sets, default_reps, rest_seconds;

-- name: RemoveRoutineExercise :execrows
DELETE FROM template_session_exercises
WHERE id = $1 AND template_session_id = $2;

-- name: UpsertWorkoutSchedule :one
INSERT INTO user_workout_schedules (user_id, day_of_week, routine_id)
VALUES ($1, $2, $3)
ON CONFLICT (user_id, day_of_week)
DO UPDATE SET routine_id = $3
RETURNING id, user_id, day_of_week, routine_id;

-- name: GetUserWorkoutSchedule :many
SELECT uws.id, uws.user_id, uws.day_of_week, uws.routine_id,
       wt.name AS routine_name
FROM user_workout_schedules uws
JOIN workout_templates wt ON wt.id = uws.routine_id
WHERE uws.user_id = $1
ORDER BY uws.day_of_week ASC;

-- name: GetScheduleForDay :many
SELECT uws.id, uws.user_id, uws.day_of_week, uws.routine_id,
       wt.name AS routine_name
FROM user_workout_schedules uws
JOIN workout_templates wt ON wt.id = uws.routine_id
WHERE uws.user_id = $1 AND uws.day_of_week = $2;

-- name: ClearDaySchedule :execrows
DELETE FROM user_workout_schedules
WHERE user_id = $1 AND day_of_week = $2;

-- name: ClearAllSchedules :execrows
DELETE FROM user_workout_schedules
WHERE user_id = $1;

-- name: GetWorkoutTemplateOwner :one
SELECT created_by_user_id FROM workout_templates WHERE id = $1;
