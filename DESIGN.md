---
version: alpha
name: Mesh Things
description: >-
  White plates with continuous-curvature corners on a quiet grey stage, one
  ink for every neutral, one coral accent, one family of springs. The public
  site speaks in Inter Tight; the console at /console switches to Figtree and
  cooler greys.
colors:
  primary: "#ff495f"
  primary-fill: "#e22848"
  on-primary: "#ffffff"
  primary-deep: "#b81f38"
  primary-text: "#d1083b"
  primary-tint: "#fff0f2"
  primary-container: "#ffe2e5"
  on-primary-container: "#d1083b"
  ink: "#1b1c1f"
  on-surface-variant: "#6d6d6d"
  on-surface-tertiary: "#727274"
  surface: "#ffffff"
  stage: "#f6f6f6"
  secondary: "#e9e9e9"
  outline: "#e4e4e4"
  hover: "#f4f4f4"
  error: "#e7000b"
  warning-container: "#fefce8"
  warning-outline: "#fdc700"
  on-warning-container: "#894b00"
  dark:
    primary: "#ff6b7c"
    primary-text: "#ff8c95"
    ink: "#ededed"
    on-surface-variant: "#969696"
    surface: "#212121"
    stage: "#191919"
    secondary: "#2e2e2e"
  console:
    stage: "#f5f5f7"
    rail: "#f1f1f5"
    secondary: "#e5e5ea"
    on-surface-variant: "#6e6e73"
  console-dark:
    ink: "#eef0f4"
    surface: "#242930"
    stage: "#1b1f26"
    rail: "#14171d"
    secondary: "#32373f"
    on-surface-variant: "#adb3bc"
typography:
  display-1-medium:
    fontFamily: Inter Tight
    fontSize: 56px
    fontWeight: 500
    lineHeight: 72px
    letterSpacing: -0.025em
  display-4-medium:
    fontFamily: Inter Tight
    fontSize: 32px
    fontWeight: 500
    lineHeight: 44px
    letterSpacing: -0.025em
  title-1-medium:
    fontFamily: Inter Tight
    fontSize: 24px
    fontWeight: 500
    lineHeight: 34px
  title-2-medium:
    fontFamily: Inter Tight
    fontSize: 20px
    fontWeight: 500
    lineHeight: 26px
  title-3-medium:
    fontFamily: Inter Tight
    fontSize: 18px
    fontWeight: 500
    lineHeight: 26px
  headline-medium:
    fontFamily: Inter Tight
    fontSize: 16px
    fontWeight: 500
    lineHeight: 22px
  body-regular:
    fontFamily: Inter Tight
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
  body-medium:
    fontFamily: Inter Tight
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
  body-2-regular:
    fontFamily: Inter Tight
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    fontFeature: '"tnum"'
  body-2-medium:
    fontFamily: Inter Tight
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
  caption-1-medium:
    fontFamily: Inter Tight
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
  caption-1-caps:
    fontFamily: Inter Tight
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.12em
  caption-2-medium:
    fontFamily: Inter Tight
    fontSize: 11px
    fontWeight: 500
    lineHeight: 15px
  code:
    fontFamily: Geist Mono
    fontSize: 12px
    fontWeight: 400
    lineHeight: 20px
  console-title-1-semibold:
    fontFamily: Figtree
    fontSize: 24px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.035em
  console-title-2-semibold:
    fontFamily: Figtree
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.03em
  console-title-3-semibold:
    fontFamily: Figtree
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.02em
  console-body-regular:
    fontFamily: Figtree
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
rounded:
  sm: 6px
  md: 8px
  lg: 10px
  xl: 14px
  2xl: 18px
  3xl: 22px
  4xl: 26px
  plate: 24px
  plate-inset: 20px
  full: 9999px
  sm-screen:
    plate: 20px
    plate-inset: 16px
