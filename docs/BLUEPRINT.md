# BLUEPRINT - Technical Roadmap and System Overview

| Field | Value |
|---|---|
| **Document ID** | BLUEPRINT |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Approved for MVP Planning |
| **Last Updated** | 2026-07-05 |
| **Owner** | Lead Architect |
| **Upstream** | [`00_PROJECT_CHARTER.md`](00_PROJECT_CHARTER.md), [`01_PRD.md`](01_PRD.md), [`02_BRD.md`](02_BRD.md), [`03_FRD.md`](03_FRD.md), [`05_ARCHITECTURE.md`](05_ARCHITECTURE.md) |
| **Downstream** | [`04_TRD.md`](04_TRD.md), [`06_IMPLEMENTATION_PLAN.md`](06_IMPLEMENTATION_PLAN.md), [`17_DEVELOPER_SETUP.md`](17_DEVELOPER_SETUP.md) |

---

## 1. Purpose

This blueprint is the high-level technical roadmap for the GymBegin MVP. It summarizes the system boundary, component relationships, delivery phases, and deployment posture for the monorepo-based implementation.

The blueprint is intentionally narrower than the architecture document. It answers three questions:

1. What is the overall technical shape of the product?
2. How do the React SPA, Go Fiber API, and PostgreSQL database interact?
3. How should the monorepo be built, deployed, and released safely?

---

## 2. Executive Technical Summary

GymBegin MVP is a cloud-hosted, multi-user web application built as a modular monolith:

| Tier | Technology | Responsibility |
|---|---|---|
| Presentation | React 18 SPA with Vite | Responsive beginner-facing UI, client routing, API consumption |
| Application | Go Fiber v2 backend | REST API, auth, business rule enforcement, orchestration |
| Persistence | PostgreSQL 16 | User data, workout plans, exercise catalog, nutrition logs |
| External integration | USDA FoodData Central and static media CDN | Nutrition search and exercise media |

The system is designed to minimize early operational complexity while preserving a clean path to domain extraction later. The MVP remains a single backend deployable, but the internal packages are separated by domain so future scaling can split the nutrition, scheduling, or exercise modules without reworking the user-facing contract.

---

## 3. System Overview

### 3.1 Platform Boundary

The product boundary includes:

| Included | Excluded |
|---|---|
| Browser SPA for end users | Native mobile apps |
| REST API over HTTPS | Real-time WebSockets |
| PostgreSQL relational storage | NoSQL side stores |
| Token-based auth with refresh rotation | Server sessions |
| External nutrition lookup with local caching | Paid subscription / billing |

### 3.2 Core Domains

The MVP is organized around three product domains mapped to backend packages:

| Domain | User Value | Backend Ownership |
|---|---|---|
| Movement Guide | Exercise discovery, cues, mistakes, variations | exercise package |
| Smart Scheduler | Weekly plans, sessions, workout execution | schedule and workout packages |
| Nutrition Tracker | Food search, macro logging, protein progress | nutrition package |

### 3.3 Traceability Anchors

The blueprint preserves the business and product intent established earlier:

| Requirement Family | Coverage |
|---|---|
| BR-001 to BR-004 | Exercise catalog, detail views, filtering, variations |
| BR-005 to BR-008 | Weekly plans, session composition, workout logging |
| BR-009 to BR-012 | Food logging, high-protein filtering, protein progress, re-log shortcuts |
| PR-EX-01 to PR-EX-05 | Exercise guide implementation scope |
| PR-WS-01 to PR-WS-07 | Smart Scheduler implementation scope |
| PR-NT-01 to PR-NT-07 | Nutrition Tracker implementation scope |
| FR-FLOW-01 to FR-FLOW-09 | API and data-flow execution paths |

---

## 4. Component Relationships

### 4.1 High-Level Relationship Model

