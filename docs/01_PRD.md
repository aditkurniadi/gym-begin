# 01 — Product Requirements Document (PRD)

| Field | Value |
|---|---|
| **Document ID** | 01_PRD |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Approved for MVP Planning |
| **Last Updated** | 2026-07-05 |
| **Owner** | Product Owner |
| **Upstream** | [`00_PROJECT_CHARTER.md`](00_PROJECT_CHARTER.md), [`02_BRD.md`](02_BRD.md) |
| **Downstream** | [`03_FRD.md`](03_FRD.md), [`05_ARCHITECTURE.md`](05_ARCHITECTURE.md) |

---

## 1. Product Overview

### 1.1 Product Summary

GymBegin is a multi-user cloud web application that guides gym beginners through three integrated modules:

| Module | Codename | Solves |
|---|---|---|
| **Exercise Guide** | `PR-EX` | P1 — Movement & form education |
| **Smart Scheduler** | `PR-WS` | P2 — Workout scheduling & routines |
| **Protein Tracker** | `PR-NT` | P3 — Nutrition & macro tracking |

### 1.2 Product Goals (MVP)

| Goal | Metric | Target |
|---|---|---|
| Reduce time-to-first-workout | Onboarding funnel duration | ≤15 minutes (BAC-001) |
| Drive weekly training consistency | Session completion rate | ≥55% of scheduled sessions |
| Establish daily nutrition habit | Food log frequency | ≥3 days/week per active user |
| Build exercise confidence | Exercise detail page engagement | ≥2 min average dwell |

### 1.3 Target User

Gym beginners with **0–6 months** of consistent training experience, training **2–6 days per week**, primarily seeking **muscle gain** or **general fitness**. See personas in [`02_BRD.md`](02_BRD.md) Section 3.

---

## 2. User Journeys

### 2.1 Journey Map Overview

```mermaid
journey
  title Beginner First Week with GymBegin
  section Onboard
    Register account: 3: User
    Set goal and experience: 4: User
    Choose training days: 5: User
    Generate weekly plan: 5: User
  section Train
    View today workout on dashboard: 5: User
    Read exercise form guide: 4: User
    Log sets in active workout: 5: User
    Complete session: 5: User
  section Fuel
    Search high protein food: 4: User
    Log meal: 5: User
    Check protein ring: 5: User
```

### 2.2 Journey 1 — Onboarding to First Plan

| Step | User Action | System Response | Success Criteria |
|---|---|---|---|
| 1 | Opens app, taps Register | Shows registration form | Account created |
| 2 | Enters email, password | Validates, creates user + empty profile | JWT issued |
| 3 | Completes onboarding wizard | Collects goal, experience, days/week, body weight | Profile saved |
| 4 | Reviews recommended split | Shows template name (e.g., "Upper/Lower — 4 days") | User understands plan |
| 5 | Confirms plan generation | Creates `weekly_plans` + sessions for current week | Calendar populated |
| 6 | Lands on dashboard | Shows today's session + protein target | ≤3 taps from wizard confirm |

**Maps to:** PR-WS-01, PR-WS-04, FR-FLOW-01, FR-FLOW-02, FR-FLOW-05

### 2.3 Journey 2 — Exercise Discovery

| Step | User Action | System Response | Success Criteria |
|---|---|---|---|
| 1 | Navigates to Exercise Library | Shows filterable grid/list | Exercises load <1s |
| 2 | Filters by "Chest" + "Dumbbell" | Returns matching exercises | Relevant results |
| 3 | Opens "Dumbbell Bench Press" detail | Shows muscles, cues, mistakes, media | All P0 fields visible |
| 4 | Taps regression variation | Navigates to "Push-Up" detail | Variation ladder works |
| 5 | (Optional) Adds to custom session | Exercise appended to session builder | Customization saved |

**Maps to:** PR-EX-01, PR-EX-02, PR-EX-03, FR-FLOW-03, FR-FLOW-04

