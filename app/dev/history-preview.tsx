import { StyleSheet, Text, View } from "react-native";

import { DossierBookShell } from "../../components/graal/DossierBook";
import { OakButton } from "../../components/graal/GraalControls";
import { PixelIcon } from "../../components/graal/PixelArt";
import { tokens } from "../../src/theme/tokens";

interface PreviewHistorySession {
  id: string;
  routineName: string;
  startedAtLabel: string;
  durationLabel: string;
  totalSets: number;
  totalVolumeLabel: string;
  isToday?: boolean;
  exercises: { name: string; setsSummary: string }[];
}

const SAMPLE_HISTORY: PreviewHistorySession[] = [
  {
    id: "h1",
    routineName: "Push Day (No Barbell)",
    startedAtLabel: "Tue, Dec 22, 1:42 PM",
    durationLabel: "1h 15m 5s",
    totalSets: 21,
    totalVolumeLabel: "9,249 lb",
    isToday: true,
    exercises: [
      { name: "Pec Deck Machine Fly", setsSummary: "26×10, 26×13, 26×11" },
      { name: "Machine Chest Press", setsSummary: "40×8, 70×11, 70×12" },
      { name: "Bar Pressdown", setsSummary: "20×10, 50×15, 60×13" },
      { name: "Overhead Cable Tricep Ext.", setsSummary: "25×10, 40×11, 40×11" },
      { name: "Incline Dumbbell Press", setsSummary: "25×9, 50×9, 50×12" },
      { name: "Dumbbell Lateral Raise", setsSummary: "5×10, 10×9, 10×9" },
      { name: "Machine Shoulder Press", setsSummary: "50×9, 90×9, 90×9" },
    ],
  },
  {
    id: "h2",
    routineName: "Pull Day",
    startedAtLabel: "Mon, Dec 21, 5:39 PM",
    durationLabel: "1h 4m 2s",
    totalSets: 18,
    totalVolumeLabel: "11,035 lb",
    exercises: [
      { name: "Wide-Grip Lat Pulldown", setsSummary: "50×10, 100×12, 100×12" },
      { name: "Seated Cable Row", setsSummary: "50×10, 100×12, 100×12" },
      { name: "Cable Rear Delt Fly", setsSummary: "20×10, 25×11, 25×12" },
      { name: "Cable Bicep Curl", setsSummary: "30×10, 50×11, 50×10" },
      { name: "Pull-Up", setsSummary: "155×5, 155×5, 155×4" },
      { name: "Hammer Curl", setsSummary: "20×9, 40×9, 40×10" },
    ],
  },
  {
    id: "h3",
    routineName: "Push Day - Face Pull",
    startedAtLabel: "Fri, Dec 18, 12:38 PM",
    durationLabel: "1h 12m 14s",
    totalSets: 18,
    totalVolumeLabel: "5,760 lb",
    exercises: [
      { name: "Pec Deck Machine Fly", setsSummary: "15×10, 25×10, 25×10" },
      { name: "Barbell Bench Press", setsSummary: "125×6, 125×6, 135×3" },
      { name: "Dumbbell Lateral Raise", setsSummary: "5×10, 10×10, 10×10" },
      { name: "Incline Dumbbell Press", setsSummary: "30×7, 40×12, 40×12" },
    ],
  },
];

