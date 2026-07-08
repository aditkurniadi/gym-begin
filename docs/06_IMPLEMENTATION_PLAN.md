# 06 - Implementation Plan

| Field | Value |
|---|---|
| **Document ID** | 06_IMPLEMENTATION_PLAN |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Draft for MVP Execution |
| **Last Updated** | 2026-07-05 |
| **Owner** | Engineering Lead |
| **Upstream** | [`01_PRD.md`](01_PRD.md), [`03_FRD.md`](03_FRD.md), [`04_TRD.md`](04_TRD.md), [`19_REQUIREMENTS_TRACEABILITY.md`](19_REQUIREMENTS_TRACEABILITY.md) |
| **Downstream** | [`07_MASTER_CHECKLIST.md`](07_MASTER_CHECKLIST.md), [`12_TEST_STRATEGY.md`](12_TEST_STRATEGY.md), [`17_DEVELOPER_SETUP.md`](17_DEVELOPER_SETUP.md) |

---

## 1. Purpose

This implementation plan breaks the GymBegin MVP into sequential, developer-friendly phases that can be executed by a small engineering team working in a Go + React monorepo.

The plan is organized around dependencies, not just features. Each phase produces a usable increment and prepares the next layer of the stack.

---

## 2. Delivery Approach

### 2.1 Guiding Principles

| Principle | Application |
|---|---|
| Build the foundation first | Repo, tooling, CI, config, and local stack must exist before feature work |
| Establish auth early | Authentication and ownership scoping underpin every protected flow |
| Deliver vertical slices | Prefer end-to-end capabilities over isolated UI or database work |
| Keep tasks atomic | Each task should be small enough to review and test independently |
| Protect contracts | API shape, enums, and DTOs should remain stable across frontend and backend work |

### 2.2 Suggested Working Sequence

1. Set up monorepo structure and developer tooling.
2. Implement database schema and backend auth foundation.
3. Build core API endpoints and service logic.
4. Build React SPA routes, components, and integration flows.
5. Harden with tests, observability, and release checks.

---

## 3. Phase 1 - Monorepo Setup & CI/CD

### 3.1 Goals

Establish the repository, local development environment, code quality gates, and deployment pipeline scaffolding.

### 3.2 Tasks

| Task ID | Task |
|---|---|
| P1-01 | Create `backend/`, `frontend/`, and `docs/` folder structure. |
| P1-02 | Initialize Go module in `backend/` and React/Vite project in `frontend/`. |
| P1-03 | Add root-level `.gitignore`, `README.md`, and local environment examples. |
| P1-04 | Create Docker Compose file for API and PostgreSQL local startup. |
| P1-05 | Add backend and frontend linting/formatting conventions. |
| P1-06 | Configure CI to run backend tests, frontend type checks, lint, and builds. |
| P1-07 | Add health check endpoints and a minimal backend bootstrap. |
| P1-08 | Define environment variable contract and sample `.env.example` files. |

### 3.3 Deliverables

| Deliverable | Exit Criterion |
|---|---|
| Monorepo scaffold | Repository structure supports independent backend and frontend work |
| Local stack | Developer can start PostgreSQL and API locally |
| CI baseline | Pull requests fail on lint, test, or build regressions |
| Config baseline | Required environment values are documented and loadable |

---

## 4. Phase 2 - PostgreSQL Schema & Go Fiber Auth

### 4.1 Goals

Create the data foundation and secure identity system that every protected feature depends on.

### 4.2 Tasks

| Task ID | Task |
|---|---|
| P2-01 | Add PostgreSQL migrations for enums and core identity tables. |
| P2-02 | Create `users`, `user_profiles`, and `refresh_tokens` tables. |
| P2-03 | Implement bcrypt password hashing and verification. |
| P2-04 | Implement JWT access token issuance with 15 minute TTL. |
| P2-05 | Implement refresh token creation, hashing, storage, and rotation with 7 day TTL. |
| P2-06 | Add auth handlers for register, login, refresh, and logout. |
| P2-07 | Add profile read/update and onboarding completion endpoints. |
| P2-08 | Enforce ownership scoping middleware or service-level checks. |
| P2-09 | Add auth rate limiting for register and login endpoints. |

### 4.3 Deliverables

| Deliverable | Exit Criterion |
|---|---|
| Identity schema | Users can be created, authenticated, refreshed, and logged out |
| Session lifecycle | Refresh rotation invalidates old tokens |
| Onboarding profile | Profile can be completed after registration |
| Security baseline | Protected endpoints reject missing or expired access tokens |

---

## 5. Phase 3 - Core API Endpoints

### 5.1 Goals

Implement the core domain APIs for the Movement Guide, Smart Scheduler, and Nutrition Tracker so the frontend can consume a complete backend contract.

