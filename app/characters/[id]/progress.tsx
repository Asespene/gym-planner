import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import {
  buildDossierBookmarks,
  type DossierBookmarkItem,
  DossierBookShell,
} from "../../../components/graal/DossierBook";
import { OakButton } from "../../../components/graal/GraalControls";
import { PixelGralat, PixelIcon } from "../../../components/graal/PixelArt";
import { MoreToolsModal } from "../../../components/MoreToolsModal";
import {
  CharacterProgressData,
  ExerciseProgressSummary,
  fetchCharacterProgressData,
} from "../../../lib/supabase/workout_sessions";
import {
  formatLoggedSetCompact,
  isTimedExercise,
} from "../../../src/data/exercises";
import { useWeightUnitStore } from "../../../src/modules/settings/useWeightUnitStore";
import { CharacterToolId } from "../../../src/modules/tools/registry";
import {
  getRecentToolOrder,
  useToolOrderStore,
} from "../../../src/modules/tools/useToolOrderStore";
import { tokens } from "../../../src/theme/tokens";

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

function formatFullDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatCompactVolume(volume: number): string {
  if (volume >= 1000000) {
    return `${(volume / 1000000).toFixed(1)}m`;
  }
  if (volume >= 1000) {
    return `${Math.round(volume / 1000)}k`;
  }
  return volume.toLocaleString();
}

function getDeltaTone(delta: number | null, weightUnit: string) {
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
      label: `+${delta} ${weightUnit}`,
    };
  }
  if (delta < 0) {
    return {
      bg: tokens.colors.rarity.redDeep,
      border: tokens.colors.semantic.heartRed,
      text: tokens.colors.semantic.heartRedLight,
      label: `${delta} ${weightUnit}`,
    };
  }
  return {
    bg: tokens.colors.surfaces.hudDeep,
    border: tokens.colors.hardware.trimOak,
    text: tokens.colors.text.mutedOnDark,
    label: "Same",
  };
}

