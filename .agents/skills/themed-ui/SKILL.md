---
name: themed-ui
description: Builds or restyles app screens and components using the project's active design theme. Use for new screens, restyling, panels, buttons, bars, badges and icons. Don't use for business logic or backend work.
---

# Themed UI

## Definition
- **Signature moment:** A single memorable visual detail that only the active theme would produce (for example, a specific metal/pixel frame, sprite cluster, surface treatment, or user-triggered reward animation on the screen's primary element).

## Stop Condition
- If a required token, state color, or primitive does not exist in the active theme's `TOKENS.md` or `VISUAL_ELEMENTS.md`, **stop and ask the user** (or propose an explicit addition to those files first). Never invent a hex value, font, radius, shadow, spacing value, or timing inline.

## Steps
1. **Load the active theme & visual anchors first:** Read `Active theme:` in `.agents/rules/design-system.md`, then read `.agents/themes/<active theme>/TOKENS.md`, `VISUAL_ELEMENTS.md`, `GUARDRAILS.md`, and `SPRITES.md` (if present). Inspect every image in `.agents/themes/<active theme>/references/` (if present) **before** writing the plan.
2. **Maintain one tokens module:** Put all active theme design tokens in `src/theme/tokens.ts` (exporting a single `tokens` object mirroring `TOKENS.md`; keep sprite matrices/components in `components/` rather than mixing them into `tokens.ts`). All themed components and screens import from `src/theme/tokens.ts`; never create a separate tokens file per screen.
3. **Write a fixed-format plan before coding:** Output the plan in this exact structure and check it against `GUARDRAILS.md`. **Do not write any code until the plan is written:**
   - **Tokens used:** exact surface, border, text, semantic, type, radius, elevation, spacing, and motion tokens from `TOKENS.md`.
   - **Primitives and placement:** which primitives from `VISUAL_ELEMENTS.md` go in each region of the screen.
   - **Signature moment:** the single signature visual element and where it sits.
   - **Generic defaults rejected:** specific generic patterns avoided for this screen.
   - If the screen needs an icon or sprite that isn't in `components/graal/pixelSprites.ts`, follow `.agents/themes/graal-classic/SPRITES.md` section 4 first. Don't build the screen until the sprite is approved.
4. **Build ONE screen at a time:** Keep its existing layout, navigation, and content unless explicitly asked to change them. Reuse existing themed primitives under `components/` whenever available.
5. **Implement all states:** Cover rest, pressed, selected, disabled, and focus states on every interactive control (`>= 48dp`), plus loading, empty, and error states for the screen, respecting `useReducedMotion()`.
6. **Run automated checks on the edited screen + active theme components:**
   - **Grep audit** (scoped to the edited screen files and the active theme's `components/<theme>/` folder, excluding `src/theme/tokens.ts` so un-migrated legacy screens don't trip the audit; once all screens are migrated, run app-wide): check for raw hex codes (`#[0-9A-Fa-f]{3,8}\b`), raw font family strings, hardcoded non-zero `borderRadius`, legacy `shadow*`/`pointerEvents` props, and banned vector icon packs (`@expo/vector-icons`/`Ionicons`). Any hit is a failure — fix it.
   - **TypeScript check:** run `npx tsc --noEmit` and confirm 0 errors.
7. **Visual & guardrail verification (Playwright workflow):**
   - For new UI concepts or component variants before modifying a production screen, build the prototype in `app/dev/preview.tsx` (accessible in `__DEV__` without auth) with `testID="preview-card-<slug>"` wrappers.
   - Run `npm run preview:ui` (or `npm run preview:ui -- --route <path> --name <slug>`) to launch Expo Web in headless Playwright Chromium at `360dp` width, verify `0` horizontal overflow and `0` runtime errors, and save PNG previews into `.agents/previews/`.
   - Inspect the captured PNGs in `.agents/previews/` and confirm every Pass/Fail item in `GUARDRAILS.md` before finishing. **Never claim a visual check passed if you did not inspect the captured screenshot.**
