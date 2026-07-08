# 05 — System Architecture

| Field | Value |
|---|---|
| **Document ID** | 05_ARCHITECTURE |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Approved for MVP Planning |
| **Last Updated** | 2026-07-05 |
| **Owner** | Lead Architect |
| **Upstream** | [`03_FRD.md`](03_FRD.md), [`01_PRD.md`](01_PRD.md) |
| **Downstream** | [`04_TRD.md`](04_TRD.md), [`06_IMPLEMENTATION_PLAN.md`](06_IMPLEMENTATION_PLAN.md), [`17_DEVELOPER_SETUP.md`](17_DEVELOPER_SETUP.md) |

---

## 1. Architecture Overview

### 1.1 Architecture Style

GymBegin MVP adopts a **modular monolith** architecture:

| Layer | Technology | Responsibility |
|---|---|---|
| Client | React 18 SPA (Vite) | UI rendering, client state, API consumption |
| API | Go Fiber v2 | HTTP routing, auth, business logic orchestration |
| Data | PostgreSQL 16 | Persistent storage, relational integrity |
| External | USDA FoodData Central | Nutrition data on cache miss |

The backend is a single deployable Go binary with **domain-separated packages** (`exercise`, `schedule`, `workout`, `nutrition`, `user`). This enables future extraction into microservices without MVP complexity.

### 1.2 Architecture Principles

| Principle | Application |
|---|---|
| **Stateless API** | No server-side sessions; JWT for auth; horizontal scaling ready |
| **Database as source of truth** | All business state in PostgreSQL; no client-authoritative writes |
| **Domain isolation** | Each service package owns its repository and business rules |
| **API-first** | Frontend consumes REST JSON; contract defined in [`03_FRD.md`](03_FRD.md) |
| **Secure by default** | Parameterized SQL, bcrypt passwords, JWT rotation, user_id scoping |
| **Beginner-safe defaults** | Business rules enforced server-side (BRU-xxx), not just UI |

### 1.3 Quality Attributes

| Attribute | Target | Mechanism |
|---|---|---|
| Performance | API p95 < 300 ms | Indexed queries, connection pooling, lean handlers |
| Availability | 99.5% uptime (MVP) | Health checks, managed DB, container restart policy |
| Scalability | 1K concurrent users | Stateless API replicas behind load balancer |
| Security | OWASP Top 10 mitigated | See Section 8; full model in `14_SECURITY_THREAT_MODEL.md` |
| Maintainability | Domain package boundaries | Modular monolith structure |
| Observability | Request tracing + metrics | Structured logging, `/healthz`, duration middleware |

---

## 2. Logical Architecture

```mermaid
flowchart TB
  subgraph client [Client_Tier]
    ReactApp[React_Vite_SPA]
    RQ[TanStack_Query]
    Router[React_Router]
    Zustand[Zustand_WorkoutState]
    ReactApp --> RQ
    ReactApp --> Router
    ReactApp --> Zustand
  end

  subgraph gateway [API_Tier]
    Fiber[Go_Fiber_Server]
    AuthMW[JWT_Middleware]
    CorsMW[CORS_Middleware]
    RateLimitMW[RateLimit_Middleware]
    LoggerMW[Logger_Middleware]
    Handlers[HTTP_Handlers]
    Fiber --> CorsMW --> LoggerMW --> RateLimitMW --> AuthMW --> Handlers
  end

  subgraph domain [Domain_Tier]
    ExSvc[ExerciseService]
    PlanSvc[ScheduleService]
    WorkSvc[WorkoutService]
    NutSvc[NutritionService]
    UserSvc[UserService]
  end

  subgraph data [Data_Tier]
    PG[(PostgreSQL_16)]
    Repo[Repository_Layer]
    Pool[pgx_Connection_Pool]
    Repo --> Pool --> PG
  end

  subgraph external [External_Services]
    FDC[USDA_FoodData_Central]
    CDN[Static_CDN]
  end

  ReactApp -->|HTTPS_JSON| Fiber
  Handlers --> ExSvc & PlanSvc & WorkSvc & NutSvc & UserSvc
  ExSvc & PlanSvc & WorkSvc & NutSvc & UserSvc --> Repo
  NutSvc --> FDC
  ReactApp --> CDN
```

### 2.1 Request Lifecycle

