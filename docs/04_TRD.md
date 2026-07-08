# 04 - Technical Requirements Document (TRD)

| Field | Value |
|---|---|
| **Document ID** | 04_TRD |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Approved for MVP Planning |
| **Last Updated** | 2026-07-05 |
| **Owner** | Lead Architect |
| **Upstream** | [`01_PRD.md`](01_PRD.md), [`02_BRD.md`](02_BRD.md), [`03_FRD.md`](03_FRD.md), [`05_ARCHITECTURE.md`](05_ARCHITECTURE.md), [`BLUEPRINT.md`](BLUEPRINT.md) |
| **Downstream** | [`06_IMPLEMENTATION_PLAN.md`](06_IMPLEMENTATION_PLAN.md), [`12_TEST_STRATEGY.md`](12_TEST_STRATEGY.md), [`16_CONFIG_REFERENCE.md`](16_CONFIG_REFERENCE.md), [`19_REQUIREMENTS_TRACEABILITY.md`](19_REQUIREMENTS_TRACEABILITY.md) |

---

## 1. Purpose

This document converts the product and functional requirements into concrete technical specifications that can be implemented by engineering without ambiguity.

The TRD defines:

1. The application and infrastructure requirements needed to execute the PRD and FRD.
2. The exact REST endpoint structures for the Movement Guide, Smart Scheduler, and Nutrition Tracker.
3. The PostgreSQL schema design and performance characteristics required for MVP.
4. The JWT security model, including 15 minute access tokens and 7 day refresh tokens.
5. The non-functional requirements and CI/CD constraints needed for production readiness.

---

## 2. Scope and Traceability

### 2.1 In Scope

| Area | Scope |
|---|---|
| Identity | Register, login, refresh, logout, profile completion |
| Movement Guide | Exercise browse, search, detail, variation graph, favorites |
| Smart Scheduler | Template selection, weekly plan generation, session customization, active workout logging |
| Nutrition Tracker | Food search, food cache, food log CRUD, daily summary, recent foods |
| Platform | Health checks, observability, config, deployment, CI/CD |

### 2.2 Traceability Anchors

| Requirement Type | Examples |
|---|---|
| Business requirements | BR-001 through BR-012 |
| Product requirements | PR-EX-01 through PR-NT-07 |
| Functional flows | FR-FLOW-01 through FR-FLOW-09 |
| Business rules | BRU-001 through BRU-010 |

### 2.3 Technical Traceability Matrix

| Requirement | Technical Specification Section |
|---|---|
| BR-001 to BR-004 | Section 5, Section 6.1, Section 7.2 |
| BR-005 to BR-008 | Section 5, Section 6.2, Section 7.3 |
| BR-009 to BR-012 | Section 5, Section 6.3, Section 7.4 |
| FR-FLOW-01 | Section 5.1, Section 9 |
| FR-FLOW-03 to FR-FLOW-04 | Section 5.2 |
| FR-FLOW-05 to FR-FLOW-07 | Section 5.3 |
| FR-FLOW-08 to FR-FLOW-09 | Section 5.4 |

---

## 3. Technical Stack Requirements

### 3.1 Mandatory Technology Choices

| Layer | Requirement | Rationale |
|---|---|---|
| Frontend | React 18 SPA with Vite | Matches architecture decision and supports fast iterative delivery |
| Backend | Go Fiber v2 | Required backend framework for MVP |
| Database | PostgreSQL 16 | Supports relational integrity, enums, generated columns, and indexing needs |
| Auth | JWT access and refresh token pattern | Fits stateless API requirement |
| Transport | HTTPS JSON REST | Clear contract for SPA and backend |
| Local dev | Docker Compose | Reproducible monorepo startup |

### 3.2 Backend Engineering Requirements

| Requirement ID | Requirement |
|---|---|
| TE-BE-01 | Backend must expose versioned REST routes under `/api/v1`. |
| TE-BE-02 | Handlers must not access PostgreSQL directly; all data access flows through repositories and services. |
| TE-BE-03 | Database interactions must use parameterized SQL and transaction boundaries for multi-step writes. |
| TE-BE-04 | Business rules BRU-001 through BRU-010 must be enforced server-side. |
| TE-BE-05 | Service methods must return typed domain errors that map to consistent API error codes. |

### 3.3 Frontend Engineering Requirements

