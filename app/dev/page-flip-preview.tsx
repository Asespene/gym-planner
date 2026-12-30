import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { PixelIcon } from "../../components/graal/PixelArt";
import { tokens } from "../../src/theme/tokens";

interface FrameSpec {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  rotateDeg: number;
  shadowOpacity: number;
  edgeHighlightOpacity: number;
  activeTab: "plan" | "log";
}

const KEYFRAMES: FrameSpec[] = [
  {
    id: "page-flip-frame-1",
    badge: "FRAME 1 — 0ms",
    title: "Page Lifts From Spine",
    subtitle: "rotateY(-26deg), hinge shadow 0.42",
    rotateDeg: -26,
    shadowOpacity: 0.42,
    edgeHighlightOpacity: 0.9,
    activeTab: "log",
  },
  {
    id: "page-flip-frame-2",
    badge: "FRAME 2 — 110ms",
    title: "Mid-Flip Sweep",
    subtitle: "rotateY(-11deg), hinge shadow 0.22",
    rotateDeg: -11,
    shadowOpacity: 0.22,
    edgeHighlightOpacity: 0.55,
    activeTab: "log",
  },
  {
    id: "page-flip-frame-3",
    badge: "FRAME 3 — 240ms",
    title: "Settled Flat",
    subtitle: "rotateY(0deg), ease-out cubic complete",
    rotateDeg: 0,
    shadowOpacity: 0,
    edgeHighlightOpacity: 0,
    activeTab: "log",
  },
];

const SPINE_RINGS = [0, 1, 2, 3, 4] as const;

