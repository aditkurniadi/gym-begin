# 02 — Business Requirements Document (BRD)

| Field | Value |
|---|---|
| **Document ID** | 02_BRD |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Approved for MVP Planning |
| **Last Updated** | 2026-07-05 |
| **Owner** | Product Owner |
| **Upstream** | [`00_PROJECT_CHARTER.md`](00_PROJECT_CHARTER.md) |
| **Downstream** | [`01_PRD.md`](01_PRD.md), [`03_FRD.md`](03_FRD.md) |

---

## 1. Executive Summary

GymBegin addresses a structural gap in the beginner fitness market: tools are fragmented, expert-oriented, or generic. Beginners need integrated guidance across **movement education**, **weekly programming**, and **protein-focused nutrition** — not three separate apps with no shared context.

This Business Requirements Document defines the commercial and user-problem rationale for GymBegin MVP. It establishes twelve business requirements (BR-001 through BR-012) mapped to three core pain points, three target personas, and measurable business acceptance criteria.

**Business outcome:** Increase beginner gym adherence by reducing confusion, decision fatigue, and nutrition tracking friction within the first 90 days of membership.

---

## 2. Market Context

### 2.1 Industry Landscape

| Factor | Observation | Implication for GymBegin |
|---|---|---|
| Beginner dropout rate | ~50% of new gym members discontinue within 6 months *(industry benchmark assumption; see Charter A5)* | High churn cost for gyms; strong demand for retention tools |
| Content fragmentation | Form tutorials on YouTube; programs on separate apps; nutrition in calorie counters | Beginners lack a unified "what / when / how much" workflow |
| Information overload | Advanced programming concepts (periodization, RPE blocks) exposed too early | Product must filter complexity; defaults must be beginner-safe |
| Protein awareness gap | Beginners underestimate daily protein needs for muscle repair | Protein-first UX is a differentiator vs. generic macro trackers |

### 2.2 Competitive Gap Analysis

| Category | Typical Offerings | Gap GymBegin Fills |
|---|---|---|
| Exercise databases | Muscle maps, videos, no scheduling | Links exercises to scheduled sessions with set/rep context |
| Workout planners | Templates without form education | Every scheduled exercise links to form guide and variations |
| Nutrition trackers | Calorie-first logging | Protein-first discovery, filtering, and daily progress ring |
| Beginner programs | Static PDFs or paid coaching | Self-serve, editable, cloud-synced weekly plans |

### 2.3 Business Opportunity

GymBegin targets the **first 6 months** of a lifter's journey — the highest-churn, highest-anxiety window. By owning this lifecycle segment with a focused MVP, the product can:

1. Establish habit loops (weekly plan + daily protein target) before users churn.
2. Build a proprietary exercise-to-template graph that improves recommendations over time.
3. Create expansion paths (progressions, advanced splits, coaching) without MVP scope creep.

---

## 3. Target Personas

### 3.1 Persona Summary

| Persona | Demographics | Primary Pain | Success Outcome |
|---|---|---|---|
| **Alex — The Overwhelmed Starter** | 22, first gym membership, 3 days/week, student budget | Doesn't know which exercises to do or why | Completes first 4-week plan with confidence |
| **Sam — The Protein Struggler** | 28, muscle gain goal, inconsistent tracker user | Can't find/log high-protein foods quickly | Hits daily protein target 5 out of 7 days |
| **Jordan — The Form-Anxious Lifter** | 19, avoids free weights, uses machines only | Fear of bad form and working wrong muscles | Opens exercise guide before every new movement |

### 3.2 Persona Detail: Alex — The Overwhelmed Starter

| Attribute | Detail |
|---|---|
| **Goals** | Build muscle, look better, not waste gym time |
| **Frustrations** | Walks in without a plan; copies random exercises from others; skips leg day unknowingly |
| **Behaviors** | Googles "beginner gym routine"; saves Instagram reels; never finishes a program |
| **Technology** | Comfortable with mobile web apps; expects modern UI |
| **GymBegin value** | Smart Scheduler generates a split matched to 3 days/week; dashboard shows exactly what to do today |

### 3.3 Persona Detail: Sam — The Protein Struggler

| Attribute | Detail |
|---|---|
| **Goals** | Gain lean mass; eat enough protein without meal prep obsession |
| **Frustrations** | Macro apps are tedious; doesn't know which foods are protein-dense; gives up after 3 days |
| **Behaviors** | Eats same rotation of chicken/rice; forgets snacks; no visibility on daily protein gap |
| **Technology** | Uses phone at meals; wants fast search and one-tap re-log |
| **GymBegin value** | High-protein filter surfaces Greek yogurt, cottage cheese, tuna; protein ring shows remaining grams |

### 3.4 Persona Detail: Jordan — The Form-Anxious Lifter

