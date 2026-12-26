import { useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AdventureRunnerBanner } from "../../components/graal/AdventureRunnerBanner";
import { OakButton } from "../../components/graal/GraalControls";
import { PixelIcon } from "../../components/graal/PixelArt";
import { tokens } from "../../src/theme/tokens";

const SAMPLE_EXERCISES = [
  {
    id: "e1",
    name: "Incline Dumbbell Press",
    target: "3 sets × 8–12 reps",
    setIndex: 1,
    totalSets: 3,
    lastTime: "25 lb × 9 reps (Dec 25)",
    defaultWeight: "25",
    defaultReps: "8",
    tiltDeg: "-1.2deg",
    pinOffset: 0,
    tearSide: "right" as const,
  },
  {
    id: "e2",
    name: "Machine Shoulder Press",
    target: "3 sets × 8–12 reps",
    setIndex: 1,
    totalSets: 3,
    lastTime: "50 lb × 10 reps (Dec 25)",
    defaultWeight: "50",
    defaultReps: "8",
    tiltDeg: "1.1deg",
    pinOffset: -18,
    tearSide: "left" as const,
  },
  {
    id: "e3",
    name: "Pec Deck Machine Fly",
    target: "3 sets × 12–15 reps",
    setIndex: 1,
    totalSets: 3,
    lastTime: "20 lb × 12 reps (Dec 25)",
    defaultWeight: "20",
    defaultReps: "12",
    tiltDeg: "-0.7deg",
    pinOffset: 22,
    tearSide: "right" as const,
  },
];

