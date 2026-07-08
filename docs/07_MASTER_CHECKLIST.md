# 07 - Master Checklist

| Field | Value |
|---|---|
| **Document ID** | 07_MASTER_CHECKLIST |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Draft for MVP Execution |
| **Last Updated** | 2026-07-05 |
| **Owner** | Engineering Lead |
| **Upstream** | [`06_IMPLEMENTATION_PLAN.md`](06_IMPLEMENTATION_PLAN.md), [`19_REQUIREMENTS_TRACEABILITY.md`](19_REQUIREMENTS_TRACEABILITY.md) |
| **Downstream** | [`12_TEST_STRATEGY.md`](12_TEST_STRATEGY.md), [`17_DEVELOPER_SETUP.md`](17_DEVELOPER_SETUP.md) |

---

## 1. Purpose

This checklist is a high-level, actionable execution companion to the implementation plan. Each item corresponds to the phases in [`06_IMPLEMENTATION_PLAN.md`](06_IMPLEMENTATION_PLAN.md) and should be checked off as work is completed and verified.

---

## 2. Phase 1 - Monorepo Setup & CI/CD

- [x] Create the root monorepo structure with `backend/`, `frontend/`, and `docs/`.
- [x] Initialize the Go module and the React/Vite app.
- [x] Add root documentation files, ignore rules, and environment examples.
- [x] Create the Docker Compose stack for local API and PostgreSQL startup.
- [x] Configure backend and frontend linting and formatting conventions.
- [x] Wire CI to run tests, lint, type checks, and build jobs.
- [x] Add a minimal backend server boot sequence and `/healthz` endpoint.
- [x] Define and document required environment variables.

## 3. Phase 2 - PostgreSQL Schema & Go Fiber Auth

- [x] Create migrations for enums and core identity tables.
- [x] Add `users`, `user_profiles`, and `refresh_tokens` tables.
- [x] Implement password hashing and verification with bcrypt.
- [x] Implement JWT access token issuance with a 15 minute TTL.
- [x] Implement refresh token hashing, storage, and rotation with a 7 day TTL.
- [x] Add register, login, refresh, and logout handlers.
- [x] Add profile read/update and onboarding completion handlers.
- [x] Enforce authenticated ownership checks for user-owned records.
- [x] Add rate limiting for auth endpoints.

## 4. Phase 3 - Core API Endpoints

- [x] Seed the exercise catalog, muscles, equipment, and variation data.
- [x] Implement exercise browse, search, and pagination behavior.
- [x] Implement exercise detail responses with cues, mistakes, and related variations.
- [x] Add favorite exercise endpoints.
- [x] Seed beginner workout templates and template sessions.
- [x] Implement weekly plan generation from profile data and templates.
- [x] Implement current plan retrieval and session customization.
- [x] Implement workout start, set logging, skip, complete, and history endpoints.
- [x] Add the food item cache schema and high-protein classification.
- [x] Implement food search with cache fallback to the external nutrition API.
- [x] Implement food log CRUD and daily summary endpoints.
- [x] Implement recent foods retrieval.

## 5. Phase 4 - React SPA & Integration

- [x] Set up routing for login, register, onboarding, dashboard, exercises, schedule, workout, and nutrition.
- [x] Implement the shared API client with access token handling and refresh retry.
- [x] Build authentication screens and onboarding flows.
- [x] Build the dashboard with protein progress and today’s workout summary.
- [x] Build the exercise library and exercise detail views.
- [x] Build the weekly schedule, session builder, and active workout screens.
- [x] Build the food search, food log, and daily nutrition summary screens.
- [x] Add loading, empty, and error states to all core routes.
- [x] Add route guards for authentication and onboarding completion.
- [x] Verify responsive behavior and accessibility for the core flows.

## 6. Phase 5 - Hardening, Testing, and Release Readiness

- [x] Add integration tests for auth, onboarding, exercise, scheduling, workout, and nutrition flows.
- [x] Validate exercise content completeness and template correctness with automated checks.
- [x] Add query indexes and confirm search performance targets.
- [x] Add structured logging, request timing, and health/readiness probes.
- [x] Verify refresh rotation, cookie handling, and logout revocation behavior.
- [x] Run staging smoke tests for the critical paths.
- [x] Confirm deployment and rollback steps.
- [x] Confirm backup and recovery expectations.

---

## 7. Release Gate Checklist

- [x] All P0 flows in the traceability matrix have at least one passing test.
- [x] All required environment variables are documented and configured for staging.
- [x] The backend and frontend build successfully in CI.
- [x] The database migrations apply cleanly in staging.
- [x] The app can be started locally with one command.
- [x] Auth, plan generation, workout logging, and food logging smoke tests pass.
- [x] No unresolved critical security or ownership-scoping issues remain.

---

## 8. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial master checklist |