| Requirement ID | Requirement |
|---|---|
| TE-FE-01 | SPA must keep the access token in memory, not in localStorage or sessionStorage. |
| TE-FE-02 | Refresh requests must use the browser cookie automatically with `credentials: include`. |
| TE-FE-03 | Protected routes must redirect unauthenticated users to `/login`. |
| TE-FE-04 | Incomplete profiles must be routed to `/onboarding`. |
| TE-FE-05 | Token expiration handling must be centralized in the API client interceptor layer. |

### 3.4 Data Requirements

| Requirement ID | Requirement |
|---|---|
| TE-DATA-01 | PostgreSQL schema must preserve a one-user-to-many-plans, one-plan-to-many-sessions, one-workout-to-many-set_logs model. |
| TE-DATA-02 | Exercise and food search must be index-backed and paginated. |
| TE-DATA-03 | Refresh tokens must be stored hashed server-side. |
| TE-DATA-04 | Food search cache must support external API seeding and local lookup. |

---

## 4. Application Architecture Requirements

### 4.1 Layering

The backend must be structured as a modular monolith with the following layers:

| Layer | Responsibility | Constraints |
|---|---|---|
| Handler | HTTP request/response handling | No SQL, no business rules |
| Service | Business rules, orchestration, transaction management | No HTTP-specific logic |
| Repository | SQL queries and row mapping | No business decisions |
| Model | Domain data types and DTOs | Pure data structures |
| Middleware | Cross-cutting concerns | Authentication, logging, CORS, recovery, rate limiting |

### 4.2 Package Ownership

| Domain Package | Owns |
|---|---|
| auth | JWT, password hashing, refresh token lifecycle |
| user | profile state and onboarding completion |
| exercise | exercises, muscles, equipment, variations, favorites |
| schedule | templates, plans, sessions, session exercises |
| workout | workout sessions, set logs, completion state |
| nutrition | food items, food logs, search cache, daily summary |

### 4.3 Request Lifecycle Requirement

Every protected request must pass through the same sequence:

1. CORS check.
2. Request logging.
3. Rate limiting where applicable.
4. JWT validation.
5. Authorization ownership check.
6. Service execution.
7. Repository call with parameterized SQL.
8. Consistent JSON response.

---

## 5. REST API Specification

### 5.1 API Standards

| Standard | Requirement |
|---|---|
| Base path | `/api/v1` |
| Response format | JSON only |
| Time format | RFC 3339 / ISO 8601 in UTC |
| Naming | snake_case for JSON fields |
| IDs | UUID strings in JSON and path params |
| Pagination | `page` and `limit` query params with `meta` response |
| Error format | Consistent nested `error` object |

### 5.2 Movement Guide API

#### 5.2.1 List Exercises

| Item | Specification |
|---|---|
| Method | GET |
| Path | `/api/v1/exercises` |
| Auth | Required |
| PR / FR | PR-EX-01, FR-FLOW-03 |
| Purpose | Browse, search, and filter exercises |

**Query parameters**

| Parameter | Type | Required | Notes |
|---|---|---|---|
| `search` | string | No | Full-text filter on exercise name |
| `muscle` | string | No | Muscle slug or group |
| `equipment` | string | No | Equipment slug |
| `pattern` | enum | No | `push`, `pull`, `hinge`, `squat`, `carry`, `core` |
| `difficulty` | enum | No | `beginner`, `intermediate`, `advanced` |
| `page` | int | No | Default 1 |
| `limit` | int | No | Default 20, max 50 |
| `sort` | enum | No | `name_asc`, `name_desc`, `difficulty_asc` |

**Response shape**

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
      "secondary_muscles": ["triceps"],
      "equipment": ["dumbbell", "bench"],
      "thumbnail_url": "https://cdn.example.com/exercises/dumbbell-bench-press.jpg"
    }
  ],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 45
  }
}
```

#### 5.2.2 Exercise Detail

| Item | Specification |
|---|---|
| Method | GET |
| Path | `/api/v1/exercises/:slug` |
| Auth | Required |
| PR / FR | PR-EX-02, PR-EX-03, FR-FLOW-04 |
| Purpose | Return detailed exercise information and variation links |

**Path parameter**

| Parameter | Type | Notes |
|---|---|---|
| `slug` | string | Canonical lowercase slug |

**Response shape**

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
    { "name": "Triceps", "group": "arms" }
  ],
  "equipment": ["barbell", "bench", "rack"],
  "form_cues": ["Retract shoulder blades", "Lower bar to mid-chest"],
  "common_mistakes": ["Flaring elbows too wide"],
  "variations": [
    {
      "slug": "push-up",
      "name": "Push-Up",
      "variation_type": "regression",
      "difficulty": "beginner"
    }
  ]
}
```

