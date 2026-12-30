import { type ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import { computeSessionXp } from "../../src/modules/rpg/progression";
import { tokens } from "../../src/theme/tokens";
import { OakButton } from "./GraalControls";
import { getGralatTierForLevel } from "./GraalHudElements";
import {
  PixelGralat,
  PixelIcon,
  type PixelIconName,
} from "./PixelArt";

export const QUEST_SYMBOL_SPRITES: readonly PixelIconName[] = [
  "questExclaim",
  "questQuestion",
];

/**
 * Deterministically alternates the daily quest marker symbol across calendar days.
 */
export function getQuestSymbolForDay(date: Date = new Date()): PixelIconName {
  const dayOfYear = Math.floor(
    (date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) /
      (24 * 60 * 60 * 1000)
  );
  return QUEST_SYMBOL_SPRITES[Math.abs(dayOfYear) % QUEST_SYMBOL_SPRITES.length];
}

/**
 * Shared with src/modules/rpg/progression.ts computeSessionXp:
 * first 20 valid sets * 10 XP, 21+ * 5 XP, plus 50 XP daily workout completion bonus.
 */
export function computeWorkoutXpReward(totalSets: number): number {
  return computeSessionXp({
    validSetCount: totalSets,
    isFirstWorkoutToday: true,
  }).totalXp;
}

interface QuestBoardFrameProps {
  children: ReactNode;
  statusBadge: ReactNode;
  title?: string;
  empty?: boolean;
}

/**
 * 16-bit Pixel Guild Notice Board:
 * Shingled roof eave with riveted nameplate, staggered hanging iron lanterns,
 * asymmetric climbing berry ivy, planked wood with grain/scratches/nails,
 * and wooden post legs planted in the meadow.
 */
export function QuestBoardFrame({
  children,
  statusBadge,
  title = "TODAY'S WORKOUT",
  empty = false,
}: QuestBoardFrameProps) {
  return (
    <View style={styles.boardOuter}>
      {/* Shingled wooden roof eave with carved nameplate */}
      <View style={styles.boardRoofEave}>
        <View style={styles.boardRoofHighlight} accessibilityElementsHidden />
        <View style={[styles.roofShingleSeam, { left: "11%" }]} accessibilityElementsHidden />
        <View style={[styles.roofShingleSeam, { left: "23%" }]} accessibilityElementsHidden />
        <View style={[styles.roofShingleSeam, { left: "76%" }]} accessibilityElementsHidden />
        <View style={[styles.roofShingleSeam, { left: "90%" }]} accessibilityElementsHidden />
        <View style={styles.boardRoofShade} accessibilityElementsHidden />

        <View
          style={[styles.boardCornerBlock, styles.boardCornerLeft]}
          accessibilityElementsHidden
        >
          <View style={styles.boardNail} />
        </View>
        <View
          style={[styles.boardCornerBlock, styles.boardCornerRight]}
          accessibilityElementsHidden
        >
          <View style={styles.boardNail} />
        </View>

        <View style={styles.boardNameplate}>
          <View style={styles.plateNail} accessibilityElementsHidden />
          <Text style={[styles.boardNameplateText, tokens.typography.crispPixelText]}>
            {title}
          </Text>
          <View style={styles.plateNail} accessibilityElementsHidden />
        </View>
      </View>

      {/* Main planked wood notice board body */}
      <View style={styles.boardBodyWrap}>
        {/* Left vertical timber post + natural asymmetric draping berry ivy */}
        <View style={styles.boardSidePost} accessibilityElementsHidden>
          <View style={styles.boardPostHighlight} />
          <View style={styles.boardPostShade} />
          <View style={styles.vineLeftTop}>
            <PixelIcon name="vineTrail" pixelSize={2} />
          </View>
          <View style={styles.vineLeftLower}>
            <PixelIcon name="vineCluster" pixelSize={2} />
          </View>
        </View>

        {/* Horizontal wooden planks field */}
        <View style={[styles.boardPlankField, empty && styles.boardPlankFieldEmpty]}>
          <View
            style={[styles.lanternGlow, styles.lanternGlowLeft]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.lanternGlow, styles.lanternGlowRight]}
            accessibilityElementsHidden
          />

          {/* Hanging iron lanterns (right lantern hangs slightly lower on a chain link) */}
          <View
            style={[styles.hangingLantern, styles.hangingLanternLeft]}
            accessibilityElementsHidden
          >
            <PixelIcon name="lantern" pixelSize={2} />
          </View>
          <View
            style={[styles.hangingLantern, styles.hangingLanternRight]}
            accessibilityElementsHidden
          >
            <View style={styles.lanternChainLink} />
            <PixelIcon name="lantern" pixelSize={2} />
          </View>

          {/* Horizontal plank seams & highlights */}
          <View style={[styles.plankSeam, { top: "20%" }]} accessibilityElementsHidden />
          <View style={[styles.plankHighlight, { top: "20%" }]} accessibilityElementsHidden />
          <View style={[styles.plankSeam, { top: "40%" }]} accessibilityElementsHidden />
          <View style={[styles.plankHighlight, { top: "40%" }]} accessibilityElementsHidden />
          <View style={[styles.plankSeam, { top: "60%" }]} accessibilityElementsHidden />
          <View style={[styles.plankHighlight, { top: "60%" }]} accessibilityElementsHidden />
          <View style={[styles.plankSeam, { top: "80%" }]} accessibilityElementsHidden />
          <View style={[styles.plankHighlight, { top: "80%" }]} accessibilityElementsHidden />

          {/* Staggered vertical plank joints */}
          <View
            style={[styles.plankVertJoint, { top: 0, height: "20%", left: "34%" }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.plankVertJoint, { top: "20%", height: "20%", left: "71%" }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.plankVertJoint, { top: "40%", height: "20%", left: "21%" }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.plankVertJoint, { top: "60%", height: "20%", left: "78%" }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.plankVertJoint, { top: "80%", height: "20%", left: "46%" }]}
            accessibilityElementsHidden
          />

          {/* Organic wood grain knots & dashes */}
          <View
            style={[styles.woodKnot, { top: "26%", left: "14%" }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.woodGrainDash, { top: "48%", right: "18%", width: 14 }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.woodGrainDash, { top: "70%", left: "28%", width: 10 }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.woodGrainDash, { top: "13%", left: "58%", width: 12 }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.woodKnot, { bottom: "11%", right: "24%" }]}
            accessibilityElementsHidden
          />

          {/* Stepped pixel scratch marks on the wood */}
          <View
            style={[styles.scratchGroup, { top: "28%", right: "11%" }]}
            accessibilityElementsHidden
          >
            <View style={[styles.scratchSeg, { top: 0, left: 0 }]} />
            <View style={[styles.scratchSeg, { top: 2, left: 3 }]} />
            <View style={[styles.scratchSeg, { top: 4, left: 6 }]} />
            <View style={[styles.scratchSeg, { top: 5, left: 1 }]} />
            <View style={[styles.scratchSeg, { top: 7, left: 4 }]} />
          </View>
          <View
            style={[styles.scratchGroup, { bottom: "26%", left: "9%" }]}
            accessibilityElementsHidden
          >
            <View style={[styles.scratchSeg, { top: 0, left: 6 }]} />
            <View style={[styles.scratchSeg, { top: 2, left: 3 }]} />
            <View style={[styles.scratchSeg, { top: 4, left: 0 }]} />
          </View>

          {/* Scattered old iron nails & empty pinholes left from past quests */}
          <View
            style={[styles.oldNail, { top: "11%", left: "22%" }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.oldNail, { top: "33%", right: "24%" }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.oldNail, { bottom: "32%", left: "17%" }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.nailHole, { top: "14%", right: "29%" }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.nailHole, { top: "53%", left: "11%" }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.nailHole, { bottom: "16%", left: "34%" }]}
            accessibilityElementsHidden
          />

          {/* Torn old notice scrap pinned on lower-right plank */}
          <View style={styles.tornScrap} accessibilityElementsHidden>
            <View style={styles.tornScrapPin} />
            <View style={styles.tornScrapLine} />
          </View>

          {/* Stepped inner corner wood braces */}
          <View
            style={[styles.cornerBrace, styles.cornerBraceTL]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.cornerBrace, styles.cornerBraceTR]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.cornerBrace, styles.cornerBraceBL]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.cornerBrace, styles.cornerBraceBR]}
            accessibilityElementsHidden
          />

          {/* Corner iron nail studs */}
          <View style={[styles.plankNail, { top: 6, left: 6 }]} accessibilityElementsHidden />
          <View style={[styles.plankNail, { top: 6, right: 6 }]} accessibilityElementsHidden />
          <View style={[styles.plankNail, { bottom: 6, left: 6 }]} accessibilityElementsHidden />
          <View style={[styles.plankNail, { bottom: 6, right: 6 }]} accessibilityElementsHidden />

          {/* Status chip centered between the two hanging lanterns */}
          <View style={styles.boardStatusRow}>{statusBadge}</View>

          {children}
        </View>

        {/* Right vertical timber post (bare upper wood, single climbing berry ivy lower down) */}
        <View style={styles.boardSidePost} accessibilityElementsHidden>
          <View style={styles.boardPostHighlight} />
          <View style={styles.boardPostShade} />
          <View style={styles.vineRightBottom}>
            <PixelIcon name="vineCluster" pixelSize={2} />
          </View>
        </View>
      </View>

      {/* Bottom timber footer beam */}
      <View style={styles.boardFooterBeam} accessibilityElementsHidden>
        <View style={styles.boardBeamHighlight} />
        <View style={styles.boardBeamShade} />
        <View style={[styles.boardCornerBlock, styles.boardCornerLeft]}>
          <View style={styles.boardNail} />
        </View>
        <View style={[styles.boardCornerBlock, styles.boardCornerRight]}>
          <View style={styles.boardNail} />
        </View>
      </View>

      {/* Short wooden post legs anchoring the board into the meadow + grass tuft */}
      <View style={styles.boardLegsRow} accessibilityElementsHidden>
        <View style={styles.boardLegWrap}>
          <View style={styles.boardLeg}>
            <View style={styles.boardPostHighlight} />
            <View style={styles.boardPostShade} />
          </View>
          <View style={styles.grassTuftLeft} />
        </View>
        <View style={styles.boardLegWrap}>
          <View style={styles.boardLeg}>
            <View style={styles.boardPostHighlight} />
            <View style={styles.boardPostShade} />
          </View>
        </View>
      </View>
    </View>
  );
}