function MiniBookFrame({
  frame,
  animatedRotate,
  animatedShadow,
}: {
  frame: FrameSpec;
  animatedRotate?: { value: number };
  animatedShadow?: { value: number };
}) {
  const staticStyle = {
    transform: [
      { perspective: 1000 },
      { rotateY: `${frame.rotateDeg}deg` },
    ],
    transformOrigin: "left center" as const,
  };

  return (
    <View style={styles.bookOuter}>
      {/* Brass corner trims */}
      <View style={[styles.brassCorner, styles.cornerTL]} accessibilityElementsHidden />
      <View style={[styles.brassCorner, styles.cornerTR]} accessibilityElementsHidden />
      <View style={[styles.brassCorner, styles.cornerBL]} accessibilityElementsHidden />
      <View style={[styles.brassCorner, styles.cornerBR]} accessibilityElementsHidden />

      <View style={styles.bookRow}>
        {/* Left Leather Spine */}
        <View style={styles.spine} accessibilityElementsHidden>
          <View style={styles.spineSheen} />
          {SPINE_RINGS.map((r) => (
            <View key={r} style={styles.ringWrap}>
              <View style={styles.ringMetal}>
                <View style={styles.ringShine} />
              </View>
            </View>
          ))}
        </View>

        {/* Page Stack Column */}
        <View style={styles.pageColumn}>
          <View style={styles.pageStage}>
            {/* Underneath destination page visible behind lifted corner */}
            <View style={styles.underPage} accessibilityElementsHidden>
              <View style={styles.underPageRule} />
              <View style={styles.underPageRule} />
              <View style={styles.underPageRule} />
            </View>

            {/* Turning Parchment Page hinged on the left spine */}
            <View style={[styles.turningPage, !animatedRotate && staticStyle]}>
              <View style={styles.pageHeader}>
                <View style={styles.miniBackBtn}>
                  <View style={styles.chevronFlip}>
                    <PixelIcon name="chevron" color={tokens.colors.text.onLight} pixelSize={1} />
                  </View>
                </View>
                <View style={styles.headerCenter}>
                  <Text style={[styles.pageTitle, tokens.typography.crispPixelText]}>
                    {frame.activeTab === "log" ? "WORKOUT LOG" : "WORKOUT PLAN"}
                  </Text>
                  <Text style={styles.pageSub}>
                    {frame.activeTab === "log" ? "Past Workouts" : "Weekly Schedule"}
                  </Text>
                </View>
                <View style={styles.stampBox}>
                  <PixelIcon name="sword" color={tokens.colors.semantic.pondBlueLight} pixelSize={1} />
                  <Text style={[styles.stampText, tokens.typography.crispPixelText]}>6</Text>
                </View>
              </View>

              <View style={styles.doubleRule} accessibilityElementsHidden />

              {/* Sample Workout Card on Page */}
              <View style={styles.sampleCard}>
                <View style={styles.sampleStripe} />
                <Text style={styles.sampleCardTitle}>Push Day (No Barbell)</Text>
                <Text style={styles.sampleCardDate}>Tue, Dec 22, 1:42 PM</Text>
                <View style={styles.sampleStatsBar}>
                  <Text style={[styles.sampleStatBlue, tokens.typography.crispPixelText]}>1h 15m</Text>
                  <Text style={[styles.sampleStatWhite, tokens.typography.crispPixelText]}>21 sets</Text>
                  <Text style={[styles.sampleStatGold, tokens.typography.crispPixelText]}>9,249 lb</Text>
                </View>
                <Text style={styles.sampleExLine}>Pec Deck Machine Fly — 26×10, 26×13</Text>
                <Text style={styles.sampleExLine}>Machine Chest Press — 40×8, 70×11</Text>
              </View>

              {/* Dynamic Spine Crease Shadow Overlay */}
              {(animatedShadow ? animatedShadow.value : frame.shadowOpacity) > 0 ? (
                <View
                  style={[
                    styles.creaseShadow,
                    {
                      opacity: animatedShadow
                        ? animatedShadow.value
                        : frame.shadowOpacity,
                    },
                  ]}
                  accessibilityElementsHidden
                />
              ) : null}

              {/* Right Paper Curl Rim Highlight during lift */}
              {frame.edgeHighlightOpacity > 0 ? (
                <View
                  style={[
                    styles.rightCurlRim,
                    { opacity: frame.edgeHighlightOpacity },
                  ]}
                  accessibilityElementsHidden
                />
              ) : null}
            </View>
          </View>

          {/* Stacked Page Edge + Hanging Bookmarks */}
          <View style={styles.pageEdgeStack} accessibilityElementsHidden>
            <View style={styles.edgeLayer0} />
            <View style={styles.edgeLayer1} />
          </View>

          <View style={styles.ribbonsRow}>
            <View style={[styles.ribbon, styles.ribbonGreen]}>
              <PixelIcon name="calendar" color={tokens.colors.semantic.gralatGreenLight} pixelSize={1} />
              <Text style={[styles.ribbonText, tokens.typography.crispPixelText]}>Plan</Text>
            </View>
            <View style={[styles.ribbon, styles.ribbonBlue, styles.ribbonActive]}>
              <PixelIcon name="sword" color={tokens.colors.semantic.pondBlueLight} pixelSize={1} />
              <Text style={[styles.ribbonText, tokens.typography.crispPixelText]}>Log</Text>
            </View>
            <View style={[styles.ribbon, styles.ribbonOak]}>
              <PixelIcon name="trophy" color={tokens.colors.semantic.gralatGold} pixelSize={1} />
              <Text style={[styles.ribbonTextDark, tokens.typography.crispPixelText]}>PRs</Text>
            </View>
            <View style={[styles.ribbon, styles.ribbonRed]}>
              <PixelIcon name="shield" color={tokens.colors.semantic.heartRedLight} pixelSize={1} />
              <Text style={[styles.ribbonText, tokens.typography.crispPixelText]}>Tools</Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

export default function PageFlipPreviewScreen() {
  const reducedMotion = useReducedMotion();
  const [liveTab, setLiveTab] = useState<"plan" | "log">("plan");
  const flipDeg = useSharedValue(0);
  const creaseOpacity = useSharedValue(0);

  const triggerLiveFlip = (nextTab: "plan" | "log") => {
    setLiveTab(nextTab);
    if (reducedMotion) {
      flipDeg.value = 0;
      creaseOpacity.value = 0;
      return;
    }
    const startAngle = nextTab === "log" ? -26 : 18;
    flipDeg.value = startAngle;
    creaseOpacity.value = 0.4;
    flipDeg.value = withTiming(0, {
      duration: 240,
      easing: Easing.out(Easing.cubic),
    });
    creaseOpacity.value = withTiming(0, {
      duration: 240,
      easing: Easing.out(Easing.cubic),
    });
  };

  const liveAnimStyle = useAnimatedStyle(() => ({
    transform: [{ perspective: 1000 }, { rotateY: `${flipDeg.value}deg` }],
    transformOrigin: "left center",
  }));

  const liveCreaseStyle = useAnimatedStyle(() => ({
    opacity: creaseOpacity.value,
  }));

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        testID="preview-ready"
      >
        <View style={styles.headerBlock}>
          <Text style={[styles.screenTitle, tokens.typography.crispPixelText]}>
            BOOK PAGE-FLIP PREVIEW
          </Text>
          <Text style={styles.screenSub}>
            240ms ease-out hinge flip from the left spine (replaces iOS slide_from_right)
          </Text>
        </View>

        {/* Interactive Demo Trigger */}
        <View style={styles.demoBar}>
          <Pressable
            onPress={() => triggerLiveFlip("plan")}
            style={[styles.demoBtn, liveTab === "plan" && styles.demoBtnActive]}
          >
            <Text style={[styles.demoBtnText, tokens.typography.crispPixelText]}>
              Flip to Plan
            </Text>
          </Pressable>
          <Pressable
            onPress={() => triggerLiveFlip("log")}
            style={[styles.demoBtn, liveTab === "log" && styles.demoBtnActive]}
          >
            <Text style={[styles.demoBtnText, tokens.typography.crispPixelText]}>
              Flip to Log
            </Text>
          </Pressable>
        </View>

        {/* Live Animated Sample */}
        <View style={styles.liveBox}>
          <Animated.View style={[styles.livePageWrap, liveAnimStyle]}>
            <Text style={[styles.liveTitle, tokens.typography.crispPixelText]}>
              {liveTab === "plan" ? "WORKOUT PLAN" : "WORKOUT LOG"}
            </Text>
            <Text style={styles.liveCopy}>
              Tap either button above to test the 240ms page flip live.
            </Text>
            <Animated.View
              style={[styles.creaseShadow, liveCreaseStyle]}
              accessibilityElementsHidden
            />
          </Animated.View>
        </View>

        {/* 3 Keyframe Cards for Visual Context */}
        {KEYFRAMES.map((frame) => (
          <View
            key={frame.id}
            testID={`preview-card-${frame.id}`}
            style={styles.frameCard}
          >
            <View style={styles.frameMetaRow}>
              <View style={styles.frameBadge}>
                <Text style={[styles.frameBadgeText, tokens.typography.crispPixelText]}>
                  {frame.badge}
                </Text>
              </View>
              <Text style={styles.frameMetaTitle}>{frame.title}</Text>
            </View>
            <Text style={styles.frameMetaSub}>{frame.subtitle}</Text>
            <MiniBookFrame frame={frame} />
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  scrollContent: {
    padding: tokens.spacing.md,
    gap: tokens.spacing.md,
  },
  headerBlock: {
    gap: 4,
  },
  screenTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGold,
    ...tokens.typography.textShadows.onDark,
  },
  screenSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  demoBar: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
  },
  demoBtn: {
    flex: 1,
    minHeight: 44,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  demoBtnActive: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  demoBtnText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    color: tokens.colors.text.onDark,
    fontWeight: "700",
  },
  liveBox: {
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.sm,
  },
  livePageWrap: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.md,
    gap: 4,
    overflow: "hidden",
  },
  liveTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    color: tokens.colors.text.onLight,
    fontWeight: "700",
  },
  liveCopy: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    color: tokens.colors.text.mutedOnLight,
  },
  frameCard: {
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.sm + 2,
    gap: tokens.spacing.xs + 2,
    ...tokens.elevation.raised1,
  },
  frameMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  frameBadge: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderWidth: 2,
    borderColor: tokens.colors.semantic.gralatGreen,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  frameBadgeText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    color: tokens.colors.semantic.gralatGreenLight,
    fontWeight: "700",
  },
  frameMetaTitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  frameMetaSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 12,
    color: tokens.colors.text.mutedOnDark,
  },
  bookOuter: {
    position: "relative",
    backgroundColor: tokens.colors.hardware.trimShadow,
    padding: 5,
    paddingLeft: 0,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  brassCorner: {
    position: "absolute",
    width: 10,
    height: 10,
    borderColor: tokens.colors.semantic.gralatGold,
    zIndex: 20,
  },
  cornerTL: { top: 2, left: 2, borderTopWidth: 2, borderLeftWidth: 2 },
  cornerTR: { top: 2, right: 2, borderTopWidth: 2, borderRightWidth: 2 },
  cornerBL: { bottom: 2, left: 2, borderBottomWidth: 2, borderLeftWidth: 2 },
  cornerBR: { bottom: 2, right: 2, borderBottomWidth: 2, borderRightWidth: 2 },
  bookRow: {
    flexDirection: "row",
  },
  spine: {
    width: 16,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderRightWidth: 2,
    borderRightColor: tokens.colors.hardware.pixelInk,
    justifyContent: "space-evenly",
    alignItems: "center",
    paddingVertical: 12,
    zIndex: 10,
  },
  spineSheen: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 2,
    width: 2,
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },
  ringWrap: {
    marginRight: -8,
  },
  ringMetal: {
    width: 12,
    height: 5,
    backgroundColor: tokens.colors.surfaces.oakBase,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  ringShine: {
    height: 2,
    backgroundColor: tokens.colors.semantic.gralatGoldLight,
  },
  pageColumn: {
    flex: 1,
  },
  pageStage: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    borderWidth: 2,
    borderLeftWidth: 0,
    borderColor: tokens.colors.hardware.pixelInk,
    overflow: "hidden",
  },
  underPage: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    padding: 16,
    justifyContent: "space-evenly",
  },
  underPageRule: {
    height: 2,
    backgroundColor: tokens.colors.surfaces.oakDark,
    opacity: 0.35,
  },
  turningPage: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    padding: 10,
    paddingLeft: 14,
    gap: 8,
    overflow: "hidden",
  },
  pageHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  miniBackBtn: {
    width: 28,
    height: 28,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  chevronFlip: {
    transform: [{ scaleX: -1 }],
  },
  headerCenter: {
    flex: 1,
    alignItems: "center",
  },
  pageTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 12,
    color: tokens.colors.text.onLight,
    fontWeight: "700",
  },
  pageSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    color: tokens.colors.text.mutedOnLight,
    fontWeight: "600",
  },
  stampBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  stampText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    color: tokens.colors.semantic.pondBlueLight,
    fontWeight: "700",
  },
  doubleRule: {
    height: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  sampleCard: {
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 8,
    gap: 4,
  },
  sampleStripe: {
    height: 3,
    backgroundColor: tokens.colors.semantic.pondBlue,
    marginBottom: 2,
  },
  sampleCardTitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 13,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  sampleCardDate: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    color: tokens.colors.text.mutedOnLight,
  },
  sampleStatsBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: tokens.colors.surfaces.hudBase,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginVertical: 2,
  },
  sampleStatBlue: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    color: tokens.colors.semantic.pondBlueLight,
  },
  sampleStatWhite: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    color: tokens.colors.text.onDark,
  },
  sampleStatGold: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    color: tokens.colors.semantic.gralatGold,
  },
  sampleExLine: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    color: tokens.colors.text.onLight,
  },
  creaseShadow: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 34,
    backgroundColor: tokens.colors.hardware.pixelInk,
    pointerEvents: "none",
  },
  rightCurlRim: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: 5,
    backgroundColor: tokens.colors.hardware.trimHighlight,
    borderLeftWidth: 2,
    borderLeftColor: tokens.colors.surfaces.oakDark,
    pointerEvents: "none",
  },
  pageEdgeStack: {
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    gap: 1,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  edgeLayer0: {
    height: 3,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  edgeLayer1: {
    height: 3,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    marginRight: 3,
  },
  ribbonsRow: {
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 3,
  },
  ribbon: {
    flex: 1,
    height: 44,
    borderWidth: 2,
    borderTopWidth: 0,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  ribbonActive: {
    height: 50,
    borderLeftColor: tokens.colors.semantic.gralatGold,
    borderRightColor: tokens.colors.semantic.gralatGold,
  },
  ribbonGreen: { backgroundColor: tokens.colors.surfaces.meadowBase },
  ribbonBlue: { backgroundColor: tokens.colors.rarity.blueShade },
  ribbonOak: { backgroundColor: tokens.colors.surfaces.oakBase },
  ribbonRed: { backgroundColor: tokens.colors.rarity.redShade },
  ribbonText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    color: tokens.colors.text.onDark,
    fontWeight: "700",
  },
  ribbonTextDark: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    color: tokens.colors.text.onLight,
    fontWeight: "700",
  },
});
