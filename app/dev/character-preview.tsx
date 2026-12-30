import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { getGuildRankLetterForLevel } from "../../components/graal/AdventurerGuildCard";
import { DossierBookShell } from "../../components/graal/DossierBook";
import { OakButton } from "../../components/graal/GraalControls";
import { getGralatTierForLevel, GraalXpBar } from "../../components/graal/GraalHudElements";
import {
  PixelGralat,
  PixelIcon,
  PixelSprite,
  PixelStarGlint,
  PixelYinYangOrb,
} from "../../components/graal/PixelArt";
import { tokens } from "../../src/theme/tokens";

const HERO_SPRITE_ROWS: readonly string[] = [
  "......KKKKKKKK......",
  "....KKHhHHHHhHKK....",
  "...KHHhHHHHHHhHHK...",
  "..KHHHHHHHHHHHHHHK..",
  "..KRRRRrRRRRrRRRRK..",
  "..KHHKKKKKKKKKKHHK..",
  "..KHKSSSSSSSSSSKHK..",
  "..KKSSKSSssSSKSSKK..",
  "...KSSKSSSSSSKSSK...",
  "...KSSsSSSSSSsSSK...",
  "....KKSSSSSSSSKK....",
  ".....KKKKKKKKKK.....",
  "....KRRtTTTTtRRK....",
  "...KRTtTTTTTTtTRK...",
  "..KSTTTTTTTTTTTTSK..",
  "..KSSKTTdTTdTTKSSK..",
  "...KKBBBBGGBBBBKK...",
  "....KddTTTTTTddK....",
  "....KddddddddddK....",
  "....KKKddKKddKKK....",
  ".....KBBK..KBBK.....",
  ".....KBBK..KBBK.....",
  ".....KKKK..KKKK.....",
];

const TUNIC_STYLES = [
  {
    id: "meadow",
    label: "Meadow Tunic",
    main: tokens.colors.surfaces.meadowBase,
    light: tokens.colors.semantic.gralatGreenLight,
    dark: tokens.colors.surfaces.meadowDeep,
  },
  {
    id: "cobalt",
    label: "Cobalt Tunic",
    main: tokens.colors.semantic.pondBlue,
    light: tokens.colors.semantic.pondBlueLight,
    dark: tokens.colors.rarity.blueDeep,
  },
  {
    id: "crimson",
    label: "Crimson Tunic",
    main: tokens.colors.semantic.heartRed,
    light: tokens.colors.semantic.heartRedLight,
    dark: tokens.colors.rarity.redDeep,
  },
] as const;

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

interface AttributePreview {
  key: string;
  short: string;
  label: string;
  score: number;
  detail: string;
  color: string;
  shine: string;
}

const SAMPLE_ATTRIBUTES: AttributePreview[] = [
  {
    key: "str",
    short: "STR",
    label: "Strength",
    score: 89,
    detail: "388 lb 1RM",
    color: tokens.colors.semantic.gralatGreen,
    shine: tokens.colors.semantic.gralatGreenLight,
  },
  {
    key: "end",
    short: "END",
    label: "Endurance",
    score: 100,
    detail: "88h 13m",
    color: tokens.colors.semantic.pondBlue,
    shine: tokens.colors.semantic.pondBlueLight,
  },
  {
    key: "con",
    short: "CON",
    label: "Consistency",
    score: 63,
    detail: "5/5 this wk",
    color: tokens.colors.semantic.gralatGold,
    shine: tokens.colors.semantic.gralatGoldLight,
  },
  {
    key: "pwr",
    short: "PWR",
    label: "Power",
    score: 58,
    detail: "10,504 lb / avg",
    color: tokens.colors.rarity.purple,
    shine: tokens.colors.rarity.purpleLight,
  },
];

const PARAPET_MERLONS = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

