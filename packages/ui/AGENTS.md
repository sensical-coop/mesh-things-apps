# packages/ui

Primitives and tokens; the look is [DESIGN.md](../../DESIGN.md), which wins over BoardUI defaults (`oa-squircle`, not `rounded-3xl`). `pnpm lint` bans raw palette colors, stacked type (`leading-*`, `tracking-*`) and `outline-none` (focus uses `outline-hidden` plus a `focus-visible:ring`). Classes join with `cx` from `@mtt/ui/utils/cx`.

- Missing a primitive? Install it (`npx boardui@latest add <name>` here, or `pnpm shadcn add …` from the root) instead of writing a lookalike.
- Icons come from `@remixicon/react` as component references (`leadingIcon={RiAddLine}`), not rendered elements.
- Forms build on `react-aria-components`: extend the installed BoardUI form components rather than raw `<input>`/`<select>`.
- An internal vertical scroll region softens its top edge once scrolled instead of clipping: a stationary `pointer-events-none` `aria-hidden` overlay in a relative wrapper, with a 24px masked 1px backdrop blur, a 16px masked 4px backdrop blur and a gradient from the surface token to transparent. Ramp each layer's opacity (never the parent's: a translucent parent breaks the blur) from 0 to 1 over the first 24px of scroll. Headers stay outside the region.
