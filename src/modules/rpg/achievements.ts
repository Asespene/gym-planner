import { CharacterProgressData } from "../../../lib/supabase/workout_sessions";
import { resolveExercise } from "../../data/exercises";
import { tokens } from "../../theme/tokens";
import { CharacterProgression } from "./progression";

export interface SpriteSkinDefinition {
  id: string;
  name: string;
  light: string;
  main: string;
  shade: string;
  deep: string;
  unlockAchievementId?: string;
  exclusivePromoCode?: string;
  spriteSet?: "slime" | "tensura";
}

export interface ScrollSkinDefinition {
  id: string;
  name: string;
  unlockAchievementId?: string;
}

export type AchievementRewardType =
  | "sprite_skin"
  | "scroll_skin"
  | "badge"
  | "cover_frame"
  | "companion_slot";

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  rewardLabel: string;
  rewardType: AchievementRewardType;
  rewardId?: string;
  icon: "trophy" | "shield" | "sword" | "fist" | "calendar" | "check" | "lantern";
  accentColor: string;
}

export const SPRITE_SKINS: SpriteSkinDefinition[] = [
  {
    id: "sky",
    name: "Sky Slime",
    light: tokens.colors.semantic.pondBlueLight,
    main: tokens.colors.semantic.pondBlue,
    shade: tokens.colors.rarity.blueShade,
    deep: tokens.colors.rarity.blueDeep,
  },
  {
    id: "meadow",
    name: "Meadow Slime",
    light: tokens.colors.semantic.gralatGreenLight,
    main: tokens.colors.semantic.gralatGreen,
    shade: tokens.colors.surfaces.meadowBase,
    deep: tokens.colors.surfaces.meadowDeep,
  },
  {
    id: "crimson",
    name: "Crimson Slime",
    light: tokens.colors.semantic.heartRedLight,
    main: tokens.colors.semantic.heartRed,
    shade: tokens.colors.rarity.redShade,
    deep: tokens.colors.rarity.redDeep,
  },
  {
    id: "gold",
    name: "Gold Slime",
    light: tokens.colors.semantic.gralatGoldLight,
    main: tokens.colors.semantic.gralatGold,
    shade: tokens.colors.rarity.goldShade,
    deep: tokens.colors.rarity.goldDeep,
  },
  {
    id: "tier_b_cobalt",
    name: "Warrior Cobalt",
    light: tokens.colors.semantic.pondBlueLight,
    main: tokens.colors.rarity.blueShade,
    shade: tokens.colors.rarity.blueDeep,
    deep: tokens.colors.surfaces.hudDeep,
    unlockAchievementId: "tier_b",
  },
  {
    id: "tier_a_gilded",
    name: "Champion Gilded",
    light: tokens.colors.semantic.gralatGoldLight,
    main: tokens.colors.semantic.gralatGold,
    shade: tokens.colors.surfaces.oakBase,
    deep: tokens.colors.rarity.goldDeep,
    unlockAchievementId: "tier_a",
  },
  {
    id: "tier_s_inferno",
    name: "Legend Crimson",
    light: tokens.colors.semantic.gralatGoldLight,
    main: tokens.colors.semantic.heartRed,
    shade: tokens.colors.rarity.redShade,
    deep: tokens.colors.rarity.redDeep,
    unlockAchievementId: "tier_s",
  },
  {
    id: "tier_ss_obsidian",
    name: "Warlord Obsidian",
    light: tokens.colors.rarity.blackLight,
    main: tokens.colors.rarity.black,
    shade: tokens.colors.rarity.blackShade,
    deep: tokens.colors.rarity.blackDeep,
    unlockAchievementId: "tier_ss",
  },
  {
    id: "tier_sss_prism",
    name: "Mythic Prism",
    light: tokens.colors.rarity.purpleLight,
    main: tokens.colors.rarity.purple,
    shade: tokens.colors.rarity.purpleShade,
    deep: tokens.colors.rarity.purpleDeep,
    unlockAchievementId: "tier_sss",
  },
  {
    id: "bodyweight_jade",
    name: "Jade Calisthenics",
    light: tokens.colors.semantic.gralatGreenLight,
    main: tokens.colors.surfaces.meadowLight,
    shade: tokens.colors.surfaces.meadowBase,
    deep: tokens.colors.surfaces.meadowDeep,
    unlockAchievementId: "rep_master",
  },
  {
    id: "balanced_royal",
    name: "Royal Balanced",
    light: tokens.colors.semantic.gralatGoldLight,
    main: tokens.colors.rarity.purple,
    shade: tokens.colors.rarity.blueShade,
    deep: tokens.colors.rarity.purpleDeep,
    unlockAchievementId: "balanced_build",
  },
  {
    id: "exclusive_xixak",
    name: "Xixak Crown",
    light: tokens.colors.semantic.gralatGoldLight,
    main: tokens.colors.rarity.purple,
    shade: tokens.colors.rarity.purpleShade,
    deep: tokens.colors.surfaces.hudDeep,
    exclusivePromoCode: "XIXAK",
  },
  {
    id: "exclusive_founder",
    name: "Founder Eclipse",
    light: tokens.colors.semantic.gralatGold,
    main: tokens.colors.rarity.black,
    shade: tokens.colors.rarity.redShade,
    deep: tokens.colors.rarity.blackDeep,
    exclusivePromoCode: "FOUNDER",
  },
  {
    id: "exclusive_tensura",
    name: "Tensura Royal",
    light: tokens.colors.semantic.pondBlueLight,
    main: tokens.colors.semantic.pondBlue,
    shade: tokens.colors.rarity.blueShade,
    deep: tokens.colors.rarity.blueDeep,
    exclusivePromoCode: "TENSURA",
    spriteSet: "tensura",
  },
];

