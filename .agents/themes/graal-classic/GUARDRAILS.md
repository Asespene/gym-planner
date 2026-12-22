# GUARDRAILS: Graal Classic

Concrete constraints and objective pass/fail verification checks for `.agents/themes/graal-classic/`.

## 1. Ornament & Surface Budget
- **Max 1 `frameHeavyWidth` (`3dp`) element per screen** (reserved for `GraalXpBar`).
- **Max 1 `TitleCrestLockup` or pegged `OakSignboard` per screen.**
- **Max 1 `GraalDivider` gem knot per major section break.** List rows use `2dp` `pixelInk` seams only.
- **Max nesting depth:** `meadowDeep` backdrop -> `CobblePanel` / `HudTrough` -> content.
- **Zero ambient looping animations** (motion only on user action or mount-time XP fill; zero infinite timers/loops).

## 2. Graal-Classic Ban List
- **No non-zero `borderRadius`:** every container, button, tab, modal, badge, input, and bar must use `tokens.radii.pixel` (`0`).
- **No multi-stop smooth gradients:** zero `linear-gradient` or `radial-gradient` strings. Flat single-color `rgba()` translucency (`hudGlassGreen`, `modalScrim`, `overlayWater`, `overlayTorch`, alpha highlights) is allowed.
- **No blurred shadows:** every `boxShadow` blur value and `textShadowRadius` must be `0`.
- **No vector icon packs (`@expo/vector-icons`, `Ionicons`, Material, SF Symbols)** in themed screens or components — use `components/graal/PixelArt.tsx`.
- **No fractional sprite scales:** `pixelSize` must be an integer in `{1, 2, 3}`.
- **No `Cinzel Decorative` / `Cinzel` outside `TitleCrestLockup`** (max 1 per screen); core UI uses strictly `Silkscreen` + `IBM Plex Sans`.
- **No `text.gralatGold` on `cobble-*` or `oak-*`**, and **no `text.mutedOnLight` on `oakDark`**.
- **No `Silkscreen` on multi-line paragraphs** (`IBM Plex Sans >= 14dp`, weight `>= 500`).
- **No ALL-CAPS tracked sans eyebrow labels**, **no middle-dot meta strings (`"A · B · C"`)**, **no pill buttons**, and **no tiled grass bitmaps behind text**.

## 3. Pass/Fail Review Checklist (Scoped to Edited Screen + `components/graal/`)
Every check must **PASS** before finishing a screen. Run grep checks against the screen's edited files and `components/graal/` (not legacy un-migrated screens still on the old theme).

1. **[ ] Zero raw hex colors:** `grep -rnE "#[0-9A-Fa-f]{3,8}\b" <edited-files> components/graal/` returns **0 hits**.
2. **[ ] Zero raw font families:** `grep -rnE "fontFamily:\s*['\"]" <edited-files> components/graal/` returns **0 hits**.
3. **[ ] Zero non-zero radii, legacy shadows, or Android `elevation`:** `grep -rnE "borderRadius:\s*[1-9]|shadow(Color|Offset|Opacity|Radius)|pointerEvents" <edited-files> components/graal/` returns **0 hits**.
4. **[ ] Zero vector icon packs:** `grep -rnE "@expo/vector-icons|Ionicons" <edited-files> components/graal/` returns **0 hits**.
5. **[ ] Zero gradients or blurred shadows:** `grep -rnE "linear-gradient|radial-gradient|textShadowRadius:\s*[1-9]" <edited-files> components/graal/` returns **0 hits**, and every `boxShadow` string in `src/theme/tokens.ts` has `0px` blur.
6. **[ ] Integer sprite scales & sprite accessibility:** `grep -rnE "pixelSize=\{\s*[0-9]+\.[0-9]+" <edited-files> components/graal/` returns **0 hits**; decorative sprites are hidden from screen readers and standalone meaningful sprites have `accessibilityLabel`.
7. **[ ] Ornament & font budget counts:** Count of `frameHeavyWidth` across the screen + its rendered primitives `<= 1`; count of `TitleCrestLockup` / pegged `OakSignboard` `<= 1`; count of `crestTitle` font usages `<= 1`; count of infinite animation loops `= 0`.
8. **[ ] States, targets, & contrast:** Every interactive control has `minHeight >= 48` (and `minWidth >= 48` for square/icon buttons) and defines rest, pressed, selected, disabled, and focus styles; `useReducedMotion()` is wired on every animation; every enabled text/surface pair is in `TOKENS.md`'s verified contrast table (`>= 4.5:1` body, `>= 3:1` large text/icons).
9. **[ ] Compile & 360dp visual check:** `npx tsc --noEmit` exits `0`, and the screen has been visually checked at `360dp` width (live simulator/browser or user-provided screenshot) with `0` clipped labels or overlapping controls.