### 2.4 Journey 3 — Workout Execution

| Step | User Action | System Response | Success Criteria |
|---|---|---|---|
| 1 | Views weekly schedule | 7-day calendar with session cards | Current week displayed |
| 2 | Taps "Start Workout" on today | Enters Active Workout Mode | Timer starts; first exercise shown |
| 3 | Reads inline form cue link | Opens exercise detail overlay/modal | Cues accessible mid-workout |
| 4 | Logs Set 1: 10 reps × 20 kg | Saves to `set_logs` | Set appears in log |
| 5 | Completes all exercises | Shows session summary | Status → completed |
| 6 | Returns to dashboard | Today's workout marked done | Completion reflected |

**Maps to:** PR-WS-02, PR-WS-05, FR-FLOW-07

### 2.5 Journey 4 — Nutrition Logging

| Step | User Action | System Response | Success Criteria |
|---|---|---|---|
| 1 | Opens Nutrition tab | Shows daily summary + protein ring | Today's date default |
| 2 | Taps "Add Food" | Opens search with high-protein toggle | Filter available |
| 3 | Searches "greek yogurt" | Returns results sorted by protein density | Results <2s |
| 4 | Selects item, sets servings = 1, meal = Breakfast | Creates `food_log` entry | Macros updated live |
| 5 | Views protein ring | Ring fills proportionally to target | Remaining grams shown |

**Maps to:** PR-NT-01, PR-NT-03, PR-NT-04, PR-NT-05, FR-FLOW-08, FR-FLOW-09

---

## 3. Feature Module A — Exercise Guide (`PR-EX`)

### 3.1 Module Purpose

Provide a searchable, educational exercise library that answers **what muscles**, **how to perform**, **what to avoid**, and **what alternatives exist** for every movement in the user's program.

### 3.2 Feature Specifications

#### PR-EX-01 — Exercise Library Browser

| Attribute | Specification |
|---|---|
| **Priority** | P0 (MVP) |
| **BR Trace** | BR-001, BR-004 |
| **Description** | Grid/list view of all exercises with search and multi-filter support. |
| **Filters** | Muscle group, equipment, movement pattern, difficulty level |
| **Search** | Full-text search on exercise name; debounced 300 ms |
| **Sort** | Alphabetical (default), difficulty ascending |
| **Empty state** | "No exercises match your filters. Try removing a filter." |
| **Acceptance Criteria** | AC-EX-01: Filter by muscle returns only exercises with that muscle as primary or secondary. AC-EX-02: Search "squat" returns barbell squat, goblet squat, etc. AC-EX-03: Page loads ≤20 exercises with pagination (20 per page). |

#### PR-EX-02 — Exercise Detail Page

| Attribute | Specification |
|---|---|
| **Priority** | P0 (MVP) |
| **BR Trace** | BR-001, BR-002, BR-003 |
| **Description** | Dedicated page per exercise at `/exercises/:slug`. |
| **Content blocks** | Name, difficulty badge, movement pattern tag, media (image/GIF/video placeholder), primary muscles (highlighted), secondary muscles, step-by-step form cues (ordered list), common mistakes (warning list), linked variations |
| **Actions** | "Add to Session" (if session builder context), "Favorite" (P2) |
| **Acceptance Criteria** | AC-EX-04: Every seed exercise renders all content blocks without empty required fields. AC-EX-05: Primary muscles visually distinct from secondary. AC-EX-06: At least one variation link shown when variations exist. |

#### PR-EX-03 — Variation Ladder

| Attribute | Specification |
|---|---|
| **Priority** | P1 |
| **BR Trace** | BR-003 |
| **Description** | Structured links between related exercises showing regression → standard → progression path. |
| **Variation types** | `regression`, `progression`, `alternate` (equipment substitute) |
| **UI** | Horizontal ladder or grouped list on detail page |
| **Acceptance Criteria** | AC-EX-07: Regression exercises show "Easier" badge. AC-EX-08: Clicking variation navigates to that exercise's detail page. |

