# TOKENS: Dark Fantasy RPG

Single source of truth for color, type, depth. Use only these tokens. Do not invent colors, fonts, radii or shadows. Values are in dp (mobile). Mood: obsidian stone, tarnished bronze, burnished gold, hearth ember. Layout-agnostic.

## 1. Color

### Surfaces
| Token | Hex | Role |
|---|---|---|
| bg-base | #0C0A0B | Deep obsidian screen canvas and metal bar troughs |
| bg-panel | #17130F | Default dark stone/wood panel surface |
| bg-panel-raised | #221C16 | Elevated modal, sheet, or active plate (derived lighter step) |
| bg-panel-pressed | #110E0B | Pressed-in recess or slot interior (derived darker step) |
| surface-noise | #EDE3CF @ 4-6% | Subtle stone/parchment grain overlay only |

### Metals
| Token | Hex | Role |
|---|---|---|
| border-bronze | #8A6A3B | Default thin panel borders and engraved icon tint |
| border-gold | #D4A94F | Ornate 9-slice corner pieces, active borders, level plates |
| bronze-dark | #4E3B20 | Shadow side of bevels and inactive trim (derived darker step) |
| gold-highlight | #F0D28B | Top inner specular glint on bars and frames (derived lighter step) |

### Semantic / Status
| Token | Hex | Light / Dark variant | Role |
|---|---|---|---|
| positive | #3B8C5E | #5EB382 (light) / #24593B (dark) | Health, success, completed quest, recovery |
| mana | #4F7BD9 | #7FA3EC (light) / #3254A0 (dark) | Secondary resource, endurance/stamina, info |
| accent-ember | #E0572B | #F2835E (light) / #A33817 (dark) | Primary action, XP ember fill, danger/alert when paired with warning label |
| danger | #B8332A | #E0572B (light) / #7A1E18 (dark) | Destructive action, error state, critical warning (derived crimson-ember) |
| currency-gold | #D4A94F | #F0D28B (light) / #8A6A3B (dark) | Active focus, selected state, currency, reward |

Never use semantic colors decoratively. Rarity (if used): common #9A8C73, rare #4F7BD9, epic #9A66C2, legendary #D4A94F.

### Text
| Token | Hex | Use |
|---|---|---|
| text-primary | #EDE3CF | Primary parchment-cream text on bg-base and bg-panel |
| text-muted | #9A8C73 | Secondary metadata and inactive labels (never below 15sp) |
| text-gold | #D4A94F | Titles, level plates, and reward values on dark surfaces only |

Contrast target: body >= 4.5:1, large text/icons >= 3:1. Verify all pairings on `#17130F` and `#0C0A0B`.

## 2. Typography

| Role | Family | Fallback | Size/Line | Weight |
|---|---|---|---|---|
| Display / screen title | Cinzel | Cormorant SC, Georgia, serif | 28/34 | 700 |
| Section title | Cinzel | Cormorant SC, Georgia, serif | 20/26 | 600 |
| Level plate / stat name | Cormorant SC | Cinzel, Georgia, serif | 16/22 | 700 |
| Body | Crimson Pro | Georgia, serif | 17/24 | 400 |
| Body small | Crimson Pro | Georgia, serif | 15/21 | 500 |
| Numeric / stats | Cinzel (lining, tabular) | Georgia, serif | 16-28/22-34 | 700 |

Rules:
- Max 2 families: display (`Cinzel` or `Cormorant SC`) for titles, level plates and stat names; body (`Crimson Pro`) 15-17pt for all prose, labels and lists.
- Minimum body size 15pt. Never render Crimson Pro below 15pt.
- Numbers use lining + tabular figures (`fontVariant: ['lining-nums', 'tabular-nums']`).
- Sentence case for UI copy and buttons. No tracked-out ALL-CAPS eyebrow labels above content.

### Text shadow
| Surface | Rule |
|---|---|
| Titles on dark | `0 1 0 rgba(0,0,0,0.9)` plus optional `0 0 6 rgba(0,0,0,0.5)` |
| Gold level plates | `0 1 0 #0C0A0B` plus subtle `0 0 4 rgba(212,169,79,0.25)` |
| Body copy | None or tight `0 1 0 rgba(0,0,0,0.75)` |

## 3. Depth, borders, elevation

### Borders and bevels
| Token | Value |
|---|---|
| frame-thin | 1dp `border-bronze` |
| frame-ornate | 1dp `border-bronze` + 9-slice `border-gold` corner pieces (10dp L-brackets) |
| frame-active | 1.5dp `border-gold` + faint inner `gold-highlight` top edge at 20% |
| divider | 1dp `border-bronze` at 45% with centered 6dp `border-gold` diamond or rune |

### Radii
| Token | dp | Use |
|---|---|---|
| radius-none | 0 | Metal troughs, inner fill bars |
| radius-sm | 2 | Chips, level plates, small badges |
| radius-md | 4 | Panels, cards, buttons, modals (hard max 4dp; arched portrait top excepted) |

Corners are tight (max 4dp). Never use pill buttons or soft large radii.

### Elevation
| Level | Use | Shadow |
|---|---|---|
| inset-1 | Bar troughs, inputs, portrait well | `inset 0 2 4 rgba(0,0,0,0.75)` |
| flat | Nested cards on same plane | `0 1 0 #0C0A0B` |
| raised-1 | Panels, primary buttons | `0 4 10 rgba(0,0,0,0.55)` |
| raised-2 | Modals, sheets, level-up overlay | `0 10 24 rgba(0,0,0,0.75)` |

Light source is top-left everywhere.

### Spacing and motion
- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32. Panel inner padding >= 16dp.
- Minimum tap target: 48dp.
- Motion: slow, weighty ease-out (`300-450ms`, `cubic-bezier(0.22, 1, 0.36, 1)`). User-action motion only (no ambient looping particles at rest). Level-up = rising ember particles + gold ring pulse around class emblem + low haptic thud. Respect reduce-motion.
