# TOKENS: Graal Classic

Single source of truth for `.agents/themes/graal-classic/`. Implemented in code at `src/theme/tokens.ts` (design tokens only — sprite grids live in `components/graal/PixelArt.tsx`). Values are in React Native logical `dp`. Visual anchors live in `./references/`.

## 1. Color

### Surfaces
| Semantic Role | Token | Value | Use |
|---|---|---|---|
| surface-backdrop | `meadowDeep` | `#14471A` | Screen scroll backdrop |
| surface-header | `meadowBase` | `#1F6E24` | Top header band |
| surface-header-accent | `meadowLight` | `#3BA838` | Header/grass pixel highlight |
| surface-card-top | `cobbleLight` | `#E4DEC9` | Top/left `3dp` bevel on cobble panels |
| surface-card | `cobbleBase` | `#D4CCB2` | Primary readable card/list fill |
| surface-card-bottom | `cobbleDark` | `#B5AC90` | Bottom/right `3dp` bevel, pressed cobble |
| surface-sign-top | `oakLight` | `#D9B682` | Top/left `3dp` bevel on oak signboards & primary buttons |
| surface-sign | `oakBase` | `#BA915A` | Oak signboard, primary button, cliff trim mid |
| surface-sign-bottom | `oakDark` | `#8A6536` | Bottom/right `3dp` bevel, plank seam, pressed oak |
| surface-hud-deep | `hudDeep` | `#16120E` | Deepest recessed troughs, active tab/button, inputs, portrait well |
| surface-hud | `hudBase` | `#241D17` | Default dark HUD panel, bottom dock, stat chips |
| surface-hud-raised | `hudRaised` | `#332920` | Modals, sheets, secondary dark buttons, inactive tabs |
| surface-hud-action | `hudGlassGreen` | `rgba(31, 110, 36, 0.75)` | Translucent single-color green mobile HUD button fill |
| surface-modal-scrim | `modalScrim` | `rgba(22, 18, 14, 0.80)` | Modal backdrop scrim |
| overlay-info | `overlayWater` | `rgba(59, 125, 216, 0.45)` | Regional info tint (never full-screen) |
| overlay-reward | `overlayTorch` | `rgba(247, 201, 72, 0.22)` | Regional reward tint (never full-screen) |

Translucency rule: flat single-color `rgba()` fills (`hudGlassGreen`, `modalScrim`, `overlayWater`, `overlayTorch`, and alpha trim highlights) are explicitly allowed; multi-stop smooth CSS gradients (`linear-gradient`, `radial-gradient`) are banned.

### Borders & Hardware
| Semantic Role | Token | Value | Use |
|---|---|---|---|
| border-strong | `pixelInk` | `#1A120B` | `2dp`/`3dp` outer pixel outline on all panels, buttons, sprites, bars |
| border-highlight | `trimHighlight` | `#EFE2C2` | Top-left specular highlight (`55%` / `30%` alpha variants allowed) |
| border-muted | `trimOak` | `#8A6536` | Inactive HUD inner borders, trough bottom lip, disabled border |
| border-shadow | `trimShadow` | `#4A331C` | Wood peg pixels, dark wood shadows |
| border-hud-rim | `hudRim` | `rgba(255, 248, 235, 0.80)` | `2dp` inner pixel rim on `HudActionButton` |

### Semantic / Status Colors (4 Core Status Hues)
| Semantic Role | Token | Base | Light | Shade | Deep | Use |
|---|---|---|---|---|---|---|
| status-positive | `gralatGreen` | `#28A745` | `#5CE076` | `#1F6E24` | `#14471A` | Active chip, positive delta, completed orb, Lv. 1–19 crystal |
| status-secondary | `pondBlue` | `#3B7DD8` | `#79B4FF` | `#26569E` | `#1A3A6E` | Info/rest state, workouts crystal, Lv. 20–34 crystal |
| status-focus | `gralatGold` | `#F7C948` | `#FFE68A` | `#C9961A` | `#8C640B` | Focus ring, active/selected trim, title crest, default XP bar, Lv. 35–54 crystal |
| status-danger | `heartRed` | `#D92B2B` | `#FF6B6B` | `#991B1B` | `#5C1111` | Destructive CTA, alert, `+` action button, heart orb, completed badge, Lv. 55–74 crystal |