```mermaid
sequenceDiagram
  participant C as React_SPA
  participant F as Fiber_Router
  participant M as Middleware_Chain
  participant H as Handler
  participant S as Service
  participant R as Repository
  participant D as PostgreSQL
  C->>F: HTTPS Request
  F->>M: CORS + Log + RateLimit + JWT
  M->>H: Authenticated context
  H->>S: Domain method call
  S->>R: Data operation
  R->>D: Parameterized SQL
  D-->>R: Result set
  R-->>S: Domain model
  S-->>H: Response DTO
  H-->>C: JSON response
```

---

## 3. Backend Architecture

### 3.1 Directory Structure

```
backend/
├── cmd/
│   └── server/
│       └── main.go                 # Entry point, dependency wiring
├── internal/
│   ├── config/
│   │   └── config.go               # Env var loading (Viper)
│   ├── middleware/
│   │   ├── auth.go                 # JWT validation
│   │   ├── cors.go                 # CORS policy
│   │   ├── logger.go               # Request logging (zerolog)
│   │   ├── ratelimit.go            # Auth endpoint rate limiting
│   │   └── recover.go              # Panic recovery
│   ├── handler/
│   │   ├── auth_handler.go
│   │   ├── profile_handler.go
│   │   ├── exercise_handler.go
│   │   ├── schedule_handler.go
│   │   ├── workout_handler.go
│   │   ├── nutrition_handler.go
│   │   └── health_handler.go
│   ├── service/
│   │   ├── auth_service.go
│   │   ├── user_service.go
│   │   ├── exercise_service.go
│   │   ├── schedule_service.go
│   │   ├── workout_service.go
│   │   └── nutrition_service.go
│   ├── repository/
│   │   ├── user_repo.go
│   │   ├── exercise_repo.go
│   │   ├── schedule_repo.go
│   │   ├── workout_repo.go
│   │   └── nutrition_repo.go
│   ├── model/
│   │   ├── user.go
│   │   ├── exercise.go
│   │   ├── schedule.go
│   │   ├── workout.go
│   │   └── nutrition.go
│   ├── auth/
│   │   ├── jwt.go                  # Token issue/validate
│   │   └── password.go             # bcrypt hash/compare
│   └── database/
│       ├── postgres.go             # Connection pool setup
│       └── migrations/             # goose migration files
├── migrations/
│   ├── 001_create_enums.sql
│   ├── 002_create_users.sql
│   ├── 003_create_exercises.sql
│   ├── 004_create_templates.sql
│   ├── 005_create_scheduling.sql
│   ├── 006_create_workouts.sql
│   ├── 007_create_nutrition.sql
│   └── 008_create_indexes.sql
├── seeds/
│   ├── exercises.sql
│   ├── muscles.sql
│   ├── equipment.sql
│   └── templates.sql
├── go.mod
├── go.sum
└── Dockerfile
```

### 3.2 Layer Responsibilities

| Layer | Responsibility | Rules |
|---|---|---|
| **Handler** | HTTP parsing, status codes, response serialization | No business logic; no direct DB access |
| **Service** | Business rules (BRU-xxx, VAL-xxx), orchestration, transaction boundaries | No HTTP concerns |
| **Repository** | SQL queries, row mapping | No business logic; parameterized queries only |
| **Model** | Domain types, enums, DTOs | Pure data structures |

### 3.3 Domain Service Boundaries

| Service | Owns | Key Operations |
|---|---|---|
| `UserService` | users, user_profiles | Profile CRUD, onboarding completion |
| `AuthService` | auth, refresh_tokens | Register, login, refresh, logout |
| `ExerciseService` | exercises, muscles, equipment, variations, favorites | List, filter, detail, favorites |
| `ScheduleService` | templates, weekly_plans, planned_sessions, session_exercises | Template selection, plan generation, session customization |
| `WorkoutService` | workout_sessions, set_logs | Start, log set, skip, complete, history |
| `NutritionService` | food_items, food_logs | Search (with cache), log CRUD, daily summary |

### 3.4 Key Service Interactions

**Plan generation (ScheduleService):**