function ScrollRoller({ position }: { position: "top" | "bottom" }) {
  return (
    <View
      style={[
        styles.rollerRow,
        position === "bottom" && tokens.elevation.raised1,
      ]}
      accessibilityElementsHidden
    >
      <View style={styles.finialTip} />
      <View style={styles.rollerKnob}>
        <View style={styles.rollerKnobHighlight} />
        <View style={styles.rollerKnobShade} />
      </View>

      <View style={styles.parchmentRoll}>
        <View style={styles.parchmentRollShine} />
        <View style={styles.parchmentRollMid} />
        <View style={styles.parchmentRollCurl} />
        <View style={styles.parchmentRollCreaseLeft} />
        <View style={styles.parchmentRollCreaseRight} />
      </View>

      <View style={styles.rollerKnob}>
        <View style={styles.rollerKnobHighlight} />
        <View style={styles.rollerKnobShade} />
      </View>
      <View style={styles.finialTip} />
    </View>
  );
}

export interface QuestScrollProps {
  dayLabel: string;
  title: string;
  summary: string;
  xpReward: number;
  level: number;
  isComplete: boolean;
  questSymbol?: PixelIconName;
  emblemIcon: PixelIconName;
  emblemColor: string;
  actionLabel: string;
  actionIcon: PixelIconName;
  onActionPress: () => void;
}

