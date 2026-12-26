import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { DossierBookShell } from "../../components/graal/DossierBook";
import { OakButton } from "../../components/graal/GraalControls";
import { PixelIcon } from "../../components/graal/PixelArt";
import { tokens } from "../../src/theme/tokens";

const WEEK_DAYS = [
  { key: "sun", short: "Su", full: "Sunday", hasWorkout: false, routine: "Rest Day" },
  { key: "mon", short: "Mo", full: "Monday", hasWorkout: true, routine: "Push Day" },
  { key: "tue", short: "Tu", full: "Tuesday", hasWorkout: true, routine: "Pull Day" },
  { key: "wed", short: "We", full: "Wednesday", hasWorkout: true, routine: "Legs + Abs" },
  { key: "thu", short: "Th", full: "Thursday", hasWorkout: true, routine: "Push Day" },
  { key: "fri", short: "Fr", full: "Friday", hasWorkout: true, routine: "Pull Day" },
  { key: "sat", short: "Sa", full: "Saturday", hasWorkout: false, routine: "Rest Day" },
];

const SAMPLE_EXERCISES = [
  { name: "Bulgarian Split Squat", sets: "3", reps: "8–12" },
  { name: "Leg Press Calf Raise", sets: "3", reps: "12–20" },
  { name: "Leg Press", sets: "3", reps: "8–12" },
  { name: "Dumbbell Romanian Deadlift", sets: "3", reps: "8–12" },
  { name: "Plank", sets: "3", reps: "45–60" },
  { name: "Hanging Leg Raise", sets: "3", reps: "10–15" },
  { name: "Side Plank", sets: "3", reps: "8–12" },
  { name: "Dumbbell Step Up", sets: "3", reps: "8–12" },
];

const SAMPLE_ROUTINES = [
  { id: "r1", name: "Push Day", lifts: 7 },
  { id: "r2", name: "Pull Day", lifts: 6 },
  { id: "r3", name: "Legs + Abs", lifts: 8, isToday: true },
];

