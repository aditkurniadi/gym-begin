# 03 — Functional Requirements Document (FRD)

| Field | Value |
|---|---|
| **Document ID** | 03_FRD |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Approved for MVP Planning |
| **Last Updated** | 2026-07-05 |
| **Owner** | Lead Architect |
| **Upstream** | [`01_PRD.md`](01_PRD.md), [`02_BRD.md`](02_BRD.md) |
| **Downstream** | [`05_ARCHITECTURE.md`](05_ARCHITECTURE.md), [`04_TRD.md`](04_TRD.md) |

---

## 1. Introduction

This Functional Requirements Document specifies **user flows**, **database schema**, **REST API contracts**, **validation rules**, and **frontend routing** for GymBegin MVP. It is the primary reference for engineering implementation of business rules (BRU-xxx) and product features (PR-xxx).

### 1.1 Scope

| In Scope | Out of Scope |
|---|---|
| User authentication and profile management | OpenAPI YAML generation (deferred to `04_TRD.md`) |
| Exercise library CRUD (read-only for users; admin seed) | Admin CMS UI |
| Weekly plan generation and session customization | Real-time WebSocket updates |
| Active workout set logging | Offline write sync |
| Food search, cache, and daily logging | Custom recipe builder |

---

## 2. System Context

```mermaid
flowchart TB
  User[User_Browser]
  SPA[React_SPA]
  API[GoFiber_API]
  DB[(PostgreSQL)]
  FoodAPI[External_Food_API]
  User --> SPA
  SPA -->|HTTPS_JSON| API
  API --> DB
  API -->|Search_on_cache_miss| FoodAPI
```

### 2.1 Actor Definitions

| Actor | Description |
|---|---|
| **Guest** | Unauthenticated visitor; can access login/register pages only |
| **User** | Authenticated beginner with profile, plans, and logs |
| **System** | Background processes (token refresh, food cache population) |

### 2.2 External Systems

| System | Protocol | Purpose |
|---|---|---|
| USDA FoodData Central | HTTPS REST | Nutrition data for food search |
| Static CDN | HTTPS | Exercise media assets (images/GIFs) |

---

## 3. User Flows

### FR-FLOW-01 — Registration and Authentication

**Actors:** Guest → User  
**PR Trace:** Auth (Section 6.1)  
**Preconditions:** None  

**Registration sequence:**

```mermaid
sequenceDiagram
  participant U as User
  participant SPA as React_SPA
  participant API as GoFiber_API
  participant DB as PostgreSQL
  U->>SPA: Submit email + password
  SPA->>API: POST /api/v1/auth/register
  API->>DB: INSERT users
  API->>DB: INSERT user_profiles (empty)
  API-->>SPA: 201 + access_token + Set-Cookie refresh
  SPA-->>U: Redirect to /onboarding
```

**Login sequence:**

| Step | Action | API | Response |
|---|---|---|---|
| 1 | User submits credentials | `POST /api/v1/auth/login` | 200 + tokens |
| 2 | SPA stores access token in memory | — | — |
| 3 | Refresh token set as httpOnly cookie | `Set-Cookie: refresh_token` | 7-day expiry |
| 4 | Redirect based on profile completeness | — | Incomplete → `/onboarding`; complete → `/dashboard` |

**Token refresh:**

| Parameter | Value |
|---|---|
| Access token TTL | 15 minutes |
| Refresh token TTL | 7 days |
| Algorithm | HS256 |
| Refresh endpoint | `POST /api/v1/auth/refresh` |
| Rotation | New refresh token issued on each refresh; old token invalidated |

**Error cases:**

| Condition | HTTP | Error Code |
|---|---|---|
| Email already registered | 409 | `EMAIL_EXISTS` |
| Invalid credentials | 401 | `INVALID_CREDENTIALS` |
| Expired refresh token | 401 | `TOKEN_EXPIRED` |
| Password < 8 characters | 422 | `VALIDATION_ERROR` |

---

### FR-FLOW-02 — Onboarding Profile and Schedule Wizard

**Actors:** User (first login)  
**PR Trace:** PR-WS-01  
**Preconditions:** Authenticated; `user_profiles.experience_level` is NULL  

**Steps:**

