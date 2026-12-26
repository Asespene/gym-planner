import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  PixelGralat,
  PixelIcon,
  PixelSprite,
  PixelYinYangOrb,
} from "../../components/graal/PixelArt";
import { tokens } from "../../src/theme/tokens";

const STATS_SAMPLE = [
  {
    key: "str",
    short: "STR",
    label: "Strength",
    rank: "B",
    score: 60,
    delta: "+7",
    detail: "Leg Press: 182 lb",
    color: tokens.colors.semantic.gralatGreen,
    shine: tokens.colors.semantic.gralatGreenLight,
    inkDark: tokens.colors.surfaces.meadowDeep,
  },
  {
    key: "end",
    short: "END",
    label: "Endurance",
    rank: "A",
    score: 77,
    delta: "+9",
    detail: "80 sets/wk, 62m avg",
    color: tokens.colors.semantic.pondBlue,
    shine: tokens.colors.semantic.pondBlueLight,
    inkDark: tokens.colors.rarity.blueDeep,
  },
  {
    key: "con",
    short: "CON",
    label: "Consistency",
    rank: "B",
    score: 68,
    delta: "+8",
    detail: "6/5 wk, 1w streak",
    color: tokens.colors.semantic.gralatGold,
    shine: tokens.colors.semantic.gralatGoldLight,
    inkDark: tokens.colors.surfaces.oakDark,
  },
  {
    key: "pwr",
    short: "PWR",
    label: "Power",
    rank: "S",
    score: 97,
    delta: "+20",
    detail: "21/22 lifts PR'd (8w)",
    color: tokens.colors.rarity.purple,
    shine: tokens.colors.rarity.purpleLight,
    inkDark: tokens.colors.rarity.purpleDeep,
  },
] as const;

/* Tiny hand-drawn pixel tally mark doodle (9x7) */
const TALLY_DOODLE_ROWS = [
  "I.I.I.I.I",
  "I.I.I.I..",
  "I.I.I.II.",
  "I.I.II.I.",
  "I.II.I.I.",
  "II.I.I.I.",
  "I..I.I.I.",
] as const;

/* Tiny pixel quill/scribble wave (14x5) */
const SCRIBBLE_WAVE_ROWS = [
  ".II...II...II.",
  "I..I.I..I.I..I",
  "....I....I....",
  "..II...II...II",
  "II..III..III..",
] as const;

const DOODLE_PALETTE = {
  I: tokens.colors.surfaces.oakDark,
};