spacing:
  base: 4px
  frame: 3px
  panel: 16px
  page-gutter: 24px
  page-max-width: 1440px
  rail-collapsed: 64px
  rail-expanded: 256px
  rail-icon-axis: 28px
  rail-label-start: 44px
  sm-screen:
    page-gutter: 16px
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease
  press:
    duration: 420ms
    delay: 0ms
    timingFunction: cubic-bezier(0.4, 0, 0.2, 1)
  fade-in:
    duration: 160ms
    delay: 0ms
    timingFunction: ease-out
  fade-out:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  data-arrive:
    duration: 300ms
    delay: 0ms
    timingFunction: ease-out
  reveal:
    duration: 700ms
    delay: 0ms
    timingFunction: ease-out
  header-morph:
    duration: 700ms
    delay: 0ms
    timingFunction: cubic-bezier(0.32, 0.72, 0, 1)
  toast-success:
    duration: 320ms
    delay: 0ms
    timingFunction: cubic-bezier(0.5, 1, 0.89, 1)
  toast-error:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.5, 1, 0.89, 1)
components:
  button-primary:
    backgroundColor: "{colors.primary-fill}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.lg}"
    height: 36px
    padding: 10px
  button-primary-active:
    backgroundColor: "{colors.primary-deep}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.lg}"
    height: 36px
    padding: 10px
  button-secondary-hover:
    backgroundColor: "{colors.hover}"
  button-ghost:
    backgroundColor: "{colors.primary-tint}"
    textColor: "{colors.primary-text}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.lg}"
    height: 36px
  button-danger:
    backgroundColor: "{colors.error}"
    textColor: "{colors.on-primary}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.lg}"
    height: 36px
  button-xs:
    typography: "{typography.body-2-medium}"
    rounded: "{rounded.lg}"
    height: 32px
    padding: 8px
  plate:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.plate}"
    padding: "{spacing.frame}"
  plate-panel:
    backgroundColor: "{colors.stage}"
    rounded: "{rounded.plate-inset}"
    padding: "{spacing.panel}"
  kpi:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.plate-inset}"
    padding: "{spacing.panel}"
  table-header:
    backgroundColor: "{colors.stage}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.body-2-medium}"
    height: 40px
  table-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    typography: "{typography.body-2-regular}"
    height: 40px
  status-chip-accent:
    backgroundColor: "{colors.primary-container}"
    textColor: "{colors.on-primary-container}"
    typography: "{typography.caption-1-medium}"
    rounded: "{rounded.full}"
  warning-banner:
    backgroundColor: "{colors.warning-container}"
    textColor: "{colors.on-warning-container}"
    typography: "{typography.body-medium}"
    rounded: "{rounded.plate}"
  segmented-control:
    backgroundColor: "{colors.secondary}"
    rounded: "{rounded.full}"
  console-rail:
    backgroundColor: "{colors.console.rail}"
    width: "{spacing.rail-collapsed}"
  console-content:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.xl}"
    width: "{spacing.page-max-width}"
---

# Mesh Things design system