| Step | UI Screen | Data Captured | Validation |
|---|---|---|---|
| 1 | Goal Selection | `goal` enum | Required: `muscle_gain`, `general_fitness`, `fat_loss` |
| 2 | Experience Level | `experience_level` enum | Required: `beginner`, `intermediate` |
| 3 | Training Days | `training_days_per_week` int | Range: 2–6 |
| 4 | Body Metrics | `body_weight_kg` decimal, `display_name` string | Weight: 30–300 kg |
| 5 | Template Preview | Read-only recommendation | Auto-computed from BRU-003 |
| 6 | Confirm | Triggers FR-FLOW-05 | — |

**Post-conditions:**

- `user_profiles` row fully populated
- `protein_target_g` auto-calculated: `body_weight_kg × 1.6` (BRU-005)
- Weekly plan generated via FR-FLOW-05
- User redirected to `/dashboard`

---

### FR-FLOW-03 — Browse and Filter Exercises

**Actors:** User  
**PR Trace:** PR-EX-01  
**Preconditions:** Authenticated  

**Request:**

```
GET /api/v1/exercises?muscle=chest&equipment=dumbbell&pattern=push&difficulty=beginner&search=press&page=1&limit=20
```

**Query parameters:**

| Param | Type | Description |
|---|---|---|
| `muscle` | string | Filter by muscle slug or group |
| `equipment` | string | Filter by equipment slug |
| `pattern` | enum | `push`, `pull`, `hinge`, `squat`, `carry`, `core` |
| `difficulty` | enum | `beginner`, `intermediate`, `advanced` |
| `search` | string | Full-text search on name |
| `page` | int | Default 1 |
| `limit` | int | Default 20, max 50 |

**Response shape:**

```json
{
  "data": [
    {
      "id": "uuid",
      "slug": "dumbbell-bench-press",
      "name": "Dumbbell Bench Press",
      "difficulty": "beginner",
      "movement_pattern": "push",
      "primary_muscles": ["chest"],
      "equipment": ["dumbbell", "bench"],
      "thumbnail_url": "https://cdn.example.com/exercises/dumbbell-bench-press.jpg"
    }
  ],
  "meta": { "page": 1, "limit": 20, "total": 45 }
}
```

---

### FR-FLOW-04 — View Exercise Detail and Variations

**Actors:** User  
**PR Trace:** PR-EX-02, PR-EX-03  
**Preconditions:** Authenticated  

**Request:** `GET /api/v1/exercises/:slug`

**Response shape:**

```json
{
  "id": "uuid",
  "slug": "barbell-bench-press",
  "name": "Barbell Bench Press",
  "description": "A horizontal pressing movement targeting the chest.",
  "difficulty": "beginner",
  "movement_pattern": "push",
  "media_url": "https://cdn.example.com/exercises/barbell-bench-press.gif",
  "primary_muscles": [
    { "name": "Chest", "group": "chest" }
  ],
  "secondary_muscles": [
    { "name": "Triceps", "group": "arms" },
    { "name": "Front Delts", "group": "shoulders" }
  ],
  "equipment": ["barbell", "bench", "rack"],
  "form_cues": [
    "Retract shoulder blades and arch upper back slightly",
    "Grip bar slightly wider than shoulder width",
    "Lower bar to mid-chest with controlled tempo",
    "Drive through chest and triceps to lockout"
  ],
  "common_mistakes": [
    "Flaring elbows to 90 degrees — keep at 45–75 degrees",
    "Bouncing bar off chest — control the eccentric",
    "Lifting hips off bench — maintain five points of contact"
  ],
  "variations": [
    {
      "slug": "push-up",
      "name": "Push-Up",
      "variation_type": "regression",
      "difficulty": "beginner"
    },
    {
      "slug": "incline-barbell-bench-press",
      "name": "Incline Barbell Bench Press",
      "variation_type": "progression",
      "difficulty": "intermediate"
    }
  ]
}
```

**Error:** 404 `EXERCISE_NOT_FOUND` if slug does not exist.

---

### FR-FLOW-05 — Generate Weekly Plan from Template

**Actors:** User, System  
**PR Trace:** PR-WS-01, PR-WS-04  
**Preconditions:** Profile complete with `training_days_per_week`  

**Request:**

```json
POST /api/v1/plans/generate
{
  "week_start_date": "2026-07-07",
  "template_id": "uuid-optional"
}
```

