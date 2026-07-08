# 20 - Ramaclaw UI Adaptation

| Field | Value |
|---|---|
| **Document ID** | 20_RAMACLAW_UI_ADAPTATION |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Mandatory Frontend Standard |
| **Last Updated** | 2026-07-05 |
| **Owner** | Frontend Lead |
| **Upstream** | [`03_FRD.md`](03_FRD.md), [`05_ARCHITECTURE.md`](05_ARCHITECTURE.md), [`22_UI_STATE_PROTOCOL_CONTRACT.md`](22_UI_STATE_PROTOCOL_CONTRACT.md), [`23_UI_DESIGN_SYSTEM.md`](23_UI_DESIGN_SYSTEM.md) |
| **Downstream** | [`21_UI_FEATURE_PARITY_CHECKLIST.md`](21_UI_FEATURE_PARITY_CHECKLIST.md) |

---

## 1. Purpose

This document defines the mobile-first structural adaptation rules for the GymBegin SPA. The implementation must start from a 375px viewport and scale up with deliberate, not incidental, changes.

The term Ramaclaw in this context refers to the layout adaptation layer: the structural system that controls navigation, safe areas, content density, and component modularity across breakpoints.

---

## 2. Layout Doctrine

### 2.1 Base Viewport

| Rule | Requirement |
|---|---|
| Base design width | 375px |
| Primary interaction model | Thumb-first mobile use |
| Initial content density | Compact but readable |
| Navigation model | Bottom-first or edge-thumb reachable on mobile |

### 2.2 Structural Principle

The mobile layout is the source of truth. Desktop is an expansion of the mobile hierarchy, not a separate dashboard redesign.

| Principle | Requirement |
|---|---|
| Mobile-first composition | Start with a single-column vertical flow |
| Progressive disclosure | Reveal advanced controls only when space permits |
| Hierarchy preservation | The primary action must remain visually dominant on every breakpoint |
| No desktop-first inversion | Desktop may reorganize, but it may not change the meaning of the layout hierarchy |

---

## 3. Navigation Rules

### 3.1 Mobile Navigation

| Element | Requirement |
|---|---|
| Primary nav | Bottom navigation or compact thumb-friendly rail |
| Secondary nav | Sheet, drawer, or contextual overflow |
| Deep links | Exercise detail, session editor, and food log should remain directly addressable |
| Active route | Must be obvious without relying on color alone |

### 3.2 Tablet and Desktop Navigation

| Breakpoint | Required Adaptation |
|---|---|
| `sm` | Maintain mobile nav unless width supports clearer controls |
| `md` | Transition to a more visible sidebar or hybrid rail where it improves speed |
| `lg` and above | Use persistent side navigation with clear section grouping |

### 3.3 Navigation Constraints

- Navigation must not become a generic admin sidebar.
- Navigation labels must remain human-readable and beginner-safe.
- Core destinations must be reachable in one or two taps/clicks from anywhere in the app.

---

## 4. Safe Area and Device Adaptation

### 4.1 Safe Area Rules

| Rule | Requirement |
|---|---|
| Bottom inset | Respect device safe area for bottom navigation and action bars |
| Top inset | Respect notches and status bars on mobile devices |
| Overlay placement | Toasts, modals, and drawers must avoid clipping into safe areas |

### 4.2 Touch Target Rules

| Rule | Requirement |
|---|---|
| Minimum target size | 44px by 44px |
| Primary CTA height | Prefer 48px or greater |
| Spacing around taps | Maintain sufficient separation to prevent accidental taps |

---

## 5. Breakpoint Behavior

### 5.1 Breakpoint Map

| Breakpoint | Width | Layout Behavior |
|---|---|---|
| `xs` | 375px baseline | Single-column mobile shell |
| `sm` | 640px | Increased breathing room, retained mobile semantics |
| `md` | 768px | Split panels or persistent nav may appear |
| `lg` | 1024px | Multi-panel layout allowed, but hierarchy remains mobile-derived |
| `xl` | 1280px | Dense workspace mode for power users |

### 5.2 Content Reflow Rules

| Rule | Requirement |
|---|---|
| Cards | Stack on mobile, grid only when width is sufficient |
| Metrics | Merge into compact summary bars on mobile; expand into richer panels on desktop |
| Lists | Use one-column list on mobile, multi-column only when it does not impair scanning |
| Detail pages | Preserve hero, summary, and action order across breakpoints |

### 5.3 Layout Exceptions

| Area | Exception |
|---|---|
| Workout mode | Can occupy near full-screen on all breakpoints for focus |
| Onboarding | Can remain narrow and centered for readability |
| Food search | Can use wider results panels on desktop, but search remains top priority |

---

## 6. Component Modularity Rules

### 6.1 React Architecture Rules

| Rule | Requirement |
|---|---|
| Feature boundaries | Components must be grouped by feature domain, not by arbitrary page order |
| Shared primitives | Buttons, cards, inputs, chips, and modals belong in a shared UI layer |
| Route components | Routes should compose feature modules, not contain everything inline |
| State ownership | Local UI state must remain local unless it is shared across the feature workflow |

### 6.2 Modularity Requirements

| Requirement | Standard |
|---|---|
| No monolithic pages | Page files should orchestrate, not implement all UI primitives inline |
| Reusable widgets | Exercise cards, protein ring, session cards, and food rows must be reusable components |
| Isolation of concerns | Presentation, data fetching, and state orchestration must be separable |
| Testability | Feature modules must be individually renderable in isolation |

### 6.3 File Organization Standard

| Layer | Content |
|---|---|
| `components/ui` | Primitive building blocks |
| `components/shared` | Cross-feature reusable product components |
| `features/<domain>` | Domain-specific UI, hooks, state, and route fragments |
| `routes` | Page-level routing composition and guards |

---

## 7. Feature-Specific Adaptation Rules

### 7.1 Exercise Guide

| Screen | Mobile Behavior | Desktop Behavior |
|---|---|---|
| Library | Single-column list or card stack | Grid/list hybrid with filters visible |
| Detail | Vertical content flow | Two-column detail with sticky summary where appropriate |
| Variations | Inline stack | Sidebar or expandable side rail |

### 7.2 Smart Scheduler

| Screen | Mobile Behavior | Desktop Behavior |
|---|---|---|
| Weekly calendar | Vertical day stack | Multi-day grid |
| Session builder | Full-width stacked editor | Two-pane editor with library picker |
| Workout mode | Full-screen focus mode | Full-screen focus mode |

### 7.3 Nutrition Tracker

| Screen | Mobile Behavior | Desktop Behavior |
|---|---|---|
| Search | Top search, vertical results | Search plus results panel |
| Daily summary | Compact progress ring and meal list | Expanded macro dashboard |
| Recent foods | Horizontal quick actions | Sidebar or top utility row |

---

## 8. Interaction Density Rules

| Rule | Requirement |
|---|---|
| Beginner readability | Avoid dense text walls on mobile |
| Power-user access | Desktop may surface more controls, but not at the expense of clarity |
| Sticky action bars | Allowed for critical flows such as workout logging and food entry |
| Scroll discipline | Each screen should have a clear primary action without requiring excessive scrolling |

---

## 9. Implementation Rules

| Rule | Requirement |
|---|---|
| Layout primitives | Use a shared shell, spacing system, and breakpoint strategy everywhere |
| No one-off responsive hacks | Breakpoint behavior must be encoded in reusable components or layout wrappers |
| Consistent shell | Auth, onboarding, and app experiences must feel like one product system |
| Progressive enhancement | Larger screens may add information, not remove essential guidance |

---

## 10. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial Ramaclaw UI adaptation standard |