export default function ActiveWorkoutPreviewScreen() {
  const [filter, setFilter] = useState<"all" | "remaining" | "done">("all");
  const [restSeconds, setRestSeconds] = useState(0);

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <View style={styles.rootWrap} testID="preview-ready">
        {/* TOP: Looping Side-Scrolling Adventure Runner + Timer + Rest Timer */}
        <AdventureRunnerBanner
          routineName="Push Day"
          elapsedLabel="00m 48s"
          completedSets={3}
          totalSets={18}
          restSecondsLeft={restSeconds}
          onStartRest={(sec) => setRestSeconds(sec)}
          onSkipRest={() => setRestSeconds(0)}
        />

        {/* LOWER: Dark Oak Quest Board with Tilted Pinned Parchment Task Slips */}
        <View style={styles.woodBoardBody}>
          {/* Subtle wood plank seams */}
          {[1, 2, 3, 4, 5, 6, 7].map((plank) => (
            <View
              key={plank}
              style={[styles.woodPlankSeam, { top: plank * 86 }]}
              accessibilityElementsHidden
            />
          ))}
          <View style={styles.boardBrassRail} accessibilityElementsHidden />

          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* Board Header + Filter Tabs */}
            <View style={styles.exercisesHeader}>
              <View style={styles.headerTitleCluster}>
                <PixelIcon name="fist" pixelSize={2} />
                <Text style={[styles.sectionTitle, tokens.typography.crispPixelText]}>
                  Your Exercises
                </Text>
              </View>
              <Text style={styles.boardSubtitle}>Today&apos;s Log</Text>
            </View>

            <View style={styles.filterTabsRow}>
              {[
                { key: "all" as const, label: "All (6)" },
                { key: "remaining" as const, label: "Left (6)" },
                { key: "done" as const, label: "Done (0)" },
              ].map((tab) => {
                const isSelected = filter === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setFilter(tab.key)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    style={[
                      styles.filterTabBtn,
                      isSelected && styles.filterTabBtnActive,
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterTabText,
                        tokens.typography.crispPixelText,
                        isSelected && styles.filterTabTextActive,
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Asymmetrically Tilted, Thumbtack-Pinned Parchment Quest Slips */}
            <View style={styles.slipsList}>
              {SAMPLE_EXERCISES.map((ex) => (
                <View
                  key={ex.id}
                  style={[
                    styles.questSlipWrap,
                    { transform: [{ rotate: ex.tiltDeg }] },
                  ]}
                >
                  {/* Pixel Thumbtack Pin at top of slip */}
                  <View
                    style={[
                      styles.thumbtackPinPos,
                      { marginLeft: ex.pinOffset },
                    ]}
                    accessibilityElementsHidden
                  >
                    <View style={styles.pinCastShadow} />
                    <PixelIcon name="thumbtack" pixelSize={2} />
                  </View>

                  {/* Weathered Aged-Edge Parchment Slip (AoE2 Objectives Style) */}
                  <View style={styles.questSlipPaper}>
                    {/* Aged burnt/worn inner parchment border */}
                    <View style={styles.agedEdgeBorder} pointerEvents="none" accessibilityElementsHidden />
                    {/* Corner ink scroll ornaments */}
                    <View style={[styles.filigreeTick, styles.filigreeTL]} accessibilityElementsHidden />
                    <View style={[styles.filigreeTick, styles.filigreeTR]} accessibilityElementsHidden />
                    <View style={[styles.filigreeTick, styles.filigreeBL]} accessibilityElementsHidden />
                    <View style={[styles.filigreeTick, styles.filigreeBR]} accessibilityElementsHidden />
                    {/* Asymmetric torn edge bite */}
                    <View
                      style={[
                        styles.slipTearBite,
                        ex.tearSide === "right" ? styles.tearRight : styles.tearLeft,
                      ]}
                      accessibilityElementsHidden
                    />

                    {/* Framed Objective Header Banner */}
                    <View style={styles.slipTitleBanner}>
                      <Text style={styles.exerciseName} numberOfLines={2}>
                        {ex.name}
                      </Text>
                      <View style={styles.setBadge}>
                        <Text style={[styles.setBadgeText, tokens.typography.crispPixelText]}>
                          Set {ex.setIndex}/{ex.totalSets}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.exerciseTarget}>Target: {ex.target}</Text>

                    <View style={styles.lastTimeStrip}>
                      <Text style={styles.lastTimeLabel}>Last:</Text>
                      <Text style={styles.lastTimeVal}>{ex.lastTime}</Text>
                    </View>

                    <View style={styles.logInputsRow}>
                      <View style={styles.inputCol}>
                        <Text style={styles.inputFieldLabel}>Weight (lb)</Text>
                        <View style={styles.darkInputTrough}>
                          <TextInput
                            style={[
                              styles.darkTextInput,
                              Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                            ]}
                            defaultValue={ex.defaultWeight}
                            keyboardType="numeric"
                          />
                        </View>
                      </View>

                      <View style={styles.inputCol}>
                        <Text style={styles.inputFieldLabel}>Reps</Text>
                        <View style={styles.darkInputTrough}>
                          <TextInput
                            style={[
                              styles.darkTextInput,
                              Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                            ]}
                            defaultValue={ex.defaultReps}
                            keyboardType="numeric"
                          />
                        </View>
                      </View>

                      <View style={styles.logBtnCol}>
                        <OakButton
                          label={`Log #${ex.setIndex}`}
                          variant="primary"
                          onPress={() => {}}
                          style={styles.logSetBtn}
                        />
                      </View>
                    </View>
                  </View>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>

        {/* Pinned Finish Workout Footer */}
        <View style={styles.footerDock}>
          <OakButton
            label="Finish Workout"
            variant="primary"
            onPress={() => {}}
            leftIcon={<PixelIcon name="check" pixelSize={2} />}
            style={styles.finishBtn}
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  rootWrap: {
    flex: 1,
  },

  /* Dark Oak Quest Board Surface */
  woodBoardBody: {
    flex: 1,
    position: "relative",
    backgroundColor: tokens.colors.hardware.trimShadow,
    overflow: "hidden",
  },
  woodPlankSeam: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    opacity: 0.45,
  },
  boardBrassRail: {
    height: 4,
    backgroundColor: tokens.colors.surfaces.oakBase,
    borderBottomWidth: 2,
    borderBottomColor: tokens.colors.hardware.pixelInk,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: tokens.spacing.md,
    paddingTop: tokens.spacing.md,
    paddingBottom: tokens.spacing.xl,
    gap: tokens.spacing.sm + 4,
  },
  exercisesHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  headerTitleCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  sectionTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    ...tokens.typography.textShadows.onDark,
  },
  boardSubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnDark,
  },
  filterTabsRow: {
    flexDirection: "row",
    gap: tokens.spacing.xs + 2,
  },
  filterTabBtn: {
    flex: 1,
    minHeight: 40,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  filterTabBtnActive: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  filterTabText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnDark,
  },
  filterTabTextActive: {
    color: tokens.colors.text.gralatGold,
  },

  /* Pinned Tilted Quest Slips */
  slipsList: {
    gap: tokens.spacing.md + 4,
    paddingTop: 6,
    paddingHorizontal: 4,
  },
  questSlipWrap: {
    position: "relative",
    paddingTop: 8,
  },
  thumbtackPinPos: {
    position: "absolute",
    top: -4,
    alignSelf: "center",
    alignItems: "center",
    zIndex: 12,
  },
  pinCastShadow: {
    position: "absolute",
    top: 12,
    left: 4,
    width: 14,
    height: 6,
    backgroundColor: tokens.colors.hardware.pixelInk,
    opacity: 0.45,
  },
  questSlipPaper: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingTop: tokens.spacing.md,
    paddingBottom: tokens.spacing.sm + 4,
    paddingHorizontal: tokens.spacing.sm + 6,
    gap: tokens.spacing.xs + 3,
    ...tokens.elevation.raised1,
  },
  agedEdgeBorder: {
    position: "absolute",
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderWidth: 2,
    borderColor: tokens.colors.surfaces.oakBase,
    opacity: 0.5,
  },
  filigreeTick: {
    position: "absolute",
    width: 8,
    height: 8,
    borderColor: tokens.colors.surfaces.oakDark,
  },
  filigreeTL: { top: 5, left: 5, borderTopWidth: 2, borderLeftWidth: 2 },
  filigreeTR: { top: 5, right: 5, borderTopWidth: 2, borderRightWidth: 2 },
  filigreeBL: { bottom: 5, left: 5, borderBottomWidth: 2, borderLeftWidth: 2 },
  filigreeBR: { bottom: 5, right: 5, borderBottomWidth: 2, borderRightWidth: 2 },
  slipTearBite: {
    position: "absolute",
    top: 52,
    width: 6,
    height: 10,
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderColor: tokens.colors.hardware.pixelInk,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    zIndex: 4,
  },
  tearRight: {
    right: -2,
    borderLeftWidth: 2,
  },
  tearLeft: {
    left: -2,
    borderRightWidth: 2,
  },
  slipTitleBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.oakDark,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 5,
  },
  exerciseName: {
    flex: 1,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  setBadge: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.semantic.gralatGold,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  setBadgeText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  exerciseTarget: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  lastTimeStrip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.cobbleDark,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 4,
  },
  lastTimeLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnLight,
  },
  lastTimeVal: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
    color: tokens.colors.surfaces.meadowDeep,
  },
  logInputsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: tokens.spacing.xs + 2,
  },
  inputCol: {
    flex: 1,
    gap: 3,
  },
  inputFieldLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnLight,
  },
  darkInputTrough: {
    height: 48,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    justifyContent: "center",
    paddingHorizontal: tokens.spacing.sm,
  },
  darkTextInput: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    textAlign: "center",
  },
  logBtnCol: {
    minWidth: 92,
  },
  logSetBtn: {
    minHeight: 48,
  },
  footerDock: {
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.surfaces.oakBase,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm + 2,
  },
  finishBtn: {
    width: "100%",
  },
});