/**
 * Compact rolled-parchment Quest Scroll mounted on the wooden Quest Board.
 */
export function QuestScroll({
  dayLabel,
  title,
  summary,
  xpReward,
  level,
  isComplete,
  questSymbol = "questExclaim",
  emblemIcon,
  emblemColor,
  actionLabel,
  actionIcon,
  onActionPress,
}: QuestScrollProps) {
  const levelTier = getGralatTierForLevel(level);

  return (
    <View style={styles.scrollOuter}>
      <ScrollRoller position="top" />

      <View style={styles.scrollParchment}>
        <View style={styles.rollerCastShadowTop} accessibilityElementsHidden />
        <View style={styles.rollerCastShadowBottom} accessibilityElementsHidden />
        <View style={styles.parchmentLeftEdge} accessibilityElementsHidden />
        <View style={styles.parchmentRightEdge} accessibilityElementsHidden />
        <View style={styles.parchmentFoldDark} accessibilityElementsHidden />
        <View style={styles.parchmentFoldLight} accessibilityElementsHidden />
        <View
          style={[styles.parchmentSpeck, { top: 22, right: 26 }]}
          accessibilityElementsHidden
        />
        <View
          style={[styles.parchmentSpeck, { bottom: 18, left: 16 }]}
          accessibilityElementsHidden
        />
        <View style={styles.leftTearNotch} accessibilityElementsHidden />
        <View style={styles.leftTearShadow} accessibilityElementsHidden />
        <View style={styles.rightTearNotch} accessibilityElementsHidden />
        <View style={styles.bottomRightCurl} accessibilityElementsHidden />

        {/* Top Quest Meta Row: Quest Symbol + Day + Level-Tier XP Tag */}
        <View style={styles.scrollMetaRow}>
          <View style={styles.scrollDayGroup}>
            <PixelIcon
              name={isComplete ? "check" : questSymbol}
              pixelSize={2}
            />
            <Text style={styles.scrollDayLabel} numberOfLines={1}>
              {dayLabel}
            </Text>
          </View>

          {xpReward > 0 ? (
            <View style={styles.xpTag}>
              <PixelGralat color={levelTier.gem} pixelSize={1} />
              <Text style={[styles.xpTagText, tokens.typography.crispPixelText]}>
                at least +{xpReward} XP
              </Text>
            </View>
          ) : null}
        </View>

        {/* Main Compact Content Row */}
        <View style={styles.questBodyRow}>
          <View style={styles.questEmblem}>
            <PixelIcon
              name={emblemIcon}
              color={emblemColor}
              accentColor={tokens.colors.semantic.gralatGold}
              pixelSize={3}
            />
          </View>

          <View style={styles.questCopy}>
            <Text
              style={[styles.questTitle, tokens.typography.crispPixelText]}
              numberOfLines={2}
            >
              {title}
            </Text>
            <Text style={styles.questSummary} numberOfLines={2}>
              {summary}
            </Text>
          </View>
        </View>

        <OakButton
          label={actionLabel}
          variant="primary"
          onPress={onActionPress}
          leftIcon={
            <PixelIcon
              name={actionIcon}
              color={tokens.colors.text.onLight}
              accentColor={tokens.colors.semantic.gralatGold}
              pixelSize={2}
            />
          }
          style={styles.fullWidthBtn}
        />
      </View>

      <ScrollRoller position="bottom" />
    </View>
  );
}