#### 5.2.3 Favorites

| Item | Specification |
|---|---|
| Method | GET / POST / DELETE |
| Paths | `/api/v1/exercises/favorites`, `/api/v1/exercises/:slug/favorite` |
| Auth | Required |
| PR / FR | PR-EX-04, FR-FLOW-03 |
| Purpose | Save and remove user favorites |

### 5.3 Smart Scheduler API

#### 5.3.1 Template Catalog

| Item | Specification |
|---|---|
| Method | GET |
| Path | `/api/v1/templates` |
| Auth | Required |
| PR / FR | PR-WS-04, FR-FLOW-05 |
| Purpose | List available workout templates |

**Response fields**

| Field | Description |
|---|---|
| `id` | Template UUID |
| `name` | Template display name |
| `split_type` | `full_body`, `upper_lower`, or `push_pull_legs` |
| `days_per_week` | Supported weekly day range |
| `experience_level` | Expected difficulty baseline |

#### 5.3.2 Generate Weekly Plan

| Item | Specification |
|---|---|
| Method | POST |
| Path | `/api/v1/plans/generate` |
| Auth | Required |
| PR / FR | PR-WS-01, PR-WS-04, FR-FLOW-05 |
| Purpose | Create the current weekly plan from a template |

**Request body**

```json
{
  "week_start_date": "2026-07-07",
  "template_id": "uuid-optional"
}
```

**Rules**

| Rule | Behavior |
|---|---|
| Template selection | If `template_id` is omitted, backend selects via BRU-003 based on `training_days_per_week` |
| Idempotency | One active plan per user per week |
| Transactionality | Create weekly plan and all planned sessions atomically |
| Overrides | Existing active plan for the same week becomes superseded |

**Response shape**

The response must include the plan, its sessions, and nested exercises in a single payload so the SPA can render the schedule without follow-up requests.

#### 5.3.3 Current Plan

| Item | Specification |
|---|---|
| Method | GET |
| Path | `/api/v1/plans/current` |
| Auth | Required |
| PR / FR | PR-WS-02, FR-FLOW-05 |
| Purpose | Load the active plan for a given week |

**Query parameters**

| Parameter | Type | Notes |
|---|---|---|
| `week_start_date` | date | Optional; defaults to current week |

#### 5.3.4 Session Detail and Customization

| Item | Specification |
|---|---|
| Method | GET / PATCH |
| Path | `/api/v1/sessions/:id` |
| Auth | Required |
| PR / FR | PR-WS-03, FR-FLOW-06 |

**PATCH request body**

```json
{
  "exercises": [
    {
      "exercise_id": "uuid",
      "order_index": 0,
      "target_sets": 3,
      "target_reps": 10,
      "rest_seconds": 90
    }
  ]
}
```

**Validation requirements**

| Field | Constraint |
|---|---|
| `exercises` length | 3 to 10 |
| `order_index` | Sequential and unique |
| `target_sets` | 1 to 6 |
| `target_reps` | 1 to 30 |
| `rest_seconds` | 30 to 300 |
| Session status | Must be `scheduled` |

#### 5.3.5 Workout Execution

| Item | Specification |
|---|---|
| Start workout | `POST /api/v1/workouts/:sessionId/start` |
| Get workout | `GET /api/v1/workouts/:id` |
| Log set | `POST /api/v1/workouts/:id/sets` |
| Skip exercise | `POST /api/v1/workouts/:id/exercises/:exerciseId/skip` |
| Complete workout | `POST /api/v1/workouts/:id/complete` |
| History | `GET /api/v1/workouts/history` |

**Set log request body**

```json
{
  "exercise_id": "uuid",
  "set_number": 1,
  "reps": 10,
  "weight_kg": 20.0,
  "rpe": 7
}
```

**Completion rule**

| Rule | Requirement |
|---|---|
| Workout completion | At least one set must exist before completion is accepted |
| Active workout uniqueness | Only one `in_progress` workout per user at a time |

### 5.4 Nutrition Tracker API

#### 5.4.1 Food Search

