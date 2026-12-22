# VISUAL_ELEMENTS: Graal Classic

Layout-agnostic 16-bit pixel primitives inspired by Graal Online Classic. Zero smooth gradients or anti-aliased vector curves — all shapes use crisp stepped pixel bevels and integer pixel-grid sprites. Reference `TOKENS.md`.

## 1. Containers and cards

### Carved oak signboard (featured timber banner)
- Fill: flat 3-band pixel wood shading (`oak-light` 3dp top strip, `oak-base` center with subtle horizontal `oak-dark` plank seam, `oak-dark` 3dp bottom strip).
- Detail: `frame-standard` (`radius-pixel: 0`, `2dp` `pixel-ink` outline, 4 stepped corner pixel pegs). Elevation `raised-1`.
- Text: `text-on-light` with carved highlight.

### Town cobblestone panel (primary readable content plane)
- Fill: solid `cobble-base` (`#D4CCB2`) with 3dp `cobble-light` top/left inner pixel bevel, 3dp `cobble-dark` bottom/right bevel, and subtle stepped brick-seam notches along the top/bottom rim.
- Border: `2dp` `pixel-ink` outer outline, `radius-pixel: 0`. Elevation `raised-1`.
- Text: `text-on-light` and `text-muted-on-light` (contrast > 6.3:1).

### Dark HUD trough (focus recess)
- Fill: `hud-deep` (`#16120E`) or `hud-base` (`#241D17`), `radius-pixel: 0`, `2dp` `pixel-ink` outer border, `inset-1` stepped inner shadow, `2dp` `trim-oak` inner bottom lip.

### Overworld meadow backdrop
- Fill: solid `meadow-deep` (`#14471A`) screen canvas with a `meadow-base` (`#1F6E24`) header strip separated by a stepped oak/stone trim bar.

## 2. Interactive controls

### Oak pixel button (primary)
- Rest: flat 3-band oak fill (`oak-light` 3dp top, `oak-base` center, `oak-dark` 3dp bottom), `2dp` `pixel-ink` outline, `radius-pixel: 0`, `raised-1` (`0 4 0 #1A120B`), `Silkscreen` 14sp `text-on-light`.
- Pressed: translates `3dp` down, shadow collapses to `inset-1`, fill shifts to `oak-dark`.
- Disabled: 55% opacity, `cobble-dark` fill.
- Destructive: flat 3-band `heart-red` fill (`heart-red` light top bevel, `heart-red` body, `pixel-ink` outline, `text-on-dark`).

### Recessed active state (selected / toggled)
- Control recesses into `hud-deep` (`inset-2`) with `2dp` `gralat-gold` inner border + `2dp` `pixel-ink` outer outline and `text-gralat-gold` label.

### Pixel HUD action button (icon button)
- `48dp` stepped pixel square (`radius-pixel: 0`), modeled on Graal mobile action buttons (`chat`, `sword`, `bow`, `glove`): `hud-glass-green` fill, `2dp` `pixel-ink` outer outline, `2dp` crisp ivory `hud-rim` inner border, `raised-1`, centered pixel-grid icon.

### Text input
- Recessed `hud-deep` trough (`inset-1`), `2dp` `pixel-ink` outer border + `2dp` `trim-oak` inner border, `IBM Plex Sans` 15-16sp in `text-on-dark`. Focus turns inner border `gralat-gold`; error turns `heart-red`.

## 3. Data and feedback elements

### Pixel Yin-Yang Heart Orb (12x12 integer pixel sprite)
- Authentic 16-bit swirled crimson/ivory (`heart`), emerald/ivory (`completed`), pond-blue/ivory (`water`), or dark-recessed (`empty`) pixel sprite with `pixel-ink` outline and 2x2 ivory shine pixels. Used for streaks and weekly schedule days.

### Pixel Gralat Gem (9x11 integer pixel sprite)
- Faceted 16-bit diamond pixel sprite (`gralat-green`, `pond-blue`, `heart-red`, `gralat-gold`) with `pixel-ink` outline and top-left specular pixel cluster. Used for stats, status chips, and XP crest.

### Segmented 16-bit Pixel XP Bar
- Anatomy: `3dp` `pixel-ink` outer frame -> `2dp` `gralat-gold` inner bezel -> `hud-deep` trough -> 14-16 discrete chunky pixel segments (`gralat-gold` body + `3dp` `gralat-gold` light top shine strip, separated by `2dp` `hud-deep` vertical gaps).
- Flanked on the left by a stepped pixel `PixelGralat` gem crest.

### Pixel Portrait Frame & Level Plate
- Stepped `64-68dp` `hud-deep` portrait frame (`radius-pixel: 0`, `2dp` `gralat-gold` inner rim + `2dp` `pixel-ink` outer outline) with overlapping `heart-red` pixel level plate (`Lv.X`).

### Dividers
- `2dp` `pixel-ink` horizontal seam + `2dp` highlight below, optionally centered with a `PixelGralat` diamond.

## 4. Signature moment
**The Segmented 16-bit Gralat XP HUD Bar:** the single `frame-heavy` (`3dp` `pixel-ink` + `2dp` `gralat-gold`) element per viewport, rendering chunky discrete gold pixel blocks with a crisp top shine band and a flanking `PixelGralat` gem crest. All other surfaces stay at `frame-thin` or `frame-standard`.
