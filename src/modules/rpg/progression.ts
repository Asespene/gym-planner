import {
  CharacterProgressData,
  RollingStatsSnapshot,
} from "../../../lib/supabase/workout_sessions";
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
  xpMultiplier: number; // 1.0 to 1.2
  attributes: CharacterAttribute[];
}

const MAX_LEVEL = 100;
const DEFAULT_BODYWEIGHT_LB = 165;

/**
 * Levels 1–100 curve (1.5–2 year pacing):
 * Level L requires 100 + 20 * (L - 1) XP.
 */
function getXpNeededForLevel(level: number): number {
  return 100 + Math.max(0, level - 1) * 20;
}

function getRankTitle(level: number): string {
  if (level >= 90) return "Mythic";
  if (level >= 70) return "Warlord";
  if (level >= 50) return "Legend";
  if (level >= 30) return "Champion";
  if (level >= 15) return "Warrior";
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

type LiftPattern = "squat" | "hinge" | "push" | "ohp" | "pull" | "accessory";

const PATTERN_STANDARDS: Record<
  Exclude<LiftPattern, "accessory">,
  { ratioAt50: number; ratioAt90: number }
> = {
  squat: { ratioAt50: 1.5, ratioAt90: 2.0 },
  hinge: { ratioAt50: 1.75, ratioAt90: 2.5 },
  push: { ratioAt50: 1.0, ratioAt90: 1.5 },
  ohp: { ratioAt50: 0.65, ratioAt90: 1.0 },
  pull: { ratioAt50: 0.9, ratioAt90: 1.35 },
};

function classifyLiftPattern(name: string): LiftPattern {
  const n = name.toLowerCase();
  if (/squat|leg press|hack squat|split squat/.test(n)) {
    return "squat";
  }
  if (/deadlift|rdl|hip thrust|good morning/.test(n)) {
    return "hinge";
  }
  if (/overhead press|shoulder press|military press|arnold press|ohp/.test(n)) {
    return "ohp";
  }
  if (/bench|chest press|dip|incline press/.test(n)) {
    return "push";
  }
  if (/pull-up|pullup|chin-up|pulldown|row/.test(n)) {
    return "pull";
  }
  return "accessory";
}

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
  best90d1RM: number;
  best90dExerciseName: string | null;
}

