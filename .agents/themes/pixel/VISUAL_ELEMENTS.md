# VISUAL_ELEMENTS: Pixel RPG

Layout-agnostic primitives only, never full-screen templates. All values reference TOKENS.md.

## 1. Containers and cards

### Stepped bevel panel
- Fill: `bg-panel` (or `bg-panel-raised` for modals/sheets).
- Border: `bevel-standard` (2dp `border-dark` outer + 2dp `border-light` inner top-left).
- Radius: `radius-none` (or max `radius-px`). Elevation: `flat` or `raised-1` (`0 4 0 #05060D`).
- Use for primary content blocks, quests, and character frames.

### Recessed pixel slot
- Fill: `bg-panel-pressed` or `bg-base`.
- Border: `bevel-inset`. Radius: `radius-none`.
- Role: holds hero sprites (32x32 or 48x48 nearest-neighbor), item icons, or numeric readouts.

### List rows inside a panel
- Rows sit inside a single `bg-panel` container separated by `divider` lines, never individual floating cards.

## 2. Interactive controls

### Primary button
- Rest: `accent` fill, `bevel-standard` (with `#8AFCE0` top-left inner edge), `raised-1` (`0 4 0 #05060D`), label in `text-on-accent` (min 48dp tall).
- Pressed: translate 4dp down, shadow drops to `none`, fill shifts to `#22B890`.
- Selected: `focus-gold` inner 2dp border and `bg-panel-raised` fill with `focus-gold` label.
- Disabled: `bg-panel-pressed` fill, `border-dark` outline only, `text-muted` label at >= 3:1 contrast.
- Focus: 2dp outer `focus-gold` stepped outline.
- Destructive: `danger` fill with `text-primary` label and `border-dark` shadow.

### Selected / active state
- Recessed into `bg-panel-pressed` with a crisp 2dp `accent` or `focus-gold` inner border and an optional 8x8 pixel cursor arrow on the left. Use one selected treatment consistently.

### Icon button
- 48x48dp square (`radius-none`), `bg-panel-raised`, `bevel-standard`, `raised-1`. Centered 16x16 or 24x24 pixel glyph.
- Pressed: translate 2dp down, shadow removed. Focus: 2dp `focus-gold` outline.

### Text input
- Recessed `bg-base` interior, `bevel-inset`, `IBM Plex Sans` 16pt `text-primary`.
- Focus: inner border switches to `accent`. Error: inner border switches to `danger` with plain-language message below.

### Toggles and chips
- Chip: `radius-none`, 2dp `border-dark` + 2dp `border-light` frame, `bg-panel-pressed`; active chip fills with `accent` (`text-on-accent`) or `focus-gold` outline.
- Toggle: chunky rectangular pixel switch track (`bg-base`, 2dp `border-dark`) with a square pixel block thumb that snaps in `steps(4)`.

## 3. Data and feedback elements

### Segmented progress / stat bar
- Anatomy: 2dp `border-dark` outer frame -> `bg-base` trough -> 10 to 20 chunky discrete pixel blocks separated by 2dp `bg-base` gaps. No smooth gradients.
- Fill colors by meaning: `accent` (XP/positive), `secondary` (stamina/mana), `danger` (low/warning), `focus-gold` (milestone/full).
- Gain animation: newly earned blocks flash `#F2F4FF` for 80ms, then settle to their semantic color in `steps(4)`.
- Value readout sits beside the bar in `Press Start 2P` tabular numerals.

### Sprite / badge frame
- 48x48dp or 64x64dp square (`radius-none`), `bg-base` interior, `bevel-inset`, with crisp nearest-neighbor sprite or 24x24 pixel badge glyph centered.
- Locked badge: monochrome `text-muted` silhouette at 50% opacity with a tiny pixel lock glyph.

### Currency / value plaque
- Rectangular `bg-base` plaque with 2dp `border-dark` frame, `focus-gold` pixel numerals, and a 16x16 pixel coin or star glyph.

### Dividers
- 2dp `border-dark` line with a 2dp `border-light` highlight below; optional 8x8 pixel diamond centered.

### Toasts / feedback
- Raised `bg-panel-raised` banner (`raised-2`), 4dp left semantic stripe (`accent`, `danger`, or `focus-gold`), plain-language `IBM Plex Sans` text. Enters in `steps(4)` over 160ms; stays 3s.

## 4. Signature moment
Choose ONE signature moment per product: **Level-Up Cartridge Flash** (a brief white screen flash + stepped pixel text banner + square pixel particles bursting from the hero sprite, gated on reduce-motion). Keep all other interactions crisp and quiet.
