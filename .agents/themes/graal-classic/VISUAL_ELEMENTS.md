# VISUAL_ELEMENTS: Graal Classic

Concrete, layout-agnostic 16-bit pixel primitives referencing `TOKENS.md` (`src/theme/tokens.ts`) and anchored to `./references/`. Every layer stack is ordered outer -> inner -> content.

## 1. Containers and Surfaces

### `CobblePanel` (primary readable content plane — `./references/overworld-hud.jpg`)
- **Layers:**
  1. Outer box: `cobbleBase`, `borderWidth: 2` (`pixelInk`), `borderRadius: 0`, `elevation: raised1`, `padding: 16`.
  2. Stepped bevel strips (absolute): `3dp` top & left (`cobbleLight`); `3dp` bottom & right (`cobbleDark`).
  3. Corner notch pixels (absolute): four `4×4dp` `pixelInk` squares at all 4 corners.
  4. Content: `text.onLight` and `text.mutedOnLight`.

### `OakSignboard` (featured timber banner — `./references/guild-farm-signs.jpg`)
- **Layers:**
  1. Outer box: `oakBase`, `borderWidth: 2` (`pixelInk`), `borderRadius: 0`, `elevation: raised1`.
  2. Wood bevel bands: `3dp` top & left (`oakLight`), `3dp` bottom & right (`oakDark`), `2dp` centered horizontal plank seam (`oakDark` at `35%`).
  3. Corner wood pegs (max 1 pegged board per screen): four `4×4dp` `trimShadow` squares with `1dp` `trimHighlight` top border, inset `6dp`.
  4. Content: `text.onLight` with `textShadows.onLight`.

### `HudTrough` (recessed dark focus well)
- **Layers:**
  1. Outer box: `hudDeep` or `hudBase`, `borderWidth: 2` (`pixelInk`), `borderRadius: 0`, `elevation: inset1`.
  2. Bottom catchlight lip: `2dp` bottom strip in `trimOak` at `70%`.
  3. Active state: `borderColor: gralatGold`, `elevation: inset2`.

### `CliffTrimBar` (`./references/overworld-hud.jpg`)
- Full-width `10dp` stepped bar separating `meadowBase` header from `meadowDeep` body: `2dp` `pixelInk` top/bottom border enclosing `3dp` `oakLight`, `4dp` `oakBase`, `3dp` `oakDark`.

### `ListRow` (inside `CobblePanel` with `padding: 0`)
- `minHeight: 72dp`, horizontal flex (`gap: 12dp`, `paddingHorizontal: 12dp`, `paddingVertical: 12dp`), separated by `2dp` `pixelInk` horizontal seams (never individual heavy frames).
- **States:** Rest = transparent over `cobbleBase`; Pressed = `cobbleDark` + `translateY: 2dp`; Focus = `cobbleLight` + `2dp` `gralatGold` focus ring; Disabled = `opacity: 0.55`.

### `Modal` (confirmation / dialog card)
- Backdrop: full-bleed `modalScrim`.
- Card (`maxWidth: 380dp`, `padding: 24dp`): `hudRaised`, `borderWidth: 2` (`pixelInk`), `borderRadius: 0`, `elevation: raised2`, `3dp` top bevel strip (`oakBase`), `Silkscreen` title (`text.onDark`), `IBM Plex Sans` body (`text.mutedOnDark`), and 2 `OakButton` actions. Under `useReducedMotion()`, reveal snaps with `duration: 0`.

## 2. Interactive Controls & State Tables