| Attribute | Detail |
|---|---|
| **Goals** | Get stronger safely; eventually use barbell compounds |
| **Frustrations** | Intimidated by free-weight area; unsure which muscles should feel the work |
| **Behaviors** | Sticks to machines; watches form videos but forgets cues mid-set |
| **Technology** | Reads detailed content when anxious; needs clear primary/secondary muscle labels |
| **GymBegin value** | Exercise detail page with form cues, common mistakes, and easier regression variations |

---

## 4. Business Problems and Requirements Mapping

### 4.1 Problem Taxonomy

| ID | Beginner Struggle | Root Cause | Business Impact | BR IDs |
|---|---|---|---|---|
| **P1** | Movement & form confusion | No structured education tied to their program | Injury risk, gym avoidance, churn | BR-001 – BR-004 |
| **P2** | No weekly schedule / session structure | Split knowledge gap; no set/rep defaults | Inconsistent training, no measurable progression | BR-005 – BR-008 |
| **P3** | Nutrition & protein tracking difficulty | Generic food UX; manual macro math | Suboptimal recovery, missed physique goals | BR-009 – BR-012 |

### 4.2 Detailed Problem Statements

#### P1 — Movement & Form Education

Beginners cannot reliably answer four questions before performing an exercise:

1. **Which muscles** should I feel working (primary vs. secondary)?
2. **How do I set up** safely (stance, grip, bracing)?
3. **What mistakes** cause injury or wasted effort?
4. **What alternative** can I use if this variation is too hard or equipment is taken?

Without answers embedded in their workout context, beginners either skip exercises, perform them incorrectly, or abandon free weights entirely.

#### P2 — Workout Scheduling & Routines

Beginners lack the knowledge to:

1. Choose an appropriate **weekly split** for their available days (2–6 days/week).
2. Structure a **single session** with logical exercise order (compounds before accessories).
3. Assign sensible **sets, reps, and rest** without overtraining.
4. **Track completion** and maintain consistency week over week.

Random exercise selection produces imbalanced programming, poor recovery, and demotivation when progress stalls.

#### P3 — Nutrition & Macro Tracking

Beginners struggle to:

1. **Find** high-protein foods quickly in a searchable database.
2. **Log** meals without tedious manual entry and calculation.
3. **Monitor** daily protein intake against a personalized target.
4. **Re-log** staple foods they eat repeatedly.

Generic calorie-first trackers do not optimize for the lifter's primary macro (protein), causing abandonment within the first week.

---

## 5. Business Requirements

### 5.1 P1 Requirements — Exercise Guide

| ID | Requirement | Rationale | Priority |
|---|---|---|---|
| **BR-001** | The system shall provide a searchable exercise catalog with primary and secondary muscle mapping for each exercise. | Answers "what muscles does this work?" | Must |
| **BR-002** | The system shall display step-by-step form cues and a list of common mistakes for each exercise. | Reduces injury risk; builds confidence | Must |
| **BR-003** | The system shall show linked exercise variations classified as regression, progression, or alternate equipment. | Enables scaling difficulty without program redesign | Must |
| **BR-004** | The system shall allow filtering exercises by available equipment type. | Matches gym reality; reduces "can't do this" friction | Must |

### 5.2 P2 Requirements — Smart Scheduler

| ID | Requirement | Rationale | Priority |
|---|---|---|---|
| **BR-005** | The system shall generate beginner-appropriate weekly training splits based on the user's selected training days per week (2–6). | Eliminates split selection paralysis | Must |
| **BR-006** | The system shall pre-fill each session with ordered exercises including default sets, reps, and rest periods structured as warm-up, compounds, and accessories. | Provides complete session blueprint | Must |
| **BR-007** | The system shall allow users to customize scheduled sessions (swap/add/remove exercises) without invalidating the overall weekly split logic. | Balances guidance with autonomy | Must |
| **BR-008** | The system shall track workout completion status and maintain a history of performed sessions including logged sets, reps, and weight. | Enables consistency and progression visibility | Must |

### 5.3 P3 Requirements — Protein Tracker

| ID | Requirement | Rationale | Priority |
|---|---|---|---|
| **BR-009** | The system shall allow users to log foods with automatic macro calculation (protein, carbohydrates, fat, calories) per serving. | Eliminates manual macro math | Must |
| **BR-010** | The system shall highlight and filter high-protein food options in search and browse results. | Accelerates protein-dense food discovery | Must |
| **BR-011** | The system shall display daily protein intake progress against the user's personalized protein target. | Creates actionable daily feedback loop | Must |
| **BR-012** | The system shall support quick re-logging of recent and user-defined staple foods. | Reduces logging friction for repeat meals | Should |

---

## 6. Business Rules

Business rules govern default behavior across all modules. Engineering implementations must enforce these in the service layer (see [`03_FRD.md`](03_FRD.md) Section 7).

