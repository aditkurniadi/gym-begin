-- name: CreateWeeklyPlan :one
INSERT INTO weekly_plans (user_id, template_id, week_start_date, status)
VALUES ($1, $2, $3, $4)
RETURNING id, user_id, template_id, week_start_date, status, created_at;

-- name: GetActiveTemplateBySplitType :one
SELECT id, name, description, split_type, days_per_week, experience_level, is_active, created_by_user_id
FROM workout_templates
WHERE split_type = $1
  AND experience_level = $2
  AND is_active = TRUE
  AND created_by_user_id IS NULL
ORDER BY days_per_week ASC
LIMIT 1;

-- name: GetWorkoutTemplateByID :one
SELECT id, name, description, split_type, days_per_week, experience_level, is_active, created_by_user_id
FROM workout_templates
WHERE id = $1;

-- name: ListTemplateSessions :many
SELECT id, template_id, day_index, name, focus
FROM template_sessions
WHERE template_id = $1
ORDER BY day_index ASC;

-- name: ListTemplateSessionExercises :many
SELECT
    tse.id,
    tse.template_session_id,
    tse.exercise_id,
    e.slug,
    e.name,
    tse.order_index,
    tse.default_sets,
    tse.default_reps,
    tse.rest_seconds
FROM template_session_exercises tse
JOIN exercises e ON e.id = tse.exercise_id
WHERE tse.template_session_id = $1
ORDER BY tse.order_index ASC;

-- name: ListWeeklyPlanSessions :many
SELECT id, weekly_plan_id, template_session_id, scheduled_date, name, status
FROM planned_sessions
WHERE weekly_plan_id = $1
ORDER BY scheduled_date ASC, name ASC;

-- name: ListPlannedSessionExercisesWithExercise :many
SELECT
    se.id,
    se.planned_session_id,
    se.exercise_id,
    e.slug,
    e.name,
    se.order_index,
    se.target_sets,
    se.target_reps,
    se.rest_seconds
FROM session_exercises se
JOIN exercises e ON e.id = se.exercise_id
WHERE se.planned_session_id = $1
ORDER BY se.order_index ASC;

-- name: GetCurrentWeeklyPlan :one
SELECT id, user_id, template_id, week_start_date, status, created_at
FROM weekly_plans
WHERE user_id = $1
  AND week_start_date = $2
  AND status = 'active';

-- name: SupersedeWeeklyPlan :execrows
UPDATE weekly_plans
SET status = 'superseded'
WHERE user_id = $1
  AND week_start_date = $2
  AND status = 'active';

-- name: CreatePlannedSession :one
INSERT INTO planned_sessions (weekly_plan_id, template_session_id, scheduled_date, name, status)
VALUES ($1, $2, $3, $4, $5)
RETURNING id, weekly_plan_id, template_session_id, scheduled_date, name, status;

-- name: CreateSessionExercise :one
INSERT INTO session_exercises (planned_session_id, exercise_id, order_index, target_sets, target_reps, rest_seconds)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id, planned_session_id, exercise_id, order_index, target_sets, target_reps, rest_seconds;

-- name: GetSessionByID :one
SELECT id, weekly_plan_id, template_session_id, scheduled_date, name, status
FROM planned_sessions
WHERE id = $1;

-- name: GetPlannedSessionOwner :one
SELECT wp.user_id
FROM planned_sessions ps
JOIN weekly_plans wp ON wp.id = ps.weekly_plan_id
WHERE ps.id = $1;

-- name: ListSessionExercises :many
SELECT id, planned_session_id, exercise_id, order_index, target_sets, target_reps, rest_seconds
FROM session_exercises
WHERE planned_session_id = $1
ORDER BY order_index ASC;

-- name: ReplaceSessionExercises :execrows
DELETE FROM session_exercises
WHERE planned_session_id = $1;

-- name: UpdatePlannedSessionStatus :one
UPDATE planned_sessions
SET status = $2
WHERE id = $1
RETURNING id, weekly_plan_id, template_session_id, scheduled_date, name, status;

-- name: CreateWorkoutSession :one
INSERT INTO workout_sessions (user_id, planned_session_id, started_at, status)
VALUES ($1, $2, $3, $4)
RETURNING id, user_id, planned_session_id, started_at, completed_at, status;

-- name: GetWorkoutSession :one
SELECT id, user_id, planned_session_id, started_at, completed_at, status
FROM workout_sessions
WHERE id = $1;

-- name: CreateSetLog :one
INSERT INTO set_logs (workout_session_id, exercise_id, set_number, reps, weight_kg, rpe)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id, workout_session_id, exercise_id, set_number, reps, weight_kg, rpe, completed_at;

-- name: ListWorkoutSetLogs :many
SELECT id, workout_session_id, exercise_id, set_number, reps, weight_kg, rpe, completed_at
FROM set_logs
WHERE workout_session_id = $1
ORDER BY exercise_id, set_number;

-- name: CompleteWorkoutSession :one
UPDATE workout_sessions
SET status = 'completed', completed_at = $2
WHERE id = $1
RETURNING id, user_id, planned_session_id, started_at, completed_at, status;

-- name: ListWorkoutSessionsHistory :many
SELECT ws.id, ws.user_id, ws.planned_session_id, ws.started_at, ws.completed_at, ws.status, ps.name as planned_session_name
FROM workout_sessions ws
LEFT JOIN planned_sessions ps ON ws.planned_session_id = ps.id
WHERE ws.user_id = $1
  AND ws.status = 'completed'
ORDER BY ws.started_at DESC
LIMIT $2 OFFSET $3;