**Server logic:**

1. If `template_id` omitted, select template via BRU-003 based on `training_days_per_week`.
2. Deactivate any existing `weekly_plans` for same user + week (status → `superseded`).
3. Insert `weekly_plans` row.
4. Clone `template_sessions` → `planned_sessions` with computed `scheduled_date` values.
5. Clone `template_session_exercises` → `session_exercises` with default sets/reps/rest.
6. Apply BRU-002 rest day spacing algorithm.

**Template selection matrix (BRU-003):**

| Days/Week | Template | Split Type |
|---|---|---|
| 2–3 | Full Body Beginner | `full_body` |
| 4 | Upper/Lower Beginner | `upper_lower` |
| 5–6 | PPL Beginner | `push_pull_legs` |

**Response:** Full weekly plan object with nested sessions and exercises.

**Get current plan:** `GET /api/v1/plans/current?week_start_date=2026-07-07`

---

### FR-FLOW-06 — Customize Session Exercises

**Actors:** User  
**PR Trace:** PR-WS-03  
**Preconditions:** Planned session exists with status `scheduled`  

**Request:**

```json
PATCH /api/v1/sessions/:id
{
  "exercises": [
    {
      "exercise_id": "uuid",
      "order_index": 0,
      "target_sets": 3,
      "target_reps": 10,
      "rest_seconds": 90
    },
    {
      "exercise_id": "uuid",
      "order_index": 1,
      "target_sets": 3,
      "target_reps": 12,
      "rest_seconds": 60
    }
  ]
}
```

**Validation:**

| Rule | Constraint |
|---|---|
| Exercise count | 3–10 per session |
| `order_index` | Unique, sequential from 0 |
| `target_sets` | 1–6 |
| `target_reps` | 1–30 |
| `rest_seconds` | 30–300 |
| Exercise IDs | Must exist in `exercises` table |
| Session status | Must be `scheduled` (not completed/skipped) |

**Behavior:** Replace-all semantics — entire exercise list is overwritten with request payload.

---

### FR-FLOW-07 — Execute Active Workout

**Actors:** User  
**PR Trace:** PR-WS-05  
**Preconditions:** Planned session with status `scheduled`  

**Sub-flow A — Start workout:**

```
POST /api/v1/workouts/:sessionId/start
```

| Action | Detail |
|---|---|
| Creates | `workout_sessions` row with `status = in_progress`, `started_at = NOW()` |
| Returns | Workout object with session exercises and any existing set logs |
| Constraint | Only one `in_progress` workout per user at a time |

**Sub-flow B — Log set:**

```json
POST /api/v1/workouts/:id/sets
{
  "exercise_id": "uuid",
  "set_number": 1,
  "reps": 10,
  "weight_kg": 20.0,
  "rpe": 7
}
```

| Validation | Rule |
|---|---|
| Workout status | Must be `in_progress` |
| `set_number` | ≥ 1; unique per exercise per workout |
| `reps` | 1–100 |
| `weight_kg` | 0–500 |
| `rpe` | Optional; 1–10 |

**Sub-flow C — Complete workout:**

```
POST /api/v1/workouts/:id/complete
```

| Action | Detail |
|---|---|
| Validates | At least one set logged (BRU-010) |
| Updates | `workout_sessions.status = completed`, `completed_at = NOW()` |
| Updates | `planned_sessions.status = completed` |
| Returns | Session summary (duration, total volume, exercises completed) |

**Sub-flow D — Skip exercise (during active workout):**

```
POST /api/v1/workouts/:id/exercises/:exerciseId/skip
```

Marks exercise as skipped in workout context; does not remove from plan.

---

### FR-FLOW-08 — Search and Log Food

**Actors:** User  
**PR Trace:** PR-NT-01, PR-NT-03, PR-NT-05  
**Preconditions:** Authenticated  

**Sub-flow A — Search food:**

```
GET /api/v1/foods/search?q=greek+yogurt&high_protein=true&page=1&limit=20
```

**Server logic:**

1. Query local `food_items` WHERE name ILIKE `%q%` (and `is_high_protein = true` if filtered).
2. If insufficient results (<5), call external FoodData Central API.
3. Map external results → insert/upsert into `food_items`.
4. Return paginated results.

**Sub-flow B — Create food log:**

