# 19 - Requirements Traceability Matrix

| Field | Value |
|---|---|
| **Document ID** | 19_REQUIREMENTS_TRACEABILITY |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Draft for MVP Execution |
| **Last Updated** | 2026-07-05 |
| **Owner** | Lead Architect |
| **Upstream** | [`00_PROJECT_CHARTER.md`](00_PROJECT_CHARTER.md), [`01_PRD.md`](01_PRD.md), [`02_BRD.md`](02_BRD.md), [`03_FRD.md`](03_FRD.md), [`04_TRD.md`](04_TRD.md) |
| **Downstream** | [`06_IMPLEMENTATION_PLAN.md`](06_IMPLEMENTATION_PLAN.md), [`07_MASTER_CHECKLIST.md`](07_MASTER_CHECKLIST.md), [`12_TEST_STRATEGY.md`](12_TEST_STRATEGY.md) |

---

## 1. Purpose

This document is the QA source of truth for end-to-end traceability. It maps the execution chain from charter objectives through business requirements, product requirements, functional flows, and the technical/API layer.

The intended verification rule is simple: every P0/P1 user-facing capability must be traceable from a charter objective to a business requirement, to a product requirement, to a functional flow, and finally to a technical implementation target.

---

## 2. Traceability Legend

| Abbreviation | Meaning |
|---|---|
| `O#` | Charter objective |
| `BR-xxx` | Business requirement |
| `PR-xxx` | Product requirement |
| `FR-FLOW-xxx` | Functional flow |
| `TR-xxx` | Technical requirement from [`04_TRD.md`](04_TRD.md) |
| API | REST endpoint or endpoint family |

---

## 3. Master Traceability Matrix

| Charter Objective | Business Requirement | Product Requirement | Functional Flow | Technical Requirement | API Endpoint(s) |
|---|---|---|---|---|---|
| O1 - Ship three core modules to production | BR-001 | PR-EX-01, PR-EX-02 | FR-FLOW-03, FR-FLOW-04 | TR-API-EX-01, TR-API-EX-02 | `GET /api/v1/exercises`, `GET /api/v1/exercises/:slug` |
| O1 - Ship three core modules to production | BR-005 | PR-WS-01, PR-WS-04 | FR-FLOW-02, FR-FLOW-05 | TR-API-SCH-01, TR-API-SCH-02 | `POST /api/v1/plans/generate`, `GET /api/v1/plans/current` |
| O1 - Ship three core modules to production | BR-009 | PR-NT-01, PR-NT-03 | FR-FLOW-08, FR-FLOW-09 | TR-API-NUT-01, TR-API-NUT-02 | `GET /api/v1/foods/search`, `POST /api/v1/food-logs`, `GET /api/v1/food-logs` |
| O2 - Seed a credible exercise library | BR-001 | PR-EX-01 | FR-FLOW-03 | TR-DATA-EX-01 | `GET /api/v1/exercises` |
| O2 - Seed a credible exercise library | BR-002 | PR-EX-02 | FR-FLOW-04 | TR-DATA-EX-02 | `GET /api/v1/exercises/:slug` |
| O2 - Seed a credible exercise library | BR-003 | PR-EX-03 | FR-FLOW-04 | TR-DATA-EX-03 | `GET /api/v1/exercises/:slug` |
| O2 - Seed a credible exercise library | BR-004 | PR-EX-01 | FR-FLOW-03 | TR-API-EX-01 | `GET /api/v1/exercises` |
| O3 - Minimize time-to-first-plan | BR-005 | PR-WS-01, PR-WS-04 | FR-FLOW-02, FR-FLOW-05 | TR-API-SCH-02, TR-DATA-SCH-01 | `POST /api/v1/plans/generate` |
| O3 - Minimize time-to-first-plan | BR-006 | PR-WS-03, PR-WS-04 | FR-FLOW-05, FR-FLOW-06 | TR-API-SCH-03, TR-API-SCH-04 | `GET /api/v1/sessions/:id`, `PATCH /api/v1/sessions/:id` |
| O3 - Minimize time-to-first-plan | BR-008 | PR-WS-05 | FR-FLOW-07 | TR-API-WO-01, TR-API-WO-02 | `POST /api/v1/workouts/:sessionId/start`, `POST /api/v1/workouts/:id/complete` |
| O4 - Retain onboarded users | BR-011 | PR-NT-04 | FR-FLOW-09 | TR-API-NUT-03, TR-DATA-NUT-01 | `GET /api/v1/food-logs?date=YYYY-MM-DD` |
| O4 - Retain onboarded users | BR-012 | PR-NT-06 | FR-FLOW-08 | TR-API-NUT-04 | `GET /api/v1/food-logs/recent` |

