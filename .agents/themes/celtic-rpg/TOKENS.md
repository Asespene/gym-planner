# TOKENS: Celtic RPG

Single source of truth for color, type, depth. Use only these tokens. Do not invent colors, fonts, radii or shadows. Values are in dp (mobile). Mood: weathered parchment, burnished metal, dark recessed wells. Layout-agnostic.

## 1. Color

### Surfaces (parchment = content plane, well = recessed focus, overlay = tinted state)
| Token | Hex | Role |
|---|---|---|
| parchment-light | #B3AC88 | Top highlight of parchment panels, raised state |
| parchment-base | #9A9372 | Default weathered olive-taupe panel fill |
| parchment-dark | #7C7656 | Panel gradient bottom, pressed-in parchment |
| parchment-grain | #5E5840 @ 8-12% | Noise/stain texture overlay only |
| well-deep | #120E0A | Deepest recess (troughs, slots) |
| well-base | #1E1812 | Default dark inset well, screen background |
| well-raised | #2B231B | Raised surface on dark (sheets, modals) |
| charcoal | #26241F | Neutral dark alt for stone surfaces |
| overlay-navy | #122040 @ 55% | Info / magic / mana tint |
| overlay-crimson | #6E141C @ 55% | Danger / damage / boss tint |
| overlay-forest | #164028 @ 55% | Success / nature / recovery tint |

Overlays tint a region or state. Never use as a full-screen background.

### Metals (always used as a set: highlight, mid, shadow)
| Token | Hex | Role |
|---|---|---|
| gold-highlight | #F0D68A | Specular edge, top-left bevel line, glints |
| gold | #C9A24A | Primary trim, active borders, key icons |
| bronze-mid | #9A6F2E | Default frame/border on inactive elements |
| bronze-dark | #5E4219 | Lower-right bevel, frame shadow side |
| bevel-shadow | #2A1C09 | Outer edge line separating metal from surface |

### Semantic / status
| Token | Hex | Light variant | Role |
|---|---|---|---|
| emerald | #2FA66A | #5FD29A | Health, success, positive delta, completed |
| cyan | #3FB5D6 | #8FDCF0 | Energy, stamina, secondary resource, info |
| crimson | #C23A3A | #E86A6A | Alert, danger, failure, destructive |
| gold-focus | #E8B84A | #F6D57E | Currency, active focus, selected, reward |

Never use semantic colors decoratively. Rarity (if used): common #9A9372, rare #3FB5D6, epic #8E5BD1, legendary #E8B84A.

### Text
| Token | Hex | Use |
|---|---|---|
| text-on-dark | #EADFC4 | Primary text on wells and dark surfaces |
| text-muted-on-dark | #A89C7C | Secondary on dark (never below 14sp) |
| text-on-parchment | #231E12 | Primary text on parchment |
| text-muted-on-parchment | #4A4230 | Secondary text on parchment |
| text-gold | #E8B84A | Titles, currency, active labels on dark only |

Contrast target: body >= 4.5:1, large text/icons >= 3:1. Verify each text/surface pairing with a checker; never put text-gold on parchment.

## 2. Typography

| Role | Family | Fallback | Size/Line | Weight |
|---|---|---|---|---|
| Display / screen title | Cinzel | Georgia, serif | 28/34 | 700 |
| Section title | Cinzel | Georgia, serif | 20/26 | 600 |
| Item / card title | Cinzel | Georgia, serif | 16/22 | 600 |
| Body | EB Garamond | Georgia, serif | 17/24 | 400 |
| Body small | EB Garamond | Georgia, serif | 15/21 | 400 |
| Numeric / stats | Cinzel (lining, tabular) | Georgia | 16-28 | 700 |
| Caption | EB Garamond | Georgia, serif | 14/19 | 500 (italic allowed) |

Rules:
- Cinzel only for titles, names and numbers. Body is always EB Garamond. Max 2 families.
- Minimum body size 15sp. Garamond is delicate; never below 15sp or weight 400.
- Sentence case for labels and buttons. No tracked-out ALL-CAPS eyebrow labels above content. Cinzel's native capitals in a title are fine.
- Numbers use lining + tabular figures (fontVariant: ['lining-nums', 'tabular-nums']). No old-style numerals for stats.
- Paragraph line length under ~60 characters.

### Text shadow
| Surface | Rule |
|---|---|
| On dark / well | 0 1 0 rgba(0,0,0,0.85) plus optional 0 0 6 rgba(0,0,0,0.5) for titles |
| On parchment | Letterpress: 0 1 0 rgba(255,240,200,0.35); no dark blur |
| Gold titles | 0 1 0 #2A1C09, 0 0 4 rgba(232,184,74,0.25) glow, max once per screen |
Keep shadows tight (blur <= 6). Never stack more than two.

## 3. Depth, borders, elevation

### Borders and bevels
| Token | Value |
|---|---|
| frame-thin | 1dp bronze-mid + 1dp inner highlight at 40% gold-highlight |
| frame-standard | 2dp: outer bevel-shadow line, then gold/bronze-mid gradient (highlight top-left to bronze-dark bottom-right) |
| frame-heavy | 3dp, reserved for hero panel, modal, and one signature element per screen |
| divider | 1dp bronze-mid at 70% plus 1dp highlight line below at 15% |

### Radii
| Token | dp | Use |
|---|---|---|
| radius-sm | 2 | Chips, badges, small frames |
| radius-md | 4 | Panels, cards, buttons |
| radius-lg | 8 | Modals, sheets only |
| radius-round | 999 | Circular ring buttons and orbs |
Corners are tight. No pill buttons or large soft radii.

### Elevation
| Level | Use | Shadow |
|---|---|---|
| inset-1 | Wells, slots, troughs | inset 0 2 4 rgba(0,0,0,0.65); inset 0 -1 0 rgba(240,214,138,0.10) |
| inset-2 | Pressed/active state | inset 0 3 6 rgba(0,0,0,0.75) |
| flat | Panels on same plane | 0 1 0 bevel-shadow only |
| raised-1 | Buttons, cards | 0 2 0 bevel-shadow, 0 4 8 rgba(0,0,0,0.45) |
| raised-2 | Modals, sheets | 0 6 0 bevel-shadow, 0 12 24 rgba(0,0,0,0.6) |
Hard, short, dark shadows. No soft grey SaaS shadows. Light source is top-left everywhere.

### Spacing and motion
- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32. Panel inner padding >= 16.
- Minimum tap target 48dp.
- Motion: 150-250ms ease-out for press states; 400-600ms for reward moments. Motion responds to user actions only (press, complete, level, PR). No ambient looping animation. Respect reduce-motion.