```json
POST /api/v1/food-logs
{
  "food_item_id": "uuid",
  "logged_date": "2026-07-05",
  "meal_type": "breakfast",
  "servings": 1.5,
  "notes": "with honey"
}
```

| Validation | Rule |
|---|---|
| `logged_date` | Not more than 7 days in past; not future |
| `meal_type` | `breakfast`, `lunch`, `dinner`, `snack` |
| `servings` | > 0, ≤ 100 |
| `food_item_id` | Must exist |

**Response:** Created log entry + updated daily summary totals.

---

### FR-FLOW-09 — View Daily Nutrition Summary

**Actors:** User  
**PR Trace:** PR-NT-04  
**Preconditions:** Authenticated  

**Request:** `GET /api/v1/food-logs?date=2026-07-05`

**Response:**

```json
{
  "date": "2026-07-05",
  "target": {
    "protein_g": 128,
    "calories": null
  },
  "consumed": {
    "protein_g": 82.5,
    "carbs_g": 210.0,
    "fat_g": 55.0,
    "calories": 1850
  },
  "remaining": {
    "protein_g": 45.5
  },
  "meals": {
    "breakfast": [
      {
        "id": "uuid",
        "food_name": "Greek Yogurt, plain",
        "servings": 1.5,
        "protein_g": 25.5,
        "carbs_g": 9.0,
        "fat_g": 0.0,
        "calories": 135
      }
    ],
    "lunch": [],
    "dinner": [],
    "snack": []
  }
}
```

**Calculation:** `consumed.protein_g = SUM(food_items.protein_g × food_logs.servings)` for given date and user.

---

## 4. Database Schema

### 4.1 Entity Relationship Diagram

```mermaid
erDiagram
  users ||--o| user_profiles : has
  users ||--o{ weekly_plans : owns
  users ||--o{ workout_sessions : performs
  users ||--o{ food_logs : creates
  users ||--o{ user_favorite_exercises : saves
  users ||--o{ refresh_tokens : has
  weekly_plans ||--|{ planned_sessions : contains
  planned_sessions ||--|{ session_exercises : contains
  planned_sessions ||--o| workout_sessions : executed_as
  session_exercises }o--|| exercises : references
  workout_sessions ||--|{ set_logs : contains
  set_logs }o--|| exercises : for
  exercises ||--o{ exercise_variations : parent
  exercises ||--o{ exercise_variations : variation
  exercises }o--o{ muscles : targets
  exercises }o--o{ equipment : requires
  workout_templates ||--|{ template_sessions : contains
  template_sessions ||--|{ template_session_exercises : contains
  template_session_exercises }o--|| exercises : references
  food_logs }o--|| food_items : references
```

### 4.2 Enum Types

```sql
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
```

### 4.3 Table Definitions

#### users

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK, DEFAULT gen_random_uuid() |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL |
| `password_hash` | VARCHAR(255) | NOT NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | NOT NULL, DEFAULT NOW() |

#### user_profiles

| Column | Type | Constraints |
|---|---|---|
| `user_id` | UUID | PK, FK → users(id) ON DELETE CASCADE |
| `display_name` | VARCHAR(100) | |
| `experience_level` | experience_level | |
| `goal` | fitness_goal | |
| `body_weight_kg` | DECIMAL(5,2) | CHECK (30.00–300.00) |
| `protein_target_g` | INTEGER | CHECK (> 0) |
| `training_days_per_week` | SMALLINT | CHECK (2–6) |
| `onboarding_completed` | BOOLEAN | DEFAULT FALSE |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() |

#### refresh_tokens

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | FK → users(id) ON DELETE CASCADE |
| `token_hash` | VARCHAR(255) | NOT NULL |
| `expires_at` | TIMESTAMPTZ | NOT NULL |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() |

#### muscles

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `name` | VARCHAR(100) | UNIQUE, NOT NULL |
| `slug` | VARCHAR(100) | UNIQUE, NOT NULL |
| `group` | muscle_group | NOT NULL |

#### equipment

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `name` | VARCHAR(100) | UNIQUE, NOT NULL |
| `slug` | VARCHAR(100) | UNIQUE, NOT NULL |

