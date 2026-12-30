import {
  CharacterProgressData,
  RollingStatsSnapshot,
} from "../../../lib/supabase/workout_sessions";
import { LiftPattern, resolveExercise } from "../../data/exercises";
import { WeightUnit } from "../settings/useWeightUnitStore";

export type AttributeKey = "strength" | "endurance" | "consistency" | "power";
export type StatRankLetter = "S" | "A" | "B" | "C" | "D";

export interface CharacterAttribute {
  key: AttributeKey;
  shortLabel: string;
  label: string;
  score: number; // 0 to 100
  rankLetter: StatRankLetter;
  weeklyDelta: number | null; // change vs 7 days ago
  detail: string;
  howItWorks: string;
  nextTip: string;
  color: string;
}

export interface CharacterProgression {
  level: number;
  title: string;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgress: number; // 0 to 1
  formScore: number; // 0 to 100 live training reading
  formRank: StatRankLetter;
  formWeeklyDelta: number | null;
  attributes: CharacterAttribute[];
}

export interface SessionXpInput {
  validSetCount: number;
  priorSetsToday?: number;
  isFirstWorkoutToday?: boolean;
  freshExerciseCount?: number;
  prCount?: number;
  weeklyStreakWeeksIfCompleted?: number | null;
}

export interface SessionXpBreakdown {
  fullRateSets: number;
  diminishedSets: number;
  setXp: number;
  dailyXp: number;
  freshExerciseXp: number;
  prXp: number;
  weeklyStreakXp: number;
  totalXp: number;
}

const MAX_LEVEL = 100;
const DEFAULT_BODYWEIGHT_LB = 165;
const DAILY_FULL_XP_SET_CAP = 20;
const MAX_FRESH_EXERCISES_PER_DAY = 5;

const EARLY_CUM_XP = [0, 0, 50, 120, 210, 320] as const;
const CURVE_BASE_AT_5 = 320;
const CURVE_SCALE = 46.64;
const CURVE_EXPONENT = 1.7;
const CURVE_OFFSET = Math.pow(4, CURVE_EXPONENT);

/**
 * Shared pure session XP calculator used by QuestBoard previews and post-workout summaries.
 * - First 20 valid sets/day: +10 XP each; 21+: +5 XP each
 * - First workout of the day: +50 XP
 * - Fresh exercise (first time or >=30d return): +25 XP each (max 5/day)
 * - Confirmed PR: +100 XP each
 * - Weekly streak bonus: 100 + 20 * min(streakWeeks, 10) (max 300 XP)
 */
export function computeSessionXp(input: SessionXpInput): SessionXpBreakdown {
  const safeSets = Math.max(0, Math.round(input.validSetCount));
  const priorSets = Math.max(0, Math.round(input.priorSetsToday ?? 0));
  const remainingFullCap = Math.max(0, DAILY_FULL_XP_SET_CAP - priorSets);
  const fullRateSets = Math.min(safeSets, remainingFullCap);
  const diminishedSets = Math.max(0, safeSets - fullRateSets);

  const setXp = fullRateSets * 10 + diminishedSets * 5;
  const dailyXp =
    (input.isFirstWorkoutToday ?? true) && safeSets > 0 ? 50 : 0;
  const freshExerciseXp =
    Math.max(0, Math.min(MAX_FRESH_EXERCISES_PER_DAY, Math.round(input.freshExerciseCount ?? 0))) *
    25;
  const prXp = Math.max(0, Math.round(input.prCount ?? 0)) * 100;
  const streakWeeks = input.weeklyStreakWeeksIfCompleted ?? 0;
  const weeklyStreakXp =
    streakWeeks >= 1 ? 100 + 20 * Math.min(Math.round(streakWeeks), 10) : 0;

  return {
    fullRateSets,
    diminishedSets,
    setXp,
    dailyXp,
    freshExerciseXp,
    prXp,
    weeklyStreakXp,
    totalXp: setXp + dailyXp + freshExerciseXp + prXp + weeklyStreakXp,
  };
}

/**
 * Cumulative XP required to reach Level L (1–100):
 * - Lv. 1–5: [0, 50, 120, 210, 320] for fast week-1 wins
 * - Lv. 6–100: round(320 + 46.64 * ((L - 1)^1.7 - 4^1.7)) (~115,000 XP at Lv. 100)
 */
export function cumXp(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  if (clamped <= 5) {
    return EARLY_CUM_XP[clamped];
  }
  return Math.round(
    CURVE_BASE_AT_5 +
      CURVE_SCALE * (Math.pow(clamped - 1, CURVE_EXPONENT) - CURVE_OFFSET)
  );
}

/**
 * XP required to advance from Level L to Level L + 1.
 */
