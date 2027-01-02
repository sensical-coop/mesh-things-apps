# Table behaviors for the console lists

- **Author:** graale-ws
- **Status:** Approved
- **Date:** 2026-12-24

---

## Overview

Every list in the console (`apps/web`) renders through one component, `DataTable` (`packages/ui/src/components/data-table.tsx`). This document adds six behaviors to it, taken from the `table-behaviors` agent skill (github.com/batuhankarasakal/Skills, `skills/table-behaviors`): readable sorting, declared column widths, column resizing, row selection with bulk actions, a density preference, and keyboard navigation cell by cell.

Terms used below:

- **Card layout**: below 36rem of container width, `.oa-cards` (`packages/ui/src/oa.css`) shows each row as a card. Sortable headers stay as a strip above the cards; the other headers are only available to screen readers.
- **Runtime**: `table-behaviors.js`, the dependency-free DOM script that ships with the skill. Not used here; see Alternatives.
- **Slack column**: the last visible column. Its declared size is a minimum, and it absorbs the space the other columns leave.
- **Blank**: a `null`, `undefined` or empty-string cell value.

## The Problem

- Sorting makes the whole `<th>` focusable instead of using a button, swaps between three icons, moves rows without continuity, and says nothing to a screen reader. Blank values jump to the top in one direction. Numeric columns start descending and text columns ascending.
- Column widths come from the content. A refresh (device queries poll) or a page change can move every column.
- Long values cannot be given more room, and rows cannot be made denser.
- Allowing or blocking 40 devices means opening 40 dialogs.
- A keyboard user must tab through every control of every row to cross a table.

## Goals

