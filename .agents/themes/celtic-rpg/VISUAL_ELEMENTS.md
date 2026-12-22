# VISUAL_ELEMENTS: Celtic RPG

Layout-agnostic primitives. They do not define screens, navigation or page structure. All values reference TOKENS.md.

## 1. Containers and cards

### Parchment panel (content plane)
- Fill: vertical gradient parchment-light to parchment-base to parchment-dark (max 12% luminance change).
- Texture: parchment-grain noise/stain overlay at 8-12%; edges slightly darker (vignette 6-10%).
- Border: frame-standard. Radius radius-md. Elevation flat or raised-1.
- Text: text-on-parchment with letterpress shadow.
- Use for readable content: descriptions, lists, journals, details.

### Stone slab (alt surface)
- Fill: charcoal with 6-8% cool grain, 1dp highlight line at top edge (rgba(255,255,255,0.06)).
- Border: frame-thin in bronze-mid. Use when a screen already has a lot of parchment.

### Dark inset well (focus recess)
- Fill: well-base; deeper areas well-deep. Elevation inset-1.
- Border: 1dp bevel-shadow outer, 1dp inner highlight at 10% gold-highlight on the bottom edge (light catches the lip).
- Role: make foreground content pop (numbers, icons, bars, items). A well sits inside a panel, never floating alone on a well background.

### Tinted overlay region
- overlay-navy / crimson / forest at 55% over a well or parchment, with a 1dp border of the same hue at 70%.
- Role: communicates state (magic, danger, recovery). Max one tinted region per viewport.

### Knotwork watermark
- Celtic interlace as single-line SVG, 1.5dp stroke, gold-highlight at 4-8% opacity (on dark) or text-on-parchment at 5-7% (on parchment).
- Placement: panel corners, behind headers, or as a divider ornament. Never behind body text lines.
- One watermark per panel at most. Patterns must not tile in a visible grid.

## 2. Interactive controls

### Raised button (primary)
- Rest: parchment or bronze gradient, frame-standard, raised-1, label in Cinzel 16 with letterpress shadow.
- Pressed: translate 1-2dp down, shadow drops to inset-1, fill darkens to parchment-dark.
- Disabled: 50% saturation, no gold in the border, text-muted.
- Destructive: crimson-tinted fill with bronze-dark frame.

### Recessed active state (selected/toggled)
- Control becomes a dark well (inset-2) with a gold trim line (1-2dp) and gold-focus label: pressed into the surface and lit from within.
- Use one selected treatment across the whole app.

### Circular ring icon button
- 44-56dp circle, radius-round. Outer ring: metallic gradient (gold-highlight, gold, bronze-dark) 3dp. Inner: well-base with inset-1. Icon centered in gold or text-on-dark.
- Pressed: ring dims to bronze-mid, inner goes to inset-2. Focus: gold-focus 2dp outer glow at 40%.
- Badge dot (count/alert): 10-14dp crimson with 1dp bevel-shadow ring.

### Text input
- Recessed well (inset-1), 1dp bronze-mid frame, text-on-dark in EB Garamond 17. Focus: frame turns gold with a faint gold inner glow. Error: crimson frame plus a plain-language message.

### Toggles and chips
- Chip: radius-sm, parchment-base or well-base fill, frame-thin; active chip uses the recessed active state.
- Toggle: recessed trough with a metallic knob; on = gold knob and emerald inner tint.

## 3. Data and feedback elements

### Ornate progress / stat bar
- Anatomy: metal frame (frame-standard, 2dp) -> well-deep trough (inset-1) -> fill -> optional gloss line (1dp white at 15% on top of fill) -> end caps.
- Fill colors by meaning: emerald (health/positive), cyan (energy/secondary), crimson (danger/low), gold-focus (XP/reward). Fill is a 2-stop gradient of the same hue (light variant on top).
- Frame ends may carry small knot caps (12-16dp). Do not stretch ornaments with bar width.
- Value text in Cinzel numerals, text-on-dark with shadow, outside the bar or centered with enough contrast.
- Gain animation: fill sweeps 600-900ms plus a brief glint. Full bar: soft gold glow. Bars start visibly filled, never empty.
- Variants: thin (8dp) secondary, standard (14dp) primary, heavy (20dp) with end caps for hero use only.

### Item / badge frame
- Square or hex, 48-72dp. Metal rim (rarity-colored for rarity), well interior with inset-1 and a soft vignette.
- Icon sits on a subtle radial highlight (gold at 8%) so it reads against the dark.
- Quantity: bottom-right plaque in Cinzel numerals. Locked: desaturated, 50% opacity, small bronze padlock.

### Currency / value chip
- Small rectangular plaque, radius-sm, well-base, gold-focus numerals, small gold coin glyph. Not pill-shaped.

### Dividers
- Line divider per tokens, optional center ornament: 12-16dp diamond or tiny knot, gold at 60%. Use only when whitespace is not enough.

### Toasts / feedback
- Small raised panel in parchment or well-raised, left edge accent in a semantic color, plain-language text. Stays 3s, dismissible, haptic on success/danger.

## 4. Signature moment
Choose ONE signature visual per product (for example the XP bar glinting at full, or a ring button igniting). Spend frame-heavy and the strongest glow only there. Everything else stays at frame-thin or frame-standard.