#### PR-EX-04 — Favorites

| Attribute | Specification |
|---|---|
| **Priority** | P2 |
| **BR Trace** | BR-001 |
| **Description** | User can save exercises to a personal favorites list accessible from library sidebar. |
| **Persistence** | `user_favorite_exercises` table |
| **Acceptance Criteria** | AC-EX-09: Favorited exercise persists across sessions. AC-EX-10: Unfavorite removes from list immediately. |

#### PR-EX-05 — Movement Pattern Tags

| Attribute | Specification |
|---|---|
| **Priority** | P1 |
| **BR Trace** | BR-001 |
| **Description** | Every exercise tagged with one primary movement pattern for filtering and programming logic. |
| **Taxonomy** | `push`, `pull`, `hinge`, `squat`, `carry`, `core` |
| **Acceptance Criteria** | AC-EX-11: 100% of seed library exercises have exactly one movement pattern. AC-EX-12: Pattern filter returns correct subset. |

---

## 4. Feature Module B — Smart Scheduler (`PR-WS`)

### 4.1 Module Purpose

Generate, display, customize, and execute beginner-appropriate weekly training plans with pre-structured sessions including exercise order, sets, reps, and rest periods.

### 4.2 Feature Specifications

#### PR-WS-01 — Onboarding Schedule Wizard

| Attribute | Specification |
|---|---|
| **Priority** | P0 (MVP) |
| **BR Trace** | BR-005 |
| **Description** | Multi-step wizard during first login collecting training preferences and generating initial plan. |
| **Steps** | (1) Goal selection, (2) Experience level, (3) Days per week slider (2–6), (4) Body weight for protein calc, (5) Template recommendation + confirm |
| **Logic** | Applies BRU-003 template selection rules |
| **Acceptance Criteria** | AC-WS-01: 3 days/week recommends Full Body. AC-WS-02: 4 days/week recommends Upper/Lower. AC-WS-03: Plan generated on confirm without additional input. |

#### PR-WS-02 — Weekly Calendar View

| Attribute | Specification |
|---|---|
| **Priority** | P0 (MVP) |
| **BR Trace** | BR-005, BR-008 |
| **Description** | 7-day horizontal (desktop) or vertical (mobile) calendar showing planned sessions. |
| **Session card** | Day label, session name (e.g., "Upper A"), status badge (scheduled/completed/skipped), exercise count |
| **Navigation** | Previous/next week arrows |
| **Acceptance Criteria** | AC-WS-04: Current week loads on page open. AC-WS-05: Completed sessions show green check badge. AC-WS-06: Rest days show "Rest" label. |

#### PR-WS-03 — Session Builder

| Attribute | Specification |
|---|---|
| **Priority** | P0 (MVP) |
| **BR Trace** | BR-006, BR-007 |
| **Description** | Editable ordered list of exercises for a planned session. |
| **Fields per exercise** | Exercise name (linked to detail), target sets, target reps, rest seconds |
| **Actions** | Reorder (drag), swap exercise (opens library picker), remove, add from library |
| **Constraints** | Minimum 3 exercises per session; maximum 10; compound movements should remain before accessories (warning, not block) |
| **Acceptance Criteria** | AC-WS-07: User can swap an exercise and changes persist after save. AC-WS-08: Adding exercise appends to end of list by default. AC-WS-09: Removed exercise no longer appears in active workout for that session. |

#### PR-WS-04 — Template Library

| Attribute | Specification |
|---|---|
| **Priority** | P0 (MVP) |
| **BR Trace** | BR-005, BR-006 |
| **Description** | Pre-built workout templates stored in database, selectable during onboarding or plan regeneration. |
| **MVP templates** | Full Body (2–3 days), Upper/Lower (4 days), Push/Pull/Legs (5–6 days) — all beginner variants |
| **Template contents** | Session names, exercise lists, default sets/reps/rest per BRU-001 and BRU-004 |
| **Acceptance Criteria** | AC-WS-10: Each template produces correct number of sessions per week. AC-WS-11: All template exercises exist in exercise library. AC-WS-12: Beginner templates use 8–12 rep range defaults. |