function SegmentedAttributeBar({
  score,
  color,
  shine,
}: {
  score: number;
  color: string;
  shine: string;
}) {
  const segments = 10;
  const filled = Math.round((Math.max(0, Math.min(100, score)) / 100) * segments);

  return (
    <View style={styles.attrBarTrack} accessibilityElementsHidden>
      {Array.from({ length: segments }).map((_, idx) => {
        const isFilled = idx < filled;
        return (
          <View
            key={idx}
            style={[styles.attrBarSeg, isFilled && { backgroundColor: color }]}
          >
            {isFilled ? (
              <View style={[styles.attrBarShine, { backgroundColor: shine }]} />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export default function CharacterSheetPreviewScreen() {
  const reducedMotion = useReducedMotion();
  const [tunicIdx, setTunicIdx] = useState(0);
  const [isStageFocused, setIsStageFocused] = useState(false);
  const [isHangerFocused, setIsHangerFocused] = useState(false);

  const level = 6;
  const tier = getGralatTierForLevel(level);
  const rankLetter = getGuildRankLetterForLevel(level);
  const tunic = TUNIC_STYLES[tunicIdx];

  const heroPalette: Record<string, string> = {
    K: tokens.colors.hardware.pixelInk,
    H: tokens.colors.surfaces.hudBase,
    h: tokens.colors.surfaces.hudRaised,
    R: tokens.colors.semantic.heartRed,
    r: tokens.colors.semantic.heartRedLight,
    S: tokens.colors.surfaces.oakLight,
    s: tokens.colors.surfaces.oakBase,
    T: tunic.main,
    t: tunic.light,
    d: tunic.dark,
    B: tokens.colors.surfaces.oakDark,
    G: tokens.colors.semantic.gralatGold,
  };

  return (
    <DossierBookShell
      title="OVERVIEW"
      subtitle="Anime MC"
      onBack={() => {}}
      backAccessibilityLabel="Back to home"
      ruledLineCount={22}
      testID="preview-ready"
      rightStamp={
        <View style={styles.pageStampBadge}>
          <Text style={[styles.pageStampText, tokens.typography.crispPixelText]}>
            Tier <Text style={{ color: tier.text }}>{rankLetter}</Text>
          </Text>
        </View>
      }
    >
      {/* CENTERPIECE GUILD COURTYARD HERO DIORAMA */}
      <View style={styles.heroCenterStageCard}>
        {/* Inner brass bevel trim */}
        <View style={styles.stageInnerRim} pointerEvents="none" accessibilityElementsHidden />
        <View style={[styles.stageCorner, styles.cornerTL]} accessibilityElementsHidden />
        <View style={[styles.stageCorner, styles.cornerTR]} accessibilityElementsHidden />

        <View style={styles.dioramaViewport}>
          {/* Night sky bands + asymmetrical pixel stars */}
          <View style={styles.skyBandTop} accessibilityElementsHidden />
          <View style={styles.skyBandMid} accessibilityElementsHidden />
          <View style={[styles.starDot, { top: 22, left: 96 }]} accessibilityElementsHidden />
          <View style={[styles.starDotBright, { top: 14, right: 86 }]} accessibilityElementsHidden />
          <View style={[styles.starDot, { top: 44, left: 74 }]} accessibilityElementsHidden />
          <View style={styles.starGlintWrap} accessibilityElementsHidden>
            <PixelStarGlint pixelSize={1} />
          </View>

          {/* Guild Courtyard Castle Battlement Wall Horizon */}
          <View style={styles.courtyardWall} accessibilityElementsHidden>
            <View style={styles.merlonsRow}>
              {PARAPET_MERLONS.map((m) => (
                <View key={m} style={styles.merlonBlock} />
              ))}
            </View>
            <View style={styles.wallBaseStrip} />
          </View>

          {/* Warm Guild Lantern on Right Horizon Post */}
          <View style={styles.lanternPostWrap} accessibilityElementsHidden>
            <View style={styles.lanternHalo} />
            <PixelIcon name="lantern" pixelSize={2} />
            <View style={styles.lanternPostStem} />
          </View>

          {/* Lush Meadow Turf + Stepping Stone Path under Hero */}
          <View style={styles.turfFloor} accessibilityElementsHidden>
            <View style={styles.turfTopEdge} />
            <View style={[styles.turfTuft, { left: 22, top: 12 }]} />
            <View style={[styles.turfTuft, { left: 82, top: 28 }]} />
            <View style={[styles.turfTuft, { right: 48, top: 14 }]} />
            <View style={[styles.turfTuft, { right: 18, top: 32 }]} />
            <View style={styles.heroSteppingStone}>
              <View style={styles.steppingStoneHighlight} />
            </View>
          </View>

          {/* Left Column: Level Plate + Circular Tier Medallion */}
          <View style={styles.stageLeftHud}>
            <View style={styles.stageLevelTag}>
              <Text style={[styles.stageLevelText, tokens.typography.crispPixelText]}>
                Lv.{level}
              </Text>
            </View>

            <View style={styles.stageMedallionWrap}>
              <PixelSprite
                rows={MEDALLION_RING_ROWS}
                palette={MEDALLION_PALETTE}
                pixelSize={2}
              />
              <View style={styles.medallionContent}>
                <PixelGralat color={tier.gem} pixelSize={3} />
              </View>
            </View>
          </View>

          {/* Dead-Center Hero Sprite (4x Pixel Scale) */}
          <Pressable
            onPress={() => setTunicIdx((curr) => (curr + 1) % TUNIC_STYLES.length)}
            onFocus={() => setIsStageFocused(true)}
            onBlur={() => setIsStageFocused(false)}
            accessibilityRole="button"
            accessibilityLabel={`Adventurer sprite wearing ${tunic.label}. Tap to cycle outfit.`}
            style={({ pressed }) => [
              styles.heroCenterWrap,
              pressed && !reducedMotion && styles.heroSpritePressed,
              isStageFocused && styles.heroSpriteFocused,
              Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
            ]}
          >
            <View style={styles.heroGroundShadow} accessibilityElementsHidden />
            <PixelSprite
              rows={HERO_SPRITE_ROWS}
              palette={heroPalette}
              pixelSize={4}
              accessibilityLabel="Adventurer character sprite"
            />
          </Pressable>

          {/* Top-Right: Hanger Customize Button */}
          <View style={styles.stageRightHud}>
            <Pressable
              onPress={() => setTunicIdx((curr) => (curr + 1) % TUNIC_STYLES.length)}
              onFocus={() => setIsHangerFocused(true)}
              onBlur={() => setIsHangerFocused(false)}
              accessibilityRole="button"
              accessibilityLabel="Customize character appearance"
              style={({ pressed }) => [
                styles.hangerBtn,
                pressed && styles.hangerBtnPressed,
                pressed && !reducedMotion && styles.hangerBtnPressedShift,
                isHangerFocused && styles.hangerBtnFocused,
                Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
              ]}
            >
              <PixelIcon name="hanger" pixelSize={2} />
            </Pressable>
          </View>
        </View>

        {/* Integrated 16-Segment Pixel XP Bar */}
        <View style={styles.stageXpBand}>
          <GraalXpBar
            level={level}
            label="XP to Lv. 7"
            valueLabel="430 / 650 XP"
            progress={430 / 650}
          />
        </View>

        {/* Primary Routine Start Action Pinned Directly to Hero Stage */}
        <View style={styles.stageStartBand}>
          <OakButton
            label='Start "Legs + Abs"'
            variant="primary"
            onPress={() => {}}
            leftIcon={
              <PixelIcon
                name="play"
                color={tokens.colors.text.onLight}
                accentColor={tokens.colors.semantic.gralatGold}
                pixelSize={2}
              />
            }
            style={styles.fullWidthBtn}
          />
        </View>
      </View>

      {/* UNIFIED RULED INK ADVENTURER LEDGER (Bio + Combat Stats in One Frame) */}
      <View style={styles.unifiedLedgerCard}>
        {/* Top Row: 3-Column Biography */}
        <View style={styles.ledgerBioRow}>
          <View style={styles.bioStripCell}>
            <Text style={styles.bioStripLabel}>Goal</Text>
            <Text style={styles.bioStripVal} numberOfLines={1}>
              Lean
            </Text>
          </View>
          <View style={styles.ledgerVertDivider} />
          <View style={styles.bioStripCell}>
            <Text style={styles.bioStripLabel}>Split</Text>
            <Text style={styles.bioStripVal} numberOfLines={1}>
              5 days/wk
            </Text>
          </View>
          <View style={styles.ledgerVertDivider} />
          <View style={styles.bioStripCell}>
            <Text style={styles.bioStripLabel}>Plan</Text>
            <Text style={styles.bioStripVal} numberOfLines={1}>
              GODLY PPL
            </Text>
          </View>
        </View>

        <View style={styles.ledgerHorizRule} accessibilityElementsHidden />

        {/* Bottom Row: 4-Column Combat Stats */}
        <View style={styles.ledgerStatsRow}>
          <View style={styles.inkStatCell}>
            <View style={styles.inkStatTop}>
              <PixelYinYangOrb tone="heart" pixelSize={1} />
              <Text style={[styles.inkStatNum, tokens.typography.crispPixelText]}>2</Text>
            </View>
            <Text style={styles.inkStatLabel}>Streak</Text>
          </View>

          <View style={styles.ledgerVertDivider} />

          <View style={styles.inkStatCell}>
            <View style={styles.inkStatTop}>
              <PixelIcon name="fist" pixelSize={1} />
              <Text style={[styles.inkStatNum, tokens.typography.crispPixelText]}>6</Text>
            </View>
            <Text style={styles.inkStatLabel}>Sessions</Text>
          </View>

          <View style={styles.ledgerVertDivider} />

          <View style={styles.inkStatCell}>
            <View style={styles.inkStatTop}>
              <PixelIcon name="bomb" pixelSize={1} />
              <Text style={[styles.inkStatNum, tokens.typography.crispPixelText]}>110</Text>
            </View>
            <Text style={styles.inkStatLabel}>Sets</Text>
          </View>

          <View style={styles.ledgerVertDivider} />

          <View style={styles.inkStatCell}>
            <View style={styles.inkStatTop}>
              <PixelGralat color="gold" pixelSize={1} />
              <Text style={[styles.inkStatNum, tokens.typography.crispPixelText]}>63k</Text>
            </View>
            <Text style={styles.inkStatLabel}>Vol lb</Text>
          </View>
        </View>
      </View>

      {/* 2x2 Field Notes RPG Attributes with Color-Coded Top Gauge Trim */}
      <View style={styles.attrGrid}>
        {SAMPLE_ATTRIBUTES.map((attr) => (
          <View key={attr.key} style={styles.attrNoteBox}>
            <View
              style={[styles.attrTopAccent, { backgroundColor: attr.color }]}
              accessibilityElementsHidden
            />
            <View style={styles.attrHeaderRow}>
              <Text
                style={[
                  styles.attrShort,
                  tokens.typography.crispPixelText,
                  { color: attr.shine },
                ]}
              >
                {attr.short}
              </Text>
              <Text style={[styles.attrScore, tokens.typography.crispPixelText]}>
                {attr.score}
              </Text>
            </View>

            <Text style={styles.attrName} numberOfLines={1}>
              {attr.label}
            </Text>

            <SegmentedAttributeBar
              score={attr.score}
              color={attr.color}
              shine={attr.shine}
            />

            <Text style={styles.attrDetail} numberOfLines={1}>
              {attr.detail}
            </Text>
          </View>
        ))}
      </View>
    </DossierBookShell>
  );
}

const styles = StyleSheet.create({
  pageStampBadge: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
  pageStampText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },

  /* CENTERPIECE GUILD COURTYARD HERO DIORAMA */
  heroCenterStageCard: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    overflow: "hidden",
    ...tokens.elevation.flat,
  },
  stageInnerRim: {
    position: "absolute",
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.trimOak,
    opacity: 0.45,
    zIndex: 12,
  },
  stageCorner: {
    position: "absolute",
    width: 7,
    height: 7,
    borderColor: tokens.colors.semantic.gralatGold,
    zIndex: 14,
  },
  cornerTL: { top: 4, left: 4, borderTopWidth: 2, borderLeftWidth: 2 },
  cornerTR: { top: 4, right: 4, borderTopWidth: 2, borderRightWidth: 2 },
  dioramaViewport: {
    position: "relative",
    minHeight: 222,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: tokens.spacing.sm + 4,
    paddingTop: tokens.spacing.md + 4,
    paddingBottom: tokens.spacing.md + 4,
    overflow: "hidden",
  },
  skyBandTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 78,
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  skyBandMid: {
    position: "absolute",
    top: 78,
    left: 0,
    right: 0,
    bottom: 62,
    backgroundColor: tokens.colors.surfaces.hudBase,
  },
  starDot: {
    position: "absolute",
    width: 2,
    height: 2,
    backgroundColor: tokens.colors.text.mutedOnDark,
    opacity: 0.6,
  },
  starDotBright: {
    position: "absolute",
    width: 3,
    height: 3,
    backgroundColor: tokens.colors.semantic.gralatGoldLight,
    opacity: 0.85,
  },
  starGlintWrap: {
    position: "absolute",
    top: 26,
    left: 118,
    opacity: 0.9,
  },
  courtyardWall: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 62,
    zIndex: 1,
  },
  merlonsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 6,
  },
  merlonBlock: {
    width: 18,
    height: 8,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  wallBaseStrip: {
    height: 16,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderTopWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  lanternPostWrap: {
    position: "absolute",
    right: 26,
    bottom: 54,
    alignItems: "center",
    zIndex: 2,
  },
  lanternHalo: {
    position: "absolute",
    top: -6,
    width: 34,
    height: 34,
    backgroundColor: tokens.colors.overlays.torch,
  },
  lanternPostStem: {
    width: 4,
    height: 16,
    marginTop: -2,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  turfFloor: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 62,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderTopWidth: 2,
    borderTopColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
  },
  turfTopEdge: {
    width: "100%",
    height: 6,
    backgroundColor: tokens.colors.surfaces.meadowBase,
  },
  turfTuft: {
    position: "absolute",
    width: 8,
    height: 3,
    backgroundColor: tokens.colors.surfaces.meadowLight,
    opacity: 0.45,
  },
  heroSteppingStone: {
    position: "absolute",
    bottom: 16,
    width: 96,
    height: 20,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  steppingStoneHighlight: {
    height: 4,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
  },
  stageLeftHud: {
    width: 76,
    alignItems: "flex-start",
    justifyContent: "space-between",
    alignSelf: "stretch",
    zIndex: 5,
  },
  stageLevelTag: {
    backgroundColor: tokens.colors.semantic.heartRed,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  stageLevelText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  stageMedallionWrap: {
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
  heroCenterWrap: {
    position: "relative",
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 6,
    paddingHorizontal: tokens.spacing.xs,
    zIndex: 6,
  },
  heroSpritePressed: {
    transform: [{ scale: 0.97 }, { translateY: 2 }],
  },
  heroSpriteFocused: {
    borderWidth: 1,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  heroGroundShadow: {
    position: "absolute",
    bottom: 2,
    width: 66,
    height: 8,
    backgroundColor: tokens.colors.hardware.pixelInk,
    opacity: 0.5,
  },
  stageRightHud: {
    width: 76,
    alignItems: "flex-end",
    justifyContent: "flex-start",
    alignSelf: "stretch",
    zIndex: 5,
  },
  hangerBtn: {
    width: 48,
    height: 48,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.surfaces.oakBase,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.flat,
  },
  hangerBtnPressed: {
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  hangerBtnPressedShift: {
    transform: [{ scale: 0.96 }, { translateY: 2 }],
  },
  hangerBtnFocused: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  stageXpBand: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: tokens.spacing.sm + 2,
    paddingVertical: tokens.spacing.sm,
  },
  stageStartBand: {
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.sm,
  },

  /* UNIFIED RULED INK ADVENTURER LEDGER */
  unifiedLedgerCard: {
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    overflow: "hidden",
  },
  ledgerBioRow: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
  },
  ledgerHorizRule: {
    height: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  ledgerStatsRow: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  ledgerVertDivider: {
    width: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  bioStripCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: tokens.spacing.xs + 2,
    paddingHorizontal: 4,
    gap: 1,
  },
  bioStripLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
  bioStripVal: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  inkStatCell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: tokens.spacing.xs + 3,
    gap: 2,
  },
  inkStatTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  inkStatNum: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  inkStatLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },

  /* 2x2 Field Notes RPG Attributes */
  attrGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
  },
  attrNoteBox: {
    width: "47%",
    flexGrow: 1,
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingTop: tokens.spacing.sm + 2,
    paddingHorizontal: tokens.spacing.sm,
    paddingBottom: tokens.spacing.sm,
    gap: tokens.spacing.xs,
    overflow: "hidden",
    ...tokens.elevation.flat,
  },
  attrTopAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  attrHeaderRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: tokens.spacing.xs,
  },
  attrShort: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
  },
  attrName: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  attrScore: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  attrBarTrack: {
    flexDirection: "row",
    gap: 2,
    height: 9,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 1,
  },
  attrBarSeg: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    position: "relative",
  },
  attrBarShine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2,
  },
  attrDetail: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  fullWidthBtn: {
    width: "100%",
  },
});
