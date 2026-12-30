# Gym Planner — RPG Progression & Leveling System Reference

> **Purpose:** Complete source-of-truth specification of how XP, levels, Gralat tiers, streaks, and the 4 rolling training attributes currently work across the codebase. Use this document for brainstorming improvements or as direct context for AI sessions.

---

## 1. Architecture & Source Files

All progression is **derived on the fly from completed workout history** (no separate XP ledger table in Supabase). If a user edits or deletes a past workout, their XP, level, and stats recalculate deterministically.

| Layer | File | Responsibility |
| --- | --- | --- |
| **Raw Aggregation & XP** | `lib/supabase/workout_sessions.ts` (`fetchCharacterProgressData`, `computeRollingSnapshot`) | Validates sets, calculates 1RM with outlier guard, tallies base XP, computes current + 7-day-prior rolling snapshots. |
| **Level & Attribute Engine** | `src/modules/rpg/progression.ts` (`computeCharacterProgression`) | Applies stat XP multiplier, resolves Level 1–100, computes `STR`/`END`/`CON`/`PWR` scores, rank letters, weekly deltas, and coaching tips. |
| **Bodyweight & Unit Settings** | `src/modules/settings/useWeightUnitStore.ts` | Stores `unit` (`lb` / `kg`) and optional `bodyweightLb` (defaults to `165 lb` if unset) used by `STR`. |
| **Tier Visuals & XP Bar** | `components/graal/GraalHudElements.tsx` (`getGralatTierForLevel`, `GraalXpBar`) | Maps Lv. 1–100 to the 6 Gralat crystal tiers and renders the 16-segment stepped XP bar. |
| **Rank Letters & Home Card** | `components/graal/AdventurerGuildCard.tsx` (`getGuildRankLetterForLevel`) | Maps Lv. 1–100 to Tier letters (`C` -> `SSS`) and displays Home card stats + XP bar. |
| **Quest XP Preview** | `components/graal/QuestBoard.tsx` (`computeWorkoutXpReward`) | Estimates base workout XP (`min(30, sets) * 10 + 50`) on Today's Workout scroll. |
| **Overview, Modals & Sprite Reactions** | `app/characters/[id].tsx` | Displays courtyard diorama, aura/sleepy sprite states, almost-level-up banner, 4 stat plates + coaching modal, Tier explainer modal, and level-up celebration modal. |

---

## 2. Set Validation & Anti-Cheat Rules (`lib/supabase/workout_sessions.ts`)

Before any set counts toward XP, volume, 1RM, or attributes, it passes these guards:

- **Valid set (`isValidSet`):** `weight_used > 0` AND `1 <= reps_completed <= 30`.
  - *Note:* Bodyweight exercises logged with `weight_used = 0` (such as Push-Ups or Planks) are currently skipped by `isValidSet`.
- **Estimated 1RM (Epley formula, `estimateOneRepMax`):**
  - Only calculated for `1 <= reps <= 12` (`MAX_EPLEY_REPS = 12`).
  - `reps === 1` -> `round(weight)`
  - `2 <= reps <= 12` -> `round(weight * (1 + reps / 30))`
- **Outlier PR Guard (`OUTLIER_JUMP_THRESHOLD = 1.15`):**
  - If a new 1RM jumps more than `+15%` above the previous confirmed 1RM for that exercise on the first try, it is marked pending: effective 1RM gets only `50%` of the jump and **no PR XP is awarded yet**.
  - Repeating or exceeding that level in a subsequent session confirms the PR and awards the `+100 XP` PR bonus.
- **Session Duration Cap (`computeCappedSessionMinutes`):**
  - Maximum counted session duration is `150 min`.
  - If a session was left open past `180 min` (`IDLE_AUTO_CLOSE_MIN`), idle time is discarded and duration normalizes to `min(150, max(15, validSets * 3))`.

---

## 3. XP Formula & Sources

### Base XP (`earnedBaseXp`)
Summed across the profile's entire completed workout history:

| Source | Amount | Rule / Cap |
| --- | --- | --- |
| **Logged sets (first 30/day)** | `+10 XP` per set | Up to 30 valid sets per calendar day. |
| **Logged sets (31+/day)** | `+5 XP` per set | Diminishing returns past 30 sets in one day. |
| **Daily workout completion** | `+50 XP` per day | Awarded once per distinct calendar day with `>= 1` valid set. |
| **Fresh exercise bonus** | `+40 XP` per lift | First time logging an exercise, or returning to it after `>= 30` days. |
| **Confirmed 1RM PR** | `+100 XP` per PR | Awarded when a lift sets a new confirmed 1RM (passing the outlier guard). |
| **Weekly schedule target** | `+150 XP` per week | Awarded for each calendar week (Sun–Sat) where `workoutDays >= training_days`. |

