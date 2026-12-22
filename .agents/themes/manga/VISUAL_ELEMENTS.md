# VISUAL_ELEMENTS: Manga Action RPG

Layout-agnostic primitives only, never full-screen templates. All values reference TOKENS.md.

## 1. Containers and cards

### Ink-outlined manga panel
- Fill: `bg-panel` with optional subtle `halftone-tint` dot pattern (4-7% opacity) in one corner.
- Border: `outline-standard` (2dp `ink`) or `outline-heavy` (3dp `ink`) on focal panels; optional angled/clipped corner (`radius-none` to `radius-md`).
- Elevation: `raised-1` (`4 4 0 #05050A`).
- Summary screens may borrow asymmetric manga panel composition (varied panel sizes with crisp ink gutters).

### Highlight callout panel
- Fill: `bg-panel-raised` with subtle diagonal speed lines at 4-6% opacity behind the header.
- Border: `outline-heavy` (`3dp ink`) + `4dp` left accent stripe in `accent-primary` or `accent-secondary`.

### Hero bust frame
- Angled/clipped panel holding a cel-shaded anime-style hero bust with bold `ink` outline and one signature class color backdrop (`accent-primary`, `cool`, or `accent-secondary`).

## 2. Interactive controls

### Primary button (impact)
- Rest: `accent-primary` fill, `outline-heavy` (3dp `ink`), `raised-1` (`4 4 0 #05050A`), `radius-sm` or angled corners, label in display font 16-20pt `text-primary` (optional `-4deg` skew, min 48dp tall).
- Pressed: translate `3dp` down-right, shadow collapses to `1 1 0 #05050A`, fill deepens to `#C41F3D` (`120ms`).
- Selected: `accent-secondary` fill with `text-on-bright` (`#05050A`) label and `outline-heavy`.
- Disabled: `bg-panel-pressed` fill, `outline-standard`, `text-muted` label (>= 3:1 contrast).
- Focus: `outline-focus` (2dp `#FFD23F` outer ring).
- Destructive: `danger` fill with `outline-heavy` and `text-primary` label.

### Selected / active state
- Control snaps to `accent-secondary` (#FFD23F) fill with `text-on-bright` (#05050A) text and `outline-heavy` (`3dp ink`). High-contrast, unmistakable, consistent across the app.

### Icon button
- 48x48dp (`radius-sm`), `bg-panel-raised`, `outline-standard` (2dp `ink`), `raised-1`. Centered bold thick-stroke slightly tilted icon (`-4deg`).
- Pressed: snaps `3dp` down-right with collapsed shadow. Focus: `outline-focus`.

### Text input
- Recessed `bg-panel-pressed` interior, `outline-standard` (2dp `ink`), `radius-sm`, `Zen Kaku Gothic New` 16pt `text-primary`.
- Focus: border gains `outline-focus` (`#FFD23F`). Error: border turns `danger` (#FF3B5C) with plain-language message below.

### Toggles and chips
- Chip: `radius-sm`, `bg-panel` fill, `outline-standard`; selected chip switches to `accent-secondary` with `text-on-bright` label.
- Toggle: slanted or sharp rectangular track (`bg-panel-pressed`, `outline-standard`) with a bold `ink`-outlined square knob that snaps with 140ms overshoot (`accent-primary` or `positive` when on).

## 3. Data and feedback elements

### Slanted progress / stat bar
- Anatomy: parallelogram container (`skewX: -12deg`), `outline-standard` (2dp `ink`) -> `bg-panel-pressed` trough -> bright solid fill (`accent-primary`, `cool`, `positive`, or `accent-secondary`) -> brief diagonal white shine sweep on gain.
- Beside each stat bar sits a **comic-style rank badge (`E` to `S`)** in display font (`S` in `accent-secondary` with `text-on-bright`, `A` in `accent-primary`, `B` in `cool`, `C-E` in `bg-panel-raised` with `text-primary`).
- Value numerals sit outside the skew (or un-skewed) in tabular display font for crisp readability.

### Badge / loot frame
- Angled or sharp 48-64dp square with `outline-heavy` (`3dp ink`), `bg-panel-raised` interior, bold thick-stroke icon, and rank/rarity accent corner flash.
- Locked: desaturated silhouette at 45% opacity with bold ink padlock.

### Currency / XP plaque
- Slightly tilted (`-2deg`) rectangular `bg-base` plaque with `outline-standard`, `accent-secondary` tabular numerals, and a bold ink star/lightning glyph.

### Dividers
- `2dp` solid `ink` gutter line separating panels or sections.

### Toasts / feedback
- Snappy `bg-panel-raised` banner (`raised-2`), `outline-heavy`, 4dp left stripe (`positive`, `danger`, or `accent-secondary`), `Zen Kaku Gothic New` 15pt text. Slams in over 160ms with slight overshoot; stays 3s.

## 4. Signature moment
Choose ONE signature moment per product: **Level-Up Panel Slam** (full-screen angled panel slam + halftone speed lines + big skewed impact text + 2-frame screen shake + haptic burst, skippable and gated on reduce-motion). Keep everyday screens snappy and readable.