```mermaid
sequenceDiagram
  participant H as ScheduleHandler
  participant SS as ScheduleService
  participant SR as ScheduleRepo
  participant UR as UserRepo
  H->>SS: GeneratePlan(userID, weekStart)
  SS->>UR: GetProfile(userID)
  UR-->>SS: Profile (days/week, experience)
  SS->>SS: SelectTemplate (BRU-003)
  SS->>SR: CreateWeeklyPlan (transaction)
  SR-->>SS: Plan with sessions + exercises
  SS-->>H: WeeklyPlanDTO
```

**Food search with cache (NutritionService):**

```mermaid
sequenceDiagram
  participant H as NutritionHandler
  participant NS as NutritionService
  participant NR as NutritionRepo
  participant FDC as USDA_API
  H->>NS: SearchFood(query, highProtein)
  NS->>NR: SearchLocal(query)
  NR-->>NS: Results (count)
  alt Results < 5
    NS->>FDC: External search
    FDC-->>NS: Raw food data
    NS->>NR: UpsertFoodItems
  end
  NS-->>H: Paginated results
```

---

## 4. Frontend Architecture

### 4.1 Directory Structure

```
frontend/
├── public/
│   └── favicon.ico
├── src/
│   ├── api/
│   │   ├── client.ts               # Axios instance + interceptors
│   │   ├── auth.ts                 # Auth API calls
│   │   ├── exercises.ts
│   │   ├── schedule.ts
│   │   ├── workouts.ts
│   │   └── nutrition.ts
│   ├── components/
│   │   ├── ui/                     # Reusable primitives (Button, Input, Card)
│   │   ├── layout/                 # AppShell, Navbar, Sidebar
│   │   └── shared/                 # ProteinRing, ExerciseCard, SessionCard
│   ├── features/
│   │   ├── auth/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── pages/
│   │   ├── exercises/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── pages/
│   │   ├── schedule/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── pages/
│   │   ├── workout/
│   │   │   ├── components/
│   │   │   ├── hooks/
│   │   │   └── pages/
│   │   └── nutrition/
│   │       ├── components/
│   │       ├── hooks/
│   │       └── pages/
│   ├── hooks/
│   │   ├── useAuth.ts
│   │   └── useTokenRefresh.ts
│   ├── routes/
│   │   ├── index.tsx               # Route definitions
│   │   └── guards.tsx              # Auth + onboarding guards
│   ├── store/
│   │   └── workoutStore.ts         # Zustand: active workout state
│   ├── types/
│   │   └── api.ts                  # TypeScript interfaces matching API
│   ├── utils/
│   │   └── formatters.ts
│   ├── App.tsx
│   └── main.tsx
├── index.html
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

### 4.2 Frontend Technology Stack

| Component | Choice | Rationale |
|---|---|---|
| Build tool | Vite | Fast HMR, native ESM |
| Language | TypeScript | Type safety for API contracts |
| Routing | React Router v6 | Standard SPA routing with guards |
| Server state | TanStack Query v5 | Caching, refetch, optimistic updates |
| Client state | Zustand | Minimal boilerplate for active workout |
| HTTP client | Axios | Interceptors for JWT refresh |
| Styling | Tailwind CSS | Utility-first, responsive, mobile-first |
| Forms | React Hook Form | Performant form handling |

### 4.3 State Management Strategy

| State Type | Tool | Examples |
|---|---|---|
| Server/API data | TanStack Query | Exercise list, weekly plan, food logs, profile |
| Auth token | In-memory variable | Access token (not localStorage) |
| Active workout | Zustand store | Current exercise index, rest timer, pending sets |
| UI ephemeral | React useState | Modal open, filter selections, form inputs |

### 4.4 API Client Pattern

```typescript
// src/api/client.ts — conceptual pattern
const apiClient = axios.create({ baseURL: import.meta.env.VITE_API_URL });

apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await refreshAccessToken(); // uses httpOnly cookie
      return apiClient(error.config);
    }
    return Promise.reject(error);
  }
);
```

---

## 5. Deployment Architecture

### 5.1 Production Topology

```mermaid
flowchart LR
  Browser[User_Browser]
  CDN[Static_Hosting]
  LB[Reverse_Proxy_TLS]
  API1[Go_Container_1]
  API2[Go_Container_2]
  RDS[(Managed_PostgreSQL)]
  Browser --> CDN
  Browser --> LB
  LB --> API1 & API2
  API1 & API2 --> RDS