#### exercises

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `slug` | VARCHAR(150) | UNIQUE, NOT NULL |
| `name` | VARCHAR(200) | NOT NULL |
| `description` | TEXT | |
| `difficulty` | difficulty_level | NOT NULL, DEFAULT 'beginner' |
| `movement_pattern` | movement_pattern | NOT NULL |
| `form_cues` | JSONB | NOT NULL, DEFAULT '[]' |
| `common_mistakes` | JSONB | NOT NULL, DEFAULT '[]' |
| `media_url` | VARCHAR(500) | |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() |

#### exercise_muscles

| Column | Type | Constraints |
|---|---|---|
| `exercise_id` | UUID | FK → exercises(id) ON DELETE CASCADE |
| `muscle_id` | UUID | FK → muscles(id) |
| `role` | muscle_role | NOT NULL |
| | | PK (exercise_id, muscle_id) |

#### exercise_equipment

| Column | Type | Constraints |
|---|---|---|
| `exercise_id` | UUID | FK → exercises(id) ON DELETE CASCADE |
| `equipment_id` | UUID | FK → equipment(id) |
| | | PK (exercise_id, equipment_id) |

#### exercise_variations

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `parent_exercise_id` | UUID | FK → exercises(id) ON DELETE CASCADE |
| `variation_exercise_id` | UUID | FK → exercises(id) ON DELETE CASCADE |
| `variation_type` | variation_type | NOT NULL |
| | | UNIQUE (parent_exercise_id, variation_exercise_id) |

#### workout_templates

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `name` | VARCHAR(200) | NOT NULL |
| `description` | TEXT | |
| `split_type` | split_type | NOT NULL |
| `days_per_week` | SMALLINT | NOT NULL |
| `experience_level` | experience_level | NOT NULL, DEFAULT 'beginner' |
| `is_active` | BOOLEAN | DEFAULT TRUE |

#### template_sessions

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `template_id` | UUID | FK → workout_templates(id) ON DELETE CASCADE |
| `day_index` | SMALLINT | NOT NULL (0-based order in week) |
| `name` | VARCHAR(100) | NOT NULL (e.g., "Upper A") |
| `focus` | VARCHAR(200) | (e.g., "Chest, Back, Shoulders") |

#### template_session_exercises

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `template_session_id` | UUID | FK → template_sessions(id) ON DELETE CASCADE |
| `exercise_id` | UUID | FK → exercises(id) |
| `order_index` | SMALLINT | NOT NULL |
| `default_sets` | SMALLINT | NOT NULL, DEFAULT 3 |
| `default_reps` | SMALLINT | NOT NULL, DEFAULT 10 |
| `rest_seconds` | SMALLINT | NOT NULL, DEFAULT 90 |

#### weekly_plans

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | FK → users(id) ON DELETE CASCADE |
| `template_id` | UUID | FK → workout_templates(id) |
| `week_start_date` | DATE | NOT NULL |
| `status` | plan_status | NOT NULL, DEFAULT 'active' |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() |
| | | UNIQUE (user_id, week_start_date) WHERE status = 'active' |

#### planned_sessions

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `weekly_plan_id` | UUID | FK → weekly_plans(id) ON DELETE CASCADE |
| `template_session_id` | UUID | FK → template_sessions(id) |
| `scheduled_date` | DATE | NOT NULL |
| `name` | VARCHAR(100) | NOT NULL |
| `status` | session_status | NOT NULL, DEFAULT 'scheduled' |

#### session_exercises

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `planned_session_id` | UUID | FK → planned_sessions(id) ON DELETE CASCADE |
| `exercise_id` | UUID | FK → exercises(id) |
| `order_index` | SMALLINT | NOT NULL |
| `target_sets` | SMALLINT | NOT NULL |
| `target_reps` | SMALLINT | NOT NULL |
| `rest_seconds` | SMALLINT | NOT NULL |

#### workout_sessions

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | FK → users(id) ON DELETE CASCADE |
| `planned_session_id` | UUID | FK → planned_sessions(id) |
| `started_at` | TIMESTAMPTZ | NOT NULL |
| `completed_at` | TIMESTAMPTZ | |
| `status` | workout_status | NOT NULL, DEFAULT 'in_progress' |