export function xpToNext(level: number): number {
  const clamped = Math.max(1, Math.min(MAX_LEVEL, Math.floor(level)));
  if (clamped >= MAX_LEVEL) {
    return cumXp(MAX_LEVEL) - cumXp(MAX_LEVEL - 1);
  }
  return cumXp(clamped + 1) - cumXp(clamped);
}

/**
 * Highest Level L (1–100) whose cumXp(L) <= totalXp.
 */
export function levelFromXp(totalXp: number): number {
  const safeXp = Math.max(0, Math.floor(totalXp));
  let low = 1;
  let high = MAX_LEVEL;

  while (low < high) {
    const mid = Math.ceil((low + high) / 2);
    if (cumXp(mid) <= safeXp) {
      low = mid;
    } else {
      high = mid - 1;
    }
  }
  return low;
}

export function getRankTitle(level: number): string {
  if (level >= 92) return "Mythic";
  if (level >= 75) return "Warlord";
  if (level >= 55) return "Legend";
  if (level >= 35) return "Champion";
  if (level >= 20) return "Warrior";
  return "Fighter";
}

function getStatRankLetter(score: number): StatRankLetter {
  if (score >= 90) return "S";
  if (score >= 75) return "A";
  if (score >= 60) return "B";
  if (score >= 40) return "C";
  return "D";
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

type MainPattern = Exclude<LiftPattern, "accessory">;

const BARBELL_PATTERN_STANDARDS: Record<
  MainPattern,
  { ratioAt50: number; ratioAt90: number }
> = {
  squat: { ratioAt50: 1.5, ratioAt90: 2.0 },
  hinge: { ratioAt50: 1.75, ratioAt90: 2.5 },
  push: { ratioAt50: 1.0, ratioAt90: 1.5 },
  ohp: { ratioAt50: 0.65, ratioAt90: 1.0 },
  pull: { ratioAt50: 0.9, ratioAt90: 1.35 },
};

const MACHINE_PATTERN_STANDARDS: Record<
  MainPattern,
  { ratioAt50: number; ratioAt90: number }
> = {
  squat: { ratioAt50: 1.8, ratioAt90: 2.5 },
  hinge: { ratioAt50: 2.0, ratioAt90: 3.0 },
  push: { ratioAt50: 1.25, ratioAt90: 1.85 },
  ohp: { ratioAt50: 0.8, ratioAt90: 1.25 },
  pull: { ratioAt50: 1.1, ratioAt90: 1.65 },
};

const LEG_PRESS_STANDARD = { ratioAt50: 3.0, ratioAt90: 4.5 };
const MACHINE_PATTERN_FACTOR = 0.85;

function scoreRatioAgainstStandard(
  ratio: number,
  ratioAt50: number,
  ratioAt90: number
): number {
  if (ratio <= 0) {
    return 0;
  }
  if (ratio <= ratioAt50) {
    return (ratio / ratioAt50) * 50;
  }
  if (ratio <= ratioAt90) {
    return 50 + ((ratio - ratioAt50) / (ratioAt90 - ratioAt50)) * 40;
  }
  const extraSpan = Math.max(0.25, ratioAt90 - ratioAt50);
  return Math.min(100, 90 + ((ratio - ratioAt90) / extraSpan) * 10);
}

interface RawStatScores {
  strengthScore: number;
  enduranceScore: number;
  consistencyScore: number;
  powerScore: number;
  formScore: number;
  best90d1RM: number;
  best90dExerciseName: string | null;
}

function computeRawScores(
  snapshot: RollingStatsSnapshot | null | undefined,
  safeBodyweight: number
): RawStatScores {
  const recent90 = snapshot?.recent90DayExercises ?? [];
  const barbellBestByPattern = new Map<MainPattern, number>();
  const machineBestByPattern = new Map<MainPattern, number>();
  let accessoryBestRatio = 0;
  let best90d1RM = 0;
  let best90dExerciseName: string | null = null;

  for (const ex of recent90) {
    if (ex.bestConfirmed1RM > best90d1RM) {
      best90d1RM = ex.bestConfirmed1RM;
      best90dExerciseName = ex.exerciseName;
    }
    const ratio = ex.bestConfirmed1RM / safeBodyweight;
    const meta = resolveExercise(ex.exerciseName);

    if (meta.pattern === "accessory") {
      if (ratio > accessoryBestRatio) {
        accessoryBestRatio = ratio;
      }
      continue;
    }

    if (meta.isMachine) {
      const isLegPress = /leg press/i.test(ex.exerciseName);
      const std = isLegPress
        ? LEG_PRESS_STANDARD
        : MACHINE_PATTERN_STANDARDS[meta.pattern];
      const machineScore = scoreRatioAgainstStandard(
        ratio,
        std.ratioAt50,
        std.ratioAt90
      );
      const curr = machineBestByPattern.get(meta.pattern) ?? 0;
      if (machineScore > curr) {
        machineBestByPattern.set(meta.pattern, machineScore);
      }
    } else {
      const std = BARBELL_PATTERN_STANDARDS[meta.pattern];
      const freeScore = scoreRatioAgainstStandard(
        ratio,
        std.ratioAt50,
        std.ratioAt90
      );
      const curr = barbellBestByPattern.get(meta.pattern) ?? 0;
      if (freeScore > curr) {
        barbellBestByPattern.set(meta.pattern, freeScore);
      }
    }
  }

  const combinedPatternScores: number[] = [];
  const allPatterns: MainPattern[] = ["squat", "hinge", "push", "ohp", "pull"];
  for (const pattern of allPatterns) {
    const freeScore = barbellBestByPattern.get(pattern) ?? 0;
    const machineScore = (machineBestByPattern.get(pattern) ?? 0) * MACHINE_PATTERN_FACTOR;
    const bestForPattern = Math.max(freeScore, machineScore);
    if (bestForPattern > 0) {
      combinedPatternScores.push(bestForPattern);
    }
  }

  const topPatternScores = combinedPatternScores
    .sort((a, b) => b - a)
    .slice(0, 4);
  const mainStrengthScore =
    topPatternScores.length > 0
      ? topPatternScores.reduce((sum, s) => sum + s, 0) / topPatternScores.length
      : 0;
  const accessoryBonus = Math.min(8, (accessoryBestRatio / 0.65) * 8);
  const strengthScore = clampScore(mainStrengthScore + accessoryBonus);

  const hardSetsPerWeek = snapshot?.rolling8WeekHardSetsPerWeek ?? 0;
  const avgDurationMin = snapshot?.rolling8WeekAvgDurationMin ?? 0;
  const setsScore = Math.min(100, (hardSetsPerWeek / 60) * 100);
  const durationScore = Math.min(100, (Math.min(90, avgDurationMin) / 90) * 100);
  const enduranceScore = clampScore(0.7 * setsScore + 0.3 * durationScore);

  const adherenceAvg = snapshot?.rolling8WeekAdherenceAvg ?? 0;
  const missedWeeks = snapshot?.rolling8WeekMissedWeeks ?? 0;
  const weeklyStreakWeeks = snapshot?.weeklyStreakWeeks ?? 0;
  const missPenalty = Math.min(15, missedWeeks * 8);
  const rawConsistency =
    adherenceAvg * 100 + Math.min(15, weeklyStreakWeeks * 3) - missPenalty;
  const consistencyScore = clampScore(rawConsistency);

  const prRatio = snapshot?.rolling8WeekPrRatio ?? 0;
  const volumeTrendScore = snapshot?.rolling8WeekVolumeTrendScore ?? 0;
  const powerScore = clampScore(prRatio * 100 * 0.6 + volumeTrendScore * 0.4);

  const formScore = clampScore(
    (strengthScore + enduranceScore + consistencyScore + powerScore) / 4
  );

  return {
    strengthScore,
    enduranceScore,
    consistencyScore,
    powerScore,
    formScore,
    best90d1RM,
    best90dExerciseName,
  };
}

function shortenLiftName(name: string): string {
  if (name.length <= 14) {
    return name;
  }
  return `${name.slice(0, 12).trim()}..`;
}

export function computeCharacterProgression(
  progress: CharacterProgressData | null | undefined,
  trainingDaysPerWeek = 4,
  unit: WeightUnit = "lb",
  bodyweightLb?: number | null
): CharacterProgression {
  const isDefaultBodyweight = !bodyweightLb || bodyweightLb <= 0;
  const rawBodyweight = isDefaultBodyweight ? DEFAULT_BODYWEIGHT_LB : bodyweightLb;
  const safeBodyweight =
    unit === "kg"
      ? Math.max(36, Math.round(rawBodyweight / 2.20462))
      : Math.max(80, Math.round(rawBodyweight));
  const safeTargetDays = Math.max(1, Math.min(7, Math.round(trainingDaysPerWeek)));
  const workoutsLast7Days = progress?.workoutsLast7Days ?? 0;

  const current = computeRawScores(progress, safeBodyweight);
  const previous = progress?.previousWeekSnapshot
    ? computeRawScores(progress.previousWeekSnapshot, safeBodyweight)
    : null;

  // Permanent XP: stats never reduce or inflate earned XP
  const totalXp = Math.max(0, Math.round(progress?.earnedBaseXp ?? 0));
  const level = levelFromXp(totalXp);
  const levelFloorXp = cumXp(level);
  const xpForNextLevel = xpToNext(level);
  const xpIntoLevel =
    level >= MAX_LEVEL ? xpForNextLevel : Math.max(0, totalXp - levelFloorXp);
  const levelProgress =
    xpForNextLevel > 0 ? Math.min(1, xpIntoLevel / xpForNextLevel) : 0;

  const formScore = current.formScore;
  const formRank = getStatRankLetter(formScore);
  const formWeeklyDelta = previous ? formScore - previous.formScore : null;

  const hardSetsPerWeek = progress?.rolling8WeekHardSetsPerWeek ?? 0;
  const avgDurationMin = progress?.rolling8WeekAvgDurationMin ?? 0;
  const weeklyStreakWeeks = progress?.weeklyStreakWeeks ?? 0;
  const prCount = progress?.rolling8WeekPrCount ?? 0;
  const activeCount = progress?.rolling8WeekActiveLiftCount ?? 0;
  const setsGap = Math.max(0, Math.round(60 - hardSetsPerWeek));

  const strDetail =
    current.best90d1RM > 0 && current.best90dExerciseName
      ? `${shortenLiftName(current.best90dExerciseName)}: ${current.best90d1RM} ${unit}`
      : isDefaultBodyweight
        ? "Using 165 lb default"
        : "No 90d lifts";

  const bodyweightNote = isDefaultBodyweight
    ? ` (using ${safeBodyweight} ${unit} default — set your bodyweight in Profile)`
    : ` (${safeBodyweight} ${unit} bodyweight)`;

  const attributes: CharacterAttribute[] = [
    {
      key: "strength",
      shortLabel: "STR",
      label: "Strength",
      score: current.strengthScore,
      rankLetter: getStatRankLetter(current.strengthScore),
      weeklyDelta: previous ? current.strengthScore - previous.strengthScore : null,
      detail: strDetail,
      howItWorks: `Averages your top 4 movement patterns (squat, hinge, push, pull) over 90 days using confirmed 1RM divided by bodyweight${bodyweightNote}. Machine lifts use dedicated machine standards.`,
      nextTip:
        current.best90dExerciseName
          ? `Add 5 ${unit} to ${current.best90dExerciseName} or another main lift (12 reps or less) to raise Strength.`
          : "Log heavy compound lifts (squat, press, deadlift, row) at 12 reps or fewer to build Strength.",
      color: "#0f766e",
    },
    {
      key: "endurance",
      shortLabel: "END",
      label: "Stamina",
      score: current.enduranceScore,
      rankLetter: getStatRankLetter(current.enduranceScore),
      weeklyDelta: previous ? current.enduranceScore - previous.enduranceScore : null,
      detail:
        hardSetsPerWeek > 0
          ? `${Math.round(hardSetsPerWeek)} sets/wk, ${avgDurationMin}m avg`
          : "0 sets/wk",
      howItWorks:
        "Rolling 8-week work capacity: 70% valid sets/week (target 60) and 30% average session duration (capped at 90m).",
      nextTip:
        setsGap > 0
          ? `Add ${Math.min(10, setsGap)} more valid sets per week toward 60/wk to raise Stamina.`
          : "Maintain 60+ sets/week and steady session length to keep Stamina high.",
      color: "#2563eb",
    },
    {
      key: "consistency",
      shortLabel: "CON",
      label: "Consistency",
      score: current.consistencyScore,
      rankLetter: getStatRankLetter(current.consistencyScore),
      weeklyDelta: previous ? current.consistencyScore - previous.consistencyScore : null,
      detail: `${workoutsLast7Days}/${safeTargetDays} wk, ${weeklyStreakWeeks}w streak`,
      howItWorks:
        "Rolling 8-week share of active weeks hitting your training-day goal, plus a weekly streak bonus, minus up to 15 points for missed past weeks.",
      nextTip:
        workoutsLast7Days < safeTargetDays
          ? `Complete ${safeTargetDays - workoutsLast7Days} more workout${safeTargetDays - workoutsLast7Days === 1 ? "" : "s"} this week to hit your ${safeTargetDays}-day goal.`
          : `Target met this week. Hit ${safeTargetDays} days next week to grow your weekly streak.`,
      color: "#d97706",
    },
    {
      key: "power",
      shortLabel: "PWR",
      label: "Power",
      score: current.powerScore,
      rankLetter: getStatRankLetter(current.powerScore),
      weeklyDelta: previous ? current.powerScore - previous.powerScore : null,
      detail:
        activeCount > 0
          ? `${prCount}/${activeCount} lifts PR'd (8w)`
          : "No 8w lifts yet",
      howItWorks:
        "Rolling 8-week progressive overload: 60% share of active lifts hitting a confirmed PR, plus 40% weekly volume growth (capped at +10%/wk).",
      nextTip:
        "Beat your previous weight or reps on 1–2 exercises next session to trigger a new PR and boost Power.",
      color: "#7c3aed",
    },
  ];

  return {
    level,
    title: getRankTitle(level),
    totalXp,
    xpIntoLevel,
    xpForNextLevel,
    levelProgress,
    formScore,
    formRank,
    formWeeklyDelta,
    attributes,
  };
}