function InkBar({
  score,
  color,
  shine,
  segments = 10,
  lightTrack = false,
}: {
  score: number;
  color: string;
  shine: string;
  segments?: number;
  lightTrack?: boolean;
}) {
  const filled = Math.round((Math.max(0, Math.min(100, score)) / 100) * segments);
  return (
    <View
      style={[
        styles.barTrack,
        lightTrack && styles.barTrackLight,
      ]}
      accessibilityElementsHidden
    >
      {Array.from({ length: segments }).map((_, idx) => {
        const isFilled = idx < filled;
        return (
          <View
            key={idx}
            style={[
              styles.barSeg,
              lightTrack && styles.barSegLight,
              isFilled && { backgroundColor: color },
            ]}
          >
            {isFilled ? (
              <View style={[styles.barShine, { backgroundColor: shine }]} />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

/** Shared weathered parchment book frame for comparing all 3 options */
function WornBookCanvas({
  title,
  testID,
  children,
}: {
  title: string;
  testID: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.optionOuter} testID={testID}>
      <Text style={[styles.optionBannerTitle, tokens.typography.crispPixelText]}>
        {title}
      </Text>

      <View style={styles.wornBookFrame}>
        {/* Left spine strip */}
        <View style={styles.miniSpine} accessibilityElementsHidden>
          <View style={styles.miniRing} />
          <View style={styles.miniRing} />
          <View style={styles.miniRing} />
        </View>

        {/* Worn parchment sheet with ruled lines, wear patches, and torn edge notches */}
        <View style={styles.wornPage}>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <View
              key={n}
              style={[styles.ruledLine, { top: n * 38 }]}
              accessibilityElementsHidden
            />
          ))}
          <View style={styles.redMargin} accessibilityElementsHidden />

          {/* Subtle aged parchment wear stains & edge tear notches */}
          <View style={[styles.wearPatch, { top: 8, right: 10, width: 34, height: 14 }]} accessibilityElementsHidden />
          <View style={[styles.wearPatch, { bottom: 16, left: 18, width: 42, height: 12 }]} accessibilityElementsHidden />
          <View style={[styles.inkSpeck, { top: 26, right: 24 }]} accessibilityElementsHidden />
          <View style={[styles.inkSpeck, { bottom: 32, right: 14 }]} accessibilityElementsHidden />
          <View style={styles.rightTearNotch} accessibilityElementsHidden />
          <View style={styles.bottomCornerFold} accessibilityElementsHidden>
            <View style={styles.cornerFoldCrease} />
          </View>

          {children}
        </View>
      </View>
    </View>
  );
}

function CompactLedgerHeader({ worn = false }: { worn?: boolean }) {
  return (
    <View style={[styles.ledgerBox, worn && styles.ledgerBoxWorn]}>
      <View style={styles.ledgerTopRow}>
        <View style={styles.ledgerBioCell}>
          <Text style={styles.ledgerBioLabel}>Goal</Text>
          <Text style={styles.ledgerBioVal}>Lean</Text>
        </View>
        <View style={styles.ledgerVRule} />
        <View style={styles.ledgerBioCell}>
          <Text style={styles.ledgerBioLabel}>Split</Text>
          <Text style={styles.ledgerBioVal}>5 days/wk</Text>
        </View>
      </View>
      <View style={styles.ledgerHRule} />
      <View style={styles.ledgerStatsRow}>
        <View style={styles.ledgerStatCell}>
          <View style={styles.ledgerStatTop}>
            <PixelYinYangOrb tone="heart" pixelSize={1} />
            <Text style={[styles.ledgerStatNum, tokens.typography.crispPixelText]}>5d</Text>
          </View>
          <Text style={styles.ledgerStatSub}>Streak</Text>
        </View>
        <View style={styles.ledgerVRule} />
        <View style={styles.ledgerStatCell}>
          <View style={styles.ledgerStatTop}>
            <PixelIcon name="fist" pixelSize={1} />
            <Text style={[styles.ledgerStatNum, tokens.typography.crispPixelText]}>9</Text>
          </View>
          <Text style={styles.ledgerStatSub}>Runs</Text>
        </View>
        <View style={styles.ledgerVRule} />
        <View style={styles.ledgerStatCell}>
          <View style={styles.ledgerStatTop}>
            <PixelIcon name="bomb" pixelSize={1} />
            <Text style={[styles.ledgerStatNum, tokens.typography.crispPixelText]}>159</Text>
          </View>
          <Text style={styles.ledgerStatSub}>Sets</Text>
        </View>
        <View style={styles.ledgerVRule} />
        <View style={styles.ledgerStatCell}>
          <View style={styles.ledgerStatTop}>
            <PixelGralat color="gold" pixelSize={1} />
            <Text style={[styles.ledgerStatNum, tokens.typography.crispPixelText]}>88k</Text>
          </View>
          <Text style={styles.ledgerStatSub}>All lb</Text>
        </View>
      </View>
    </View>
  );
}

export default function StatsOptionsPreviewScreen() {
  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        testID="preview-ready"
      >
        {/* OPTION A: Hand-Inked Field Journal (Pure Ink-on-Parchment + Scribbles) */}
        <WornBookCanvas
          title="OPTION A: HAND-INKED JOURNAL"
          testID="preview-card-option-a"
        >
          <CompactLedgerHeader worn />

          {/* Handwritten section divider with pixel scribble & tally doodle */}
          <View style={styles.scribbleHeaderRow}>
            <Text style={[styles.inkSectionTitle, tokens.typography.crispPixelText]}>
              Field Attributes
            </Text>
            <View style={styles.doodleCluster}>
              <PixelSprite rows={SCRIBBLE_WAVE_ROWS} palette={DOODLE_PALETTE} pixelSize={1} />
              <PixelSprite rows={TALLY_DOODLE_ROWS} palette={DOODLE_PALETTE} pixelSize={1} />
            </View>
          </View>

          <View style={styles.grid2x2}>
            {STATS_SAMPLE.map((s) => (
              <View key={s.key} style={styles.inkCard}>
                {/* Hand-drawn corner ink ticks */}
                <View style={[styles.inkTick, styles.tickTL]} accessibilityElementsHidden />
                <View style={[styles.inkTick, styles.tickBR]} accessibilityElementsHidden />

                <View style={styles.cardTopRow}>
                  <View style={styles.codeRankRow}>
                    <Text
                      style={[
                        styles.inkCode,
                        tokens.typography.crispPixelText,
                        { color: s.inkDark },
                      ]}
                    >
                      {s.short}
                    </Text>
                    <View style={[styles.inkRankStamp, { backgroundColor: s.inkDark }]}>
                      <Text style={[styles.inkRankText, tokens.typography.crispPixelText]}>
                        {s.rank}
                      </Text>
                    </View>
                  </View>

                  <Text style={[styles.inkScore, tokens.typography.crispPixelText]}>
                    {s.score}
                    <Text style={styles.inkScoreCap}>/100</Text>
                  </Text>
                </View>

                <View style={styles.nameDeltaRow}>
                  <Text style={styles.inkName} numberOfLines={1}>
                    {s.label}
                  </Text>
                  <Text style={[styles.inkDeltaNote, tokens.typography.crispPixelText]}>
                    {s.delta}
                  </Text>
                </View>

                <InkBar score={s.score} color={s.color} shine={s.shine} lightTrack />

                <Text style={styles.inkDetail} numberOfLines={1}>
                  {s.detail}
                </Text>
              </View>
            ))}
          </View>
        </WornBookCanvas>

        {/* OPTION B: Pinned Dark Plates + Brass Tacks, Tape & Worn Margin Scribbles */}
        <WornBookCanvas
          title="OPTION B: PINNED PLATES + WEAR"
          testID="preview-card-option-b"
        >
          <CompactLedgerHeader />

          <View style={styles.scribbleHeaderRow}>
            <Text style={[styles.inkSectionTitle, tokens.typography.crispPixelText]}>
              Pinned Records
            </Text>
            <PixelSprite rows={TALLY_DOODLE_ROWS} palette={DOODLE_PALETTE} pixelSize={1} />
          </View>

          <View style={styles.grid2x2}>
            {STATS_SAMPLE.map((s) => (
              <View key={s.key} style={styles.pinnedDarkCard}>
                {/* Tape strip across top center holding plate to paper */}
                <View style={styles.parchmentTape} accessibilityElementsHidden />
                {/* 2 brass tacks at top corners */}
                <View style={[styles.brassTack, { top: 5, left: 5 }]} accessibilityElementsHidden />
                <View style={[styles.brassTack, { top: 5, right: 5 }]} accessibilityElementsHidden />
                {/* Colored top stripe */}
                <View
                  style={[styles.pinnedTopBar, { backgroundColor: s.color }]}
                  accessibilityElementsHidden
                />

                <View style={styles.cardTopRow}>
                  <View style={styles.codeRankRow}>
                    <Text
                      style={[
                        styles.darkCode,
                        tokens.typography.crispPixelText,
                        { color: s.shine },
                      ]}
                    >
                      {s.short}
                    </Text>
                    <View style={[styles.waxRankSeal, { borderColor: s.color }]}>
                      <Text
                        style={[
                          styles.waxRankText,
                          tokens.typography.crispPixelText,
                          { color: s.shine },
                        ]}
                      >
                        {s.rank}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.darkScoreCol}>
                    <Text style={[styles.darkDelta, tokens.typography.crispPixelText]}>
                      {s.delta}
                    </Text>
                    <Text style={[styles.darkScore, tokens.typography.crispPixelText]}>
                      {s.score}
                    </Text>
                  </View>
                </View>

                <Text style={styles.darkName} numberOfLines={1}>
                  {s.label}
                </Text>

                <InkBar score={s.score} color={s.color} shine={s.shine} />

                <Text style={styles.darkDetail} numberOfLines={1}>
                  {s.detail}
                </Text>
              </View>
            ))}
          </View>
        </WornBookCanvas>

        {/* OPTION C: Guild Master's Ruled Ledger Table (Full-Width Rows + Margin Scribbles) */}
        <WornBookCanvas
          title="OPTION C: GUILD LEDGER ROWS"
          testID="preview-card-option-c"
        >
          <CompactLedgerHeader worn />

          <View style={styles.ledgerTableWrap}>
            <View style={styles.ledgerTableBanner}>
              <Text style={[styles.ledgerTableBannerText, tokens.typography.crispPixelText]}>
                ADVENTURER STAT LOG
              </Text>
              <Text style={styles.ledgerTableHint}>Tap row for tip</Text>
            </View>

            {STATS_SAMPLE.map((s, idx) => (
              <View
                key={s.key}
                style={[
                  styles.ledgerStatRow,
                  idx > 0 && styles.ledgerStatRowBorder,
                  idx % 2 === 1 && styles.ledgerStatRowAlt,
                ]}
              >
                {/* Left Ink Seal */}
                <View style={[styles.rowRankSeal, { backgroundColor: s.inkDark }]}>
                  <Text style={[styles.rowRankLetter, tokens.typography.crispPixelText]}>
                    {s.rank}
                  </Text>
                </View>

                {/* Center Name + 12-Seg Bar + Full Unclipped Detail */}
                <View style={styles.rowCenterCol}>
                  <View style={styles.rowNameLine}>
                    <Text
                      style={[
                        styles.inkCode,
                        tokens.typography.crispPixelText,
                        { color: s.inkDark },
                      ]}
                    >
                      {s.short}
                    </Text>
                    <Text style={styles.inkName}>{s.label}</Text>
                    <Text style={[styles.inkDeltaNote, tokens.typography.crispPixelText]}>
                      {s.delta}
                    </Text>
                  </View>

                  <InkBar
                    score={s.score}
                    color={s.color}
                    shine={s.shine}
                    segments={12}
                    lightTrack
                  />

                  <Text style={styles.inkDetail} numberOfLines={1}>
                    {s.detail}
                  </Text>
                </View>

                {/* Right Score Stamp */}
                <View style={styles.rowRightScore}>
                  <Text style={[styles.inkScoreBig, tokens.typography.crispPixelText]}>
                    {s.score}
                  </Text>
                  <Text style={styles.inkScoreCap}>/100</Text>
                </View>
              </View>
            ))}
          </View>
        </WornBookCanvas>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  scrollContent: {
    padding: tokens.spacing.sm,
    gap: tokens.spacing.lg,
    paddingBottom: tokens.spacing.xl,
  },
  optionOuter: {
    gap: tokens.spacing.xs + 2,
  },
  optionBannerTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    paddingHorizontal: 4,
  },
  wornBookFrame: {
    flexDirection: "row",
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingRight: 4,
    paddingVertical: 4,
  },
  miniSpine: {
    width: 14,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderRightWidth: 2,
    borderRightColor: tokens.colors.hardware.pixelInk,
    justifyContent: "space-evenly",
    alignItems: "center",
    zIndex: 6,
  },
  miniRing: {
    width: 12,
    height: 4,
    marginRight: -8,
    backgroundColor: tokens.colors.surfaces.oakBase,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  wornPage: {
    flex: 1,
    position: "relative",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: 2,
    borderLeftWidth: 0,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingLeft: 16,
    paddingRight: 10,
    paddingVertical: 12,
    gap: 10,
    overflow: "hidden",
  },
  ruledLine: {
    position: "absolute",
    left: 6,
    right: 6,
    height: 1,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    opacity: 0.45,
  },
  redMargin: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 10,
    width: 1,
    backgroundColor: tokens.colors.semantic.heartRed,
    opacity: 0.28,
  },
  wearPatch: {
    position: "absolute",
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    opacity: 0.35,
  },
  inkSpeck: {
    position: "absolute",
    width: 3,
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakDark,
    opacity: 0.5,
  },
  rightTearNotch: {
    position: "absolute",
    top: 96,
    right: -2,
    width: 6,
    height: 10,
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  bottomCornerFold: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 14,
    height: 14,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  cornerFoldCrease: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 7,
    height: 7,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },

  /* Compact Ledger Header */
  ledgerBox: {
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  ledgerBoxWorn: {
    borderStyle: "solid",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  ledgerTopRow: {
    flexDirection: "row",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
  },
  ledgerBioCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 5,
  },
  ledgerBioLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 12,
    color: tokens.colors.text.mutedOnLight,
  },
  ledgerBioVal: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 13,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  ledgerVRule: {
    width: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  ledgerHRule: {
    height: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  ledgerStatsRow: {
    flexDirection: "row",
  },
  ledgerStatCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    gap: 1,
  },
  ledgerStatTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  ledgerStatNum: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 11,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  ledgerStatSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    color: tokens.colors.text.mutedOnLight,
  },

  /* Scribble Header */
  scribbleHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.surfaces.oakDark,
    paddingBottom: 3,
  },
  inkSectionTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 11,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  doodleCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    opacity: 0.75,
  },

  /* Shared 2x2 Grid & Bar */
  grid2x2: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  barTrack: {
    flexDirection: "row",
    gap: 2,
    height: 9,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 1,
  },
  barTrackLight: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  barSeg: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    position: "relative",
  },
  barSegLight: {
    backgroundColor: tokens.colors.surfaces.cobbleBase,
  },
  barShine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  codeRankRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },

  /* OPTION A: Hand-Inked Parchment Cards */
  inkCard: {
    width: "47%",
    flexGrow: 1,
    position: "relative",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 8,
    gap: 4,
  },
  inkTick: {
    position: "absolute",
    width: 5,
    height: 5,
    borderColor: tokens.colors.surfaces.oakDark,
  },
  tickTL: { top: 2, left: 2, borderTopWidth: 1, borderLeftWidth: 1 },
  tickBR: { bottom: 2, right: 2, borderBottomWidth: 1, borderRightWidth: 1 },
  inkCode: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 11,
    fontWeight: "700",
  },
  inkRankStamp: {
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  inkRankText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  inkScore: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 11,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  inkScoreCap: {
    fontSize: 9,
    color: tokens.colors.text.mutedOnLight,
  },
  nameDeltaRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: 4,
  },
  inkName: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 13,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  inkDeltaNote: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    fontWeight: "700",
    color: tokens.colors.surfaces.meadowDeep,
  },
  inkDetail: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 12,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },

  /* OPTION B: Pinned Dark Plates */
  pinnedDarkCard: {
    width: "47%",
    flexGrow: 1,
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingTop: 12,
    paddingHorizontal: 8,
    paddingBottom: 8,
    gap: 4,
  },
  parchmentTape: {
    position: "absolute",
    top: -4,
    alignSelf: "center",
    width: 28,
    height: 7,
    backgroundColor: tokens.colors.surfaces.oakLight,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    zIndex: 6,
  },
  brassTack: {
    position: "absolute",
    width: 3,
    height: 3,
    backgroundColor: tokens.colors.semantic.gralatGold,
    zIndex: 5,
  },
  pinnedTopBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  darkCode: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 11,
    fontWeight: "700",
  },
  waxRankSeal: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  waxRankText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    fontWeight: "700",
  },
  darkScoreCol: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  darkDelta: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
  },
  darkScore: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 12,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  darkName: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 13,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  darkDetail: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 12,
    fontWeight: "600",
    color: tokens.colors.text.onDark,
  },

  /* OPTION C: Guild Master's Ledger Rows */
  ledgerTableWrap: {
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  ledgerTableBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderBottomWidth: 2,
    borderBottomColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  ledgerTableBannerText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  ledgerTableHint: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnDark,
  },
  ledgerStatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  ledgerStatRowBorder: {
    borderTopWidth: 1,
    borderTopColor: tokens.colors.surfaces.cobbleDark,
  },
  ledgerStatRowAlt: {
    backgroundColor: tokens.colors.surfaces.cobbleBase,
  },
  rowRankSeal: {
    width: 28,
    height: 28,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  rowRankLetter: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 12,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  rowCenterCol: {
    flex: 1,
    gap: 3,
  },
  rowNameLine: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 6,
  },
  rowRightScore: {
    alignItems: "flex-end",
  },
  inkScoreBig: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 13,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
});