| Rule ID | Domain | Rule | Condition |
|---|---|---|---|
| **BRU-001** | Scheduling | Beginner hypertrophy templates default to 2–4 sets, 8–12 rep range, target RPE 6–7. | `experience_level = beginner` AND `goal = muscle_gain` |
| **BRU-002** | Scheduling | Generated weekly plans must include a minimum of 1 rest day. | `training_days_per_week ≤ 4` |
| **BRU-003** | Scheduling | Full Body template recommended for 2–3 days/week; Upper/Lower for 4 days; PPL for 5–6 days. | Template selection algorithm |
| **BRU-004** | Scheduling | Session exercise order: warm-up movements → compound lifts → accessory/isolation exercises. | All generated sessions |
| **BRU-005** | Nutrition | Default protein target = 1.6 g × body weight (kg). User may override. | Profile creation |
| **BRU-006** | Nutrition | A food item is classified as "high protein" if protein ≥ 20 g per serving OR protein density ≥ 20% of serving weight. | Food search filter |
| **BRU-007** | Exercise | Every exercise in the seed library must have at least one primary muscle, one form cue, and one common mistake documented. | Content QA gate |
| **BRU-008** | Exercise | Regression variations must be flagged as lower difficulty than the parent exercise. | Variation graph integrity |
| **BRU-009** | General | Users may only access and modify their own schedules, logs, and profile data. | Multi-tenant isolation |
| **BRU-010** | Scheduling | A planned session cannot be marked completed without at least one logged set. | Workout completion validation |

---

## 7. Business Acceptance Criteria

### 7.1 Primary Acceptance Criterion

**BAC-001:** In moderated usability testing with ≥5 representative beginner users (0–6 months gym experience), each participant shall complete the following unaided workflow in **under 15 minutes**:

1. Register and create a profile (goal, experience, training days, body weight).
2. Generate and view a weekly training plan.
3. Start a scheduled workout and log at least one set.
4. Search for a food item and create a daily log entry.
5. View the dashboard showing today's workout and protein progress.

### 7.2 Secondary Acceptance Criteria

| ID | Criterion | Verification Method |
|---|---|---|
| **BAC-002** | 100% of seed exercise library passes Fitness Content Lead review | Content sign-off checklist |
| **BAC-003** | All three split templates (Full Body, Upper/Lower, PPL) produce valid plans for their target day ranges | Automated template validation tests |
| **BAC-004** | High-protein filter returns only items meeting BRU-006 | Unit tests on classification logic |
| **BAC-005** | Business rules BRU-001 through BRU-010 enforced server-side | Integration test suite |

---

## 8. Business Constraints

| Constraint | Description |
|---|---|
| **BC-001** | MVP must launch on Go Fiber + React + PostgreSQL stack (Charter Section 8.1). |
| **BC-002** | No paid subscription or payment processing in MVP. |
| **BC-003** | Exercise content must not prescribe medical advice; include liability disclaimer. |
| **BC-004** | Nutrition data sourced from licensed open API; attribution required. |
| **BC-005** | English-only UI for MVP beta. |

---

## 9. Traceability Preview

Full traceability matrix maintained in [`19_REQUIREMENTS_TRACEABILITY.md`](19_REQUIREMENTS_TRACEABILITY.md) (planned). Preview mapping to product features:

| Business Req | Product Features (see [`01_PRD.md`](01_PRD.md)) |
|---|---|
| BR-001 | PR-EX-01, PR-EX-02, PR-EX-05 |
| BR-002 | PR-EX-02 |
| BR-003 | PR-EX-02, PR-EX-03 |
| BR-004 | PR-EX-01 |
| BR-005 | PR-WS-01, PR-WS-04 |
| BR-006 | PR-WS-03, PR-WS-04 |
| BR-007 | PR-WS-03, PR-WS-06 |
| BR-008 | PR-WS-05, PR-WS-06 |
| BR-009 | PR-NT-01, PR-NT-02, PR-NT-03 |
| BR-010 | PR-NT-05 |
| BR-011 | PR-NT-04 |
| BR-012 | PR-NT-06 |

---

## 10. Glossary (Business Terms)

| Term | Definition |
|---|---|
| **Split** | Weekly organization of training sessions by muscle group or movement pattern |
| **Session** | A single gym visit containing an ordered list of exercises with prescribed sets and reps |
| **Regression** | An easier exercise variation for users not ready for the standard movement |
| **Progression** | A harder exercise variation for users who have outgrown the current movement |
| **High-protein food** | Food item meeting BRU-006 classification thresholds |
| **RPE** | Rate of Perceived Exertion (1–10 scale); 6–7 = moderate effort with 3–4 reps in reserve |

---

## 11. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial BRD for MVP |