export function QuestBoardEmptyRest({
  actionLabel = "Manage plan",
  onActionPress,
}: {
  actionLabel?: string;
  onActionPress: () => void;
}) {
  return (
    <View style={styles.emptyBoardCenter}>
      <Text style={[styles.emptyBoardTitle, tokens.typography.crispPixelText]}>
        Rest day
      </Text>
      <Text style={styles.emptyBoardBody}>
        Rest up — recovery is where your strength grows. Your streak stays intact.
      </Text>
      <OakButton
        label={actionLabel}
        variant="secondary"
        onPress={onActionPress}
        leftIcon={
          <PixelIcon
            name="calendar"
            color={tokens.colors.text.onDark}
            accentColor={tokens.colors.semantic.gralatGold}
            pixelSize={2}
          />
        }
        style={styles.emptyBoardBtn}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  boardOuter: {
    width: "100%",
  },
  boardRoofEave: {
    position: "relative",
    height: 24,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    zIndex: 4,
    ...tokens.elevation.flat,
  },
  boardRoofHighlight: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: tokens.colors.surfaces.oakBase,
  },
  boardRoofShade: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },
  roofShingleSeam: {
    position: "absolute",
    top: 4,
    bottom: 4,
    width: 2,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },
  boardNameplate: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 1,
    zIndex: 2,
  },
  boardNameplateText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    ...tokens.typography.textShadows.onLight,
  },
  plateNail: {
    width: 3,
    height: 3,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },
  boardFooterBeam: {
    position: "relative",
    height: 14,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    overflow: "hidden",
    zIndex: 3,
    ...tokens.elevation.raised1,
  },
  boardBeamHighlight: {
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakBase,
  },
  boardBeamShade: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },
  boardCornerBlock: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 14,
    backgroundColor: tokens.colors.hardware.trimShadow,
    alignItems: "center",
    justifyContent: "center",
  },
  boardCornerLeft: {
    left: 0,
    borderRightWidth: tokens.borders.frameThinWidth,
    borderRightColor: tokens.colors.hardware.pixelInk,
  },
  boardCornerRight: {
    right: 0,
    borderLeftWidth: tokens.borders.frameThinWidth,
    borderLeftColor: tokens.colors.hardware.pixelInk,
  },
  boardNail: {
    width: 4,
    height: 4,
    backgroundColor: tokens.colors.hardware.trimHighlight,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  boardBodyWrap: {
    flexDirection: "row",
    marginVertical: -2,
    zIndex: 2,
  },
  boardSidePost: {
    width: 12,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderLeftWidth: tokens.borders.frameStandardWidth,
    borderRightWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    position: "relative",
    overflow: "visible",
    zIndex: 5,
  },
  boardPostHighlight: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 2,
    backgroundColor: tokens.colors.surfaces.oakBase,
  },
  boardPostShade: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: 2,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },
  vineLeftTop: {
    position: "absolute",
    top: 6,
    left: -3,
    zIndex: 6,
  },
  vineLeftLower: {
    position: "absolute",
    bottom: 24,
    left: -3,
    zIndex: 6,
  },
  vineRightBottom: {
    position: "absolute",
    bottom: 10,
    left: -2,
    zIndex: 6,
  },
  lanternChainLink: {
    width: 2,
    height: 4,
    backgroundColor: tokens.colors.hardware.pixelInk,
    alignSelf: "center",
    marginBottom: -1,
  },
  woodKnot: {
    position: "absolute",
    width: 8,
    height: 4,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.trimShadow,
    opacity: 0.7,
  },
  woodGrainDash: {
    position: "absolute",
    height: 2,
    backgroundColor: tokens.colors.surfaces.oakDark,
    opacity: 0.55,
  },
  scratchGroup: {
    position: "absolute",
    width: 14,
    height: 10,
  },
  scratchSeg: {
    position: "absolute",
    width: 4,
    height: 2,
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.surfaces.oakLight,
    opacity: 0.75,
  },
  oldNail: {
    position: "absolute",
    width: 5,
    height: 5,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    borderTopColor: tokens.colors.hardware.trimHighlight,
  },
  nailHole: {
    position: "absolute",
    width: 3,
    height: 3,
    backgroundColor: tokens.colors.hardware.pixelInk,
    opacity: 0.65,
  },
  tornScrap: {
    position: "absolute",
    bottom: 14,
    right: 10,
    width: 20,
    height: 16,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 3,
    alignItems: "center",
    gap: 3,
    opacity: 0.85,
  },
  tornScrapPin: {
    width: 3,
    height: 3,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },
  tornScrapLine: {
    width: 10,
    height: 2,
    backgroundColor: tokens.colors.hardware.trimOak,
  },
  boardLegWrap: {
    position: "relative",
  },
  grassTuftLeft: {
    position: "absolute",
    bottom: 0,
    right: -6,
    width: 6,
    height: 4,
    backgroundColor: tokens.colors.surfaces.meadowLight,
    borderTopWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  boardPlankField: {
    flex: 1,
    position: "relative",
    backgroundColor: tokens.colors.surfaces.oakBase,
    paddingHorizontal: tokens.spacing.sm,
    paddingTop: tokens.spacing.xs + 2,
    paddingBottom: tokens.spacing.sm,
    gap: tokens.spacing.sm,
    overflow: "hidden",
  },
  boardPlankFieldEmpty: {
    minHeight: 184,
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: tokens.spacing.xs + 2,
    paddingBottom: tokens.spacing.lg,
  },
  boardStatusRow: {
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
    minHeight: 28,
  },
  lanternGlow: {
    position: "absolute",
    top: 0,
    width: 46,
    height: 42,
    backgroundColor: tokens.colors.overlays.torch,
    zIndex: 1,
  },
  lanternGlowLeft: {
    left: 0,
  },
  lanternGlowRight: {
    right: 0,
  },
  hangingLantern: {
    position: "absolute",
    top: 0,
    zIndex: 6,
  },
  hangingLanternLeft: {
    left: 10,
  },
  hangingLanternRight: {
    right: 10,
  },
  plankSeam: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: tokens.colors.hardware.trimShadow,
    opacity: 0.65,
  },
  plankHighlight: {
    position: "absolute",
    left: 0,
    right: 0,
    marginTop: 2,
    height: 2,
    backgroundColor: tokens.colors.surfaces.oakLight,
    opacity: 0.45,
  },
  plankVertJoint: {
    position: "absolute",
    width: 2,
    backgroundColor: tokens.colors.hardware.trimShadow,
    opacity: 0.45,
  },
  cornerBrace: {
    position: "absolute",
    width: 10,
    height: 10,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  cornerBraceTL: {
    top: 0,
    left: 0,
    borderRightWidth: 2,
    borderBottomWidth: 2,
  },
  cornerBraceTR: {
    top: 0,
    right: 0,
    borderLeftWidth: 2,
    borderBottomWidth: 2,
  },
  cornerBraceBL: {
    bottom: 0,
    left: 0,
    borderRightWidth: 2,
    borderTopWidth: 2,
  },
  cornerBraceBR: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 2,
    borderTopWidth: 2,
  },
  plankNail: {
    position: "absolute",
    width: 4,
    height: 4,
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderTopWidth: 1,
    borderTopColor: tokens.colors.hardware.trimHighlight,
  },
  boardLegsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 0,
    marginTop: -2,
    zIndex: 1,
  },
  boardLeg: {
    width: 12,
    height: 8,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderLeftWidth: tokens.borders.frameStandardWidth,
    borderRightWidth: tokens.borders.frameStandardWidth,
    borderBottomWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    position: "relative",
  },
  emptyBoardCenter: {
    alignItems: "center",
    gap: tokens.spacing.sm,
    zIndex: 2,
  },
  emptyBoardTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    textAlign: "center",
    ...tokens.typography.textShadows.onLight,
  },
  emptyBoardBody: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.onLight,
    textAlign: "center",
    ...tokens.typography.textShadows.onLight,
  },
  emptyBoardBtn: {
    marginTop: tokens.spacing.xs,
    minWidth: 180,
  },

  /* Compact Rolled-Parchment Quest Scroll */
  scrollOuter: {
    width: "100%",
    zIndex: 2,
  },
  rollerRow: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    zIndex: 2,
  },
  finialTip: {
    width: 4,
    height: 8,
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
  },
  rollerKnob: {
    width: 10,
    height: 12,
    marginHorizontal: -2,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    overflow: "hidden",
    zIndex: 1,
  },
  rollerKnobHighlight: {
    position: "absolute",
    top: 2,
    left: 2,
    width: 4,
    height: 3,
    backgroundColor: tokens.colors.semantic.gralatGold,
  },
  rollerKnobShade: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },
  parchmentRoll: {
    flex: 1,
    height: 16,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    overflow: "hidden",
    position: "relative",
  },
  parchmentRollShine: {
    height: 4,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  parchmentRollMid: {
    height: 4,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
  },
  parchmentRollCurl: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    borderTopWidth: 2,
    borderTopColor: tokens.colors.surfaces.oakBase,
  },
  parchmentRollCreaseLeft: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 6,
    width: 2,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  parchmentRollCreaseRight: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 6,
    width: 2,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  scrollParchment: {
    position: "relative",
    marginHorizontal: 14,
    marginVertical: -2,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderLeftWidth: tokens.borders.frameStandardWidth,
    borderRightWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.md,
    paddingTop: tokens.spacing.sm + 2,
    paddingBottom: tokens.spacing.sm + 2,
    gap: tokens.spacing.sm,
    overflow: "hidden",
  },
  rollerCastShadowTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.surfaces.oakBase,
  },
  rollerCastShadowBottom: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  parchmentLeftEdge: {
    position: "absolute",
    top: 5,
    bottom: 4,
    left: 0,
    width: 3,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  parchmentRightEdge: {
    position: "absolute",
    top: 5,
    bottom: 4,
    right: 0,
    width: 3,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  parchmentFoldDark: {
    position: "absolute",
    top: "52%",
    left: 3,
    right: 3,
    height: 1,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    opacity: 0.65,
  },
  parchmentFoldLight: {
    position: "absolute",
    top: "52%",
    marginTop: 1,
    left: 3,
    right: 3,
    height: 1,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    opacity: 0.75,
  },
  parchmentSpeck: {
    position: "absolute",
    width: 3,
    height: 2,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    opacity: 0.75,
  },
  leftTearNotch: {
    position: "absolute",
    top: "44%",
    left: 0,
    width: 8,
    height: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  leftTearShadow: {
    position: "absolute",
    top: "44%",
    marginTop: 2,
    left: 0,
    width: 10,
    height: 2,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  rightTearNotch: {
    position: "absolute",
    top: "26%",
    right: 0,
    width: 6,
    height: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  bottomRightCurl: {
    position: "absolute",
    bottom: 4,
    right: 3,
    width: 8,
    height: 6,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderColor: tokens.colors.surfaces.oakBase,
  },
  scrollMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  scrollDayGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
    flex: 1,
  },
  scrollDayLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
  xpTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 2,
  },
  xpTagText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  questBodyRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  questEmblem: {
    width: 52,
    height: 52,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.flat,
  },
  questCopy: {
    flex: 1,
    gap: 2,
  },
  questTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    ...tokens.typography.textShadows.onLight,
  },
  questSummary: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
  fullWidthBtn: {
    width: "100%",
  },
});
