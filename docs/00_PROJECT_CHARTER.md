# 00 — Project Charter

| Field | Value |
|---|---|
| **Document ID** | 00_PROJECT_CHARTER |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Approved for MVP Planning |
| **Last Updated** | 2026-07-05 |
| **Owner** | Product Owner |

---

## 1. Project Identity

| Attribute | Definition |
|---|---|
| **Name** | GymBegin (working title; final naming subject to `11_DECISIONS.md`) |
| **Tagline** | *Know the move. Plan the week. Hit your protein.* |
| **Type** | Multi-user cloud fitness and nutrition companion |
| **Target Audience** | Gym beginners (0–6 months consistent training experience) |
| **Deployment Model** | Cloud-hosted API + responsive web SPA |

GymBegin is a personal fitness and nutrition companion designed to eliminate the three most common failure modes that cause beginners to quit the gym: not knowing how to move safely, not knowing what to do each week, and not knowing how to eat for recovery and muscle gain.

---

## 2. Vision Statement

**Reduce beginner gym anxiety by unifying movement education, structured scheduling, and protein-focused nutrition tracking in one guided experience.**

Most fitness tools solve one problem in isolation. YouTube teaches form but does not schedule your week. Generic workout apps assign routines but do not explain muscles or regressions. Calorie trackers count macros but do not prioritize protein discovery for lifters. GymBegin connects these domains so a beginner can arrive at the gym with a plan, execute it with confidence, and fuel recovery without spreadsheet math.

---

## 3. Problem Summary

Three primary user struggles drive this project. Full business analysis is documented in [`02_BRD.md`](02_BRD.md).

| # | Struggle | One-Line Description |
|---|---|---|
| **P1** | Movement & Form Education | Users are confused about correct gym movements, exercise variations, and the target muscle of each movement. |
| **P2** | Workout Scheduling & Routines | Users cannot build a weekly gym schedule or structure individual sessions (splits, sets, reps). |
| **P3** | Nutrition & Macro Tracking | Users struggle to find, log, and prioritize healthy high-protein food options daily. |

---

## 4. Objectives (SMART — Year 1 MVP)

| ID | Objective | Specific | Measurable | Achievable | Relevant | Time-Bound |
|---|---|---|---|---|---|---|
| **O1** | Ship three core modules to production | Exercise Guide, Smart Scheduler, Protein Tracker | All P0 features in [`01_PRD.md`](01_PRD.md) deployed | Scoped MVP with fixed stack | Directly resolves P1–P3 | MVP launch within 6 months of dev start |
| **O2** | Seed a credible exercise library | ≥80 exercises across 6 movement patterns | Count verified in CMS/seed data | Standard beginner repertoire | Supports form education (P1) | Pre-launch content milestone |
| **O3** | Minimize time-to-first-plan | Weekly plan generated from onboarding | ≤3 user taps after profile completion | Template-driven generation | Reduces schedule paralysis (P2) | Usability test at beta |
| **O4** | Retain onboarded users | Weekly retention for onboarding completers | ≥70% return within 7 days of first session | Habit loop via dashboard + protein ring | Validates product-market fit signal | 30-day window post-launch |

---

## 5. Scope

### 5.1 In Scope (MVP)

| Domain | Capabilities |
|---|---|
| **Identity** | User registration, login, JWT session management, profile (goal, experience level, training days/week, body weight, protein target) |
| **Exercise Guide** | Browse/search exercise library; muscle targets; form cues; common mistakes; exercise variations; equipment filters |
| **Smart Scheduler** | Onboarding schedule wizard; weekly calendar; session templates (Full Body, Upper/Lower, Push/Pull/Legs); session builder; active workout logging (sets, reps, weight) |
| **Protein Tracker** | Food search; macro breakdown; daily meal log; protein progress dashboard; high-protein food discovery |
| **Dashboard** | Today's scheduled workout; daily protein progress; quick links to core modules |

### 5.2 Out of Scope (MVP)

The following are explicitly deferred to post-MVP phases or will not be pursued without a charter amendment:

- Wearable and health-kit integrations (Apple Health, Google Fit, Garmin)
- AI-powered form analysis via camera or computer vision
- Social feed, leaderboards, or community features
- Coach marketplace or live coaching
- Meal delivery, grocery lists, or recipe generation
- Payment processing, subscriptions, or premium tiers
- Native mobile applications (iOS/Android) — web SPA only for MVP
- Multi-language localization beyond English

---

## 6. Stakeholders

| Role | Responsibility | Interest |
|---|---|---|
| **Product Owner** | Vision, prioritization, acceptance | MVP delivery on scope and KPIs |
| **Backend Engineering** | Go Fiber API, PostgreSQL schema, auth | Maintainable modular monolith |
| **Frontend Engineering** | React SPA, responsive UX | Fast, accessible beginner UX |
| **Fitness Content Lead** | Exercise library accuracy, template design | Safe, evidence-based beginner programming |
| **Beta Users** | Feedback from 0–6 month gym beginners | Usable product that reduces anxiety |
| **DevOps / Platform** | Deployment, monitoring, CI/CD | Reliable cloud hosting |

---

## 7. Success Metrics (KPIs)

Targets measured over the **90-day window following MVP launch**.

| Metric | Target | Measurement Method | Source Document |
|---|---|---|---|
| Onboarding completion rate | ≥65% | Funnel: register → profile → first plan generated | Analytics + `user_profiles` |
| WAU / MAU ratio | ≥40% | Unique weekly sessions / unique monthly sessions | Auth session logs |
| Workout session completion | ≥55% of scheduled sessions | `workout_sessions.status = completed` / `planned_sessions` scheduled | [`03_FRD.md`](03_FRD.md) schema |
| Daily food log rate | ≥3 days/week avg per active user | COUNT(`food_logs`) grouped by user/week | [`03_FRD.md`](03_FRD.md) schema |
| Exercise detail engagement | ≥2 min average dwell time | Frontend analytics on `/exercises/:slug` | Analytics pipeline |
| API p95 latency | <300 ms (excluding food search) | APM / request duration middleware | [`05_ARCHITECTURE.md`](05_ARCHITECTURE.md) |