```

### 5.2 Environment Tiers

| Environment | Purpose | Infrastructure |
|---|---|---|
| **Local** | Developer workstation | Docker Compose (API + Postgres + Adminer) |
| **Staging** | Pre-production testing | Single API container + managed Postgres |
| **Production** | Live users | 2+ API replicas + managed Postgres + CDN |

### 5.3 Recommended Hosting (MVP)

| Component | Provider Options | Notes |
|---|---|---|
| API container | Fly.io, Railway, Render | Docker deploy from `backend/Dockerfile` |
| PostgreSQL | Provider-managed Postgres or Supabase/Neon | Automated backups enabled |
| Static SPA | Cloudflare Pages, Vercel, Netlify | Build from `frontend/`; env var for API URL |
| Media CDN | Cloudflare R2 or Bunny CDN | Exercise images/GIFs |

### 5.4 Docker Compose (Local Development)

```yaml
# docker-compose.yml — conceptual
services:
  api:
    build: ./backend
    ports: ["8080:8080"]
    environment:
      DATABASE_URL: postgres://gymbegin:gymbegin@db:5432/gymbegin?sslmode=disable
      JWT_SECRET: dev-secret-change-in-production
      FOOD_API_KEY: ${FOOD_API_KEY}
    depends_on: [db]

  db:
    image: postgres:16-alpine
    ports: ["5432:5432"]
    environment:
      POSTGRES_USER: gymbegin
      POSTGRES_PASSWORD: gymbegin
      POSTGRES_DB: gymbegin
    volumes: [pgdata:/var/lib/postgresql/data]

  adminer:
    image: adminer
    ports: ["8081:8080"]
    depends_on: [db]

volumes:
  pgdata:
```

### 5.5 CI/CD Pipeline (Planned)

```mermaid
flowchart LR
  Push[Git_Push] --> Lint[Lint_and_Test]
  Lint --> BuildBE[Build_Go_Binary]
  Lint --> BuildFE[Build_Vite_SPA]
  BuildBE --> DeployAPI[Deploy_API]
  BuildFE --> DeployCDN[Deploy_SPA]
  DeployAPI --> Migrate[Run_Migrations]
  Migrate --> HealthCheck[Health_Check]
```

Detailed pipeline spec deferred to [`04_TRD.md`](04_TRD.md).

---

## 6. Cross-Cutting Concerns

### 6.1 Authentication and Authorization

| Aspect | Implementation |
|---|---|
| Password storage | bcrypt, cost factor 12 |
| Access token | JWT HS256, 15-minute TTL, claims: `user_id`, `email`, `exp` |
| Refresh token | 7-day TTL, stored as SHA-256 hash in `refresh_tokens` table |
| Refresh delivery | httpOnly, Secure, SameSite=Strict cookie |
| Token rotation | New refresh token on each refresh; old hash deleted |
| Authorization | All repository queries include `WHERE user_id = $authenticated_id` |

**Decision record:** Refresh token in httpOnly cookie (not localStorage) — see OQ-004 in [`01_PRD.md`](01_PRD.md), to be formalized in `11_DECISIONS.md`.

### 6.2 CORS Policy

| Setting | Value |
|---|---|
| Allowed origins | Frontend deployment URL only (env-configured) |
| Allowed methods | GET, POST, PATCH, DELETE, OPTIONS |
| Allowed headers | Authorization, Content-Type |
| Credentials | true (required for refresh cookie) |

### 6.3 Configuration Management

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `JWT_SECRET` | Yes | HS256 signing key (≥ 32 bytes) |
| `JWT_ACCESS_TTL` | No | Default: 15m |
| `JWT_REFRESH_TTL` | No | Default: 168h (7d) |
| `FOOD_API_KEY` | Yes | USDA FoodData Central API key |
| `FOOD_API_BASE_URL` | No | Default: USDA FDC endpoint |
| `PORT` | No | Default: 8080 |
| `CORS_ORIGIN` | Yes | Frontend URL |
| `LOG_LEVEL` | No | Default: info |
| `ENV` | No | development, staging, production |

Full reference in [`16_CONFIG_REFERENCE.md`](16_CONFIG_REFERENCE.md) (planned).

### 6.4 Logging

| Aspect | Implementation |
|---|---|
| Library | zerolog (structured JSON) |
| Request logging | Method, path, status, duration, user_id (if authenticated) |
| Log levels | debug (dev), info (staging/prod), error |
| Sensitive data | Never log passwords, tokens, or full JWT |

### 6.5 Error Handling

| Layer | Strategy |
|---|---|
| Handler | Map service errors to HTTP status + error code (see FRD Section 7) |
| Service | Return typed errors (`ErrNotFound`, `ErrValidation`, `ErrForbidden`) |
| Repository | Wrap DB errors; never expose SQL details to client |
| Middleware | Recover from panics → 500 `INTERNAL_ERROR` |

---

## 7. Data Architecture

### 7.1 Database Strategy

| Aspect | Decision |
|---|---|
| Engine | PostgreSQL 16 |
| Connection pool | pgxpool, max 20 connections per API instance |
| Query layer | sqlc (type-safe SQL generation) |
| Migrations | goose (versioned, sequential) |
| Seeding | SQL seed files for exercises, muscles, equipment, templates |
| Extensions | `pg_trgm` for full-text search, `pgcrypto` for UUID generation |

### 7.2 Data Flow: Weekly Plan Generation

```mermaid
flowchart TD
  A[POST /plans/generate] --> B[Load user profile]
  B --> C{template_id provided?}
  C -->|No| D[Select template via BRU-003]
  C -->|Yes| E[Validate template exists]
  D --> F[Begin transaction]
  E --> F
  F --> G[Supersede existing active plan]
  G --> H[Insert weekly_plans]
  H --> I[Clone template_sessions to planned_sessions]
  I --> J[Clone template_session_exercises to session_exercises]
  J --> K[Apply rest day spacing BRU-002]
  K --> L[Commit transaction]
  L --> M[Return plan DTO]
