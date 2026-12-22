# Theme Template

Every theme in `.agents/themes/<theme-name>/` must contain these three files (exact filenames) plus an optional `references/` folder:

1. **`TOKENS.md`** — Single source of truth for exact values.
   - Must define semantic roles (`surface`, `border`, `semantic/status`, `text`) with exact hex/rgba values and verified contrast targets (`>= 4.5:1` body, `>= 3:1` large text/icons).
   - Must include font families (max 2, plus optional display-crest exception if explicitly scoped), type scale, spacing scale (`dp`), radii (`dp`), shadows/elevation (`boxShadow`), and motion timings (`ms`).
   - Avoid vague mood prose where exact values belong.

2. **`VISUAL_ELEMENTS.md`** — Concrete, layout-agnostic primitives referencing `TOKENS.md`.
   - Specify exact pixel/dp measurements, border construction, layer stack order (outer -> inner -> content), and icon/sprite style for containers, interactive controls (rest/pressed/selected/disabled/focus), data elements, and the **one signature moment**.
   - Never hardcode screen layouts or navigation structures here.

3. **`GUARDRAILS.md`** — Theme-specific bans, contrast checks, asset rules, and an objective **pass/fail review checklist**.
   - Every checklist item must be concretely verifiable (e.g., `"No borderRadius above 2dp on cards or buttons"` — never vague advice like `"keep it feeling classic"`).

4. **`references/` (recommended)** — Real UI screenshots, sprites, or visual anchor images for this theme. The `themed-ui` skill inspects these before planning or building.
