import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { MoreToolsModal } from "../../components/MoreToolsModal";
import { TactilePressable } from "../../components/TactilePressable";
import { Character, fetchCharacter } from "../../lib/supabase/characters";
import {
  DailyNutritionSummary,
  fetchDailyNutritionSummary,
  getSuggestedTargetsForCharacter,
} from "../../lib/supabase/nutrition";
import {
  DayRoutineDetails,
  fetchCurrentActiveWorkoutPlan,
  fetchCurrentDayRoutine,
  fetchPlanDashboardData,
  PlannedExercise,
  Routine,
  RoutineVariant,
  RoutineWithDetails,
  WorkoutPlan,
} from "../../lib/supabase/workout_plans";
import {
  ActiveSessionDetails,
  CharacterProgressData,
  createActiveWorkoutSession,
  fetchCharacterProgressData,
  fetchLatestCompletedSessionToday,
  fetchOpenWorkoutSession,
  LatestCompletedSessionSummary,
} from "../../lib/supabase/workout_sessions";
import {
  AttributeKey,
  computeCharacterProgression,
} from "../../src/modules/rpg/progression";
import { useWeightUnitStore } from "../../src/modules/settings/useWeightUnitStore";
import {
  CHARACTER_TOOLS,
  CharacterToolId,
} from "../../src/modules/tools/registry";
import {
  getRecentToolOrder,
  useToolOrderStore,
} from "../../src/modules/tools/useToolOrderStore";
import { theme } from "../../src/theme/theme";


const DARK_ATTR_COLORS: Record<AttributeKey, string> = {
  strength: "#2dd4bf",
  endurance: "#60a5fa",
  consistency: "#fbbf24",
  power: "#c084fc",
};

