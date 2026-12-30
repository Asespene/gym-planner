import { useState } from "react";
import { Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { tokens } from "../../src/theme/tokens";
import { getGralatTierForLevel, GraalXpBar } from "./GraalHudElements";
import {
  PixelGralat,
  PixelIcon,
  PixelSprite,
  PixelStarGlint,
  PixelYinYangOrb,
} from "./PixelArt";

const MEDALLION_RING_ROWS: readonly string[] = [
  "...............KKKKKK...............",
  "...........KKKKKKKKKKKKKK...........",
  ".........KKKLLLLLLLLLLLGKKK.........",
  "........KKLLLLLLLLLLLLGGGGKK........",
  "......KKKLLLLKKKKKKKKKKGGGGKKK......",
  ".....KKLLLLKKKDDDDDDDDKKKGGGGKK.....",
  "....KKLLLLKKDDDDDDDDDDDDKKGGGBKK....",
  "....KLLLKKDDDDDDDDDDDDDDDDKKBBBK....",
  "...KKLLKKDDDDDDDDDDDDDDDDDDKKBBKK...",
  "..KKLLLKDDDDDDDDDDDDDDDDDDDDKBBBKK..",
  "..KLLLKDDDDDDDDDDDDDDDDDDDDDDKBBBK..",
  ".KKLLKKDDDDDDDDDDDDDDDDDDDDDDKKBBKK.",
  ".KLLLKDDDDDDDDDDDDDDDDDDDDDDDDKBBSK.",
  ".KLLKKDDDDDDDDDDDDDDDDDDDDDDDDKKSSK.",
  ".KLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSK.",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKGGKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKGGKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSKK",
  ".KLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSK.",
  ".KLGKKDDDDDDDDDDDDDDDDDDDDDDDDKKSSK.",
  ".KGGGKDDDDDDDDDDDDDDDDDDDDDDDDKSSSK.",
  ".KKGGKKDDDDDDDDDDDDDDDDDDDDDDKKSSKK.",
  "..KGGGKDDDDDDDDDDDDDDDDDDDDDDKSSSK..",
  "..KKGGGKDDDDDDDDDDDDDDDDDDDDKSSSKK..",
  "...KKGGKKDDDDDDDDDDDDDDDDDDKKSSKK...",
  "....KGGBKKDDDDDDDDDDDDDDDDKKSSSK....",
  "....KKBBBBKKDDDDDDDDDDDDKKSSSSKK....",
  ".....KKBBBBKKKDDDDDDDDKKKSSSSKK.....",
  "......KKKBBBBKKKKKKKKKKSSSSKKK......",
  "........KKBBBSSSSGGSSSSSSSKK........",
  ".........KKKSSSSSGGSSSSSKKK.........",
  "...........KKKKKKKKKKKKKK...........",
  "...............KKKKKK...............",
];

const MEDALLION_PALETTE: Record<string, string> = {
  K: tokens.colors.hardware.pixelInk,
  L: tokens.colors.semantic.gralatGoldLight,
  G: tokens.colors.semantic.gralatGold,
  B: tokens.colors.surfaces.oakBase,
  S: tokens.colors.surfaces.oakDark,
  D: tokens.colors.surfaces.hudDeep,
};

/**
 * Maps the 6 Graal-Classic Gralat level tiers (Lv. 1–100) to Guild Ranks C -> SSS.
 */
export function getGuildRankLetterForLevel(level: number): string {
  if (level >= 92) return "SSS";
  if (level >= 75) return "SS";
  if (level >= 55) return "S";
  if (level >= 35) return "A";
  if (level >= 20) return "B";
  return "C";
}

export interface AdventurerGuildCardProps {
  name: string;
  initials: string;
  imageUrl?: string | null;
  planName: string;
  level: number;
  streak: number;
  totalWorkouts: number;
  totalSets: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  levelProgress: number;
  onPress: () => void;
  onLongPress?: () => void;
}

/**
 * 16-bit Adventurer Guild ID Card:
 * Raised header plate with lanyard punch & brass rail, tappable ID portrait & dossier
 * with dynamic Gralat-tier rank letter, 36x36 pixel-grid circular brass medallion,
 * 3-column combat record ledger, and separated signature GraalXpBar footer.
 */
export function AdventurerGuildCard({
  name,
  initials,
  imageUrl,
  planName,
  level,
  streak,
  totalWorkouts,
  totalSets,
  xpIntoLevel,
  xpForNextLevel,
  levelProgress,
  onPress,
  onLongPress,
}: AdventurerGuildCardProps) {
  const [isFocused, setIsFocused] = useState(false);
  const tier = getGralatTierForLevel(level);
  const rankLetter = getGuildRankLetterForLevel(level);

  return (
    <View style={styles.guildCardOuter}>
      {/* Brass metallic L-corner brackets */}
      <View style={[styles.brassCorner, styles.brassCornerTL]} accessibilityElementsHidden />
      <View style={[styles.brassCorner, styles.brassCornerTR]} accessibilityElementsHidden />
      <View style={[styles.brassCorner, styles.brassCornerBL]} accessibilityElementsHidden />
      <View style={[styles.brassCorner, styles.brassCornerBR]} accessibilityElementsHidden />

      {/* Distinct Raised Header Band */}
      <View style={styles.guildHeaderPlate}>
        <View style={styles.lanyardStrip} accessibilityElementsHidden>
          <View style={styles.lanyardHole} />
          <View style={styles.lanyardSlot} />
          <View style={styles.lanyardHole} />
        </View>

        <View style={styles.guildHeaderBand}>
          <PixelIcon
            name="shield"
            color={tokens.colors.semantic.gralatGold}
            pixelSize={2}
          />
          <Text style={[styles.guildHeaderTitle, tokens.typography.crispPixelText]}>
            TRAINING PROFILE
          </Text>
          <PixelStarGlint pixelSize={2} />
        </View>

        <View style={styles.guildBrassRail} accessibilityElementsHidden>
          {Array.from({ length: 15 }).map((_, i) => (
            <View key={i} style={styles.guildBrassDot} />
          ))}
        </View>
      </View>

      {/* Main Card Body */}
      <View style={styles.guildCardBody}>
        <Pressable
          onPress={onPress}
          onLongPress={onLongPress}
          delayLongPress={500}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          accessibilityRole="button"
          accessibilityLabel={`Open ${name} profile`}
          style={({ pressed }) => [
            styles.guildIdentityRow,
            pressed && styles.identityPressed,
            isFocused && styles.identityFocused,
            Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
          ]}
        >
          <View style={styles.guildPhotoCluster}>
            <View style={styles.guildPhotoFrame}>
              <View style={[styles.photoMount, { top: 2, left: 2 }]} accessibilityElementsHidden />
              <View style={[styles.photoMount, { top: 2, right: 2 }]} accessibilityElementsHidden />
              <View style={[styles.photoMount, { bottom: 2, left: 2 }]} accessibilityElementsHidden />
              <View style={[styles.photoMount, { bottom: 2, right: 2 }]} accessibilityElementsHidden />
              {imageUrl ? (
                <Image source={{ uri: imageUrl }} style={styles.guildPhotoImg} />
              ) : (
                <Text style={[styles.guildPhotoInitials, tokens.typography.crispPixelText]}>
                  {initials}
                </Text>
              )}
            </View>
            <View style={styles.guildLevelPlate}>
              <Text style={[styles.guildLevelText, tokens.typography.crispPixelText]}>
                Lv.{level}
              </Text>
            </View>
          </View>

          <View style={styles.guildDossierCol}>
            <View style={styles.nameChevronRow}>
              <Text
                style={[styles.guildAdventurerName, tokens.typography.crispPixelText]}
                numberOfLines={1}
              >
                {name}
              </Text>
              <View style={styles.openHintCluster}>
                <Text style={styles.openHintText}>Book</Text>
                <PixelIcon
                  name="chevron"
                  color={tokens.colors.semantic.gralatGold}
                  pixelSize={2}
                />
              </View>
            </View>

            <View style={styles.dossierRule} />

            <View style={styles.dossierMetaRow}>
              <Text style={styles.dossierFieldLabel}>Plan</Text>
              <Text style={styles.dossierFieldValue} numberOfLines={1}>
                {planName}
              </Text>
            </View>

            <View style={styles.dossierMetaRow}>
              <Text style={styles.dossierFieldLabel}>Rank</Text>
              <Text style={styles.dossierRankValue} numberOfLines={1}>
                Tier{" "}
                <Text style={{ color: tier.text }}>{rankLetter}</Text>
              </Text>
            </View>
          </View>

          {/* 36x36 Pixel-Grid Circular Brass Medallion with Current Tier Gralat */}
          <View style={styles.medallionWrap}>
            <PixelSprite
              rows={MEDALLION_RING_ROWS}
              palette={MEDALLION_PALETTE}
              pixelSize={2}
            />
            <View style={styles.medallionContent}>
              <PixelGralat color={tier.gem} pixelSize={3} />
            </View>
          </View>
        </Pressable>

        {/* Recessed 3-Column Guild Record Ledger */}
        <View style={styles.guildLedger}>
          <View style={styles.ledgerCell}>
            <View style={styles.ledgerValueRow}>
              <PixelYinYangOrb tone="heart" pixelSize={2} />
              <Text style={[styles.ledgerNum, tokens.typography.crispPixelText]}>
                {streak}
              </Text>
            </View>
            <Text style={styles.ledgerLabel}>Streak</Text>
          </View>

          <View style={styles.ledgerDivider} />

          <View style={styles.ledgerCell}>
            <View style={styles.ledgerValueRow}>
              <PixelIcon name="fist" pixelSize={2} />
              <Text style={[styles.ledgerNum, tokens.typography.crispPixelText]}>
                {totalWorkouts}
              </Text>
            </View>
            <Text style={styles.ledgerLabel}>Workouts</Text>
          </View>

          <View style={styles.ledgerDivider} />

          <View style={styles.ledgerCell}>
            <View style={styles.ledgerValueRow}>
              <PixelIcon name="bomb" pixelSize={2} />
              <Text style={[styles.ledgerNum, tokens.typography.crispPixelText]}>
                {totalSets}
              </Text>
            </View>
            <Text style={styles.ledgerLabel}>Sets</Text>
          </View>
        </View>
      </View>

      {/* Separated XP Footer Band */}
      <View style={styles.guildXpFooter}>
        <GraalXpBar
          level={level}
          label={`Level ${level} experience`}
          valueLabel={`${xpIntoLevel} / ${xpForNextLevel} XP`}
          progress={levelProgress}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  guildCardOuter: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    overflow: "hidden",
    ...tokens.elevation.raised1,
  },
  brassCorner: {
    position: "absolute",
    width: 8,
    height: 8,
    borderColor: tokens.colors.semantic.gralatGold,
    zIndex: 8,
  },
  brassCornerTL: {
    top: 2,
    left: 2,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  brassCornerTR: {
    top: 2,
    right: 2,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  brassCornerBL: {
    bottom: 2,
    left: 2,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  brassCornerBR: {
    bottom: 2,
    right: 2,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },
  guildHeaderPlate: {
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderBottomWidth: tokens.borders.frameStandardWidth,
    borderBottomColor: tokens.colors.hardware.pixelInk,
  },
  lanyardStrip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.md,
    paddingTop: tokens.spacing.xs + 2,
    paddingBottom: 2,
  },
  lanyardHole: {
    width: 6,
    height: 6,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  lanyardSlot: {
    width: 34,
    height: 6,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  guildHeaderBand: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: tokens.spacing.md,
    paddingTop: tokens.spacing.xs,
    paddingBottom: tokens.spacing.sm,
  },
  guildHeaderTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    ...tokens.typography.textShadows.onDark,
  },
  guildBrassRail: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderTopWidth: tokens.borders.frameThinWidth,
    borderTopColor: tokens.colors.surfaces.oakBase,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: 3,
  },
  guildBrassDot: {
    width: 4,
    height: 2,
    backgroundColor: tokens.colors.surfaces.oakBase,
    opacity: 0.75,
  },
  guildCardBody: {
    padding: tokens.spacing.md,
    gap: tokens.spacing.md,
  },
  guildIdentityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm + 2,
    minHeight: tokens.spacing.tapTargetMin,
    padding: 2,
  },
  identityPressed: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    transform: [{ translateY: 2 }],
  },
  identityFocused: {
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  guildPhotoCluster: {
    alignItems: "center",
  },
  guildPhotoFrame: {
    width: 64,
    height: 64,
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.semantic.gralatGold,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...tokens.elevation.inset1,
  },
  guildPhotoImg: {
    width: "100%",
    height: "100%",
  },
  photoMount: {
    position: "absolute",
    width: 4,
    height: 4,
    backgroundColor: tokens.colors.surfaces.oakBase,
    zIndex: 2,
  },
  guildPhotoInitials: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.display.fontSize,
    lineHeight: tokens.typography.roles.display.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    ...tokens.typography.textShadows.onDark,
  },
  guildLevelPlate: {
    marginTop: -8,
    backgroundColor: tokens.colors.semantic.heartRed,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 2,
    ...tokens.elevation.flat,
  },
  guildLevelText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  guildDossierCol: {
    flex: 1,
    gap: 4,
  },
  nameChevronRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.xs,
  },
  openHintCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  openHintText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGold,
  },
  guildAdventurerName: {
    flex: 1,
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  dossierRule: {
    height: 2,
    backgroundColor: tokens.colors.hardware.trimOak,
    opacity: 0.65,
    marginVertical: 1,
  },
  dossierMetaRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: tokens.spacing.sm,
  },
  dossierFieldLabel: {
    width: 40,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  dossierFieldValue: {
    flex: 1,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  dossierRankValue: {
    flex: 1,
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  medallionWrap: {
    width: 72,
    height: 72,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  medallionContent: {
    position: "absolute",
    inset: 0,
    zIndex: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  guildLedger: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderTopColor: tokens.colors.hardware.trimOak,
    borderRadius: tokens.radii.pixel,
    ...tokens.elevation.inset1,
  },
  ledgerCell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: tokens.spacing.sm,
    gap: 2,
  },
  ledgerDivider: {
    width: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  ledgerValueRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
  },
  ledgerNum: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  ledgerLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  guildXpFooter: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm + 2,
  },
});
