# VISUAL_ELEMENTS: Dark Fantasy RPG

Layout-agnostic primitives only, never full-screen templates. All values reference TOKENS.md.

## 1. Containers and cards

### Ornate obsidian panel
- Fill: `bg-panel` with subtle `surface-noise` (4-6% opacity).
- Border: `frame-ornate` (1dp `border-bronze` + 9-slice `border-gold` corner pieces). Radius `radius-md` (4dp). Elevation `raised-1`.
- Use for hero plates, active quests, and modal dialogs.

### Plain bronze panel (secondary)
- Fill: `bg-panel`, 1dp `border-bronze` (`frame-thin`), no gold corner pieces. Radius `radius-md`.
- Use for secondary lists and grouped settings so heavy gold trim stays reserved for the focal card.

### Arched portrait well
- Recessed `bg-base` interior (`inset-1`) inside an arched metal frame (`border-gold` outer trim, `bronze-dark` inner shadow).
- Holds a painted character portrait (with visible gear milestones) and a centered class crest emblem at the crown or base.

## 2. Interactive controls

### Primary button (ember)
- Rest: `accent-ember` fill, 1dp `border-gold` frame, `radius-md`, `raised-1`, label in `Cinzel` 16pt `text-primary` (min 48dp tall).
- Pressed: translate 1-2dp down, fill darkens to `#A33817`, `inset-1` depth (`300ms` ease-out).
- Selected: recessed `bg-panel-pressed` fill with `frame-active` (`border-gold`) and `text-gold` label.
- Disabled: `bg-panel-pressed` fill, `bronze-dark` border, `text-muted` label (>= 3:1 contrast).
- Focus: 2dp `border-gold` outer outline.
- Destructive: `danger` fill with `bronze-dark` frame and `text-primary` label.

### Icon button
- 48x48dp square (`radius-md`), `bg-panel-raised`, `frame-thin`, engraved bronze-tinted line icon (`border-bronze` at rest, `border-gold` when active/focused).
- Pressed: `bg-panel-pressed` with `inset-1`.

### Text input
- Recessed `bg-base` interior (`inset-1`), 1dp `border-bronze` border, `radius-md`, `Crimson Pro` 16pt `text-primary`.
- Focus: border turns `border-gold`. Error: border turns `danger` with plain-language message below.

### Toggles and chips
- Chip: `radius-sm` (2dp), `bg-panel` fill, `frame-thin`; selected chip switches to `bg-base` with `border-gold` trim and `text-gold` label.
- Toggle: recessed `bg-base` metal track (`border-bronze`) with a square gold-trimmed slider block (`border-gold` when on, `bronze-dark` when off).

## 3. Data and feedback elements

### Metal-trough liquid bar (XP & stats)
- Anatomy: 1dp `border-bronze` metal frame -> `bg-base` trough (`inset-1`) -> 2-stop same-hue liquid fill -> 2dp top inner highlight line (`gold-highlight` at 45% or light variant of the hue).
- Health-orb / ember style for XP (`accent-ember` to `#A33817` with gold top glint); `positive` for completion/health; `mana` for endurance/stamina; `danger` for low/warning.
- Full bar state: border shifts to `border-gold` with a faint gold glow (`0 0 10 rgba(212,169,79,0.35)`).
- Gain animation: weighty `400-450ms` ease-out sweep.

### Class crest & badge frame
- 48-64dp square or shield plaque (`radius-sm`), `bg-base` interior, `border-bronze` (or rarity color for earned badges) rim, engraved bronze/gold emblem centered.
- Locked badge: desaturated `text-muted` at 45% opacity with engraved bronze lock icon.

### Value / XP plaque
- Rectangular `bg-base` plaque (`radius-sm`), 1dp `border-gold` frame, tabular `Cinzel` numerals in `text-gold`.

### Dividers
- `divider`: 1dp `border-bronze` line at 45% with a centered 6-8dp `border-gold` diamond or rune ornament.

### Toasts / feedback
- Raised `bg-panel-raised` plate (`raised-2`), 3dp left semantic edge (`accent-ember`, `positive`, or `danger`), `Crimson Pro` 15pt message, dismissible, subtle low haptic on reward.

## 4. Signature moment
Choose ONE signature moment per product: **Ember Level-Up Ritual** (rising ember particles + gold ring pulse around the class crest emblem + low haptic thud, 380-450ms weighty ease-out, skippable and gated on reduce-motion). Keep all other surfaces calm and restrained.