### Extended Gralat Progression Crystal Tiers (Used Strictly by `PixelGralat` & Leveled `GraalXpBar`)
| Tier | Token | Base | Light | Shade | Deep | Level Range |
|---|---|---|---|---|---|---|
| tier-obsidian | `gralatBlack` | `#4E4A46` | `#8C8984` | `#332F2B` | `#211D1A` | Lv. 75–91 (also obsidian Sets crystal) |
| tier-mythic | `gralatPurple` | `#9B4DCA` | `#C78CF0` | `#6E2F99` | `#431B61` | Lv. 92–100 Rainbow base band (with red/gold/green/blue) |

Level-to-Gralat progression scale (applies only to leveled `GraalXpBar`; unlabeled XP bars default to `gralatGold`):
`1–19` Green -> `20–34` Blue -> `35–54` Gold -> `55–74` Red -> `75–91` Black Obsidian -> `92–100` Rainbow.

### Disabled State
- Disabled controls apply `disabledOpacity: 0.55`, drop raised shadows (`elevation: none`), and use `trimOak` border where applicable.
- Contrast exemption: disabled controls are exempt from the `4.5:1` body contrast threshold per WCAG 2.1, while keeping labels `>= 3:1` where feasible.

### Text & Verified Contrast Pairings
| Token | Hex | Allowed Surfaces | Verified Contrast |
|---|---|---|---|
| `text.onLight` | `#21170E` | `cobbleLight`, `cobbleBase`, `cobbleDark`, `oakLight`, `oakBase` | 5.9:1 – 12.6:1 |
| `text.mutedOnLight` | `#4D3B26` | `cobbleLight`, `cobbleBase`, `oakLight` (never `oakDark`) | 5.3:1 – 7.5:1 |
| `text.onDark` | `#FFF8EB` | `hudDeep`, `hudBase`, `hudRaised`, `meadowDeep`, `meadowBase`, `heartRed` | 4.8:1 – 17.0:1 |
| `text.mutedOnDark` | `#CFC2A8` | `hudDeep`, `hudBase`, `hudRaised`, `meadowDeep` | 5.9:1 – 11.2:1 |
| `text.gralatGold` | `#F7C948` | `hudDeep`, `hudBase`, `hudRaised` only (never light cobble/oak) | 9.0:1 – 11.2:1 |
| `gralatGreenLight` | `#5CE076` | `hudDeep`, `hudBase` | 10.1:1 – 10.7:1 |
| `pondBlueLight` | `#79B4FF` | `hudDeep`, `hudBase` | 8.1:1 – 8.6:1 |
| `heartRedLight` | `#FF6B6B` | `hudDeep`, `hudBase` | 5.8:1 – 6.1:1 |
| `gralatGoldLight` | `#FFE68A` | `hudDeep`, `hudBase` | 13.8:1 – 14.6:1 |

Contrast target: enabled body text `>= 4.5:1`, large text/icons `>= 3:1`.

## 2. Typography

| Role | Family | Fallback | Size/Line (`dp`) | Weight |
|---|---|---|---|---|
| Header crest title (scoped exception) | `Cinzel Decorative` | `Cinzel`, `Georgia`, `serif` | 24/28 | 700 |
| Header crest subtitle (scoped exception) | `Cinzel` | `Georgia`, `serif` | 13/16 | 700 |
| Display / screen title | `Silkscreen` | `Courier New`, `monospace` | 20/26 | 700 |
| Section title | `Silkscreen` | `Courier New`, `monospace` | 16/22 | 700 |
| Item / card / button title | `Silkscreen` | `Courier New`, `monospace` | 14/20 | 700 |
| Body | `IBM Plex Sans` | `System`, `sans-serif` | 15/22 | 500 |
| Body small | `IBM Plex Sans` | `System`, `sans-serif` | 14/20 | 500 |
| Numeric / stats | `Silkscreen` | `Courier New`, `monospace` | 13–18 / 18–24 | 700 |
| Badge / tab caption | `Silkscreen` | `Courier New`, `monospace` | 12/16 | 700 |

