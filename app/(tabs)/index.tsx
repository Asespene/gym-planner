import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import BottomSheetComponent from "../../components/BottomSheet";
import {
  Character,
  deleteCharacter,
  fetchAllCharacters,
} from "../../lib/supabase/characters";
import {
  DayRoutineDetails,
  fetchCurrentActiveWorkoutPlan,
  fetchCurrentDayRoutine,
  WorkoutPlan,
} from "../../lib/supabase/workout_plans";
import {
  ActiveSessionDetails,
  fetchLatestCompletedSessionToday,
  fetchOpenWorkoutSession,
  LatestCompletedSessionSummary,
} from "../../lib/supabase/workout_sessions";
import { useAuth } from "../../src/context/AuthContext";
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

interface CharacterLobbyItem {
  character: Character;
  activePlan: WorkoutPlan | null;
  todayRoutine: DayRoutineDetails | null;
  openSession: ActiveSessionDetails | null;
  completedToday: LatestCompletedSessionSummary | null;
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
  const [selectedCharacter, setSelectedCharacter] = useState<Character | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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
            const [activePlan, openSession, completedToday] = await Promise.all([
              fetchCurrentActiveWorkoutPlan(character.id).catch(() => null),
              fetchOpenWorkoutSession(character.id).catch(() => null),
              fetchLatestCompletedSessionToday(character.id).catch(() => null),
            ]);

            const todayRoutine = activePlan
              ? await fetchCurrentDayRoutine(activePlan.id, dayOfWeek).catch(() => null)
              : null;

