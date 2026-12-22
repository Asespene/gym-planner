import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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

import BottomSheetComponent from "../../components/BottomSheet";
import { CircularRingButton, RaisedButton } from "../../components/celtic/CelticControls";
import {
  CelticDivider,
  CelticWindowHeader,
  DarkWell,
  ParchmentPanel,
} from "../../components/celtic/CelticSurfaces";
import { OrnateProgressBar } from "../../components/celtic/OrnateProgressBar";
import {
  Character,
  deleteCharacter,
  fetchAllCharacters,
} from "../../lib/supabase/characters";
import { supabase } from "../../lib/supabase/client";
import {
  DayRoutineDetails,
  fetchCurrentActiveWorkoutPlan,
  fetchCurrentDayRoutine,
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
import { useAuth } from "../../src/context/AuthContext";
import {
  CharacterProgression,
  computeCharacterProgression,
} from "../../src/modules/rpg/progression";
import { tokens } from "../../src/theme/tokens";

const LAST_CHARACTER_KEY = "@gym-planner:last_character_id";
const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
// Sunday-first weekly schedule (Sun -> Sat)
const WEEK_STRIP_DAYS: { dayIndex: number; short: string; full: string }[] = [
  { dayIndex: 0, short: "S", full: "Sunday" },
  { dayIndex: 1, short: "M", full: "Monday" },
  { dayIndex: 2, short: "T", full: "Tuesday" },
  { dayIndex: 3, short: "W", full: "Wednesday" },
  { dayIndex: 4, short: "T", full: "Thursday" },
  { dayIndex: 5, short: "F", full: "Friday" },
  { dayIndex: 6, short: "S", full: "Saturday" },
];

interface WeeklyDaySlot {
  day_of_week: number;
  is_rest_day: boolean;
  routine_id: string | null;
}

interface CharacterLobbyItem {
  character: Character;
  activePlan: WorkoutPlan | null;
  todayRoutine: DayRoutineDetails | null;
  openSession: ActiveSessionDetails | null;
  completedToday: LatestCompletedSessionSummary | null;
  weeklyDays: WeeklyDaySlot[];
  progress: CharacterProgressData | null;
  progression: CharacterProgression;
}

type TodayWorkoutState = "in_progress" | "available" | "complete" | "rest" | "needs_plan";

function getInitials(name?: string | null): string {
  if (!name?.trim()) {
    return "GP";
  }
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatGreetingName(name?: string | null): string {
  if (!name?.trim()) {
    return "Athlete";
  }
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0];
  }
  return `${parts[0]} ${parts[parts.length - 1][0]}.`;
}

