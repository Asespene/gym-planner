# TOKENS: Manga Action RPG

Single source of truth for color, type, depth. Use only these tokens. Do not invent colors, fonts, radii or shadows. Values are in dp (mobile). Mood: high-contrast shonen ink panels, bold diagonal energy, halftone print texture, explosive impact. Layout-agnostic.

## 1. Color

### Surfaces
| Token | Hex | Role |
|---|---|---|
| bg-base | #0E0F14 | Deep charcoal-ink screen canvas and panel gutters |
| bg-panel | #1B1D27 | Default manga panel fill |
| bg-panel-raised | #262938 | Elevated panel, modal, active callout (derived lighter step) |
| bg-panel-pressed | #12131B | Pressed-in button or recessed bar trough (derived darker step) |
| halftone-tint | #FFFFFF @ 4-7% | Subtle halftone dot or speed-line background pattern only |

### Ink and Accents
| Token | Hex | Role |
|---|---|---|
| ink | #05050A | 2-3dp solid panel/button outlines and hard offset shadows |
| accent-primary | #FF3B5C | Primary impact CTA, critical hit, high-energy fill |
| accent-secondary | #FFD23F | Focus, currency, level-up flash, S-rank badges |
| cool | #2EC4FF | Secondary resource, stamina/mana, info highlights |

### Semantic / Status
| Token | Hex | Light / Dark variant | Role |
|---|---|---|---|
| positive | #2EE59D | #78F2C1 (light) / #1B9E6A (dark) | Completed quest, PR gain, positive delta (derived high-contrast mint) |
| cool | #2EC4FF | #7CDEFF (light) / #1488B8 (dark) | Secondary resource, endurance/info, active state |
| danger | #FF3B5C | #FF7A91 (light) / #C41F3D (dark) | Alert, destructive action, failure, boss warning |
| focus-yellow | #FFD23F | #FFE58A (light) / #C49A14 (dark) | Currency, selected highlight, rank badge, XP reward |

Never use semantic colors decoratively.

### Text
| Token | Hex | Use |
|---|---|---|
| text-primary | #FFFFFF | Primary text on bg-base and bg-panel |
| text-muted | #A3A7B8 | Secondary labels and metadata (never below 14sp) |
| text-on-bright | #05050A | High-contrast ink text on `accent-secondary` (#FFD23F) or `cool` fills |

Contrast target: body >= 4.5:1, large display/icons >= 3:1. Verify every pairing before shipping.

## 2. Typography

| Role | Family | Fallback | Size/Line | Weight |
|---|---|---|---|---|
| Impact / display title | Bangers | Anton, Dela Gothic One, sans-serif | 28-40/32-44 | 800 (skew up to -6deg) |
| Section title | Anton | Dela Gothic One, sans-serif | 20/24 | 800 |
| Stat number / rank | Dela Gothic One | Anton, sans-serif | 16-28/20-32 | 800 |
| Body | Zen Kaku Gothic New | system-ui, sans-serif | 16/22 | 500 |
| Body small | Zen Kaku Gothic New | system-ui, sans-serif | 14/20 | 500 |
| Label / caption | Zen Kaku Gothic New | system-ui, sans-serif | 14/18 | 700 |

Rules:
- Max 2 families: impact display (`Bangers`, `Anton`, or `Dela Gothic One` — pick one per product) for titles, stat numbers and impact text (skew up to `-6deg` allowed); `Zen Kaku Gothic New` 14-16pt for all body and UI labels.
- Numbers use lining + tabular figures (`fontVariant: ['lining-nums', 'tabular-nums']`).
- Sentence case for body copy and controls; never use tracked-out ALL-CAPS eyebrow labels above content.

### Text shadow
| Surface | Rule |
|---|---|
| Impact titles on dark | Hard offset ink shadow: `2 2 0 #05050A` (zero blur) |
| Impact text on bright | None or tight `1 1 0 #05050A` outline |
| Body text | None |

## 3. Depth, borders, elevation

### Borders and outlines
| Token | Value |
|---|---|
| outline-standard | 2dp solid `ink` (#05050A) on all panels, bars and chips |
| outline-heavy | 3dp solid `ink` (#05050A) on hero panels, primary CTAs and modals |
| outline-focus | 2dp `accent-secondary` (#FFD23F) outside the `ink` outline |
| divider | 2dp solid `ink` (#05050A) |

### Radii
| Token | dp | Use |
|---|---|---|
| radius-none | 0 | Sharp manga panels, angled/clipped corner containers, slanted bars |
| radius-sm | 2 | Chips, rank badges |
| radius-md | 6 | Max radius allowed on standard buttons and modals |

Key panels may use angled/clipped corners (`clip-path` polygon on web or chamfered SVG frame on native). Never exceed 6dp radius.

### Elevation
| Level | Use | Shadow |
|---|---|---|
| inset-1 | Inputs, bar troughs | Inner `2dp` `ink` top-left border, zero blur |
| flat | Gutter-aligned panels | `2 2 0 #05050A` |
| raised-1 | Buttons, primary panels | `4 4 0 #05050A` (hard ink offset, zero blur) |
| raised-2 | Modals, level-up panel slam | `6 6 0 #05050A` (hard ink offset, zero blur) |

Zero blurred shadows anywhere.

### Spacing and motion
- Spacing scale: 4 / 8 / 12 / 16 / 24 / 32. Panel inner padding >= 16dp.
- Minimum tap target: 48dp.
- Motion: snappy `120-200ms` with slight overshoot (`cubic-bezier(0.34, 1.56, 0.64, 1)`). Level-up = full-screen panel slam, speed lines, big impact text, 2-frame screen shake, haptic burst. Respect reduce-motion (disable shake/slam and use crisp opacity transition).
