import {
  AchievementDefinition,
  ACHIEVEMENTS_BY_ID,
  evaluateEligibleAchievements,
} from "../../src/modules/rpg/achievements";
import { CharacterProgression } from "../../src/modules/rpg/progression";
import { supabase } from "./client";
import { CharacterProgressData } from "./workout_sessions";

export interface UnlockedAchievementRow {
  id: string;
  character_id: string;
  achievement_id: string;
  unlocked_at: string;
}

export async function fetchUnlockedAchievements(
  characterId: string
): Promise<UnlockedAchievementRow[]> {
  if (!characterId) {
    return [];
  }

  const { data, error } = await supabase
    .from("user_achievements")
    .select("id, character_id, achievement_id, unlocked_at")
    .eq("character_id", characterId)
    .order("unlocked_at", { ascending: false });

  if (error) {
    console.error("Failed to fetch user achievements:", error);
    return [];
  }

  return (data ?? []) as UnlockedAchievementRow[];
}

/**
 * Evaluates current progression against achievements, inserts any newly earned
 * rows into user_achievements (permanent once unlocked), and returns the newly
 * unlocked achievement definitions for celebration UI.
 */
export async function syncCharacterAchievements(
  characterId: string,
  progress: CharacterProgressData,
  progression: CharacterProgression
): Promise<AchievementDefinition[]> {
  if (!characterId) {
    return [];
  }

  const existing = await fetchUnlockedAchievements(characterId);
  const unlockedSet = new Set(existing.map((row) => row.achievement_id));
  const eligibleIds = evaluateEligibleAchievements(progress, progression);
  const newlyMetIds = eligibleIds.filter((id) => !unlockedSet.has(id));

  if (newlyMetIds.length === 0) {
    return [];
  }

  const rowsToInsert = newlyMetIds.map((achievementId) => ({
    character_id: characterId,
    achievement_id: achievementId,
  }));

  const { error } = await supabase
    .from("user_achievements")
    .upsert(rowsToInsert, {
      onConflict: "character_id,achievement_id",
      ignoreDuplicates: true,
    });

  if (error) {
    console.error("Failed to persist unlocked achievements:", error);
    return [];
  }

  return newlyMetIds
    .map((id) => ACHIEVEMENTS_BY_ID[id])
    .filter((item): item is AchievementDefinition => Boolean(item));
}
