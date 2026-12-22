---
trigger: always_on
description: Universal UI rules and the pointer to the active design theme.
---

# Design system

Active theme: graal-classic
Theme files: `.agents/themes/<active theme>/TOKENS.md`, `VISUAL_ELEMENTS.md`, `GUARDRAILS.md`, `SPRITES.md` (if present), and `references/`

## Always
- Before any UI or sprite work, read the active theme's `TOKENS.md`, `VISUAL_ELEMENTS.md`, `GUARDRAILS.md`, and `SPRITES.md` (if present), plus any `references/` images. Use only its tokens and primitives. Never invent colors, fonts, radii, shadows, spacing values, or animation timings.
- Ignore every other folder in `.agents/themes/`.
- Do not change the layout or content of a screen unless asked. The theme provides materials, not layouts.
- Work on one screen at a time. Plan first (tokens used, primitives, one signature moment), check the plan against the theme's guardrails, then build.
- Every control needs rest, pressed, selected, disabled and focus states. Tap targets >= 48dp.
- Text contrast >= 4.5:1. Respect reduce-motion. Check small screens (360dp wide).
- Use real content, labels and empty/error states, never placeholders.
- Avoid generic AI tells: ALL-CAPS tracked eyebrow labels above content, middle-dot meta strings ("A · B · C"), identical rounded card grids with the same soft grey shadow, gradient washes as decoration, a near-black background with one neon accent as a default.
