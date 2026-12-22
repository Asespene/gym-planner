---
name: themed-ui
description: Builds or restyles app screens and components using the project's active design theme. Use for new screens, restyling, panels, buttons, bars, badges and icons. Don't use for business logic or backend work.
---

# Themed UI

## Steps
1. Read the active theme named in `.agents/rules/design-system.md`, then its `TOKENS.md`, `VISUAL_ELEMENTS.md` and `GUARDRAILS.md`.
2. Put all tokens in one theme file in the app code. Components import from it; no hardcoded values.
3. Write a short plan: tokens used, which primitives go where, and the one signature moment. Review it against GUARDRAILS.md and revise anything that reads as a generic default.
4. Build ONE screen. Keep its existing layout and content unless told otherwise.
5. Add rest, pressed, selected, disabled, focus, empty and error states.
6. Run the review checklist in GUARDRAILS.md and fix every failure before finishing.