```mermaid
flowchart TB
  Browser[User Browser]
  SPA[React SPA]
  API[Go Fiber API]
  DB[(PostgreSQL 16)]
  FDC[USDA FoodData Central]
  CDN[Static Media CDN]

  Browser --> SPA
  SPA -->|HTTPS JSON| API
  API -->|SQL| DB
  API -->|Cache miss search| FDC
  SPA -->|Public media URLs| CDN
```

### 4.2 Frontend Responsibilities

The React SPA is responsible for presentation and user interaction only.

| Responsibility | Description |
|---|---|
| Rendering | Route-based pages for auth, dashboard, exercises, schedule, workout, and nutrition |
| Client state | Active workout state, token memory, modal state, filters |
| API integration | REST calls, token refresh behavior, optimistic UI where safe |
| Responsiveness | Mobile-first layouts for beginner use on phones |
| Accessibility | Keyboard support, semantic markup, readable contrast, and clear form validation |

The SPA must not own business rules that affect data correctness. It may assist with validation and UX hints, but the backend remains authoritative for schedule generation, workout completion, and nutritional calculations.

### 4.3 Backend Responsibilities

The Go Fiber backend is the system of record for all protected behaviors.

| Responsibility | Description |
|---|---| 
| Request handling | Route parsing, middleware, response serialization |
| Authentication | JWT issuance, validation, rotation, logout handling |
| Business rules | Enforcement of BRU-001 through BRU-010 |
| Transactions | Weekly plan generation, workout completion, food log updates |
| Integrations | Nutrition API lookup and cache population |
| Authorization | Row ownership checks using authenticated user identity |

### 4.4 Database Responsibilities

PostgreSQL stores normalized relational data and enforces integrity constraints.

| Responsibility | Description |
|---|---| 
| Source of truth | Users, plans, sessions, exercises, food logs, and tokens |
| Integrity | Foreign keys, enums, unique constraints, generated columns |
| Query performance | Indexed search paths for exercise and food discovery |
| Auditability | Timestamped rows for core mutable entities |

### 4.5 Relationship Summary

| Relationship | Direction | Rule |
|---|---|---|
| SPA to API | One-way request/response | SPA consumes backend contract; no direct DB access |
| API to DB | Authoritative write/read | All writes go through service layer and transactional repositories |
| API to external nutrition service | Conditional outbound integration | Only on food search cache miss or low-result threshold |
| SPA to CDN | Public asset consumption | Exercise media is read-only and cacheable |

---

## 5. Technical Roadmap

### 5.1 Delivery Phases

The MVP roadmap is organized into four technical phases.

| Phase | Goal | Primary Outputs |
|---|---|---|
| Phase 1 - Foundation | Establish repo, tooling, auth, and data layer | Monorepo scaffold, migrations, JWT auth, CI gates |
| Phase 2 - Core Product | Deliver the three core user flows end-to-end | Exercise guide, plan generation, food logging, dashboard |
| Phase 3 - Hardening | Improve reliability, security, and performance | Rate limits, observability, indexes, caching, E2E tests |
| Phase 4 - Release Readiness | Prepare production deployment and monitoring | Staging parity, backup validation, release checklist |

### 5.2 Phase Detail

#### Phase 1 - Foundation

| Workstream | Outcome |
|---|---|
| Monorepo layout | `backend/`, `frontend/`, `docs/`, local compose file |
| API foundation | Fiber bootstrap, middleware chain, health checks |
| Database foundation | PostgreSQL schema migrations and seed strategy |
| Auth foundation | Register, login, refresh, logout, token storage rules |
| Shared contracts | API DTOs, enums, validation rules, error format |

#### Phase 2 - Core Product

| Workstream | Outcome |
|---|---|
| Movement Guide | List, search, detail page, variation links |
| Smart Scheduler | Onboarding wizard, templates, weekly plan generation, workout execution |
| Nutrition Tracker | Food search, log entry creation, daily protein summary |
| Dashboard | Unified view of today's workout and protein progress |

#### Phase 3 - Hardening