            return {
              character,
              activePlan,
              todayRoutine,
              openSession,
              completedToday,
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
    // 1. Prioritize any character with an active in-progress workout
    const inProgress = items.find((item) => item.openSession !== null);
    if (inProgress) {
      return inProgress;
    }
    // 2. Otherwise use the most recently opened character
    if (lastCharacterId) {
      const recent = items.find((item) => item.character.id === lastCharacterId);
      if (recent) {
        return recent;
      }
    }
    // 3. Fallback to most recently created character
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

  const todayName = DAY_NAMES[new Date().getDay()];

  const getFeaturedStatus = (item: CharacterLobbyItem) => {
    if (item.openSession) {
      return {
        label: "In progress",
        pillStyle: styles.pillAmber,
        textStyle: styles.pillAmberText,
        subtitle: `${todayName} · ${item.openSession.routine_name_snapshot}`,
        actionTitle: "Resume active workout",
        actionSubtitle: `Continue "${item.openSession.routine_name_snapshot}"`,
        actionIcon: "play-outline" as const,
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
        pillStyle: styles.pillAmber,
        textStyle: styles.pillAmberText,
        subtitle: `${item.character.training_days} days/week · No workout plan yet`,
        actionTitle: "Create a workout plan",
        actionSubtitle: "Build routines and assign your weekly split",
        actionIcon: "add" as const,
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
        pillStyle: styles.pillGreen,
        textStyle: styles.pillGreenText,
        subtitle: `${todayName} · ${item.completedToday.routine_name_snapshot} (${item.completedToday.total_sets} sets)`,
        actionTitle: "View progress & PRs",
        actionSubtitle: "Check your lifts and personal records",
        actionIcon: "trending-up-outline" as const,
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
      return {
        label: "Today's workout",
        pillStyle: styles.pillTeal,
        textStyle: styles.pillTealText,
        subtitle: `${todayName} · ${routineLabel}`,
        actionTitle: "Open today's workout",
        actionSubtitle: `Start "${routineLabel}" from dashboard`,
        actionIcon: "barbell-outline" as const,
        onActionPress: () =>
          router.push({
            pathname: "/characters/[id]",
            params: { id: item.character.id },
          }),
      };
    }

    return {
      label: "Rest day",
      pillStyle: styles.pillNeutral,
      textStyle: styles.pillNeutralText,
      subtitle: `${todayName} · Scheduled recovery`,
      actionTitle: "Manage workout plan",
      actionSubtitle: "Adjust routines, variants, or weekly schedule",
      actionIcon: "calendar-outline" as const,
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
          <TouchableOpacity
            style={styles.userGreeting}
            activeOpacity={0.8}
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
          </TouchableOpacity>

          <View style={styles.headerIcons}>
            <TouchableOpacity
              style={styles.iconCircleButton}
              activeOpacity={0.75}
              onPress={() => router.push("/create-user-plan")}
              accessibilityRole="button"
              accessibilityLabel="Create new character and plan"
            >
              <Ionicons name="add" size={22} color="#172033" />
            </TouchableOpacity>
          </View>
        </View>

        {loading && !refreshing ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color="#0f766e" />
          </View>
        ) : (
          <>
            {/* Section 1: Active Training (Rover "My bookings" equivalent) */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Active training</Text>

              {!featuredItem ? (
                <TouchableOpacity
                  style={styles.featuredCard}
                  activeOpacity={0.85}
                  onPress={() => router.push("/create-user-plan")}
                >
                  <View style={styles.featuredTopRow}>
                    <Text style={styles.featuredTitle}>Get started</Text>
                    <View style={[styles.statusPill, styles.pillTeal]}>
                      <Text style={[styles.statusPillText, styles.pillTealText]}>New</Text>
                    </View>
                  </View>
                  <Text style={styles.featuredSubtitle}>
                    Create your first training character to build a weekly workout plan.
                  </Text>
                  <View style={styles.cardActionRow}>
                    <View style={styles.dashedCircle}>
                      <Ionicons name="add" size={22} color="#0f766e" />
                    </View>
                    <View style={styles.rowCopy}>
                      <Text style={styles.actionRowTitle}>Create a training character</Text>
                      <Text style={styles.rowSubtitle}>Set your goal and weekly schedule</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#0f766e" />
                  </View>
                </TouchableOpacity>
              ) : (() => {
                const status = getFeaturedStatus(featuredItem);
                return (
                  <View style={styles.featuredCard}>
                    <View style={styles.featuredTopRow}>
                      <Text style={styles.featuredTitle} numberOfLines={1}>
                        {featuredItem.activePlan?.name ?? featuredItem.character.name}
                      </Text>
                      <View style={[styles.statusPill, status.pillStyle]}>
                        <Text style={[styles.statusPillText, status.textStyle]}>
                          {status.label}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.featuredSubtitle}>{status.subtitle}</Text>

                    <Text style={styles.cardDividerLabel}>Current character</Text>

                    {/* Row 1: Recent / Active Character */}
                    <TouchableOpacity
                      style={styles.cardRow}
                      activeOpacity={0.75}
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
                          style={styles.rowAvatar}
                        />
                      ) : (
                        <View style={styles.rowAvatarFallback}>
                          <Text style={styles.rowAvatarInitials}>
                            {getInitials(featuredItem.character.name)}
                          </Text>
                        </View>
                      )}
                      <View style={styles.rowCopy}>
                        <Text style={styles.rowTitle}>{featuredItem.character.name}</Text>
                        <Text style={styles.rowSubtitle} numberOfLines={1}>
                          {featuredItem.character.goal
                            ? `${featuredItem.character.goal} · ${featuredItem.character.training_days}d/wk`
                            : `${featuredItem.character.training_days} training days/week`}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color="#64748b" />
                    </TouchableOpacity>

                    {/* Row 2: Quick Action */}
                    <TouchableOpacity
                      style={styles.cardActionRow}
                      activeOpacity={0.75}
                      onPress={status.onActionPress}
                    >
                      <View style={styles.dashedCircle}>
                        <Ionicons name={status.actionIcon} size={20} color="#0f766e" />
                      </View>
                      <View style={styles.rowCopy}>
                        <Text style={styles.actionRowTitle}>{status.actionTitle}</Text>
                        <Text style={styles.rowSubtitle} numberOfLines={1}>
                          {status.actionSubtitle}
                        </Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color="#0f766e" />
                    </TouchableOpacity>
                  </View>
                );
              })()}
            </View>

            {/* Section 2: Your Workout Plans (Rover "Explore our services" equivalent) */}
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={styles.sectionTitle}>Your workout plans</Text>
                {items.length > 0 ? (
                  <Text style={styles.sectionHint}>Long press to remove</Text>
                ) : null}
              </View>

              {/* Pill Search Bar */}
              <View style={styles.searchPill}>
                <Ionicons name="search-outline" size={18} color="#64748b" />
                <TextInput
                  style={styles.searchInput}
                  placeholder="Find a workout plan or character"
                  placeholderTextColor="#64748b"
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                />
                {searchQuery.length > 0 ? (
                  <TouchableOpacity onPress={() => setSearchQuery("")}>
                    <Ionicons name="close-circle" size={18} color="#94a3b8" />
                  </TouchableOpacity>
                ) : null}
              </View>

              {/* Plans List */}
              <View style={styles.plansList}>
                {filteredItems.map((item) => {
                  const isFeatured = featuredItem?.character.id === item.character.id;
                  return (
                    <TouchableOpacity
                      key={item.character.id}
                      style={styles.planListCard}
                      activeOpacity={0.78}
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
                        <View style={styles.rowAvatarFallback}>
                          <Text style={styles.rowAvatarInitials}>
                            {getInitials(item.character.name)}
                          </Text>
                        </View>
                      )}

                      <View style={styles.rowCopy}>
                        <View style={styles.planRowTitleWrap}>
                          <Text style={styles.rowTitle} numberOfLines={1}>
                            {item.activePlan?.name ?? item.character.name}
                          </Text>
                          {isFeatured ? (
                            <View style={styles.activeDotPill}>
                              <Text style={styles.activeDotPillText}>Active</Text>
                            </View>
                          ) : null}
                        </View>
                        <Text style={styles.rowSubtitle} numberOfLines={1}>
                          {item.character.name} · {item.character.training_days} days/week
                          {item.openSession ? " · In progress" : ""}
                        </Text>
                      </View>

                      <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
                    </TouchableOpacity>
                  );
                })}

                {searchQuery.trim().length > 0 && filteredItems.length === 0 ? (
                  <View style={styles.emptySearchBox}>
                    <Text style={styles.rowSubtitle}>
                      No plans match &quot;{searchQuery.trim()}&quot;.
                    </Text>
                  </View>
                ) : null}

                {/* Add New Plan Row */}
                <TouchableOpacity
                  style={styles.addPlanRow}
                  activeOpacity={0.78}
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
                </TouchableOpacity>
              </View>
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
    paddingBottom: 116,
    gap: 24,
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
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: theme.colors.surfaceMuted,
  },
  userAvatarFallback: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: theme.colors.surfaceTint,
    borderWidth: 1,
    borderColor: theme.colors.accentBorder,
    alignItems: "center",
    justifyContent: "center",
  },
  userAvatarInitials: {
    color: theme.colors.accentDark,
    fontSize: 17,
    fontWeight: "800",
  },
  welcomeLabel: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: "600",
  },
  userName: {
    color: theme.colors.textPrimary,
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.3,
    lineHeight: 28,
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
    alignItems: "center",
    justifyContent: "center",
    ...theme.shadows.card,
  },
  loadingWrap: {
    paddingTop: 48,
    alignItems: "center",
  },
  section: {
    gap: 12,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  sectionTitle: {
    color: theme.colors.textPrimary,
    fontSize: 19,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  sectionHint: {
    color: theme.colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  featuredCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.card,
    padding: 18,
    gap: 10,
    ...theme.shadows.card,
  },
  featuredTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  featuredTitle: {
    flex: 1,
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: "800",
  },
  featuredSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 14,
    fontWeight: "500",
    lineHeight: 20,
  },
  statusPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: theme.radii.pill,
  },
  statusPillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  pillAmber: {
    backgroundColor: theme.colors.warningBg,
  },
  pillAmberText: {
    color: theme.colors.warning,
  },
  pillTeal: {
    backgroundColor: theme.colors.surfaceTint,
  },
  pillTealText: {
    color: theme.colors.accentDark,
  },
  pillGreen: {
    backgroundColor: theme.colors.successBg,
  },
  pillGreenText: {
    color: theme.colors.success,
  },
  pillNeutral: {
    backgroundColor: theme.colors.surfaceMuted,
  },
  pillNeutralText: {
    color: theme.colors.textSecondary,
  },
  cardDividerLabel: {
    marginTop: 6,
    color: theme.colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  cardRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 6,
  },
  cardActionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.divider,
  },
  rowAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.surfaceMuted,
  },
  rowAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  rowAvatarInitials: {
    color: theme.colors.textPrimary,
    fontSize: 14,
    fontWeight: "800",
  },
  dashedCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: theme.colors.accent,
    backgroundColor: theme.colors.surfaceTint,
    alignItems: "center",
    justifyContent: "center",
  },
  dashedCircleSmall: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: theme.colors.accent,
    backgroundColor: theme.colors.surfaceTint,
    alignItems: "center",
    justifyContent: "center",
  },
  rowCopy: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: "700",
  },
  actionRowTitle: {
    color: theme.colors.accentDark,
    fontSize: 15,
    fontWeight: "700",
  },
  rowSubtitle: {
    color: theme.colors.textSecondary,
    fontSize: 13,
    fontWeight: "500",
  },
  searchPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    height: 48,
    paddingHorizontal: 16,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surface,
    ...theme.shadows.card,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: "500",
    color: theme.colors.textPrimary,
  },
  plansList: {
    gap: 10,
  },
  planListCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: theme.radii.card,
    backgroundColor: theme.colors.surface,
    ...theme.shadows.card,
  },
  planRowTitleWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  activeDotPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surfaceTint,
  },
  activeDotPillText: {
    color: theme.colors.accentDark,
    fontSize: 10,
    fontWeight: "700",
  },
  emptySearchBox: {
    paddingVertical: 16,
    alignItems: "center",
  },
  addPlanRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: theme.radii.card,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: theme.colors.accentBorder,
    backgroundColor: theme.colors.surfaceTint,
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
});
