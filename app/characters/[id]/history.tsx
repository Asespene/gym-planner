import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  type DossierBookmarkItem,
  DossierBookShell,
} from "../../../components/graal/DossierBook";
import { OakButton } from "../../../components/graal/GraalControls";
import { PixelIcon } from "../../../components/graal/PixelArt";
import { MoreToolsModal } from "../../../components/MoreToolsModal";
import {
  CompletedSessionSummary,
  fetchCharacterWorkoutHistory,
  reopenCompletedWorkoutSession,
} from "../../../lib/supabase/workout_sessions";
import { useWeightUnitStore } from "../../../src/modules/settings/useWeightUnitStore";
import { CharacterToolId } from "../../../src/modules/tools/registry";
import {
  getRecentToolOrder,
  useToolOrderStore,
} from "../../../src/modules/tools/useToolOrderStore";
import { tokens } from "../../../src/theme/tokens";

function formatStartedAt(startedAtValue: string): string {
  const startedAt = new Date(startedAtValue);
  const dateLabel = startedAt.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return `${dateLabel}, ${startedAt.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  })}`;
}

function formatSessionDuration(
  startedAtValue: string,
  completedAtValue: string | null
): string {
  if (!completedAtValue) {
    return "N/A";
  }

  const durationSeconds = Math.max(
    0,
    Math.floor((Date.parse(completedAtValue) - Date.parse(startedAtValue)) / 1000)
  );
  const hours = Math.floor(durationSeconds / 3600);
  const minutes = Math.floor((durationSeconds % 3600) / 60);
  const seconds = durationSeconds % 60;

  if (hours > 0) {
    return seconds > 0
      ? `${hours}h ${minutes}m ${seconds}s`
      : minutes > 0
        ? `${hours}h ${minutes}m`
        : `${hours}h`;
  }
  if (minutes > 0) {
    return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
  }
  return `${seconds}s`;
}

