# GUARDRAILS: Celtic RPG

Keep a tactile Celtic/medieval fantasy atmosphere that is still modern, readable and uncluttered. Applies to any layout.

## 1. Preserving the vibe without clutter
- Material over decoration. The mood comes from surfaces (parchment, stone, metal) and lighting, not piled-on ornaments. If a screen looks busy, remove ornaments before content.
- One surface plane per region: parchment (read) or dark well (focus). Do not nest deeper than parchment -> well -> content.
- Ornament budget per viewport: max 1 heavy frame, max 1 knotwork watermark per panel, max 1 glow/animated element at rest. Everything else is thin frames and flat surfaces.
- Metal is trim, not fill. Large gold areas only for one reward or active-state element.
- Consistent top-left light: highlights on top/left edges, shadows bottom/right.
- Texture at 6-12% opacity; seamless tiles; never under body text at high contrast.
- Generous spacing: panel padding >= 16dp, 12-24dp between groups. Frames eat space, so give content room.
- High-DPI: vector (SVG) frames and 9-slice images at 2x/3x; align 1dp lines to device pixels. No blurry scaled PNG ornaments.
- Performance: prebake textures into a few tiling images, avoid stacked blurred shadows in scrolling lists, cap animated glows.

## 2. Do's and Don'ts
### Do
- Use dark wells behind important numbers and icons so they pop.
- Keep text high contrast: text-on-dark on wells, text-on-parchment on parchment.
- Use semantic colors only for meaning (green good, crimson danger, gold currency/active).
- Use plain, clear labels with real units visible where needed.
- Define pressed, selected, disabled and focus states for every control.
- Use sentence case for UI labels and descriptions.
- Make one element memorable and keep the rest quiet.
### Don't
- Don't put text-gold or thin Garamond on parchment.
- Don't layer texture, gradient, border and glow all on one element.
- Don't use heavy frames on every card or list row; rows use dividers only.
- Don't fill whole screens with a tinted overlay or vibrant gradient.
- Don't use purple/blue neon, glassmorphism, or soft-grey SaaS card shadows.
- Don't use ALL-CAPS tracked eyebrow labels, middle-dot meta strings, or "->" on every link.
- Don't use old-style numerals, tiny italics, or text under 14sp.
- Don't animate ambient decoration (floating embers, shimmering borders).
- Don't use emoji or generic Material/SF icons.
- Don't use pill-shaped buttons or radii above radius-lg.
### Muddy-contrast checks
- Adjacent parchment and well surfaces differ by at least ~35% luminance.
- Bronze-on-parchment borders need the dark bevel-shadow line.
- Disabled states reduce saturation but text stays at least 3:1.
- Review at minimum and maximum brightness.

## 3. Icon and asset direction
- Engraved/emblem icons: bold silhouette with 1-2 interior detail lines. 2dp stroke on a 24dp grid, 2.5dp for 32dp+. No hairline details.
- Silhouette first: identifiable as a solid shape at 24dp. Consistent 1dp rounded joins.
- Lighting from top-left: 1dp gold-highlight edge on top-left strokes, darker bronze bottom-right.
- Colors: gold for key/active, text-on-dark for neutral, bronze-mid for inactive. Semantic color only when the icon carries state.
- Inside dark wells: faint radial highlight behind the icon (gold at 8%) and optional 1dp dark outline. Inside metallic rings: icon at 55-60% of the ring's inner diameter, equal padding.
- Badges: shield, roundel, hex with metal rim, well interior, centered emblem. Rarity changes rim color and glow, not shape language.
- Class crests: single-color gold line art with one accent; knot detail only at 48dp+.
- Portraits: painterly, muted, desaturated to match parchment/bronze, in an arched or roundel frame; one portrait style across the product.
- Production: SVG for frames, icons and knotwork; 9-slice for panel borders; 1x/2x/3x for raster textures. Name assets like `frame-standard`, `icon-sword`, `badge-rare`. Check every asset at 24, 48 and 96dp on well-base, parchment-base and inside a ring.

## 4. Review checklist
1. Any color, font, radius or shadow outside TOKENS.md? Fix it.
2. More than one heavy frame, glow or watermark? Cut to one.
3. Does text meet contrast on its actual background?
4. Tap targets >= 48dp, all states defined?
5. Is the layout the app's own, with the mood coming only from materials?
6. Does it read at a glance on a small phone in sunlight?
