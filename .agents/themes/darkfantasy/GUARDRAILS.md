# GUARDRAILS: Dark Fantasy RPG

Maintain a rich, atmospheric dark-fantasy tone without visual clutter or unreadable low-contrast text. Applies to any layout.

## 1. Preserving the vibe without clutter
- Restraint creates weight. Let obsidian surfaces, bronze lines, and sparse gold accents carry the mood.
- Ornament budget per viewport: max 2 ornate 9-slice corner frames, max 1 glowing full bar or active ember CTA, max 1 diamond/rune divider per section. List rows use plain `1px` bronze dividers only.
- One surface plane per region: `bg-base` canvas -> `bg-panel` plate -> `bg-base` recessed trough/well. Never stack 3+ nested bordered cards.
- Noise texture stays subtle (4-6% opacity) and never interferes with body text legibility.
- Generous spacing: `4/8/12/16/24/32` scale, panel padding >= 16dp, tap targets >= 48dp.
- High-DPI & performance: use vector SVGs for crests, runes and engraved icons; prebake noise tiles; avoid heavy stacked blur shadows inside scrolling lists.

## 2. Do's and Don'ts
### Do
- Reserve `accent-ember` (#E0572B) for the single primary action per screen and XP liquid fills.
- Keep `Crimson Pro` body text >= 15pt in `text-primary` (#EDE3CF) or `text-muted` (#9A8C73).
- Use `Cinzel` tabular numerals for all stats, levels, sets, and weights.
- Define rest, pressed, selected, disabled and focus states for every control.
- Respect `prefers-reduced-motion` (replace ember particles/ring pulse with a clean gold border highlight).
### Don't (Ban list)
- No neon colors or high-saturation glows.
- No bright white cards or light-mode panels.
- No pill buttons or radii > 4dp (arched portrait top excepted).
- No flat Material icons or generic stock icon packs.
- No emoji anywhere in UI chrome or labels.
- No purple-blue AI gradients or glassmorphism.
- No generic AI tells: ALL-CAPS tracked eyebrow labels above content, middle-dot meta strings ("A · B · C"), identical rounded card grids with soft grey shadows, gradient washes as decoration, or near-black + single neon defaults.
### Contrast checks
- `text-primary` (#EDE3CF) on `bg-panel` (#17130F) exceeds 13:1.
- `text-muted` (#9A8C73) on `bg-panel` (#17130F) meets >= 5:1; never use below 15pt.
- Disabled labels remain >= 3:1 contrast.

## 3. Icon and asset direction
- Engraved line icons: 2dp stroke on a 24dp grid, tinted in `border-bronze` (#8A6A3B) at rest and `border-gold` (#D4A94F) when active.
- Class crests: single-color gold engraved emblems per training class, crisp at 24dp and 48dp.
- Hero portraits: muted painterly illustrations inside an arched gold-trimmed frame, evolving visible gear at major level milestones.
- Production: SVG for icons, crests, corner brackets and dividers; 2x/3x WebP/PNG for painted portraits and seamless 4-6% noise texture.

## 4. Review checklist
1. Any color, font, radius (> 4dp) or shadow outside TOKENS.md? Fix it.
2. Anything from the ban list (white cards, pill buttons, neon, emoji, flat Material icons, purple-blue gradients)? Remove it.
3. Are ornate gold corners and ember accents limited to the ornament budget?
4. Is `Crimson Pro` >= 15pt with >= 4.5:1 contrast on its actual background?
5. Are all 5 control states and >= 48dp tap targets present, and is reduce-motion respected?
6. Does it read clearly at 360dp phone width without crowding?
