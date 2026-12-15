import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  CharacterProgressData,
  ExerciseProgressSummary,
  fetchCharacterProgressData,
} from "../../../lib/supabase/workout_sessions";
import { useWeightUnitStore } from "../../../src/modules/settings/useWeightUnitStore";
import { theme } from "../../../src/theme/theme";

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

export default function ProgressScreen() {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const characterId = Array.isArray(id) ? id[0] : id;
  const weightUnit = useWeightUnitStore((state) => state.unit);

  const [progress, setProgress] = useState<CharacterProgressData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedExercise, setSelectedExercise] = useState<ExerciseProgressSummary | null>(null);

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      async function loadProgress() {
        if (!characterId) {
          setLoadError("A character ID is required to load progress.");
          setIsLoading(false);
          return;
        }

        try {
          setIsLoading(true);
          setLoadError(null);
          const data = await fetchCharacterProgressData(characterId);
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
    }, [characterId])
  );

  const filteredExercises = useMemo(() => {
    const list = progress?.exercises ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return list;
    }
    return list.filter((ex) => ex.exerciseName.toLowerCase().includes(q));
  }, [progress, searchQuery]);

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <Stack.Screen
        options={{
          title: "Progress & PRs",
          headerShown: true,
          headerBackTitle: "Back",
        }}
      />

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#0f766e" />
          <Text style={styles.mutedText}>Calculating progress and PRs...</Text>
        </View>
      ) : loadError ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyTitle}>Progress unavailable</Text>
          <Text style={styles.mutedText}>{loadError}</Text>
        </View>
      ) : !progress || progress.totalWorkouts === 0 ? (
        <View style={styles.centerContainer}>
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No Progress Data Yet</Text>
            <Text style={styles.mutedText}>
              Complete your first workout to track personal records, volume, and lift progression.
            </Text>
          </View>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Overview Metrics */}
          <View style={styles.metricsGrid}>
            <View style={styles.metricCard}>
              <Text style={styles.metricValue}>{progress.totalWorkouts}</Text>
              <Text style={styles.metricLabel}>Workouts</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricValue}>{progress.workoutsLast7Days}</Text>
              <Text style={styles.metricLabel}>Last 7 Days</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricValue}>{progress.totalSets}</Text>
              <Text style={styles.metricLabel}>Total Sets</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricValue}>
                {progress.totalVolumeLb.toLocaleString()} {weightUnit}
              </Text>
              <Text style={styles.metricLabel}>Total Volume</Text>
            </View>
          </View>

          {/* Exercise Progression & PRs */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Exercise Progression & PRs</Text>
            <Text style={styles.sectionCount}>{progress.exercises.length} lifts</Text>
          </View>

          <TextInput
            style={styles.searchInput}
            placeholder="Search exercises..."
            placeholderTextColor="#94a3b8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />

          {filteredExercises.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.mutedText}>No exercises match &quot;{searchQuery}&quot;.</Text>
            </View>
          ) : (
            filteredExercises.map((exercise) => {
              const delta = exercise.weightDeltaLb;
              const deltaLabel =
                delta === null
                  ? "First log"
                  : delta > 0
                    ? `+${delta} ${weightUnit}`
                    : delta < 0
                      ? `${delta} ${weightUnit}`
                      : "Same weight";

              return (
                <TouchableOpacity
                  key={exercise.exerciseName}
                  style={styles.exerciseCard}
                  activeOpacity={0.78}
                  onPress={() => setSelectedExercise(exercise)}
                  accessibilityRole="button"
                >
                  <View style={styles.exerciseCardHeader}>
                    <View style={styles.exerciseTitleBlock}>
                      <Text style={styles.exerciseName}>{exercise.exerciseName}</Text>
                      <Text style={styles.exerciseSubtext}>
                        {exercise.totalSessions} session{exercise.totalSessions === 1 ? "" : "s"} ·{" "}
                        {exercise.totalSets} sets · Last {formatShortDate(exercise.latestDate)}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.deltaPill,
                        delta !== null && delta > 0 && styles.deltaPillUp,
                        delta !== null && delta < 0 && styles.deltaPillDown,
                      ]}
                    >
                      <Text
                        style={[
                          styles.deltaPillText,
                          delta !== null && delta > 0 && styles.deltaPillTextUp,
                          delta !== null && delta < 0 && styles.deltaPillTextDown,
                        ]}
                      >
                        {deltaLabel}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.prStatsRow}>
                    <View style={styles.prStatBox}>
                      <Text style={styles.prStatLabel}>HEAVIEST</Text>
                      <Text style={styles.prStatValue}>
                        {exercise.maxWeightLb} {weightUnit} × {exercise.maxWeightReps}
                      </Text>
                    </View>
                    <View style={styles.prStatBox}>
                      <Text style={styles.prStatLabel}>EST. 1RM</Text>
                      <Text style={styles.prStatValue}>
                        {exercise.bestEstimated1RM > 0
                          ? `${exercise.bestEstimated1RM} ${weightUnit}`
                          : "—"}
                      </Text>
                    </View>
                    <View style={styles.prStatBox}>
                      <Text style={styles.prStatLabel}>LATEST</Text>
                      <Text style={styles.prStatValue}>
                        {exercise.latestWeightLb} {weightUnit} × {exercise.latestReps}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Exercise Progression Detail Modal */}
      <Modal
        visible={selectedExercise !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setSelectedExercise(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View style={styles.modalTitleBlock}>
                <Text style={styles.modalTitle}>{selectedExercise?.exerciseName}</Text>
                <Text style={styles.modalSubtitle}>
                  PR: {selectedExercise?.maxWeightLb} {weightUnit} × {selectedExercise?.maxWeightReps} · Est.
                  1RM {selectedExercise?.bestEstimated1RM ?? 0} {weightUnit}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeButton}
                onPress={() => setSelectedExercise(null)}
              >
                <Text style={styles.closeButtonText}>Done</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.modalScroll}
              contentContainerStyle={styles.modalScrollContent}
              showsVerticalScrollIndicator={false}
            >
              {selectedExercise?.sessions.map((entry) => {
                const maxBarBase = Math.max(
                  selectedExercise.bestEstimated1RM,
                  selectedExercise.maxWeightLb,
                  1
                );
                const entryScore = entry.estimated1RM > 0 ? entry.estimated1RM : entry.topWeight;
                const widthPct = Math.max(12, Math.min(100, Math.round((entryScore / maxBarBase) * 100)));

                return (
                  <View key={entry.sessionId} style={styles.timelineCard}>
                    <View style={styles.timelineTopRow}>
                      <View style={styles.timelineDateBlock}>
                        <Text style={styles.timelineDate}>{formatFullDate(entry.completedAt)}</Text>
                        <Text style={styles.timelineRoutine}>{entry.routineName}</Text>
                      </View>
                      <View style={styles.timelineBadges}>
                        <Text style={styles.timelineTopSet}>
                          {entry.topWeight} {weightUnit} × {entry.topReps}
                        </Text>
                        {entry.estimated1RM > 0 ? (
                          <Text style={styles.timeline1RM}>Est. 1RM {entry.estimated1RM} {weightUnit}</Text>
                        ) : null}
                      </View>
                    </View>

                    <View style={styles.barTrack}>
                      <View style={[styles.barFill, { width: `${widthPct}%` }]} />
                    </View>

                    <View style={styles.timelineSetsRow}>
                      {entry.sets.map((s) => (
                        <View key={s.set_number} style={styles.setChip}>
                          <Text style={styles.setChipText}>
                            #{s.set_number}: {s.weight_used}×{s.reps_completed}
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    gap: 8,
  },
  scrollContent: {
    padding: 18,
    gap: 14,
    paddingBottom: 32,
  },
  metricsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  metricCard: {
    width: "48.2%",
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.card,
    padding: 16,
    gap: 4,
    ...theme.shadows.card,
  },
  metricValue: {
    fontSize: 20,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.2,
    color: theme.colors.textPrimary,
  },
  sectionCount: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.accentDark,
  },
  searchInput: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.pill,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: "500",
    color: theme.colors.textPrimary,
    ...theme.shadows.card,
  },
  exerciseCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.card,
    padding: 16,
    gap: 12,
    ...theme.shadows.card,
  },
  exerciseCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 10,
  },
  exerciseTitleBlock: {
    flex: 1,
    gap: 2,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.textPrimary,
  },
  exerciseSubtext: {
    fontSize: 12,
    fontWeight: "500",
    color: theme.colors.textSecondary,
  },
  deltaPill: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radii.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  deltaPillUp: {
    backgroundColor: theme.colors.successBg,
  },
  deltaPillDown: {
    backgroundColor: theme.colors.dangerBg,
  },
  deltaPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },
  deltaPillTextUp: {
    color: theme.colors.success,
  },
  deltaPillTextDown: {
    color: theme.colors.danger,
  },
  prStatsRow: {
    flexDirection: "row",
    gap: 8,
  },
  prStatBox: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    borderRadius: theme.radii.cardInner,
    padding: 10,
    gap: 2,
  },
  prStatLabel: {
    fontSize: 10,
    fontWeight: "700",
    color: theme.colors.textSecondary,
    letterSpacing: 0.3,
  },
  prStatValue: {
    fontSize: 13,
    fontWeight: "800",
    color: theme.colors.accentDark,
  },
  emptyCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.card,
    padding: 24,
    alignItems: "center",
    gap: 6,
    ...theme.shadows.card,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#172033",
    textAlign: "center",
  },
  mutedText: {
    fontSize: 13,
    color: "#64748b",
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    justifyContent: "flex-end",
  },
  modalSheet: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    padding: 18,
    maxHeight: "85%",
    gap: 12,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: "#edf2f7",
    paddingBottom: 10,
    gap: 12,
  },
  modalTitleBlock: {
    flex: 1,
    gap: 2,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#172033",
  },
  modalSubtitle: {
    fontSize: 12,
    fontWeight: "700",
    color: "#0f766e",
  },
  closeButton: {
    backgroundColor: "#0f766e",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 6,
  },
  closeButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "700",
  },
  modalScroll: {
    flexShrink: 1,
  },
  modalScrollContent: {
    gap: 10,
    paddingBottom: 12,
  },
  timelineCard: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  timelineTopRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  timelineDateBlock: {
    flex: 1,
  },
  timelineDate: {
    fontSize: 13,
    fontWeight: "800",
    color: "#172033",
  },
  timelineRoutine: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748b",
  },
  timelineBadges: {
    alignItems: "flex-end",
  },
  timelineTopSet: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0f766e",
  },
  timeline1RM: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748b",
  },
  barTrack: {
    height: 7,
    backgroundColor: "#e2e8f0",
    borderRadius: 999,
    overflow: "hidden",
  },
  barFill: {
    height: "100%",
    backgroundColor: "#0f766e",
    borderRadius: 999,
  },
  timelineSetsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  setChip: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 5,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
  setChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#334155",
  },
});