#### PR-WS-05 — Active Workout Mode

| Attribute | Specification |
|---|---|
| **Priority** | P0 (MVP) |
| **BR Trace** | BR-006, BR-008 |
| **Description** | Full-screen workout execution interface for logging sets in real time. |
| **UI elements** | Current exercise name + link to form guide, set tracker (set number, reps input, weight input), rest timer (countdown from `rest_seconds`), Previous/Next exercise navigation, "Complete Workout" button |
| **State** | Creates `workout_sessions` record on start; status transitions: `in_progress` → `completed` |
| **Acceptance Criteria** | AC-WS-13: Rest timer auto-starts after set logged. AC-WS-14: User can skip an exercise (marked skipped, not blocking completion). AC-WS-15: Workout cannot complete with zero logged sets (BRU-010). AC-WS-16: Completed workout updates planned session status. |

#### PR-WS-06 — History & PR Tracking

| Attribute | Specification |
|---|---|
| **Priority** | P1 |
| **BR Trace** | BR-008 |
| **Description** | List of past workout sessions with summary stats; highlight personal records (max weight × reps). |
| **Data shown** | Date, session name, duration, total volume (sets × reps × weight), exercise list |
| **PR detection** | Max weight for given exercise across all history |
| **Acceptance Criteria** | AC-WS-17: History sorted by date descending. AC-WS-18: PR badge shown when current session exceeds previous max. |

#### PR-WS-07 — Auto Progression Suggestions

| Attribute | Specification |
|---|---|
| **Priority** | P2 |
| **BR Trace** | BR-008 |
| **Description** | When user completes all sets at top of rep range, suggest +2.5 kg or +1 rep next session. |
| **Trigger** | All sets logged at target reps for an exercise in completed session |
| **UI** | Toast/inline suggestion on session summary |
| **Acceptance Criteria** | AC-WS-19: Suggestion appears only when trigger conditions met. AC-WS-20: User can accept (updates next session targets) or dismiss. |

---

## 5. Feature Module C — Protein Tracker (`PR-NT`)

### 5.1 Module Purpose

Enable fast daily food logging with automatic macro calculation, protein-first discovery, and visual progress toward a personalized daily protein target.

### 5.2 Feature Specifications

#### PR-NT-01 — Food Search

| Attribute | Specification |
|---|---|
| **Priority** | P0 (MVP) |
| **BR Trace** | BR-009, BR-010 |
| **Description** | Debounced search against local `food_items` cache populated from external nutrition API. |
| **Behavior** | Query external API on cache miss; store result in `food_items` for future searches |
| **Debounce** | 300 ms |
| **Acceptance Criteria** | AC-NT-01: Search returns results within 2 seconds (p95). AC-NT-02: Cached items returned without external API call. AC-NT-03: Empty query shows recent/staple foods (P1) or prompt text. |

#### PR-NT-02 — Macro Breakdown

| Attribute | Specification |
|---|---|
| **Priority** | P0 (MVP) |
| **BR Trace** | BR-009 |
| **Description** | Display protein, carbohydrates, fat, and calories per serving for selected food item. |
| **Calculation** | `total_macro = per_serving_macro × servings_logged` |
| **Display** | Protein emphasized (larger font / primary color); macros shown as grams and calories |
| **Acceptance Criteria** | AC-NT-04: Macros displayed before user confirms log entry. AC-NT-05: Totals recalculate live when servings adjusted. |

#### PR-NT-03 — Daily Log

| Attribute | Specification |
|---|---|
| **Priority** | P0 (MVP) |
| **BR Trace** | BR-009 |
| **Description** | Chronological food log grouped by meal type for selected date. |
| **Meal types** | `breakfast`, `lunch`, `dinner`, `snack` |
| **Entry fields** | Food name, servings, meal type, optional notes |
| **Actions** | Add entry, edit servings, delete entry |
| **Acceptance Criteria** | AC-NT-06: Log entries grouped under correct meal headers. AC-NT-07: Delete removes entry and updates daily totals immediately. AC-NT-08: User can log for today and past 7 days. |

