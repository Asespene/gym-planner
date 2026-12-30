import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  buildDossierBookmarks,
  type DossierBookmarkItem,
  DossierBookShell,
} from "../../../components/graal/DossierBook";
import { OakButton } from "../../../components/graal/GraalControls";
import { PixelIcon, PixelSprite } from "../../../components/graal/PixelArt";
import {
  SLIME_SPRITES,
  TENSURA_SLIME_SPRITES,
} from "../../../components/graal/pixelSprites";
import { MoreToolsModal } from "../../../components/MoreToolsModal";
import {
  fetchUnlockedAchievements,
  syncCharacterAchievements,
  UnlockedAchievementRow,
} from "../../../lib/supabase/achievements";
import {
  Character,
  fetchCharacter,
  updateCharacterCosmetics,
} from "../../../lib/supabase/characters";
import { fetchCharacterProgressData } from "../../../lib/supabase/workout_sessions";
import {
  ACHIEVEMENTS,
  AchievementDefinition,
  SPRITE_SKINS,
} from "../../../src/modules/rpg/achievements";
import { computeCharacterProgression } from "../../../src/modules/rpg/progression";
import { useRedeemCodesStore } from "../../../src/modules/settings/useRedeemCodesStore";
import { useWeightUnitStore } from "../../../src/modules/settings/useWeightUnitStore";
import { CharacterToolId } from "../../../src/modules/tools/registry";
import {
  getRecentToolOrder,
  useToolOrderStore,
} from "../../../src/modules/tools/useToolOrderStore";
import { tokens } from "../../../src/theme/tokens";