export default function WorkoutHistoryScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const characterId = Array.isArray(id) ? id[0] : id;
  const weightUnit = useWeightUnitStore((state) => state.unit);

  const [history, setHistory] = useState<CompletedSessionSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reopeningSessionId, setReopeningSessionId] = useState<string | null>(null);

  const latestTodaySessionId = history.find(
    (session) =>
      session.completed_at &&
      new Date(session.completed_at).toDateString() === new Date().toDateString()
  )?.id;

  async function reopenSession(session: CompletedSessionSummary) {
    if (!characterId || reopeningSessionId) {
      return;
    }

    try {
      setReopeningSessionId(session.id);
      await reopenCompletedWorkoutSession(session.id);
      router.push({
        pathname: "/sessions/active",
        params: {
          characterId,
          sessionId: session.id,
          routineId: session.routine_id ?? "",
          routineDayId: session.routine_day_id ?? "",
          routineName: session.routine_name,
        },
      });
    } catch (err) {
      console.error("Failed to reopen workout:", err);
      const message =
        err instanceof Error ? err.message : "Could not reopen workout. Please try again.";
      if (Platform.OS === "web") {
        window.alert(message);
      } else {
        Alert.alert("Cannot Reopen Workout", message);
      }
    } finally {
      setReopeningSessionId(null);
    }
  }

  function handleReopenPress(session: CompletedSessionSummary) {
    const message =
      "Continue logging in the same session. Elapsed duration will include time since it originally began.";
    if (Platform.OS === "web") {
      if (window.confirm("Reopen Workout?\n\n" + message)) {
        void reopenSession(session);
      }
      return;
    }

    Alert.alert("Reopen Workout?", message, [
      { text: "Cancel", style: "cancel" },
      { text: "Reopen", onPress: () => void reopenSession(session) },
    ]);
  }

  useFocusEffect(
    useCallback(() => {
      let isActive = true;

      async function loadHistory() {
        if (!characterId) {
          setLoadError("A character ID is required to load workout history.");
          setHistory([]);
          setIsLoading(false);
          return;
        }

        try {
          setIsLoading(true);
          setLoadError(null);
          const sessions = await fetchCharacterWorkoutHistory(characterId);
          if (isActive) {
            setHistory(sessions);
          }
        } catch (err) {
          console.error("Failed to load workout history:", err);
          if (isActive) {
            setLoadError("Failed to load workout history. Please try again.");
          }
        } finally {
          if (isActive) {
            setIsLoading(false);
          }
        }
      }

      void loadHistory();
      return () => {
        isActive = false;
      };
    }, [characterId])
  );

  const bookmarks = useMemo<DossierBookmarkItem[]>(() => {
    const runCount = history.length;
    return [
      {
        id: "plan",
        label: "Plan",
        sub: "Schedule",
        icon: "calendar",
        ribbonBg: tokens.colors.surfaces.meadowBase,
        ribbonLeft: tokens.colors.surfaces.meadowLight,
        ribbonRight: tokens.colors.surfaces.meadowDeep,
        textColor: tokens.colors.text.onDark,
        subColor: tokens.colors.semantic.gralatGreenLight,
        iconColor: tokens.colors.semantic.gralatGreenLight,
        height: 78,
        pageDepth: 0,
        onPress: () => router.replace(`/characters/${characterId ?? ""}/plan`),
      },
      {
        id: "history",
        label: "Log",
        sub: `${runCount} run${runCount === 1 ? "" : "s"}`,
        icon: "sword",
        ribbonBg: tokens.colors.rarity.blueShade,
        ribbonLeft: tokens.colors.semantic.pondBlue,
        ribbonRight: tokens.colors.rarity.blueDeep,
        textColor: tokens.colors.text.onDark,
        subColor: tokens.colors.semantic.pondBlueLight,
        iconColor: tokens.colors.semantic.pondBlueLight,
        height: 88,
        pageDepth: 2,
        onPress: () => {},
      },
      {
        id: "progress",
        label: "PRs",
        sub: "Records",
        icon: "trophy",
        ribbonBg: tokens.colors.surfaces.oakBase,
        ribbonLeft: tokens.colors.surfaces.oakLight,
        ribbonRight: tokens.colors.surfaces.oakDark,
        textColor: tokens.colors.text.onLight,
        subColor: tokens.colors.text.onLight,
        iconColor: tokens.colors.semantic.gralatGold,
        height: 82,
        pageDepth: 1,
        onPress: () =>
          router.replace({
            pathname: "/characters/[id]/progress",
            params: { id: characterId ?? "" },
          }),
      },
      {
        id: "tools",
        label: "Tools",
        sub: "More",
        icon: "shield",
        ribbonBg: tokens.colors.rarity.redShade,
        ribbonLeft: tokens.colors.semantic.heartRed,
        ribbonRight: tokens.colors.rarity.redDeep,
        textColor: tokens.colors.text.onDark,
        subColor: tokens.colors.semantic.heartRedLight,
        iconColor: tokens.colors.semantic.heartRedLight,
        height: 84,
        pageDepth: 3,
        onPress: () => setIsMoreToolsOpen(true),
      },
    ];
  }, [characterId, history.length, router]);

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
          return;
        case "progress":
          router.replace({
            pathname: "/characters/[id]/progress",
            params: { id: characterId ?? "" },
          });
          return;
        case "nutrition":
          router.push({
            pathname: "/characters/[id]/nutrition",
            params: { id: characterId ?? "" },
          });
          return;
      }
    },
    [characterId, recordToolUse, router]
  );

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <DossierBookShell
        title="WORKOUT LOG"
        subtitle="Battle History"
        activeBookmark="history"
        onBack={() => router.back()}
        backAccessibilityLabel="Back to character dossier"
        bookmarks={bookmarks}
        ruledLineCount={28}
        rightStamp={
          <View style={styles.runsStamp}>
            <PixelIcon
              name="sword"
              color={tokens.colors.semantic.pondBlueLight}
              accentColor={tokens.colors.semantic.gralatGold}
              pixelSize={1}
            />
            <Text style={[styles.runsStampText, tokens.typography.crispPixelText]}>
              {history.length}
            </Text>
          </View>
        }
      >
        {isLoading ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color={tokens.colors.surfaces.meadowBase} />
            <Text style={styles.stateText}>Loading workout history...</Text>
          </View>
        ) : loadError ? (
          <View style={styles.stateBox}>
            <Text style={styles.stateTitle}>History unavailable</Text>
            <Text style={styles.stateText}>{loadError}</Text>
            <OakButton label="Go Back" variant="secondary" onPress={() => router.back()} />
          </View>
        ) : history.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.stateTitle}>No Completed Workouts</Text>
            <Text style={styles.stateText}>
              Workouts you finish will appear here with their set details.
            </Text>
          </View>
        ) : (
          <View style={styles.sessionList}>
            {history.map((item) => (
              <View key={item.id} style={styles.sessionEntryCard}>
                <View style={styles.sessionTabStripe} accessibilityElementsHidden />

                <View style={styles.sessionHeader}>
                  <Text style={styles.routineTitle} numberOfLines={2}>
                    {item.routine_name}
                  </Text>
                  <Text style={styles.dateText} numberOfLines={1}>
                    {formatStartedAt(item.started_at)}
                  </Text>
                </View>

                <View style={styles.sessionStatsStrip}>
                  <View style={styles.sessionStatCell}>
                    <Text style={styles.sessionStatLabel}>Time</Text>
                    <Text
                      style={[styles.sessionStatValBlue, tokens.typography.crispPixelText]}
                      numberOfLines={1}
                    >
                      {formatSessionDuration(item.started_at, item.completed_at)}
                    </Text>
                  </View>

                  <View style={styles.sessionStatDivider} />

                  <View style={styles.sessionStatCell}>
                    <Text style={styles.sessionStatLabel}>Sets</Text>
                    <Text
                      style={[styles.sessionStatValLight, tokens.typography.crispPixelText]}
                      numberOfLines={1}
                    >
                      {item.total_sets}
                    </Text>
                  </View>

                  <View style={styles.sessionStatDivider} />

                  <View style={styles.sessionStatCell}>
                    <Text style={styles.sessionStatLabel}>Volume</Text>
                    <Text
                      style={[styles.sessionStatValGold, tokens.typography.crispPixelText]}
                      numberOfLines={1}
                    >
                      {item.total_volume_lb.toLocaleString()} {weightUnit}
                    </Text>
                  </View>
                </View>

                {item.exercises.length > 0 ? (
                  <View style={styles.exercisesTable}>
                    {item.exercises.map((exercise, idx) => (
                      <View
                        key={exercise.name}
                        style={[
                          styles.exerciseRow,
                          idx > 0 && styles.exerciseRowBorder,
                        ]}
                      >
                        <Text style={styles.exerciseName}>{exercise.name}</Text>
                        <Text style={styles.exerciseSets}>
                          {exercise.sets
                            .map((set) => `${set.weight_used}×${set.reps_completed}`)
                            .join(", ")}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <Text style={styles.stateText}>
                    No sets were logged for this workout.
                  </Text>
                )}

                {item.id === latestTodaySessionId ? (
                  <OakButton
                    label={
                      reopeningSessionId === item.id
                        ? "Reopening..."
                        : "Reopen Workout"
                    }
                    variant="secondary"
                    disabled={reopeningSessionId !== null}
                    onPress={() => handleReopenPress(item)}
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
        )}
      </DossierBookShell>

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
