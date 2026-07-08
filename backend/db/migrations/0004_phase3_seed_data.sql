-- +goose Up
INSERT INTO muscles (name, slug, "group")
VALUES
    ('Chest', 'chest', 'chest'),
    ('Back', 'back', 'back'),
    ('Shoulders', 'shoulders', 'shoulders'),
    ('Arms', 'arms', 'arms'),
    ('Legs', 'legs', 'legs'),
    ('Core', 'core', 'core'),
    ('Full Body', 'full-body', 'full_body')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO equipment (name, slug)
VALUES
    ('Dumbbell', 'dumbbell'),
    ('Barbell', 'barbell'),
    ('Bench', 'bench'),
    ('Bodyweight', 'bodyweight')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO exercises (slug, name, description, difficulty, movement_pattern, media_url, form_cues, common_mistakes)
VALUES
    ('push-up', 'Push-Up', 'A bodyweight horizontal pressing movement.', 'beginner', 'push', 'https://cdn.example.com/exercises/push-up.gif', '["Keep a straight line from head to heels","Lower chest under control","Press through the floor"]'::jsonb, '["Sagging hips","Flaring elbows too wide"]'::jsonb),
    ('dumbbell-bench-press', 'Dumbbell Bench Press', 'A dumbbell pressing movement for the chest.', 'beginner', 'push', 'https://cdn.example.com/exercises/dumbbell-bench-press.gif', '["Pin shoulder blades back","Lower dumbbells with control","Drive up through chest and triceps"]'::jsonb, '["Letting wrists collapse","Bouncing at the bottom"]'::jsonb),
    ('goblet-squat', 'Goblet Squat', 'A front-loaded squat pattern for beginners.', 'beginner', 'squat', 'https://cdn.example.com/exercises/goblet-squat.gif', '["Brace the core before descending","Keep chest tall","Drive knees out over toes"]'::jsonb, '["Heels lifting","Rounding the lower back"]'::jsonb),
    ('romanian-deadlift', 'Romanian Deadlift', 'A hip hinge that targets hamstrings and glutes.', 'beginner', 'hinge', 'https://cdn.example.com/exercises/romanian-deadlift.gif', '["Hinge at the hips","Keep the bar close to the legs","Stop when hamstrings limit motion"]'::jsonb, '["Squatting the movement","Rounding the back"]'::jsonb),
    ('seated-cable-row', 'Seated Cable Row', 'A horizontal pulling movement for the back.', 'beginner', 'pull', 'https://cdn.example.com/exercises/seated-cable-row.gif', '["Sit tall and brace","Pull elbows back","Squeeze shoulder blades together"]'::jsonb, '["Using momentum","Shrugging shoulders"]'::jsonb)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.slug = 'chest'
WHERE e.slug = 'push-up'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.slug = 'chest'
WHERE e.slug = 'dumbbell-bench-press'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.slug = 'legs'
WHERE e.slug = 'goblet-squat'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.slug = 'back'
WHERE e.slug = 'romanian-deadlift'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_muscles (exercise_id, muscle_id, role)
SELECT e.id, m.id, 'primary'
FROM exercises e
JOIN muscles m ON m.slug = 'back'
WHERE e.slug = 'seated-cable-row'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_equipment (exercise_id, equipment_id)
SELECT e.id, eq.id
FROM exercises e
JOIN equipment eq ON eq.slug = 'bodyweight'
WHERE e.slug = 'push-up'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_equipment (exercise_id, equipment_id)
SELECT e.id, eq.id
FROM exercises e
JOIN equipment eq ON eq.slug IN ('dumbbell', 'bench')
WHERE e.slug = 'dumbbell-bench-press'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_equipment (exercise_id, equipment_id)
SELECT e.id, eq.id
FROM exercises e
JOIN equipment eq ON eq.slug = 'dumbbell'
WHERE e.slug = 'goblet-squat'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_equipment (exercise_id, equipment_id)
SELECT e.id, eq.id
FROM exercises e
JOIN equipment eq ON eq.slug = 'barbell'
WHERE e.slug = 'romanian-deadlift'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_equipment (exercise_id, equipment_id)
SELECT e.id, eq.id
FROM exercises e
JOIN equipment eq ON eq.slug = 'bench'
WHERE e.slug = 'seated-cable-row'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_variations (parent_exercise_id, variation_exercise_id, variation_type)
SELECT parent.id, child.id, 'regression'
FROM exercises parent
JOIN exercises child ON child.slug = 'push-up'
WHERE parent.slug = 'dumbbell-bench-press'
ON CONFLICT DO NOTHING;

INSERT INTO exercise_variations (parent_exercise_id, variation_exercise_id, variation_type)
SELECT parent.id, child.id, 'progression'
FROM exercises parent
JOIN exercises child ON child.slug = 'dumbbell-bench-press'
WHERE parent.slug = 'push-up'
ON CONFLICT DO NOTHING;

INSERT INTO workout_templates (name, description, split_type, days_per_week, experience_level, is_active)
VALUES
    ('Full Body Beginner', 'Beginner full body plan.', 'full_body', 3, 'beginner', TRUE),
    ('Upper Lower Beginner', 'Beginner upper/lower plan.', 'upper_lower', 4, 'beginner', TRUE),
    ('Push Pull Legs Beginner', 'Beginner push/pull/legs plan.', 'push_pull_legs', 5, 'beginner', TRUE)
ON CONFLICT DO NOTHING;