### 5.2 Tasks

#### 5.2.1 Movement Guide

| Task ID | Task |
|---|---|
| P3-01 | Seed exercises, muscles, equipment, and variation links. |
| P3-02 | Build list/filter/search endpoint for exercises. |
| P3-03 | Build exercise detail endpoint with muscles, cues, mistakes, and variations. |
| P3-04 | Add favorite exercise endpoints. |

#### 5.2.2 Smart Scheduler

| Task ID | Task |
|---|---|
| P3-05 | Seed beginner workout templates and session templates. |
| P3-06 | Implement template selection logic based on training days. |
| P3-07 | Implement weekly plan generation transaction. |
| P3-08 | Implement current plan retrieval and session detail endpoints. |
| P3-09 | Implement session customization patch flow. |
| P3-10 | Implement workout start, set logging, skip, complete, and history endpoints. |

#### 5.2.3 Nutrition Tracker

| Task ID | Task |
|---|---|
| P3-11 | Build food item schema and high-protein generated classification. |
| P3-12 | Implement food search against local cache with external API fallback. |
| P3-13 | Implement food log create, read, update, and delete endpoints. |
| P3-14 | Implement daily summary and recent foods endpoints. |

### 5.3 Deliverables

| Deliverable | Exit Criterion |
|---|---|
| Exercise API | Search and detail endpoints return seeded content reliably |
| Scheduler API | User can generate, view, customize, and execute a weekly plan |
| Nutrition API | User can search foods, log meals, and view progress |
| Data integrity | Writes are transaction-safe and ownership-scoped |

---

## 6. Phase 4 - React SPA & Integration

### 6.1 Goals

Build the user-facing experience and wire it to the implemented backend APIs.

### 6.2 Tasks

| Task ID | Task |
|---|---|
| P4-01 | Set up React Router routes for login, register, onboarding, dashboard, exercises, schedule, workout, and nutrition. |
| P4-02 | Implement shared API client with access token handling and refresh retry. |
| P4-03 | Build auth screens and onboarding wizard flows. |
| P4-04 | Build dashboard with protein ring and today's workout summary. |
| P4-05 | Build exercise library and exercise detail pages. |
| P4-06 | Build weekly schedule, session builder, and active workout UI. |
| P4-07 | Build food search, food logging, and daily summary screens. |
| P4-08 | Add loading, empty, and error states for every core route. |
| P4-09 | Wire route guards for auth and onboarding completion. |
| P4-10 | Validate mobile responsiveness and accessibility on core flows. |

### 6.3 Deliverables

| Deliverable | Exit Criterion |
|---|---|
| Functional SPA | All P0 user journeys work in the browser |
| Contract integration | Frontend consumes stable backend endpoints |
| Usable mobile UI | Core flows remain functional at phone widths |

---

## 7. Phase 5 - Hardening, Testing, and Release Readiness

### 7.1 Goals

Close implementation gaps, validate the critical paths, and prepare for production launch.

### 7.2 Tasks

| Task ID | Task |
|---|---|
| P5-01 | Add integration tests for auth, onboarding, plan generation, workout logging, and food logging. |
| P5-02 | Add seed validation for exercise library completeness and template correctness. |
| P5-03 | Add query indexes and confirm search performance targets. |
| P5-04 | Add structured logging, request timing, and health/readiness checks. |
| P5-05 | Verify refresh rotation, cookie handling, and logout revocation behavior. |
| P5-06 | Run end-to-end smoke tests against staging data. |
| P5-07 | Confirm deployment steps, rollback steps, and backup recovery expectations. |

### 7.3 Deliverables

| Deliverable | Exit Criterion |
|---|---|
| Test coverage | Core flows have automated verification |
| Performance readiness | Search and summary queries meet target thresholds |
| Security readiness | Token handling and ownership controls are verified |
| Release readiness | Team can deploy and validate the system repeatably |

---

## 8. Cross-Phase Dependency Map

| Dependency | Why It Must Come First |
|---|---|
| Monorepo scaffold before feature work | All code and tooling depend on repo layout and local startup conventions |
| Auth before protected features | Every user-owned resource requires identity and ownership context |
| Schema before API implementation | Backend endpoints need persistent tables and constraints |
| API before SPA integration | The frontend needs stable contracts to consume |
| Hardening after core slice delivery | Tests and observability are most useful once the main flows exist |

---

## 9. Recommended Execution Order by Team Role

| Role | Focus |
|---|---|
| Backend developer | Phases 1 to 3, then testing and hardening |
| Frontend developer | Phase 1 setup, then Phase 4 integration work |
| Full-stack developer | Auth slice first, then one vertical slice per domain |
| QA / test engineer | Traceability matrix, integration tests, and smoke validation |

---

## 10. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial implementation plan |
