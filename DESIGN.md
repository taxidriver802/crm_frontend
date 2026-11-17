---
name: Joist
description: The job, from first contact to paid.
colors:
  accent: "#f97316"
  on-accent: "#111318"
  bg: "#f6f5f1"
  surface: "#efede7"
  surface-elevated: "#ffffff"
  border: "#e6e3db"
  border-strong: "#d3cfc5"
  border-extra: "#8d897f"
  text: "#1b1a17"
  text-muted: "#5f5d56"
  text-soft: "#6c6a64"
  success: "#16a34a"
  warning: "#ca8a04"
  danger: "#dc2626"
  overlay: "rgb(17 19 24 / 0.45)"
  overlay-strong: "rgb(17 19 24 / 0.72)"
  on-overlay: "#ffffff"
typography:
  big-number:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "28px"
    fontWeight: 700
    letterSpacing: "-0.025em"
  record-title:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "22px"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  page-title:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 650
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  panel-title:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 650
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.5
  cell:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
  eyebrow:
    fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    letterSpacing: "0.07em"
  mono:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "10.5px"
rounded:
  sm: "6px"
  md: "8px"
  lg: "10px"
spacing:
  d-pad: "16px"
  d-gap: "16px"
  d-section: "22px"
  d-row: "40px"
  d-control: "34px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "{spacing.d-control}"
  button-primary-hover:
    backgroundColor: "color-mix(in srgb, #f97316 78%, #000000)"
    textColor: "{colors.on-accent}"
  button-secondary:
    backgroundColor: "{colors.surface-elevated}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "{spacing.d-control}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    height: "{spacing.d-control}"
  create-button:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    rounded: "9px"
    padding: "0 10px"
    height: "36px"
  input:
    backgroundColor: "{colors.surface-elevated}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
    height: "{spacing.d-control}"
  status-pill:
    backgroundColor: "{colors.surface-elevated}"
    textColor: "{colors.text}"
    rounded: "999px"
    padding: "0 8px 0 7px"
    height: "22px"
  tag:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.sm}"
    padding: "0 8px"
    height: "22px"
  panel:
    backgroundColor: "{colors.surface-elevated}"
    rounded: "14px"
    padding: "{spacing.d-pad}"
  card:
    backgroundColor: "{colors.surface-elevated}"
    rounded: "12px"
  next-step:
    backgroundColor: "color-mix(in srgb, #f97316 7%, #ffffff)"
    textColor: "{colors.text}"
    rounded: "12px"
    padding: "12px 14px"
  nav-link:
    backgroundColor: "transparent"
    textColor: "{colors.text-muted}"
    rounded: "{rounded.md}"
    padding: "0 10px"
    height: "32px"
  nav-link-active:
    backgroundColor: "{colors.surface-elevated}"
    textColor: "{colors.text}"
  table-row:
    textColor: "{colors.text}"
    typography: "{typography.cell}"
    padding: "0 12px"
    height: "{spacing.d-row}"
  table-row-selected:
    backgroundColor: "color-mix(in srgb, #f97316 11%, transparent)"
  toast:
    backgroundColor: "color-mix(in srgb, #1b1a17 92%, #f6f5f1)"
    textColor: "{colors.bg}"
    rounded: "12px"
    padding: "10px 10px 10px 14px"
---

# Design System: Joist

Values here mirror **Ember** (palette id `rooftop`), light scheme, for
Impeccable. Token values are defined in `src/theme/themes/`; every token,
the dark scheme, density and print are in `src/theme/tokens.md`. Page
structure (shells, page types, interaction rules, copy) is in
`docs/design-language.md`, and the brand is in `src/theme/brand.md`. When
this file and those disagree, those win.

## Overview

**Creative North Star: "The Field Ledger"**

Joist is a calm working ledger for contractors: paper and ink. A warm
neutral canvas carries white working surfaces separated by hairline rules,
and the page reads like a well-kept book of accounts rather than a
dashboard. Brand shows in details, not decoration.

It is dense on purpose, and density is a setting: every row, control and
gap reads from the `--d-*` variables, and a person's Compact preference
tightens the whole app at once. Numbers line up in tabular figures. One
accent, used sparingly, marks the primary action, focus, selection and the
current lifecycle step; urgency is red, money owed is gold, done is green.

Ember is the default and Joist's own palette. Seven other palettes (Azure,
Slate, Emerald, Violet, Rose, Sand, Graphite) reuse the same keys with
their own values, in light and dark, so everything here is written against
tokens, never against Ember's hex. Ember is the only palette with dark ink
on its accent; the others use white. Graphite uses tighter radii (4 / 6 /
8px).

**Key Characteristics:**

- Paper and ink: warm neutrals, white working surfaces, hairline borders.
- One accent, used sparingly.
- Status colour only where it means something.
- Density is a setting, read from `--d-*` variables.
- Numbers line up (tabular figures).
- One family: Geist.
- Short motion that shows state, off when the person asks for less motion.

## Colors