export default function AchievementsScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const characterId = Array.isArray(id) ? id[0] : id;
  const router = useRouter();

  const weightUnit = useWeightUnitStore((state) => state.unit);
  const bodyweightLb = useWeightUnitStore((state) => state.bodyweightLb);
  const redeemedSkinIds = useRedeemCodesStore((state) => state.redeemedSkinIds);
  const recentByCharacter = useToolOrderStore((state) => state.recentByCharacter);
  const recordToolUse = useToolOrderStore((state) => state.recordToolUse);
  const orderedTools = getRecentToolOrder(recentByCharacter, characterId);

  const [character, setCharacter] = useState<Character | null>(null);
  const [unlockedRows, setUnlockedRows] = useState<UnlockedAchievementRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isMoreToolsOpen, setIsMoreToolsOpen] = useState(false);
  const [savingCosmeticId, setSavingCosmeticId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<"all" | "unlocked" | "locked">("all");

  useFocusEffect(
    useCallback(() => {
      if (!characterId) {
        return;
      }
      let active = true;

      async function loadData() {
        try {
          setIsLoading(true);
          setLoadError(null);

          const charData = await fetchCharacter(characterId!);
          const progressData = await fetchCharacterProgressData(
            characterId!,
            charData.training_days,
            {
              bodyweightLb: bodyweightLb ?? undefined,
              unit: weightUnit,
            }
          );
          const progression = computeCharacterProgression(
            progressData,
            charData.training_days,
            weightUnit,
            bodyweightLb ?? undefined
          );
          await syncCharacterAchievements(characterId!, progressData, progression);
          const rows = await fetchUnlockedAchievements(characterId!);

          if (!active) {
            return;
          }
          setCharacter(charData);
          setUnlockedRows(rows);
        } catch (err) {
          console.error("Failed to load achievements:", err);
          if (active) {
            setLoadError("Could not load achievements right now.");
          }
        } finally {
          if (active) {
            setIsLoading(false);
          }
        }
      }

      void loadData();
      return () => {
        active = false;
      };
    }, [bodyweightLb, characterId, weightUnit])
  );

  const unlockedMap = useMemo(() => {
    const map = new Map<string, UnlockedAchievementRow>();
    for (const row of unlockedRows) {
      map.set(row.achievement_id, row);
    }
    return map;
  }, [unlockedRows]);

  const handleOpenTool = useCallback(
    (toolId: CharacterToolId) => {
      setIsMoreToolsOpen(false);
      if (characterId) {
        recordToolUse(characterId, toolId);
      }
      if (toolId === "achievements") {
        return;
      }
      switch (toolId) {
        case "plan":
          router.replace(`/characters/${characterId ?? ""}/plan`);
          return;
        case "history":
          router.replace(`/characters/${characterId ?? ""}/history`);
          return;
        case "progress":
          router.replace({
            pathname: "/characters/[id]/progress",
            params: { id: characterId ?? "" },
          });
          return;
        case "nutrition":
          router.replace({
            pathname: "/characters/[id]/nutrition",
            params: { id: characterId ?? "" },
          });
          return;
      }
    },
    [characterId, recordToolUse, router]
  );

  const bookmarks = useMemo<DossierBookmarkItem[]>(() => {
    return buildDossierBookmarks({
      toolOrder: orderedTools,
      onSelectTool: handleOpenTool,
      onOpenMoreTools: () => setIsMoreToolsOpen(true),
    });
  }, [handleOpenTool, orderedTools]);

  const handleGoOverview = useCallback(() => {
    if (!characterId) {
      router.replace("/(tabs)");
      return;
    }
    router.replace({
      pathname: "/characters/[id]",
      params: { id: characterId },
    });
  }, [characterId, router]);

  async function handleEquipSpriteSkin(skinId: string) {
    if (!characterId || savingCosmeticId) {
      return;
    }
    setSavingCosmeticId(skinId);
    try {
      await updateCharacterCosmetics(characterId, {
        equipped_sprite_skin: skinId,
      });
      setCharacter((prev) =>
        prev ? { ...prev, equipped_sprite_skin: skinId } : prev
      );
    } catch (err) {
      console.error("Failed to equip sprite skin:", err);
    } finally {
      setSavingCosmeticId(null);
    }
  }

  async function handleEquipScrollSkin(scrollId: string) {
    if (!characterId || savingCosmeticId) {
      return;
    }
    setSavingCosmeticId(scrollId);
    try {
      await updateCharacterCosmetics(characterId, {
        equipped_scroll_skin: scrollId,
      });
      setCharacter((prev) =>
        prev ? { ...prev, equipped_scroll_skin: scrollId } : prev
      );
    } catch (err) {
      console.error("Failed to equip scroll skin:", err);
    } finally {
      setSavingCosmeticId(null);
    }
  }

  const visibleAchievements = useMemo(() => {
    return ACHIEVEMENTS.filter((ach) => {
      const isUnlocked = unlockedMap.has(ach.id);
      if (filterMode === "unlocked") return isUnlocked;
      if (filterMode === "locked") return !isUnlocked;
      return true;
    });
  }, [filterMode, unlockedMap]);

  const unlockedCount = unlockedMap.size;
  const activeSpriteSkinId = character?.equipped_sprite_skin ?? SPRITE_SKINS[0].id;
  const activeScrollSkinId = character?.equipped_scroll_skin ?? "default";

  const visibleSkins = useMemo(() => {
    return SPRITE_SKINS.filter(
      (skin) =>
        !skin.exclusivePromoCode ||
        redeemedSkinIds.includes(skin.id) ||
        activeSpriteSkinId === skin.id
    );
  }, [activeSpriteSkinId, redeemedSkinIds]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <DossierBookShell
        title="ACHIEVEMENTS"
        subtitle={`${unlockedCount} / ${ACHIEVEMENTS.length} Unlocked`}
        activeBookmark="achievements"
        topLeftVariant="overview"
        onBack={handleGoOverview}
        backAccessibilityLabel="Go to main profile overview"
        bookmarks={bookmarks}
        ruledLineCount={20}
      >
        {isLoading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color={tokens.colors.surfaces.meadowBase} />
            <Text style={styles.stateText}>Loading achievements...</Text>
          </View>
        ) : loadError ? (
          <View style={styles.stateBox}>
            <Text style={styles.stateTitle}>{loadError}</Text>
            <OakButton label="Back to Overview" variant="secondary" onPress={handleGoOverview} />
          </View>
        ) : (
          <View style={styles.contentStack}>
            {/* Sprite Skins Wardrobe Strip */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionTitle, tokens.typography.crispPixelText]}>
                Sprite Skins
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.skinStrip}
              >
                {visibleSkins.map((skin) => {
                  const isExclusive = Boolean(skin.exclusivePromoCode);
                  const isUnlocked =
                    isExclusive ||
                    !skin.unlockAchievementId ||
                    unlockedMap.has(skin.unlockAchievementId);
                  const isEquipped = activeSpriteSkinId === skin.id;

                  return (
                    <Pressable
                      key={skin.id}
                      disabled={!isUnlocked || savingCosmeticId !== null}
                      onPress={() => void handleEquipSpriteSkin(skin.id)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isEquipped, disabled: !isUnlocked }}
                      style={({ pressed }) => [
                        styles.skinTile,
                        isEquipped && styles.skinTileEquipped,
                        !isUnlocked && styles.skinTileLocked,
                        pressed && isUnlocked && styles.pressed,
                        Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                      ]}
                    >
                      <View style={styles.skinSpriteWrap}>
                        {skin.spriteSet === "tensura" ? (
                          <PixelSprite
                            rows={TENSURA_SLIME_SPRITES.hopA.rows}
                            palette={TENSURA_SLIME_SPRITES.hopA.palette}
                            pixelSize={2}
                          />
                        ) : (
                          <PixelSprite
                            rows={SLIME_SPRITES.hopA.rows}
                            palette={{
                              K: tokens.colors.hardware.pixelInk,
                              D: skin.deep,
                              S: skin.shade,
                              B: skin.main,
                              L: skin.light,
                              W: tokens.colors.text.onDark,
                            }}
                            pixelSize={2}
                          />
                        )}
                      </View>
                      <Text
                        style={[
                          styles.skinName,
                          isEquipped && styles.skinNameEquipped,
                        ]}
                        numberOfLines={1}
                      >
                        {skin.name}
                      </Text>
                      <Text style={styles.skinStatus}>
                        {isEquipped
                          ? "Equipped"
                          : isExclusive
                            ? "Exclusive"
                            : isUnlocked
                              ? "Tap to wear"
                              : "Locked"}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            {/* Filter Pills */}
            <View style={styles.filterRow}>
              {(
                [
                  { id: "all", label: `All (${ACHIEVEMENTS.length})` },
                  { id: "unlocked", label: `Unlocked (${unlockedCount})` },
                  { id: "locked", label: `Locked (${ACHIEVEMENTS.length - unlockedCount})` },
                ] as const
              ).map((tab) => {
                const selected = filterMode === tab.id;
                return (
                  <Pressable
                    key={tab.id}
                    onPress={() => setFilterMode(tab.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.filterPill,
                      selected && styles.filterPillActive,
                      pressed && styles.pressed,
                      Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterPillText,
                        tokens.typography.crispPixelText,
                        selected && styles.filterPillTextActive,
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Achievements List */}
            {visibleAchievements.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  {filterMode === "unlocked"
                    ? "Complete your first workout to unlock your first achievement."
                    : "You unlocked every achievement in this book!"}
                </Text>
              </View>
            ) : (
              <View style={styles.cardsList}>
                {visibleAchievements.map((ach: AchievementDefinition) => {
                  const row = unlockedMap.get(ach.id);
                  const isUnlocked = Boolean(row);
                  const isSpriteReward =
                    ach.rewardType === "sprite_skin" && Boolean(ach.rewardId);
                  const isScrollReward =
                    ach.rewardType === "scroll_skin" && Boolean(ach.rewardId);
                  const isEquipped =
                    (isSpriteReward && activeSpriteSkinId === ach.rewardId) ||
                    (isScrollReward && activeScrollSkinId === ach.rewardId);

                  return (
                    <View
                      key={ach.id}
                      style={[
                        styles.achCard,
                        isUnlocked ? styles.achCardUnlocked : styles.achCardLocked,
                      ]}
                    >
                      <View style={styles.achTopRow}>
                        <View
                          style={[
                            styles.achIconBox,
                            isUnlocked && { borderColor: ach.accentColor },
                          ]}
                        >
                          <PixelIcon
                            name={ach.icon}
                            color={
                              isUnlocked
                                ? ach.accentColor
                                : tokens.colors.text.mutedOnDark
                            }
                            pixelSize={2}
                          />
                        </View>
                        <View style={styles.achCopy}>
                          <Text
                            style={[
                              styles.achTitle,
                              tokens.typography.crispPixelText,
                              !isUnlocked && styles.achTitleLocked,
                            ]}
                          >
                            {ach.title}
                          </Text>
                          <Text style={styles.achDesc}>{ach.description}</Text>
                        </View>
                      </View>

                      <View style={styles.achFooter}>
                        <Text style={styles.achRewardText} numberOfLines={1}>
                          Reward: {ach.rewardLabel}
                        </Text>

                        {isUnlocked && (isSpriteReward || isScrollReward) ? (
                          <Pressable
                            onPress={() => {
                              if (isSpriteReward && ach.rewardId) {
                                void handleEquipSpriteSkin(ach.rewardId);
                              } else if (isScrollReward && ach.rewardId) {
                                void handleEquipScrollSkin(ach.rewardId);
                              }
                            }}
                            disabled={isEquipped || savingCosmeticId !== null}
                            accessibilityRole="button"
                            style={({ pressed }) => [
                              styles.equipChip,
                              isEquipped && styles.equipChipDone,
                              pressed && styles.pressed,
                            ]}
                          >
                            <Text
                              style={[
                                styles.equipChipText,
                                tokens.typography.crispPixelText,
                              ]}
                            >
                              {isEquipped ? "Equipped" : "Equip"}
                            </Text>
                          </Pressable>
                        ) : (
                          <Text
                            style={[
                              styles.statusLabel,
                              tokens.typography.crispPixelText,
                              isUnlocked && styles.statusLabelUnlocked,
                            ]}
                          >
                            {isUnlocked ? "Unlocked" : "Locked"}
                          </Text>
                        )}
                      </View>
                    </View>
                  );
                })}
              </View>
            )}
          </View>
        )}
      </DossierBookShell>

      <MoreToolsModal
        visible={isMoreToolsOpen}
        toolOrder={orderedTools}
        onClose={() => setIsMoreToolsOpen(false)}
        onSelectTool={handleOpenTool}
      />
    </>
  );
}

const styles = StyleSheet.create({
  stateBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: tokens.spacing.xl,
    gap: tokens.spacing.md,
  },
  stateTitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    textAlign: "center",
  },
  stateText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
  contentStack: {
    gap: tokens.spacing.md,
  },
  sectionBlock: {
    gap: tokens.spacing.xs + 2,
  },
  sectionTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  skinStrip: {
    gap: tokens.spacing.xs + 2,
    paddingVertical: 2,
  },
  skinTile: {
    width: 102,
    minHeight: 92,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.xs + 2,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
  },
  skinTileEquipped: {
    borderColor: tokens.colors.semantic.gralatGold,
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },
  skinTileLocked: {
    opacity: tokens.disabledOpacity,
  },
  skinSpriteWrap: {
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  skinName: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 12,
    lineHeight: 15,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    textAlign: "center",
  },
  skinNameEquipped: {
    color: tokens.colors.text.gralatGold,
  },
  skinStatus: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    lineHeight: 14,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  filterRow: {
    flexDirection: "row",
    gap: tokens.spacing.xs,
  },
  filterPill: {
    flex: 1,
    minHeight: 40,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: tokens.spacing.xs,
  },
  filterPillActive: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  filterPillText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  filterPillTextActive: {
    color: tokens.colors.text.gralatGold,
  },
  emptyCard: {
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.md,
  },
  emptyText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
    textAlign: "center",
  },
  cardsList: {
    gap: tokens.spacing.sm,
  },
  achCard: {
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.sm + 2,
    gap: tokens.spacing.sm,
  },
  achCardUnlocked: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  achCardLocked: {
    opacity: 0.72,
  },
  achTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  achIconBox: {
    width: 40,
    height: 40,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.trimOak,
    alignItems: "center",
    justifyContent: "center",
  },
  achCopy: {
    flex: 1,
    gap: 2,
  },
  achTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  achTitleLocked: {
    color: tokens.colors.text.onDark,
  },
  achDesc: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  achFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
    borderTopWidth: 1,
    borderTopColor: tokens.colors.surfaces.hudDeep,
    paddingTop: tokens.spacing.xs + 2,
  },
  achRewardText: {
    flex: 1,
    fontFamily: tokens.typography.fonts.body,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
    color: tokens.colors.text.onDark,
  },
  equipChip: {
    minHeight: 32,
    paddingHorizontal: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.meadowBase,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  equipChipDone: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGreen,
  },
  equipChipText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  statusLabel: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnDark,
  },
  statusLabelUnlocked: {
    color: tokens.colors.semantic.gralatGreenLight,
  },
  pressed: {
    opacity: 0.85,
  },
});