| Item | Specification |
|---|---|
| Method | GET |
| Path | `/api/v1/foods/search` |
| Auth | Required |
| PR / FR | PR-NT-01, PR-NT-05, FR-FLOW-08 |
| Purpose | Search local cache and optionally seed from external nutrition data |

**Query parameters**

| Parameter | Type | Notes |
|---|---|---|
| `q` | string | Search term; required for normal search |
| `high_protein` | boolean | When true, only return high-protein items |
| `page` | int | Default 1 |
| `limit` | int | Default 20, max 50 |

**Cache behavior**

| Condition | Behavior |
|---|---|
| Sufficient local results | Return cache only |
| Local results below threshold | Query external API and upsert results |
| External API unavailable | Return local cache and indicate partial availability |

#### 5.4.2 Food Log CRUD

| Item | Specification |
|---|---|
| Create | `POST /api/v1/food-logs` |
| Read summary | `GET /api/v1/food-logs?date=YYYY-MM-DD` |
| Update | `PATCH /api/v1/food-logs/:id` |
| Delete | `DELETE /api/v1/food-logs/:id` |
| Recent foods | `GET /api/v1/food-logs/recent` |

**Create body**

```json
{
  "food_item_id": "uuid",
  "logged_date": "2026-07-05",
  "meal_type": "breakfast",
  "servings": 1.5,
  "notes": "with honey"
}
```

**Validation requirements**

| Field | Constraint |
|---|---|
| `logged_date` | Today or within the prior 7 days |
| `meal_type` | `breakfast`, `lunch`, `dinner`, `snack` |
| `servings` | Greater than 0 |
| `food_item_id` | Must exist and be accessible |

#### 5.4.3 Daily Summary Contract

The summary endpoint must return:

| Section | Data |
|---|---|
| target | Daily protein target |
| consumed | Aggregated macros for the date |
| remaining | Remaining protein to target |
| meals | Logs grouped by meal type |

---

## 6. PostgreSQL Schema Requirements

### 6.1 Schema Design Principles

| Principle | Requirement |
|---|---|
| Normalization | Use normalized tables for many-to-many relationships such as exercises to muscles and exercises to equipment |
| Ownership | All user-generated data must be linked to `user_id` |
| Integrity | Enforce foreign keys, checks, and unique constraints at the database layer |
| Search | Use trigram or equivalent search indexes for exercise and food lookups |
| Token safety | Store hashed refresh token material only |
| Derivation | Use generated columns where possible for classification |

### 6.2 Entity Set

The implementation must include the following core entities:

| Entity | Purpose |
|---|---|
| users | Authentication identity |
| user_profiles | Onboarding and user preferences |
| refresh_tokens | Refresh token rotation and revocation |
| muscles | Exercise muscle taxonomy |
| equipment | Exercise equipment taxonomy |
| exercises | Exercise catalog and content |
| exercise_muscles | Exercise-to-muscle relationship |
| exercise_equipment | Exercise-to-equipment relationship |
| exercise_variations | Exercise variation graph |
| workout_templates | Plan templates |
| template_sessions | Template session structure |
| template_session_exercises | Default exercise prescriptions |
| weekly_plans | User weekly plan instances |
| planned_sessions | Planned calendar sessions |
| session_exercises | Session exercise prescriptions |
| workout_sessions | Active and historical workout runs |
| set_logs | Per-set logging data |
| food_items | Cached food catalog and custom foods |
| food_logs | User meal logs |
| user_favorite_exercises | User saved exercises |

### 6.3 Key Table Specifications

#### users

| Column | Type | Constraint |
|---|---|---|
| `id` | UUID | Primary key, default generated UUID |
| `email` | VARCHAR(255) | Unique, not null |
| `password_hash` | VARCHAR(255) | Not null |
| `created_at` | TIMESTAMPTZ | Not null, default now |
| `updated_at` | TIMESTAMPTZ | Not null, default now |

#### user_profiles

| Column | Type | Constraint |
|---|---|---|
| `user_id` | UUID | Primary key, FK to users, cascade delete |
| `display_name` | VARCHAR(100) | Nullable |
| `experience_level` | ENUM | `beginner`, `intermediate`, `advanced` |
| `goal` | ENUM | `muscle_gain`, `general_fitness`, `fat_loss` |
| `body_weight_kg` | DECIMAL(5,2) | Between 30.00 and 300.00 |
| `protein_target_g` | INTEGER | Greater than 0 |
| `training_days_per_week` | SMALLINT | Between 2 and 6 |
| `onboarding_completed` | BOOLEAN | Default false |

