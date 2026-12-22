# GUARDRAILS: Pixel RPG

Preserve authentic 16-bit cartridge crispness while keeping everyday mobile logging fast, legible and uncluttered. Applies to any layout.

## 1. Preserving the vibe without clutter
- Crispness over nostalgia noise. Use pixel fonts only for titles, level plates and numbers—never for multi-line body text or lists.
- Ornament budget per viewport: max 1 animated hero sprite (8-frame idle), max 1 highlighted `accent` CTA, max 1 pixel flash/particle burst on reward. Everything else uses flat `bg-panel` surfaces and `bevel-standard`.
- One surface plane per region: `bg-base` canvas -> `bg-panel` container -> `bg-base` recessed slot. Do not nest bevel panels more than 2 levels deep.
- Spacing: stick strictly to 4dp multiples (`4/8/12/16/24/32`), panel padding >= 16dp, tap targets >= 48dp.
- High-DPI & crisp scaling: render sprites at integer scale multiples (`2x`, `3x`) with nearest-neighbor (`imageRendering: pixelated` on web / nearest filtering on native). Never upscale blurry PNGs.
- Performance: avoid per-frame JS loops in scrolling lists; use discrete `steps(4)` transitions and pre-rendered sprite sheets.

## 2. Do's and Don'ts
### Do
- Use hard offset shadows (`0 4 0 #05060D`) and 2dp stepped bevels everywhere.
- Use `IBM Plex Sans` (14-16pt) for all readable body copy, exercise names and form labels.
- Use segmented chunky blocks (10-20) for every progress and stat bar.
- Define rest, pressed, selected, disabled and focus states for every interactive control.
- Respect `prefers-reduced-motion` (freeze 8-frame idle sprite and replace flash/particles with a clean highlight).
### Don't (Ban list)
- No gradients anywhere (linear, radial, or wash).
- No glassmorphism or translucent blur overlays.
- No anti-aliased rounded cards, pill buttons, or radii > 2dp.
- No blurred shadows (`blur > 0`).
- No Material or SF Symbols icons—use pixel glyphs.
- No emoji.
- No generic AI tells: ALL-CAPS tracked eyebrow labels above content, middle-dot meta strings ("A · B · C"), identical rounded card grids with soft grey shadows, gradient washes as decoration, or near-black + single neon defaults.
### Contrast checks
- `text-primary` (#F2F4FF) on `bg-panel` (#1A1F36) and `bg-base` (#0F1220) exceeds 12:1.
- `text-muted` (#8A92B8) on `bg-panel` (#1A1F36) stays >= 4.5:1; never shrink below 14pt.
- Text on `accent` (#3DF2C0) must always use `text-on-accent` (#05060D), never white.

## 3. Icon and asset direction
- Icons: 16x16 or 24x24 pixel-art glyphs on an integer pixel grid with 1px dark (`#05060D`) outlines and clear silhouettes.
- Hero sprites: 32x32 or 48x48 pixel character sprites with an optional 8-frame idle cycle; scale strictly by integer factors with nearest-neighbor rendering.
- Badges: 24x24 pixel emblems inside `bevel-inset` square frames; rarity shifts only the 2dp inner rim color.
- Production: store pixel assets as crisp PNG spritesheets or integer-grid SVGs; verify at 1x, 2x and 3x without anti-aliasing blur.

## 4. Review checklist
1. Any color, font, radius (> 2dp) or blurred shadow outside TOKENS.md? Fix it.
2. Any gradient, glassmorphism, pill button, Material/SF icon or emoji? Remove it.
3. Are all progress bars segmented chunky blocks (no smooth fills)?
4. Is `IBM Plex Sans` >= 14pt used for all body text and `Press Start 2P`/`Silkscreen` >= 12pt only for display/numbers?
5. Are all 5 control states (rest, pressed, selected, disabled, focus) and >= 48dp tap targets implemented?
6. Does the screen read cleanly at 360dp width and respect reduce-motion?
