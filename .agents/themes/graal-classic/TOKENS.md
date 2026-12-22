# TOKENS: Graal Classic

Single source of truth for color, type, and depth. Use only these tokens. Do not invent colors, fonts, radii, or shadows. Values are in dp (mobile). Mood: crisp 16-bit SNES / Graal Online Classic overworld RPG — stepped pixel corners, flat 3-band oak signboards, town cobblestone bricks, lush emerald meadows, dark pixel-outlined HUD troughs, pixel-art yin-yang heart orbs, and faceted pixel gralat gems. Zero smooth gradients or anti-aliased SaaS curves. Layout-agnostic.

## 1. Color

### Surfaces (overworld = vibrant backdrop, cobble/oak = readable content plane, hud = dark recessed focus)
| Token | Hex | Role |
|---|---|---|
| meadow-deep | #14471A | Deep hedge/forest overworld screen backdrop |
| meadow-base | #1F6E24 | Classic vibrant overworld grass fill, header band |
| meadow-light | #3BA838 | Sunlit grass pixel highlight, translucent HUD button tint |
| cobble-light | #E4DEC9 | Top 3px stepped bevel of town-cobble panels |
| cobble-base | #D4CCB2 | Default warm cobblestone panel fill for high-contrast reading |
| cobble-dark | #B5AC90 | Bottom 3px stepped bevel, brick mortar ticks, pressed cobble |
| oak-light | #D9B682 | Top 3px stepped highlight of carved oak signboards & buttons |
| oak-base | #BA915A | Default Guild Farm carved oak plank fill |
| oak-dark | #8A6536 | Bottom 3px wood shade, horizontal plank seam, pressed oak |
| hud-deep | #16120E | Deepest recessed HUD trough (bar troughs, portrait wells, inputs) |
| hud-base | #241D17 | Default dark timber/slate HUD panel, bottom dock, active well |
| hud-raised | #332920 | Raised dark modals, sheets, and secondary dark buttons |
| hud-glass-green | #1F6E24 @ 75% | Translucent mobile HUD action button fill |
| overlay-water | #3B7DD8 @ 45% | Info / pond-blue state tint |
| overlay-torch | #F7C948 @ 22% | Warm torchlight / reward region highlight |

Overlays tint a region or state. Never use as a full-screen background.

### Outlines, Wood Trim & Hardware (crisp 16-bit pixel outline + stepped top-left bevel)
| Token | Hex | Role |
|---|---|---|
| pixel-ink | #1A120B | Crisp 2-3dp outer pixel outline on every panel, button, sprite, and bar |
| trim-highlight | #EFE2C2 | Top-left inner stepped pixel highlight on oak, cobble, and buttons |
| trim-oak | #8A6536 | Mid timber frame line, wooden peg pixels, inactive borders |
| trim-shadow | #4A331C | Lower-right dark wood bevel shadow |
| hud-rim | #FFF8EB @ 80% | Crisp ivory inner pixel rim on mobile HUD action buttons |

### Semantic / status (Pixel Gralat Gems & Heart Orbs)
| Token | Hex | Light variant | Role |
|---|---|---|---|
| gralat-green | #28A745 | #5CE076 | Positive, completed workout, streak, health bar fill |
| pond-blue | #3B7DD8 | #79B4FF | Energy, stamina, water/mana secondary resource, info |
| heart-red | #D92B2B | #FF6B6B | Danger, alert, destructive actions, yin-yang heart orb fill |
| gralat-gold | #F7C948 | #FFE68A | Currency, XP, active focus, selected trim, level crests |

Never use semantic colors decoratively. Gralat crystal tiers (5-tone faceted sprites): green (`#5CE076`/`#28A745`/`#1F6E24`/`#14471A`), blue (`#79B4FF`/`#3B7DD8`/`#26569E`/`#1A3A6E`), red (`#FF6B6B`/`#D92B2B`/`#991B1B`/`#5C1111`), gold (`#FFE68A`/`#F7C948`/`#BA915A`/`#8A6536`), black obsidian (`#8C8984`/`#4E4A46`/`#332F2B`/`#211D1A`), purple (`#9B4DCA`).