#### PR-NT-04 — Protein Progress Dashboard

| Attribute | Specification |
|---|---|
| **Priority** | P0 (MVP) |
| **BR Trace** | BR-011 |
| **Description** | Visual protein ring (or progress bar) on dashboard and nutrition page showing consumed vs. target. |
| **Data** | `SUM(protein_g × servings)` for `logged_date` vs. `user_profiles.protein_target_g` |
| **Display** | Current grams, target grams, remaining grams, percentage fill |
| **Acceptance Criteria** | AC-NT-09: Ring updates within 1 second of new log entry. AC-NT-10: Over-target shown as 100%+ with distinct color (not error). AC-NT-11: Dashboard and nutrition page show consistent values. |

#### PR-NT-05 — High-Protein Filter

| Attribute | Specification |
|---|---|
| **Priority** | P0 (MVP) |
| **BR Trace** | BR-010 |
| **Description** | Toggle/filter in food search showing only high-protein classified items (BRU-006). |
| **UI** | Toggle switch "High protein only"; optional sort by protein density descending |
| **Acceptance Criteria** | AC-NT-12: Filter excludes items not meeting BRU-006. AC-NT-13: High-protein badge visible on qualifying items in unfiltered results. |

#### PR-NT-06 — Recent & Staple Foods

| Attribute | Specification |
|---|---|
| **Priority** | P1 |
| **BR Trace** | BR-012 |
| **Description** | Quick-access list of recently logged foods and user-pinned staples for one-tap re-log. |
| **Recent** | Last 10 unique foods logged by user |
| **Staples** | User-pinned items (max 20) |
| **Action** | Tap → pre-fill log form with last-used servings and meal type |
| **Acceptance Criteria** | AC-NT-14: One-tap re-log creates entry with previous servings. AC-NT-15: Pin/unpin staple persists across sessions. |

#### PR-NT-07 — Custom Food Entry

| Attribute | Specification |
|---|---|
| **Priority** | P2 |
| **BR Trace** | BR-009 |
| **Description** | Manual entry form for foods not found in search (name, serving size, protein, carbs, fat, calories). |
| **Scope** | Saved to `food_items` with `external_id = null`; visible only to creating user |
| **Acceptance Criteria** | AC-NT-16: Custom food appears in search for that user. AC-NT-17: Macros calculate correctly on log. |

---

## 6. Cross-Module Features

### 6.1 Authentication & Profile

| Feature | Priority | Description |
|---|---|---|
| Registration | P0 | Email + password; creates user and empty profile |
| Login | P0 | Returns JWT access token (15 min) + refresh token (7 days, httpOnly cookie) |
| Profile management | P0 | Edit display name, goal, experience, body weight, protein target, training days |
| Dashboard | P0 | Aggregates today's workout card + protein ring + quick navigation |

### 6.2 Dashboard Layout (MVP)

```
┌─────────────────────────────────────────┐
│  Good morning, {name}                   │
│  ┌──────────────┐  ┌──────────────────┐ │
│  │ Protein Ring │  │ Today's Workout  │ │
│  │  82 / 128g   │  │ Upper Body A     │ │
│  │              │  │ [Start Workout]  │ │
│  └──────────────┘  └──────────────────┘ │
│  ┌─────────┐ ┌──────────┐ ┌──────────┐  │
│  │Exercises│ │ Schedule │ │ Nutrition│  │
│  └─────────┘ └──────────┘ └──────────┘  │
└─────────────────────────────────────────┘
```

---

## 7. Non-Functional Requirements (Product-Facing)