| Workstream | Outcome |
|---|---|
| Performance | Query indexes, pagination defaults, cached lookups |
| Security | Refresh rotation, rate limiting, CSRF-aware cookie handling |
| Observability | Structured logs, health probes, metrics readiness |
| Testing | API integration tests, schema validation, critical path E2E |

#### Phase 4 - Release Readiness

| Workstream | Outcome |
|---|---|
| Staging parity | Production-like environment and seeded data |
| Deployment rehearsal | Database migration dry-run and rollback validation |
| Release controls | Feature freeze, checklist sign-off, smoke tests |

---

## 6. Monorepo Delivery Model

### 6.1 Repository Structure

| Folder | Purpose |
|---|---|
| `backend/` | Go Fiber API, migrations, seeds, and internal packages |
| `frontend/` | React SPA source, build configuration, and static assets |
| `docs/` | Business, product, functional, architecture, and technical docs |
| `docker-compose.yml` | Local development stack |

### 6.2 Build and Release Boundaries

| Package Boundary | Build Trigger | Artifact |
|---|---|---|
| Backend only | Go code or migration changes | Linux container image or compiled binary |
| Frontend only | React or asset changes | Static build output |
| Shared contract changes | Docs, DTOs, or validation changes | Coordinated backend and frontend release |
| Database schema changes | Migration or seed changes | Migration bundle plus backend compatibility checks |

### 6.3 Monorepo Coordination Rules

| Rule | Requirement |
|---|---|
| Compatibility | Frontend and backend changes must remain contract-compatible during rollout |
| Migration discipline | Schema changes must be backward-compatible unless release is coordinated |
| Shared enums | API and UI enum values must match source of truth in docs and backend models |
| Release order | Database migration -> backend deploy -> frontend deploy unless explicitly bundled |

---

## 7. Deployment Strategy

### 7.1 Environment Topology

| Environment | Purpose | Topology |
|---|---|---|
| Local | Developer workflow | Docker Compose with API, DB, and optional admin tool |
| Staging | Pre-release verification | Production-like app, seeded database, test data |
| Production | Live user traffic | SPA hosting, API container(s), managed PostgreSQL |

### 7.2 Production Shape

```mermaid
flowchart LR
  User[User Browser]
  Static[Static Host / CDN]
  Proxy[TLS Reverse Proxy]
  API1[Go API Replica 1]
  API2[Go API Replica 2]
  DB[(Managed PostgreSQL)]

  User --> Static
  User --> Proxy
  Proxy --> API1
  Proxy --> API2
  API1 --> DB
  API2 --> DB
```

### 7.3 Deployment Principles

| Principle | Implementation |
|---|---|
| Stateless application layer | Any API replica can serve any authenticated request |
| Managed database | Use provider backups and failover rather than self-managed storage |
| Static frontend hosting | Deploy SPA independently of API runtime |
| Zero direct DB exposure | Database is not publicly reachable from the browser |

### 7.4 Rollout Strategy

| Step | Description |
|---|---|
| 1 | Build and test backend and frontend in CI |
| 2 | Run database migrations in staging |
| 3 | Deploy backend with compatible schema changes |
| 4 | Deploy frontend after API contract is available |
| 5 | Run smoke checks, then promote to production |

### 7.5 Local Parity

Local development should approximate production behavior as closely as practical.

| Local Component | Production Equivalent |
|---|---|
| PostgreSQL container | Managed PostgreSQL instance |
| API container or local run | Production API container image |
| Static SPA dev server | CDN-hosted SPA build |

---

## 8. CI/CD Concepts

### 8.1 Pipeline Goals

The CI/CD model is designed to prevent contract drift, protect against regressions, and keep the release process simple for a monorepo.

| Goal | Mechanism |
|---|---|
| Catch failures early | Lint, unit tests, integration tests, and build checks |
| Protect the contract | Backend API tests plus frontend type checks |
| Prevent bad migrations | Migration validation in staging-like DB |
| Reduce release risk | Smoke tests and limited rollout before promotion |