#### set_logs

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `workout_session_id` | UUID | FK → workout_sessions(id) ON DELETE CASCADE |
| `exercise_id` | UUID | FK → exercises(id) |
| `set_number` | SMALLINT | NOT NULL |
| `reps` | SMALLINT | NOT NULL |
| `weight_kg` | DECIMAL(6,2) | NOT NULL, DEFAULT 0 |
| `rpe` | SMALLINT | CHECK (1–10) |
| `completed_at` | TIMESTAMPTZ | DEFAULT NOW() |
| | | UNIQUE (workout_session_id, exercise_id, set_number) |

#### food_items

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `external_id` | VARCHAR(100) | UNIQUE (nullable for custom foods) |
| `name` | VARCHAR(300) | NOT NULL |
| `brand` | VARCHAR(200) | |
| `serving_size_g` | DECIMAL(8,2) | NOT NULL |
| `protein_g` | DECIMAL(8,2) | NOT NULL |
| `carbs_g` | DECIMAL(8,2) | NOT NULL |
| `fat_g` | DECIMAL(8,2) | NOT NULL |
| `calories` | DECIMAL(8,2) | NOT NULL |
| `is_high_protein` | BOOLEAN | NOT NULL, GENERATED ALWAYS AS (
  protein_g >= 20 OR
  (serving_size_g > 0 AND protein_g / serving_size_g >= 0.20)
) STORED |
| `created_by_user_id` | UUID | FK → users(id), NULL for system items |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() |

#### food_logs

| Column | Type | Constraints |
|---|---|---|
| `id` | UUID | PK |
| `user_id` | UUID | FK → users(id) ON DELETE CASCADE |
| `food_item_id` | UUID | FK → food_items(id) |
| `logged_date` | DATE | NOT NULL |
| `meal_type` | meal_type | NOT NULL |
| `servings` | DECIMAL(6,2) | NOT NULL, CHECK (> 0) |
| `notes` | TEXT | |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() |

#### user_favorite_exercises

| Column | Type | Constraints |
|---|---|---|
| `user_id` | UUID | FK → users(id) ON DELETE CASCADE |
| `exercise_id` | UUID | FK → exercises(id) ON DELETE CASCADE |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() |
| | | PK (user_id, exercise_id) |

### 4.4 Indexes

| Index | Table | Columns | Type | Purpose |
|---|---|---|---|---|
| `idx_exercises_name_trgm` | exercises | name | GIN (pg_trgm) | Full-text search |
| `idx_exercises_pattern` | exercises | movement_pattern | B-tree | Filter by pattern |
| `idx_exercises_difficulty` | exercises | difficulty | B-tree | Filter by difficulty |
| `idx_food_logs_user_date` | food_logs | (user_id, logged_date) | B-tree | Daily summary queries |
| `idx_food_items_name_trgm` | food_items | name | GIN (pg_trgm) | Food search |
| `idx_food_items_high_protein` | food_items | is_high_protein | Partial B-tree WHERE is_high_protein = TRUE | High-protein filter |
| `idx_weekly_plans_user_week` | weekly_plans | (user_id, week_start_date) | B-tree | Current plan lookup |
| `idx_planned_sessions_date` | planned_sessions | scheduled_date | B-tree | Calendar view |
| `idx_workout_sessions_user` | workout_sessions | (user_id, started_at DESC) | B-tree | History queries |
| `idx_refresh_tokens_user` | refresh_tokens | user_id | B-tree | Token rotation |

---

## 5. REST API Reference

**Base URL:** `/api/v1`  
**Auth header:** `Authorization: Bearer <access_token>`  
**Content-Type:** `application/json`

### 5.1 Authentication Endpoints

| Method | Path | Auth | FR Ref | Description |
|---|---|---|---|---|
| POST | `/auth/register` | No | FR-FLOW-01 | Create account |
| POST | `/auth/login` | No | FR-FLOW-01 | Issue token pair |
| POST | `/auth/refresh` | Cookie | FR-FLOW-01 | Rotate access token |
| POST | `/auth/logout` | Yes | FR-FLOW-01 | Invalidate refresh token |

### 5.2 Profile Endpoints

| Method | Path | Auth | FR Ref | Description |
|---|---|---|---|---|
| GET | `/profile` | Yes | FR-FLOW-02 | Get current profile |
| PATCH | `/profile` | Yes | FR-FLOW-02 | Update profile fields |
| POST | `/profile/onboarding` | Yes | FR-FLOW-02 | Complete onboarding wizard |