### `OakButton` (`minHeight: 48dp`, `borderRadius: 0`, `borderWidth: 2` `pixelInk`)
| State | Fill | Top/Bottom `3dp` Bevels | Shadow & Offset | Label Color |
|---|---|---|---|---|
| Primary (rest) | `oakBase` | `oakLight` / `oakDark` | `raised1`, `0dp` | `text.onLight` |
| Secondary (rest) | `hudRaised` | `trimOak` / `hudDeep` | `raised1`, `0dp` | `text.onDark` |
| Destructive (rest) | `heartRed` | `heartRedLight` / `redShade` | `raised1`, `0dp` | `text.onDark` |
| Pressed | `oakDark` (primary) / `hudDeep` (sec) / `redShade` (destr) | Hidden | `inset1`, `translateY: 3dp` | Unchanged |
| Selected | `hudDeep` | Hidden (`borderColor: gralatGold`) | `inset2`, `0dp` | `text.gralatGold` |
| Disabled | Same as rest (`opacity: 0.55`) | Hidden (`borderColor: trimOak`) | None | Same as rest |
| Focus | Same as current state | Unchanged | `0 0 0 2px gralatGold` | Unchanged |

### `HudActionButton` (`48×48dp` mobile HUD square — `./references/overworld-hud.jpg`, `./references/guild-farm-signs.jpg`)
- **Layers:** Outer `48×48dp` box (`borderWidth: 2` `pixelInk`, `padding: 2`) -> inner `borderWidth: 2` rim (`hudRim`, or `gralatGold` on `dark` tone) -> centered `PixelIcon` (`pixelSize: 2`) or `Silkscreen` initials.
- **Tones:** `green` (`hudGlassGreen`), `red` (`heartRed`), `dark` (`hudBase`), `blue` (`pondBlue`).

| State | Outer Fill | Inner Rim | Shadow & Offset |
|---|---|---|---|
| Rest | Tone fill | `hudRim` (`gralatGold` on `dark`) | `raised1`, `0dp` |
| Pressed | `hudDeep` | Unchanged | `inset2`, `translateY: 3dp` |
| Selected | `hudDeep` (`borderColor: gralatGold`) | `gralatGold` | `inset2`, `0dp` |
| Disabled | Tone fill (`opacity: 0.55`) | `trimOak` | None |
| Focus | Unchanged | Unchanged | `0 0 0 2px gralatGold` |

### `GraalTabBar` & Dock Tabs (`app/(tabs)/_layout.tsx`)
- **Dock:** Full-width `hudBase`, `borderTopWidth: 2` (`pixelInk`), `3dp` top highlight strip (`oakBase`), `elevation: raised2`, bottom inset via `useSafeAreaInsets()`.
- **Tab item (`minHeight: 56dp`, `borderRadius: 0`):**

| State | Fill | Border | Shadow | Icon & Label (`Silkscreen` 12dp) |
|---|---|---|---|---|
| Rest | `hudRaised` | `2dp` `pixelInk`, top `trimOak` | `flat` | `text.mutedOnDark` |
| Active (selected) | `hudDeep` | `2dp` `gralatGold` | `inset2` | `text.gralatGold` |
| Pressed | `hudDeep` | `2dp` `pixelInk` | `inset1`, `translateY: 2dp` | `text.mutedOnDark` |
| Disabled | `hudBase` (`opacity: 0.55`) | `2dp` `trimOak` | None | `text.mutedOnDark` |
| Focus | Unchanged | Unchanged | `0 0 0 2px gralatGold` | Unchanged |

### `TextInput` (inside `HudTrough` `deep`, `minHeight: 48dp`)
| State | Border | Text / Placeholder | Shadow |
|---|---|---|---|
| Rest | `2dp` `pixelInk` | `text.onDark` / `text.mutedOnDark` | `inset1` |
| Focus | `2dp` `gralatGold` | `text.onDark` | `inset1` |
| Error | `2dp` `heartRed` + plain helper text | `text.onDark` | `inset1` |
| Disabled | `2dp` `trimOak` (`opacity: 0.55`) | `text.mutedOnDark` | `inset1` |