#### refresh_tokens

| Column | Type | Constraint |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID | FK to users, cascade delete |
| `token_hash` | VARCHAR(255) | Not null |
| `expires_at` | TIMESTAMPTZ | Not null |
| `created_at` | TIMESTAMPTZ | Default now |

#### exercises

| Column | Type | Constraint |
|---|---|---|
| `id` | UUID | Primary key |
| `slug` | VARCHAR(150) | Unique, not null |
| `name` | VARCHAR(200) | Not null |
| `description` | TEXT | Nullable |
| `difficulty` | ENUM | Default `beginner` |
| `movement_pattern` | ENUM | Not null |
| `form_cues` | JSONB | Not null, default empty array |
| `common_mistakes` | JSONB | Not null, default empty array |
| `media_url` | VARCHAR(500) | Nullable |

#### food_items

| Column | Type | Constraint |
|---|---|---|
| `id` | UUID | Primary key |
| `external_id` | VARCHAR(100) | Unique, nullable |
| `name` | VARCHAR(300) | Not null |
| `brand` | VARCHAR(200) | Nullable |
| `serving_size_g` | DECIMAL(8,2) | Not null |
| `protein_g` | DECIMAL(8,2) | Not null |
| `carbs_g` | DECIMAL(8,2) | Not null |
| `fat_g` | DECIMAL(8,2) | Not null |
| `calories` | DECIMAL(8,2) | Not null |
| `is_high_protein` | BOOLEAN | Generated stored column |
| `created_by_user_id` | UUID | Nullable FK to users |

#### food_logs

| Column | Type | Constraint |
|---|---|---|
| `id` | UUID | Primary key |
| `user_id` | UUID | FK to users, cascade delete |
| `food_item_id` | UUID | FK to food_items |
| `logged_date` | DATE | Not null |
| `meal_type` | ENUM | `breakfast`, `lunch`, `dinner`, `snack` |
| `servings` | DECIMAL(6,2) | Greater than 0 |
| `notes` | TEXT | Nullable |

### 6.4 Relationship Requirements

| Relationship | Cardinality | Notes |
|---|---|---|
| users to user_profiles | 1 to 0..1 | Profile created at registration |
| users to weekly_plans | 1 to many | One plan per week per user |
| weekly_plans to planned_sessions | 1 to many | Calendar sessions |
| planned_sessions to session_exercises | 1 to many | Ordered exercise prescription list |
| workout_sessions to set_logs | 1 to many | Live workout logs |
| exercises to muscles | many to many | Primary and secondary roles |
| exercises to equipment | many to many | Equipment taxonomy |
| exercises to variations | many to many | Directed variation graph |
| food_items to food_logs | 1 to many | Food item reused by logs |

### 6.5 Index Requirements

| Index | Table | Purpose |
|---|---|---|
| `idx_exercises_name_trgm` | exercises | Fast exercise search |
| `idx_food_items_name_trgm` | food_items | Fast food search |
| `idx_food_logs_user_date` | food_logs | Daily nutrition summary |
| `idx_weekly_plans_user_week` | weekly_plans | Active week lookup |
| `idx_planned_sessions_date` | planned_sessions | Calendar retrieval |
| `idx_workout_sessions_user` | workout_sessions | History queries |
| `idx_refresh_tokens_user` | refresh_tokens | Rotation and revoke lookup |

### 6.6 Generated and Derived Values

| Value | Requirement |
|---|---|
| High-protein classification | Generated from protein threshold and density rule |
| Protein target | Default calculated as `body_weight_kg * 1.6` unless user overrides |
| Daily protein total | Sum of `food_items.protein_g * food_logs.servings` for the selected date |

---

## 7. Security Requirements

### 7.1 JWT Model

| Token | TTL | Storage | Purpose |
|---|---|---|---|
| Access token | 15 minutes | SPA memory only | Authorize API requests |
| Refresh token | 7 days | HttpOnly secure cookie and hashed server record | Obtain new access token and rotate session |

### 7.2 JWT Implementation Rules