- Sorting cycles ascending, descending, original order, for every column type. Blanks stay last in both directions. The change is announced and rows glide to their new place in 280 ms, or move at once under reduced motion.
- Column edges do not move when data refreshes, the page changes or the sort changes.
- A column can be resized by pointer and by keyboard, and its width survives a reload.
- Several devices can be allowed or blocked in one action from the device list and the mesh page, and several sources restarted from the source list, with failures named and kept selected.
- One console-wide density preference survives a reload: compact (32 px rows), default (40 px, today's height) or comfortable (48 px).
- A table is one Tab stop, and arrow keys move between its cells.

## Non-Goals

- Virtualization, inline cell editing, expandable rows, column reordering or hiding, multi-column sort.
- Bulk delete, and archive from the selection bar. Deletions cannot be undone. The mesh-wide archive switch (`mesh-archive-dialog.tsx`) stays as it is.
- Copying a cell with a shortcut, and fitting a column to its content.
- A bulk endpoint in the backend.
- Tables that do not use `DataTable`: archive files, exports, the DPA page, and the docs site.
- Selection, resizing and cell navigation in the card layout.

## Critical User Journeys (CUJs)

### CUJ 1: Sort a list

- **Given**: the device list in its default order, by name.
- **When**: the user activates the "Last seen" header three times.
- **Then**: rows go oldest first, newest first, then back to the default order. Devices never seen stay at the bottom in the first two states. Each state is announced, for example "Sorted by Last seen, ascending". The page returns to 1. A poll during any state keeps the sort.

### CUJ 2: Widen a column

- **Given**: the source list with a topic filter cut by an ellipsis.
- **When**: the user drags the right edge of the header, or focuses the header and presses Shift+Right.
- **Then**: the edge follows the pointer and nothing to its left moves. After a reload the width is the same. A double click on the edge restores the declared width.

### CUJ 3: Block several devices

- **Given**: an owner looking at the device list filtered by mesh, all devices allowed.
- **When**: they select the first row, Shift-click the fifth, press "Block" in the bar and confirm.
- **Then**: five devices are blocked and the bar closes. If two requests fail, the dialog stays open, names those two devices, and only those two remain selected.

### CUJ 4: Read a table with the keyboard

- **Given**: focus on the control before a table.
- **When**: the user presses Tab, then arrows, then Enter on an actions cell.
- **Then**: Tab lands on one cell, and arrows move focus and scroll it into view. A row's actions are one menu: arrows walk past its button, Enter opens it and Escape closes it. In a cell with several controls Enter moves to the first, Tab moves between them and Escape returns to the cell. The next Tab leaves the table.

### CUJ 5: Change density

- **Given**: any console page.
- **When**: the user presses the density button in the sidebar preferences.
- **Then**: it cycles default, comfortable, compact. Every table changes at once, and the choice survives a reload.

## Technical Plan (Architecture)

### Ownership

React and TanStack Table own all state: sorting, selection, column sizes, page. Two transient effects touch the DOM: the row motion and the truncation tooltip.

```text
page (columns, data, selection prop)
  └─ DataTable ── TanStack: sorting, rowSelection, columnSizing, pagination
       ├─ use-column-sizes ── load, save, drag
       ├─ use-table-grid ──── roving tab stop, arrow keys
       ├─ data-table-tip ──── full text of a cut cell
       └─ glide ───────────── row motion on sort
html[data-density]  ──►  --table-row  ──►  row height in every table
```

### Motion, announcements and the tooltip

- `packages/ui/src/utils/glide.ts` measures the rows, runs the state change synchronously (`flushSync`), then slides each row from its old place with the skill's timing.
- `DataTable` always renders two visually hidden `role="status"` elements, one for the selected count and one for sorting and resizing. All text comes from the caller, translated.
- `packages/ui/src/components/data-table-tip.tsx` shows the full text of a cell on hover or keyboard focus, only when the cell is cut. It finds the cell from the pointer's position, because each row's link is stretched over its other cells.

### Sorting

- The header cell holds a real `<button>`; `aria-sort` stays on the `<th>`. One arrow rotates 180 degrees between directions. An unsorted sortable header shows it at reduced opacity on hover, on focus and on touch screens.
- A default column definition sets `sortFn` to one module-level comparison, `sortDescFirst: false` and `sortUndefined: false`. It compares numbers and booleans by value and everything else by an `Intl.Collator` with `numeric`. It reads the current direction from the table of the row it receives, not from React state: TanStack keeps the first comparison until the columns change. Blanks return last in both directions. Shift-click multi-sort is switched off.
- With `remote`, `data` is one page and the server sorts, filters and pages. The caller holds the sort and the page in `useTableView` (`packages/ui/src/hooks/use-table-view.ts`) and builds its request from them; only columns the API can order by are sortable. The rows of the previous page stay, dimmed, until the next one arrives. Selecting covers the page on screen. The device list works this way, because public meshes add over a thousand devices to it. It has no All/Live/Silent filter, which the API cannot apply; the mesh page, which loads its whole list, keeps it.
- The state change runs inside `glide`, and the new order is announced with the column's header text.
- An accessor returns what the cell shows, or a blank when there is nothing to show. These columns break that rule today and change:

| Column                              | Sorts by today      | Sorts by                             |
| ----------------------------------- | ------------------- | ------------------------------------ |
| Owner (devices, meshes, blueprints) | owner id            | displayed owner name                 |
| Source (meshes)                     | source id           | displayed source name                |
| Mesh (data deletions)               | mesh id             | mesh title, blank for a deleted mesh |
| Unit (telemetry variants)           | a dash when missing | blank when missing                   |
| Status (sinks)                      | `paused_at`         | 0 active, 1 paused                   |

Status and reason columns that show a translated label keep sorting by the API value, which groups equal states.

### Column widths

- `table-layout: fixed` and one `<col>` per column, from TanStack's `getSize()` (its default is 150 px). The last column's `<col>` has no width, which makes it the slack column. The table's minimum width is the sum of all sizes, so the wrapper scrolls when they do not fit.
- Body cells clip. A plain-text cell shows an ellipsis. A cell holds one fact: a state, an access mark or a second date has its own column, not a place beside the name. A column most rows would leave empty (blocked devices, no TLS, renewals, failures) shows only when some row fills it.
- In the card layout the table is not a table box, so `<col>` has no effect; `oa.css` hides the colgroup there and removes the minimum width and the clipping. A column with `meta.card: false` is left out of the cards.
- Sizes that differ from the default (px):

| Table (`id`)         | Sizes                                                                                                         |
| -------------------- | ------------------------------------------------------------------------------------------------------------- |
| `devices`            | device 220, is_gateway 130, firmware_version 130, live 120, last_seen 150, is_allowed 130, open 80            |
| `mesh-devices`       | device 220, is_gateway 130, firmware_version 130, live 120, last_seen 150, is_allowed 130, actions 80         |
| `mesh-problems`      | problem 230, devices 340, meaning 340                                                                         |
| `meshes`             | label 240, access 130, devices 140, open 80                                                                   |
| `sources`            | label 200, server 200, encryption 140, topic 200, status 130, terms 160, renewal 220, meshes 120, actions 80  |
| `sinks`              | label 200, streams 180, connections 160, terms 160, renewal 220, actions 80                                   |
| `home-issues`        | problem 230, where 220, devices 260                                                                           |
| `home-meshes`        | mesh 230, live 160                                                                                            |
| `blueprints`         | name 220, version 160, steps 260, devices 210                                                                 |
| `data-deletions`     | mesh_id 180, reason 180, requested_at 180, requested_by 160, delete_after 180, completed_at 180, failures 240 |
| `operator-requests`  | owner_name 180, owner_email 220, reason 280, created_at 180, actions 190                                      |
| `telemetry-variants` | measurement 200, unit 120, status 120, last_seen 150, chart 170, alarms 120, archive 170                      |
| `device-quality`     | channel 200                                                                                                   |
| `gateways`           | gateway 180                                                                                                   |
| `gateway-pairs`      | gateway_a 180, gateway_b 180, common_packets 170, snr_diff_mean 170, rssi_diff_mean 170                       |

Each fits its header, icon and sort arrow in English and Spanish. Target: at 1440 px with the sidebar open, about 1112 px for the table, no list scrolls sideways unless its terms or owner column is present.

### Column resizing

New hook `packages/ui/src/hooks/use-column-sizes.ts`. It holds TanStack's `columnSizing` state, loads and saves it, and handles the pointer. The state contains only the columns the user resized.

- Every header except the selection column and the slack column has a handle on its right edge: an 11 px pointer target, hidden from assistive technology because the keyboard path is on the header.
- A drag writes the `<col>` width and the table's minimum width directly, and commits to state and storage once, on release. TanStack's own resize handler is not used: it renders on every move and cannot be cancelled. Escape or `pointercancel` restores the starting width. The dragged column is addressed by id, and if a poll removes it the drag is cancelled.
- Limits are 64 to 640 px, set as `minSize` and `maxSize` on the default column.
- Double click deletes the stored width, which restores the declared one.
- Shift+Left and Shift+Right on a header change it by 8 px, save it and announce the new width.
- Storage key `table-widths:<id>`. `DataTable` gets a new required prop, `id`, unique per list; the telemetry variant tables share one. Saving merges the changed column into what is stored, and another mounted table with the same id picks it up on its next mount. Stored ids that no longer exist are ignored. A malformed or unavailable storage counts as empty.

### Row selection and bulk actions

`DataTable` gets one optional prop, `selection`, with three members:

| Member                       | Meaning                                                                                                  |
| ---------------------------- | -------------------------------------------------------------------------------------------------------- |
| `rowLabel(row)`              | Names the row's checkbox for a screen reader                                                             |
| `canSelect(row)`             | False disables the checkbox                                                                              |
| `actions(rows, setSelected)` | Renders the buttons of the bulk bar. `setSelected(ids)` replaces the selection; an empty array clears it |

- With the prop present, at least one selectable row and the table layout, a 44 px checkbox column comes first. Otherwise the table is as it is today, so a user without write access sees no checkboxes. In the card layout the column and the bar are not rendered, so the card title is still the first cell; the selection itself is kept and shows again when the table widens. The column sets its own `minSize`, because `getSize()` clamps to the default one.
- State is keyed by `getRowId`, so it survives polls, sorting and paging. A selected row that a filter hides stays selected but is neither counted nor passed to `actions` until it is visible again: `actions` receives the intersection of the selection and the current `data`.
- The header checkbox selects the selectable rows of the current page, 25 at most, and shows the mixed state when only some are selected. A larger set is built page by page, so nobody acts on rows they never saw.
- Shift-click selects the range from the last toggled row on the current page.
- The bar sits under the rows, a sibling of the scroller, and is rendered only while something is selected. It is sticky at the bottom where the page scrolls instead of the table. It holds the count, the actions and a clear button. The count is announced. When the bar disappears and focus was in it, or a dialog it opened closes with nowhere to return focus, focus moves to the table's current cell.
- A sticky bar needs its ancestors not to be scroll containers, so `FramePanel` (`packages/ui/src/vendor/reui/frame.tsx`) changes from `overflow-hidden` to `overflow-clip`.
- The house `Checkbox` (`packages/ui/src/vendor/shadcn/checkbox.tsx`) gains an indeterminate mark.

### Bulk actions

Both run in one generic dialog, `apps/web/src/components/bulk-dialog.tsx`: it confirms, sends the requests and reports failures. `bulk-allow-dialog.tsx` (devices) and `bulk-restart-dialog.tsx` (sources) give it their text and their request.

The devices page and the mesh page share `apps/web/src/features/device/use-bulk-allow.tsx`. The bar shows "Allow" and "Block"; each acts only on the selected devices not already in that state and is disabled when there are none. The dialog follows `mesh-archive-dialog.tsx`: one `Modal`, one `useMutation`. The page renders it outside `actions`, so a poll that empties the bar cannot unmount it mid-run.

- Opening it copies the targets. The confirmation, the run and the retry use that copy, never the live rows.
- It confirms with the count and the consequence. Blocked devices stop being decoded and stored, and what they send meanwhile is lost. If the copy includes gateways it adds that blocking a gateway also stops the traffic it relays for other devices.
- One mutation sends `PUT /devices/{uuid}` with only `is_allowed`, one request after another, and resolves with the devices that failed. One mutation rather than one per device, because every successful mutation refetches every query on screen; for the same reason it resolves, never rejects, when devices fail. The dialog shows "12 of 40" and cannot be dismissed during the run.
- The API allows 120 requests a minute per user (`owner` rate in the backend settings; superusers are exempt). A run that meets a `429` stops and counts that device and the remaining ones as failed.
- With failures, the dialog names up to five of them, each with the API's message, and the number of others. It asks to wait a minute if a `429` stopped the run, and offers a retry for the failed devices except conflicts (`409`), which no retry fixes: another registration of the same device is already allowed. The page sets the selection to the failed ids. Without failures it clears the selection and closes.
- The source list offers "Restart", `POST /sources/{id}/restart`. Paused sources cannot be selected: they have no bridge to restart and the API answers `409`. The dialog warns that messages sent during each restart may be missed.
- For devices, `canSelect` is `canEditMesh`, the check that already guards the row's settings button. The API enforces the permission.

### Density

New module `packages/ui/src/density.ts`, modelled on `theme.ts`: reads and writes `boardui:density` and sets `data-density` on `<html>`. `oa.css` maps that attribute to `--table-row` and the body rows use the variable, so no table re-renders. A row whose content is taller grows. `apps/web/src/main.tsx` applies the stored value at start; a missing or unknown value is default. The control is one more icon button in `ConsolePrefs`, whose accessible name includes the current density. The card layout ignores density.

### Keyboard grid

New hook `packages/ui/src/hooks/use-table-grid.ts`, instead of the runtime's `grid`. The runtime version tracks a cell by index, so a poll that reorders rows leaves its ring on another device; it does not scroll the page to a focused cell; it announces in English; and it traps Tab on the house checkbox's hidden input.

- The table has `role="grid"`. One cell is the tab stop; every other cell and every control inside cells is out of the Tab order.
- A cell with exactly one control, not counting `aria-hidden` ones, passes focus to that control, so sort buttons, checkboxes and links keep their native keys. In a cell with several, Enter goes to the first, Tab moves among them, and Escape returns to the cell.
- Arrows move one cell, Home and End go to the row's ends, with Ctrl or Cmd to the table's corners, and Page Up and Page Down move 10 rows. Focus uses the browser's own scrolling, with a scroll margin on the body cells that clears the sticky header above and the bulk bar below.
- Focus is shown by an inset outline on the cell, or by the control's own ring.
- It attaches native listeners to the table. A dialog opened from a cell is a portal, and React would bubble its keys to the table. A key that moves the cell stops there: a menu button would open on the same arrow.
- The hook remembers the element, not its position. React keeps a row's element when rows reorder, so the tab stop travels with its row. After each commit the hook restores the invariant: if the remembered cell is gone, the tab stop becomes the first body cell, and if that cell held focus, focus goes to the same column of the nearest remaining row.
- In the card layout the hook does nothing and removes what it set: the table keeps its native role and Tab order. `DataTable` detects the card layout from the table's computed `display`, on the resize observer it already has, so the breakpoint lives only in `oa.css`.
- The visually hidden header rule in `oa.css` matches `th:not([tabindex])`. It changes to match headers without a button.

### Behavior sheet

It applies to every `DataTable`. Two aspects differ between them: selection, and `remote`, which only the device list uses.

| Aspect            | Behavior                                                                                                |
| ----------------- | ------------------------------------------------------------------------------------------------------- |
| Rows              | All loaded, 25 rendered per page; with `remote`, one page loaded                                        |
| Row height        | 32, 40 or 48 px, more when the content needs it                                                         |
| Scroll            | Rows inside the table's wrapper, both ways, under a sticky header; cards scroll with the page           |
| Height            | `ListFrame` with `fill` (every list page): down to the page footer, at least 24rem. Others: up to 32rem |
| Row actions       | `meta.pinned`: the last column stays in view while the rest scroll                                      |
| Sorting           | Ascending, descending, original; blanks last                                                            |
| Widths            | Declared; the last column takes the slack                                                               |
| Resizing          | 64 to 640 px; pointer, double click, Shift+arrows                                                       |
| Selection         | `devices`, `mesh-devices` and `sources`                                                                 |
| Keyboard          | Arrows, Home, End, Page keys, Enter, Escape                                                             |
| Long text         | Ellipsis plus a tooltip when cut                                                                        |
| Refresh           | Keeps sort, page, selection, widths and focus                                                           |
| Loading and empty | Unchanged                                                                                               |
| Card layout       | Sorting only; native Tab order                                                                          |

## Alternatives Considered

### Alternative A: use the skill's runtime and its stylesheet

- **Pros**: Less code to write; selection, resizing and sorting included.
- **Cons**: Two owners for sort order, `<col>` widths and checkboxes, which React overwrites on the next poll. English-only messages. A second visual style.
- **Reason for Rejection**: Every poll would undo what the user did, and Spanish users would hear English. Taking only its row motion, announcements and tooltip was the first plan; the stretched row links make its tooltip show the wrong cell, and what was left did not justify a copied file.

### Alternative B: React Aria's table, already a declared dependency

- **Pros**: `react-aria-components` includes grid navigation, a column resizer, selection and Spanish text.
- **Cons**: It replaces the whole markup of `DataTable` and its rendering model, on which the card layout, the edge fade and the pagination rely. No source file imports the package today, and the house primitives are Base UI. The third sort state, blanks last and row motion would still be ours.
- **Reason for Rejection**: A rewrite of the shared table to save two hooks. It was not prototyped.

### Alternative C: density and widths stored per user in the API

- **Pros**: They follow the user between browsers.
- **Cons**: Backend changes for a display preference.
- **Reason for Rejection**: Theme and locale already live in `localStorage`.

---

## Non-Functional Requirements

- **Risk, rate limit**: the 120 requests a minute also cover reads. After a run stopped by a `429`, the refetch can be refused too, and the list shows old states until its next poll. The dialog's advice to wait a minute covers the retry, not the stale list.
- **Performance**: a drag does not re-render the table. Motion uses `transform` and `opacity` only.
- **Security**: no new permission or endpoint. Cell text reaches the DOM only as text.
- **Rollout**: no flag. Reverting the pull request restores the old tables; leftover `localStorage` keys are harmless.
- **Merge risk**: pull request #199 stretches each row's link over the row, changes the cell padding and rewrites the cards. This work is based on that branch. It raises `[role="checkbox"]` above the row link, and drops the vertical cell padding at compact density.

---

## Detailed Implementation Plan

### Target Scope & File Boundary

| File                                                                                                                                                                                                             | Change                                                                      |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `packages/ui/src/components/data-table.tsx`                                                                                                                                                                      | Sorting, widths, selection, grid                                            |
| `packages/ui/src/components/data-table-bulk-bar.tsx`                                                                                                                                                             | New, the selection bar                                                      |
| `packages/ui/src/hooks/use-column-sizes.ts`, `packages/ui/src/hooks/use-table-grid.ts`                                                                                                                           | New                                                                         |
| `packages/ui/src/components/data-table-tip.tsx`, `packages/ui/src/utils/glide.ts`                                                                                                                                | New                                                                         |
| `packages/ui/src/density.ts`                                                                                                                                                                                     | New                                                                         |
| `packages/ui/src/vendor/shadcn/checkbox.tsx`                                                                                                                                                                     | Indeterminate mark                                                          |
| `packages/ui/src/vendor/reui/frame.tsx`                                                                                                                                                                          | `overflow-clip` on the panel                                                |
| `packages/ui/src/oa.css`                                                                                                                                                                                         | Density, focus outline, card overrides                                      |
| `packages/ui/package.json`                                                                                                                                                                                       | Export `./density`                                                          |
| `apps/web/src/hooks/use-data-table-labels.ts`                                                                                                                                                                    | Labels: sorted, column resized, select all, selected count, clear selection |
| `apps/web/src/components/console-prefs.tsx`, `apps/web/src/main.tsx`                                                                                                                                             | Density control and start-up                                                |
| `apps/web/src/components/bulk-dialog.tsx`, `apps/web/src/features/device/ui/bulk-allow-dialog.tsx`, `apps/web/src/features/device/use-bulk-allow.tsx`, `apps/web/src/features/source/ui/bulk-restart-dialog.tsx` | New                                                                         |
| `apps/web/src/features/device/repository.ts`, `apps/web/src/features/source/repository.ts`                                                                                                                       | One request of a bulk run                                                   |
| `apps/web/src/pages/devices/list/page.tsx`, `apps/web/src/pages/meshes/detail/page.tsx`                                                                                                                          | `id`, sizes, selection                                                      |
| The other ten `DataTable` callers in the sizes table                                                                                                                                                             | `id`, sizes, and the accessors listed under Sorting                         |
| `apps/web/src/locales/en.json`, `apps/web/src/locales/es.json`                                                                                                                                                   | New messages, same ids in both                                              |
| `apps/web/test/setup.ts`                                                                                                                                                                                         | Clear `localStorage` after each test; stub what jsdom lacks                 |
| `apps/web/test/data-table.test.tsx`, `apps/web/test/meshes.test.tsx`, `apps/web/test/overview.test.tsx`                                                                                                          | Sort through the button; table role becomes `grid`; new cases               |
| `apps/web/test/bulk-actions.test.tsx`                                                                                                                                                                            | New: allow, block and restart, with partial failures                        |

### Steps

1.  Write the row motion and the tooltip.
2.  Rework sorting in `DataTable` together with the `oa.css` header rule.
3.  Add widths and resizing, and in the same step `id`, sizes and accessors in the twelve callers. The caller edits are mechanical.
4.  Add the grid hook.
5.  Add selection, the bulk bar, the checkbox mark and the panel change.
6.  Add the bulk dialogs and connect the three pages.
7.  Add density and all remaining messages.
8.  Check every list in a browser at 1440, 900 and 390 px, light and dark, in English and Spanish. Adjust sizes.
9.  Run the checks below.

### Verification Plan

- `data-table.test.tsx`: the sort cycle with `aria-sort`, by click and by Enter; blanks last in both directions; the announcement; a stored width applied, and a malformed one ignored; Shift+Right changes and stores a width; a range selection; a row removed from `data` is no longer passed to `actions`; the tab stop follows its row when a refresh reorders rows, and one remains after rows shrink; Enter, Tab and Escape in a cell with several controls.
- `bulk-actions.test.tsx`: blocking three devices where one request fails sends three `PUT` requests, names the failed device and keeps only it selected; a `429` stops the run; a `409` offers no retry; a restart skips paused sources.
- `bun run lint && bun run typecheck && bun run test && bun run --filter web check-messages`, and the skill's own checker, from the parent workspace: `node ../.claude/skills/table-behaviors/scripts/check-table-behaviors.mjs apps packages --check`.
- In a browser: the bulk bar sticks; focus stays visible after pressing Down 24 times at 900 px of height; a drag follows the pointer; a table narrowed to cards and back.
- Not covered: a physical phone, Safari, a real screen reader.