INSERT INTO template_sessions (template_id, day_index, name, focus)
SELECT wt.id, v.day_index, v.name, v.focus
FROM workout_templates wt
JOIN (
    VALUES
        ('full_body', 0, 'Full Body A', 'Squat and press emphasis'),
        ('full_body', 2, 'Full Body B', 'Hinge and row emphasis'),
        ('full_body', 4, 'Full Body C', 'Mixed beginner work'),
        ('upper_lower', 0, 'Upper A', 'Horizontal push and pull'),
        ('upper_lower', 1, 'Lower A', 'Squat focus'),
        ('upper_lower', 3, 'Upper B', 'Shoulders and back'),
        ('upper_lower', 4, 'Lower B', 'Hinge focus'),
        ('push_pull_legs', 0, 'Push', 'Chest, shoulders, triceps'),
        ('push_pull_legs', 1, 'Pull', 'Back and biceps'),
        ('push_pull_legs', 2, 'Legs', 'Quads, glutes, hamstrings')
) AS v(split_type, day_index, name, focus) ON v.split_type::split_type = wt.split_type
ON CONFLICT DO NOTHING;

INSERT INTO template_session_exercises (template_session_id, exercise_id, order_index, default_sets, default_reps, rest_seconds)
SELECT ts.id, e.id, v.order_index, v.default_sets, v.default_reps, v.rest_seconds
FROM template_sessions ts
JOIN workout_templates wt ON wt.id = ts.template_id
JOIN (
    VALUES
        ('Full Body A', 'goblet-squat', 0, 3, 10, 90),
        ('Full Body A', 'dumbbell-bench-press', 1, 3, 10, 90),
        ('Full Body A', 'seated-cable-row', 2, 3, 10, 75),
        ('Full Body B', 'romanian-deadlift', 0, 3, 10, 90),
        ('Full Body B', 'push-up', 1, 3, 12, 60),
        ('Full Body B', 'goblet-squat', 2, 3, 10, 90),
        ('Upper A', 'dumbbell-bench-press', 0, 3, 10, 90),
        ('Upper A', 'seated-cable-row', 1, 3, 10, 75),
        ('Lower A', 'goblet-squat', 0, 3, 12, 90),
        ('Lower A', 'romanian-deadlift', 1, 3, 10, 90),
        ('Push', 'dumbbell-bench-press', 0, 3, 10, 90),
        ('Push', 'push-up', 1, 3, 12, 60),
        ('Pull', 'seated-cable-row', 0, 3, 10, 75),
        ('Pull', 'romanian-deadlift', 1, 3, 10, 90),
        ('Legs', 'goblet-squat', 0, 3, 12, 90),
        ('Legs', 'romanian-deadlift', 1, 3, 10, 90)
) AS v(session_name, exercise_slug, order_index, default_sets, default_reps, rest_seconds)
    ON v.session_name = ts.name
JOIN exercises e ON e.slug = v.exercise_slug
ON CONFLICT DO NOTHING;

INSERT INTO food_items (external_id, name, brand, serving_size_g, protein_g, carbs_g, fat_g, calories, created_by_user_id)
VALUES
    ('gymbegin-greek-yogurt', 'Greek Yogurt', 'GymBegin', 170, 17, 6, 0, 100, NULL),
    ('gymbegin-chicken-breast', 'Chicken Breast', 'GymBegin', 100, 31, 0, 3, 165, NULL),
    ('gymbegin-whey-protein', 'Whey Protein Shake', 'GymBegin', 30, 24, 3, 2, 130, NULL)
ON CONFLICT (external_id) DO NOTHING;

-- +goose Down
DELETE FROM food_items WHERE external_id IN ('gymbegin-greek-yogurt', 'gymbegin-chicken-breast', 'gymbegin-whey-protein');
DELETE FROM template_session_exercises WHERE template_session_id IN (SELECT id FROM template_sessions WHERE name IN ('Full Body A', 'Full Body B', 'Full Body C', 'Upper A', 'Lower A', 'Upper B', 'Lower B', 'Push', 'Pull', 'Legs'));
DELETE FROM template_sessions WHERE name IN ('Full Body A', 'Full Body B', 'Full Body C', 'Upper A', 'Lower A', 'Upper B', 'Lower B', 'Push', 'Pull', 'Legs');
DELETE FROM workout_templates WHERE split_type IN ('full_body', 'upper_lower', 'push_pull_legs') AND experience_level = 'beginner';
DELETE FROM exercise_variations WHERE variation_type IN ('regression', 'progression') AND parent_exercise_id IN (SELECT id FROM exercises WHERE slug IN ('dumbbell-bench-press', 'push-up'));
DELETE FROM exercise_equipment WHERE exercise_id IN (SELECT id FROM exercises WHERE slug IN ('push-up', 'dumbbell-bench-press', 'goblet-squat', 'romanian-deadlift', 'seated-cable-row'));
DELETE FROM exercise_muscles WHERE exercise_id IN (SELECT id FROM exercises WHERE slug IN ('push-up', 'dumbbell-bench-press', 'goblet-squat', 'romanian-deadlift', 'seated-cable-row'));
DELETE FROM exercises WHERE slug IN ('push-up', 'dumbbell-bench-press', 'goblet-squat', 'romanian-deadlift', 'seated-cable-row');
DELETE FROM equipment WHERE slug IN ('dumbbell', 'barbell', 'bench', 'bodyweight');
DELETE FROM muscles WHERE slug IN ('chest', 'back', 'shoulders', 'arms', 'legs', 'core', 'full-body');