### 8.2 Pipeline Stages

```mermaid
flowchart LR
  Commit[Commit / Pull Request] --> Lint[Lint and Format]
  Lint --> Test[Unit and Integration Tests]
  Test --> BuildFE[Build Frontend]
  Test --> BuildBE[Build Backend]
  BuildFE --> Package[Package Artifacts]
  BuildBE --> Package
  Package --> Stage[Deploy to Staging]
  Stage --> Migrate[Run DB Migrations]
  Migrate --> Smoke[Smoke Tests]
  Smoke --> Prod[Promote to Production]
```

### 8.3 CI Controls

| Control | Description |
|---|---|
| Frontend checks | TypeScript compile, lint, and route-level build validation |
| Backend checks | Go tests, repository/service tests, migration validation |
| Contract checks | API response shape tests and auth flow verification |
| Security checks | Dependency scan and secret detection |

### 8.4 CD Controls

| Control | Description |
|---|---|
| Environment-specific secrets | Injected only at deploy time |
| Migration gate | Schema migrations must run before code that depends on them |
| Smoke verification | Auth, dashboard, exercise search, plan generation, and food logging |
| Rollback strategy | Re-deploy previous app version; use forward-only migrations unless rollback is safe |

---

## 9. Technical Milestones

| Milestone | Outcome | Related Documents |
|---|---|---|
| M1 | Repo scaffold and local stack running | [`17_DEVELOPER_SETUP.md`](17_DEVELOPER_SETUP.md) |
| M2 | Auth + profile completion flow implemented | [`03_FRD.md`](03_FRD.md) |
| M3 | Exercise library and details online | [`01_PRD.md`](01_PRD.md), [`03_FRD.md`](03_FRD.md) |
| M4 | Weekly plan generation and workout logging operational | [`01_PRD.md`](01_PRD.md), [`03_FRD.md`](03_FRD.md) |
| M5 | Nutrition search and log flow complete | [`01_PRD.md`](01_PRD.md), [`03_FRD.md`](03_FRD.md) |
| M6 | CI/CD, observability, and release readiness complete | [`05_ARCHITECTURE.md`](05_ARCHITECTURE.md) |

---

## 10. Technical Constraints

| Constraint ID | Requirement | Impact |
|---|---|---|
| TC-001 | Go Fiber backend | Fixes the HTTP framework and middleware model |
| TC-002 | React SPA | Requires client-side routing and token refresh handling |
| TC-003 | PostgreSQL 16 | Enables relational integrity, generated columns, and indexing needs |
| TC-004 | JWT auth | Requires short-lived access token and refresh rotation design |
| TC-005 | REST JSON over HTTPS | Defines endpoint shape and frontend interaction model |
| TC-006 | Monorepo | Requires coordinated CI and release discipline |

---

## 11. Traceability Matrix

| Business Requirement | Product Requirement | Functional Flow | Technical Area |
|---|---|---|---|
| BR-001 to BR-004 | PR-EX-01, PR-EX-02 | FR-FLOW-03, FR-FLOW-04 | Exercise catalog and detail APIs |
| BR-005 to BR-008 | PR-WS-01 to PR-WS-06 | FR-FLOW-02 to FR-FLOW-07 | Scheduling, workout execution, and history |
| BR-009 to BR-012 | PR-NT-01 to PR-NT-06 | FR-FLOW-08 to FR-FLOW-09 | Nutrition search, logging, and summary |

---

## 12. Open Technical Dependencies

| ID | Dependency | Status | Notes |
|---|---|---|---|
| TD-001 | Nutrition data provider | Open | Use USDA FoodData Central or equivalent licensed source |
| TD-002 | Media hosting | Open | Exercise assets delivered from CDN or equivalent static host |
| TD-003 | Environment secret management | Open | Must support staging and production isolation |
| TD-004 | Deployment provider | Open | Must support containerized Go deployment and managed PostgreSQL |

---

## 13. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial technical blueprint for MVP |