This file is the design source of truth for `apps/web` and `apps/docs`. The
YAML above follows the [DESIGN.md format](https://github.com/google-labs-code/design.md):
the tokens are normative, the prose says how to apply them. The tokens mirror
the CSS that ships: `@packages/ui/src/oa.css`, `@apps/web/src/styles.css`,
`@packages/ui/src/boardui/typography.css` and `@packages/ui/src/oa/springs.ts`.
When code and this file disagree, the code wins and this file is fixed in the
same pull request.

Validate after an edit:

```sh
npx @google/design.md lint DESIGN.md
```

## Overview

Mesh Things watches sensor meshes: devices, readings, gaps. The interface is a
calm instrument panel. It is dense where the data is dense, quiet everywhere
else, and never decorative. Two surfaces share one design language:

- **Public pages** (landing, login, terms, DPA) use the Open Analytics (OA)
  language: Inter Tight, warm neutral greys, slow scroll-driven reveals.
- **The console** (`/console`) follows the workshop admin (Fresh theme):
  Figtree, semibold titles, cooler greys and a grey side rail. The shell sets
  `data-console-shell`, and `@apps/web/src/styles.css` swaps fonts and greys
  only while it is mounted, so dialogs portaled to `<body>` follow.

The coral accent is Sensical's ([sensical.es](https://sensical.es)) and stays
the same on both.

Order of authority for UI: this file, then BoardUI (token names and
primitives), then shadcn and ReUI for missing pieces. When a BoardUI default
clashes with this file (for example `rounded-3xl` on a card), this file wins.

## Colors

One ink, one stage, one accent. Every neutral is the ink mixed into
transparency at a fixed percentage; nobody picks a second grey.

- **Brand coral (#ff495f):** the logo, the primary chart series, the focus
  ring, dots, bars and the coral tints. Spent once per view. It is about 3:1
  on white: enough for graphics, not for text.
- **Coral fill (#e22848):** the primary button, under its white label
  (4.5:1). Hover never lightens it; pressed darkens it.
- **Coral text (#d1083b):** coral words, the ghost button label and the accent
  status chip (`text-accent-600`). It keeps 4.5:1 on white, on the stage and on
  the coral tints. shadcn's `primary` is both a fill and a text colour, so it
  takes this shade.
- **Ink (#1b1c1f):** text and icons. Hairlines are ink at 12%, strong
  hairlines 14%, hover washes 5%, pressed 10%.
- **Muted text (#6d6d6d):** secondary lines, table headers, captions.
  Tertiary text is ink at 62% (#727274), the faintest text that keeps 4.5:1.
- **Surface (#ffffff):** plates, cards, popovers, and the `body`.
- **Stage (#f6f6f6):** the grey that sits *inside* a plate (panels, table
  headers). The page itself stays white: overscroll shows the body, and grey
  past a white screen reads as another page.
- **Error, warning:** text, icons, outlines and 8px dots. Never a panel fill,
  except the warning banner's pale yellow. The danger button starts at
  red-600 (#e7000b) so its white label keeps 4.5:1.

Tokens with transparency (hairlines, hover, tints, tertiary text) are listed
as they render on a white plate. `pnpm test:repo` checks that every color
here matches the CSS, and that every text pair meets WCAG AA in all four
themes.

Use the semantic utilities, never raw hex or palette classes:

| Role | Utility |
|---|---|
| Text | `text-text-primary`, `text-text-secondary`, `text-text-tertiary` |
| Surfaces | `bg-background-full` (body), `bg-background-primary-default` (plate), `bg-background-secondary-default` (stage inside a plate) |
| Hover and pressed | `bg-background-primary-hover`, `bg-background-primary-active` |
| Hairlines | `border-separator-border`, `border-separator-border-strong` |
| Accent | `bg-accent-500` (dots, bars), `text-accent-600` (coral text), `text-status-accent-text`, `bg-status-accent-background` |
| Status | `text-text-error-primary`, `text-status-yellow-text`, `bg-warning-background`, `border-warning-border` |

Dark mode is the `.dark` class on `<html>`, persisted in `boardui:theme`. It
re-inks the same recipe: hairlines rise by 2 points, the coral lightens to
#ff6b7c, coral text to #ff8c95, and labels on a coral fill turn dark. Never
write `dark:` variants with raw palette colors; the tokens
already switch. The `console` and `console-dark` groups are the overrides the
console applies on top.

## Typography

- **Inter Tight** (variable, 300 to 500) on public pages, **Figtree** in the
  console, **Geist Mono** for code, keys and ids. Fonts are self-hosted through
  `@fontsource`; no font CDN.
- Use the composed BoardUI utilities, named like the tokens:
  `text-body-medium`, `text-title-2-medium`, `text-caption-1-medium`. Never
  assemble `text-sm font-medium leading-5`, and never add `leading-*` or
  `tracking-*` to a composite: they already set both. Uppercase labels use
  `text-caption-1-caps`, code `text-code`. ESLint rejects the rest, along
  with raw palette colors, `z-20` and up, `outline-none` and `!important`.
- Public pages stop at weight 500; hierarchy comes from size, color and
  spacing. Console page titles are the exception: `text-title-3-semibold` for
  a list page heading, `text-title-2-semibold` elsewhere, with the tighter
  tracking in the `console` group.
- Default UI text is 14px (`body`); tables and dense rows use 13px
  (`body-2`); captions 12px.
- Every number in a column or updating in place gets `tabular-nums`.
- Display headings on the landing add `text-wrap: balance`.

## Layout

- **Plates, not rules.** Sections are self-contained plates; the white page
  between them is the only divider. No `<hr>` and no `border-b` between
  sections. Siblings are spaced by the parent's `gap`, never by margins on
  children.
- **Console frame.** The shell renders a full-height rail, then a white
  content card with its own scroll (`#console-scroll`). Breadcrumb, page and
  footer share one column: `max-w-360` (1440px) centred, padded by
  `--page-gutter` (16px, 24px from `md`). A page never sets its own width.
- **Rail axes.** Icons centre on a column 28px from the edge; labels start at
  44px; section titles align with the icons' ink edge; logo and avatar (32px)
  centre on the icon column. Collapsed to icons (64px) by default, 256px open;
  ⌘B / Ctrl+B or the edge handle toggles it, and on mobile it is a `Sheet`.
  A new console page is registered in `apps/web/src/hooks/use-console-nav.ts`.
- **Breadcrumb.** Brand / section / record. A detail page names its record
  with `useBreadcrumbLabel(title)`.
- **Grids.** KPI rows align their content to the top. Cards in a row share a
  height and scroll inside instead of growing with data.
- **Responsive.** Design at 390px and 1280px. Horizontal pairs stack under
  `sm:` with the action last. Wide content scrolls in its own
  `overflow-x-auto` box; the page never scrolls sideways (`html` has
  `overflow-x: clip`).

## Elevation & Depth

Elevation is binary:

- **Resting** (`shadow-card`): `0 1px 2px rgb(0 0 0 / 6%)`. Plates, cards,
  buttons at rest.
- **Floating** (`shadow-dropdown`):
  `0 1px 2px rgb(0 0 0 / 8%), 0 8px 24px rgb(0 0 0 / 8%)`. Menus, popovers,
  dialogs, toasts.

Inside a plate, depth comes from tone: a white frame holding a grey stage
panel, then white again for content inside the panel. Hover never lifts or
scales a card; it only changes color.

Stacking order: sticky chrome 30, overlay 40, modal 50, dropdown 60 (a menu
can open on a dialog), toast 80.

## Shapes

- **Plates** use `oa-squircle` (20px, 24px from `sm`) with
  `corner-shape: squircle` where the browser supports it. A panel nested in a
  plate uses `oa-squircle-inset` (16px, 20px from `sm`), so the two arcs stay
  parallel across the 3px frame gap.
- **Controls** use the radius scale, one base of 10px multiplied
  (`rounded-sm` 6px to `rounded-4xl` 26px). Buttons are `rounded-lg`. Never a
  bespoke radius.
- **Pills** (`rounded-full`) are for chips, badges, segmented controls and
  status dots.

## Motion & Micro-interaction

Chrome never waits: layout, titles and the rail render at once. Only data
swaps, from a pixel-matched skeleton, and it arrives by focus
(`.oa-arrive`: opacity 0.4 and 4px blur to sharp, 300ms) rather than by pop.

Interaction motion uses one family of springs from `@mtt/ui/oa/springs`
(stiffness / damping). A new component borrows one; nobody invents an eighth.

| Spring | Value | Used for |
|---|---|---|
| `PANEL` | 550 / 38 | Dropdowns, menus, toggles |
| `LAYOUT` | 550 / 40 | Measured width and height, sliding highlights |
| `POP` | 400 / 26 | Dialog entrance |
| `POP_EXIT` | 380 / 28 | Dialog exit |
| `BANNER` | 400 / 30 | Floating pills, page banners |
| `FLICK` | 900 / 50 | Icon micro-moves |
| `CHART` | 300 / 28 | Chart tooltips, crosshair |

- Fades accompany springs: 160ms in, 100ms out. Nothing in app chrome tweens
  longer than 200ms; if it feels slow, lower the damping instead.
- Exits are faster than entrances. An active highlight is one element that
  travels, never a repaint per item.
- Buttons press physically (`button-press-motion`): colors change in 150ms,
  the transform settles in 420ms.
- Toasts: success pulses (`scale` 1 → 1.025 → 0.99 → 1), error shakes 3px.
- The landing runs on a slower clock: `.oa-reveal` fades and rises 14px over
  700ms, staggered in 80ms beats, three children at most; the header morphs
  over 700ms on `--ease-morph`.
- `prefers-reduced-motion`: reveals and arrivals show at once, skeletons stop
  sweeping, dialogs keep only the fade.

## Voice & Content Strategy

- **Tone:** plain, calm, specific. No exclamation marks, no apologies, no
  blame.
- **Capitalization:** sentence case for titles, buttons, labels, tabs and
  menu items.
- **Terminology:** name things by what people control. Use the product's
  nouns: *mesh*, *device*, *reading*, *channel* (`measurement.field`),
  *blueprint*. Pick one word per concept and keep it.
- **Buttons** say what happens and keep their name through the flow:
  "Create mesh", then a toast "Mesh created". Never "Submit" or "OK" alone.
  A destructive confirm names the object: "Delete device". A waiting button
  keeps its label beside the spinner.
- **Errors** name the cause and the way out. Report every field problem at
  once.
- **Empty states** invite: one claim of the state, one sentence of what to
  do, one action.
- **Standing conditions** (a warning banner) describe the state and live
  exactly as long as it does; one-off outcomes are toasts that retire alone.
- **Numbers and dates:** tabular figures in columns, compact notation for
  large counts, absolute dates where a decision depends on them, relative
  time ("2 minutes ago") in activity. A zero is shown only when it was
  measured; when nothing was measured, say so.
- Copy is translated through the app's locale files; never hard-code a
  string in a component.

## Components

Primitives live in `packages/ui`; product pieces in `apps/web/src/components`
(one component per file). Install primitives with `npx boardui@latest add`
inside `packages/ui`, or `pnpm shadcn add` from the root. Icons come from
`@remixicon/react` and are passed as references (`leadingIcon={RiAddLine}`),
not elements. Classes are joined with `cx` / `cn` from `@mtt/ui/utils`.

- **Button** → `@packages/ui/src/components/base/buttons/button.tsx`:
  `primary` (coral fill gradient, white text), `secondary` (white, hairline
  border; the workhorse), `ghost` (coral text on a coral tint), `danger` (confirm
  steps only). Sizes `medium` and `small` (36px), `xs` (32px). Console chrome
  runs mostly on `small` and `xs`.
- **PanelFrame** → `@apps/web/src/components/panel-frame.tsx`: the titled
  plate for a chart, map or list. Title and action share one centre line,
  with or without a description; content sits on the grey panel.
- **ListFrame** → `@apps/web/src/components/list-frame.tsx`: a `PanelFrame`
  holding a table flush to the panel edge, with an optional filter toolbar.
  Every list goes in one. A table that is a section of a detail page uses
  `heading="h2"` (`"h3"` under a section with its own `h2`).
- **DataTable** → `@packages/ui/src/components/data-table.tsx`: each column
  sets `meta: { icon }`; header on the stage grey with icons, alternating
  rows, numbered pagination; spread `{...useDataTableLabels()}`. A
  hand-written table copies its header and sits in `TableCard`
  (`@apps/web/src/components/table-card.tsx`) when it shares a panel with
  other content. No table floats with air around it.
- **KPI** → `@apps/web/src/components/kpi/kpi-shell.ts`: an inset squircle
  with 16px padding.
- **WarningBanner** → `@apps/web/src/components/warning-banner.tsx`: pale
  yellow plate, `role="status"`, one title, one sentence, one action, no
  dismiss.
- **Skeletons** are pixel-matched: a bar sits in the same line-height slot as
  the text it stands for, so the swap moves nothing (`.oa-skeleton-bar`).
- **Dialogs** spring in from `scale .96` and 8px down; multi-step dialogs keep
  one panel whose height follows each step.

## Do's and Don'ts

- Do keep `body` white and put the grey stage inside plates.
- Do use the semantic utilities; don't copy hex values into `theme.css` or
  components.
- Do spend the coral once per view: the primary action or the primary series.
- Don't put status colors on panel fills; use text, icons and dots.
- Don't add a shadow between resting and floating.
- Don't separate sections with rules or borders; use the gap.
- Do give every interactive element a visible focus ring
  (`focus-visible:ring-border-focus-ring`), `aria-hidden` on decorative
  icons, and labels tied to inputs.
- Don't animate layout you haven't measured, and don't read the wall clock
  during render.
- Don't put text in the brand coral (#ff495f, about 3:1 on white) or white
  text on it; use `text-accent-600` for coral words and the coral fill under
  white labels.