### Stat XP Multiplier (`xpMultiplier`)
Your 4 rolling attributes boost all earned base XP by up to `+20%`:

```ts
avgStat = (STR + END + CON + PWR) / 4;          // 0..100
xpMultiplier = round2(1 + (avgStat / 100) * 0.2); // 1.00x .. 1.20x
totalXp = Math.round(earnedBaseXp * xpMultiplier);
```

> **Brainstorming note:** Because `xpMultiplier` multiplies historical `earnedBaseXp`, if a user's rolling stats drop later, their `totalXp` (and theoretically their displayed level) can dip slightly. If you want levels to feel strictly permanent ("never lose a level"), consider applying the multiplier per-session or storing earned XP snapshots.

---

## 4. Level Curve (Lv. 1–100) & Gralat Tiers

### XP Required Per Level
Designed for ~1.5–2 years of consistent lifting to reach Level 100:

```ts
xpNeededForLevel(L) = 100 + 20 * (L - 1)
```

| Level Transition | XP Needed | Approx. Cumulative XP |
| --- | --- | --- |
| Lv. 1 -> Lv. 2 | `100 XP` | `100 XP` |
| Lv. 5 -> Lv. 6 | `180 XP` | `700 XP` |
| Lv. 10 -> Lv. 11 | `280 XP` | `1,890 XP` |
| Lv. 15 -> Lv. 16 | `380 XP` | `3,580 XP` |
| Lv. 30 -> Lv. 31 | `680 XP` | `11,650 XP` |
| Lv. 50 -> Lv. 51 | `1,080 XP` | `29,400 XP` |
| Lv. 70 -> Lv. 71 | `1,480 XP` | `55,150 XP` |
| Lv. 90 -> Lv. 91 | `1,880 XP` | `88,900 XP` |
| Lv. 99 -> Lv. 100 | `2,060 XP` | `106,920 XP` |

### Gralat Crystal Tiers, Rank Letters & Titles

| Level Range | Gralat Crystal | Tier Letter | Title (`progression.ts`) |
| --- | --- | --- | --- |
| `1–14` | Green (`gralatGreen`) | **C** | Fighter |
| `15–29` | Blue (`pondBlue`) | **B** | Warrior |
| `30–49` | Gold (`gralatGold`) | **A** | Champion |
| `50–69` | Red (`heartRed`) | **S** | Legend |
| `70–89` | Black Obsidian (`gralatBlack`) | **SS** | Warlord |
| `90–100` | Rainbow (`rainbowGralat`) | **SSS** | Mythic |

> **Doc drift note:** `.agents/themes/graal-classic/TOKENS.md` still lists an older 60-level bracket (`1–9, 10–19, 20–29, 30–39, 40–59, 60+`), whereas the live app (`GraalHudElements.tsx`, `AdventurerGuildCard.tsx`, `characters/[id].tsx`) uses the 100-level table above.

---

## 5. The 4 Rolling Attributes (`0–100`)

Each attribute produces a `0–100` score, a rank letter (`S >= 90`, `A >= 75`, `B >= 60`, `C >= 40`, `D < 40`), a `weeklyDelta` compared against 7 days ago, a short metric summary, and a coaching tip.

### 1. `STR` — Strength (90-Day Window)
- Classifies exercises into 5 movement patterns by regex: `squat`, `hinge`, `push`, `ohp`, `pull` (everything else is `accessory`).
- Divides each lift's best confirmed 90-day 1RM by the user's bodyweight (`useWeightUnitStore.bodyweightLb`, default `165 lb`; converted to `kg` when `unit === "kg"`).
- Scores each ratio against bodyweight standards (`ratioAt50` -> `50 pts`, `ratioAt90` -> `90 pts`, scaling up to `100`):
  - **Squat:** `1.5× BW` (50) / `2.0× BW` (90)
  - **Hinge (Deadlift/RDL/Hip Thrust):** `1.75× BW` (50) / `2.5× BW` (90)
  - **Push (Bench/Dip):** `1.0× BW` (50) / `1.5× BW` (90)
  - **OHP (Overhead/Shoulder Press):** `0.65× BW` (50) / `1.0× BW` (90)
  - **Pull (Row/Pulldown/Pull-Up):** `0.9× BW` (50) / `1.35× BW` (90)
- Averages the user's **top 4 movement patterns** and adds up to `+8` bonus points from the best accessory ratio (`ratio / 0.65 * 8`).

### 2. `END` — Endurance (8-Week Rolling Window)
- `setsScore = min(100, (hardSetsPerWeek / 60) * 100)`
- `durationScore = min(100, (min(90, avgDurationMin) / 90) * 100)`
- `END = round(0.70 * setsScore + 0.30 * durationScore)`