### `TitleCrestLockup` (max 1 per screen — `./references/title-logo.jpg`)
- Top row: `Cinzel Decorative` `24dp` title in `gralatGold` with `textShadows.crestTitle` and `7×7` `PixelStarGlint` (`pixelSize: 2`) at top-right.
- Bottom row: two `2dp` `pixelInk` horizontal rules flanking `Cinzel` `13dp` `text.onDark` subtitle.

## 3. Data, Sprites & Feedback Elements

### `PixelSprite` Primitives (`components/graal/PixelArt.tsx`, integer `pixelSize` in `{1, 2, 3}`)
- **Accessibility rule:** Decorative sprites set `accessibilityElementsHidden` / `importantForAccessibility="no-hide-descendants"`; standalone meaningful sprites pass `accessibilityLabel` (setting `accessible={true}`).
- **`PixelYinYangOrb` (`12×12` — `./references/overworld-hud.jpg`):** Swirled orb with `pixelInk` outline and `2×2` shine pixels (`heart`, `completed`, `water`, `empty`).
- **`PixelGralat` (`14×14` — `./references/gralat-crystals-closeup.png`, `./references/gralat-black.jpg`, `./references/gralat-rainbow.png`):** Tilted diagonal crystal prism + upper-right spur with 5-tone faceting (`W`/`L`/`B`/`S`/`D`) and internal `pixelInk` creases (`green`, `blue`, `gold`, `red`, `black`, `rainbow`).
- **`PixelIcon` (`9×9`–`10×10`):** `shield`, `person`, `sword`, `trophy`, `moon`, `calendar`, `plus`, `search`, `close`, `chevron`, `play`.

### `StatusChip` / `LevelPlate`
- **`StatusChip`:** `hudBase`, `2dp` `pixelInk` border, `borderRadius: 0`, `elevation: flat`, leading `PixelGralat` (`pixelSize: 1` or `2`) + semantic light label (`gralatGreenLight`, `gralatGold`, `pondBlueLight`, `heartRedLight`).
- **`LevelPlate`:** `heartRed`, `2dp` `pixelInk` border, `borderRadius: 0`, `Silkscreen` `12dp` `text.onDark` tabular numerals.

### `PixelPortraitFrame`
- `64×64dp` (hero) or `48×48dp` (row) `hudBase`/`hudDeep` square (`borderRadius: 0`, `2dp` `gralatGold` when active else `pixelInk`, `elevation: flat`), anchored at bottom edge by overlapping `LevelPlate`.

### `GraalDivider`
- `2dp` `pixelInk` top line + `2dp` `trimHighlight30` bottom line, optionally centered with a `10×10dp` `pixelInk` square containing a `6×6dp` `gralatGold` pixel core.

### `Toast` (feedback banner)
- Raised `cobbleBase` or `hudRaised` box (`borderWidth: 2` `pixelInk`, `borderRadius: 0`, `elevation: raised2`), `6dp` semantic left stripe (`gralatGreen`, `heartRed`, `gralatGold`), plain-language copy (`IBM Plex Sans` `15dp`), stays 3s, dismissible (`>= 48dp` close target).

## 4. Signature Moment
**`GraalXpBar` (16-Segment Level-Scaled Pixel XP Bar):** The sole `frameHeavyWidth` (`3dp` `pixelInk`) element per screen.
- **Layers:** Left `36×36dp` tier-rimmed `hudBase` gem holder (`14×14` `PixelGralat`, `pixelSize: 2`) -> right `3dp` `pixelInk` outer frame -> `2dp` tier inner bezel -> `2dp` padded `hudDeep` trough (`18dp` tall) -> 16 discrete `flex: 1` segments with `2dp` gaps and `4dp` top shine strips.
- **Scale:** Automatically transitions across `1–9` Green, `10–19` Blue, `20–29` Gold (also default when no level is provided), `30–39` Red, `40–59` Black Obsidian, `60+` Rainbow prism segments.
- **Motion:** Steps segment-by-segment over `400ms`, or snaps immediately under `useReducedMotion()`.
