# TOKENS: Pixel RPG

Single source of truth for color, type, depth. Use only these tokens. Do not invent colors, fonts, radii or shadows. Values are in dp (mobile). Mood: crisp 16-bit cartridge UI, stepped pixel bevels, hard drop shadows, nearest-neighbor sprites. Layout-agnostic.

## 1. Color

### Surfaces
| Token | Hex | Role |
|---|---|---|
| bg-base | #0F1220 | Deep midnight screen background, recessed troughs |
| bg-panel | #1A1F36 | Default panel and card surface |
| bg-panel-raised | #242B4A | Raised interactive surface, modals, active panels (derived lighter step) |
| bg-panel-pressed | #121628 | Pressed-in panel or slot interior (derived darker step) |

### Borders and Bevels
| Token | Hex | Role |
|---|---|---|
| border-dark | #05060D | 2px outer frame outline and hard offset shadow |
| border-light | #3A4270 | 2px inner top-left highlight bevel |
| border-highlight | #58639E | Focus or raised top-left specular bevel (derived lighter step) |

### Semantic / Status
| Token | Hex | Dark / Light variant | Role |
|---|---|---|---|
| accent | #3DF2C0 | #22B890 (dark) / #8AFCE0 (light) | Positive, HP/XP gain, primary CTA, completed |
| secondary | #5C7CFA | #3A56C4 (dark) / #91A7FF (light) | Secondary resource, info, mana/stamina (derived from indigo base) |
| danger | #FF4D6D | #C92A48 (dark) / #FF8FA3 (light) | Alert, failure, destructive action, low HP |
| focus-gold | #FFD166 | #C99A2E (dark) / #FFE8A3 (light) | Currency, active focus, selected trim, level-up |

Never use semantic colors decoratively.

### Text
| Token | Hex | Use |
|---|---|---|
| text-primary | #F2F4FF | Primary text on bg-base and bg-panel |
| text-muted | #8A92B8 | Secondary labels and metadata (never below 14sp) |
| text-on-accent | #05060D | High-contrast dark ink on accent or focus-gold fills |

Contrast target: body >= 4.5:1, large text/icons >= 3:1. Verify every pairing before shipping.

## 2. Typography

| Role | Family | Fallback | Size/Line | Weight |
|---|---|---|---|---|
| Display / screen title | Press Start 2P | Silkscreen, monospace | 20/28 | 400 |
| Section title | Silkscreen | Press Start 2P, monospace | 16/22 | 700 |
| Level plate / stat number | Press Start 2P | Silkscreen, monospace | 12-20/18-26 | 400 |
| Body | IBM Plex Sans | system-ui, sans-serif | 16/22 | 400 |
| Body small | IBM Plex Sans | system-ui, sans-serif | 14/20 | 500 |
| Caption / label | IBM Plex Sans | system-ui, sans-serif | 14/18 | 600 |

Rules:
- Max 2 families: pixel display (`Press Start 2P` or `Silkscreen`) for headings, numbers and level plates only (minimum 12pt); `IBM Plex Sans` 14-16pt for all body and UI labels.
- Numbers use lining + tabular figures (`fontVariant: ['lining-nums', 'tabular-nums']`).
- Sentence case for body copy and buttons. Never use tracked-out ALL-CAPS eyebrow labels above content.

### Text shadow
| Surface | Rule |
|---|---|
| Pixel headings on dark | Hard 2px drop shadow: `0 2 0 #05060D` (zero blur) |
| Body text | None (keep crisp and readable) |
| Text on accent fills | None |

## 3. Depth, borders, elevation

### Borders and bevels
| Token | Value |
|---|---|
| bevel-standard | 2dp outer `border-dark` + 2dp inner top-left `border-light` (stepped pixel bevel) |
| bevel-focus | 2dp outer `border-dark` + 2dp inner `accent` or `focus-gold` |
| bevel-inset | 2dp outer `border-dark` + 2dp inner top-left `border-dark` and bottom-right `border-light` |
| divider | 2dp solid `border-dark` + 2dp `border-light` below |

### Radii
| Token | dp | Use |
|---|---|---|
| radius-none | 0 | Default panels, bars, sprites, buttons |
| radius-px | 2 | Max radius allowed (notched corners only) |
Never exceed 2dp radius. No rounded cards or pill buttons.

### Elevation
| Level | Use | Shadow |
|---|---|---|
| inset-1 | Troughs, inputs, sprite slots | Inner `border-dark` top/left lip, zero blur |
| flat | Nested panels on same plane | `0 2 0 #05060D` |
| raised-1 | Buttons, primary panels | `0 4 0 #05060D` (hard offset only, zero blur) |
| raised-2 | Modals, level-up banners | `0 6 0 #05060D` (hard offset only, zero blur) |

Light source is strictly top-left. Zero blurred shadows anywhere.

### Spacing and motion
- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32 (4dp pixel grid). Panel inner padding >= 16dp.
- Minimum tap target: 48dp.
- Motion: step-based timing (`steps(4)`), 120-200ms for press/selection; 80ms white block flash on bar gain; 8-frame sprite idle for hero portrait (paused when reduce-motion is enabled); level-up = brief screen flash + pixel text + pixel particles. Respect reduce-motion.