```

### 7.3 Data Flow: Food Search and Cache

```mermaid
flowchart TD
  A[GET /foods/search?q=] --> B[Query food_items locally]
  B --> C{Results >= 5?}
  C -->|Yes| D[Return paginated results]
  C -->|No| E[Call USDA FoodData Central]
  E --> F[Map to food_items schema]
  F --> G[Upsert into food_items]
  G --> H[Compute is_high_protein]
  H --> D
```

### 7.4 Backup and Recovery

| Aspect | MVP Policy |
|---|---|
| Database backups | Daily automated (managed provider) |
| Retention | 7 days |
| Recovery target | RPO: 24 hours, RTO: 4 hours |
| Migration rollback | goose down (manual, tested in staging) |

---

## 8. Security Baseline

Full threat model in [`14_SECURITY_THREAT_MODEL.md`](14_SECURITY_THREAT_MODEL.md) (planned). MVP baseline:

| Threat | Mitigation |
|---|---|
| SQL injection | Parameterized queries via sqlc; no string concatenation |
| XSS | React auto-escaping; CSP headers on SPA hosting |
| CSRF | SameSite=Strict cookie; no cookie-based auth for API mutations without JWT |
| Broken auth | bcrypt passwords; short-lived access tokens; refresh rotation |
| IDOR | All queries scoped by JWT `user_id`; service-layer ownership checks |
| Rate limiting | 10 req/min on `/auth/login` and `/auth/register` per IP |
| Data in transit | TLS 1.2+ everywhere (enforced by hosting provider) |
| Secrets exposure | Env vars only; never committed to git; `.env` in `.gitignore` |

---

## 9. Observability

### 9.1 Health Checks

| Endpoint | Purpose | Response |
|---|---|---|
| `GET /healthz` | Liveness probe | `{ "status": "ok" }` |
| `GET /readyz` | Readiness probe (includes DB ping) | `{ "status": "ready", "db": "connected" }` |

### 9.2 Metrics (Prometheus-Ready)

| Metric | Type | Labels |
|---|---|---|
| `http_request_duration_seconds` | Histogram | method, path, status |
| `http_requests_total` | Counter | method, path, status |
| `db_query_duration_seconds` | Histogram | query_name |
| `active_workouts_total` | Gauge | — |

Implementation: Fiber middleware exposing `/metrics` endpoint (disabled in production until Prometheus configured).

### 9.3 Alerting Thresholds (Production)

| Condition | Severity | Action |
|---|---|---|
| API error rate > 5% for 5 min | Critical | Page on-call |
| p95 latency > 1s for 10 min | Warning | Investigate |
| DB connection pool exhausted | Critical | Scale or investigate leaks |
| `/healthz` failing | Critical | Auto-restart container |

---

## 10. Technology Decisions

| Component | Choice | Alternatives Considered | Rationale |
|---|---|---|---|
| Backend framework | Go Fiber v2 | Gin, Echo, Chi | User constraint; Express-like API, fast HTTP router |
| Database | PostgreSQL 16 | MySQL, SQLite | Robust JSON, enums, generated columns, trigram search |
| Query layer | sqlc | GORM, sqlx | Type-safe SQL, no ORM magic, full query control |
| Migrations | goose | golang-migrate, Atlas | Simple CLI, Go-native |
| DB driver | pgx/v5 | lib/pq | Performance, connection pool, PostgreSQL-specific types |
| JWT library | golang-jwt/jwt/v5 | paseto | Ecosystem standard, HS256 simplicity for MVP |
| Frontend framework | React 18 | Vue, Svelte | User constraint, ecosystem depth |
| Build tool | Vite | Create React App, Webpack | Speed, modern defaults |
| Server state | TanStack Query v5 | Redux Toolkit Query, SWR | Cache invalidation, mutation helpers, devtools |
| Client state | Zustand | Redux, Jotai | Minimal API for workout-in-progress state |
| Styling | Tailwind CSS | CSS Modules, styled-components | Rapid responsive UI, mobile-first utilities |
| Validation (Go) | go-playground/validator | manual | Struct tag validation, Fiber integration |
| Logging | zerolog | logrus, slog | Zero-allocation structured JSON |
| Config | Viper | envconfig, manual os.Getenv | Env + file support, defaults |
| HTTP client (FE) | Axios | fetch wrapper | Interceptor support for token refresh |

Decisions requiring ADR documentation → [`11_DECISIONS.md`](11_DECISIONS.md).

---

## 11. Scalability and Performance

### 11.1 MVP Capacity Estimate

| Resource | Estimate | Basis |
|---|---|---|
| Users | 1,000 registered | Beta + early launch |
| Concurrent sessions | 100 | 10% of registered active simultaneously |
| Exercise library | 80–150 rows | Seed + growth |
| Food items cache | 10,000 rows | Grows with search usage |
| Food logs per user/day | 3–5 entries | PR-NT-03 usage pattern |
| Database size (Year 1) | < 1 GB | Small relational footprint |

### 11.2 Scaling Strategy

| Phase | Trigger | Action |
|---|---|---|
| MVP | Launch | Single API container, managed Postgres (smallest tier) |
| Growth | p95 > 500ms sustained | Add API replica; enable connection pooler (PgBouncer) |
| Scale | 10K+ users | Read replica for exercise/template queries; CDN for API-less exercise reads |
| Future | 100K+ users | Evaluate service extraction (nutrition service first, due to external API) |

### 11.3 Performance Optimizations

| Area | Optimization |
|---|---|
| Exercise search | GIN trigram index on `exercises.name` |
| Food search | Local cache table; external API only on cache miss |
| Daily nutrition summary | Composite index on `food_logs(user_id, logged_date)` |
| Weekly plan load | Single query with JOINs or batch load (plan + sessions + exercises) |
| Connection pooling | pgxpool with max 20 connections per instance |
| Static assets | CDN with cache headers; Vite code splitting |

---

## 12. Repository Layout (Monorepo)

```
gym-app/
├── backend/                    # Go Fiber API
├── frontend/                   # React SPA
├── docs/                       # Project documentation (this suite)
│   ├── 00_PROJECT_CHARTER.md
│   ├── 01_PRD.md
│   ├── 02_BRD.md
│   ├── 03_FRD.md
│   ├── 05_ARCHITECTURE.md
│   └── ...
├── docker-compose.yml          # Local dev environment
├── .gitignore
└── README.md                   # Project overview + quick start pointer
```

---

## 13. Integration Points

| Integration | Direction | Protocol | Auth | Fallback |
|---|---|---|---|---|
| USDA FoodData Central | Outbound | HTTPS REST | API key header | Return cached results only; show "search unavailable" |
| Static CDN | Outbound (FE) | HTTPS | None (public) | Placeholder image for missing media |
| PostgreSQL | Internal | TCP (pgx) | Connection string | API `/readyz` fails; container restart |

---

## 14. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial architecture document for MVP |
