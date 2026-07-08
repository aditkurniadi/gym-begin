-- name: ListExercises :many
SELECT
    e.id,
    e.slug,
    e.name,
    e.description,
    e.difficulty,
    e.movement_pattern,
    e.media_url,
    e.form_cues,
    e.common_mistakes,
    e.created_at,
    e.updated_at
FROM exercises e
WHERE (
    sqlc.narg(search)::text IS NULL OR e.name ILIKE '%' || sqlc.narg(search)::text || '%'
)
AND (
    sqlc.narg(difficulty)::difficulty_level IS NULL OR e.difficulty = sqlc.narg(difficulty)::difficulty_level
)
AND (
    sqlc.narg(pattern)::movement_pattern IS NULL OR e.movement_pattern = sqlc.narg(pattern)::movement_pattern
)
ORDER BY e.name ASC
LIMIT sqlc.arg(page_limit) OFFSET sqlc.arg(page_offset);

-- name: GetExerciseBySlug :one
SELECT id, slug, name, description, difficulty, movement_pattern, media_url, form_cues, common_mistakes, created_at, updated_at
FROM exercises
WHERE slug = $1;

-- name: GetExerciseByID :one
SELECT id, slug, name, description, difficulty, movement_pattern, media_url, form_cues, common_mistakes, created_at, updated_at
FROM exercises
WHERE id = $1;

-- name: GetExercisePrimaryMuscles :many
SELECT m.id, m.name, m.slug, m."group"
FROM exercise_muscles em
JOIN muscles m ON m.id = em.muscle_id
JOIN exercises e ON e.id = em.exercise_id
WHERE e.slug = $1 AND em.role = 'primary';

-- name: GetExerciseSecondaryMuscles :many
SELECT m.id, m.name, m.slug, m."group"
FROM exercise_muscles em
JOIN muscles m ON m.id = em.muscle_id
JOIN exercises e ON e.id = em.exercise_id
WHERE e.slug = $1 AND em.role = 'secondary';

-- name: GetExerciseEquipment :many
SELECT eq.id, eq.name, eq.slug
FROM exercise_equipment ee
JOIN equipment eq ON eq.id = ee.equipment_id
JOIN exercises e ON e.id = ee.exercise_id
WHERE e.slug = $1;

-- name: GetExerciseVariations :many
SELECT
    v.id,
    v.variation_type,
    ex.slug,
    ex.name,
    ex.difficulty
FROM exercise_variations v
JOIN exercises parent ON parent.id = v.parent_exercise_id
JOIN exercises ex ON ex.id = v.variation_exercise_id
WHERE parent.slug = $1;

-- name: ListExercisesByFilters :many
SELECT DISTINCT
    e.id,
    e.slug,
    e.name,
    e.description,
    e.difficulty,
    e.movement_pattern,
    e.media_url,
    e.form_cues,
    e.common_mistakes,
    e.created_at,
    e.updated_at
FROM exercises e
WHERE (
    sqlc.narg(search)::text IS NULL OR e.name ILIKE '%' || sqlc.narg(search)::text || '%' OR e.slug ILIKE '%' || sqlc.narg(search)::text || '%'
)
AND (
    sqlc.narg(difficulty)::difficulty_level IS NULL OR e.difficulty = sqlc.narg(difficulty)::difficulty_level
)
AND (
    sqlc.narg(pattern)::movement_pattern IS NULL OR e.movement_pattern = sqlc.narg(pattern)::movement_pattern
)
AND (
    sqlc.narg(muscle)::text IS NULL OR EXISTS (
        SELECT 1
        FROM exercise_muscles em
        JOIN muscles m ON m.id = em.muscle_id
        WHERE em.exercise_id = e.id
          AND (m.slug = sqlc.narg(muscle)::text OR m."group"::text = sqlc.narg(muscle)::text)
    )
)
AND (
    sqlc.narg(equipment)::text IS NULL OR EXISTS (
        SELECT 1
        FROM exercise_equipment ee
        JOIN equipment eq ON eq.id = ee.equipment_id
        WHERE ee.exercise_id = e.id
          AND (eq.slug = sqlc.narg(equipment)::text OR eq.name ILIKE '%' || sqlc.narg(equipment)::text || '%')
    )
)
ORDER BY e.name ASC
LIMIT sqlc.arg(page_limit) OFFSET sqlc.arg(page_offset);

-- name: CreateExercise :one
INSERT INTO exercises (slug, name, description, difficulty, movement_pattern, media_url, notes, created_by_user_id)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
RETURNING id, slug, name, description, difficulty, movement_pattern, media_url, notes, created_by_user_id, created_at, updated_at;

-- name: UpdateExercise :one
UPDATE exercises
SET name = $2,
    description = $3,
    difficulty = $4,
    movement_pattern = $5,
    media_url = $6,
    notes = $7,
    updated_at = NOW()
WHERE slug = $1 AND created_by_user_id = $8
RETURNING id, slug, name, description, difficulty, movement_pattern, media_url, notes, created_by_user_id, created_at, updated_at;

-- name: DeleteExercise :execrows
DELETE FROM exercises
WHERE slug = $1 AND created_by_user_id = $2;

-- name: ListUserExercises :many
SELECT id, slug, name, description, difficulty, movement_pattern, media_url, notes, created_by_user_id, created_at, updated_at
FROM exercises
WHERE created_by_user_id = $1
ORDER BY name ASC;

-- name: ListExercisesByIds :many
SELECT id, slug, name, description, difficulty, movement_pattern, media_url, created_at, updated_at
FROM exercises
WHERE id = ANY($1::uuid[])
ORDER BY name ASC;