Warm, low-chroma neutrals with one saturated accent and three status hues
that each carry a single meaning.

### Primary

- **Ember Orange** (`accent`): the primary action, focus, selection and the
  current lifecycle step. Text on a solid accent uses `on-accent`. Hover
  mixes the accent 78% toward black (`--accent-hover`), never a second hue.
  `bg-accent` in Tailwind is the 12% soft tint; use `bg-accent-solid` for
  the solid colour.

### Neutral

- **Ledger Paper** (`bg`): the app canvas.
- **Recessed Paper** (`surface`): inputs' surroundings, recessed panels,
  segmented controls, tags. The nav rail sits on `--rail-bg`, `surface`
  mixed 60% into `bg`.
- **Clean Sheet** (`surface-elevated`): cards, panels, the top bar, menus,
  the peek, table headers.
- **Hairline** (`border`), **Firm Rule** (`border-strong`), **Heavy Rule**
  (`border-extra`): default separators, emphasis and scrollbars, and the
  rare stronger rule.
- **Ink** (`text`), **Faded Ink** (`text-muted`), **Pencil** (`text-soft`):
  primary text, secondary text, and hints, timestamps and eyebrows.
- **Scrim** (`overlay`, `overlay-strong`) with `on-overlay` text: modal and
  palette scrims, and the lightbox.

### Status

- **Done Green** (`success`), **Money-Owed Gold** (`warning`), **Urgent
  Red** (`danger`). Each has a `-soft` tint (12% light, 18% dark) for
  backgrounds. Gold, not orange, so money owed never reads as the accent.

### Named Rules

**The One Accent Rule.** The accent marks the primary action, focus,
selection and the current lifecycle step. Never decoration, never urgency.

**The Meaning-Only Status Rule.** Urgent or late is `danger`, money owed is
`warning`, done is `success`. Informational counts stay `text` or
`text-muted`, untinted. Overdue gets the red treatment only when its count
is above zero.

## Typography

**Body Font:** Geist (with `ui-sans-serif, system-ui, sans-serif`)
**Mono Font:** Geist Mono (with `ui-monospace, monospace`), only for
code-like data such as keyboard hints.

**Character:** one quiet, legible sans at every size. Hierarchy comes from
weight and position more than size; titles tighten their tracking slightly.

### Hierarchy

- **Big number** (700, 28px, −0.025em): the headline figure in a record
  head.
- **Record title** (700, 22px, 1.2, −0.025em): the record's name in its
  head.
- **Page title** (650, 16px, 1.3, −0.015em): the top bar title, which is
  the page's only `h1`.
- **Panel title** (650, 14px, −0.01em): panel and section heads.
- **Body** (400, 14px from `--d-text`, 1.5): everything else; 13px under
  Compact.
- **Cell** (400, 13.5px): table cells, menu items, nav links and tabs.
- **Eyebrow** (600, 11px, 0.07em, uppercase, `text-soft`): section labels.
  Table headers use the same treatment at 11.5px and 0.04em.

### Named Rules

**The Ledger Figures Rule.** Money, dates and counts use tabular figures
(`.num`), so columns of numbers line up.

## Layout

- **Shell.** On screens 1024px and wider, a persistent nav rail (248px,
  collapsing to a 60px icon rail) sits left of the workspace, with a top
  bar above the page. Below 1024px the rail is replaced by a bottom tab bar
  with a centred Create button.
- **Page width.** Pages sit in `.page-wrap`, up to 1480px, padded by
  `--d-section` vertically and `clamp(1rem, 2.4vw, 2rem)` at the sides.
- **Records.** A record head, then `Tabs`, with an optional 328px details
  rail on the right that stays visible on wide screens and stacks on
  phones.
- **Peek.** Records open beside the list: full screen on phones, a
  floating panel up to 32rem wide from 768px.
- **Density.** Default and Compact: rows 40 / 32px, controls 34 / 30px,
  padding 16 / 12px, gaps 16 / 12px, section spacing 22 / 16px, text
  14 / 13px. New components read these variables.

Which shell and page type to use, and how lists, records and forms are
put together: `docs/design-language.md`.

## Elevation & Depth

Flat by default. Surfaces separate by tone (paper, recessed paper, clean
sheet) and 1px hairlines. Resting surfaces carry at most a near-invisible
1px shadow. A real shadow appears only on things that float above the
work: menus, the peek panel, dialogs and toasts.

### Shadow Vocabulary

- **Resting** (`--shadow-sm`): a 1px whisper on buttons and cards.
- **Raised** (`--shadow-md`): quiet lift where a theme component needs it.
- **Pop** (`--shadow-pop`): menus, the peek, dialogs and toasts only.

### Named Rules

**The Float-Only Shadow Rule.** If it does not float over the work, it
does not get `--shadow-pop`.

## Shapes