function getCharacterInitials(name?: string | null): string {
  if (!name?.trim()) {
    return "GP";
  }
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function CharacterDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const characterId = Array.isArray(id) ? id[0] : id;

  const router = useRouter();

  const [character, setCharacter] = useState<Character | null>(null);
  const [workoutPlan, setWorkoutPlan] = useState<WorkoutPlan | null>(null);
  const [todayRoutine, setTodayRoutine] = useState<DayRoutineDetails | null>(null);
  const [inProgressSession, setInProgressSession] = useState<ActiveSessionDetails | null>(null);
  const [latestCompletedToday, setLatestCompletedToday] =
    useState<LatestCompletedSessionSummary | null>(null);
  const [progressSummary, setProgressSummary] = useState<CharacterProgressData | null>(null);
  const [nutritionSummary, setNutritionSummary] = useState<DailyNutritionSummary | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isStartConfirmOpen, setIsStartConfirmOpen] = useState(false);
  const [isStartingWorkout, setIsStartingWorkout] = useState(false);
  const [isChooserOpen, setIsChooserOpen] = useState(false);
  const [isMoreToolsOpen, setIsMoreToolsOpen] = useState(false);
  const recentByCharacter = useToolOrderStore((state) => state.recentByCharacter);
  const recordToolUse = useToolOrderStore((state) => state.recordToolUse);
  const orderedTools = getRecentToolOrder(recentByCharacter, characterId);
  const recentDashboardTools = orderedTools.slice(0, 3);
  const weightUnit = useWeightUnitStore((state) => state.unit);
  const progression = useMemo(
    () =>
      computeCharacterProgression(
        progressSummary,
        character?.training_days ?? 4,
        weightUnit
      ),
    [character?.training_days, progressSummary, weightUnit]
  );

  const reduceMotion = useReducedMotion();
  const xpProgressVal = useSharedValue(0);

  useEffect(() => {
    const targetPct = Math.max(0, Math.min(100, Math.round(progression.levelProgress * 100)));
    xpProgressVal.value = reduceMotion
      ? targetPct
      : withTiming(targetPct, {
          duration: 320,
          easing: Easing.bezier(0.23, 1, 0.32, 1),
        });
  }, [progression.levelProgress, reduceMotion, xpProgressVal]);

  const xpFillAnimatedStyle = useAnimatedStyle(() => ({
    width: `${xpProgressVal.value}%`,
  }));
  const [availableRoutines, setAvailableRoutines] = useState<RoutineWithDetails[]>([]);
  const [isLoadingRoutines, setIsLoadingRoutines] = useState(false);
  const [chooserError, setChooserError] = useState<string | null>(null);
  const [pendingRoutine, setPendingRoutine] = useState<
    (Routine & { planned_exercises: PlannedExercise[] }) | null
  >(null);
  const [pendingRoutineDayId, setPendingRoutineDayId] = useState<string | null>(null);
  const [pendingVariantId, setPendingVariantId] = useState<string | null>(null);
  const [pendingVariantName, setPendingVariantName] = useState<string | null>(null);

  const getToolMeta = useCallback(
    (toolId: CharacterToolId): string => {
      switch (toolId) {
        case "plan":
          return workoutPlan ? workoutPlan.name : "Create plan";
        case "history": {
          const count = progressSummary?.totalWorkouts ?? 0;
          return `${count} workout${count === 1 ? "" : "s"}`;
        }
        case "progress": {
          const count = progressSummary?.exercises.length ?? 0;
          return `${count} tracked lift${count === 1 ? "" : "s"}`;
        }
        case "nutrition": {
          const targetProtein =
            nutritionSummary?.target?.protein_g ??
            getSuggestedTargetsForCharacter(character?.goal, character?.training_days ?? 4)
              .protein_g;
          const loggedProtein = nutritionSummary?.totals.protein_g ?? 0;
          const proteinLeft = Math.round(targetProtein - loggedProtein);
          return proteinLeft > 0
            ? `${proteinLeft}g protein left`
            : "Protein target hit";
        }
      }
    },
    [character?.goal, character?.training_days, nutritionSummary, progressSummary, workoutPlan]
  );

  const handleOpenTool = useCallback(
    (toolId: CharacterToolId) => {
      setIsMoreToolsOpen(false);
      if (characterId) {
        recordToolUse(characterId, toolId);
      }

      switch (toolId) {
        case "plan":
          if (workoutPlan) {
            router.push(`/characters/${characterId ?? ""}/plan`);
          } else {
            router.push({
              pathname: "/characters/create_workout_plan",
              params: { characterId: characterId ?? "" },
            });
          }
          return;
        case "history":
          router.push(`/characters/${characterId ?? ""}/history`);
          return;
        case "progress":
          router.push({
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
    [characterId, recordToolUse, router, workoutPlan]
  );

  useFocusEffect(
    useCallback(() => {
      if (!id || Array.isArray(id)) { return }

      void AsyncStorage.setItem("@gym-planner:last_character_id", id);

      let isMounted = true;

      async function loadCharacter() {
        try {
          setIsLoading(true);
          setError(null);

          const characterData = await fetchCharacter(id as string);

          if (!isMounted) { return; }

          setCharacter(characterData);

          const [openSession, completedSession, progressData, nutritionData] = await Promise.all([
            fetchOpenWorkoutSession(id),
            fetchLatestCompletedSessionToday(id),
            fetchCharacterProgressData(id, characterData.training_days),
            fetchDailyNutritionSummary(id).catch(() => null),
          ]);
          if (!isMounted) { return; }
          setInProgressSession(openSession);
          setLatestCompletedToday(completedSession);
          setProgressSummary(progressData);
          setNutritionSummary(nutritionData);

          const workoutPlanData = await fetchCurrentActiveWorkoutPlan(id as string);

          if (!isMounted) { return; }

          setWorkoutPlan(workoutPlanData);

          if (workoutPlanData) {
            const dayOfWeek = new Date().getDay();

            const routineData = await fetchCurrentDayRoutine(workoutPlanData.id, dayOfWeek);

            if (!isMounted) { return; }

            setTodayRoutine(routineData);
          } else {
            setTodayRoutine(null);
          }
        } catch (err) {
          if (isMounted) {
            console.error("Error in loading the character", err);
            setError("Failed to load the character");
          }
        } finally {
          if (isMounted) { setIsLoading(false); }
        }
      }
      loadCharacter();

      return () => {
        isMounted = false;
      }
  }, [id]));



  if (isLoading) {
    return (
      <SafeAreaView style={[styles.safeArea, { justifyContent: "center", alignItems: "center"}]} >
        <ActivityIndicator size="large" color="#0f766e" />
      </SafeAreaView> 
    );
  }

  if (error || !character) {
    return (
      <SafeAreaView style={[styles.safeArea, { justifyContent: "center", alignItems: "center", padding: 20 }]}>
       <Text style={{ fontSize: 16, fontWeight: "700", color: "#64748b" }}>
          {error || "Character not found."}
        </Text>
      </SafeAreaView>
    );
  }
  async function openRoutineChooser() {
    if (!characterId || !workoutPlan?.id || isLoadingRoutines) {
      return;
    }
    setChooserError(null);
    setIsChooserOpen(true);
    try {
      setIsLoadingRoutines(true);
      const dashboard = await fetchPlanDashboardData(characterId, workoutPlan.id);
      setAvailableRoutines(dashboard?.routines ?? []);
    } catch (err) {
      console.error("Failed to load routines for workout:", err);
      setChooserError(err instanceof Error ? err.message : "Could not load routines.");
    } finally {
      setIsLoadingRoutines(false);
    }
  }

  const handlePrimaryAction = () => {
    if (!workoutPlan) {
      router.push({
        pathname: "/characters/create_workout_plan",
        params: { characterId: id },
      });
      return;
    }

    if (!todayRoutine?.routine || todayRoutine.isRestDay) {
      void openRoutineChooser();
      return;
    }

    setPendingRoutine(todayRoutine.routine);
    setPendingRoutineDayId(todayRoutine.routine_day_id);
    setPendingVariantId(todayRoutine.variantId ?? null);
    setPendingVariantName(todayRoutine.variantName ?? null);
    setIsStartConfirmOpen(true);
  }

  function handleSelectRoutine(
    routine: Routine & { planned_exercises: PlannedExercise[] },
    variant?: RoutineVariant | null
  ) {
    setIsChooserOpen(false);
    setPendingRoutine(routine);
    setPendingRoutineDayId(null);
    setPendingVariantId(variant?.id ?? null);
    setPendingVariantName(variant?.name ?? null);
    setIsStartConfirmOpen(true);
  }

  const pendingDisplayName = pendingRoutine
    ? pendingVariantName
      ? `${pendingRoutine.name} · ${pendingVariantName}`
      : pendingRoutine.name
    : "Workout";

  const handleConfirmStart = async () => {
    if (!pendingRoutine || !characterId || isStartingWorkout) {
      return;
    }

    setIsStartingWorkout(true);
    try {
      const sessionId = await createActiveWorkoutSession({
        characterId,
        routineId: pendingRoutine.id,
        routineDayId: pendingRoutineDayId,
        variantId: pendingVariantId,
        routineNameSnapshot: pendingDisplayName,
      });
      setIsStartConfirmOpen(false);
      router.push({
        pathname: "/sessions/active",
        params: {
          characterId,
          sessionId,
          routineId: pendingRoutine.id,
          routineDayId: pendingRoutineDayId ?? "",
          variantId: pendingVariantId ?? "",
          routineName: pendingDisplayName,
        },
      });
    } catch (err) {
      console.error("Failed to start workout:", err);
      const message = err instanceof Error ? err.message : "Could not start workout.";
      if (Platform.OS === "web") {
        window.alert(message);
      } else {
        Alert.alert("Start Failed", message);
      }
    } finally {
      setIsStartingWorkout(false);
    }
  };

  const isStartingCompletedRoutineAgain =
    pendingDisplayName === latestCompletedToday?.routine_name_snapshot;

  return (
    // A Safe area View
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <Stack.Screen
        options={{
          title: character.name,
          headerBackTitle: "Back",
        }}
      />
      {/* Screen Shell*/}
      <View style={styles.screenContainer}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Each section of the screen in here */}

          {/* Character Sheet: Biography, Avatar + Level, Stats, XP Bar, and 4 RPG Attributes */}
          <View style={styles.characterSheetCard}>
            <View style={styles.stageRow}>
              <View style={styles.sideColumn}>
                <Text style={styles.columnTitle}>Character Biography</Text>
                <View style={styles.bioGroup}>
                  <Text style={styles.bioLabel}>Name</Text>
                  <Text style={styles.bioValue}>
                    {character.name}
                  </Text>
                </View>
                <View style={styles.bioGroup}>
                  <Text style={styles.bioLabel}>Goal</Text>
                  <Text style={styles.bioValue}>
                    {character.goal ?? "No goal set"}
                  </Text>
                </View>
                <View style={[styles.bioGroup, { borderBottomWidth: 0 }]}>
                  <Text style={styles.bioLabel}>Training Days</Text>
                  <Text style={styles.bioValue}>
                    {character.training_days} days/week
                  </Text>
                </View>
              </View>

              <View style={styles.avatarColumn}>
                <View style={styles.avatarBox}>
                  {character.image_url ? (
                    <Image
                      source={{ uri: character.image_url }}
                      style={styles.avatarImage}
                      resizeMode="cover"
                    />
                  ) : (
                    <>
                      <View style={styles.avatarGlow} />
                      <View style={styles.levelBadge}>
                        <Text style={styles.levelBadgeText}>LV. {progression.level}</Text>
                      </View>
                      <Text style={styles.avatarInitials}>
                        {getCharacterInitials(character.name)}
                      </Text>
                      <Text style={styles.avatarRankText} numberOfLines={1}>
                        {progression.title}
                      </Text>
                    </>
                  )}
                </View>
              </View>

              <View style={styles.sideColumn}>
                <Text style={styles.columnTitle}>Character Stats</Text>
                <View style={styles.statGroup}>
                  <Text style={styles.statValue}>
                    {progressSummary?.currentStreak ?? 0}
                  </Text>
                  <Text style={styles.statLabel}>Active Streak</Text>
                </View>
                <View style={styles.statGroup}>
                  <Text style={styles.statValue}>
                    {progressSummary?.totalSets ?? 0}
                  </Text>
                  <Text style={styles.statLabel}>Sets Done</Text>
                </View>
                <View style={styles.statGroup}>
                  <Text style={styles.statValue}>
                    {(progressSummary?.totalVolumeLb ?? 0).toLocaleString()} {weightUnit}
                  </Text>
                  <Text style={styles.statLabel}>Volume</Text>
                </View>
                <View style={styles.statGroup}>
                  <Text style={styles.statValue}>
                    {progressSummary?.totalWorkouts ?? 0}
                  </Text>
                  <Text style={styles.statLabel}>Workouts</Text>
                </View>
              </View>
            </View>

            {/* XP Progress Bar */}
            <View style={styles.xpSection}>
              <View style={styles.xpHeaderRow}>
                <Text style={styles.xpRankText}>
                  XP to Lv. {progression.level + 1}
                </Text>
                <Text style={styles.xpNumbersText}>
                  {progression.xpIntoLevel} / {progression.xpForNextLevel} XP
                </Text>
              </View>
              <View style={styles.xpTrack}>
                <Animated.View style={[styles.xpFill, xpFillAnimatedStyle]} />
              </View>
            </View>

            {/* 4 RPG Attributes */}
            <View style={styles.attributesGrid}>
              {progression.attributes.map((attr) => {
                const darkColor = DARK_ATTR_COLORS[attr.key];
                return (
                  <View key={attr.key} style={styles.attributeItem}>
                    <View style={styles.attributeTopRow}>
                      <Text style={styles.attributeLabel}>
                        <Text style={[styles.attributeCode, { color: darkColor }]}>
                          {attr.shortLabel}
                        </Text>{" "}
                        {attr.label}
                      </Text>
                      <Text style={styles.attributeScore}>{attr.score}</Text>
                    </View>
                    <View style={styles.attributeTrack}>
                      <View
                        style={[
                          styles.attributeFill,
                          {
                            width: `${Math.max(attr.score > 0 ? 4 : 0, attr.score)}%`,
                            backgroundColor: darkColor,
                          },
                        ]}
                      />
                    </View>
                    <Text style={styles.attributeDetail} numberOfLines={1}>
                      {attr.detail}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {inProgressSession ? (
            <TactilePressable
              style={[styles.ctaSection, styles.resumeCard]}
              pressedScale={0.975}
              onPress={() =>
                router.push({
                  pathname: "/sessions/active",
                  params: {
                    characterId: Array.isArray(id) ? id[0] : id,
                    sessionId: inProgressSession.id,
                    routineId: inProgressSession.routine_id ?? "",
                    routineDayId: inProgressSession.routine_day_id ?? "",
                    variantId: inProgressSession.variant_id ?? "",
                    routineName: inProgressSession.routine_name_snapshot,
                  },
                })
              }
            >
              <View style={styles.ctaIconBadge}>
                <Ionicons name="play" size={18} color="#ffffff" />
              </View>
              <View style={styles.ctaCopy}>
                <Text style={styles.ctaLabel}>WORKOUT IN PROGRESS</Text>
                <Text style={styles.ctaTitle} numberOfLines={1}>
                  Resume &quot;{inProgressSession.routine_name_snapshot}&quot;
                </Text>
              </View>
              <Ionicons name="arrow-forward" size={19} color="#ffffff" />
            </TactilePressable>
          ) : latestCompletedToday ? (
            <View style={styles.completedWrapper}>
              <TactilePressable
                style={[styles.ctaSection, styles.completedCard]}
                pressedScale={0.98}
                onPress={() => router.push(`/characters/${id}/history`)}
              >
                <View style={styles.ctaCopy}>
                  <Text style={styles.completedOverline}>TODAY&apos;S WORKOUT COMPLETE ✓</Text>
                  <Text style={styles.completedTitle} numberOfLines={1}>
                    {latestCompletedToday.routine_name_snapshot}
                  </Text>
                  <Text style={styles.completedMeta}>
                    {latestCompletedToday.total_sets} sets · {latestCompletedToday.duration_minutes} min
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={theme.colors.accentDark} />
              </TactilePressable>
              <TouchableOpacity
                style={styles.secondaryActionButton}
                onPress={() => void openRoutineChooser()}
                accessibilityRole="button"
              >
                <Text style={styles.secondaryActionText}>Log Another Workout</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TactilePressable
              style={styles.ctaSection}
              pressedScale={0.975}
              onPress={handlePrimaryAction}
            >
              <View style={styles.ctaIconBadge}>
                <Ionicons
                  name={!workoutPlan ? "add" : "play"}
                  size={18}
                  color="#ffffff"
                />
              </View>
              <View style={styles.ctaCopy}>
                <Text style={styles.ctaLabel}>
                  {todayRoutine?.isRestDay
                    ? "Recovery"
                    : todayRoutine?.routine
                      ? "Today's Routine"
                      : "Workout"}
                </Text>
                <Text style={styles.ctaTitle} numberOfLines={1}>
                  {!workoutPlan
                    ? "Create a Workout Plan"
                    : todayRoutine?.routine && !todayRoutine.isRestDay
                      ? `Start "${todayRoutine.routine.name}${
                          todayRoutine.variantName ? ` · ${todayRoutine.variantName}` : ""
                        }"`
                      : "Start a Workout"}
                </Text>
              </View>
              <Ionicons name="arrow-forward" size={19} color="#ffffff" />
            </TactilePressable>
          )}
         

          {/* The Action grid section: top 3 most recent tools + More Tools launcher */}
          <View style={styles.gridSection}>
            <View style={styles.actionGrid}>
              {recentDashboardTools.map((toolId) => {
                const tool = CHARACTER_TOOLS[toolId];
                return (
                  <TactilePressable
                    key={tool.id}
                    style={styles.actionTile}
                    pressedScale={0.97}
                    onPress={() => handleOpenTool(tool.id)}
                    accessibilityRole="button"
                    accessibilityLabel={tool.modalLabel}
                  >
                    <View style={styles.tileTopRow}>
                      <Text style={styles.actionTitle}>{tool.tileTitle}</Text>
                      <View
                        style={[
                          styles.tileIconBubble,
                          { backgroundColor: tool.iconBg },
                        ]}
                      >
                        <Ionicons
                          name={tool.tileIcon}
                          size={22}
                          color={tool.iconColor}
                        />
                      </View>
                    </View>
                    <View style={styles.tilePill}>
                      <Text style={styles.actionMeta} numberOfLines={1}>
                        {getToolMeta(tool.id)}
                      </Text>
                    </View>
                  </TactilePressable>
                );
              })}

              <TactilePressable
                style={styles.actionTile}
                pressedScale={0.97}
                onPress={() => setIsMoreToolsOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="More Tools"
              >
                <View style={styles.tileTopRow}>
                  <Text style={styles.actionTitle}>More{"\n"}Tools</Text>
                  <View style={[styles.tileIconBubble, styles.tileIconNeutral]}>
                    <Ionicons name="grid" size={20} color="#475569" />
                  </View>
                </View>
                <View style={styles.tilePill}>
                  <Text style={styles.actionMeta} numberOfLines={1}>
                    {orderedTools.length} tools
                  </Text>
                </View>
              </TactilePressable>
            </View>
          </View>
        </ScrollView>
      </View>

      <Modal
        visible={isChooserOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isLoadingRoutines) {
            setIsChooserOpen(false);
          }
        }}
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.chooserModalCard}>
            <Text style={styles.confirmModalTitle}>Choose a Routine</Text>
            <Text style={styles.confirmModalMessage}>Select a routine to begin your workout.</Text>

            {isLoadingRoutines ? (
              <ActivityIndicator size="small" color="#0f766e" />
            ) : chooserError ? (
              <Text style={styles.chooserError}>{chooserError}</Text>
            ) : availableRoutines.length > 0 ? (
              <ScrollView style={styles.routinesList}>
                {availableRoutines.map((routine) => (
                  <View key={routine.id} style={styles.routineOptionGroup}>
                    <TouchableOpacity
                      style={styles.routineOption}
                      onPress={() => handleSelectRoutine(routine, null)}
                      accessibilityRole="button"
                    >
                      <Text style={styles.routineOptionName}>
                        {routine.name}
                        {routine.routine_variants.length > 0 ? " (Base)" : ""}
                      </Text>
                      {routine.description ? (
                        <Text style={styles.routineOptionDescription}>{routine.description}</Text>
                      ) : null}
                    </TouchableOpacity>
                    {routine.routine_variants.length > 0 ? (
                      <View style={styles.chooserVariantsRow}>
                        {routine.routine_variants.map((variant) => (
                          <TouchableOpacity
                            key={variant.id}
                            style={styles.chooserVariantChip}
                            onPress={() => handleSelectRoutine(routine, variant)}
                            accessibilityRole="button"
                          >
                            <Text style={styles.chooserVariantChipText}>
                              {variant.name}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : null}
                  </View>
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.chooserError}>No routines are available in this plan.</Text>
            )}

            <TouchableOpacity
              style={[styles.confirmButton, styles.confirmCancelBtn]}
              onPress={() => setIsChooserOpen(false)}
              disabled={isLoadingRoutines}
              accessibilityRole="button"
            >
              <Text style={styles.confirmCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <MoreToolsModal
        visible={isMoreToolsOpen}
        toolOrder={orderedTools}
        onClose={() => setIsMoreToolsOpen(false)}
        onSelectTool={handleOpenTool}
      />

      <Modal
        visible={isStartConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isStartingWorkout) {
            setIsStartConfirmOpen(false);
          }
        }}
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.confirmModalCard}>
            <Text style={styles.confirmModalTitle}>
              {isStartingCompletedRoutineAgain
                ? "Begin Another Workout?"
                : `Start ${pendingDisplayName}?`}
            </Text>

            <Text style={styles.confirmModalMessage}>
              {pendingRoutine?.planned_exercises?.length || 0} exercises planned.
              {"\n\n"}
              {isStartingCompletedRoutineAgain
                ? `You completed ${pendingDisplayName} today. Start another session?`
                : "Your session and workout timer will begin once you confirm."}
            </Text>

            <View style={styles.confirmModalActions}>
              <TouchableOpacity
                style={[styles.confirmButton, styles.confirmCancelBtn]}
                onPress={() => setIsStartConfirmOpen(false)}
                disabled={isStartingWorkout}
                activeOpacity={0.7}
                accessibilityRole="button"
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.confirmButton, styles.confirmStartBtn]}
                onPress={() => void handleConfirmStart()}
                activeOpacity={0.7}
                disabled={isStartingWorkout}
                accessibilityRole="button"
              >
                <Text style={styles.confirmStartText}>
                  {isStartingWorkout ? "Starting..." : "Begin Workout"}
                </Text>
              </TouchableOpacity>
            </View>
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
  screenContainer: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 32,
    gap: 14,
  },
  characterSheetCard: {
    backgroundColor: "#0f2926",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#1d4540",
    padding: 16,
    gap: 14,
    boxShadow: "0px 10px 26px rgba(15, 41, 38, 0.22)",
    elevation: 5,
  },
  stageRow: {
    flexDirection: "row",
    alignItems: "stretch",
    justifyContent: "space-between",
    gap: 10,
  },
  sideColumn: {
    flex: 1,
    justifyContent: "space-between",
  },
  columnTitle: {
    fontSize: 10,
    fontWeight: "800",
    color: "#5eead4",
    letterSpacing: 0.5,
    marginBottom: 8,
    textTransform: "uppercase",
    minHeight: 26,
  },
  bioGroup: {
    gap: 2,
    paddingBottom: 9,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
  },
  bioLabel: {
    fontSize: 9,
    fontWeight: "700",
    color: "rgba(204, 251, 241, 0.6)",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  bioValue: {
    fontSize: 13,
    fontWeight: "700",
    lineHeight: 18,
    color: "#ffffff",
  },
  avatarColumn: {
    flex: 1.25,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarBox: {
    width: "100%",
    flex: 1,
    maxHeight: 210,
    backgroundColor: "rgba(20, 184, 166, 0.12)",
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(94, 234, 212, 0.28)",
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
    borderRadius: 10,
  },
  avatarGlow: {
    position: "absolute",
    width: "84%",
    height: "84%",
    borderRadius: 999,
    backgroundColor: "rgba(45, 212, 191, 0.14)",
  },
  avatarInitials: {
    color: "#ffffff",
    fontSize: 34,
    fontWeight: "900",
    lineHeight: 40,
    letterSpacing: -0.6,
  },
  avatarPlaceholderText: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: "800",
    color: "#5eead4",
    textAlign: "center",
    textTransform: "uppercase",
  },
  levelBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: "#2dd4bf",
    marginBottom: 6,
  },
  levelBadgeText: {
    color: "#0b2421",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.6,
  },
  avatarRankText: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: "800",
    color: "#5eead4",
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 0.6,
  },
  xpSection: {
    gap: 6,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "rgba(255, 255, 255, 0.1)",
  },
  xpHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  xpRankText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#ffffff",
  },
  xpNumbersText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#99f6e4",
  },
  xpTrack: {
    height: 7,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    overflow: "hidden",
  },
  xpFill: {
    height: "100%",
    borderRadius: 999,
    backgroundColor: "#2dd4bf",
  },
  attributesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 8,
  },
  attributeItem: {
    width: "48.4%",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 4,
  },
  attributeTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  attributeLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#e2e8f0",
  },
  attributeCode: {
    fontSize: 11,
    fontWeight: "900",
  },
  attributeScore: {
    fontSize: 12,
    fontWeight: "900",
    color: "#ffffff",
  },
  attributeTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: "rgba(255, 255, 255, 0.12)",
    overflow: "hidden",
  },
  attributeFill: {
    height: "100%",
    borderRadius: 999,
  },
  attributeDetail: {
    fontSize: 10,
    fontWeight: "600",
    color: "rgba(204, 251, 241, 0.72)",
  },
  statGroup: {
    gap: 1,
    paddingBottom: 7,
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.08)",
  },
  statValue: {
    fontSize: 15,
    fontWeight: "900",
    lineHeight: 19,
    color: "#ffffff",
  },
  statLabel: {
    fontSize: 9,
    fontWeight: "700",
    color: "rgba(204, 251, 241, 0.6)",
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  ctaSection: {
    minHeight: 70,
    backgroundColor: theme.colors.accentDark,
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    boxShadow: "0px 8px 20px rgba(15, 118, 110, 0.24)",
    elevation: 4,
  },
  ctaIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255, 255, 255, 0.18)",
    alignItems: "center",
    justifyContent: "center",
  },
  ctaCopy: {
    flex: 1,
    gap: 2,
    alignItems: "flex-start",
    justifyContent: "center",
  },
  ctaLabel: {
    color: "#99f6e4",
    fontSize: 11,
    fontWeight: "800",
    lineHeight: 14,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  ctaTitle: {
    color: theme.colors.white,
    fontSize: 18,
    fontWeight: "800",
    lineHeight: 23,
    letterSpacing: -0.2,
  },
  resumeCard: {
    backgroundColor: theme.colors.accentDark,
  },
  completedWrapper: {
    gap: 8,
  },
  completedCard: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1.5,
    borderColor: theme.colors.accent,
  },
  completedOverline: {
    color: theme.colors.accentDark,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  completedTitle: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: "800",
  },
  completedMeta: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: "500",
  },
  viewWorkoutText: {
    color: theme.colors.accentDark,
    fontSize: 12,
    fontWeight: "700",
  },
  secondaryActionButton: {
    alignSelf: "center",
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  secondaryActionText: {
    color: theme.colors.accentDark,
    fontSize: 14,
    fontWeight: "700",
  },
  gridSection: {
    gap: 12,
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  actionTile: {
    width: "48.2%",
    minHeight: 130,
    borderRadius: 20,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.06)",
    padding: 14,
    justifyContent: "space-between",
    gap: 14,
    boxShadow: "0px 4px 12px rgba(15, 23, 42, 0.04)",
    elevation: 2,
  },
  actionTileMuted: {
    opacity: 0.72,
  },
  tileTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 8,
  },
  tileIconBubble: {
    width: 42,
    height: 42,
    borderRadius: theme.radii.cardInner,
    alignItems: "center",
    justifyContent: "center",
  },
  tileIconTeal: {
    backgroundColor: theme.colors.surfaceTint,
  },
  tileIconIndigo: {
    backgroundColor: "#e0e7ff",
  },
  tileIconAmber: {
    backgroundColor: theme.colors.warningBg,
  },
  tileIconNeutral: {
    backgroundColor: theme.colors.surfaceMuted,
  },
  tilePill: {
    width: "100%",
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.05)",
    borderRadius: theme.radii.pill,
    paddingVertical: 8,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  actionTitle: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 20,
  },
  actionTitleMuted: {
    flex: 1,
    color: theme.colors.textMuted,
    fontSize: 15,
    fontWeight: "700",
    lineHeight: 20,
  },
  actionMeta: {
    color: theme.colors.textPrimary,
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 16,
    textAlign: "center",
  },
  actionMetaMuted: {
    color: theme.colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
    lineHeight: 16,
    textAlign: "center",
  },
  confirmModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  confirmModalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 22,
    gap: 12,
    boxShadow: "0px 4px 10px rgba(0, 0, 0, 0.15)",
    elevation: 6,
  },
  chooserModalCard: {
    width: "100%",
    maxWidth: 380,
    maxHeight: "80%",
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 22,
    gap: 12,
  },
  routinesList: {
    flexGrow: 0,
    maxHeight: 300,
  },
  routineOptionGroup: {
    marginBottom: 8,
    gap: 6,
  },
  routineOption: {
    padding: 12,
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
  },
  chooserVariantsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
    paddingLeft: 8,
  },
  chooserVariantChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: "#f0fdfa",
    borderWidth: 1,
    borderColor: "#99f6e4",
  },
  chooserVariantChipText: {
    color: "#0f766e",
    fontSize: 12,
    fontWeight: "700",
  },
  routineOptionName: {
    color: "#172033",
    fontSize: 15,
    fontWeight: "700",
  },
  routineOptionDescription: {
    color: "#64748b",
    fontSize: 12,
    marginTop: 2,
  },
  chooserError: {
    color: "#b91c1c",
    fontSize: 13,
    textAlign: "center",
  },
  confirmModalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#172033",
    textAlign: "center",
  },
  confirmModalMessage: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 20,
  },
  confirmModalActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmCancelBtn: {
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  confirmCancelText: {
    color: "#475569",
    fontSize: 15,
    fontWeight: "700",
  },
  confirmStartBtn: {
    backgroundColor: "#0f766e",
  },
  confirmStartText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
});
