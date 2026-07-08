-- name: CreateFoodItem :one
INSERT INTO food_items (external_id, name, brand, serving_size_g, protein_g, carbs_g, fat_g, calories, created_by_user_id)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
RETURNING id, external_id, name, brand, serving_size_g, protein_g, carbs_g, fat_g, calories, is_high_protein, created_by_user_id, created_at;

-- name: SearchFoodItems :many
SELECT id, external_id, name, brand, serving_size_g, protein_g, carbs_g, fat_g, calories, is_high_protein, created_by_user_id, created_at
FROM food_items
WHERE (
    sqlc.narg(search)::text IS NULL OR name ILIKE '%' || sqlc.narg(search)::text || '%'
)
AND (
    sqlc.narg(high_protein)::bool IS NULL OR is_high_protein = sqlc.narg(high_protein)::bool
)
ORDER BY name ASC
LIMIT sqlc.arg(page_limit) OFFSET sqlc.arg(page_offset);

-- name: GetFoodItemByID :one
SELECT id, external_id, name, brand, serving_size_g, protein_g, carbs_g, fat_g, calories, is_high_protein, created_by_user_id, created_at
FROM food_items
WHERE id = $1;

-- name: CreateFoodLog :one
INSERT INTO food_logs (user_id, food_item_id, logged_date, meal_type, servings, notes)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING id, user_id, food_item_id, logged_date, meal_type, servings, notes, created_at;

-- name: GetFoodSummaryForDate :one
SELECT
    COALESCE(SUM(fl.servings * fi.protein_g), 0) AS total_protein_g,
    COALESCE(SUM(fl.servings * fi.calories), 0) AS total_calories,
    COALESCE(SUM(fl.servings * fi.carbs_g), 0) AS total_carbs_g,
    COALESCE(SUM(fl.servings * fi.fat_g), 0) AS total_fat_g,
    COALESCE(SUM(CASE WHEN fi.is_high_protein THEN fl.servings ELSE 0 END), 0) AS high_protein_servings
FROM food_logs fl
JOIN food_items fi ON fi.id = fl.food_item_id
WHERE fl.user_id = $1 AND fl.logged_date = $2;

-- name: ListFoodLogsForDate :many
SELECT id, user_id, food_item_id, logged_date, meal_type, servings, notes, created_at
FROM food_logs
WHERE user_id = $1 AND logged_date = $2
ORDER BY created_at ASC;

-- name: GetFoodLogByID :one
SELECT id, user_id, food_item_id, logged_date, meal_type, servings, notes, created_at
FROM food_logs
WHERE id = $1 AND user_id = $2;

-- name: UpdateFoodLog :one
UPDATE food_logs
SET food_item_id = $3,
    logged_date = $4,
    meal_type = $5,
    servings = $6,
    notes = $7
WHERE id = $1 AND user_id = $2
RETURNING id, user_id, food_item_id, logged_date, meal_type, servings, notes, created_at;

-- name: DeleteFoodLog :execrows
DELETE FROM food_logs
WHERE id = $1 AND user_id = $2;

-- name: ListRecentFoodItems :many
SELECT DISTINCT fi.id, fi.external_id, fi.name, fi.brand, fi.serving_size_g, fi.protein_g, fi.carbs_g, fi.fat_g, fi.calories, fi.is_high_protein, fi.created_by_user_id, fi.created_at
FROM food_logs fl
JOIN food_items fi ON fi.id = fl.food_item_id
WHERE fl.user_id = $1
ORDER BY fi.name ASC
LIMIT $2;