### 5.3 Exercise Endpoints

| Method | Path | Auth | FR Ref | Description |
|---|---|---|---|---|
| GET | `/exercises` | Yes | FR-FLOW-03 | List/filter exercises |
| GET | `/exercises/:slug` | Yes | FR-FLOW-04 | Exercise detail + variations |
| GET | `/exercises/favorites` | Yes | FR-FLOW-03 | User's favorite exercises |
| POST | `/exercises/:slug/favorite` | Yes | FR-FLOW-03 | Add favorite |
| DELETE | `/exercises/:slug/favorite` | Yes | FR-FLOW-03 | Remove favorite |

### 5.4 Schedule Endpoints

| Method | Path | Auth | FR Ref | Description |
|---|---|---|---|---|
| GET | `/templates` | Yes | FR-FLOW-05 | List available templates |
| POST | `/plans/generate` | Yes | FR-FLOW-05 | Generate weekly plan |
| GET | `/plans/current` | Yes | FR-FLOW-05 | Get active week plan |
| GET | `/sessions/:id` | Yes | FR-FLOW-06 | Get session detail |
| PATCH | `/sessions/:id` | Yes | FR-FLOW-06 | Customize session exercises |

### 5.5 Workout Endpoints

| Method | Path | Auth | FR Ref | Description |
|---|---|---|---|---|
| POST | `/workouts/:sessionId/start` | Yes | FR-FLOW-07 | Begin active workout |
| GET | `/workouts/:id` | Yes | FR-FLOW-07 | Get workout in progress |
| POST | `/workouts/:id/sets` | Yes | FR-FLOW-07 | Log a set |
| POST | `/workouts/:id/exercises/:exerciseId/skip` | Yes | FR-FLOW-07 | Skip exercise |
| POST | `/workouts/:id/complete` | Yes | FR-FLOW-07 | Finish workout |
| GET | `/workouts/history` | Yes | FR-FLOW-07 | Past workout list |

### 5.6 Nutrition Endpoints

| Method | Path | Auth | FR Ref | Description |
|---|---|---|---|---|
| GET | `/foods/search` | Yes | FR-FLOW-08 | Search food items |
| POST | `/food-logs` | Yes | FR-FLOW-08 | Create log entry |
| GET | `/food-logs` | Yes | FR-FLOW-09 | Daily summary by date |
| PATCH | `/food-logs/:id` | Yes | FR-FLOW-08 | Update log entry |
| DELETE | `/food-logs/:id` | Yes | FR-FLOW-08 | Delete log entry |
| GET | `/food-logs/recent` | Yes | FR-FLOW-08 | Recent foods for user |

### 5.7 System Endpoints

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/healthz` | No | Health check |

---

## 6. Validation and Business Logic Rules

### 6.1 Authentication Rules

| Rule ID | Description |
|---|---|
| VAL-AUTH-01 | Email must be valid format and unique |
| VAL-AUTH-02 | Password minimum 8 characters |
| VAL-AUTH-03 | Password hashed with bcrypt (cost ≥ 12) |
| VAL-AUTH-04 | Rate limit: 10 login attempts per IP per minute |

### 6.2 Profile Rules

| Rule ID | Description |
|---|---|
| VAL-PRO-01 | `training_days_per_week` ∈ [2, 6] |
| VAL-PRO-02 | `body_weight_kg` ∈ [30.00, 300.00] |
| VAL-PRO-03 | `protein_target_g = ROUND(body_weight_kg × 1.6)` on onboarding unless overridden |
| VAL-PRO-04 | `onboarding_completed = TRUE` only after plan generation succeeds |

### 6.3 Scheduling Rules

| Rule ID | Description | BR Ref |
|---|---|---|
| VAL-SCH-01 | Template selected per BRU-003 matrix | BRU-003 |
| VAL-SCH-02 | Rest days enforced per BRU-002 | BRU-002 |
| VAL-SCH-03 | Session exercise order: warn if isolation before compound | BRU-004 |
| VAL-SCH-04 | Cannot modify session with status `completed` | — |
| VAL-SCH-05 | Only one active plan per user per week | — |

### 6.4 Workout Rules

| Rule ID | Description | BR Ref |
|---|---|---|
| VAL-WO-01 | Cannot log sets unless workout `in_progress` | — |
| VAL-WO-02 | Only one `in_progress` workout per user | — |
| VAL-WO-03 | Completion requires ≥1 set log | BRU-010 |
| VAL-WO-04 | Beginner defaults: 2–4 sets, 8–12 reps | BRU-001 |

### 6.5 Nutrition Rules

| Rule ID | Description | BR Ref |
|---|---|---|
| VAL-NUT-01 | `logged_date` within [today - 7, today] | — |
| VAL-NUT-02 | High-protein classification per BRU-006 | BRU-006 |
| VAL-NUT-03 | Daily protein = SUM(protein_g × servings) | — |
| VAL-NUT-04 | All queries scoped to authenticated user_id | BRU-009 |

### 6.6 Authorization Rules

| Rule ID | Description |
|---|---|
| VAL-AUTHZ-01 | All resource access filtered by `user_id` from JWT claims |
| VAL-AUTHZ-02 | Users cannot read/write other users' plans, logs, or profiles |
| VAL-AUTHZ-03 | Exercise library and templates are read-only for users |

---

## 7. Error Model

All API errors return consistent JSON:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Training days must be between 2 and 6",
    "fields": {
      "training_days_per_week": "must be between 2 and 6"
    }
  }
}
```