---

## 4. Requirement-to-Endpoint Detail

### 4.1 Authentication and Profile

| BR | PR | FR Flow | TR | API |
|---|---|---|---|---|
| BR-009 | Auth / Profile | FR-FLOW-01, FR-FLOW-02 | TR-API-AUTH-01, TR-API-AUTH-02 | `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`, `GET /api/v1/profile`, `PATCH /api/v1/profile`, `POST /api/v1/profile/onboarding` |

### 4.2 Movement Guide

| BR | PR | FR Flow | TR | API |
|---|---|---|---|---|
| BR-001 | PR-EX-01 | FR-FLOW-03 | TR-API-EX-01 | `GET /api/v1/exercises` |
| BR-002 | PR-EX-02 | FR-FLOW-04 | TR-API-EX-02 | `GET /api/v1/exercises/:slug` |
| BR-003 | PR-EX-03 | FR-FLOW-04 | TR-DATA-EX-03 | `GET /api/v1/exercises/:slug` |
| BR-004 | PR-EX-01 | FR-FLOW-03 | TR-API-EX-01 | `GET /api/v1/exercises` |

### 4.3 Smart Scheduler

| BR | PR | FR Flow | TR | API |
|---|---|---|---|---|
| BR-005 | PR-WS-01, PR-WS-04 | FR-FLOW-02, FR-FLOW-05 | TR-API-SCH-02, TR-DATA-SCH-01 | `POST /api/v1/plans/generate`, `GET /api/v1/templates` |
| BR-006 | PR-WS-03, PR-WS-04 | FR-FLOW-05, FR-FLOW-06 | TR-API-SCH-03 | `GET /api/v1/sessions/:id`, `PATCH /api/v1/sessions/:id` |
| BR-007 | PR-WS-03 | FR-FLOW-06 | TR-API-SCH-03 | `PATCH /api/v1/sessions/:id` |
| BR-008 | PR-WS-05, PR-WS-06 | FR-FLOW-07 | TR-API-WO-01, TR-API-WO-02 | `POST /api/v1/workouts/:sessionId/start`, `GET /api/v1/workouts/:id`, `POST /api/v1/workouts/:id/sets`, `POST /api/v1/workouts/:id/exercises/:exerciseId/skip`, `POST /api/v1/workouts/:id/complete`, `GET /api/v1/workouts/history` |

### 4.4 Nutrition Tracker

| BR | PR | FR Flow | TR | API |
|---|---|---|---|---|
| BR-009 | PR-NT-01, PR-NT-02, PR-NT-03 | FR-FLOW-08 | TR-API-NUT-01, TR-API-NUT-02 | `GET /api/v1/foods/search`, `POST /api/v1/food-logs`, `PATCH /api/v1/food-logs/:id`, `DELETE /api/v1/food-logs/:id` |
| BR-010 | PR-NT-05 | FR-FLOW-08 | TR-DATA-NUT-02 | `GET /api/v1/foods/search?high_protein=true` |
| BR-011 | PR-NT-04 | FR-FLOW-09 | TR-API-NUT-03 | `GET /api/v1/food-logs?date=YYYY-MM-DD` |
| BR-012 | PR-NT-06 | FR-FLOW-08 | TR-API-NUT-04 | `GET /api/v1/food-logs/recent` |

---

## 5. Traceability by Test Intent

| Test Intent | Linked Requirements |
|---|---|
| Auth happy path | O1, BR-009, FR-FLOW-01, TR-API-AUTH-01 |
| Onboarding completion | O3, BR-005, FR-FLOW-02, TR-API-SCH-02 |
| Exercise discovery | O2, BR-001, BR-002, FR-FLOW-03, FR-FLOW-04, TR-API-EX-01, TR-API-EX-02 |
| Weekly plan generation | O1, O3, BR-005, BR-006, FR-FLOW-05, TR-API-SCH-02, TR-DATA-SCH-01 |
| Active workout logging | O3, BR-008, FR-FLOW-07, TR-API-WO-01 |
| Food search and log | O1, O4, BR-009, BR-011, BR-012, FR-FLOW-08, FR-FLOW-09, TR-API-NUT-01, TR-API-NUT-03, TR-API-NUT-04 |

---

## 6. Coverage Rules

| Rule | Requirement |
|---|---|
| Full traceability | Every P0 feature must appear in at least one row of the master matrix. |
| No orphan requirements | No BR, PR, or FR flow may remain without a technical implementation target. |
| Endpoint specificity | API references must use the exact REST path or clearly defined path family. |
| QA readiness | Test cases should map back to this matrix rather than directly to prose in other documents. |

---

## 7. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial requirements traceability matrix |