| ID | Requirement | Target | Priority |
|---|---|---|---|
| **NFR-01** | Mobile-responsive layout | Functional at 375px viewport width | P0 |
| **NFR-02** | Page load time (exercise library) | <2 seconds on 4G connection | P0 |
| **NFR-03** | Accessibility | WCAG 2.1 AA for auth, dashboard, active workout, food log flows | P0 |
| **NFR-04** | Offline exercise library read cache | Service worker cache for exercise list + detail (read-only) | P2 |
| **NFR-05** | Browser support | Latest 2 versions of Chrome, Firefox, Safari, Edge | P0 |
| **NFR-06** | Data isolation | Users cannot access other users' data | P0 |

---

## 8. MVP Release Definition

### 8.1 Release Scope

MVP release includes **all P0 features** across three modules plus authentication and profile:

| Module | P0 Features |
|---|---|
| Exercise Guide | PR-EX-01, PR-EX-02 |
| Smart Scheduler | PR-WS-01, PR-WS-02, PR-WS-03, PR-WS-04, PR-WS-05 |
| Protein Tracker | PR-NT-01, PR-NT-02, PR-NT-03, PR-NT-04, PR-NT-05 |
| Platform | Auth, Profile, Dashboard |

### 8.2 Release Exclusions

P1 and P2 features ship in subsequent releases per [`08_ROADMAP.md`](08_ROADMAP.md) (planned). MVP does not include PR-EX-03 through PR-EX-05 (except movement pattern tags used internally), PR-WS-06, PR-WS-07, PR-NT-06, PR-NT-07.

### 8.3 Release Criteria

| Gate | Condition |
|---|---|
| Feature complete | All P0 acceptance criteria pass |
| Content ready | ≥80 seed exercises reviewed and loaded |
| Templates ready | 3 beginner templates loaded and validated |
| QA | P0 E2E test suite green |
| Performance | API p95 <300ms; food search p95 <2s |
| Security | Auth endpoints rate-limited; JWT rotation working |
| Usability | BAC-001 passed with ≥5 users |

---

## 9. Traceability Matrix (BR → PR)

| Business Requirement | Product Features | Functional Flows |
|---|---|---|
| BR-001 | PR-EX-01, PR-EX-02, PR-EX-05 | FR-FLOW-03, FR-FLOW-04 |
| BR-002 | PR-EX-02 | FR-FLOW-04 |
| BR-003 | PR-EX-02, PR-EX-03 | FR-FLOW-04 |
| BR-004 | PR-EX-01 | FR-FLOW-03 |
| BR-005 | PR-WS-01, PR-WS-02, PR-WS-04 | FR-FLOW-02, FR-FLOW-05 |
| BR-006 | PR-WS-03, PR-WS-04, PR-WS-05 | FR-FLOW-05, FR-FLOW-07 |
| BR-007 | PR-WS-03 | FR-FLOW-06 |
| BR-008 | PR-WS-05, PR-WS-06 | FR-FLOW-07 |
| BR-009 | PR-NT-01, PR-NT-02, PR-NT-03 | FR-FLOW-08 |
| BR-010 | PR-NT-05 | FR-FLOW-08 |
| BR-011 | PR-NT-04 | FR-FLOW-09 |
| BR-012 | PR-NT-06 | FR-FLOW-08 |

---

## 10. Open Questions

Items requiring decision and documentation in [`11_DECISIONS.md`](11_DECISIONS.md):

| ID | Question | Options | Impact |
|---|---|---|---|
| **OQ-001** | Exercise demonstration media hosting | Self-hosted CDN vs. embedded YouTube | Content workflow, cost, offline support |
| **OQ-002** | Default unit system | Metric (kg) vs. imperial (lbs) vs. locale-detected | UI labels, database storage (store kg, display conversion?) |
| **OQ-003** | Rest day placement algorithm | Fixed spacing vs. user-selected days | Schedule wizard UX |
| **OQ-004** | Refresh token storage | httpOnly cookie vs. DB hashed token table | Security model, mobile web compatibility |

---

## 11. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial PRD for MVP |