export function redeemPromoCodeMatch(rawCode: string): SpriteSkinDefinition | null {
  const normalized = rawCode.trim().toUpperCase();
  if (!normalized) {
    return null;
  }
  return (
    SPRITE_SKINS.find(
      (skin) => skin.exclusivePromoCode && skin.exclusivePromoCode === normalized
    ) ?? null
  );
}

export const SCROLL_SKINS: ScrollSkinDefinition[] = [
  { id: "default", name: "Classic Parchment" },
  {
    id: "starter_oak",
    name: "Guild Oak Scroll",
    unlockAchievementId: "first_quest",
  },
  {
    id: "parchment_gold",
    name: "Gilded Parchment Scroll",
    unlockAchievementId: "iron_habit",
  },
  {
    id: "obsidian_seal",
    name: "Obsidian Seal Scroll",
    unlockAchievementId: "unbroken",
  },
];

export function getSpriteSkinById(skinId?: string | null): SpriteSkinDefinition {
  return SPRITE_SKINS.find((skin) => skin.id === skinId) ?? SPRITE_SKINS[0];
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: "first_quest",
    title: "First Workout",
    description: "Complete your first logged workout.",
    rewardLabel: "Guild Oak Scroll skin",
    rewardType: "scroll_skin",
    rewardId: "starter_oak",
    icon: "check",
    accentColor: tokens.colors.semantic.gralatGreenLight,
  },
  {
    id: "week_warrior",
    title: "Week Warrior",
    description: "Hit your weekly workout-day goal once.",
    rewardLabel: "Bookmark badge",
    rewardType: "badge",
    icon: "calendar",
    accentColor: tokens.colors.semantic.pondBlueLight,
  },
  {
    id: "iron_habit",
    title: "Iron Habit",
    description: "Reach a 4-week consistency streak.",
    rewardLabel: "Gilded Parchment Scroll skin",
    rewardType: "scroll_skin",
    rewardId: "parchment_gold",
    icon: "shield",
    accentColor: tokens.colors.semantic.gralatGold,
  },
  {
    id: "unbroken",
    title: "Unbroken",
    description: "Reach a 12-week consistency streak.",
    rewardLabel: "Obsidian Seal Scroll skin",
    rewardType: "scroll_skin",
    rewardId: "obsidian_seal",
    icon: "shield",
    accentColor: tokens.colors.rarity.blackLight,
  },
  {
    id: "heavy_lifter",
    title: "Heavy Lifter",
    description: "Log lifts across all 5 main movement patterns (squat, hinge, push, overhead, pull).",
    rewardLabel: "Heavy Lifter badge",
    rewardType: "badge",
    icon: "fist",
    accentColor: tokens.colors.semantic.heartRedLight,
  },
  {
    id: "rep_master",
    title: "Rep Master",
    description: "Log bodyweight exercises across at least 3 sessions.",
    rewardLabel: "Jade Calisthenics sprite skin",
    rewardType: "sprite_skin",
    rewardId: "bodyweight_jade",
    icon: "sword",
    accentColor: tokens.colors.semantic.gralatGreenLight,
  },
  {
    id: "tier_b",
    title: "Tier B — Warrior",
    description: "Reach Level 20.",
    rewardLabel: "Warrior Cobalt sprite skin",
    rewardType: "sprite_skin",
    rewardId: "tier_b_cobalt",
    icon: "trophy",
    accentColor: tokens.colors.semantic.pondBlueLight,
  },
  {
    id: "tier_a",
    title: "Tier A — Champion",
    description: "Reach Level 35.",
    rewardLabel: "Champion Gilded sprite skin",
    rewardType: "sprite_skin",
    rewardId: "tier_a_gilded",
    icon: "trophy",
    accentColor: tokens.colors.semantic.gralatGold,
  },
  {
    id: "tier_s",
    title: "Tier S — Legend",
    description: "Reach Level 55.",
    rewardLabel: "Legend Crimson sprite skin",
    rewardType: "sprite_skin",
    rewardId: "tier_s_inferno",
    icon: "trophy",
    accentColor: tokens.colors.semantic.heartRedLight,
  },
  {
    id: "tier_ss",
    title: "Tier SS — Warlord",
    description: "Reach Level 75.",
    rewardLabel: "Warlord Obsidian sprite skin",
    rewardType: "sprite_skin",
    rewardId: "tier_ss_obsidian",
    icon: "trophy",
    accentColor: tokens.colors.rarity.blackLight,
  },
  {
    id: "tier_sss",
    title: "Tier SSS — Mythic",
    description: "Reach Level 92.",
    rewardLabel: "Mythic Prism sprite skin",
    rewardType: "sprite_skin",
    rewardId: "tier_sss_prism",
    icon: "trophy",
    accentColor: tokens.colors.rarity.purpleLight,
  },
  {
    id: "century",
    title: "Century Club",
    description: "Log 1,000 total valid sets.",
    rewardLabel: "Gralat Dossier cover frame",
    rewardType: "cover_frame",
    icon: "lantern",
    accentColor: tokens.colors.semantic.gralatGoldLight,
  },
  {
    id: "explorer",
    title: "Explorer",
    description: "Log 25 different exercises.",
    rewardLabel: "Companion slot unlock (coming soon)",
    rewardType: "companion_slot",
    icon: "lantern",
    accentColor: tokens.colors.semantic.pondBlueLight,
  },
  {
    id: "balanced_build",
    title: "Balanced Build",
    description: "Reach 60+ in Strength, Stamina, Consistency, and Power at the same time.",
    rewardLabel: "Royal Balanced sprite skin",
    rewardType: "sprite_skin",
    rewardId: "balanced_royal",
    icon: "shield",
    accentColor: tokens.colors.rarity.purpleLight,
  },
  {
    id: "form_c",
    title: "Form Rank C",
    description: "Reach an average stat Form score of 40+.",
    rewardLabel: "Form C badge",
    rewardType: "badge",
    icon: "check",
    accentColor: tokens.colors.semantic.gralatGreenLight,
  },
  {
    id: "form_b",
    title: "Form Rank B",
    description: "Reach an average stat Form score of 60+.",
    rewardLabel: "Form B badge",
    rewardType: "badge",
    icon: "check",
    accentColor: tokens.colors.semantic.pondBlueLight,
  },
  {
    id: "form_a",
    title: "Form Rank A",
    description: "Reach an average stat Form score of 75+.",
    rewardLabel: "Form A badge",
    rewardType: "badge",
    icon: "check",
    accentColor: tokens.colors.semantic.gralatGold,
  },
  {
    id: "form_s",
    title: "Form Rank S",
    description: "Reach an average stat Form score of 90+.",
    rewardLabel: "Form S badge",
    rewardType: "badge",
    icon: "trophy",
    accentColor: tokens.colors.semantic.heartRedLight,
  },
];

