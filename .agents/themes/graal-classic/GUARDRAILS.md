# GUARDRAILS: Graal Classic

Deliver unmistakable 16-bit Graal Online Classic pixel-art craft while keeping text effortless to read on a 360dp mobile phone.

## 1. Preserving the vibe without clutter
- Crisp stepped pixel geometry over noisy wallpaper. Never tile grass or busy brick textures behind body copy — convey the overworld through flat stepped color bands, `2dp` `pixel-ink` outlines, stepped pixel corners, and handcrafted pixel-grid sprites.
- One surface plane per region: `cobble-base`/`oak-base` (read) or `hud-base`/`hud-deep` (focus). Never nest deeper than backdrop -> panel -> recessed well -> content.
- Ornament budget per viewport: max 1 `frame-heavy` element (the segmented XP bar), max 1 pegged oak signboard header, max 1 gem divider per section break. List rows use simple `2dp` `pixel-ink` seams.
- Flat stepped shading only: zero CSS `linear-gradient` blurs, zero soft drop shadows, zero `borderRadius` curves on cards/buttons/sprites (use integer pixel-grid sprites for circular shapes like Yin-Yang Heart Orbs!).
- Consistent top-left light source: `trim-highlight` on top/left pixel bevels, `trim-shadow` and hard `0 4 0 #1A120B` shadows on bottom/right.
- High-DPI crispness: render all pixel sprites at integer `2dp`/`3dp` pixel scales; turn off font-smoothing on pixel display text on web.

## 2. Do's and Don'ts
### Do
- Use handcrafted integer pixel-grid sprites (`PixelYinYangOrb`, `PixelGralat`, `PixelIcon`) instead of smooth vector icon packs (`Ionicons`/Material/SF).
- Use flat 3-band pixel shading (`highlight` / `base` / `shade`) and hard `0 4 0 #1A120B` pixel shadows.
- Keep body copy in readable `IBM Plex Sans` (`>= 14sp`, weight `>= 500`) on solid `cobble-base` (`#D4CCB2`) or `hud-deep` (`#16120E`).
- Define rest, pressed, selected, disabled, and focus states for every control with `>= 48dp` tap targets.

### Don't
- Don't use smooth linear gradients, blurred shadows, glassmorphism, rounded SaaS cards, or pill buttons.
- Don't use smooth vector `Ionicons` on themed Graal screens — use `PixelIcon` / `PixelSprite`.
- Don't put `text-gralat-gold` on `cobble-*` or `oak-*` surfaces.
- Don't use `Silkscreen` for multi-line body paragraphs.
- Don't use ALL-CAPS tracked sans eyebrow labels, middle-dot meta strings (`"A · B · C"`), or ambient looping animations.

### Contrast checks
- `text-on-light` (`#21170E`) on `cobble-base` (`#D4CCB2`) ~10.6:1; on `oak-base` (`#BA915A`) ~5.9:1.
- `text-muted-on-light` (`#4D3B26`) on `cobble-base` (`#D4CCB2`) ~6.3:1.
- `text-on-dark` (`#FFF8EB`) on `hud-base` (`#241D17`) ~15.2:1; on `meadow-deep` (`#14471A`) ~10.0:1.
- `text-gralat-gold` (`#F7C948`) on `hud-deep` (`#16120E`) ~11.2:1.

## 3. Icon and asset direction
- Every icon and game motif (`shield`, `person`, `sword`, `trophy`, `moon`, `calendar`, `plus`, `search`, `close`, `chevron`, `YinYangOrb`, `GralatGem`) is rendered as an integer pixel grid (`9x9` to `12x12`) with crisp `pixel-ink` outlines and top-left specular pixels.
- Zero anti-aliased scaling or blurred raster borders.

## 4. Review checklist
1. Any color, font, radius, gradient, or blurred shadow outside `TOKENS.md`? Fix it.
2. Any smooth vector `Ionicons` left on the screen? Replace with pixel sprites.
3. More than one `frame-heavy` element or ambient animation? Cut to one (and zero ambient loops).
4. Every text/surface pairing >= 4.5:1 (and zero gold text on light oak/cobble)?
5. Tap targets >= 48dp with all 5 states defined?
6. Crisp, unmistakable 16-bit Graal Online Classic feel and clean readability at 360dp wide?