export default function ProgressScreen() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const characterId = Array.isArray(id) ? id[0] : id;
  const weightUnit = useWeightUnitStore((state) => state.unit);

  const [progress, setProgress] = useState<CharacterProgressData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [focusedExercise, setFocusedExercise] = useState<string | null>(null);
  const [selectedExercise, setSelectedExercise] =
    useState<ExerciseProgressSummary | null>(null);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      async function loadProgress() {
        if (!characterId) {
          setLoadError("A profile ID is required to load progress.");
          setIsLoading(false);
          return;
        }

        try {
          setIsLoading(true);
          setLoadError(null);
          const data = await fetchCharacterProgressData(characterId, 4, {
            unit: weightUnit,
          });
          if (isActive) {
            setProgress(data);
          }
        } catch (err) {
          console.error("Failed to load character progress:", err);
          if (isActive) {
            setLoadError("Failed to load progress data. Please try again.");
          }
        } finally {
          if (isActive) {
            setIsLoading(false);
          }
        }
      }

      void loadProgress();
      return () => {
        isActive = false;
      };
    }, [characterId, weightUnit])
  );

  const filteredExercises = useMemo(() => {
    const list = progress?.exercises ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return list;
    }
    return list.filter((ex) => ex.exerciseName.toLowerCase().includes(q));
  }, [progress, searchQuery]);

  const [isMoreToolsOpen, setIsMoreToolsOpen] = useState(false);
  const recentByCharacter = useToolOrderStore((state) => state.recentByCharacter);
  const recordToolUse = useToolOrderStore((state) => state.recordToolUse);
  const toolOrder = getRecentToolOrder(recentByCharacter, characterId);

  const handleOpenTool = useCallback(
    (toolId: CharacterToolId) => {
      setIsMoreToolsOpen(false);
      if (characterId) {
        recordToolUse(characterId, toolId);
      }

      switch (toolId) {
        case "plan":
          router.replace(`/characters/${characterId ?? ""}/plan`);
          return;
        case "history":
          router.replace(`/characters/${characterId ?? ""}/history`);
          return;
        case "progress":
          return;
        case "achievements":
          router.replace({
            pathname: "/characters/[id]/achievements",
            params: { id: characterId ?? "" },
          });
          return;
        case "nutrition":
          router.replace({
            pathname: "/characters/[id]/nutrition",
            params: { id: characterId ?? "" },
          });
          return;
      }
    },
    [characterId, recordToolUse, router]
  );

  const bookmarks = useMemo<DossierBookmarkItem[]>(() => {
    const totalRuns = progress?.totalWorkouts ?? 0;
    const liftCount = progress?.exercises.length ?? 0;

    return buildDossierBookmarks({
      toolOrder,
      onSelectTool: handleOpenTool,
      onOpenMoreTools: () => setIsMoreToolsOpen(true),
      subOverrides: {
        history: `${totalRuns} log${totalRuns === 1 ? "" : "s"}`,
        progress: `${liftCount}`,
      },
    });
  }, [handleOpenTool, progress, toolOrder]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <DossierBookShell
        title="PROGRESS & PRS"
        subtitle="Personal Bests"
        activeBookmark="progress"
        topLeftVariant="overview"
        onBack={() =>
          router.replace({
            pathname: "/characters/[id]",
            params: { id: characterId ?? "" },
          })
        }
        backAccessibilityLabel="Go to main profile overview"
        bookmarks={bookmarks}
        ruledLineCount={24}
        rightStamp={
          <View style={styles.liftsStamp}>
            <PixelIcon
              name="trophy"
              color={tokens.colors.semantic.gralatGold}
              pixelSize={1}
            />
            <Text style={[styles.liftsStampText, tokens.typography.crispPixelText]}>
              {progress?.exercises.length ?? 0}
            </Text>
          </View>
        }
      >
        {isLoading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color={tokens.colors.surfaces.meadowBase} />
            <Text style={styles.stateText}>Calculating progress and PRs...</Text>
          </View>
        ) : loadError ? (
          <View style={styles.stateBox}>
            <Text style={styles.stateTitle}>Progress unavailable</Text>
            <Text style={styles.stateText}>{loadError}</Text>
            <OakButton label="Go Back" variant="secondary" onPress={() => router.back()} />
          </View>
        ) : !progress || progress.totalWorkouts === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.stateTitle}>No Progress Data Yet</Text>
            <Text style={styles.stateText}>
              Complete your first workout to track personal records, volume, and lift progression.
            </Text>
            <OakButton
              label="Open Workout Plan"
              variant="primary"
              onPress={() => router.replace(`/characters/${characterId ?? ""}/plan`)}
            />
          </View>
        ) : (
          <>
            {/* 4-Column Ruled Ink Summary Ledger */}
            <View style={styles.inkSummaryTable}>
              <View style={styles.inkSummaryCell}>
                <View style={styles.inkSummaryTop}>
                  <PixelIcon name="fist" pixelSize={1} />
                  <Text style={[styles.inkSummaryNum, tokens.typography.crispPixelText]}>
                    {progress.totalWorkouts}
                  </Text>
                </View>
                <Text style={styles.inkSummaryLabel} numberOfLines={1}>
                  Sessions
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
                    {progress.workoutsLast7Days}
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
                    {progress.totalSets}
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
                    {formatCompactVolume(progress.totalVolumeLb)}
                  </Text>
                </View>
                <Text style={styles.inkSummaryLabel} numberOfLines={1}>
                  Vol {weightUnit}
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
              <Text style={styles.sectionCount}>
                {progress.exercises.length} lift{progress.exercises.length === 1 ? "" : "s"} logged
              </Text>
            </View>
            <Text style={styles.oneRmHint}>
              Est. 1RM = estimated maximum weight for 1 rep.
            </Text>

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

            {filteredExercises.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.stateText}>
                  No exercises match &quot;{searchQuery}&quot;.
                </Text>
              </View>
            ) : (
              <View style={styles.exerciseList}>
                {filteredExercises.map((exercise) => {
                  const delta = getDeltaTone(exercise.weightDeltaLb, weightUnit);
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
                      accessibilityLabel={`${exercise.exerciseName}, heaviest ${exercise.maxWeightLb} ${weightUnit} times ${exercise.maxWeightReps}`}
                      style={({ pressed }) => [
                        styles.prEntryCard,
                        pressed && styles.prEntryCardPressed,
                        pressed && !reducedMotion && styles.prEntryCardPressedShift,
                        isFocused && styles.prEntryCardFocused,
                        Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                      ]}
                    >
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
                        {formatShortDate(exercise.latestDate)}
                      </Text>

                      <View style={styles.prMetricsStrip}>
                        <View style={styles.prMetricCell}>
                          <Text style={styles.prMetricLabel} numberOfLines={1}>
                            {isTimedExercise(exercise.exerciseName) ? "Best Hold" : "Heaviest"}
                          </Text>
                          <Text
                            style={[styles.prMetricValGold, tokens.typography.crispPixelText]}
                            numberOfLines={1}
                          >
                            {formatLoggedSetCompact(
                              exercise.maxWeightLb,
                              exercise.maxWeightReps,
                              exercise.exerciseName
                            )}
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
                            {exercise.bestEstimated1RM > 0
                              ? `${exercise.bestEstimated1RM} ${weightUnit}`
                              : "—"}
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
                            {formatLoggedSetCompact(
                              exercise.latestWeightLb,
                              exercise.latestReps,
                              exercise.exerciseName
                            )}
                          </Text>
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </>
        )}
      </DossierBookShell>

      {/* Exercise Progression Detail Modal */}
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
                  {selectedExercise && isTimedExercise(selectedExercise.exerciseName)
                    ? `Best Hold ${formatLoggedSetCompact(
                        selectedExercise.maxWeightLb,
                        selectedExercise.maxWeightReps,
                        selectedExercise.exerciseName
                      )}`
                    : `PR ${selectedExercise?.maxWeightLb} ${weightUnit} × ${selectedExercise?.maxWeightReps}, Est. 1RM ${selectedExercise?.bestEstimated1RM ?? 0} ${weightUnit}`}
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
                const isTimed = isTimedExercise(selectedExercise.exerciseName);
                const maxBase = isTimed
                  ? Math.max(selectedExercise.maxWeightReps, 1)
                  : Math.max(
                      selectedExercise.bestEstimated1RM,
                      selectedExercise.maxWeightLb,
                      1
                    );
                const entryScore = isTimed
                  ? entry.topReps
                  : entry.estimated1RM > 0
                    ? entry.estimated1RM
                    : entry.topWeight;
                const filledSegs = Math.max(
                  1,
                  Math.min(10, Math.round((entryScore / maxBase) * 10))
                );

                return (
                  <View key={entry.sessionId} style={styles.sessionLogCard}>
                    <View style={styles.sessionTopRow}>
                      <View style={styles.sessionDateCol}>
                        <Text style={styles.sessionDate}>
                          {formatFullDate(entry.completedAt)}
                        </Text>
                        <Text style={styles.sessionRoutine}>{entry.routineName}</Text>
                      </View>
                      <View style={styles.sessionBadgeCol}>
                        <Text style={[styles.sessionTopSet, tokens.typography.crispPixelText]}>
                          {isTimed
                            ? entry.topWeight > 0
                              ? `${entry.topWeight} ${weightUnit} × ${entry.topReps}s`
                              : `${entry.topReps}s`
                            : `${entry.topWeight} ${weightUnit} × ${entry.topReps}`}
                        </Text>
                        {entry.estimated1RM > 0 ? (
                          <Text style={styles.session1RM}>
                            Est. 1RM {entry.estimated1RM} {weightUnit}
                          </Text>
                        ) : null}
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
                        <View key={s.set_number} style={styles.setChip}>
                          <Text style={styles.setChipText}>
                            #{s.set_number}:{" "}
                            {formatLoggedSetCompact(
                              s.weight_used,
                              s.reps_completed,
                              selectedExercise.exerciseName
                            )}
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

      <MoreToolsModal
        visible={isMoreToolsOpen}
        toolOrder={toolOrder}
        onClose={() => setIsMoreToolsOpen(false)}
        onSelectTool={handleOpenTool}
      />
    </>
  );
}

const styles = StyleSheet.create({
  stateBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: tokens.spacing.xl,
    gap: tokens.spacing.md,
  },
  stateTitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    textAlign: "center",
  },
  stateText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
    textAlign: "center",
  },
  emptyCard: {
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.lg,
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
  },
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
  oneRmHint: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
    marginTop: -6,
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
