# 23 - UI Design System

| Field | Value |
|---|---|
| **Document ID** | 23_UI_DESIGN_SYSTEM |
| **Project** | GymBegin |
| **Version** | 1.0.0 |
| **Status** | Mandatory Frontend Standard |
| **Last Updated** | 2026-07-05 |
| **Owner** | Frontend Lead |
| **Upstream** | [`01_PRD.md`](01_PRD.md), [`03_FRD.md`](03_FRD.md), [`05_ARCHITECTURE.md`](05_ARCHITECTURE.md), [`20_RAMACLAW_UI_ADAPTATION.md`](20_RAMACLAW_UI_ADAPTATION.md) |
| **Downstream** | [`21_UI_FEATURE_PARITY_CHECKLIST.md`](21_UI_FEATURE_PARITY_CHECKLIST.md), [`22_UI_STATE_PROTOCOL_CONTRACT.md`](22_UI_STATE_PROTOCOL_CONTRACT.md) |

---

## 1. Purpose

This document defines the non-negotiable visual identity and component styling system for the GymBegin frontend. The implementation must not resemble a generic admin dashboard, SaaS template, or default Tailwind starter.

The visual direction is a premium, high-contrast dark interface with energetic accent color usage, dense but controlled information architecture, and mobile-first fitness-product expressiveness.

---

## 2. Visual Identity

### 2.1 Design Direction

The application must use a strict premium dark theme with deliberate accent control.

| Attribute | Standard |
|---|---|
| Core mode | Dark-first only |
| Primary mood | Premium, focused, athletic, precise |
| Visual language | High contrast, sharp geometry, controlled glow, minimal softness |
| Forbidden look | Generic blue dashboard, pastel gradients, rounded template cards, low-contrast gray-on-gray UIs |

### 2.2 Brand Feel

| Quality | Requirement |
|---|---|
| Premium | Surfaces must feel custom-built, not stock components |
| Energetic | Accent color is used to reinforce progress, intensity, and CTA hierarchy |
| Disciplined | Spacing, typography, and elevation must remain consistent across modules |
| Mobile-first | The base interaction model must be optimized for one-handed smartphone use |

### 2.3 Color System

The palette is intentionally constrained.

| Token | Usage |
|---|---|
| `bg-0` | App canvas, near-black base |
| `bg-1` | Primary panels and sheets |
| `bg-2` | Elevated cards and overlays |
| `line-0` | Hairline borders and dividers |
| `text-0` | Primary text |
| `text-1` | Secondary text |
| `accent-0` | Primary action, progress, selected states |
| `accent-1` | Supporting emphasis and glow |
| `success`, `warning`, `danger` | Semantic states only |

### 2.4 Mandatory Tone Rules

- Use high contrast to make beginner content legible in gym lighting.
- Use accent color sparingly; it must feel earned, not decorative.
- Avoid flat white surfaces except for extreme contrast utility cases.
- Avoid playful gradients and neon overload.
- Every section should have a clear hierarchy, visible edges, and disciplined shadow behavior.

---

## 3. Typography Standard

### 3.1 Font Stack

The application must use a custom font pairing, not the browser default stack.

| Role | Font Requirement |
|---|---|
| Display / headings | `Sora`, `Space Grotesk`, or equivalent geometric sans |
| Body | `Inter`, `Manrope`, or equivalent highly legible sans |
| Numeric metrics | Same family as body with `tabular-nums` enabled |
| Code / protocol snippets | `IBM Plex Mono` or equivalent mono font |

### 3.2 Type Scale

| Token | Size | Weight | Usage |
|---|---|---|---|
| `display-xl` | 48px | 700 | Hero numbers, top-level progress |
| `display-lg` | 36px | 700 | Page hero titles |
| `heading-xl` | 28px | 650 | Primary section headings |
| `heading-lg` | 22px | 650 | Card and sheet headers |
| `body-lg` | 18px | 500 | Important readable content |
| `body-md` | 16px | 450 or 500 | Standard reading size |
| `body-sm` | 14px | 450 | Supporting details |
| `label-xs` | 12px | 600 | Overlines, badges, meta labels |

### 3.3 Typography Rules

| Rule | Requirement |
|---|---|
| Headline weight | Never below 650 for section titles |
| Body weight | Never below 450 for dense reading surfaces |
| Letter spacing | Tight headings, neutral body tracking |
| Numbers | Use tabular alignment for metrics, sets, calories, and macros |
| Uppercase | Reserved for micro-labels and system tags only |

---

## 4. Spacing and Layout

### 4.1 Base Grid

| Rule | Requirement |
|---|---|
| Base unit | 4px |
| Primary spacing scale | 4, 8, 12, 16, 20, 24, 32, 40, 48, 64 |
| Card padding | Minimum 16px on mobile, 24px on tablet and above |
| Section spacing | Minimum 24px between stacked sections |
| Tap spacing | Interactive elements must not crowd each other below the 44px touch target |

### 4.2 Layout Discipline

| Rule | Requirement |
|---|---|
| Density | Content should be compact without becoming cramped |
| Rhythm | Repeated card and list spacing must feel mechanical and intentional |
| Alignment | Baselines, icon placement, and CTA alignment must be consistent |
| Edge control | Do not allow arbitrary padding values in the codebase |

---

## 5. Component Styling Standards

### 5.1 Buttons

Buttons must be custom-styled and never resemble default Tailwind utility boilerplate.