### Text
| Token | Hex | Use |
|---|---|---|
| text-on-light | #21170E | Primary ink on cobble-light, cobble-base, oak-light, and oak-base |
| text-muted-on-light | #4D3B26 | Secondary ink on cobble-light, cobble-base, and oak-light |
| text-on-dark | #FFF8EB | Primary text on hud-*, meadow-deep, meadow-base, and heart-red badges |
| text-muted-on-dark | #CFC2A8 | Secondary text on hud-* and meadow-deep (never below 14sp) |
| text-gralat-gold | #F7C948 | XP counts, levels, active labels on hud-deep / hud-base only |

Contrast target: body >= 4.5:1, large text/icons >= 3:1. Never place `text-gralat-gold` on cobble or oak; never place `text-muted-on-light` on `oak-dark`.

## 2. Typography

| Role | Family | Fallback | Size/Line | Weight |
|---|---|---|---|---|
| Display / screen title | Silkscreen | monospace | 20/26 | 700 |
| Section title | Silkscreen | monospace | 16/22 | 700 |
| Item / card title | Silkscreen | monospace | 14/20 | 700 |
| Body | IBM Plex Sans | system-ui, sans-serif | 15/22 | 500 |
| Body small | IBM Plex Sans | system-ui, sans-serif | 14/20 | 500 |
| Numeric / stats | Silkscreen (lining, tabular) | monospace | 14-22 | 700 |
| Caption | Silkscreen / IBM Plex Sans | monospace / sans-serif | 12-14/18 | 600 |

Rules:
- `Silkscreen` for all headings, signboard titles, button labels, badges, tabs, and numbers (min 12sp, disable font-smoothing on web for crisp pixel edges). Body copy is `IBM Plex Sans` (`>= 14sp`, weight `>= 500`). Max 2 families.
- Numbers use lining + tabular figures (`fontVariant: ['lining-nums', 'tabular-nums']`).
- Sentence case for body copy. No tracked-out ALL-CAPS sans eyebrow labels above content.

### Text shadow
| Surface | Rule |
|---|---|
| On dark / meadow / red badge | Crisp hard 16-bit drop pixel shadow: `0 2 0 #1A120B` (blur 0) |
| On oak / cobble | Subtle carved pixel highlight: `0 1 0 rgba(239, 226, 194, 0.55)` (blur 0) |
| Gold HUD numerals | `0 2 0 #1A120B` (blur 0) |
Zero blurred text shadows.

## 3. Depth, borders, elevation

### Borders and bevels
| Token | Value |
|---|---|
| frame-thin | 2dp `pixel-ink` outer + 2dp flat top-left inner highlight |
| frame-standard | 2dp `pixel-ink` outer + 3dp stepped inner bevel (`trim-highlight` top/left, `trim-shadow`/`cobble-dark` bottom/right) + corner notch pixels |
| frame-heavy | 3dp `pixel-ink` outer + 2dp `gralat-gold` inner bezel; reserved for one signature segmented XP bar per screen |
| divider | 2dp `pixel-ink` line above 2dp `trim-highlight` at 30% |

### Radii
| Token | dp | Use |
|---|---|---|
| radius-pixel | 0 | All panels, signboards, buttons, tabs, portrait frames, inputs, and bars (use stepped corner pixel notches, NEVER smooth rounded corners) |
| radius-sm | 2 | Compact internal pixel highlights only |
No smooth rounded cards, no pill buttons, no anti-aliased CSS circles for sprites (use integer pixel-grid sprites instead).

### Elevation
| Level | Use | Shadow |
|---|---|---|
| inset-1 | HUD troughs, input wells, recessed slots | `inset 0 3 0 rgba(26, 18, 11, 0.75), inset 3 0 0 rgba(26, 18, 11, 0.45)` |
| inset-2 | Pressed/active recessed state | `inset 0 4 0 rgba(26, 18, 11, 0.90)` |
| flat | Flush panels | `0 2 0 #1A120B` |
| raised-1 | Signboard panels, buttons, HUD squares | `0 4 0 #1A120B` |
| raised-2 | Modals, sheets, bottom dock | `0 6 0 #1A120B` |
Hard stepped integer pixel drop shadows only. Zero blur radius everywhere. Light source is top-left everywhere.

### Spacing and motion
- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32 (4dp pixel-grid multiples). Panel inner padding >= 16.
- Minimum tap target 48dp.
- Motion: snappy 120-160ms step/crisp press compression (`translateY: 3dp`, shadow collapses); 360-450ms stepped segment fill for XP gain. User-action motion only. No ambient looping animation. Respect reduce-motion.