### 7.1 Leading Indicators (Pre-Launch)

| Indicator | Target | Purpose |
|---|---|---|
| Usability test task completion | 5/5 users complete signup → workout → food log in <15 min | Validates beginner UX |
| Exercise content review sign-off | 100% of seed library reviewed by Fitness Content Lead | Reduces injury/misinformation risk |
| Critical path E2E tests passing | 100% of P0 flows green in CI | Release gate |

---

## 8. Constraints and Dependencies

### 8.1 Technical Constraints (Fixed)

| Constraint | Specification |
|---|---|
| Backend framework | Go Fiber v2 |
| Frontend framework | React 18+ SPA (Vite build tool) |
| Database | PostgreSQL 16 |
| Authentication | JWT (access + refresh tokens) |
| API style | REST JSON over HTTPS |
| Repository layout | Monorepo: `backend/`, `frontend/`, `docs/` |

### 8.2 External Dependencies

| Dependency | Purpose | Risk Mitigation |
|---|---|---|
| USDA FoodData Central (or equivalent open API) | Nutrition search and macro data | Cache results in `food_items`; document license in `09_OPEN_SOURCE_STANDARD.md` |
| Static media hosting (CDN) | Exercise demonstration images/GIFs | Placeholder URLs in MVP; formal video strategy in `11_DECISIONS.md` |
| Cloud hosting provider | API + database deployment | Docker Compose for local parity; provider TBD in `05_ARCHITECTURE.md` |

### 8.3 Content Dependencies

- Exercise library seed data requires fitness professional review before production release.
- Workout templates must align with beginner business rules defined in [`02_BRD.md`](02_BRD.md) Section 6.

---

## 9. Assumptions

| ID | Assumption |
|---|---|
| A1 | Target users have smartphone or desktop browser access and basic internet connectivity. |
| A2 | Users train at a gym with standard equipment (barbell, dumbbells, cables, machines). |
| A3 | English-language UI is sufficient for MVP beta cohort. |
| A4 | Multi-user cloud deployment with data isolation per authenticated user. |
| A5 | Industry benchmark: ~50% of new gym members discontinue within 6 months (used for business case sizing in BRD). |

---

## 10. Risks (Executive Summary)

Full analysis deferred to [`10_RISK_REGISTER.md`](10_RISK_REGISTER.md). Top risks at charter level:

| Risk | Likelihood | Impact | Mitigation Summary |
|---|---|---|---|
| Exercise content inaccuracy causes user injury | Medium | Critical | Expert review gate; conservative beginner templates |
| Nutrition API rate limits or downtime | Medium | High | Local `food_items` cache; graceful degradation |
| Beginner UX too complex despite scope cuts | Medium | High | Usability testing; ≤3-tap plan generation target |
| Scope creep from "nice-to-have" fitness features | High | Medium | Strict P0/P1/P2 prioritization in PRD |
| JWT/session security misconfiguration | Low | Critical | Threat model in `14_SECURITY_THREAT_MODEL.md`; security review |

---

## 11. Document Map

This charter is the entry point. Recommended reading order for the foundational suite:

```mermaid
flowchart LR
  Charter["00_PROJECT_CHARTER"]
  BRD["02_BRD"]
  PRD["01_PRD"]
  FRD["03_FRD"]
  Arch["05_ARCHITECTURE"]
  Charter --> BRD --> PRD --> FRD --> Arch
```

### 11.1 Core Documents (This Phase)

| Document | Purpose |
|---|---|
| [`00_PROJECT_CHARTER.md`](00_PROJECT_CHARTER.md) | Vision, scope, KPIs (this document) |
| [`02_BRD.md`](02_BRD.md) | Business requirements and beginner problem analysis |
| [`01_PRD.md`](01_PRD.md) | Product features: Exercise Guide, Smart Scheduler, Protein Tracker |
| [`03_FRD.md`](03_FRD.md) | Functional flows, API contracts, database schema |
| [`05_ARCHITECTURE.md`](05_ARCHITECTURE.md) | System design, deployment, technology decisions |

### 11.2 Planned Follow-On Documents

| Document | Purpose |
|---|---|
| `BLUEPRINT.md` | Single-page system overview |
| `04_TRD.md` | Technical requirements (OpenAPI, env vars, CI) |
| `06_IMPLEMENTATION_PLAN.md` | Sprint breakdown and milestones |
| `07_MASTER_CHECKLIST.md` | Release readiness checklist |
| `08_ROADMAP.md` | Post-MVP feature timeline |
| `09_OPEN_SOURCE_STANDARD.md` | Licensing and third-party attribution |
| `10_RISK_REGISTER.md` | Full risk catalog |
| `11_DECISIONS.md` | Architecture Decision Records (ADRs) |
| `12_TEST_STRATEGY.md` | QA approach and coverage targets |
| `13_GLOSSARY.md` | Domain terminology |
| `14_SECURITY_THREAT_MODEL.md` | STRIDE analysis |
| `17_DEVELOPER_SETUP.md` | Local environment bootstrap |
| `19_REQUIREMENTS_TRACEABILITY.md` | BR → PR → FR → Test mapping |

---

## 12. Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Product Owner | _TBD_ | | |
| Lead Architect | _TBD_ | | |
| Fitness Content Lead | _TBD_ | | |

---

## 13. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial charter for MVP |
