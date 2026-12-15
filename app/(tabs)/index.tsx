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

import BottomSheetComponent from "../../components/BottomSheet";
import { TactilePressable } from "../../components/TactilePressable";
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
  createActiveWorkoutSession,
  fetchCharacterProgressData,
  fetchLatestCompletedSessionToday,
  fetchOpenWorkoutSession,
  LatestCompletedSessionSummary,
} from "../../lib/supabase/workout_sessions";
import { useAuth } from "../../src/context/AuthContext";
import { computeCharacterProgression } from "../../src/modules/rpg/progression";
import { theme } from "../../src/theme/theme";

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
// Display week starting Monday -> Sunday
const WEEK_STRIP_DAYS: { dayIndex: number; short: string }[] = [
  { dayIndex: 1, short: "M" },
  { dayIndex: 2, short: "T" },
  { dayIndex: 3, short: "W" },
  { dayIndex: 4, short: "T" },
  { dayIndex: 5, short: "F" },
  { dayIndex: 6, short: "S" },
  { dayIndex: 0, short: "S" },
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
  level: number;
  rankTitle: string;
}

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
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [pendingStartItem, setPendingStartItem] = useState<CharacterLobbyItem | null>(null);
  const [isStartingWorkout, setIsStartingWorkout] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const reduceMotion = useReducedMotion();
  const modalScale = useSharedValue(0.95);
  const modalOpacity = useSharedValue(0);

  useEffect(() => {
    const easeOut = Easing.bezier(0.23, 1, 0.32, 1);
    if (pendingStartItem !== null) {
      modalScale.value = reduceMotion ? 1 : 0.95;
      modalOpacity.value = 0;
      modalScale.value = withTiming(1, { duration: 190, easing: easeOut });
      modalOpacity.value = withTiming(1, { duration: 170, easing: easeOut });
    } else {
      modalScale.value = 0.95;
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
              level: progression.level,
              rankTitle: progression.title,
            };
          })
        );

        setItems(enriched);
      } catch {
        showAlert("Error", "Failed to load your workout lobby.");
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
      showAlert("Error", "Failed to delete the character, try again!");
    }
  };

  const handleConfirmStartToday = async () => {
    const routine = pendingStartItem?.todayRoutine?.routine;
    if (!pendingStartItem || !routine || isStartingWorkout) {
      return;
    }

    const routineLabel = pendingStartItem.todayRoutine?.variantName
      ? `${routine.name} · ${pendingStartItem.todayRoutine.variantName}`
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

  const getFeaturedStatus = (item: CharacterLobbyItem) => {
    if (item.openSession) {
      return {
        label: "In progress",
        badgeTone: "amber" as const,
        subtitle: `${todayName} · ${item.openSession.routine_name_snapshot}`,
        ctaTitle: "Resume Workout",
        ctaSubtitle: item.openSession.routine_name_snapshot,
        ctaIcon: "play" as const,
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
        label: "Needs plan",
        badgeTone: "amber" as const,
        subtitle: `${item.character.training_days} days/week · No workout plan yet`,
        ctaTitle: "Choose a Split",
        ctaSubtitle: "Pick a template or build from scratch",
        ctaIcon: "add" as const,
        onActionPress: () =>
          router.push({
            pathname: "/characters/create_workout_plan",
            params: { characterId: item.character.id },
          }),
      };
    }

    if (item.completedToday) {
      return {
        label: "Completed",
        badgeTone: "green" as const,
        subtitle: `${todayName} · ${item.completedToday.routine_name_snapshot} (${item.completedToday.total_sets} sets)`,
        ctaTitle: "View Progress & PRs",
        ctaSubtitle: "Check your lifts and personal records",
        ctaIcon: "trending-up" as const,
        onActionPress: () =>
          router.push({
            pathname: "/characters/[id]/progress",
            params: { id: item.character.id },
          }),
      };
    }

    if (item.todayRoutine?.routine && !item.todayRoutine.isRestDay) {
      const routineLabel = item.todayRoutine.variantName
        ? `${item.todayRoutine.routine.name} · ${item.todayRoutine.variantName}`
        : item.todayRoutine.routine.name;
      const exerciseCount = item.todayRoutine.routine.planned_exercises?.length ?? 0;
      return {
        label: "Today's workout",
        badgeTone: "teal" as const,
        subtitle: `${todayName} · ${routineLabel}`,
        ctaTitle: `Start "${routineLabel}"`,
        ctaSubtitle: `${exerciseCount} exercise${exerciseCount === 1 ? "" : "s"} planned`,
        ctaIcon: "play" as const,
        onActionPress: () => setPendingStartItem(item),
      };
    }

    return {
      label: "Rest day",
      badgeTone: "neutral" as const,
      subtitle: `${todayName} · Scheduled recovery`,
      ctaTitle: "Manage Workout Plan",
      ctaSubtitle: "Adjust routines, variants, or schedule",
      ctaIcon: "calendar-outline" as const,
      onActionPress: () =>
        router.push({
          pathname: "/characters/[id]/plan",
          params: { id: item.character.id },
        }),
    };
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => void loadLobby(true)}
            tintColor="#0f766e"
          />
        }
      >
        {/* Top Greeting Header */}
        <View style={styles.topHeader}>
          <TactilePressable
            style={styles.userGreeting}
            pressedScale={0.98}
            onPress={() => router.push("/(tabs)/profile")}
          >
            {user?.profileImage ? (
              <Image source={{ uri: user.profileImage }} style={styles.userAvatar} />
            ) : (
              <View style={styles.userAvatarFallback}>
                <Text style={styles.userAvatarInitials}>{getInitials(user?.name)}</Text>
              </View>
            )}
            <View>
              <Text style={styles.welcomeLabel}>Welcome back,</Text>
              <Text style={styles.userName}>{formatGreetingName(user?.name)}</Text>
            </View>
          </TactilePressable>

          <View style={styles.headerIcons}>
            <TactilePressable
              style={styles.iconCircleButton}
              pressedScale={0.94}
              onPress={() => router.push("/create-user-plan")}
              accessibilityRole="button"
              accessibilityLabel="Create new character and plan"
            >
              <Ionicons name="add" size={22} color="#172033" />
            </TactilePressable>
          </View>
        </View>

        {loading && !refreshing ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#0f766e" />
          </View>
        ) : (
          <>
            {/* Section 1: Active Training Hero Card */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Active training</Text>

              {!featuredItem ? (
                <TactilePressable
                  style={styles.heroCard}
                  pressedScale={0.985}
                  onPress={() => router.push("/create-user-plan")}
                >
                  <View style={styles.heroTopRow}>
                    <Text style={styles.heroTitle}>Get started</Text>
                    <View style={styles.heroBadgeTeal}>
                      <Text style={styles.heroBadgeTealText}>New</Text>
                    </View>
                  </View>
                  <Text style={styles.heroSubtitle}>
                    Create your first training character and choose a starter split.
                  </Text>
                  <View style={styles.heroPrimaryCta}>
                    <Ionicons name="add-circle" size={20} color="#0b2421" />
                    <Text style={styles.heroPrimaryCtaTitle}>Create a Character</Text>
                  </View>
                </TactilePressable>
              ) : (() => {
                const status = getFeaturedStatus(featuredItem);
                const dayByIndex = new Map(
                  featuredItem.weeklyDays.map((d) => [d.day_of_week, d])
                );

                return (
                  <View style={styles.heroCard}>
                    {/* Hero Header */}
                    <View style={styles.heroTopRow}>
                      <View style={styles.heroTitleWrap}>
                        <Text style={styles.heroTitle} numberOfLines={1}>
                          {featuredItem.activePlan?.name ?? featuredItem.character.name}
                        </Text>
                        <Text style={styles.heroSubtitle} numberOfLines={1}>
                          {status.subtitle}
                        </Text>
                      </View>
                      <View
                        style={[
                          styles.heroBadge,
                          status.badgeTone === "amber"
                            ? styles.heroBadgeAmber
                            : status.badgeTone === "green"
                              ? styles.heroBadgeGreen
                              : status.badgeTone === "neutral"
                                ? styles.heroBadgeNeutral
                                : styles.heroBadgeTeal,
                        ]}
                      >
                        <Text
                          style={[
                            styles.heroBadgeText,
                            status.badgeTone === "amber"
                              ? styles.heroBadgeAmberText
                              : status.badgeTone === "green"
                                ? styles.heroBadgeGreenText
                                : status.badgeTone === "neutral"
                                  ? styles.heroBadgeNeutralText
                                  : styles.heroBadgeTealText,
                          ]}
                        >
                          {status.label}
                        </Text>
                      </View>
                    </View>

                    {/* 7-Day Weekly Rhythm Strip */}
                    <View style={styles.weekStrip}>
                      {WEEK_STRIP_DAYS.map(({ dayIndex, short }) => {
                        const slot = dayByIndex.get(dayIndex);
                        const isTodayCell = dayIndex === todayDayIndex;
                        const isWorkoutDay = Boolean(slot && !slot.is_rest_day && slot.routine_id);
                        const isDoneToday = isTodayCell && featuredItem.completedToday !== null;

                        return (
                          <View
                            key={dayIndex}
                            style={[
                              styles.weekDayCell,
                              isTodayCell && styles.weekDayCellToday,
                            ]}
                          >
                            <Text
                              style={[
                                styles.weekDayLetter,
                                isTodayCell && styles.weekDayLetterToday,
                              ]}
                            >
                              {short}
                            </Text>
                            <View
                              style={[
                                styles.weekDayDot,
                                isDoneToday
                                  ? styles.weekDayDotDone
                                  : isWorkoutDay
                                    ? isTodayCell
                                      ? styles.weekDayDotTodayActive
                                      : styles.weekDayDotScheduled
                                    : styles.weekDayDotRest,
                              ]}
                            >
                              {isDoneToday ? (
                                <Ionicons name="checkmark" size={10} color="#0b2421" />
                              ) : null}
                            </View>
                          </View>
                        );
                      })}
                    </View>

                    {/* Current Character Row inside Hero */}
                    <TactilePressable
                      style={styles.heroCharacterRow}
                      pressedScale={0.985}
                      onPress={() =>
                        router.push({
                          pathname: "/characters/[id]",
                          params: { id: featuredItem.character.id },
                        })
                      }
                      onLongPress={() => setSelectedCharacter(featuredItem.character)}
                      delayLongPress={500}
                    >
                      {featuredItem.character.image_url ? (
                        <Image
                          source={{ uri: featuredItem.character.image_url }}
                          style={styles.heroCharAvatar}
                        />
                      ) : (
                        <View style={styles.heroCharAvatarFallback}>
                          <Text style={styles.heroCharInitials}>
                            {getInitials(featuredItem.character.name)}
                          </Text>
                        </View>
                      )}
                      <View style={styles.rowCopy}>
                        <View style={styles.heroCharNameRow}>
                          <Text style={styles.heroCharName} numberOfLines={1}>
                            {featuredItem.character.name}
                          </Text>
                          <View style={styles.heroLevelBadge}>
                            <Text style={styles.heroLevelText}>LV. {featuredItem.level}</Text>
                          </View>
                        </View>
                        <Text style={styles.heroCharMeta} numberOfLines={1}>
                          {featuredItem.character.goal
                            ? `${featuredItem.character.goal} · ${featuredItem.character.training_days}d/wk`
                            : `${featuredItem.character.training_days} days/week`}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={17} color="#99f6e4" />
                    </TactilePressable>

                    {/* Solid High-Contrast Primary CTA */}
                    <TactilePressable
                      style={styles.heroPrimaryCta}
                      pressedScale={0.975}
                      onPress={status.onActionPress}
                    >
                      <View style={styles.heroCtaIconCircle}>
                        <Ionicons name={status.ctaIcon} size={16} color="#ffffff" />
                      </View>
                      <View style={styles.heroCtaCopy}>
                        <Text style={styles.heroPrimaryCtaTitle} numberOfLines={1}>
                          {status.ctaTitle}
                        </Text>
                        <Text style={styles.heroPrimaryCtaSub} numberOfLines={1}>
                          {status.ctaSubtitle}
                        </Text>
                      </View>
                      <Ionicons name="arrow-forward" size={18} color="#0b2421" />
                    </TactilePressable>
                  </View>
                );
              })()}
            </View>

            {/* Section 2: Grouped Workout Plans & Characters */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Your workout plans</Text>
                {items.length > 0 ? (
                  <Text style={styles.sectionHint}>Long press to remove</Text>
                ) : null}
              </View>

              {/* Pill Search Bar */}
              <View style={[styles.searchPill, isSearchFocused && styles.searchPillFocused]}>
                <Ionicons
                  name="search-outline"
                  size={18}
                  color={isSearchFocused ? "#0f766e" : "#64748b"}
                />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Find a workout plan or character"
                  placeholderTextColor="#64748b"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onFocus={() => setIsSearchFocused(true)}
                  onBlur={() => setIsSearchFocused(false)}
                />
                {searchQuery.length > 0 ? (
                  <TouchableOpacity onPress={() => setSearchQuery("")}>
                    <Ionicons name="close-circle" size={18} color="#64748b" />
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Unified Inset Grouped Card */}
              <View style={styles.groupedListCard}>
                {filteredItems.map((item, idx) => {
                  const isFeatured = featuredItem?.character.id === item.character.id;
                  const isLast = idx === filteredItems.length - 1;
                  return (
                    <View key={item.character.id}>
                      <TactilePressable
                        style={styles.groupedRow}
                        pressedScale={0.985}
                        onPress={() =>
                          router.push({
                            pathname: "/characters/[id]",
                            params: { id: item.character.id },
                          })
                        }
                        onLongPress={() => setSelectedCharacter(item.character)}
                        delayLongPress={500}
                      >
                        {item.character.image_url ? (
                          <Image
                            source={{ uri: item.character.image_url }}
                            style={styles.rowAvatar}
                          />
                        ) : (
                          <View
                            style={[
                              styles.rowAvatarFallback,
                              isFeatured && styles.rowAvatarFallbackActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.rowAvatarInitials,
                                isFeatured && styles.rowAvatarInitialsActive,
                              ]}
                            >
                              {getInitials(item.character.name)}
                            </Text>
                          </View>
                        )}

                        <View style={styles.rowCopy}>
                          <View style={styles.planRowTitleWrap}>
                            <Text style={styles.rowTitle} numberOfLines={1}>
                              {item.character.name}
                            </Text>
                            <View style={styles.levelPill}>
                              <Text style={styles.levelPillText}>Lv.{item.level}</Text>
                            </View>
                            {isFeatured ? (
                              <View style={styles.activeDotPill}>
                                <Text style={styles.activeDotPillText}>Active</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={styles.rowSubtitle} numberOfLines={1}>
                            {item.activePlan ? item.activePlan.name : "No plan yet"} ·{" "}
                            {item.character.training_days} days/week
                            {item.openSession ? " · In progress" : ""}
                          </Text>
                        </View>

                        <Ionicons
                          name="chevron-forward"
                          size={17}
                          color={isFeatured ? "#0f766e" : "#94a3b8"}
                        />
                      </TactilePressable>
                      {!isLast ? <View style={styles.groupedDivider} /> : null}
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
              </View>

              {/* Add New Plan Row */}
              <TactilePressable
                style={styles.addPlanRow}
                pressedScale={0.98}
                onPress={() => router.push("/create-user-plan")}
              >
                <View style={styles.dashedCircleSmall}>
                  <Ionicons name="add" size={20} color="#0f766e" />
                </View>
                <View style={styles.rowCopy}>
                  <Text style={styles.actionRowTitle}>Create a new workout plan</Text>
                  <Text style={styles.rowSubtitle}>Add another training character</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#0f766e" />
              </TactilePressable>
            </View>
          </>
        )}

        <BottomSheetComponent
          isPresented={selectedCharacter !== null}
          onDismiss={() => setSelectedCharacter(null)}
          title={`Delete "${selectedCharacter?.name}"`}
        >
          <TouchableOpacity
            style={styles.deleteSheetButton}
            activeOpacity={0.82}
            onPress={() =>
              selectedCharacter ? void handleDeleteCharacter(selectedCharacter.id) : null
            }
            accessibilityRole="button"
          >
            <Text style={styles.deleteSheetButtonText}>Delete Character</Text>
          </TouchableOpacity>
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
            <Animated.View style={[styles.confirmCard, confirmCardAnimStyle]}>
              <Text style={styles.confirmTitle}>
                Start{" "}
                {pendingStartItem?.todayRoutine?.variantName
                  ? `${pendingStartItem.todayRoutine.routine?.name} · ${pendingStartItem.todayRoutine.variantName}`
                  : pendingStartItem?.todayRoutine?.routine?.name ?? "Workout"}
                ?
              </Text>
              <Text style={styles.confirmMessage}>
                {pendingStartItem?.todayRoutine?.routine?.planned_exercises?.length ?? 0} exercises
                planned for {pendingStartItem?.character.name}.{"\n\n"}Your live workout timer will
                start once you confirm.
              </Text>
              <View style={styles.confirmActions}>
                <TouchableOpacity
                  style={styles.confirmCancelBtn}
                  onPress={() => setPendingStartItem(null)}
                  disabled={isStartingWorkout}
                  activeOpacity={0.75}
                >
                  <Text style={styles.confirmCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.confirmStartBtn}
                  onPress={() => void handleConfirmStartToday()}
                  disabled={isStartingWorkout}
                  activeOpacity={0.82}
                >
                  {isStartingWorkout ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <Text style={styles.confirmStartText}>Start Workout</Text>
                  )}
                </TouchableOpacity>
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
    backgroundColor: theme.colors.bg,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 132,
    gap: 20,
  },
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  userGreeting: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1,
  },
  userAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.surfaceMuted,
  },
  userAvatarFallback: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: theme.colors.surfaceTint,
    borderWidth: 1,
    borderColor: theme.colors.accentBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  userAvatarInitials: {
    color: theme.colors.accentDark,
    fontSize: 16,
    fontWeight: "800",
  },
  welcomeLabel: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  userName: {
    color: theme.colors.textPrimary,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.35,
    lineHeight: 26,
  },
  headerIcons: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconCircleButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.06)",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0px 2px 8px rgba(15, 23, 42, 0.06)",
    elevation: 2,
  },
  loadingWrap: {
    paddingTop: 48,
    alignItems: "center",
  },
  section: {
    gap: 10,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.35,
  },
  sectionHint: {
    color: "#64748b",
    fontSize: 12,
    fontWeight: "600",
  },

  /* Hero Card (Dark Teal-Slate Contrast Surface) */
  heroCard: {
    backgroundColor: "#0f2926",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "#1d4540",
    padding: 18,
    gap: 14,
    boxShadow: "0px 10px 26px rgba(15, 41, 38, 0.22)",
    elevation: 5,
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
  },
  heroTitleWrap: {
    flex: 1,
    gap: 3,
  },
  heroTitle: {
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  heroSubtitle: {
    color: "#99f6e4",
    fontSize: 13,
    fontWeight: "600",
  },
  heroBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radii.pill,
  },
  heroBadgeText: {
    fontSize: 11,
    fontWeight: "800",
  },
  heroBadgeTeal: {
    backgroundColor: "rgba(20, 184, 166, 0.22)",
    borderWidth: 1,
    borderColor: "rgba(94, 234, 212, 0.35)",
  },
  heroBadgeTealText: {
    color: "#5eead4",
  },
  heroBadgeGreen: {
    backgroundColor: "rgba(16, 185, 129, 0.22)",
    borderWidth: 1,
    borderColor: "rgba(110, 231, 183, 0.35)",
  },
  heroBadgeGreenText: {
    color: "#6ee7b7",
  },
  heroBadgeAmber: {
    backgroundColor: "rgba(245, 158, 11, 0.22)",
    borderWidth: 1,
    borderColor: "rgba(252, 211, 77, 0.35)",
  },
  heroBadgeAmberText: {
    color: "#fcd34d",
  },
  heroBadgeNeutral: {
    backgroundColor: "rgba(148, 163, 184, 0.2)",
    borderWidth: 1,
    borderColor: "rgba(203, 213, 225, 0.25)",
  },
  heroBadgeNeutralText: {
    color: "#cbd5e1",
  },

  /* 7-Day Weekly Rhythm Strip */
  weekStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: "rgba(255, 255, 255, 0.06)",
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 8,
  },
  weekDayCell: {
    flex: 1,
    alignItems: "center",
    gap: 5,
    paddingVertical: 4,
    borderRadius: 10,
  },
  weekDayCellToday: {
    backgroundColor: "rgba(20, 184, 166, 0.22)",
  },
  weekDayLetter: {
    fontSize: 11,
    fontWeight: "700",
    color: "rgba(204, 251, 241, 0.65)",
  },
  weekDayLetterToday: {
    color: "#ffffff",
    fontWeight: "900",
  },
  weekDayDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  weekDayDotDone: {
    backgroundColor: "#34d399",
  },
  weekDayDotTodayActive: {
    backgroundColor: "#2dd4bf",
    borderWidth: 2,
    borderColor: "#ffffff",
  },
  weekDayDotScheduled: {
    backgroundColor: "rgba(94, 234, 212, 0.55)",
  },
  weekDayDotRest: {
    backgroundColor: "rgba(255, 255, 255, 0.12)",
  },

  /* Hero Character Strip */
  heroCharacterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.07)",
  },
  heroCharAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  heroCharAvatarFallback: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(20, 184, 166, 0.22)",
    borderWidth: 1,
    borderColor: "rgba(94, 234, 212, 0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroCharInitials: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800",
  },
  heroCharNameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  heroCharName: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800",
  },
  heroLevelBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: "rgba(94, 234, 212, 0.2)",
  },
  heroLevelText: {
    color: "#5eead4",
    fontSize: 10,
    fontWeight: "900",
    letterSpacing: 0.4,
  },
  heroCharMeta: {
    color: "rgba(204, 251, 241, 0.72)",
    fontSize: 12,
    fontWeight: "500",
  },

  /* Hero Primary Solid CTA */
  heroPrimaryCta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#2dd4bf",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  heroCtaIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#0f2926",
    alignItems: "center",
    justifyContent: "center",
  },
  heroCtaCopy: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  heroPrimaryCtaTitle: {
    color: "#0b2421",
    fontSize: 15,
    fontWeight: "900",
  },
  heroPrimaryCtaSub: {
    color: "#115e59",
    fontSize: 12,
    fontWeight: "700",
  },

  /* Search Bar */
  searchPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 44,
    paddingHorizontal: 14,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.07)",
    boxShadow: "0px 2px 8px rgba(15, 23, 42, 0.04)",
    elevation: 1,
  },
  searchPillFocused: {
    borderColor: theme.colors.accentDark,
    boxShadow: "0px 0px 0px 3px rgba(15, 118, 110, 0.1)",
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "500",
    color: theme.colors.textPrimary,
  },

  /* Unified Grouped Character List Card */
  groupedListCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.06)",
    overflow: "hidden",
    boxShadow: "0px 4px 14px rgba(15, 23, 42, 0.04)",
    elevation: 1,
  },
  groupedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  groupedDivider: {
    height: 1,
    backgroundColor: "#f1f5f9",
    marginLeft: 68,
  },
  rowAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.surfaceMuted,
  },
  rowAvatarFallback: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: "rgba(15, 23, 42, 0.05)",
    alignItems: "center",
    justifyContent: "center",
  },
  rowAvatarFallbackActive: {
    backgroundColor: theme.colors.surfaceTint,
    borderColor: "rgba(15, 118, 110, 0.2)",
  },
  rowAvatarInitials: {
    color: theme.colors.textPrimary,
    fontSize: 13,
    fontWeight: "800",
  },
  rowAvatarInitialsActive: {
    color: theme.colors.accentDark,
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  planRowTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  rowTitle: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: "800",
    flexShrink: 1,
  },
  levelPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: "#f1f5f9",
  },
  levelPillText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#334155",
  },
  activeDotPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surfaceTint,
    borderWidth: 1,
    borderColor: "rgba(15, 118, 110, 0.16)",
  },
  activeDotPillText: {
    color: theme.colors.accentDark,
    fontSize: 10,
    fontWeight: "800",
  },
  rowSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: "600",
  },
  emptySearchBox: {
    paddingVertical: 18,
    alignItems: "center",
  },
  addPlanRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: theme.colors.accentBorder,
    backgroundColor: theme.colors.surfaceTint,
  },
  dashedCircleSmall: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: theme.colors.accent,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  actionRowTitle: {
    color: theme.colors.accentDark,
    fontSize: 14,
    fontWeight: "800",
  },
  deleteSheetButton: {
    height: 48,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.danger,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteSheetButtonText: {
    color: theme.colors.white,
    fontSize: 15,
    fontWeight: "700",
  },
  confirmOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  confirmBackdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
  },
  confirmCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: theme.colors.surface,
    borderRadius: 16,
    padding: 22,
    gap: 12,
    boxShadow: "0px 8px 24px rgba(15, 23, 42, 0.16)",
    elevation: 8,
  },
  confirmTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: theme.colors.textPrimary,
    textAlign: "center",
  },
  confirmMessage: {
    fontSize: 14,
    lineHeight: 20,
    color: theme.colors.textSecondary,
    textAlign: "center",
  },
  confirmActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  confirmCancelBtn: {
    flex: 1,
    height: 44,
    borderRadius: theme.radii.button,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmCancelText: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },
  confirmStartBtn: {
    flex: 1.2,
    height: 44,
    borderRadius: theme.radii.button,
    backgroundColor: theme.colors.accentDark,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmStartText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#ffffff",
  },
});