export default function HistoryDossierPreviewScreen() {
  return (
    <DossierBookShell
      title="WORKOUT LOG"
      subtitle="Battle History"
      activeBookmark="history"
      onBack={() => {}}
      backAccessibilityLabel="Back to character dossier"
      ruledLineCount={28}
      testID="preview-ready"
      rightStamp={
        <View style={styles.runsStamp}>
          <PixelIcon
            name="sword"
            color={tokens.colors.semantic.pondBlueLight}
            accentColor={tokens.colors.semantic.gralatGold}
            pixelSize={1}
          />
          <Text style={[styles.runsStampText, tokens.typography.crispPixelText]}>
            6
          </Text>
        </View>
      }
    >
      <View style={styles.sessionList}>
        {SAMPLE_HISTORY.map((session) => (
          <View key={session.id} style={styles.sessionEntryCard}>
            {/* Left pond-blue chronicle tab stripe */}
            <View style={styles.sessionTabStripe} accessibilityElementsHidden />

            <View style={styles.sessionHeader}>
              <Text style={styles.routineTitle} numberOfLines={2}>
                {session.routineName}
              </Text>
              <Text style={styles.dateText} numberOfLines={1}>
                {session.startedAtLabel}
              </Text>
            </View>

            {/* Recessed 3-Column Session Stat Strip */}
            <View style={styles.sessionStatsStrip}>
              <View style={styles.sessionStatCell}>
                <Text style={styles.sessionStatLabel}>Time</Text>
                <Text
                  style={[styles.sessionStatValBlue, tokens.typography.crispPixelText]}
                  numberOfLines={1}
                >
                  {session.durationLabel}
                </Text>
              </View>

              <View style={styles.sessionStatDivider} />

              <View style={styles.sessionStatCell}>
                <Text style={styles.sessionStatLabel}>Sets</Text>
                <Text
                  style={[styles.sessionStatValLight, tokens.typography.crispPixelText]}
                  numberOfLines={1}
                >
                  {session.totalSets}
                </Text>
              </View>

              <View style={styles.sessionStatDivider} />

              <View style={styles.sessionStatCell}>
                <Text style={styles.sessionStatLabel}>Volume</Text>
                <Text
                  style={[styles.sessionStatValGold, tokens.typography.crispPixelText]}
                  numberOfLines={1}
                >
                  {session.totalVolumeLabel}
                </Text>
              </View>
            </View>

            {/* Ruled Exercise Log Table */}
            <View style={styles.exercisesTable}>
              {session.exercises.map((ex, idx) => (
                <View
                  key={ex.name}
                  style={[
                    styles.exerciseRow,
                    idx > 0 && styles.exerciseRowBorder,
                  ]}
                >
                  <Text style={styles.exerciseName}>
                    {ex.name}
                  </Text>
                  <Text style={styles.exerciseSets}>
                    {ex.setsSummary}
                  </Text>
                </View>
              ))}
            </View>

            {session.isToday ? (
              <OakButton
                label="Reopen Workout"
                variant="secondary"
                onPress={() => {}}
                leftIcon={
                  <PixelIcon
                    name="play"
                    color={tokens.colors.text.onDark}
                    accentColor={tokens.colors.semantic.gralatGold}
                    pixelSize={2}
                  />
                }
                style={styles.reopenBtn}
              />
            ) : null}
          </View>
        ))}
      </View>
    </DossierBookShell>
  );
}

const styles = StyleSheet.create({
  runsStamp: {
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
  runsStampText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.pondBlueLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  sessionList: {
    gap: tokens.spacing.md,
  },
  sessionEntryCard: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingTop: tokens.spacing.sm + 2,
    paddingBottom: tokens.spacing.sm + 2,
    paddingLeft: tokens.spacing.sm + 6,
    paddingRight: tokens.spacing.sm + 2,
    gap: tokens.spacing.sm,
    ...tokens.elevation.flat,
  },
  sessionTabStripe: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 4,
    backgroundColor: tokens.colors.rarity.blueShade,
  },
  sessionHeader: {
    gap: 2,
  },
  routineTitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  dateText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
  sessionStatsStrip: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
  },
  sessionStatCell: {
    flex: 1,
    paddingVertical: tokens.spacing.xs + 2,
    paddingHorizontal: tokens.spacing.xs + 2,
    gap: 2,
  },
  sessionStatDivider: {
    width: 1,
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },
  sessionStatLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  sessionStatValBlue: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.pondBlueLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  sessionStatValLight: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  sessionStatValGold: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGoldLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  exercisesTable: {
    borderTopWidth: 1,
    borderTopColor: tokens.colors.surfaces.cobbleDark,
    paddingTop: tokens.spacing.xs,
  },
  exerciseRow: {
    flexDirection: "column",
    alignItems: "flex-start",
    gap: 1,
    paddingVertical: 5,
  },
  exerciseRowBorder: {
    borderTopWidth: 1,
    borderTopColor: tokens.colors.surfaces.cobbleBase,
  },
  exerciseName: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  exerciseSets: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  reopenBtn: {
    width: "100%",
  },
});