Font-family budget:
- **Core UI:** strictly **2 families** (`Silkscreen` for display/controls/stats, `IBM Plex Sans` for body copy).
- **Scoped crest exception:** `Cinzel Decorative` / `Cinzel` is permitted **strictly once per screen** inside `TitleCrestLockup` (matching `./references/title-logo.jpg`) and forbidden in all other components.
- All numeric roles use `fontVariant: ['lining-nums', 'tabular-nums']`.
- Web `Silkscreen` text applies `WebkitFontSmoothing: 'none'`.
- Minimum body size `14dp`, minimum body weight `500`.

### Text Shadow (Zero Blur)
| Surface | Rule |
|---|---|
| Dark / meadow / red badge | `textShadowColor: #1A120B`, offset `{0, 2}`, radius `0` |
| Header crest title (web) | 4-way `1.5px` `#1A120B` outline + `0 3px 0 #1A120B` (native falls back to `{0, 2}` radius `0`) |
| Oak / cobble | `textShadowColor: rgba(239, 226, 194, 0.55)`, offset `{0, 1}`, radius `0` |

## 3. Depth, Borders, Elevation, Spacing & Motion

### Borders
| Token | Width (`dp`) | Use |
|---|---|---|
| `frameThinWidth` | `2` | Badges, compact chips |
| `frameStandardWidth` | `2` | Panels, signboards, buttons, tabs, modals, inputs |
| `frameHeavyWidth` | `3` | Reserved for the ONE signature `GraalXpBar` per screen |
| `bevelWidth` | `3` | Flat top/left highlight and bottom/right shade strips |

### Radii
| Token | Value (`dp`) | Use |
|---|---|---|
| `radii.pixel` | `0` | Every container, button, tab, input, badge, modal, portrait frame, and bar |

Zero smooth `borderRadius` anywhere in this theme (`0dp` everywhere; circular game objects like Yin-Yang Orbs are drawn via integer pixel-grid sprites).

### Elevation (`boxShadow`, Zero Blur — New Architecture / Android 9+ outset, Android 10+ inset)
| Level | Value | Use |
|---|---|---|
| `inset1` | `inset 0px 3px 0px rgba(26, 18, 11, 0.75), inset 3px 0px 0px rgba(26, 18, 11, 0.45)` | Troughs, inputs, pressed buttons |
| `inset2` | `inset 0px 4px 0px rgba(26, 18, 11, 0.90)` | Selected/active controls |
| `flat` | `0px 2px 0px #1A120B` | Flush chips, stat boxes, portrait frames |
| `raised1` | `0px 4px 0px #1A120B` | Panels, oak signboards, primary/HUD buttons |
| `raised2` | `0px 6px 0px #1A120B` | Modals, toasts, bottom tab dock |

Light source: top-left everywhere.

### Spacing (`dp`, 4dp Pixel-Grid Multiples)
`xs: 4`, `sm: 8`, `md: 12`, `lg: 16`, `xl: 24`, `xxl: 32`, `panelPaddingMin: 16`, `tapTargetMin: 48`.

### Motion (`ms`, User-Action Only) & Reduce-Motion Fallbacks
- `pressMs`: `120` (button press slam `translateY: 3dp`, shadow collapses to `inset1`; under `useReducedMotion()`, keep inset/color change with `0ms` displacement).
- `rewardMs`: `380` (modal reveal `scale 0.96 -> 1`, `opacity 0 -> 1`; under `useReducedMotion()`, `duration: 0`, `scale: 1`).
- `barGainMs`: `400` (stepped segment-by-segment fill on `GraalXpBar`; under `useReducedMotion()`, snap immediately to final filled segment count).