### 7.1 Error Codes

| HTTP | Code | Description |
|---|---|---|
| 400 | `BAD_REQUEST` | Malformed request body |
| 401 | `UNAUTHORIZED` | Missing or invalid token |
| 401 | `TOKEN_EXPIRED` | Access or refresh token expired |
| 401 | `INVALID_CREDENTIALS` | Wrong email/password |
| 403 | `FORBIDDEN` | Accessing another user's resource |
| 404 | `NOT_FOUND` | Resource does not exist |
| 404 | `EXERCISE_NOT_FOUND` | Exercise slug not found |
| 409 | `EMAIL_EXISTS` | Registration email taken |
| 409 | `WORKOUT_IN_PROGRESS` | Cannot start second active workout |
| 422 | `VALIDATION_ERROR` | Field validation failed |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected server error |

---

## 8. Frontend Route Map

| Route | Component | Auth | FR Ref | Description |
|---|---|---|---|---|
| `/login` | LoginPage | Guest | FR-FLOW-01 | Login form |
| `/register` | RegisterPage | Guest | FR-FLOW-01 | Registration form |
| `/onboarding` | OnboardingWizard | Auth (incomplete) | FR-FLOW-02 | Profile + plan setup |
| `/dashboard` | DashboardPage | Auth | FR-FLOW-09 | Today's overview |
| `/exercises` | ExerciseLibraryPage | Auth | FR-FLOW-03 | Browse/filter |
| `/exercises/:slug` | ExerciseDetailPage | Auth | FR-FLOW-04 | Detail + variations |
| `/schedule` | SchedulePage | Auth | FR-FLOW-05 | Weekly calendar |
| `/schedule/:sessionId` | SessionBuilderPage | Auth | FR-FLOW-06 | Edit session |
| `/workout/:sessionId` | ActiveWorkoutPage | Auth | FR-FLOW-07 | Live workout logging |
| `/workout/history` | WorkoutHistoryPage | Auth | FR-FLOW-07 | Past sessions |
| `/nutrition` | NutritionPage | Auth | FR-FLOW-09 | Daily summary |
| `/nutrition/log` | FoodLogPage | Auth | FR-FLOW-08 | Search + log food |

### 8.1 Route Guards

| Guard | Rule |
|---|---|
| `GuestOnly` | Redirect authenticated users to `/dashboard` |
| `RequireAuth` | Redirect unauthenticated to `/login` |
| `RequireOnboarding` | Redirect incomplete profiles to `/onboarding` |

---

## 9. State Transitions

### 9.1 Planned Session Status

```mermaid
stateDiagram-v2
  [*] --> scheduled: Plan generated
  scheduled --> in_progress: Workout started
  in_progress --> completed: Workout completed
  scheduled --> skipped: User skips day
  in_progress --> scheduled: Workout abandoned
```

### 9.2 Workout Session Status

```mermaid
stateDiagram-v2
  [*] --> in_progress: POST start
  in_progress --> completed: POST complete
  in_progress --> abandoned: Timeout or explicit abandon
```

---

## 10. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial FRD for MVP |