### 3. `CON` — Consistency (8-Week Rolling Window)
- Evaluates only weeks since the user's first logged workout (up to 8 weeks, so new users are never penalized for weeks before they started).
- `adherenceAvg`: average weekly `min(1, daysDone / training_days)`.
- `weeklyStreakWeeks`: consecutive weeks meeting `daysDone >= training_days`.
- `missedWeeks`: completed past weeks where `daysDone < training_days`.
- `CON = clamp(0..100, adherenceAvg * 100 + min(15, weeklyStreakWeeks * 3) - missedWeeks * 15)`

### 4. `PWR` — Power (8-Week Rolling Window)
- `prRatio`: `prLiftsLast8w / activeLiftsLast8w` (`0..1`).
- `volumeTrendScore`: week-over-week total volume growth (each week capped at `±10%`), mapped via `50 + (avgWeeklyGrowth / 0.08) * 50` (single active week defaults to `50`).
- `PWR = round(0.60 * (prRatio * 100) + 0.40 * volumeTrendScore)`

---

## 6. How Progression Shows Up in the UI

- **Home — `AdventurerGuildCard`:** Level plate (`Lv.X`), Gralat tier medallion, `Tier C–SSS`, streak/workouts/sets counts, and 16-segment `GraalXpBar`.
- **Home — `QuestBoard`:** Estimated `+N XP` tag on Today's Workout scroll (`min(30, plannedSets) * 10 + 50`).
- **Home — `WeeklyRealmMap`:** Visualizes completed (`Done`), scheduled (`Plan`), and recovery (`Rest`) days across the Sun–Sat week.
- **Profile Overview (`app/characters/[id].tsx`):**
  - **Sprite reactions:** Dimmed + resting animation when `CON < 35` (and user has workouts); golden aura glow when `CON >= 75` OR `levelProgress >= 0.85`.
  - **Almost-There banner:** Appears above `GraalXpBar` when `levelProgress >= 0.85` (`"Almost Lv. X - Y XP left"`).
  - **4 Stat Cards + Coaching Modal:** Displays `0–100`, rank letter, `weeklyDelta` (`+N`/`-N`), metric detail, and opens a breakdown + tip modal on tap.
  - **Tier Stamp Modal:** Tapping `Tier C–SSS` explains XP rules, tier brackets, and current multiplier.
  - **Level-Up Celebration Modal:** Persists last seen level in `AsyncStorage` (`@gym-planner:char_level:<id>`) and pops `LEVEL UP!` when `progression.level > prevLevel`.

---

## 7. Known Gaps & Brainstorming Hooks for Polishing

1. **Bodyweight-only lifts (`weight = 0`):** Push-Ups, Pull-Ups, Planks, and Hanging Leg Raises currently score `0` XP and `0` sets because `isValidSet` requires `weight > 0`. Adding bodyweight-lift support (crediting sets using `bodyweightLb` or a flat set credit) makes beginner/home splits reward properly.
2. **Retroactive XP Multiplier Dip:** Because `xpMultiplier` multiplies lifetime `earnedBaseXp`, a drop in rolling stats can reduce `totalXp` and cause a level dip. Decoupling permanent earned XP from rolling stats (or flooring `level` / applying multiplier only on newly earned XP) prevents frustrating de-leveling.
3. **Quest Board XP vs. Actual XP:** `computeWorkoutXpReward` shows `sets * 10 + 50` without PR bonuses, weekly bonus, or `xpMultiplier`. Showing a Post-Workout Victory Scroll with the exact breakdown (`Sets + Workout + PRs + Weekly × Multiplier`) makes the whole system transparent and exciting.
4. **Strength Standards for Beginners & Different Body Types:** `STR` assumes barbell powerlifting ratios (`1.5× BW` squat for 50 pts = intermediate lifter) and does not differentiate sex or machine-only setups (e.g., Leg Press numbers are much higher than Back Squat, so Leg Press inflates `squat` pattern scores!). Separating machine vs barbell standards or using progressive personal-best milestones could feel fairer.
5. **Milestone Unlocks & Rewards:** Levels and Gralat tiers currently change colors/gems, but do not unlock new sprites, outfits, companions, or badges yet. Tying `pixelSprites.ts` unlocks to Level / Tier / Streak milestones gives users a concrete reason to level up.
6. **Deload / Vacation Protection on `CON`:** Missing one week subtracts `-15` points from `CON` immediately (`missedWeeks * 15`). Adding a planned "Deload / Rest Week" toggle or softer decay makes consistency feel supportive rather than punishing.
7. **Sync `TOKENS.md` Level Ranges:** Update `.agents/themes/graal-classic/TOKENS.md` so its Gralat tier level brackets match `GraalHudElements.tsx` (`1–14`, `15–29`, `30–49`, `50–69`, `70–89`, `90+`).