Gently rounded, never pill-shaped except where a shape means "status" or
"person". The radius tokens are 6 / 8 / 10px (`rounded-theme-sm|md|lg`):
buttons, inputs, icon buttons and nav links use 8px; tags 6px. Larger
working surfaces currently draw literal corners: cards, menus, toasts and
the next-step block 12px; panels and the record head 14px; the floating
peek 16px. Status pills, count badges and avatars are fully round.

## Components

### Buttons

- **Shape:** gently curved (8px), height from `--d-control`.
- **Primary:** solid accent with `on-accent` ink and a slightly darker
  accent border. One per view, for the action that moves the work on.
- **Hover / Focus:** hover darkens the accent; focus shows a 2px `--ring`
  outline (accent at 55%) offset by 2px, on every focusable element.
- **Secondary:** clean sheet with a hairline border and ink text; hover
  takes `--hover` (ink at 5%).
- **Ghost:** no fill or border until hover. **Danger** keeps the secondary
  shape with red text.
- **Create:** the rail's accent Create button (36px, 9px corners) and the
  tab bar's centre button open the same Create menu.

### Status pills and tags

- **Status pill:** fully round, 22px, clean sheet with a hairline border,
  12px text at weight 550, led by a 7px dot. The dot carries the status
  colour (success, warning, danger, or `text-soft` for neutral); the pill
  body is never tinted.
- **Tag:** 6px corners, recessed paper, muted text, for plain labels.
- **Health dot:** green, yellow or red for a job's health.

### Cards and panels

- **Panel:** clean sheet, hairline border, 14px corners, a 46px head with
  a 14px / 650 title over a hairline, and `--d-pad` body padding.
- **Card:** clean sheet, hairline border, 12px corners, no shadow.

### Inputs

- **Style:** clean sheet, hairline border, 8px corners, `--d-control`
  height, `--d-text` size. Hover firms the border to `border-strong`.
- **Focus:** the border turns accent with a 2px soft-accent halo.

### Tables

- **Style:** sticky 36px header on clean sheet with eyebrow-style labels;
  rows at `--d-row` with hairlines between them.
- **States:** hover takes `--hover`; selected rows take `--selected`
  (accent at 11%). The title cell is 600 weight and turns accent on hover.
  Numeric columns right-align in tabular figures. Phones get cards.

### Navigation

- **Rail links:** 32px, 13.5px / 500 in muted ink. The active link becomes
  a clean sheet with a hairline ring, ink text at 600, and a 3px accent bar
  at its left edge.
- **Tabs:** 40px, 13.5px / 550 muted; the selected tab turns ink with a
  2px accent underline. Counts sit in a small round recessed badge.
- **Phone tab bar:** clean sheet over a top hairline, respecting the safe
  area. Items are at least 48px tall with 12px labels in muted ink; the
  active item turns ink at 650 with an accent icon.

### Next step

The record head's signature block: a 12px-cornered panel washed with 7%
accent over a border mixed 35% toward the accent, stating what to do next
beside the button that does it. A quiet variant keeps the plain hairline.

### Menus and toasts

- **Menu:** clean sheet, hairline, 12px corners, `--shadow-pop`, 32px
  items that take `--hover`. Keyboard: arrows, Home, End, Esc.
- **Toast:** inverted (ink background, paper text), 12px corners,
  `--shadow-pop`, with an Undo action for reversible changes.

### Motion

Panels, menus and toasts move in 100–180ms on `--ease-out`
(`cubic-bezier(0.2, 0.8, 0.2, 1)`): menus pop in 120ms, toasts and the
peek slide in 180ms, the rail resizes in 160ms. The Reduce motion
preference (`html[data-motion="reduce"]`) and `prefers-reduced-motion`
turn them off.

## Do's and Don'ts

### Do:

- **Do** use CSS variables and Tailwind token utilities (`bg-surface-elevated`,
  `text-muted`, `border-base`, `rounded-theme-md`) so every palette and both
  schemes work.
- **Do** read `--d-*` variables for rows, controls, padding and gaps in any
  new component.
- **Do** set money, dates and counts in tabular figures (`.num`).
- **Do** keep the accent for the primary action, focus, selection and the
  current step.
- **Do** keep customer pages (`/public/*`) in the light scheme with the
  company's palette.
- **Do** use Geist for everything, and Geist Mono only for code-like data.
- **Do** keep every text token, `text-soft` included, at 4.5:1 or more on
  every surface it can sit on (canvas, surfaces, rail, hovered and selected
  rows), in both schemes of every palette, and keep `text-soft` quieter than
  `text-muted`.

### Don't:

- **Don't** use raw Tailwind colours (`red-500`, `green-50`) or branch on a
  palette id.
- **Don't** use the accent for urgency or decoration, or tint informational
  counts.
- **Don't** add a second hue for hover; darken the accent instead.
- **Don't** put `--shadow-pop` on anything that does not float.
- **Don't** redraw the Joist mark in a component or CSS, show both brands at
  full size, or show "Powered by Joist" in the staff shell
  (`src/theme/brand.md`).
- **Don't** mix shells or add a second `h1`; follow
  `docs/design-language.md`.
