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
import { HudActionButton, OakButton } from "../../components/graal/GraalControls";
import { GraalXpBar } from "../../components/graal/GraalHudElements";
import {
  CobblePanel,
  GraalDivider,
  HudTrough,
} from "../../components/graal/GraalSurfaces";
import {
  PixelGralat,
  PixelIcon,
  PixelStarGlint,
  PixelYinYangOrb,
} from "../../components/graal/PixelArt";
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
    const easeOut = Easing.out(Easing.cubic);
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
      {/* Top 16-bit Meadow Header Band with Stepped Oak Cliff Rim */}
      <View style={styles.topHeaderBar}>
        <HudActionButton
          size={48}
          tone="dark"
          onPress={() => router.push("/(tabs)/profile")}
          accessibilityRole="button"
          accessibilityLabel="Open profile"
        >
          {user?.profileImage ? (
            <Image source={{ uri: user.profileImage }} style={styles.userAvatarImg} />
          ) : (
            <Text style={[styles.userAvatarInitials, tokens.typography.crispPixelText]}>
              {getInitials(user?.name)}
            </Text>
          )}
        </HudActionButton>

        {/* Graal Online Classic Title Crest Lockup */}
        <View style={styles.titleCrestWrap}>
          <View style={styles.titleMainRow}>
            <Text style={styles.userName} numberOfLines={1}>
              {formatGreetingName(user?.name)}
            </Text>
            <View style={styles.titleGlint}>
              <PixelStarGlint pixelSize={2} />
            </View>
          </View>
          <View style={styles.titleRuleRow}>
            <View style={styles.titleRuleLine} />
            <Text style={styles.welcomeLabel} numberOfLines={1}>
              Welcome back
            </Text>
            <View style={styles.titleRuleLine} />
          </View>
        </View>

        <HudActionButton
          size={48}
          tone="red"
          onPress={() => router.push("/create-user-plan")}
          accessibilityRole="button"
          accessibilityLabel="Create a new workout plan"
        >
          <PixelIcon name="plus" color={tokens.colors.text.onDark} pixelSize={2} />
        </HudActionButton>
      </View>

      {/* Stepped pixel cliff trim under top bar (echoes top cliff wall in Graal screenshot) */}
      <View style={styles.cliffTrimBar}>
        <View style={styles.cliffTrimTop} />
        <View style={styles.cliffTrimMid} />
        <View style={styles.cliffTrimBottom} />
      </View>

      {/* Main 16-bit Overworld Meadow Backdrop */}
      <ScrollView
        style={styles.overworldScroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadLobby(true)}
            tintColor={tokens.colors.semantic.gralatGold}
          />
        }
      >
        {loadError ? (
          <CobblePanel style={styles.errorPanel} elevated={false}>
            <View style={styles.errorAccent} />
            <View style={styles.errorBody}>
              <Text style={styles.errorText}>{loadError}</Text>
              <OakButton
                label="Retry"
                variant="secondary"
                onPress={() => void loadLobby()}
                style={styles.retryButton}
              />
            </View>
          </CobblePanel>
        ) : null}

        {loading && !refreshing ? (
          <HudTrough style={styles.loadingWell} deep>
            <ActivityIndicator size="large" color={tokens.colors.semantic.gralatGold} />
            <Text style={styles.loadingLabel}>Loading your training plans...</Text>
          </HudTrough>
        ) : !featuredItem ? (
          <CobblePanel style={styles.emptyPanel}>
            <View style={styles.emptySpriteFrame}>
              <PixelGralat color="gold" pixelSize={3} />
            </View>
            <Text style={[styles.emptyTitle, tokens.typography.crispPixelText]}>
              No workout plans yet
            </Text>
            <Text style={styles.emptySubtitle}>
              Create your first training character and choose a weekly split to start logging
              workouts and earning experience.
            </Text>
            <OakButton
              label="Create your first plan"
              variant="primary"
              onPress={() => router.push("/create-user-plan")}
              style={styles.fullWidthBtn}
            />
          </CobblePanel>
        ) : (
          <>
            {/* 1. Hero Character Pixel HUD Vault */}
            <HudTrough style={styles.heroVault} deep>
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
                  pressed && styles.heroPressed,
                  isHeroFocused && styles.focusRing,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
              >
                <View style={styles.portraitCluster}>
                  <View style={styles.portraitPixelFrame}>
                    {featuredItem.character.image_url ? (
                      <Image
                        source={{ uri: featuredItem.character.image_url }}
                        style={styles.portraitImg}
                      />
                    ) : (
                      <Text
                        style={[styles.portraitInitials, tokens.typography.crispPixelText]}
                      >
                        {getInitials(featuredItem.character.name)}
                      </Text>
                    )}
                  </View>

                  {/* Iconic Graal crimson A/S/D-style Pixel Level Plate */}
                  <View style={styles.levelBadge}>
                    <Text style={[styles.levelBadgeText, tokens.typography.crispPixelText]}>
                      Lv.{featuredItem.progression.level}
                    </Text>
                  </View>
                </View>

                <View style={styles.heroIdentity}>
                  <Text
                    style={[styles.heroName, tokens.typography.crispPixelText]}
                    numberOfLines={1}
                  >
                    {featuredItem.character.name}
                  </Text>
                  <Text style={styles.heroRank} numberOfLines={1}>
                    {featuredItem.progression.title}
                  </Text>
                  <Text style={styles.heroPlanMeta} numberOfLines={1}>
                    {featuredItem.activePlan
                      ? featuredItem.activePlan.name
                      : "No plan assigned"}
                  </Text>
                </View>

                <PixelIcon
                  name="chevron"
                  color={tokens.colors.semantic.gralatGold}
                  pixelSize={2}
                />
              </Pressable>

              {/* 3 Authentic 16-bit Pixel Sprite Stat Counters */}
              <View style={styles.statChipsRow}>
                <View style={styles.statChip}>
                  <View style={styles.statChipTop}>
                    <PixelYinYangOrb tone="heart" pixelSize={2} />
                    <Text style={[styles.statChipNum, tokens.typography.crispPixelText]}>
                      {featuredItem.progress?.currentStreak ?? 0}
                    </Text>
                  </View>
                  <Text style={styles.statChipLabel}>Streak</Text>
                </View>

                <View style={styles.statChip}>
                  <View style={styles.statChipTop}>
                    <PixelGralat color="blue" pixelSize={2} />
                    <Text style={[styles.statChipNum, tokens.typography.crispPixelText]}>
                      {featuredItem.progress?.totalWorkouts ?? 0}
                    </Text>
                  </View>
                  <Text style={styles.statChipLabel}>Workouts</Text>
                </View>

                <View style={styles.statChip}>
                  <View style={styles.statChipTop}>
                    <PixelGralat color="black" pixelSize={2} />
                    <Text style={[styles.statChipNum, tokens.typography.crispPixelText]}>
                      {featuredItem.progress?.totalSets ?? 0}
                    </Text>
                  </View>
                  <Text style={styles.statChipLabel}>Sets</Text>
                </View>
              </View>

              {/* Signature Moment: 16-Segment Pixel XP Bar (scales Green -> Blue -> Yellow -> Red -> Black -> Rainbow) */}
              <GraalXpBar
                level={featuredItem.progression.level}
                label={`Level ${featuredItem.progression.level} experience`}
                valueLabel={`${featuredItem.progression.xpIntoLevel} / ${featuredItem.progression.xpForNextLevel} XP`}
                progress={featuredItem.progression.levelProgress}
              />
            </HudTrough>

            <GraalDivider gem />

            {/* 2. Today's Workout on Stepped Town Cobblestone Panel */}
            {(() => {
              const todayWorkout = getTodayWorkoutConfig(featuredItem);
              const gemColor: "red" | "gold" | "blue" =
                todayWorkout.state === "complete"
                  ? "red"
                  : todayWorkout.state === "in_progress" || todayWorkout.state === "available"
                    ? "gold"
                    : "blue";

              const statusTextColor =
                todayWorkout.state === "complete"
                  ? tokens.colors.semantic.heartRedLight
                  : todayWorkout.state === "in_progress" || todayWorkout.state === "available"
                    ? tokens.colors.text.gralatGold
                    : tokens.colors.semantic.pondBlueLight;

              const spriteIcon =
                todayWorkout.state === "complete"
                  ? "trophy"
                  : todayWorkout.state === "rest"
                    ? "moon"
                    : "sword";

              const ctaIcon =
                todayWorkout.state === "complete"
                  ? "trophy"
                  : todayWorkout.state === "rest"
                    ? "calendar"
                    : "play";

              return (
                <View style={styles.section}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={[styles.sectionTitle, tokens.typography.crispPixelText]}>
                      Today&apos;s workout
                    </Text>
                    <View style={styles.statusChip}>
                      <PixelGralat color={gemColor} pixelSize={2} />
                      <Text style={[styles.statusChipText, { color: statusTextColor }]}>
                        {todayWorkout.statusLabel}
                      </Text>
                    </View>
                  </View>

                  <CobblePanel style={styles.todayCard}>
                    <View style={styles.todayTopRow}>
                      <View style={styles.todayPixelEmblem}>
                        <PixelIcon
                          name={spriteIcon}
                          color={statusTextColor}
                          accentColor={tokens.colors.semantic.gralatGold}
                          pixelSize={3}
                        />
                      </View>

                      <View style={styles.todayCopy}>
                        <Text style={styles.todayDayLabel}>{todayName}</Text>
                        <Text
                          style={[styles.todayTitle, tokens.typography.crispPixelText]}
                          numberOfLines={2}
                        >
                          {todayWorkout.title}
                        </Text>
                        <Text style={styles.todaySummary}>{todayWorkout.summary}</Text>
                      </View>
                    </View>

                    <OakButton
                      label={todayWorkout.actionLabel}
                      variant="primary"
                      onPress={todayWorkout.onActionPress}
                      leftIcon={
                        <PixelIcon
                          name={ctaIcon}
                          color={tokens.colors.text.onLight}
                          accentColor={tokens.colors.semantic.gralatGold}
                          pixelSize={2}
                        />
                      }
                      style={styles.fullWidthBtn}
                    />
                  </CobblePanel>
                </View>
              );
            })()}

            {/* 3. Sunday-First Weekly Schedule with True 12x12 Pixel Yin-Yang Heart Orbs */}
            {(() => {
              const dayByIndex = new Map(
                featuredItem.weeklyDays.map((d) => [d.day_of_week, d])
              );

              return (
                <View style={styles.section}>
                  <View style={styles.sectionHeaderRow}>
                    <Text style={[styles.sectionTitle, tokens.typography.crispPixelText]}>
                      Weekly schedule
                    </Text>
                    <Text style={styles.sectionMeta}>
                      {featuredItem.character.training_days} days per week
                    </Text>
                  </View>

                  <View style={styles.weekTrackWrap}>
                    <View style={styles.weekRail} />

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
                          style={styles.weekOrbCol}
                        >
                          <View
                            style={[
                              styles.weekDayTile,
                              isTodayCell && styles.weekDayTileToday,
                              isDoneToday && styles.weekDayTileDone,
                            ]}
                          >
                            <Text
                              style={[
                                styles.weekLetter,
                                tokens.typography.crispPixelText,
                                isTodayCell && styles.weekLetterToday,
                              ]}
                            >
                              {short}
                            </Text>
                          </View>

                          <View style={styles.weekOrbStatusWrap}>
                            {isDoneToday ? (
                              <PixelYinYangOrb tone="completed" pixelSize={2} />
                            ) : isWorkoutDay ? (
                              <PixelYinYangOrb tone="heart" pixelSize={2} />
                            ) : (
                              <PixelYinYangOrb tone="empty" pixelSize={2} />
                            )}
                          </View>
                        </View>
                      );
                    })}
                  </View>
                </View>
              );
            })()}

            <GraalDivider gem />

            {/* 4. Your Workout Plans on Stepped Town Cobblestone */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, tokens.typography.crispPixelText]}>
                  Your workout plans
                </Text>
                <Text style={styles.sectionMeta}>Hold a row to remove</Text>
              </View>

              <HudTrough
                style={[
                  styles.searchWell,
                  isSearchFocused && styles.searchWellFocused,
                ]}
                deep
              >
                <PixelIcon
                  name="search"
                  color={
                    isSearchFocused
                      ? tokens.colors.semantic.gralatGold
                      : tokens.colors.text.mutedOnDark
                  }
                  pixelSize={2}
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
                    <PixelIcon
                      name="close"
                      color={tokens.colors.text.mutedOnDark}
                      pixelSize={2}
                    />
                  </Pressable>
                ) : null}
              </HudTrough>

              <CobblePanel style={styles.plansListCard}>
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
                          styles.planRow,
                          pressed && styles.planRowPressed,
                          isFocused && styles.planRowFocused,
                          Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                        ]}
                      >
                        <View
                          style={[
                            styles.rowPixelFrame,
                            isFeatured && styles.rowPixelFrameActive,
                          ]}
                        >
                          {item.character.image_url ? (
                            <Image
                              source={{ uri: item.character.image_url }}
                              style={styles.rowAvatarImg}
                            />
                          ) : (
                            <Text
                              style={[styles.rowInitials, tokens.typography.crispPixelText]}
                            >
                              {getInitials(item.character.name)}
                            </Text>
                          )}
                        </View>

                        <View style={styles.rowCopy}>
                          <View style={styles.rowTitleLine}>
                            <Text
                              style={[styles.rowTitle, tokens.typography.crispPixelText]}
                              numberOfLines={1}
                            >
                              {item.character.name}
                            </Text>
                            <View style={styles.rowLevelBadge}>
                              <Text
                                style={[
                                  styles.rowLevelText,
                                  tokens.typography.crispPixelText,
                                ]}
                              >
                                Lv.{item.progression.level}
                              </Text>
                            </View>
                            {isFeatured ? (
                              <View style={styles.rowActiveChip}>
                                <PixelGralat color="green" pixelSize={1} />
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

                        <PixelIcon
                          name="chevron"
                          color={tokens.colors.text.onLight}
                          pixelSize={2}
                        />
                      </Pressable>

                      {!isLast ? <View style={styles.planRowSeam} /> : null}
                    </View>
                  );
                })}

                {searchQuery.trim().length > 0 && filteredItems.length === 0 ? (
                  <View style={styles.emptySearchBox}>
                    <Text style={styles.rowSubtitle}>
                      No plans match &quot;{searchQuery.trim()}&quot;.
                    </Text>
                  </View>
                ) : null}
              </CobblePanel>

              <OakButton
                label="Create a new workout plan"
                variant="secondary"
                onPress={() => router.push("/create-user-plan")}
                leftIcon={
                  <PixelIcon
                    name="plus"
                    color={tokens.colors.semantic.gralatGold}
                    pixelSize={2}
                  />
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
          <OakButton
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
                <View style={styles.confirmTopBevel} />
                <Text style={[styles.confirmTitle, tokens.typography.crispPixelText]}>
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
                  <OakButton
                    label="Cancel"
                    variant="secondary"
                    disabled={isStartingWorkout}
                    onPress={() => setPendingStartItem(null)}
                    style={styles.confirmBtnHalf}
                  />
                  <OakButton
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
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.meadowBase,
  },
  topHeaderBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm + 2,
    backgroundColor: tokens.colors.surfaces.meadowBase,
  },
  cliffTrimBar: {
    width: "100%",
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  cliffTrimTop: {
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakLight,
  },
  cliffTrimMid: {
    height: 4,
    backgroundColor: tokens.colors.surfaces.oakBase,
  },
  cliffTrimBottom: {
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakDark,
  },
  titleCrestWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: tokens.spacing.xs,
    gap: 1,
  },
  titleMainRow: {
    position: "relative",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: tokens.spacing.sm,
  },
  titleGlint: {
    position: "absolute",
    top: -4,
    right: -4,
  },
  titleRuleRow: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.sm,
  },
  titleRuleLine: {
    flex: 1,
    height: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  welcomeLabel: {
    fontFamily: Platform.select({
      web: "'Cinzel', Georgia, serif",
      ios: "Georgia",
      android: "serif",
      default: "serif",
    }),
    fontSize: 13,
    lineHeight: 16,
    fontWeight: "700",
    letterSpacing: 1.2,
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  userName: {
    fontFamily: Platform.select({
      web: "'Cinzel Decorative', 'Cinzel', Georgia, serif",
      ios: "Georgia",
      android: "serif",
      default: "serif",
    }),
    fontSize: 24,
    lineHeight: 28,
    fontWeight: "700",
    letterSpacing: 1,
    color: tokens.colors.semantic.gralatGold,
    ...(Platform.OS === "web"
      ? ({
          textShadow:
            "-1.5px -1.5px 0 #1A120B, 1.5px -1.5px 0 #1A120B, -1.5px 1.5px 0 #1A120B, 1.5px 1.5px 0 #1A120B, 0px 3px 0 #1A120B",
        } as object)
      : tokens.typography.textShadows.onDark),
  },
  userAvatarImg: {
    width: "100%",
    height: "100%",
  },
  userAvatarInitials: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    ...tokens.typography.textShadows.onDark,
  },
  overworldScroll: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: tokens.spacing.lg,
    paddingTop: tokens.spacing.lg,
    paddingBottom: tokens.spacing.xxl,
    gap: tokens.spacing.lg,
  },
  errorPanel: {
    flexDirection: "row",
    padding: 0,
  },
  errorAccent: {
    width: 6,
    backgroundColor: tokens.colors.semantic.heartRed,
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
    color: tokens.colors.text.onLight,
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
  emptySpriteFrame: {
    width: 64,
    height: 64,
    borderRadius: tokens.radii.pixel,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.flat,
  },
  emptyTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    textAlign: "center",
    ...tokens.typography.textShadows.onLight,
  },
  emptySubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    color: tokens.colors.text.mutedOnLight,
    textAlign: "center",
  },
  fullWidthBtn: {
    width: "100%",
  },

  /* 1. Hero Character Pixel HUD Vault */
  heroVault: {
    padding: tokens.spacing.lg,
    gap: tokens.spacing.md,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs,
  },
  heroPressed: {
    opacity: 0.85,
    transform: [{ translateY: 2 }],
  },
  focusRing: {
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  portraitCluster: {
    alignItems: "center",
    justifyContent: "center",
  },
  portraitPixelFrame: {
    width: 64,
    height: 64,
    borderRadius: tokens.radii.pixel,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.semantic.gralatGold,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...tokens.elevation.flat,
  },
  portraitImg: {
    width: "100%",
    height: "100%",
  },
  portraitInitials: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.display.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    ...tokens.typography.textShadows.onDark,
  },
  levelBadge: {
    marginTop: -10,
    backgroundColor: tokens.colors.semantic.heartRed,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 1,
    ...tokens.elevation.flat,
  },
  levelBadgeText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: tokens.typography.numericVariant,
    ...tokens.typography.textShadows.onDark,
  },
  heroIdentity: {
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
  heroRank: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    fontWeight: "600",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  heroPlanMeta: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    color: tokens.colors.text.mutedOnDark,
  },
  statChipsRow: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
  },
  statChip: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderTopColor: tokens.colors.hardware.trimOak,
    borderRadius: tokens.radii.pixel,
    paddingVertical: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.xs,
    alignItems: "center",
    gap: 4,
    ...tokens.elevation.flat,
  },
  statChipTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
  },
  statChipNum: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.numeric.fontSize,
    lineHeight: tokens.typography.roles.numeric.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: tokens.typography.numericVariant,
    ...tokens.typography.textShadows.onDark,
  },
  statChipLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    color: tokens.colors.text.mutedOnDark,
  },

  /* Sections on Overworld Meadow Backdrop */
  section: {
    gap: tokens.spacing.sm + 2,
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
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  sectionMeta: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnDark,
    ...tokens.typography.textShadows.onDark,
  },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 3,
    ...tokens.elevation.flat,
  },
  statusChipText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: 18,
    fontWeight: "600",
  },

  /* 2. Today's Workout on Cobble Panel */
  todayCard: {
    gap: tokens.spacing.md,
  },
  todayTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  todayPixelEmblem: {
    width: 56,
    height: 56,
    borderRadius: tokens.radii.pixel,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderTopColor: tokens.colors.hardware.trimOak,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.flat,
  },
  todayCopy: {
    flex: 1,
    gap: 2,
  },
  todayDayLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  todayTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    ...tokens.typography.textShadows.onLight,
  },
  todaySummary: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    color: tokens.colors.text.onLight,
  },

  /* 3. Sunday-First Weekly Schedule with 12x12 Pixel Yin-Yang Heart Orbs */
  weekTrackWrap: {
    position: "relative",
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    paddingVertical: tokens.spacing.xs,
  },
  weekRail: {
    position: "absolute",
    top: 20,
    left: 20,
    right: 20,
    height: 6,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  weekOrbCol: {
    flex: 1,
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
  },
  weekDayTile: {
    width: 36,
    height: 36,
    borderRadius: tokens.radii.pixel,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderTopColor: tokens.colors.hardware.trimOak,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.flat,
  },
  weekDayTileToday: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGold,
    borderTopColor: tokens.colors.semantic.gralatGoldLight,
    ...tokens.elevation.inset2,
  },
  weekDayTileDone: {
    borderColor: tokens.colors.semantic.gralatGreenLight,
  },
  weekLetter: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  weekLetterToday: {
    color: tokens.colors.text.gralatGold,
  },
  weekOrbStatusWrap: {
    height: 26,
    alignItems: "center",
    justifyContent: "center",
  },

  /* 4. Your Workout Plans on Cobble Panel */
  searchWell: {
    minHeight: tokens.spacing.tapTargetMin,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs,
  },
  searchWellFocused: {
    borderColor: tokens.colors.semantic.gralatGold,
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
  plansListCard: {
    padding: 0,
  },
  planRow: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.md,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.md,
  },
  planRowPressed: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    transform: [{ translateY: 2 }],
  },
  planRowFocused: {
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  planRowSeam: {
    height: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  rowPixelFrame: {
    width: 48,
    height: 48,
    borderRadius: tokens.radii.pixel,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    ...tokens.elevation.flat,
  },
  rowPixelFrameActive: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  rowAvatarImg: {
    width: "100%",
    height: "100%",
  },
  rowInitials: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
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
    color: tokens.colors.text.onLight,
    ...tokens.typography.textShadows.onLight,
  },
  rowLevelBadge: {
    backgroundColor: tokens.colors.semantic.heartRed,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.xs + 2,
    paddingVertical: 1,
  },
  rowLevelText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: tokens.typography.numericVariant,
    ...tokens.typography.textShadows.onDark,
  },
  rowActiveChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.xs + 2,
    paddingVertical: 1,
  },
  rowActiveText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: 17,
    fontWeight: "600",
    color: tokens.colors.semantic.gralatGreenLight,
  },
  rowSubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    color: tokens.colors.text.mutedOnLight,
  },
  emptySearchBox: {
    paddingVertical: tokens.spacing.lg,
    paddingHorizontal: tokens.spacing.md,
    alignItems: "center",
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
    backgroundColor: "rgba(22, 18, 14, 0.80)",
  },
  confirmCardWrap: {
    width: "100%",
    maxWidth: 380,
  },
  confirmCard: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderRadius: tokens.radii.pixel,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.xl,
    gap: tokens.spacing.md,
    overflow: "hidden",
    ...tokens.elevation.raised2,
  },
  confirmTopBevel: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakBase,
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
