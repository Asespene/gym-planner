import { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { DossierBookShell } from "../../components/graal/DossierBook";
import { OakButton } from "../../components/graal/GraalControls";
import { PixelGralat, PixelIcon } from "../../components/graal/PixelArt";
import { useReducedMotion } from "react-native-reanimated";
import { tokens } from "../../src/theme/tokens";

interface PreviewExerciseSession {
  sessionId: string;
  completedAtLabel: string;
  routineName: string;
  topWeight: number;
  topReps: number;
  estimated1RM: number;
  sets: { setNumber: number; weight: number; reps: number }[];
}

interface PreviewExercisePR {
  exerciseName: string;
  totalSessions: number;
  totalSets: number;
  latestDateLabel: string;
  weightDeltaLb: number | null;
  maxWeightLb: number;
  maxWeightReps: number;
  bestEstimated1RM: number;
  latestWeightLb: number;
  latestReps: number;
  sessions: PreviewExerciseSession[];
}

const SAMPLE_EXERCISES: PreviewExercisePR[] = [
  {
    exerciseName: "Pec Deck Machine Fly",
    totalSessions: 3,
    totalSets: 9,
    latestDateLabel: "Dec 22",
    weightDeltaLb: 1,
    maxWeightLb: 26,
    maxWeightReps: 14,
    bestEstimated1RM: 38,
    latestWeightLb: 26,
    latestReps: 13,
    sessions: [
      {
        sessionId: "s1",
        completedAtLabel: "Mon, Dec 22, 2026",
        routineName: "Push Day",
        topWeight: 26,
        topReps: 13,
        estimated1RM: 37,
        sets: [
          { setNumber: 1, weight: 26, reps: 13 },
          { setNumber: 2, weight: 26, reps: 12 },
          { setNumber: 3, weight: 25, reps: 12 },
        ],
      },
      {
        sessionId: "s2",
        completedAtLabel: "Thu, Dec 18, 2026",
        routineName: "Push Day",
        topWeight: 26,
        topReps: 14,
        estimated1RM: 38,
        sets: [
          { setNumber: 1, weight: 26, reps: 14 },
          { setNumber: 2, weight: 25, reps: 13 },
          { setNumber: 3, weight: 25, reps: 12 },
        ],
      },
    ],
  },
  {
    exerciseName: "Machine Chest Press",
    totalSessions: 1,
    totalSets: 3,
    latestDateLabel: "Dec 22",
    weightDeltaLb: null,
    maxWeightLb: 70,
    maxWeightReps: 12,
    bestEstimated1RM: 98,
    latestWeightLb: 70,
    latestReps: 12,
    sessions: [
      {
        sessionId: "s3",
        completedAtLabel: "Mon, Dec 22, 2026",
        routineName: "Push Day",
        topWeight: 70,
        topReps: 12,
        estimated1RM: 98,
        sets: [
          { setNumber: 1, weight: 70, reps: 12 },
          { setNumber: 2, weight: 70, reps: 11 },
          { setNumber: 3, weight: 65, reps: 12 },
        ],
      },
    ],
  },
  {
    exerciseName: "Bar Pressdown",
    totalSessions: 3,
    totalSets: 8,
    latestDateLabel: "Dec 22",
    weightDeltaLb: 20,
    maxWeightLb: 60,
    maxWeightReps: 13,
    bestEstimated1RM: 86,
    latestWeightLb: 60,
    latestReps: 13,
    sessions: [
      {
        sessionId: "s4",
        completedAtLabel: "Mon, Dec 22, 2026",
        routineName: "Push Day",
        topWeight: 60,
        topReps: 13,
        estimated1RM: 86,
        sets: [
          { setNumber: 1, weight: 60, reps: 13 },
          { setNumber: 2, weight: 60, reps: 12 },
          { setNumber: 3, weight: 55, reps: 12 },
        ],
      },
    ],
  },
  {
    exerciseName: "Overhead Cable Tricep Extension",
    totalSessions: 3,
    totalSets: 9,
    latestDateLabel: "Dec 22",
    weightDeltaLb: 15,
    maxWeightLb: 40,
    maxWeightReps: 11,
    bestEstimated1RM: 55,
    latestWeightLb: 40,
    latestReps: 11,
    sessions: [
      {
        sessionId: "s5",
        completedAtLabel: "Mon, Dec 22, 2026",
        routineName: "Push Day",
        topWeight: 40,
        topReps: 11,
        estimated1RM: 55,
        sets: [
          { setNumber: 1, weight: 40, reps: 11 },
          { setNumber: 2, weight: 40, reps: 10 },
          { setNumber: 3, weight: 35, reps: 12 },
        ],
      },
    ],
  },
  {
    exerciseName: "Incline Dumbbell Press",
    totalSessions: 3,
    totalSets: 9,
    latestDateLabel: "Dec 22",
    weightDeltaLb: 10,
    maxWeightLb: 55,
    maxWeightReps: 10,
    bestEstimated1RM: 73,
    latestWeightLb: 55,
    latestReps: 10,
    sessions: [
      {
        sessionId: "s6",
        completedAtLabel: "Mon, Dec 22, 2026",
        routineName: "Push Day",
        topWeight: 55,
        topReps: 10,
        estimated1RM: 73,
        sets: [
          { setNumber: 1, weight: 55, reps: 10 },
          { setNumber: 2, weight: 55, reps: 9 },
          { setNumber: 3, weight: 50, reps: 10 },
        ],
      },
    ],
  },
];

function getDeltaTone(delta: number | null) {
  if (delta === null) {
    return {
      bg: tokens.colors.rarity.blueDeep,
      border: tokens.colors.semantic.pondBlue,
      text: tokens.colors.semantic.pondBlueLight,
      label: "First log",
    };
  }
  if (delta > 0) {
    return {
      bg: tokens.colors.surfaces.meadowDeep,
      border: tokens.colors.semantic.gralatGreen,
      text: tokens.colors.semantic.gralatGreenLight,
      label: `+${delta} lb`,
    };
  }
  if (delta < 0) {
    return {
      bg: tokens.colors.rarity.redDeep,
      border: tokens.colors.semantic.heartRed,
      text: tokens.colors.semantic.heartRedLight,
      label: `${delta} lb`,
    };
  }
  return {
    bg: tokens.colors.surfaces.hudDeep,
    border: tokens.colors.hardware.trimOak,
    text: tokens.colors.text.mutedOnDark,
    label: "Same",
  };
}

export default function ProgressDossierPreviewScreen() {
  const reducedMotion = useReducedMotion();
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [focusedExercise, setFocusedExercise] = useState<string | null>(null);
  const [selectedExercise, setSelectedExercise] = useState<PreviewExercisePR | null>(null);

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return SAMPLE_EXERCISES;
    }
    return SAMPLE_EXERCISES.filter((ex) =>
      ex.exerciseName.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  return (
    <DossierBookShell
      title="PROGRESS & PRS"
      subtitle="Field Records"
      activeBookmark="progress"
      onBack={() => {}}
      backAccessibilityLabel="Back to character dossier"
      ruledLineCount={24}
      testID="preview-ready"
      rightStamp={
        <View style={styles.liftsStamp}>
          <PixelIcon
            name="trophy"
            color={tokens.colors.semantic.gralatGold}
            pixelSize={1}
          />
          <Text style={[styles.liftsStampText, tokens.typography.crispPixelText]}>
            21
          </Text>
        </View>
      }
    >
      {/* 4-Column Ruled Ink Summary Ledger */}
      <View style={styles.inkSummaryTable}>
        <View style={styles.inkSummaryCell}>
          <View style={styles.inkSummaryTop}>
            <PixelIcon name="fist" pixelSize={1} />
            <Text style={[styles.inkSummaryNum, tokens.typography.crispPixelText]}>
              6
            </Text>
          </View>
          <Text style={styles.inkSummaryLabel} numberOfLines={1}>
            Runs
          </Text>
        </View>

        <View style={styles.inkSummaryDivider} />

        <View style={styles.inkSummaryCell}>
          <View style={styles.inkSummaryTop}>
            <PixelIcon
              name="calendar"
              color={tokens.colors.surfaces.meadowBase}
              accentColor={tokens.colors.semantic.heartRed}
              pixelSize={1}
            />
            <Text style={[styles.inkSummaryNum, tokens.typography.crispPixelText]}>
              5
            </Text>
          </View>
          <Text style={styles.inkSummaryLabel} numberOfLines={1}>
            7 Days
          </Text>
        </View>

        <View style={styles.inkSummaryDivider} />

        <View style={styles.inkSummaryCell}>
          <View style={styles.inkSummaryTop}>
            <PixelIcon name="bomb" pixelSize={1} />
            <Text style={[styles.inkSummaryNum, tokens.typography.crispPixelText]}>
              110
            </Text>
          </View>
          <Text style={styles.inkSummaryLabel} numberOfLines={1}>
            Sets
          </Text>
        </View>

        <View style={styles.inkSummaryDivider} />

        <View style={styles.inkSummaryCell}>
          <View style={styles.inkSummaryTop}>
            <PixelGralat color="gold" pixelSize={1} />
            <Text style={[styles.inkSummaryNum, tokens.typography.crispPixelText]}>
              63k
            </Text>
          </View>
          <Text style={styles.inkSummaryLabel} numberOfLines={1}>
            Vol lb
          </Text>
        </View>
      </View>

      {/* Section Title + Search Trough */}
      <View style={styles.sectionHeaderRow}>
        <Text
          style={[styles.sectionTitle, tokens.typography.crispPixelText]}
          numberOfLines={1}
        >
          Exercise PRs
        </Text>
        <Text style={styles.sectionCount}>21 lifts logged</Text>
      </View>

      <View
        style={[
          styles.searchTrough,
          isSearchFocused && styles.searchTroughFocused,
        ]}
      >
        <PixelIcon
          name="search"
          color={tokens.colors.text.mutedOnDark}
          pixelSize={2}
        />
        <TextInput
          style={[
            styles.searchInput,
            Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
          ]}
          placeholder="Search exercises..."
          placeholderTextColor={tokens.colors.text.mutedOnDark}
          value={searchQuery}
          onChangeText={setSearchQuery}
          onFocus={() => setIsSearchFocused(true)}
          onBlur={() => setIsSearchFocused(false)}
          accessibilityLabel="Search exercises"
        />
        {searchQuery.length > 0 ? (
          <Pressable
            onPress={() => setSearchQuery("")}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
            style={({ pressed }) => [
              styles.clearSearchBtn,
              pressed && styles.clearSearchBtnPressed,
            ]}
          >
            <PixelIcon
              name="close"
              color={tokens.colors.text.onDark}
              pixelSize={2}
            />
          </Pressable>
        ) : null}
      </View>

      {/* Exercise PR Ledger Entries */}
      <View style={styles.exerciseList}>
        {filteredExercises.map((exercise) => {
          const delta = getDeltaTone(exercise.weightDeltaLb);
          const isFocused = focusedExercise === exercise.exerciseName;
          const sessionWord = exercise.totalSessions === 1 ? "session" : "sessions";

          return (
            <Pressable
              key={exercise.exerciseName}
              onPress={() => setSelectedExercise(exercise)}
              onFocus={() => setFocusedExercise(exercise.exerciseName)}
              onBlur={() =>
                setFocusedExercise((curr) =>
                  curr === exercise.exerciseName ? null : curr
                )
              }
              accessibilityRole="button"
              accessibilityLabel={`${exercise.exerciseName}, heaviest ${exercise.maxWeightLb} lb times ${exercise.maxWeightReps}`}
              style={({ pressed }) => [
                styles.prEntryCard,
                pressed && styles.prEntryCardPressed,
                pressed && !reducedMotion && styles.prEntryCardPressedShift,
                isFocused && styles.prEntryCardFocused,
                Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
              ]}
            >
              {/* Brass left index tab stripe */}
              <View style={styles.prEntryTabStripe} accessibilityElementsHidden />

              <View style={styles.prEntryHeader}>
                <Text style={styles.prExerciseName} numberOfLines={2}>
                  {exercise.exerciseName}
                </Text>

                <View
                  style={[
                    styles.deltaStamp,
                    {
                      backgroundColor: delta.bg,
                      borderColor: delta.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.deltaStampText,
                      tokens.typography.crispPixelText,
                      { color: delta.text },
                    ]}
                    numberOfLines={1}
                  >
                    {delta.label}
                  </Text>
                </View>
              </View>

              <Text style={styles.prExerciseMeta} numberOfLines={1}>
                {exercise.totalSessions} {sessionWord}, {exercise.totalSets} sets, Last{" "}
                {exercise.latestDateLabel}
              </Text>

              {/* Recessed 3-Column PR Stat Strip */}
              <View style={styles.prMetricsStrip}>
                <View style={styles.prMetricCell}>
                  <Text style={styles.prMetricLabel} numberOfLines={1}>
                    Heaviest
                  </Text>
                  <Text
                    style={[styles.prMetricValGold, tokens.typography.crispPixelText]}
                    numberOfLines={1}
                  >
                    {exercise.maxWeightLb}×{exercise.maxWeightReps}
                  </Text>
                </View>

                <View style={styles.prMetricDivider} />

                <View style={styles.prMetricCell}>
                  <Text style={styles.prMetricLabel} numberOfLines={1}>
                    Est. 1RM
                  </Text>
                  <Text
                    style={[styles.prMetricValGreen, tokens.typography.crispPixelText]}
                    numberOfLines={1}
                  >
                    {exercise.bestEstimated1RM} lb
                  </Text>
                </View>

                <View style={styles.prMetricDivider} />

                <View style={styles.prMetricCell}>
                  <Text style={styles.prMetricLabel} numberOfLines={1}>
                    Latest
                  </Text>
                  <Text
                    style={[styles.prMetricValLight, tokens.typography.crispPixelText]}
                    numberOfLines={1}
                  >
                    {exercise.latestWeightLb}×{exercise.latestReps}
                  </Text>
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Exercise Detail Modal */}
      <Modal
        visible={selectedExercise !== null}
        transparent
        animationType={reducedMotion ? "none" : "fade"}
        onRequestClose={() => setSelectedExercise(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalBookFrame}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleCol}>
                <Text style={styles.modalTitle} numberOfLines={2}>
                  {selectedExercise?.exerciseName}
                </Text>
                <Text style={styles.modalSub}>
                  PR {selectedExercise?.maxWeightLb} lb × {selectedExercise?.maxWeightReps}, Est. 1RM{" "}
                  {selectedExercise?.bestEstimated1RM ?? 0} lb
                </Text>
              </View>
              <OakButton
                label="Done"
                variant="secondary"
                onPress={() => setSelectedExercise(null)}
              />
            </View>

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {selectedExercise?.sessions.map((entry) => {
                const maxBase = Math.max(
                  selectedExercise.bestEstimated1RM,
                  selectedExercise.maxWeightLb,
                  1
                );
                const filledSegs = Math.max(
                  1,
                  Math.min(10, Math.round((entry.estimated1RM / maxBase) * 10))
                );

                return (
                  <View key={entry.sessionId} style={styles.sessionLogCard}>
                    <View style={styles.sessionTopRow}>
                      <View style={styles.sessionDateCol}>
                        <Text style={styles.sessionDate}>{entry.completedAtLabel}</Text>
                        <Text style={styles.sessionRoutine}>{entry.routineName}</Text>
                      </View>
                      <View style={styles.sessionBadgeCol}>
                        <Text style={[styles.sessionTopSet, tokens.typography.crispPixelText]}>
                          {entry.topWeight} lb × {entry.topReps}
                        </Text>
                        <Text style={styles.session1RM}>
                          Est. 1RM {entry.estimated1RM} lb
                        </Text>
                      </View>
                    </View>

                    <View style={styles.segTrack} accessibilityElementsHidden>
                      {Array.from({ length: 10 }).map((_, idx) => (
                        <View
                          key={idx}
                          style={[
                            styles.segCell,
                            idx < filledSegs && styles.segCellFilled,
                          ]}
                        />
                      ))}
                    </View>

                    <View style={styles.setChipsRow}>
                      {entry.sets.map((s) => (
                        <View key={s.setNumber} style={styles.setChip}>
                          <Text style={styles.setChipText}>
                            #{s.setNumber}: {s.weight}×{s.reps}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </DossierBookShell>
  );
}

const styles = StyleSheet.create({
  liftsStamp: {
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
  liftsStampText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    fontVariant: ["lining-nums", "tabular-nums"],
  },

  /* 4-Column Ruled Ink Summary Ledger */
  inkSummaryTable: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
  },
  inkSummaryCell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: tokens.spacing.xs + 3,
    paddingHorizontal: 2,
    gap: 2,
  },
  inkSummaryDivider: {
    width: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  inkSummaryTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  inkSummaryNum: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  inkSummaryLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },

  /* Section Header & Search Trough */
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  sectionTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    ...tokens.typography.textShadows.onLight,
  },
  sectionCount: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.surfaces.meadowDeep,
  },
  searchTrough: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingLeft: tokens.spacing.sm + 4,
    paddingRight: tokens.spacing.xs,
    ...tokens.elevation.inset1,
  },
  searchTroughFocused: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    color: tokens.colors.text.onDark,
  },
  clearSearchBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  clearSearchBtnPressed: {
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },

  /* Exercise PR Ledger Entries */
  exerciseList: {
    gap: tokens.spacing.sm + 2,
  },
  prEntryCard: {
    position: "relative",
    minHeight: 48,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingTop: tokens.spacing.sm + 2,
    paddingBottom: tokens.spacing.sm,
    paddingLeft: tokens.spacing.sm + 6,
    paddingRight: tokens.spacing.sm + 2,
    gap: tokens.spacing.sm,
    ...tokens.elevation.flat,
  },
  prEntryCardPressed: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  prEntryCardPressedShift: {
    transform: [{ translateY: 2 }],
  },
  prEntryCardFocused: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  prEntryTabStripe: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 4,
    backgroundColor: tokens.colors.surfaces.oakDark,
  },
  prEntryHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  prExerciseName: {
    flex: 1,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  prExerciseMeta: {
    marginTop: -4,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
  deltaStamp: {
    borderWidth: tokens.borders.frameThinWidth,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.xs + 3,
    paddingVertical: 3,
  },
  deltaStampText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    fontVariant: ["lining-nums", "tabular-nums"],
  },

  /* Recessed 3-Column PR Stat Strip */
  prMetricsStrip: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
  },
  prMetricCell: {
    flex: 1,
    paddingVertical: tokens.spacing.xs + 2,
    paddingHorizontal: tokens.spacing.xs + 2,
    gap: 2,
  },
  prMetricDivider: {
    width: 1,
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },
  prMetricLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  prMetricValGold: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGoldLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  prMetricValGreen: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  prMetricValLight: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: ["lining-nums", "tabular-nums"],
  },

  /* Modal */
  modalBackdrop: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.modalScrim,
    justifyContent: "flex-end",
    padding: tokens.spacing.sm,
  },
  modalBookFrame: {
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.md,
    maxHeight: "82%",
    gap: tokens.spacing.md,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
    borderBottomWidth: 2,
    borderBottomColor: tokens.colors.hardware.pixelInk,
    paddingBottom: tokens.spacing.sm,
  },
  modalTitleCol: {
    flex: 1,
    gap: 2,
  },
  modalTitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  modalSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.surfaces.meadowDeep,
  },
  modalScroll: {
    flexShrink: 1,
  },
  modalScrollContent: {
    gap: tokens.spacing.sm,
    paddingBottom: tokens.spacing.sm,
  },
  sessionLogCard: {
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.sm + 2,
    gap: tokens.spacing.sm,
  },
  sessionTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: tokens.spacing.sm,
  },
  sessionDateCol: {
    flex: 1,
    gap: 2,
  },
  sessionDate: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  sessionRoutine: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  sessionBadgeCol: {
    alignItems: "flex-end",
    gap: 2,
  },
  sessionTopSet: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
  },
  session1RM: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnDark,
  },
  segTrack: {
    flexDirection: "row",
    gap: 2,
    height: 8,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 1,
  },
  segCell: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },
  segCellFilled: {
    backgroundColor: tokens.colors.semantic.gralatGreen,
  },
  setChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.xs,
  },
  setChip: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.trimOak,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.xs + 3,
    paddingVertical: 2,
  },
  setChipText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.onDark,
  },
});