| Variant | Standard |
|---|---|
| Primary | Dark surface with accent fill, strong contrast, subtle inner border |
| Secondary | Transparent or panel-colored background with clear edge and hover lift |
| Ghost | Minimal fill, used only for tertiary navigation |
| Destructive | Semantic danger palette with reduced saturation |

| Rule | Requirement |
|---|---|
| Radius | Use a custom radius token, not generic rounded defaults |
| Elevation | Primary buttons may use shadow glow; secondary buttons should not |
| Hover | Must include a measured lift, brightness shift, or border emphasis |
| Disabled | Must look intentionally inert, not faded by default opacity alone |

### 5.2 Cards

| Rule | Requirement |
|---|---|
| Surface | Use layered dark surfaces with hairline borders |
| Hierarchy | Cards must distinguish title, meta, and body content clearly |
| Density | Avoid oversized padding that makes mobile screens feel empty |
| Edge treatment | Use custom shadow tokens and low-radius geometry |

### 5.3 Inputs

| Rule | Requirement |
|---|---|
| Field shape | Structured, clipped, and high contrast |
| Focus | Visible accent ring and border reinforcement |
| Placeholder | Lower emphasis than labels; never used as the only label |
| Error | Inline validation with semantic color and readable text |
| Sizing | Minimum 44px touch height for mobile |

### 5.4 Badges and Chips

| Rule | Requirement |
|---|---|
| Purpose | Use for status, difficulty, muscle group, and filter context only |
| Visual density | Small but readable; avoid pill overload |
| Contrast | Must remain legible over dark surfaces |

### 5.5 Lists and Tables

| Rule | Requirement |
|---|---|
| Row separation | Use borders or tonal shifts, not only whitespace |
| Metrics | Numeric columns must align vertically |
| Empty rows | Never show blank rows as placeholders |

---

## 6. Interaction Language

### 6.1 Motion Philosophy

Motion should indicate state change, hierarchy, and feedback. It must never feel decorative.

### 6.2 Motion Rules

| Interaction | Standard |
|---|---|
| Hover | Subtle lift, border brightening, or glow reinforcement |
| Press | Immediate compression or scale-down micro-feedback |
| Focus | Distinct ring and boundary reinforcement |
| Transition | Fast, smooth, and restrained |

### 6.3 Forbidden Motion

- Overshooting bounces.
- Slow modal drift.
- Parallax-heavy effects.
- Continuous pulse animations on primary content.

---

## 7. Tailwind Theme Draft

The following theme draft is the required baseline. Developers must align the implementation to this palette and token structure.

```js
// tailwind.config.js
const defaultTheme = require('tailwindcss/defaultTheme');

module.exports = {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['Sora', ...defaultTheme.fontFamily.sans],
        body: ['Inter', ...defaultTheme.fontFamily.sans],
        mono: ['IBM Plex Mono', ...defaultTheme.fontFamily.mono],
      },
      colors: {
        bg: {
          0: '#05060A',
          1: '#0B0F17',
          2: '#111827',
          3: '#182033',
        },
        line: {
          0: 'rgba(255,255,255,0.08)',
          1: 'rgba(255,255,255,0.14)',
        },
        text: {
          0: '#F4F7FB',
          1: '#B7C0D1',
          2: '#7F8AA3',
        },
        accent: {
          0: '#7CFF6B',
          1: '#45E0FF',
          2: '#A8B2FF',
        },
        semantic: {
          success: '#51E29A',
          warning: '#FFCB66',
          danger: '#FF6B6B',
        },
      },
      spacing: {
        18: '4.5rem',
        22: '5.5rem',
        26: '6.5rem',
        30: '7.5rem',
        34: '8.5rem',
      },
      borderRadius: {
        'ui-sm': '12px',
        'ui-md': '16px',
        'ui-lg': '24px',
      },
      boxShadow: {
        'ui-card': '0 1px 0 rgba(255,255,255,0.06), 0 18px 50px rgba(0,0,0,0.45)',
        'ui-card-strong': '0 1px 0 rgba(255,255,255,0.08), 0 22px 70px rgba(0,0,0,0.60)',
        'ui-button': '0 10px 30px rgba(0,0,0,0.35)',
        'ui-glow': '0 0 0 1px rgba(124,255,107,0.28), 0 0 24px rgba(124,255,107,0.18)',
      },
      maxWidth: {
        'content': '72rem',
      },
      letterSpacing: {
        tighter: '-0.04em',
        tighter2: '-0.06em',
      },
      screens: {
        xs: '375px',
        sm: '640px',
        md: '768px',
        lg: '1024px',
        xl: '1280px',
      },
      transitionTimingFunction: {
        'ui-out': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'ui-in-out': 'cubic-bezier(0.65, 0, 0.35, 1)',
      },
      transitionDuration: {
        120: '120ms',
        180: '180ms',
        240: '240ms',
        320: '320ms',
      },
    },
  },
  plugins: [],
};
```

---

## 8. Implementation Rules

| Rule | Requirement |
|---|---|
| No default theme drift | New components must reference theme tokens, not one-off ad hoc colors |
| No generic cards | Every major surface must have a deliberate shadow, border, and radius strategy |
| No default input styling | Inputs must use explicit focus, border, and background states |
| No arbitrary spacing | Use the sanctioned spacing scale only |
| No uncontrolled accents | Accent colors must map to state or primary action intent |

---

## 9. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-07-05 | Planning Team | Initial UI design system standard |