| Requirement ID | Requirement |
|---|---|
| SEC-01 | Access token must be signed using HS256 or stronger and must include user identity claims. |
| SEC-02 | Access token payload must include at least `sub`, `email`, `exp`, `iat`, and `jti`. |
| SEC-03 | Refresh tokens must be opaque to the frontend and stored hashed in the database. |
| SEC-04 | Refresh rotation must invalidate the prior token on every refresh request. |
| SEC-05 | Logout must revoke the current refresh token record and clear the cookie. |
| SEC-06 | Protected routes must reject expired access tokens with a structured 401 response. |

### 7.3 SPA and Backend Token Flow

#### 7.3.1 Login Flow

1. User submits email and password to `POST /api/v1/auth/login`.
2. Backend verifies password using bcrypt.
3. Backend returns a 15 minute access token in the JSON body.
4. Backend sets a 7 day refresh token as an HttpOnly cookie.
5. SPA stores the access token in memory and uses it on future API requests.

#### 7.3.2 Refresh Flow

1. SPA receives a 401 due to an expired access token.
2. API client sends `POST /api/v1/auth/refresh` with cookies included.
3. Backend validates the refresh cookie against the hashed database record.
4. Backend issues a new access token and a new refresh token.
5. Backend deletes or supersedes the previous refresh token record.
6. SPA replaces the in-memory access token and retries the failed request once.

#### 7.3.3 Logout Flow

1. SPA calls `POST /api/v1/auth/logout`.
2. Backend revokes the refresh token record.
3. Backend clears the refresh cookie.
4. SPA clears the in-memory access token and redirects to login.

### 7.4 Cookie and Browser Handling

| Setting | Requirement |
|---|---|
| HttpOnly | Enabled for refresh token cookie |
| Secure | Enabled in staging and production |
| SameSite | Strict by default, adjusted only if deployment topology requires a controlled exception |
| Path | Restrict to auth endpoints where practical |
| Credentials | SPA fetch and Axios client must send cookies on refresh requests |

### 7.5 CSRF and XSS Controls

| Threat | Control |
|---|---|
| XSS | React auto-escaping, no token storage in localStorage, CSP on hosted SPA |
| CSRF | Refresh cookie is HttpOnly and SameSite protected; mutations still require valid bearer access token |
| Token leakage | No tokens in logs, query strings, or persistent browser storage |
| Password safety | bcrypt with cost factor 12 or greater |

### 7.6 Authorization Controls

| Control | Requirement |
|---|---|
| Ownership scoping | Every user-owned table query must include authenticated `user_id` |
| Object access | Users must not read or modify another user’s plans, workouts, or food logs |
| Read-only catalogs | Exercise and template data are publicly readable to authenticated users only, not user-owned |

### 7.7 Rate Limiting

| Endpoint Group | Limit |
|---|---|
| `/auth/login` | 10 requests per minute per IP |
| `/auth/register` | 10 requests per minute per IP |
| Search endpoints | Reasonable burst control to protect external API usage |

---

## 8. Environment and Configuration Requirements

### 8.1 Required Environment Variables

| Variable | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | Signing key for access and refresh token operations |
| `JWT_ACCESS_TTL` | No | Default 15m |
| `JWT_REFRESH_TTL` | No | Default 168h |
| `CORS_ORIGIN` | Yes | Allowed SPA origin |
| `PORT` | No | API port |
| `FOOD_API_KEY` | Yes | Nutrition API access |
| `FOOD_API_BASE_URL` | No | External nutrition API base URL |
| `LOG_LEVEL` | No | Logging verbosity |
| `ENV` | No | development, staging, production |

### 8.2 Required Operational Settings

| Setting | Requirement |
|---|---|
| TLS | Enforced end-to-end in staging and production |
| Database backups | Automated daily backups with retention |
| Time zone | Store timestamps in UTC |
| Secrets | Never commit secrets to source control |

---

## 9. Deployment and CI/CD Requirements

### 9.1 Build Requirements

| Build Step | Requirement |
|---|---|
| Frontend build | Produce production static assets and fail on type or lint errors |
| Backend build | Produce a reproducible Go binary or container image |
| Migration build | Validate SQL migrations before deployment |

### 9.2 CI Requirements

| ID | Requirement |
|---|---|
| CI-01 | Run frontend lint, typecheck, and build on every pull request. |
| CI-02 | Run backend unit, repository, and integration tests on every pull request. |
| CI-03 | Run schema migration validation against a clean PostgreSQL instance. |
| CI-04 | Run contract checks for authentication and the core P0 endpoints. |
| CI-05 | Block merge if any P0 critical path tests fail. |

