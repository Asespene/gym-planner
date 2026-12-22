# GUARDRAILS: Manga Action RPG

Deliver kinetic shonen manga energy without sacrificing scanability, tap accuracy or eye comfort. Applies to any layout.

## 1. Preserving the vibe without clutter
- Bold ink hierarchy over visual chaos. Strong 2-3dp `ink` outlines, crisp contrast, and one primary accent carry the page—don't plaster speed lines behind every paragraph.
- Ornament budget per viewport: max 1 halftone/speed-line backdrop region (4-7% opacity), max 1 skewed impact headline, max 1 `accent-primary` CTA, and zero ambient looping shakes.
- One surface plane per region: `bg-base` gutter -> `bg-panel` ink-outlined panel -> `bg-panel-pressed` bar trough/input. Never stack 3+ nested ink frames.
- Spacing: `4/8/12/16/24/32` scale, panel padding >= 16dp, tap targets >= 48dp.
- High-DPI & performance: vector SVGs for cel-shaded icons, clipped corners and halftone tiles; avoid per-frame JS shake loops outside the 2-frame level-up burst.

## 2. Do's and Don'ts
### Do
- Use `2-3dp` solid `ink` (#05050A) outlines and hard offset shadows (`4 4 0 #05050A`) on panels and buttons.
- Keep `Zen Kaku Gothic New` (14-16pt) un-skewed for all body copy, exercise names and form inputs.
- Pair every slanted stat bar with a clear `E` to `S` comic rank badge.
- Define rest, pressed, selected, disabled and focus states for every control.
- Respect `prefers-reduced-motion` (disable screen shake, overshoot and panel slam; keep crisp opacity state changes).
### Don't (Ban list)
- No soft pastel cards or low-contrast washes.
- No thin 1px outlines on panels or buttons (always 2-3dp solid `ink`).
- No blurred shadows (`blur > 0`).
- No generic stock icon packs (Material/SF)—use bold thick-stroke slightly tilted icons.
- No symmetrical generic template dashboards; vary panel emphasis on summary screens while preserving app layout intent.
- No emoji.
- No generic AI tells: ALL-CAPS tracked eyebrow labels above content, middle-dot meta strings ("A · B · C"), identical rounded card grids with soft grey shadows, gradient washes as decoration, or near-black + single neon defaults.
### Contrast checks
- `text-primary` (#FFFFFF) on `bg-panel` (#1B1D27) exceeds 15:1.
- `text-muted` (#A3A7B8) on `bg-panel` (#1B1D27) meets >= 6:1; never shrink below 14pt.
- Any text on `accent-secondary` (#FFD23F) or `cool` (#2EC4FF) must use `text-on-bright` (#05050A), never white.

## 3. Icon and asset direction
- Icons: bold thick-stroke (`2.5-3dp` on 24dp grid) custom glyphs, slightly tilted (`-3deg` to `-5deg`) with solid `ink` backing so they read like comic stamps.
- Hero busts: cel-shaded anime-style portrait with bold `ink` outer linework and one signature color per class (`accent-primary`, `cool`, or `accent-secondary`).
- Rank badges: angular comic plaques (`E`, `D`, `C`, `B`, `A`, `S`) with 2dp `ink` outline and hard 2dp shadow.
- Production: SVG for icons, speed lines, halftone patterns and badges; 2x/3x WebP/PNG for cel-shaded hero busts.

## 4. Review checklist
1. Any color, font, radius (> 6dp) or blurred shadow outside TOKENS.md? Fix it.
2. Any thin 1px panel border, soft pastel card, stock icon pack, or emoji? Replace/remove it.
3. Are body text and inputs un-skewed `Zen Kaku Gothic New` >= 14pt with >= 4.5:1 contrast?
4. Do all slanted stat bars include `E`-`S` rank badges and tabular numerals?
5. Are all 5 control states and >= 48dp tap targets implemented, and is reduce-motion respected?
6. Does it stay crisp and readable at 360dp phone width without crowding?
