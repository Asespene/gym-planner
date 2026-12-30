import { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import {
  AchievementDefinition,
  getSpriteSkinById,
} from "../../src/modules/rpg/achievements";
import {
  CharacterProgression,
  SessionXpBreakdown,
} from "../../src/modules/rpg/progression";
import { tokens } from "../../src/theme/tokens";
import { getGuildRankLetterForLevel } from "./AdventurerGuildCard";
import { OakButton } from "./GraalControls";
import { getGralatTierForLevel, GraalXpBar } from "./GraalHudElements";
import { PixelGralat, PixelIcon, PixelSprite, PixelStarGlint } from "./PixelArt";
import { SLIME_SPRITES } from "./pixelSprites";

export interface VictoryScrollData {
  routineName: string;
  totalSets: number;
  exerciseCount: number;
  elapsedLabel: string;
  xpBreakdown: SessionXpBreakdown;
  previousLevel: number;
  progression: CharacterProgression;
  newlyUnlocked: AchievementDefinition[];
}

interface VictoryScrollModalProps {
  visible: boolean;
  data: VictoryScrollData | null;
  onEquipReward?: (achievement: AchievementDefinition) => Promise<void> | void;
  onContinue: () => void;
}

function ScrollCap({ position }: { position: "top" | "bottom" }) {
  return (
    <View
      style={[
        styles.rollerRow,
        position === "bottom" && styles.rollerRowBottom,
      ]}
      accessibilityElementsHidden
    >
      <View style={styles.rollerKnob} />
      <View style={styles.rollerShaft}>
        <View style={styles.rollerHighlight} />
        <View style={styles.rollerShade} />
      </View>
      <View style={styles.rollerKnob} />
    </View>
  );
}

export function VictoryScrollModal({
  visible,
  data,
  onEquipReward,
  onContinue,
}: VictoryScrollModalProps) {
  const reducedMotion = useReducedMotion();
  const [animatedProgress, setAnimatedProgress] = useState(0);
  const [equippedIds, setEquippedIds] = useState<Record<string, boolean>>({});
  const [equippingId, setEquippingId] = useState<string | null>(null);
  const [prevVisible, setPrevVisible] = useState(visible);

  if (visible !== prevVisible) {
    setPrevVisible(visible);
    setAnimatedProgress(visible && data && reducedMotion ? data.progression.levelProgress : 0);
    if (!visible) {
      setEquippedIds({});
    }
  }

  useEffect(() => {
    if (!visible || !data || reducedMotion) {
      return;
    }

    const target = data.progression.levelProgress;
    const startTimer = setTimeout(() => {
      setAnimatedProgress(target);
    }, 180);

    return () => clearTimeout(startTimer);
  }, [data, reducedMotion, visible]);

  if (!data) {
    return null;
  }

  const { progression, xpBreakdown, newlyUnlocked } = data;
  const tier = getGralatTierForLevel(progression.level);
  const rankLetter = getGuildRankLetterForLevel(progression.level);
  const didLevelUp = progression.level > data.previousLevel;

  async function handleEquipPress(achievement: AchievementDefinition) {
    if (!onEquipReward || equippingId) {
      return;
    }
    setEquippingId(achievement.id);
    try {
      await onEquipReward(achievement);
      setEquippedIds((prev) => ({ ...prev, [achievement.id]: true }));
    } finally {
      setEquippingId(null);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? "none" : "fade"}
      onRequestClose={onContinue}
    >
      <View style={styles.overlay}>
        <View style={styles.scrollOuter}>
          <ScrollCap position="top" />

          <View style={styles.scrollParchment}>
            <ScrollView
              contentContainerStyle={styles.scrollBody}
              showsVerticalScrollIndicator={false}
            >
              {/* Header Banner */}
              <View style={styles.bannerHeader}>
                <View style={styles.bannerTitleRow}>
                  <PixelGralat color={tier.gem} pixelSize={2} />
                  <Text
                    style={[styles.bannerTitle, tokens.typography.crispPixelText]}
                  >
                    {didLevelUp ? "LEVEL UP!" : "WORKOUT COMPLETE"}
                  </Text>
                  <PixelStarGlint pixelSize={1} />
                </View>
                <Text style={styles.routineSubtitle} numberOfLines={2}>
                  {data.routineName}
                </Text>
              </View>

              {/* Compact Summary Strip */}
              <View style={styles.summaryStrip}>
                <View style={styles.summaryCell}>
                  <Text
                    style={[styles.summaryNum, tokens.typography.crispPixelText]}
                  >
                    {data.totalSets}
                  </Text>
                  <Text style={styles.summaryLabel}>Sets</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryCell}>
                  <Text
                    style={[styles.summaryNum, tokens.typography.crispPixelText]}
                  >
                    {data.exerciseCount}
                  </Text>
                  <Text style={styles.summaryLabel}>Lifts</Text>
                </View>
                <View style={styles.summaryDivider} />
                <View style={styles.summaryCell}>
                  <Text
                    style={[styles.summaryNum, tokens.typography.crispPixelText]}
                  >
                    {data.elapsedLabel}
                  </Text>
                  <Text style={styles.summaryLabel}>Time</Text>
                </View>
              </View>

              {/* XP Earned Breakdown Ledger */}
              <View style={styles.ledgerBox}>
                <Text
                  style={[styles.ledgerTitle, tokens.typography.crispPixelText]}
                >
                  XP EARNED
                </Text>

                {xpBreakdown.fullRateSets > 0 ? (
                  <View style={styles.ledgerRow}>
                    <Text style={styles.ledgerLabel}>
                      {xpBreakdown.fullRateSets} sets × 10 XP
                    </Text>
                    <Text
                      style={[styles.ledgerVal, tokens.typography.crispPixelText]}
                    >
                      +{xpBreakdown.fullRateSets * 10}
                    </Text>
                  </View>
                ) : null}

                {xpBreakdown.diminishedSets > 0 ? (
                  <View style={styles.ledgerRow}>
                    <Text style={styles.ledgerLabel}>
                      {xpBreakdown.diminishedSets} bonus sets × 5 XP
                    </Text>
                    <Text
                      style={[styles.ledgerVal, tokens.typography.crispPixelText]}
                    >
                      +{xpBreakdown.diminishedSets * 5}
                    </Text>
                  </View>
                ) : null}

                {xpBreakdown.dailyXp > 0 ? (
                  <View style={styles.ledgerRow}>
                    <Text style={styles.ledgerLabel}>Daily workout finish</Text>
                    <Text
                      style={[styles.ledgerVal, tokens.typography.crispPixelText]}
                    >
                      +{xpBreakdown.dailyXp}
                    </Text>
                  </View>
                ) : null}

                {xpBreakdown.freshExerciseXp > 0 ? (
                  <View style={styles.ledgerRow}>
                    <Text style={styles.ledgerLabel}>Fresh exercises</Text>
                    <Text
                      style={[styles.ledgerVal, tokens.typography.crispPixelText]}
                    >
                      +{xpBreakdown.freshExerciseXp}
                    </Text>
                  </View>
                ) : null}

                {xpBreakdown.prXp > 0 ? (
                  <View style={styles.ledgerRow}>
                    <Text style={styles.ledgerLabel}>Confirmed PR bonus</Text>
                    <Text
                      style={[styles.ledgerVal, tokens.typography.crispPixelText]}
                    >
                      +{xpBreakdown.prXp}
                    </Text>
                  </View>
                ) : null}

                {xpBreakdown.weeklyStreakXp > 0 ? (
                  <View style={styles.ledgerRow}>
                    <Text style={styles.ledgerLabel}>Weekly streak bonus</Text>
                    <Text
                      style={[styles.ledgerVal, tokens.typography.crispPixelText]}
                    >
                      +{xpBreakdown.weeklyStreakXp}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.ledgerTotalRow}>
                  <Text
                    style={[
                      styles.ledgerTotalLabel,
                      tokens.typography.crispPixelText,
                    ]}
                  >
                    TOTAL
                  </Text>
                  <Text
                    style={[
                      styles.ledgerTotalVal,
                      tokens.typography.crispPixelText,
                    ]}
                  >
                    +{xpBreakdown.totalXp} XP
                  </Text>
                </View>
              </View>

              {/* Level & Animated XP Bar */}
              <View style={styles.levelPanel}>
                <View style={styles.levelTopRow}>
                  <Text
                    style={[styles.levelBadge, tokens.typography.crispPixelText]}
                  >
                    Lv. {progression.level} — Tier {rankLetter}
                  </Text>
                  <Text style={styles.levelTitleText}>{progression.title}</Text>
                </View>
                <GraalXpBar
                  level={progression.level}
                  label={
                    progression.level >= 100
                      ? "Max Level"
                      : `XP to Lv. ${progression.level + 1}`
                  }
                  valueLabel={`${progression.xpIntoLevel} / ${progression.xpForNextLevel} XP`}
                  progress={animatedProgress}
                />
              </View>

              {/* Newly Unlocked Achievements */}
              {newlyUnlocked.length > 0 ? (
                <View style={styles.unlocksSection}>
                  <Text
                    style={[
                      styles.unlocksTitle,
                      tokens.typography.crispPixelText,
                    ]}
                  >
                    NEW UNLOCKS ({newlyUnlocked.length})
                  </Text>
                  {newlyUnlocked.map((ach) => {
                    const isEquippable =
                      (ach.rewardType === "sprite_skin" ||
                        ach.rewardType === "scroll_skin") &&
                      Boolean(ach.rewardId) &&
                      Boolean(onEquipReward);
                    const isEquipped = Boolean(equippedIds[ach.id]);
                    const previewSkin =
                      ach.rewardType === "sprite_skin" && ach.rewardId
                        ? getSpriteSkinById(ach.rewardId)
                        : null;

                    return (
                      <View key={ach.id} style={styles.unlockCard}>
                        <View style={styles.unlockCardTop}>
                          <View style={styles.unlockIconWell}>
                            {previewSkin ? (
                              <PixelSprite
                                rows={SLIME_SPRITES.hopA.rows}
                                palette={{
                                  K: tokens.colors.hardware.pixelInk,
                                  D: previewSkin.deep,
                                  S: previewSkin.shade,
                                  B: previewSkin.main,
                                  L: previewSkin.light,
                                  W: tokens.colors.text.onDark,
                                }}
                                pixelSize={2}
                              />
                            ) : (
                              <PixelIcon
                                name={ach.icon}
                                color={ach.accentColor}
                                pixelSize={2}
                              />
                            )}
                          </View>
                          <View style={styles.unlockCopy}>
                            <Text
                              style={[
                                styles.unlockName,
                                tokens.typography.crispPixelText,
                              ]}
                            >
                              {ach.title}
                            </Text>
                            <Text style={styles.unlockReward}>
                              Reward: {ach.rewardLabel}
                            </Text>
                          </View>
                        </View>

                        {isEquippable ? (
                          <Pressable
                            onPress={() => void handleEquipPress(ach)}
                            disabled={isEquipped || equippingId !== null}
                            accessibilityRole="button"
                            style={({ pressed }) => [
                              styles.equipBtn,
                              isEquipped && styles.equipBtnDone,
                              pressed && styles.equipBtnPressed,
                              Platform.OS === "web"
                                ? ({ outlineStyle: "none" } as object)
                                : null,
                            ]}
                          >
                            <Text
                              style={[
                                styles.equipBtnText,
                                tokens.typography.crispPixelText,
                              ]}
                            >
                              {isEquipped
                                ? "Equipped"
                                : equippingId === ach.id
                                  ? "Equipping..."
                                  : "Equip Now"}
                            </Text>
                          </Pressable>
                        ) : null}
                      </View>
                    );
                  })}
                </View>
              ) : null}

              <OakButton
                label="Continue"
                variant="primary"
                onPress={onContinue}
                leftIcon={<PixelIcon name="check" pixelSize={2} />}
                style={styles.continueBtn}
              />
            </ScrollView>
          </View>

          <ScrollCap position="bottom" />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.modalScrim,
    justifyContent: "center",
    alignItems: "center",
    padding: tokens.spacing.md,
  },
  scrollOuter: {
    width: "100%",
    maxWidth: 400,
    maxHeight: "90%",
  },
  rollerRow: {
    flexDirection: "row",
    alignItems: "center",
    zIndex: 2,
  },
  rollerRowBottom: {
    marginTop: -2,
  },
  rollerKnob: {
    width: 14,
    height: 18,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
  },
  rollerShaft: {
    flex: 1,
    height: 14,
    backgroundColor: tokens.colors.surfaces.oakBase,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderBottomWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    justifyContent: "space-between",
  },
  rollerHighlight: {
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakLight,
  },
  rollerShade: {
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakDark,
  },
  scrollParchment: {
    marginHorizontal: 8,
    marginTop: -2,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderLeftWidth: tokens.borders.frameStandardWidth,
    borderRightWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    maxHeight: "88%",
    ...tokens.elevation.raised1,
  },
  scrollBody: {
    padding: tokens.spacing.md,
    gap: tokens.spacing.md,
  },
  bannerHeader: {
    alignItems: "center",
    gap: tokens.spacing.xs,
    borderBottomWidth: 2,
    borderBottomColor: tokens.colors.surfaces.oakDark,
    paddingBottom: tokens.spacing.sm,
  },
  bannerTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs,
  },
  bannerTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  routineSubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
    textAlign: "center",
  },
  summaryStrip: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingVertical: tokens.spacing.sm,
  },
  summaryCell: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  summaryNum: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  summaryLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  summaryDivider: {
    width: 1,
    height: 28,
    backgroundColor: tokens.colors.surfaces.oakDark,
  },
  ledgerBox: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.sm + 2,
    gap: tokens.spacing.xs,
  },
  ledgerTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    marginBottom: 2,
  },
  ledgerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  ledgerLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.onDark,
  },
  ledgerVal: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  ledgerTotalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 1,
    borderTopColor: tokens.colors.hardware.trimOak,
    paddingTop: tokens.spacing.xs + 2,
    marginTop: 2,
  },
  ledgerTotalLabel: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  ledgerTotalVal: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  levelPanel: {
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.sm + 2,
    gap: tokens.spacing.xs + 2,
  },
  levelTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  levelBadge: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  levelTitleText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnDark,
  },
  unlocksSection: {
    gap: tokens.spacing.xs + 2,
  },
  unlocksTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  unlockCard: {
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.semantic.gralatGold,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.sm,
    gap: tokens.spacing.sm,
  },
  unlockCardTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  unlockIconWell: {
    width: 44,
    height: 44,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  unlockCopy: {
    flex: 1,
    gap: 2,
  },
  unlockName: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  unlockReward: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.onDark,
  },
  equipBtn: {
    minHeight: 40,
    backgroundColor: tokens.colors.surfaces.meadowBase,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: tokens.spacing.sm,
  },
  equipBtnDone: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGreen,
  },
  equipBtnPressed: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  equipBtnText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  continueBtn: {
    width: "100%",
  },
});