### 9.3 CD Requirements

| ID | Requirement |
|---|---|
| CD-01 | Deploy backend only after required migrations are applied in the target environment. |
| CD-02 | Deploy frontend after the target API contract is available. |
| CD-03 | Run smoke tests covering login, plan generation, workout start, food search, and summary retrieval. |
| CD-04 | Support rollback by redeploying the prior application version; migrations must be forward-safe or explicitly reversible. |

### 9.4 Local Development Requirements

| ID | Requirement |
|---|---|
| DEV-01 | Docker Compose must bring up API and PostgreSQL with one command. |
| DEV-02 | Seed data must include enough exercises, muscles, equipment, and templates to exercise core flows. |
| DEV-03 | Developers must be able to run backend and frontend independently as well as together. |

---

## 10. Non-Functional Requirements

| ID | Requirement | Target |
|---|---|---|
| NFR-01 | Exercise library page performance | Less than 2 seconds on a typical 4G connection |
| NFR-02 | API p95 latency | Less than 300 ms for non-external-API routes |
| NFR-03 | Food search p95 latency | Less than 2 seconds including cache path |
| NFR-04 | Accessibility | WCAG 2.1 AA for the auth, dashboard, workout, and nutrition flows |
| NFR-05 | Data isolation | No cross-user data exposure |
| NFR-06 | Browser support | Latest two versions of Chrome, Firefox, Safari, and Edge |

---

## 11. Error Model Requirements

### 11.1 Standard Error Envelope

All API errors must use the same response structure.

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

### 11.2 Required Error Codes

| HTTP | Code | Usage |
|---|---|---|
| 400 | `BAD_REQUEST` | Malformed payload |
| 401 | `UNAUTHORIZED` | Missing or invalid access token |
| 401 | `TOKEN_EXPIRED` | Expired access or refresh token |
| 401 | `INVALID_CREDENTIALS` | Failed login |
| 403 | `FORBIDDEN` | Ownership violation |
| 404 | `NOT_FOUND` | Missing resource |
| 404 | `EXERCISE_NOT_FOUND` | Missing exercise slug |
| 409 | `EMAIL_EXISTS` | Duplicate registration |
| 409 | `WORKOUT_IN_PROGRESS` | Second active workout blocked |
| 422 | `VALIDATION_ERROR` | Field validation failed |
| 429 | `RATE_LIMITED` | Too many requests |
| 500 | `INTERNAL_ERROR` | Unexpected failure |

---

## 12. Validation Matrix

| Domain | Validation Rule | Source |
|---|---|---|
| Auth | Email format and password minimum length | FR-FLOW-01, VAL-AUTH-01, VAL-AUTH-02 |
| Profile | Training days range, body weight range, protein target calculation | FR-FLOW-02, VAL-PRO-01 to VAL-PRO-04 |
| Scheduling | Template selection, rest days, session edit constraints | FR-FLOW-05 to FR-FLOW-06, VAL-SCH-01 to VAL-SCH-05 |
| Workout | Single active workout, set logging constraints, completion rule | FR-FLOW-07, VAL-WO-01 to VAL-WO-04 |
| Nutrition | Date window, high-protein classification, ownership scoping | FR-FLOW-08 to FR-FLOW-09, VAL-NUT-01 to VAL-NUT-04 |

---

## 13. Implementation Notes

### 13.1 Backend Data Access Pattern

| Pattern | Requirement |
|---|---|
| Query style | Parameterized SQL, preferably generated or strongly typed |
| Transactions | Required for plan generation, workout completion, and token rotation |
| Repositories | One repository per domain aggregate or cohesive subdomain |

### 13.2 Frontend API Client Pattern

| Requirement | Description |
|---|---|
| Request auth | Attach `Authorization: Bearer <access_token>` when available |
| Refresh retry | Retry once after a successful refresh response |
| Cookie handling | Refresh call must include credentials |
| Failure state | Redirect to login when refresh fails or token is revoked |

### 13.3 Schema Migration Pattern

| Requirement | Description |
|---|---|
| Versioning | Sequential migrations with clear naming |
| Safety | Prefer additive migrations and backfill steps |
| Validation | Every schema change must be covered by automated checks |

---

## 14. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial technical requirements document for MVP |