export const ACHIEVEMENTS_BY_ID: Record<string, AchievementDefinition> =
  Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

export function evaluateEligibleAchievements(
  progress: CharacterProgressData,
  progression: CharacterProgression
): string[] {
  const met: string[] = [];

  if (progress.totalWorkouts >= 1) {
    met.push("first_quest");
  }
  if (progress.weeklyStreakWeeks >= 1) {
    met.push("week_warrior");
  }
  if (progress.weeklyStreakWeeks >= 4) {
    met.push("iron_habit");
  }
  if (progress.weeklyStreakWeeks >= 12) {
    met.push("unbroken");
  }

  const patternsSeen = new Set<string>();
  const bwSessionIds = new Set<string>();
  for (const ex of progress.exercises) {
    const meta = resolveExercise(ex.exerciseName);
    if (meta.pattern !== "accessory") {
      patternsSeen.add(meta.pattern);
    }
    if (meta.isBodyweight) {
      for (const s of ex.sessions) {
        bwSessionIds.add(s.sessionId);
      }
    }
  }
  if (
    patternsSeen.has("squat") &&
    patternsSeen.has("hinge") &&
    patternsSeen.has("push") &&
    patternsSeen.has("ohp") &&
    patternsSeen.has("pull")
  ) {
    met.push("heavy_lifter");
  }
  if (bwSessionIds.size >= 3) {
    met.push("rep_master");
  }

  if (progression.level >= 20) met.push("tier_b");
  if (progression.level >= 35) met.push("tier_a");
  if (progression.level >= 55) met.push("tier_s");
  if (progression.level >= 75) met.push("tier_ss");
  if (progression.level >= 92) met.push("tier_sss");

  if (progress.totalSets >= 1000) {
    met.push("century");
  }
  if (progress.exercises.length >= 25) {
    met.push("explorer");
  }

  if (progression.attributes.every((a) => a.score >= 60)) {
    met.push("balanced_build");
  }

  if (progression.formScore >= 40) met.push("form_c");
  if (progression.formScore >= 60) met.push("form_b");
  if (progression.formScore >= 75) met.push("form_a");
  if (progression.formScore >= 90) met.push("form_s");

  return met;
}