export default function Index() {
  const router = useRouter();
  const { user } = useAuth();
  const userId = user?.id;

  const [items, setItems] = useState<CharacterLobbyItem[]>([]);
  const [lastCharacterId, setLastCharacterId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [focusedRowId, setFocusedRowId] = useState<string | null>(null);
  const [isHeroFocused, setIsHeroFocused] = useState(false);
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [pendingStartItem, setPendingStartItem] = useState<CharacterLobbyItem | null>(null);
  const [isStartingWorkout, setIsStartingWorkout] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const reduceMotion = useReducedMotion();
  const modalScale = useSharedValue(0.96);
  const modalOpacity = useSharedValue(0);

  useEffect(() => {
    const easeOut = Easing.bezier(0.22, 1, 0.36, 1);
    if (pendingStartItem !== null) {
      modalScale.value = reduceMotion ? 1 : 0.96;
      modalOpacity.value = 0;
      modalScale.value = withTiming(1, {
        duration: reduceMotion ? 0 : tokens.motion.pressMs,
        easing: easeOut,
      });
      modalOpacity.value = withTiming(1, {
        duration: reduceMotion ? 0 : tokens.motion.pressMs,
        easing: easeOut,
      });
    } else {
      modalScale.value = 0.96;
      modalOpacity.value = 0;
    }
  }, [modalOpacity, modalScale, pendingStartItem, reduceMotion]);

  const confirmCardAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: modalScale.value }],
    opacity: modalOpacity.value,
  }));

  const showAlert = (title: string, message: string) => {
    if (Platform.OS === "web") {
      window.alert(`${title}\n\n${message}`);
      return;
    }
    Alert.alert(title, message);
  };

  const loadLobby = useCallback(
    async (isRefresh = false) => {
      if (!userId) {
        return;
      }

      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        setLoadError(null);
        const [characters, savedLastId] = await Promise.all([
          fetchAllCharacters(userId),
          AsyncStorage.getItem(LAST_CHARACTER_KEY),
        ]);

        setLastCharacterId(savedLastId);

        const dayOfWeek = new Date().getDay();
        const enriched = await Promise.all(
          characters.map(async (character): Promise<CharacterLobbyItem> => {
            const [activePlan, openSession, completedToday, progressData] = await Promise.all([
              fetchCurrentActiveWorkoutPlan(character.id).catch(() => null),
              fetchOpenWorkoutSession(character.id).catch(() => null),
              fetchLatestCompletedSessionToday(character.id).catch(() => null),
              fetchCharacterProgressData(character.id, character.training_days).catch(() => null),
            ]);

            const [todayRoutine, weeklyDays] = activePlan
              ? await Promise.all([
                  fetchCurrentDayRoutine(activePlan.id, dayOfWeek).catch(() => null),
                  Promise.resolve(
                    supabase
                      .from("routine_days")
                      .select("day_of_week, is_rest_day, routine_id")
                      .eq("workout_plan_id", activePlan.id)
                  )
                    .then(({ data }) => (data ?? []) as WeeklyDaySlot[])
                    .catch(() => [] as WeeklyDaySlot[]),
                ])
              : [null, [] as WeeklyDaySlot[]];

            const progression = computeCharacterProgression(
              progressData,
              character.training_days
            );

            return {
              character,
              activePlan,
              todayRoutine,
              openSession,
              completedToday,
              weeklyDays,
              progress: progressData,
              progression,
            };
          })
        );

        setItems(enriched);
      } catch {
        setLoadError("Could not load your training plans. Pull down or tap retry.");
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId]
  );

  useFocusEffect(
    useCallback(() => {
      void loadLobby();
    }, [loadLobby])
  );

  const featuredItem = useMemo(() => {
    if (items.length === 0) {
      return null;
    }
    const inProgress = items.find((item) => item.openSession !== null);
    if (inProgress) {
      return inProgress;
    }
    if (lastCharacterId) {
      const recent = items.find((item) => item.character.id === lastCharacterId);
      if (recent) {
        return recent;
      }
    }
    return items[0];
  }, [items, lastCharacterId]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return items;
    }
    return items.filter((item) => {
      const charName = item.character.name.toLowerCase();
      const planName = item.activePlan?.name.toLowerCase() ?? "";
      const goal = item.character.goal?.toLowerCase() ?? "";
      return charName.includes(q) || planName.includes(q) || goal.includes(q);
    });
  }, [items, searchQuery]);

  const handleDeleteCharacter = async (id: string) => {
    const previous = [...items];
    setItems((prev) => prev.filter((item) => item.character.id !== id));
    setSelectedCharacter(null);

    try {
      await deleteCharacter(id);
    } catch {
      setItems(previous);
      showAlert("Error", "Could not delete this character. Please try again.");
    }
  };

  const handleConfirmStartToday = async () => {
    const routine = pendingStartItem?.todayRoutine?.routine;
    if (!pendingStartItem || !routine || isStartingWorkout) {
      return;
    }

    const routineLabel = pendingStartItem.todayRoutine?.variantName
      ? `${routine.name} (${pendingStartItem.todayRoutine.variantName})`
      : routine.name;

    try {
      setIsStartingWorkout(true);
      const sessionId = await createActiveWorkoutSession({
        characterId: pendingStartItem.character.id,
        routineId: routine.id,
        routineDayId: pendingStartItem.todayRoutine?.routine_day_id ?? null,
        variantId: pendingStartItem.todayRoutine?.variantId ?? null,
        routineNameSnapshot: routineLabel,
      });

      const targetItem = pendingStartItem;
      setPendingStartItem(null);

      router.push({
        pathname: "/sessions/active",
        params: {
          characterId: targetItem.character.id,
          sessionId,
          routineId: routine.id,
          routineDayId: targetItem.todayRoutine?.routine_day_id ?? "",
          variantId: targetItem.todayRoutine?.variantId ?? "",
          routineName: routineLabel,
        },
      });
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not start today's workout. Try again.";
      showAlert("Error", message);
    } finally {
      setIsStartingWorkout(false);
    }
  };

  const todayDayIndex = new Date().getDay();
  const todayName = DAY_NAMES[todayDayIndex];

  const getTodayWorkoutConfig = (
    item: CharacterLobbyItem
  ): {
    title: string;
    statusLabel: string;
    summary: string;
    state: TodayWorkoutState;
    actionLabel: string;
    onActionPress: () => void;
  } => {
    if (item.openSession) {
      return {
        title: item.openSession.routine_name_snapshot,
        statusLabel: "In progress",
        summary: "Your active session is waiting to be finished.",
        state: "in_progress",
        actionLabel: "Resume workout",
        onActionPress: () =>
          router.push({
            pathname: "/sessions/active",
            params: {
              characterId: item.character.id,
              sessionId: item.openSession!.id,
              routineId: item.openSession!.routine_id ?? "",
              routineDayId: item.openSession!.routine_day_id ?? "",
              variantId: item.openSession!.variant_id ?? "",
              routineName: item.openSession!.routine_name_snapshot,
            },
          }),
      };
    }

    if (!item.activePlan) {
      return {
        title: "No active workout plan",
        statusLabel: "Setup needed",
        summary: `${item.character.training_days} training days per week. Choose a split to unlock daily workouts.`,
        state: "needs_plan",
        actionLabel: "Choose workout plan",
        onActionPress: () =>
          router.push({
            pathname: "/characters/create_workout_plan",
            params: { characterId: item.character.id },
          }),
      };
    }

    if (item.completedToday) {
      return {
        title: item.completedToday.routine_name_snapshot,
        statusLabel: "Completed",
        summary: `${item.completedToday.total_sets} sets logged in ${item.completedToday.duration_minutes} minutes today.`,
        state: "complete",
        actionLabel: "View progress",
        onActionPress: () =>
          router.push({
            pathname: "/characters/[id]/progress",
            params: { id: item.character.id },
          }),
      };
    }

    if (item.todayRoutine?.routine && !item.todayRoutine.isRestDay) {
      const routineLabel = item.todayRoutine.variantName
        ? `${item.todayRoutine.routine.name} (${item.todayRoutine.variantName})`
        : item.todayRoutine.routine.name;
      const exercises = item.todayRoutine.routine.planned_exercises ?? [];
      const totalSets = exercises.reduce((sum, ex) => sum + ex.target_sets, 0);
      const estMinutes = Math.max(20, totalSets * 3);

      return {
        title: routineLabel,
        statusLabel: "Ready",
        summary: `${exercises.length} exercises, ${totalSets} sets, about ${estMinutes} minutes.`,
        state: "available",
        actionLabel: `Start ${item.todayRoutine.routine.name}`,
        onActionPress: () => setPendingStartItem(item),
      };
    }

    return {
      title: "Rest day",
      statusLabel: "Recovery",
      summary: `${item.activePlan.name} schedules today for recovery. Your streak stays intact.`,
      state: "rest",
      actionLabel: "Manage plan",
      onActionPress: () =>
        router.push({
          pathname: "/characters/[id]/plan",
          params: { id: item.character.id },
        }),
    };
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      {/* Celtic Heroes Top Dark Stone Rail with Circular Metallic Ring Buttons & Parchment Tab */}
      <CelticWindowHeader
        subtitle="Welcome back"
        title={formatGreetingName(user?.name)}
        leftAction={
          <CircularRingButton
            size={48}
            onPress={() => router.push("/(tabs)/profile")}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
          >
            {user?.profileImage ? (
              <Image source={{ uri: user.profileImage }} style={styles.userAvatarImg} />
            ) : (
              <Text style={styles.userAvatarInitials}>{getInitials(user?.name)}</Text>
            )}
          </CircularRingButton>
        }
        rightAction={
          <CircularRingButton
            size={48}
            onPress={() => router.push("/create-user-plan")}
            accessibilityRole="button"
            accessibilityLabel="Create a new workout plan"
          >
            <Ionicons name="add" size={22} color={tokens.colors.metals.gold} />
          </CircularRingButton>
        }
      />

      {/* Full-bleed weathered olive-taupe parchment body */}
      <View style={[styles.parchmentCanvas, tokens.gradients.parchmentCanvas]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void loadLobby(true)}
              tintColor={tokens.colors.text.onParchment}
            />
          }
        >
          {loadError ? (
            <ParchmentPanel style={styles.errorPanel} frame="thin" elevated={false}>
              <View style={styles.errorAccent} />
              <View style={styles.errorBody}>
                <Text style={styles.errorText}>{loadError}</Text>
                <RaisedButton
                  label="Retry"
                  variant="secondary"
                  onPress={() => void loadLobby()}
                  style={styles.retryButton}
                />
              </View>
            </ParchmentPanel>
          ) : null}

          {loading && !refreshing ? (
            <DarkWell style={styles.loadingWell} deep>
              <ActivityIndicator size="large" color={tokens.colors.metals.gold} />
              <Text style={styles.loadingLabel}>Loading your training plans...</Text>
            </DarkWell>
          ) : !featuredItem ? (
            <ParchmentPanel style={styles.emptyPanel}>
              <View style={styles.emptyRoundel}>
                <Ionicons
                  name="shield-outline"
                  size={30}
                  color={tokens.colors.metals.gold}
                />
              </View>
              <Text style={styles.emptyTitle}>No workout plans yet</Text>
              <Text style={styles.emptySubtitle}>
                Create your first training character and choose a weekly split to start logging
                workouts and earning experience.
              </Text>
              <RaisedButton
                label="Create your first plan"
                variant="primary"
                onPress={() => router.push("/create-user-plan")}
                style={styles.fullWidthBtn}
              />
            </ParchmentPanel>
          ) : (
            <>
              {/* 1. Character Inspection Block (Roundel Portrait + Shield Level Crest + Orb Stats) */}
              <View style={styles.heroInspectionBlock}>
                <DarkWell style={styles.heroVault} deep cornerOrnament>
                  <Pressable
                    onPress={() =>
                      router.push({
                        pathname: "/characters/[id]",
                        params: { id: featuredItem.character.id },
                      })
                    }
                    onLongPress={() => setSelectedCharacter(featuredItem.character)}
                    delayLongPress={500}
                    onFocus={() => setIsHeroFocused(true)}
                    onBlur={() => setIsHeroFocused(false)}
                    accessibilityRole="button"
                    accessibilityLabel={`Open ${featuredItem.character.name} character sheet`}
                    style={({ pressed }) => [
                      styles.heroTopRow,
                      pressed && styles.portraitPressed,
                      isHeroFocused && styles.focusRing,
                    ]}
                  >
                    {/* Circular Gold-Rimmed Portrait Roundel with Shield Level Crest */}
                    <View style={styles.portraitCluster}>
                      <View style={styles.portraitRoundelOuter}>
                        <View style={styles.portraitRoundelInner}>
                          {featuredItem.character.image_url ? (
                            <Image
                              source={{ uri: featuredItem.character.image_url }}
                              style={styles.portraitImg}
                            />
                          ) : (
                            <Text style={styles.portraitInitials}>
                              {getInitials(featuredItem.character.name)}
                            </Text>
                          )}
                        </View>
                      </View>

                      <View style={styles.levelShield}>
                        <Text style={styles.levelShieldText}>
                          Lv. {featuredItem.progression.level}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.portraitIdentity}>
                      <Text style={styles.heroName} numberOfLines={1}>
                        {featuredItem.character.name}
                      </Text>
                      <Text style={styles.heroSubtitle} numberOfLines={1}>
                        {featuredItem.progression.title}
                      </Text>
                      <Text style={styles.heroPlanMeta} numberOfLines={1}>
                        {featuredItem.activePlan
                          ? featuredItem.activePlan.name
                          : "No plan assigned"}
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={tokens.colors.metals.gold}
                    />
                  </Pressable>

                  {/* Circular Stat Medallions inside the Hero Vault (replaces blocky stacked rectangles) */}
                  <View style={styles.statMedallionsRow}>
                    <View style={styles.statMedallionItem}>
                      <View style={styles.statOrb}>
                        <Text style={styles.statOrbNumber}>
                          {featuredItem.progress?.currentStreak ?? 0}
                        </Text>
                      </View>
                      <Text style={styles.statOrbLabel}>Streak</Text>
                    </View>

                    <View style={styles.statDiamondSeparator} />

                    <View style={styles.statMedallionItem}>
                      <View style={styles.statOrb}>
                        <Text style={styles.statOrbNumber}>
                          {featuredItem.progress?.totalWorkouts ?? 0}
                        </Text>
                      </View>
                      <Text style={styles.statOrbLabel}>Workouts</Text>
                    </View>

                    <View style={styles.statDiamondSeparator} />

                    <View style={styles.statMedallionItem}>
                      <View style={styles.statOrb}>
                        <Text style={styles.statOrbNumber}>
                          {featuredItem.progress?.totalSets ?? 0}
                        </Text>
                      </View>
                      <Text style={styles.statOrbLabel}>Sets</Text>
                    </View>
                  </View>

                  {/* Signature Moment: Pointed-End Celtic Heroes Metallic XP Bar */}
                  <OrnateProgressBar
                    label={`Level ${featuredItem.progression.level} experience`}
                    valueLabel={`${featuredItem.progression.xpIntoLevel} / ${featuredItem.progression.xpForNextLevel} XP`}
                    progress={featuredItem.progression.levelProgress}
                    meaning="xp"
                    variant="heavy"
                  />
                </DarkWell>
              </View>

              <CelticDivider ornament />

              {/* 2. Today's Workout (Circular Metallic Ring Medallion + Clean Open Parchment Copy) */}
              {(() => {
                const todayWorkout = getTodayWorkoutConfig(featuredItem);
                const statusColor =
                  todayWorkout.state === "complete"
                    ? tokens.colors.semantic.emeraldLight
                    : todayWorkout.state === "in_progress" || todayWorkout.state === "available"
                      ? tokens.colors.semantic.goldFocus
                      : tokens.colors.text.mutedOnDark;

                const emblemRingColor =
                  todayWorkout.state === "complete"
                    ? tokens.colors.semantic.emerald
                    : todayWorkout.state === "rest"
                      ? tokens.colors.metals.bronzeMid
                      : tokens.colors.metals.gold;

                const emblemIconColor =
                  todayWorkout.state === "complete"
                    ? tokens.colors.semantic.emeraldLight
                    : todayWorkout.state === "rest"
                      ? tokens.colors.text.mutedOnDark
                      : tokens.colors.metals.gold;

                return (
                  <View style={styles.section}>
                    <View style={styles.sectionHeaderRow}>
                      <Text style={styles.sectionTitle}>Today&apos;s workout</Text>
                      <View style={styles.statusPlaque}>
                        <View
                          style={[
                            styles.statusDiamondDot,
                            { backgroundColor: statusColor },
                          ]}
                        />
                        <Text style={[styles.statusPlaqueText, { color: statusColor }]}>
                          {todayWorkout.statusLabel}
                        </Text>
                      </View>
                    </View>

                    <ParchmentPanel style={styles.todayPlaque}>
                      <View style={styles.todayHeaderRow}>
                        {/* Circular Metallic Emblem Orb (echoes Celtic Heroes HUD skill rings) */}
                        <View
                          style={[
                            styles.todayEmblemRing,
                            { borderColor: emblemRingColor },
                          ]}
                        >
                          <View style={styles.todayEmblemInner}>
                            <Ionicons
                              name={
                                todayWorkout.state === "complete"
                                  ? "trophy"
                                  : todayWorkout.state === "rest"
                                    ? "moon-outline"
                                    : "barbell"
                              }
                              size={24}
                              color={emblemIconColor}
                            />
                          </View>
                        </View>

                        <View style={styles.todayCopy}>
                          <Text style={styles.todayDayLabel}>{todayName}</Text>
                          <Text style={styles.todayTitle} numberOfLines={2}>
                            {todayWorkout.title}
                          </Text>
                          <Text style={styles.todaySummary}>{todayWorkout.summary}</Text>
                        </View>
                      </View>

                      <RaisedButton
                        label={todayWorkout.actionLabel}
                        variant="primary"
                        onPress={todayWorkout.onActionPress}
                        leftIcon={
                          <Ionicons
                            name={
                              todayWorkout.state === "complete"
                                ? "trophy-outline"
                                : todayWorkout.state === "rest"
                                  ? "calendar-outline"
                                  : "play"
                            }
                            size={18}
                            color={tokens.colors.text.onParchment}
                          />
                        }
                        style={styles.fullWidthBtn}
                      />
                    </ParchmentPanel>
                  </View>
                );
              })()}

              {/* 3. Weekly Schedule (Sunday-first Connected Circular Rune Orbs) */}
              {(() => {
                const dayByIndex = new Map(
                  featuredItem.weeklyDays.map((d) => [d.day_of_week, d])
                );

                return (
                  <View style={styles.section}>
                    <View style={styles.sectionHeaderRow}>
                      <Text style={styles.sectionTitle}>Weekly schedule</Text>
                      <Text style={styles.sectionMeta}>
                        {featuredItem.character.training_days} days per week
                      </Text>
                    </View>

                    <View style={styles.weekTrackWrap}>
                      {/* Subtle bronze rail threading behind the 7 circular day medallions */}
                      <View style={styles.weekRailLine} />

                      {WEEK_STRIP_DAYS.map(({ dayIndex, short, full }) => {
                        const slot = dayByIndex.get(dayIndex);
                        const isTodayCell = dayIndex === todayDayIndex;
                        const isWorkoutDay = Boolean(
                          slot && !slot.is_rest_day && slot.routine_id
                        );
                        const isDoneToday =
                          isTodayCell && featuredItem.completedToday !== null;

                        return (
                          <View
                            key={dayIndex}
                            accessibilityLabel={`${full}${isTodayCell ? ", today" : ""}${isDoneToday ? ", completed" : isWorkoutDay ? ", workout scheduled" : ", rest day"}`}
                            style={styles.weekOrbColumn}
                          >
                            <View
                              style={[
                                styles.weekOrb,
                                isTodayCell && styles.weekOrbActive,
                                isDoneToday && styles.weekOrbDone,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.weekLetter,
                                  isTodayCell && styles.weekLetterActive,
                                ]}
                              >
                                {short}
                              </Text>
                            </View>

                            <View style={styles.weekMarkerSlot}>
                              {isDoneToday ? (
                                <View style={styles.weekMarkDone}>
                                  <Ionicons
                                    name="checkmark"
                                    size={11}
                                    color={tokens.colors.surfaces.wellDeep}
                                  />
                                </View>
                              ) : isWorkoutDay ? (
                                <View style={styles.weekMarkWorkout} />
                              ) : (
                                <View style={styles.weekMarkRest} />
                              )}
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                );
              })()}

              <CelticDivider ornament />

              {/* 4. Your Workout Plans (Circular Portrait Roundels + Open Beveled Plaques) */}
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionTitle}>Your workout plans</Text>
                  <Text style={styles.sectionMeta}>Hold a row to remove</Text>
                </View>

                <DarkWell
                  style={[
                    styles.searchWell,
                    isSearchFocused && styles.searchWellFocused,
                  ]}
                  deep
                >
                  <Ionicons
                    name="search-outline"
                    size={18}
                    color={
                      isSearchFocused
                        ? tokens.colors.semantic.goldFocus
                        : tokens.colors.text.mutedOnDark
                    }
                  />
                  <TextInput
                    style={styles.searchInput}
                    placeholder="Find a workout plan or character"
                    placeholderTextColor={tokens.colors.text.mutedOnDark}
                    value={searchQuery}
                    onChangeText={setSearchQuery}
                    onFocus={() => setIsSearchFocused(true)}
                    onBlur={() => setIsSearchFocused(false)}
                    accessibilityLabel="Find a workout plan or character"
                  />
                  {searchQuery.length > 0 ? (
                    <Pressable
                      onPress={() => setSearchQuery("")}
                      style={styles.clearSearchBtn}
                      accessibilityRole="button"
                      accessibilityLabel="Clear search"
                    >
                      <Ionicons
                        name="close"
                        size={18}
                        color={tokens.colors.text.mutedOnDark}
                      />
                    </Pressable>
                  ) : null}
                </DarkWell>

                <View style={styles.shopListFrame}>
                  {filteredItems.map((item, idx) => {
                    const isFeatured = featuredItem.character.id === item.character.id;
                    const isLast = idx === filteredItems.length - 1;
                    const isFocused = focusedRowId === item.character.id;

                    return (
                      <View key={item.character.id}>
                        <Pressable
                          onPress={() =>
                            router.push({
                              pathname: "/characters/[id]",
                              params: { id: item.character.id },
                            })
                          }
                          onLongPress={() => setSelectedCharacter(item.character)}
                          delayLongPress={500}
                          onFocus={() => setFocusedRowId(item.character.id)}
                          onBlur={() =>
                            setFocusedRowId((curr) =>
                              curr === item.character.id ? null : curr
                            )
                          }
                          accessibilityRole="button"
                          accessibilityLabel={`Open ${item.character.name}`}
                          style={({ pressed }) => [
                            styles.shopRow,
                            tokens.gradients.parchmentPlaque,
                            pressed && [
                              styles.shopRowPressed,
                              tokens.gradients.parchmentPlaquePressed,
                            ],
                            isFocused && styles.shopRowFocused,
                          ]}
                        >
                          <View style={styles.shopRowTopHighlight} />

                          {/* Circular Metallic Portrait Roundel */}
                          <View
                            style={[
                              styles.rowRoundel,
                              isFeatured && styles.rowRoundelActive,
                            ]}
                          >
                            {item.character.image_url ? (
                              <Image
                                source={{ uri: item.character.image_url }}
                                style={styles.rowAvatarImg}
                              />
                            ) : (
                              <Text style={styles.rowCrestText}>
                                {getInitials(item.character.name)}
                              </Text>
                            )}
                          </View>

                          <View style={styles.rowCopy}>
                            <View style={styles.rowTitleLine}>
                              <Text style={styles.rowTitle} numberOfLines={1}>
                                {item.character.name}
                              </Text>
                              <View style={styles.rowLevelShield}>
                                <Text style={styles.rowLevelText}>
                                  Lv. {item.progression.level}
                                </Text>
                              </View>
                              {isFeatured ? (
                                <View style={styles.rowActivePlaque}>
                                  <View style={styles.rowActiveDot} />
                                  <Text style={styles.rowActiveText}>Active</Text>
                                </View>
                              ) : null}
                            </View>

                            <Text style={styles.rowSubtitle} numberOfLines={1}>
                              {item.activePlan ? item.activePlan.name : "No plan assigned"},{" "}
                              {item.character.training_days} days/week
                              {item.openSession ? " (In progress)" : ""}
                            </Text>
                          </View>

                          <Ionicons
                            name="chevron-forward"
                            size={18}
                            color={tokens.colors.text.onParchment}
                          />
                        </Pressable>

                        {!isLast ? <View style={styles.shopRowSeam} /> : null}
                      </View>
                    );
                  })}

                  {searchQuery.trim().length > 0 && filteredItems.length === 0 ? (
                    <View style={styles.emptySearchBox}>
                      <Text style={styles.emptySearchText}>
                        No plans match &quot;{searchQuery.trim()}&quot;.
                      </Text>
                    </View>
                  ) : null}
                </View>

                <RaisedButton
                  label="Create a new workout plan"
                  variant="secondary"
                  onPress={() => router.push("/create-user-plan")}
                  leftIcon={
                    <Ionicons name="add" size={18} color={tokens.colors.metals.gold} />
                  }
                  style={styles.fullWidthBtn}
                />
              </View>
            </>
          )}

          <BottomSheetComponent
            isPresented={selectedCharacter !== null}
            onDismiss={() => setSelectedCharacter(null)}
            title={`Remove "${selectedCharacter?.name}"`}
          >
            <RaisedButton
              label="Delete character"
              variant="destructive"
              onPress={() =>
                selectedCharacter ? void handleDeleteCharacter(selectedCharacter.id) : null
              }
              accessibilityRole="button"
            />
          </BottomSheetComponent>

          <Modal
            visible={pendingStartItem !== null}
            transparent
            animationType="fade"
            onRequestClose={() => {
              if (!isStartingWorkout) {
                setPendingStartItem(null);
              }
            }}
          >
            <View style={styles.confirmOverlay}>
              <Pressable
                style={styles.confirmBackdrop}
                onPress={() => {
                  if (!isStartingWorkout) {
                    setPendingStartItem(null);
                  }
                }}
              />
              <Animated.View style={[styles.confirmCardWrap, confirmCardAnimStyle]}>
                <View style={styles.confirmCard}>
                  <Text style={styles.confirmTitle}>
                    Start{" "}
                    {pendingStartItem?.todayRoutine?.variantName
                      ? `${pendingStartItem.todayRoutine.routine?.name} (${pendingStartItem.todayRoutine.variantName})`
                      : pendingStartItem?.todayRoutine?.routine?.name ?? "workout"}
                    ?
                  </Text>
                  <Text style={styles.confirmMessage}>
                    {pendingStartItem?.todayRoutine?.routine?.planned_exercises?.length ?? 0}{" "}
                    exercises prepared for {pendingStartItem?.character.name}. Your workout
                    timer starts as soon as you begin.
                  </Text>
                  <View style={styles.confirmActions}>
                    <RaisedButton
                      label="Cancel"
                      variant="secondary"
                      disabled={isStartingWorkout}
                      onPress={() => setPendingStartItem(null)}
                      style={styles.confirmBtnHalf}
                    />
                    <RaisedButton
                      label={isStartingWorkout ? "Starting..." : "Start workout"}
                      variant="primary"
                      disabled={isStartingWorkout}
                      onPress={() => void handleConfirmStartToday()}
                      style={styles.confirmBtnHalf}
                    />
                  </View>
                </View>
              </Animated.View>
            </View>
          </Modal>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.wellBase,
  },
  parchmentCanvas: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.parchmentBase,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: tokens.spacing.lg,
    paddingBottom: tokens.spacing.xxl,
    gap: tokens.spacing.lg,
  },
  userAvatarImg: {
    width: "100%",
    height: "100%",
  },
  userAvatarInitials: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.gold,
    ...tokens.typography.textShadows.onDark,
  },
  errorPanel: {
    flexDirection: "row",
    padding: 0,
  },
  errorAccent: {
    width: 4,
    backgroundColor: tokens.colors.semantic.crimson,
  },
  errorBody: {
    flex: 1,
    padding: tokens.spacing.lg,
    gap: tokens.spacing.md,
  },
  errorText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    color: tokens.colors.text.onParchment,
    ...tokens.typography.textShadows.onParchment,
  },
  retryButton: {
    alignSelf: "flex-start",
  },
  loadingWell: {
    paddingVertical: tokens.spacing.xxl,
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  loadingLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    color: tokens.colors.text.mutedOnDark,
    ...tokens.typography.textShadows.onDark,
  },
  emptyPanel: {
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  emptyRoundel: {
    width: 68,
    height: 68,
    borderRadius: tokens.radii.round,
    backgroundColor: tokens.colors.surfaces.wellDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.metals.gold,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.inset1,
  },
  emptyTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onParchment,
    textAlign: "center",
    ...tokens.typography.textShadows.onParchment,
  },
  emptySubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    color: tokens.colors.text.onParchment,
    textAlign: "center",
  },
  fullWidthBtn: {
    width: "100%",
  },

  /* 1. Hero Vault with Circular Roundel Portrait, Shield Level Crest & Stat Orbs */
  heroInspectionBlock: {
    gap: tokens.spacing.md,
  },
  heroVault: {
    padding: tokens.spacing.lg,
    gap: tokens.spacing.lg,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
    borderRadius: tokens.radii.sm,
    paddingVertical: tokens.spacing.xs,
  },
  portraitPressed: {
    opacity: 0.85,
    transform: [{ translateY: 1 }],
  },
  focusRing: {
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.semantic.goldFocus,
  },
  portraitCluster: {
    alignItems: "center",
    justifyContent: "center",
  },
  portraitRoundelOuter: {
    width: 72,
    height: 72,
    borderRadius: tokens.radii.round,
    borderWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.metals.goldHighlight,
    borderLeftColor: tokens.colors.metals.gold,
    borderBottomColor: tokens.colors.metals.bronzeDark,
    borderRightColor: tokens.colors.metals.bronzeDark,
    backgroundColor: tokens.colors.surfaces.wellBase,
    padding: 3,
    ...tokens.elevation.raised1,
  },
  portraitRoundelInner: {
    flex: 1,
    borderRadius: tokens.radii.round,
    backgroundColor: tokens.colors.surfaces.wellDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.metals.bronzeMid70,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...tokens.elevation.inset1,
  },
  portraitImg: {
    width: "100%",
    height: "100%",
  },
  portraitInitials: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.display.fontSize - 2,
    fontWeight: "700",
    color: tokens.colors.text.gold,
    ...tokens.typography.textShadows.onDark,
  },
  levelShield: {
    marginTop: -12,
    backgroundColor: tokens.colors.surfaces.wellBase,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.metals.gold,
    borderTopLeftRadius: tokens.radii.sm,
    borderTopRightRadius: tokens.radii.sm,
    borderBottomLeftRadius: tokens.radii.lg,
    borderBottomRightRadius: tokens.radii.lg,
    paddingHorizontal: tokens.spacing.sm + 2,
    paddingVertical: 1,
    ...tokens.elevation.flat,
  },
  levelShieldText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gold,
    fontVariant: tokens.typography.numericVariant,
  },
  portraitIdentity: {
    flex: 1,
    gap: 2,
  },
  heroName: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  heroSubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  heroPlanMeta: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    color: tokens.colors.text.mutedOnDark,
  },
  statMedallionsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    paddingVertical: tokens.spacing.xs,
  },
  statMedallionItem: {
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
    minWidth: 72,
  },
  statOrb: {
    width: 52,
    height: 52,
    borderRadius: tokens.radii.round,
    backgroundColor: tokens.colors.surfaces.wellBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.metals.gold,
    borderLeftColor: tokens.colors.metals.bronzeMid,
    borderBottomColor: tokens.colors.metals.bronzeDark,
    borderRightColor: tokens.colors.metals.bronzeDark,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.inset1,
  },
  statOrbNumber: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.numeric.fontSize,
    lineHeight: tokens.typography.roles.numeric.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: tokens.typography.numericVariant,
    ...tokens.typography.textShadows.onDark,
  },
  statOrbLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    color: tokens.colors.text.mutedOnDark,
  },
  statDiamondSeparator: {
    width: 6,
    height: 6,
    backgroundColor: tokens.colors.metals.bronzeMid70,
    transform: [{ rotate: "45deg" }],
    marginBottom: tokens.spacing.lg,
  },

  /* Sections directly on parchment */
  section: {
    gap: tokens.spacing.sm,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  sectionTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onParchment,
    ...tokens.typography.textShadows.onParchment,
  },
  sectionMeta: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    color: tokens.colors.text.onParchment,
  },
  statusPlaque: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
    backgroundColor: tokens.colors.surfaces.wellDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.metals.bronzeMid,
    borderRadius: tokens.radii.sm,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 3,
    ...tokens.elevation.inset1,
  },
  statusDiamondDot: {
    width: 6,
    height: 6,
    transform: [{ rotate: "45deg" }],
  },
  statusPlaqueText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "500",
  },

  /* 2. Today's Workout Plaque (Circular Metallic Medallion + Clean Parchment Layout) */
  todayPlaque: {
    gap: tokens.spacing.md,
  },
  todayHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  todayEmblemRing: {
    width: 58,
    height: 58,
    borderRadius: tokens.radii.round,
    borderWidth: tokens.borders.frameStandardWidth,
    backgroundColor: tokens.colors.surfaces.wellBase,
    padding: 3,
    ...tokens.elevation.raised1,
  },
  todayEmblemInner: {
    flex: 1,
    borderRadius: tokens.radii.round,
    backgroundColor: tokens.colors.surfaces.wellDeep,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.inset1,
  },
  todayCopy: {
    flex: 1,
    gap: 2,
  },
  todayDayLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    color: tokens.colors.text.mutedOnParchment,
  },
  todayTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onParchment,
    ...tokens.typography.textShadows.onParchment,
  },
  todaySummary: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    color: tokens.colors.text.onParchment,
  },

  /* 3. Weekly Schedule (Sunday-first Connected Circular Rune Orbs) */
  weekTrackWrap: {
    position: "relative",
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingVertical: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.xs,
  },
  weekRailLine: {
    position: "absolute",
    top: 28,
    left: 20,
    right: 20,
    height: 2,
    backgroundColor: tokens.colors.metals.bronzeDark,
  },
  weekOrbColumn: {
    flex: 1,
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
  },
  weekOrb: {
    width: 38,
    height: 38,
    borderRadius: tokens.radii.round,
    backgroundColor: tokens.colors.surfaces.wellBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.metals.bronzeMid,
    borderLeftColor: tokens.colors.metals.bronzeMid,
    borderBottomColor: tokens.colors.metals.bevelShadow,
    borderRightColor: tokens.colors.metals.bronzeDark,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.raised1,
  },
  weekOrbActive: {
    backgroundColor: tokens.colors.surfaces.wellDeep,
    borderColor: tokens.colors.metals.gold,
    ...tokens.elevation.inset2,
  },
  weekOrbDone: {
    borderColor: tokens.colors.semantic.emerald,
  },
  weekLetter: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnDark,
    ...tokens.typography.textShadows.onDark,
  },
  weekLetterActive: {
    color: tokens.colors.semantic.goldFocus,
  },
  weekMarkerSlot: {
    height: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  weekMarkDone: {
    width: 16,
    height: 16,
    borderRadius: tokens.radii.round,
    backgroundColor: tokens.colors.semantic.emerald,
    borderWidth: 1,
    borderColor: tokens.colors.metals.bevelShadow,
    alignItems: "center",
    justifyContent: "center",
  },
  weekMarkWorkout: {
    width: 8,
    height: 8,
    backgroundColor: tokens.colors.surfaces.wellBase,
    borderWidth: 1,
    borderColor: tokens.colors.metals.gold,
    transform: [{ rotate: "45deg" }],
  },
  weekMarkRest: {
    width: 6,
    height: 2,
    backgroundColor: tokens.colors.metals.bronzeDark,
  },

  /* 4. Your Workout Plans (Circular Portrait Roundels + Open Beveled Plaques) */
  searchWell: {
    minHeight: tokens.spacing.tapTargetMin,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs,
  },
  searchWellFocused: {
    borderColor: tokens.colors.metals.gold,
    boxShadow: `inset 0px 2px 4px rgba(0, 0, 0, 0.65), 0px 0px 0px 1px ${tokens.colors.semantic.goldFocus40}`,
  },
  searchInput: {
    flex: 1,
    minHeight: 40,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    color: tokens.colors.text.onDark,
  },
  clearSearchBtn: {
    minWidth: 36,
    minHeight: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  shopListFrame: {
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.metals.bevelShadow,
    borderRadius: tokens.radii.md,
    backgroundColor: tokens.colors.surfaces.wellDeep,
    overflow: "hidden",
    ...tokens.elevation.flat,
  },
  shopRow: {
    position: "relative",
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.md,
    backgroundColor: tokens.colors.surfaces.parchmentBase,
  },
  shopRowTopHighlight: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: tokens.colors.metals.goldHighlight40,
  },
  shopRowPressed: {
    backgroundColor: tokens.colors.surfaces.parchmentDark,
    transform: [{ translateY: 1 }],
  },
  shopRowFocused: {
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.metals.gold,
  },
  shopRowSeam: {
    height: 2,
    backgroundColor: tokens.colors.metals.bevelShadow,
  },
  rowRoundel: {
    width: 48,
    height: 48,
    borderRadius: tokens.radii.round,
    backgroundColor: tokens.colors.surfaces.wellDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.metals.bronzeMid,
    borderLeftColor: tokens.colors.metals.bronzeMid,
    borderBottomColor: tokens.colors.metals.bevelShadow,
    borderRightColor: tokens.colors.metals.bronzeDark,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...tokens.elevation.inset1,
  },
  rowRoundelActive: {
    borderTopColor: tokens.colors.metals.goldHighlight,
    borderLeftColor: tokens.colors.metals.gold,
    borderBottomColor: tokens.colors.metals.bronzeDark,
    borderRightColor: tokens.colors.metals.bronzeDark,
  },
  rowAvatarImg: {
    width: "100%",
    height: "100%",
  },
  rowCrestText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.gold,
    ...tokens.typography.textShadows.onDark,
  },
  rowCopy: {
    flex: 1,
    gap: 3,
  },
  rowTitleLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    flexWrap: "wrap",
  },
  rowTitle: {
    flexShrink: 1,
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onParchment,
    ...tokens.typography.textShadows.onParchment,
  },
  rowLevelShield: {
    backgroundColor: tokens.colors.surfaces.wellDeep,
    borderTopLeftRadius: tokens.radii.sm,
    borderTopRightRadius: tokens.radii.sm,
    borderBottomLeftRadius: tokens.radii.lg,
    borderBottomRightRadius: tokens.radii.lg,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.metals.bronzeMid,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 1,
  },
  rowLevelText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gold,
    fontVariant: tokens.typography.numericVariant,
  },
  rowActivePlaque: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs,
    backgroundColor: tokens.colors.surfaces.wellDeep,
    borderRadius: tokens.radii.sm,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.semantic.emerald,
    paddingHorizontal: tokens.spacing.xs + 2,
    paddingVertical: 1,
  },
  rowActiveDot: {
    width: 5,
    height: 5,
    backgroundColor: tokens.colors.semantic.emeraldLight,
    transform: [{ rotate: "45deg" }],
  },
  rowActiveText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "500",
    color: tokens.colors.semantic.emeraldLight,
  },
  rowSubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    color: tokens.colors.text.onParchment,
  },
  emptySearchBox: {
    paddingVertical: tokens.spacing.lg,
    paddingHorizontal: tokens.spacing.md,
    alignItems: "center",
    backgroundColor: tokens.colors.surfaces.parchmentBase,
  },
  emptySearchText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    color: tokens.colors.text.onParchment,
  },

  /* Confirmation Modal */
  confirmOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: tokens.spacing.lg,
  },
  confirmBackdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(18, 14, 10, 0.78)",
  },
  confirmCardWrap: {
    width: "100%",
    maxWidth: 380,
  },
  confirmCard: {
    backgroundColor: tokens.colors.surfaces.wellRaised,
    borderRadius: tokens.radii.lg,
    borderWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.metals.gold,
    borderLeftColor: tokens.colors.metals.gold,
    borderBottomColor: tokens.colors.metals.bevelShadow,
    borderRightColor: tokens.colors.metals.bronzeDark,
    padding: tokens.spacing.xl,
    gap: tokens.spacing.md,
    ...tokens.elevation.raised2,
  },
  confirmTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  confirmMessage: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    color: tokens.colors.text.mutedOnDark,
  },
  confirmActions: {
    flexDirection: "row",
    gap: tokens.spacing.md,
    marginTop: tokens.spacing.sm,
  },
  confirmBtnHalf: {
    flex: 1,
  },
});
