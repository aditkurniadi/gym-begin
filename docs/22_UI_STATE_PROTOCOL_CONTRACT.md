# 22 - UI State Protocol Contract

| Field | Value |
|---|---|
| **Document ID** | 22_UI_STATE_PROTOCOL_CONTRACT |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Mandatory Frontend Standard |
| **Last Updated** | 2026-07-05 |
| **Owner** | Frontend Lead |
| **Upstream** | [`03_FRD.md`](03_FRD.md), [`04_TRD.md`](04_TRD.md), [`23_UI_DESIGN_SYSTEM.md`](23_UI_DESIGN_SYSTEM.md) |
| **Downstream** | [`20_RAMACLAW_UI_ADAPTATION.md`](20_RAMACLAW_UI_ADAPTATION.md), [`21_UI_FEATURE_PARITY_CHECKLIST.md`](21_UI_FEATURE_PARITY_CHECKLIST.md) |

---

## 1. Purpose

This contract defines how the UI must behave when data is loading, missing, failed, empty, or successful. It also defines the animation and transition standards that every feature must follow.

The goal is predictability. A user should never need to guess whether the interface is broken, still loading, or waiting for input.

---

## 2. State Taxonomy

### 2.1 Required UI States

Every data-driven surface must explicitly define the following states:

| State | Required |
|---|---|
| Initial loading | Yes |
| Loading with existing data | Yes, when refetching or mutating |
| Empty | Yes |
| Error | Yes |
| Success | Yes |
| Partial success | Yes, if an external dependency fails but cached/internal data exists |

### 2.2 State Ownership

| Surface | Responsible Owner |
|---|---|
| Page-level data loading | Route page component |
| List/item loading | Feature component |
| Mutation feedback | Feature component + shared toast system |
| Global auth failure | App shell / API client interceptor |

---

## 3. Loading State Rules

### 3.1 Skeleton vs Spinner Policy

| Condition | Required Presentation |
|---|---|
| Page with structured content | Skeletons |
| Short-lived inline action | Spinner or button busy state |
| Full-screen blocking auth transition | Minimal centered loader only if no skeleton layout can be rendered |
| Refetch over existing content | Preserve existing content and show lightweight loading affordance |

### 3.2 Loading Standards

| Rule | Requirement |
|---|---|
| Skeleton fidelity | Skeletons should match final layout density and shape |
| Spinner usage | Spinners are allowed only for compact actions and true indeterminate waits |
| No blank screens | A data page must never present empty canvas while loading |
| Avoid layout shift | Skeleton geometry should prevent jumpy transitions |

### 3.3 Feature-Specific Loading Behavior

| Feature | Required Loading Pattern |
|---|---|
| Exercise Guide | Grid/list skeletons with exercise card silhouettes |
| Exercise Detail | Hero, text, and variation skeleton blocks |
| Smart Scheduler | Calendar skeleton, session card skeletons, and workout sheet skeletons |
| Nutrition Tracker | Search result skeletons and summary ring placeholder |

---

## 4. Error State Rules

### 4.1 Inline vs Toast Policy

| Condition | Required Presentation |
|---|---|
| Field validation | Inline error text beneath the field |
| Non-blocking action failure | Toast notification |
| Page-level fetch failure | Inline error block with retry action |
| Auth expiration | Global toast and forced re-auth handling |
| Background refresh failure | Silent retry once, then controlled auth recovery |

### 4.2 Error Standards

| Rule | Requirement |
|---|---|
| Text clarity | Error copy must describe the action the user can take |
| Visual severity | Error styling must be semantic, not decorative |
| Retry support | Any fetch failure state must offer a retry path if recovery is possible |
| No cryptic messages | Raw server errors must not be shown to the user |

### 4.3 Error Presentation Patterns

| Error Type | UI Pattern |
|---|---|
| Form validation | Red inline helper text + focus correction |
| Search failure | Inline panel with retry and fallback messaging |
| Mutation failure | Toast + inline confirmation reset |
| Auth failure | Session-expired modal or redirect flow |
| External nutrition API failure | Partial-success banner with cached data fallback |

---

## 5. Empty State Rules

### 5.1 Empty State Requirements

| Rule | Requirement |
|---|---|
| No data is not an error | Empty states must be treated as normal first-use conditions |
| Copy must instruct | Empty state copy must tell the user the next step |
| Visual identity | Empty states should use restrained illustrations or abstract marks, not generic stock art |
| Actionability | A primary action button should be present whenever the user can create data |

### 5.2 Empty State Copy Policy

| Context | Copy Behavior |
|---|---|
| Exercise library search with no match | Suggest removing filters or broadening the query |
| No weekly plan yet | Prompt the user to complete onboarding or generate a plan |
| No workout history | Explain that logged workouts will appear here after the first session |
| No food logs for the day | Prompt the user to add their first meal |

### 5.3 Empty State Layout

| Rule | Requirement |
|---|---|
| Illustration scale | Small and secondary, never dominates the screen |
| Hierarchy | Title, explanatory copy, then action button |
| Tone | Direct, calm, and useful |

---

## 6. Success State Rules

### 6.1 Success Feedback Policy

| Condition | Required Presentation |
|---|---|
| Mutation completed | Inline confirmation and optional toast |
| Plan generated | Positive completion state with immediate next action |
| Workout set saved | Small confirmation micro-feedback |
| Food log created | Update summary immediately with visible macro change |

### 6.2 Success Standards

| Rule | Requirement |
|---|---|
| Relevance | Success feedback must explain what changed |
| Timeliness | Feedback must appear immediately after the action completes |
| Weight | Success states should not be louder than the task itself |
| Persistence | Long-lived success banners are forbidden unless the user must act on them |

---

## 7. Animation and Transition Standards

### 7.1 Global Timing Rules

| Motion Class | Duration | Timing Function |
|---|---|---|
| Micro hover | 120ms | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Button press | 90ms to 120ms | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Card entrance | 180ms to 240ms | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Modal open | 220ms to 280ms | `cubic-bezier(0.16, 1, 0.3, 1)` |
| Modal close | 160ms to 220ms | `cubic-bezier(0.65, 0, 0.35, 1)` |
| Page transition | 220ms to 320ms | `cubic-bezier(0.65, 0, 0.35, 1)` |

### 7.2 Motion Rules

| Interaction | Standard |
|---|---|
| Hover effects | Small lift, border shift, or glow reinforcement only |
| Modals | Fade + slight scale, not large vertical travel |
| Drawers | Slide with low friction and predictable easing |
| Toasts | Enter with quick fade/slide, exit without delay |
| Route transitions | Must preserve orientation and not create motion sickness |

### 7.3 Forbidden Motion

- Bounce-based easing.
- Overlong transitions above 320ms for routine UI changes.
- Continuous pulsing except for the smallest loading indicators.
- Overscaled popovers or cartoon spring effects.

---

## 8. Accessibility and Reduced Motion

| Rule | Requirement |
|---|---|
| Reduced motion | Respect OS-level reduced motion settings |
| Focus visibility | Focus states must remain visible independent of animation |
| Contrast | State colors must remain legible in dark mode |
| Motion fallback | Animated transitions must degrade to simple opacity changes when motion is reduced |

---

## 9. Implementation Requirements

| Rule | Requirement |
|---|---|
| Centralized state vocabulary | Loading, error, empty, and success props must use a shared typed contract |
| No ad hoc state styling | Components must not invent local state patterns that bypass this document |
| Consistent toasts | All ephemeral feedback must use the same toast stack and severity scale |
| Explicit partial-state handling | Components consuming external nutrition data must show cached-data fallback when available |

---

## 10. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial UI state protocol contract |
