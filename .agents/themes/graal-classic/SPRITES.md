# SPRITES: Graal Classic

How every pixel sprite is stored, validated and rendered. Reference `TOKENS.md` for colors.

## 1. Format
- A sprite is a `readonly string[]` grid: one character per pixel, every row the same length.
- Each sprite has a `palette: Record<string, string>` mapping characters to theme tokens from `src/theme/tokens.ts`. Palettes never contain raw hex values.
- `.` (or space) is transparent. `K` is always `pixelInk`.
- Sprites may be any size from 7x7 to 14x14. Icons are 10 wide, gems and orbs may be larger. Do not resize or redraw an existing sprite just to normalize it.
- Lighting is top-left: highlight pixels on top/left edges, shade pixels on bottom/right, an outline on every sprite.
- Every sprite has a name, a WxH size and a default accessibility label.

## 2. Storage
- All grids and palettes live in one data file: `components/graal/pixelSprites.ts`. No grid is defined inside a component or a screen.
- Registry shape: `SPRITES[name] = { rows, palette, label }`. Variants (gem color, orb tone) are keyed palettes over a shared grid.
- Existing names stay: `shield`, `person`, `sword`, `trophy`, `moon`, `calendar`, `plus`, `search`, `close`, `chevron`, `play`, `yinYang`, `gralat`, `rainbowGralat`, `starGlint`.

## 3. Renderer
- One `PixelSprite` component draws every sprite. `PixelIcon`, `PixelGralat`, `PixelYinYangOrb` and `PixelStarGlint` are thin wrappers that look up a sprite and pass it in. Their props and names do not change.
- Pixels are drawn at an integer `pixelSize` (2 or 3). No fractional sizes, no anti-aliasing, no scaling transforms.
- Meaningful sprites expose `accessible`, `accessibilityRole="image"` and an `accessibilityLabel`. Decorative sprites hide from screen readers (`accessibilityElementsHidden`, `importantForAccessibility="no-hide-descendants"`).
- Every wrapper, including `PixelStarGlint`, forwards `accessibilityLabel`.
- Interactive sprites sit centered inside a control with a tap target of at least 48dp.

## 4. Adding or changing a sprite
0. Before creating a sprite, check `components/graal/pixelSprites.ts` for an existing one with the same purpose. Reuse it, or ask before duplicating.
1. Draw it as a grid in `pixelSprites.ts` using this format. Never import an icon library.
2. Colors come from existing tokens. If a color is missing, stop and propose a token.
3. After creating or changing a sprite, run `npm run check:sprites` and `npm run preview:sprites -- <name>` to write `.agents/previews/<name>.png`. Tell the user the exact file path and **stop**. Do not use the sprite on a screen until the user approves it.
4. Reference it by name from the screen only after approval (and optionally run `npm run export:sprites` to refresh the standalone lossless PNGs in `.agents/themes/graal-classic/sprites/`).

## 5. Validation
A script (`npm run check:sprites` or a test) must confirm that:
- All rows in a grid have equal length.
- Every character used in a grid exists in its palette (or is transparent).
- Every palette value is a token from `src/theme/tokens.ts`.
- Every sprite has a label.
Run it after any sprite change and paste the output in the final report.