export default function PlanDossierPreviewScreen() {
  const reducedMotion = useReducedMotion();
  const [selectedDayIdx, setSelectedDayIdx] = useState(3); // Wednesday
  const [focusedDayIdx, setFocusedDayIdx] = useState<number | null>(null);

  const activeDay = WEEK_DAYS[selectedDayIdx];

  return (
    <DossierBookShell
      title="WORKOUT PLAN"
      subtitle="Weekly Schedule"
      activeBookmark="plan"
      onBack={() => {}}
      backAccessibilityLabel="Back to character dossier"
      ruledLineCount={26}
      testID="preview-ready"
      rightStamp={
        <View style={styles.daysStamp}>
          <PixelIcon
            name="calendar"
            color={tokens.colors.semantic.gralatGreenLight}
            accentColor={tokens.colors.semantic.heartRed}
            pixelSize={1}
          />
          <Text style={[styles.daysStampText, tokens.typography.crispPixelText]}>
            5/7
          </Text>
        </View>
      }
    >
      {/* Brass-Riveted Active Plan Crest Banner */}
      <View style={styles.planBanner}>
        <View style={styles.planBannerTopAccent} accessibilityElementsHidden />
        <View style={[styles.rivetDot, styles.rivetTL]} accessibilityElementsHidden />
        <View style={[styles.rivetDot, styles.rivetTR]} accessibilityElementsHidden />
        <View style={[styles.rivetDot, styles.rivetBL]} accessibilityElementsHidden />
        <View style={[styles.rivetDot, styles.rivetBR]} accessibilityElementsHidden />

        <View style={styles.planBannerRow}>
          <View style={styles.planBannerIcon}>
            <PixelIcon name="fist" pixelSize={2} />
          </View>
          <View style={styles.planBannerInfo}>
            <Text
              style={[styles.planBannerName, tokens.typography.crispPixelText]}
              numberOfLines={1}
            >
              GODLY PPL
            </Text>
            <Text style={styles.planBannerSub}>Active training split</Text>
          </View>
          <View style={styles.planDaysChip}>
            <Text style={[styles.planDaysChipText, tokens.typography.crispPixelText]}>
              5 days
            </Text>
          </View>
        </View>

        {/* 7-Pip Weekly Split Cadence Bar */}
        <View style={styles.cadenceRow} accessibilityElementsHidden>
          {WEEK_DAYS.map((day, idx) => (
            <View
              key={day.key}
              style={[
                styles.cadencePip,
                day.hasWorkout && styles.cadencePipActive,
                idx === selectedDayIdx && styles.cadencePipSelected,
              ]}
            />
          ))}
        </View>
      </View>

      {/* Connected Day Index Tabs + Day Schedule Ledger */}
      <View style={styles.connectedLedgerWrap}>
        {/* 7-Day Folder Index Tabs */}
        <View style={styles.weekTabsRow}>
          {WEEK_DAYS.map((day, idx) => {
            const isSelected = idx === selectedDayIdx;
            const isFocused = idx === focusedDayIdx;
            return (
              <Pressable
                key={day.key}
                onPress={() => setSelectedDayIdx(idx)}
                onFocus={() => setFocusedDayIdx(idx)}
                onBlur={() => setFocusedDayIdx((curr) => (curr === idx ? null : curr))}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${day.full}, ${day.routine}`}
                style={({ pressed }) => [
                  styles.dayTabBtn,
                  isSelected && styles.dayTabBtnSelected,
                  pressed && !isSelected && styles.dayTabBtnPressed,
                  pressed && !reducedMotion && styles.dayTabBtnPressedShift,
                  isFocused && styles.dayTabBtnFocused,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
              >
                <Text
                  style={[
                    styles.dayTabText,
                    tokens.typography.crispPixelText,
                    isSelected && styles.dayTabTextSelected,
                    !day.hasWorkout && !isSelected && styles.dayTabTextRest,
                  ]}
                >
                  {day.short}
                </Text>
                <View
                  style={[
                    styles.dayDot,
                    day.hasWorkout
                      ? isSelected
                        ? styles.dayDotSelected
                        : styles.dayDotActive
                      : styles.dayDotRest,
                  ]}
                  accessibilityElementsHidden
                />
              </Pressable>
            );
          })}
        </View>

        {/* Selected Day Schedule Ledger Card */}
        <View style={styles.dayLedgerCard}>
          {/* Emerald Day Header Banner */}
          <View style={styles.dayHeaderBand}>
            <View style={styles.dayStepperRow}>
              <Pressable
                onPress={() => setSelectedDayIdx((i) => (i + 6) % 7)}
                accessibilityRole="button"
                accessibilityLabel="Previous day"
                style={({ pressed }) => [
                  styles.stepperBtn,
                  pressed && styles.stepperBtnPressed,
                ]}
              >
                <View style={styles.chevronFlip}>
                  <PixelIcon
                    name="chevron"
                    color={tokens.colors.text.onDark}
                    pixelSize={2}
                  />
                </View>
              </Pressable>

              <View style={styles.dayTitleCenter}>
                <Text
                  style={[styles.activeDayTitle, tokens.typography.crispPixelText]}
                  numberOfLines={1}
                >
                  {activeDay.full}
                </Text>
                <Text style={styles.activeDayTag} numberOfLines={1}>
                  {activeDay.hasWorkout ? "Training Day" : "Recovery Day"}
                </Text>
              </View>

              <Pressable
                onPress={() => setSelectedDayIdx((i) => (i + 1) % 7)}
                accessibilityRole="button"
                accessibilityLabel="Next day"
                style={({ pressed }) => [
                  styles.stepperBtn,
                  pressed && styles.stepperBtnPressed,
                ]}
              >
                <PixelIcon
                  name="chevron"
                  color={tokens.colors.text.onDark}
                  pixelSize={2}
                />
              </Pressable>
            </View>

            <Pressable
              onPress={() => {}}
              accessibilityRole="button"
              accessibilityLabel="Assign routine to day"
              style={({ pressed }) => [
                styles.assignBtn,
                pressed && styles.assignBtnPressed,
              ]}
            >
              <Text style={[styles.assignBtnText, tokens.typography.crispPixelText]}>
                Assign
              </Text>
            </Pressable>
          </View>

          {/* 3-Column Recessed Tactical Readout Strip with Pixel Icons */}
          <View style={styles.routineStatsStrip}>
            <View style={styles.routineStatCell}>
              <View style={styles.routineStatTop}>
                <PixelIcon name="fist" pixelSize={1} />
                <Text style={[styles.routineStatValGreen, tokens.typography.crispPixelText]}>
                  8
                </Text>
              </View>
              <Text style={styles.routineStatLabel}>Lifts</Text>
            </View>

            <View style={styles.routineStatDivider} />

            <View style={styles.routineStatCell}>
              <View style={styles.routineStatTop}>
                <PixelIcon name="bomb" pixelSize={1} />
                <Text style={[styles.routineStatValGold, tokens.typography.crispPixelText]}>
                  24
                </Text>
              </View>
              <Text style={styles.routineStatLabel}>Sets</Text>
            </View>

            <View style={styles.routineStatDivider} />

            <View style={styles.routineStatCell}>
              <View style={styles.routineStatTop}>
                <PixelIcon
                  name="shield"
                  color={tokens.colors.semantic.pondBlueLight}
                  pixelSize={1}
                />
                <Text style={[styles.routineStatValLight, tokens.typography.crispPixelText]}>
                  Base
                </Text>
              </View>
              <Text style={styles.routineStatLabel}>Version</Text>
            </View>
          </View>

          {/* Routine Body */}
          <View style={styles.dayLedgerBody}>
            <View style={styles.routineSubHeader}>
              <View style={styles.routineTitleCluster}>
                <View style={styles.routineEmeraldDot} accessibilityElementsHidden />
                <Text style={styles.routineName} numberOfLines={1}>
                  Legs + Abs
                </Text>
              </View>

              <Pressable
                onPress={() => {}}
                hitSlop={4}
                accessibilityRole="button"
                accessibilityLabel="Edit routine"
                style={({ pressed }) => [
                  styles.editRoutineBtn,
                  pressed && styles.editRoutineBtnPressed,
                ]}
              >
                <Text style={styles.editRoutineText}>Edit routine</Text>
              </Pressable>
            </View>

            {/* Numbered Field-Manual Exercise Table */}
            <View style={styles.exerciseTable}>
              {SAMPLE_EXERCISES.map((ex, idx) => (
                <View
                  key={ex.name}
                  style={[
                    styles.exerciseRow,
                    idx > 0 && styles.exerciseRowBorder,
                    idx % 2 === 1 && styles.exerciseRowAlt,
                  ]}
                >
                  <Text style={[styles.exerciseIndex, tokens.typography.crispPixelText]}>
                    {String(idx + 1).padStart(2, "0")}
                  </Text>
                  <Text style={styles.exerciseName} numberOfLines={1}>
                    {ex.name}
                  </Text>
                  <View style={styles.exerciseRxTag}>
                    <Text style={styles.exerciseRxText} numberOfLines={1}>
                      {ex.sets}×{ex.reps}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </View>
      </View>

      {/* Workout Routines Roster Card */}
      <View style={styles.routinesFooterCard}>
        <View style={styles.routinesFooterHeader}>
          <Text
            style={[styles.routinesFooterTitle, tokens.typography.crispPixelText]}
          >
            ROUTINES
          </Text>
          <Text style={styles.routinesFooterSub}>3 in GODLY PPL</Text>
        </View>

        {/* Routine Quick-Overview Pills */}
        <View style={styles.routinePillsRow}>
          {SAMPLE_ROUTINES.map((r) => (
            <View
              key={r.id}
              style={[
                styles.routineOverviewPill,
                r.isToday && styles.routineOverviewPillActive,
              ]}
            >
              <Text
                style={[
                  styles.routinePillName,
                  r.isToday && styles.routinePillNameActive,
                ]}
                numberOfLines={1}
              >
                {r.name}
              </Text>
              <Text
                style={[
                  styles.routinePillMeta,
                  r.isToday && styles.routinePillMetaActive,
                ]}
              >
                {r.lifts} lifts
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.routinesActionsRow}>
          <OakButton
            label="Add"
            variant="primary"
            onPress={() => {}}
            leftIcon={
              <PixelIcon
                name="plus"
                color={tokens.colors.text.onLight}
                pixelSize={2}
              />
            }
            style={styles.footerActionBtn}
          />
          <OakButton
            label="More"
            variant="secondary"
            onPress={() => {}}
            style={styles.footerActionBtn}
          />
        </View>
      </View>
    </DossierBookShell>
  );
}

const styles = StyleSheet.create({
  daysStamp: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
  daysStampText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },

  /* Brass-Riveted Plan Crest Banner */
  planBanner: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingTop: tokens.spacing.sm + 4,
    paddingBottom: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.sm + 4,
    gap: tokens.spacing.sm,
    overflow: "hidden",
    ...tokens.elevation.flat,
  },
  planBannerTopAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.semantic.gralatGreen,
  },
  rivetDot: {
    position: "absolute",
    width: 3,
    height: 3,
    backgroundColor: tokens.colors.semantic.gralatGold,
  },
  rivetTL: { top: 6, left: 4 },
  rivetTR: { top: 6, right: 4 },
  rivetBL: { bottom: 4, left: 4 },
  rivetBR: { bottom: 4, right: 4 },
  planBannerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  planBannerIcon: {
    width: 38,
    height: 38,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.trimOak,
    alignItems: "center",
    justifyContent: "center",
  },
  planBannerInfo: {
    flex: 1,
    gap: 1,
  },
  planBannerName: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  planBannerSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  planDaysChip: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.semantic.gralatGreen,
    paddingHorizontal: tokens.spacing.xs + 3,
    paddingVertical: 3,
  },
  planDaysChipText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
  },
  cadenceRow: {
    flexDirection: "row",
    gap: 4,
    paddingTop: 2,
  },
  cadencePip: {
    flex: 1,
    height: 5,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  cadencePipActive: {
    backgroundColor: tokens.colors.surfaces.meadowBase,
  },
  cadencePipSelected: {
    backgroundColor: tokens.colors.semantic.gralatGold,
  },

  /* Connected Day Tabs + Ledger */
  connectedLedgerWrap: {
    gap: 0,
  },
  weekTabsRow: {
    flexDirection: "row",
    gap: 3,
    zIndex: 4,
  },
  dayTabBtn: {
    flex: 1,
    minHeight: 48,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameThinWidth,
    borderBottomWidth: 0,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: tokens.spacing.xs,
  },
  dayTabBtnSelected: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderBottomWidth: 0,
    borderColor: tokens.colors.hardware.pixelInk,
    marginBottom: -2,
    paddingBottom: tokens.spacing.xs + 2,
  },
  dayTabBtnPressed: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  dayTabBtnPressedShift: {
    transform: [{ translateY: 2 }],
  },
  dayTabBtnFocused: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  dayTabText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  dayTabTextSelected: {
    color: tokens.colors.text.gralatGold,
  },
  dayTabTextRest: {
    color: tokens.colors.text.mutedOnLight,
  },
  dayDot: {
    width: 6,
    height: 6,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  dayDotActive: {
    backgroundColor: tokens.colors.semantic.gralatGreen,
  },
  dayDotSelected: {
    backgroundColor: tokens.colors.semantic.gralatGold,
  },
  dayDotRest: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    opacity: 0.45,
  },

  /* Selected Day Schedule Ledger */
  dayLedgerCard: {
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    overflow: "hidden",
    ...tokens.elevation.flat,
  },
  dayHeaderBand: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.xs,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderBottomWidth: tokens.borders.frameStandardWidth,
    borderBottomColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.sm,
  },
  dayStepperRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs,
  },
  stepperBtn: {
    width: 36,
    height: 36,
    backgroundColor: tokens.colors.surfaces.meadowBase,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperBtnPressed: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  chevronFlip: {
    transform: [{ scaleX: -1 }],
  },
  dayTitleCenter: {
    flex: 1,
    alignItems: "center",
  },
  activeDayTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  activeDayTag: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.semantic.gralatGreenLight,
  },
  assignBtn: {
    minHeight: 36,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.semantic.gralatGold,
    paddingHorizontal: tokens.spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  assignBtnPressed: {
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },
  assignBtnText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  routineStatsStrip: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderBottomWidth: tokens.borders.frameStandardWidth,
    borderBottomColor: tokens.colors.hardware.pixelInk,
  },
  routineStatCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: tokens.spacing.xs + 3,
    gap: 2,
  },
  routineStatTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  routineStatDivider: {
    width: 1,
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },
  routineStatValGreen: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  routineStatValGold: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGoldLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  routineStatValLight: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  routineStatLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  dayLedgerBody: {
    padding: tokens.spacing.sm + 2,
    gap: tokens.spacing.sm,
  },
  routineSubHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  routineTitleCluster: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
  },
  routineEmeraldDot: {
    width: 8,
    height: 8,
    backgroundColor: tokens.colors.surfaces.meadowBase,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  routineName: {
    flex: 1,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  editRoutineBtn: {
    minHeight: 34,
    justifyContent: "center",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: tokens.spacing.sm,
  },
  editRoutineBtnPressed: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  editRoutineText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.surfaces.meadowDeep,
  },
  exerciseTable: {
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.cobbleDark,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
    paddingVertical: 6,
    paddingHorizontal: tokens.spacing.xs + 2,
  },
  exerciseRowBorder: {
    borderTopWidth: 1,
    borderTopColor: tokens.colors.surfaces.cobbleDark,
  },
  exerciseRowAlt: {
    backgroundColor: tokens.colors.surfaces.cobbleBase,
  },
  exerciseIndex: {
    width: 22,
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.surfaces.oakDark,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  exerciseName: {
    flex: 1,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  exerciseRxTag: {
    flexShrink: 0,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  exerciseRxText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGoldLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },

  /* Workout Routines Roster Card */
  routinesFooterCard: {
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.sm + 2,
    gap: tokens.spacing.sm,
  },
  routinesFooterHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  routinesFooterTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  routinesFooterSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
  routinePillsRow: {
    flexDirection: "row",
    gap: tokens.spacing.xs + 2,
  },
  routineOverviewPill: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingVertical: tokens.spacing.xs + 2,
    paddingHorizontal: tokens.spacing.xs + 2,
    alignItems: "center",
    gap: 1,
  },
  routineOverviewPillActive: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderColor: tokens.colors.semantic.gralatGreen,
  },
  routinePillName: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  routinePillNameActive: {
    color: tokens.colors.text.onDark,
  },
  routinePillMeta: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
  routinePillMetaActive: {
    color: tokens.colors.semantic.gralatGreenLight,
  },
  routinesActionsRow: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
  },
  footerActionBtn: {
    flex: 1,
  },
});