function computeRawScores(
  snapshot: RollingStatsSnapshot | null | undefined,
  safeBodyweight: number
): RawStatScores {
  const recent90 = snapshot?.recent90DayExercises ?? [];
  const patternBestScores = new Map<Exclude<LiftPattern, "accessory">, number>();
  let accessoryBestRatio = 0;
  let best90d1RM = 0;
  let best90dExerciseName: string | null = null;

  for (const ex of recent90) {
    if (ex.bestConfirmed1RM > best90d1RM) {
      best90d1RM = ex.bestConfirmed1RM;
      best90dExerciseName = ex.exerciseName;
    }
    const ratio = ex.bestConfirmed1RM / safeBodyweight;
    const pattern = classifyLiftPattern(ex.exerciseName);
    if (pattern === "accessory") {
      if (ratio > accessoryBestRatio) {
        accessoryBestRatio = ratio;
      }
    } else {
      const std = PATTERN_STANDARDS[pattern];
      const s = scoreRatioAgainstStandard(ratio, std.ratioAt50, std.ratioAt90);
      const curr = patternBestScores.get(pattern) ?? 0;
      if (s > curr) {
        patternBestScores.set(pattern, s);
      }
    }
  }

  const patternScores = Array.from(patternBestScores.values())
    .sort((a, b) => b - a)
    .slice(0, 4);
  const mainStrengthScore =
    patternScores.length > 0
      ? patternScores.reduce((sum, s) => sum + s, 0) / patternScores.length
      : 0;
  const accessoryBonus = Math.min(8, (accessoryBestRatio / 0.65) * 8);
  const strengthScore = clampScore(mainStrengthScore + accessoryBonus);

  const hardSetsPerWeek = snapshot?.rolling8WeekHardSetsPerWeek ?? 0;
  const avgDurationMin = snapshot?.rolling8WeekAvgDurationMin ?? 0;
  const setsScore = Math.min(100, (hardSetsPerWeek / 60) * 100);
  const durationScore = Math.min(100, (Math.min(90, avgDurationMin) / 90) * 100);
  const cardioScore = 0;
  const enduranceScore = clampScore(
    0.6 * setsScore + 0.25 * durationScore + 0.15 * cardioScore
  );

  const adherenceAvg = snapshot?.rolling8WeekAdherenceAvg ?? 0;
  const missedWeeks = snapshot?.rolling8WeekMissedWeeks ?? 0;
  const weeklyStreakWeeks = snapshot?.weeklyStreakWeeks ?? 0;
  const rawConsistency =
    adherenceAvg * 100 + Math.min(15, weeklyStreakWeeks * 3) - missedWeeks * 15;
  const consistencyScore = clampScore(rawConsistency);

  const prRatio = snapshot?.rolling8WeekPrRatio ?? 0;
  const volumeTrendScore = snapshot?.rolling8WeekVolumeTrendScore ?? 0;
  const powerScore = clampScore(prRatio * 100 * 0.6 + volumeTrendScore * 0.4);

  return {
    strengthScore,
    enduranceScore,
    consistencyScore,
    powerScore,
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
  bodyweightLb = DEFAULT_BODYWEIGHT_LB
): CharacterProgression {
  const safeBodyweight = Math.max(80, bodyweightLb || DEFAULT_BODYWEIGHT_LB);
  const safeTargetDays = Math.max(1, Math.min(7, Math.round(trainingDaysPerWeek)));
  const workoutsLast7Days = progress?.workoutsLast7Days ?? 0;

  const current = computeRawScores(progress, safeBodyweight);
  const previous = progress?.previousWeekSnapshot
    ? computeRawScores(progress.previousWeekSnapshot, safeBodyweight)
    : null;

  const avgStat =
    (current.strengthScore +
      current.enduranceScore +
      current.consistencyScore +
      current.powerScore) /
    4;
  const xpMultiplier = Math.round((1 + (avgStat / 100) * 0.2) * 100) / 100;

  const baseXp = progress?.earnedBaseXp ?? 0;
  const totalXp = Math.round(baseXp * xpMultiplier);

  let level = 1;
  let remainingXp = totalXp;
  let xpForNextLevel = getXpNeededForLevel(level);

  while (level < MAX_LEVEL && remainingXp >= xpForNextLevel) {
    remainingXp -= xpForNextLevel;
    level += 1;
    xpForNextLevel = getXpNeededForLevel(level);
  }

  if (level >= MAX_LEVEL) {
    remainingXp = xpForNextLevel;
  }

  const levelProgress = xpForNextLevel > 0 ? Math.min(1, remainingXp / xpForNextLevel) : 0;

  const hardSetsPerWeek = progress?.rolling8WeekHardSetsPerWeek ?? 0;
  const avgDurationMin = progress?.rolling8WeekAvgDurationMin ?? 0;
  const weeklyStreakWeeks = progress?.weeklyStreakWeeks ?? 0;
  const prCount = progress?.rolling8WeekPrCount ?? 0;
  const activeCount = progress?.rolling8WeekActiveLiftCount ?? 0;
  const setsGap = Math.max(0, Math.round(60 - hardSetsPerWeek));

  const strDetail =
    current.best90d1RM > 0 && current.best90dExerciseName
      ? `${shortenLiftName(current.best90dExerciseName)}: ${current.best90d1RM} ${unit}`
      : "No 90d lifts";

  const attributes: CharacterAttribute[] = [
    {
      key: "strength",
      shortLabel: "STR",
      label: "Strength",
      score: current.strengthScore,
      rankLetter: getStatRankLetter(current.strengthScore),
      weeklyDelta: previous ? current.strengthScore - previous.strengthScore : null,
      detail: strDetail,
      howItWorks: `Averages your top 4 movement patterns (squat, hinge, push, pull) over 90 days using confirmed 1RM (sets of 12 reps or less) divided by ${safeBodyweight} ${unit} bodyweight.`,
      nextTip:
        current.best90dExerciseName
          ? `Add 5 ${unit} to ${current.best90dExerciseName} or another main lift (12 reps or less) to raise Strength.`
          : "Log heavy compound lifts (squat, press, deadlift, row) at 12 reps or fewer to build Strength.",
      color: "#0f766e",
    },
    {
      key: "endurance",
      shortLabel: "END",
      label: "Endurance",
      score: current.enduranceScore,
      rankLetter: getStatRankLetter(current.enduranceScore),
      weeklyDelta: previous ? current.enduranceScore - previous.enduranceScore : null,
      detail:
        hardSetsPerWeek > 0
          ? `${Math.round(hardSetsPerWeek)} sets/wk, ${avgDurationMin}m avg`
          : "0 sets/wk",
      howItWorks:
        "Rolling 8-week work capacity: 60% valid sets/week (target 60), 25% average session duration (capped at 90m), and 15% cardio.",
      nextTip:
        setsGap > 0
          ? `Add ${Math.min(10, setsGap)} more valid sets per week toward 60/wk to raise Endurance.`
          : "Maintain 60+ sets/week and steady session length to keep Endurance high.",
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
        "Rolling 8-week share of active weeks hitting your training-day goal, plus a weekly streak bonus, minus 15 points per missed past week.",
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
    xpIntoLevel: remainingXp,
    xpForNextLevel,
    levelProgress,
    xpMultiplier,
    attributes,
  };
}
