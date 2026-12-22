import { CharacterProgressData } from "../../../lib/supabase/workout_sessions";
import { WeightUnit } from "../settings/useWeightUnitStore";

export type AttributeKey = "strength" | "endurance" | "consistency" | "power";

export interface CharacterAttribute {
  key: AttributeKey;
  shortLabel: string;
  label: string;
  score: number; // 0 to 100
  detail: string;
  color: string;
}

export interface CharacterProgression {
  level: number;
  title: string;
  totalXp: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgress: number; // 0 to 1
  attributes: CharacterAttribute[];
}

function getXpNeededForLevel(level: number): number {
  return 150 + Math.max(0, level - 1) * 100;
}

function getRankTitle(level: number): string {
  if (level >= 60) return "Mythic";
  if (level >= 40) return "Warlord";
  if (level >= 30) return "Legend";
  if (level >= 20) return "Champion";
  if (level >= 15) return "Vanguard";
  if (level >= 10) return "Warrior";
  if (level >= 6) return "Fighter";
  if (level >= 3) return "Apprentice";
  return "Novice";
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function formatDurationShort(totalMinutes: number): string {
  if (totalMinutes <= 0) {
    return "0m trained";
  }
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  if (hours === 0) {
    return `${mins}m trained`;
  }
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h trained`;
}

export function computeCharacterProgression(
  progress: CharacterProgressData | null | undefined,
  trainingDaysPerWeek = 4,
  unit: WeightUnit = "lb"
): CharacterProgression {
  const totalWorkouts = progress?.totalWorkouts ?? 0;
  const workoutsLast7Days = progress?.workoutsLast7Days ?? 0;
  const totalDurationMinutes = progress?.totalDurationMinutes ?? 0;
  const currentStreak = progress?.currentStreak ?? 0;
  const xpWorkoutDays = progress?.xpWorkoutDays ?? 0;
  const xpEligibleSets = progress?.xpEligibleSets ?? 0;
  const avgVolumePerWorkoutLb = progress?.avgVolumePerWorkoutLb ?? 0;
  const exercises = progress?.exercises ?? [];

  // Anti-spam caps: max 1 workout XP bonus per calendar day (must have >= 1 set)
  // and max 30 sets worth of set XP per calendar day.
  const totalXp =
    xpEligibleSets * 10 +
    xpWorkoutDays * 50 +
    exercises.length * 40 +
    currentStreak * 25;

  let level = 1;
  let remainingXp = totalXp;
  let xpForNextLevel = getXpNeededForLevel(level);

  while (remainingXp >= xpForNextLevel) {
    remainingXp -= xpForNextLevel;
    level += 1;
    xpForNextLevel = getXpNeededForLevel(level);
  }

  const levelProgress = xpForNextLevel > 0 ? remainingXp / xpForNextLevel : 0;

  // 1. Strength: derived from top 3 lifts' estimated 1RM
  const top1RMs = exercises
    .map((e) => e.bestEstimated1RM)
    .filter((v) => v > 0)
    .sort((a, b) => b - a);
  const best1RM = top1RMs[0] ?? 0;
  const top3Avg1RM =
    top1RMs.length > 0
      ? top1RMs.slice(0, 3).reduce((sum, val) => sum + val, 0) / Math.min(3, top1RMs.length)
      : 0;
  const strengthScore = clampScore((top3Avg1RM / 275) * 100);

  // 2. Endurance: derived from training minutes + completed workouts
  const enduranceScore = clampScore(
    (totalDurationMinutes / 1200) * 70 + (totalWorkouts / 30) * 30
  );

  // 3. Consistency: weekly adherence vs training_days + rest-aware streak
  const safeTargetDays = Math.max(1, Math.min(7, trainingDaysPerWeek));
  const weeklyAdherence = Math.min(1, workoutsLast7Days / safeTargetDays);
  const streakFactor = Math.min(1, currentStreak / 12);
  const consistencyScore = clampScore(weeklyAdherence * 55 + streakFactor * 45);

  // 4. Power: average volume per workout across recent sessions (18,000 lb/session ≈ 100)
  const powerScore = clampScore((avgVolumePerWorkoutLb / 18000) * 100);

  const attributes: CharacterAttribute[] = [
    {
      key: "strength",
      shortLabel: "STR",
      label: "Strength",
      score: strengthScore,
      detail: best1RM > 0 ? `${best1RM} ${unit} 1RM` : "No lifts yet",
      color: "#0f766e",
    },
    {
      key: "endurance",
      shortLabel: "END",
      label: "Endurance",
      score: enduranceScore,
      detail: formatDurationShort(totalDurationMinutes),
      color: "#2563eb",
    },
    {
      key: "consistency",
      shortLabel: "CON",
      label: "Consistency",
      score: consistencyScore,
      detail: `${workoutsLast7Days}/${safeTargetDays} this wk`,
      color: "#d97706",
    },
    {
      key: "power",
      shortLabel: "PWR",
      label: "Power",
      score: powerScore,
      detail:
        avgVolumePerWorkoutLb > 0
          ? `${avgVolumePerWorkoutLb.toLocaleString()} ${unit} / workout`
          : "No volume yet",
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
    attributes,
  };
}
