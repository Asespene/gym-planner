import { Ionicons } from "@expo/vector-icons";
import { addDays, format, isToday, isYesterday, subDays } from "date-fns";
import { useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { AddFoodModal } from "../../../components/nutrition/AddFoodModal";
import { EditLogModal } from "../../../components/nutrition/EditLogModal";
import { MacroRing } from "../../../components/nutrition/MacroRing";
import { TargetsModal } from "../../../components/nutrition/TargetsModal";
import { Character, fetchCharacter } from "../../../lib/supabase/characters";
import {
  calculateMacrosForGrams,
  createCustomFood,
  CreateFoodInput,
  createRecipe,
  CreateRecipeInput,
  deleteFoodLogEntry,
  fetchDailyFoodLogs,
  fetchNutritionTarget,
  fetchRecentFoodSuggestions,
  fetchRecipesWithIngredients,
  fetchUserFoods,
  FoodItem,
  FoodLogEntry,
  formatLocalDateKey,
  logFoodEntry,
  MacroTotals,
  MEAL_TYPES,
  MealType,
  NutritionTarget,
  Per100gMacros,
  RecentFoodSuggestion,
  RecipeWithIngredients,
  repeatLastMeal,
  sumFoodLogMacros,
  updateFoodLogGrams,
  upsertNutritionTarget,
} from "../../../lib/supabase/nutrition";
import { useAuth } from "../../../src/context/AuthContext";
import { theme } from "../../../src/theme/theme";

const MEAL_ICONS: Record<MealType, keyof typeof Ionicons.glyphMap> = {
  breakfast: "sunny-outline",
  lunch: "restaurant-outline",
  dinner: "moon-outline",
  snack: "cafe-outline",
};

function clampPercent(value: number, target: number): number {
  if (target <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round((value / target) * 100)));
}

export default function CharacterNutritionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const characterId = Array.isArray(id) ? id[0] : id;
  const { user } = useAuth();

  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());
  const dateKey = useMemo(() => formatLocalDateKey(selectedDate), [selectedDate]);

  const [character, setCharacter] = useState<Character | null>(null);
  const [target, setTarget] = useState<NutritionTarget | null>(null);
  const [logs, setLogs] = useState<FoodLogEntry[]>([]);
  const [recentSuggestions, setRecentSuggestions] = useState<RecentFoodSuggestion[]>([]);
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [recipes, setRecipes] = useState<RecipeWithIngredients[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [isTargetsOpen, setIsTargetsOpen] = useState(false);
  const [addModalMeal, setAddModalMeal] = useState<MealType | null>(null);
  const [editingEntry, setEditingEntry] = useState<FoodLogEntry | null>(null);

  const loadNutritionData = useCallback(async () => {
    if (!characterId || !user?.id) {
      setIsLoading(false);
      return;
    }

    try {
      setError(null);
      const [charData, targetData, dayLogs, recentData, foodData, recipeData] =
        await Promise.all([
          fetchCharacter(characterId),
          fetchNutritionTarget(characterId),
          fetchDailyFoodLogs(characterId, dateKey),
          fetchRecentFoodSuggestions(user.id),
          fetchUserFoods(user.id),
          fetchRecipesWithIngredients(user.id),
        ]);

      setCharacter(charData);
      setTarget(targetData);
      setLogs(dayLogs);
      setRecentSuggestions(recentData);
      setFoods(foodData);
      setRecipes(recipeData);
    } catch (err) {
      console.error("Failed to load nutrition data:", err);
      setError("Could not load nutrition data. Tap retry.");
    } finally {
      setIsLoading(false);
    }
  }, [characterId, dateKey, user?.id]);

  useFocusEffect(
    useCallback(() => {
      setIsLoading(true);
      void loadNutritionData();
    }, [loadNutritionData])
  );

  const totals = useMemo(() => sumFoodLogMacros(logs), [logs]);

  const logsByMeal = useMemo(() => {
    const grouped: Record<MealType, FoodLogEntry[]> = {
      breakfast: [],
      lunch: [],
      dinner: [],
      snack: [],
    };
    for (const entry of logs) {
      grouped[entry.meal_type].push(entry);
    }
    return grouped;
  }, [logs]);

  const completedMealCount = useMemo(
    () => MEAL_TYPES.filter((m) => logsByMeal[m.key].length > 0).length,
    [logsByMeal]
  );

  const nextMealToLog = useMemo<MealType>(() => {
    const firstEmpty = MEAL_TYPES.find((m) => logsByMeal[m.key].length === 0);
    return firstEmpty ? firstEmpty.key : "snack";
  }, [logsByMeal]);

  const showToast = (msg: string) => {
    setStatusMessage(msg);
    setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  const handleSaveTargets = async (next: MacroTotals) => {
    if (!characterId || !user?.id) {
      return;
    }
    try {
      setIsSubmitting(true);
      const saved = await upsertNutritionTarget({
        character_id: characterId,
        user_id: user.id,
        ...next,
      });
      setTarget(saved);
      setIsTargetsOpen(false);
      showToast("Daily targets updated");
    } catch (err) {
      console.error("Failed to save targets:", err);
      setError("Failed to save daily targets.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLogFood = async (payload: {
    meal_type: MealType;
    food_id?: string | null;
    recipe_id?: string | null;
    name: string;
    grams: number;
    per100g: Per100gMacros;
  }) => {
    if (!characterId || !user?.id) {
      return;
    }
    try {
      setIsSubmitting(true);
      const macros = calculateMacrosForGrams(payload.per100g, payload.grams);
      const created = await logFoodEntry({
        character_id: characterId,
        user_id: user.id,
        logged_date: dateKey,
        meal_type: payload.meal_type,
        food_id: payload.food_id ?? null,
        recipe_id: payload.recipe_id ?? null,
        name: payload.name,
        grams: payload.grams,
        ...macros,
      });
      setLogs((prev) => [...prev, created]);
      setAddModalMeal(null);
      void fetchRecentFoodSuggestions(user.id).then(setRecentSuggestions).catch(() => {});
      showToast(`Logged ${payload.name} (${payload.grams}g)`);
    } catch (err) {
      console.error("Failed to log food:", err);
      setError("Failed to log food entry.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateCustomFood = async (
    input: CreateFoodInput,
    logImmediately: { grams: number; mealType: MealType } | null
  ): Promise<FoodItem | null> => {
    if (!characterId || !user?.id) {
      return null;
    }
    try {
      setIsSubmitting(true);
      const created = await createCustomFood(input);
      setFoods((prev) => [created, ...prev]);

      if (logImmediately) {
        const macros = calculateMacrosForGrams(created, logImmediately.grams);
        const logged = await logFoodEntry({
          character_id: characterId,
          user_id: user.id,
          logged_date: dateKey,
          meal_type: logImmediately.mealType,
          food_id: created.id,
          name: created.name,
          grams: logImmediately.grams,
          ...macros,
        });
        setLogs((prev) => [...prev, logged]);
        setAddModalMeal(null);
        void fetchRecentFoodSuggestions(user.id).then(setRecentSuggestions).catch(() => {});
        showToast(`Saved & logged ${created.name}`);
      } else {
        showToast(`Saved ${created.name}`);
      }

      return created;
    } catch (err) {
      console.error("Failed to create custom food:", err);
      setError("Failed to save custom food.");
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateRecipe = async (
    input: CreateRecipeInput
  ): Promise<RecipeWithIngredients | null> => {
    try {
      setIsSubmitting(true);
      const created = await createRecipe(input);
      setRecipes((prev) => [created, ...prev]);
      showToast(`Saved recipe "${created.name}"`);
      return created;
    } catch (err) {
      console.error("Failed to create recipe:", err);
      setError("Failed to save recipe.");
      return null;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateGrams = async (entry: FoodLogEntry, nextGrams: number) => {
    try {
      setIsSubmitting(true);
      const updated = await updateFoodLogGrams(entry, nextGrams);
      setLogs((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      setEditingEntry(null);
      showToast(`Updated ${updated.name} to ${updated.grams}g`);
    } catch (err) {
      console.error("Failed to update food log:", err);
      setError("Failed to update entry.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteEntry = async (entry: FoodLogEntry) => {
    try {
      setIsSubmitting(true);
      await deleteFoodLogEntry(entry.id);
      setLogs((prev) => prev.filter((row) => row.id !== entry.id));
      setEditingEntry(null);
      showToast(`Removed ${entry.name}`);
    } catch (err) {
      console.error("Failed to delete food log:", err);
      setError("Failed to remove entry.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRepeatMeal = async (mealType: MealType, label: string) => {
    if (!characterId || !user?.id) {
      return;
    }
    try {
      setIsSubmitting(true);
      const added = await repeatLastMeal(characterId, user.id, dateKey, mealType);
      if (added.length === 0) {
        showToast(`No earlier ${label} found to repeat`);
      } else {
        setLogs((prev) => [...prev, ...added]);
        showToast(`Repeated ${added.length} item${added.length === 1 ? "" : "s"} into ${label}`);
      }
    } catch (err) {
      console.error("Failed to repeat meal:", err);
      setError(`Could not repeat ${label}.`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const dateTitle = isToday(selectedDate)
    ? "Today's fuel"
    : isYesterday(selectedDate)
      ? "Yesterday's fuel"
      : format(selectedDate, "EEE, MMM d");

  const proteinRemaining = target ? Math.round(target.protein_g - totals.protein_g) : null;
  const caloriesRemaining = target ? Math.round(target.calories - totals.calories) : null;
  const proteinProgress = target && target.protein_g > 0 ? totals.protein_g / target.protein_g : 0;
  const isProteinHit = Boolean(target && proteinRemaining !== null && proteinRemaining <= 0);

  const ringHeadlineValue = target
    ? isProteinHit
      ? `${Math.round(totals.protein_g)}g`
      : `${proteinRemaining}g`
    : `${Math.round(totals.protein_g)}g`;

  const ringHeadlineLabel = target
    ? isProteinHit
      ? "protein target hit"
      : "protein left"
    : "protein logged";

  const ringSublabel = target
    ? caloriesRemaining !== null && caloriesRemaining >= 0
      ? `${caloriesRemaining} kcal left · Tap to log`
      : `${Math.abs(caloriesRemaining ?? 0)} kcal over · Tap to log`
    : "Tap to log meal";

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Greeting / Date Header + Calorie Pill */}
        <View style={styles.topHeader}>
          <View style={styles.headerLeft}>
            <View style={styles.dateRow}>
              <TouchableOpacity
                onPress={() => setSelectedDate((d) => subDays(d, 1))}
                style={styles.dateArrow}
                activeOpacity={0.7}
                accessibilityLabel="Previous day"
              >
                <Ionicons name="chevron-back" size={16} color={theme.colors.textSecondary} />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setSelectedDate(new Date())}
                activeOpacity={0.7}
              >
                <Text style={styles.dateEyebrow}>
                  {character?.name ? `${character.name} · ` : ""}
                  {format(selectedDate, "MMM d")}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setSelectedDate((d) => addDays(d, 1))}
                style={styles.dateArrow}
                activeOpacity={0.7}
                accessibilityLabel="Next day"
              >
                <Ionicons name="chevron-forward" size={16} color={theme.colors.textSecondary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.pageHeadline}>{dateTitle}</Text>
          </View>

          <TouchableOpacity
            style={styles.caloriePill}
            onPress={() => setIsTargetsOpen(true)}
            activeOpacity={0.8}
            accessibilityRole="button"
            accessibilityLabel="Edit daily targets"
          >
            <Text style={styles.caloriePillText}>
              {totals.calories}
              {target ? ` / ${target.calories}` : " kcal"}
            </Text>
            <Ionicons name="flame" size={15} color="#f59e0b" />
          </TouchableOpacity>
        </View>

        {statusMessage ? (
          <View style={styles.toastBanner}>
            <Ionicons name="checkmark-circle" size={16} color={theme.colors.accentDark} />
            <Text style={styles.toastText}>{statusMessage}</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
            <TouchableOpacity onPress={() => void loadNutritionData()}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {isLoading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={theme.colors.accentDark} />
          </View>
        ) : (
          <>
            {/* Hero Circular Macro Ring */}
            <View style={styles.ringSection}>
              <MacroRing
                progress={proteinProgress}
                headlineValue={ringHeadlineValue}
                headlineLabel={ringHeadlineLabel}
                sublabel={ringSublabel}
                isGoalHit={isProteinHit}
                onPress={() => setAddModalMeal(nextMealToLog)}
              />
            </View>

            {/* 4-Column Segmented Macro & Targets Dock */}
            <View style={styles.segmentedDock}>
              {(
                [
                  {
                    key: "protein",
                    label: "Protein",
                    value: `${Math.round(totals.protein_g)}g`,
                    goal: target ? `/${target.protein_g}g` : "Set goal",
                    pct: clampPercent(totals.protein_g, target?.protein_g ?? 0),
                    color: theme.colors.accentDark,
                  },
                  {
                    key: "carbs",
                    label: "Carbs",
                    value: `${Math.round(totals.carbs_g)}g`,
                    goal: target ? `/${target.carbs_g}g` : "Set goal",
                    pct: clampPercent(totals.carbs_g, target?.carbs_g ?? 0),
                    color: "#d97706",
                  },
                  {
                    key: "fat",
                    label: "Fat",
                    value: `${Math.round(totals.fat_g)}g`,
                    goal: target ? `/${target.fat_g}g` : "Set goal",
                    pct: clampPercent(totals.fat_g, target?.fat_g ?? 0),
                    color: "#7c3aed",
                  },
                ] as const
              ).map((macro) => (
                <TouchableOpacity
                  key={macro.key}
                  style={[styles.dockSegment, styles.dockDivider]}
                  onPress={() => setIsTargetsOpen(true)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.dockValue}>{macro.value}</Text>
                  <View style={styles.miniTrack}>
                    <View
                      style={[
                        styles.miniFill,
                        { width: `${macro.pct}%`, backgroundColor: macro.color },
                      ]}
                    />
                  </View>
                  <Text style={styles.dockLabel}>{macro.label}</Text>
                  <Text style={styles.dockGoal} numberOfLines={1}>
                    {macro.goal}
                  </Text>
                </TouchableOpacity>
              ))}

              <TouchableOpacity
                style={styles.dockSegment}
                onPress={() => setIsTargetsOpen(true)}
                activeOpacity={0.75}
                accessibilityRole="button"
                accessibilityLabel="Daily Targets"
              >
                <View style={styles.targetsIconWrap}>
                  <Ionicons name="options-outline" size={18} color={theme.colors.accentDark} />
                </View>
                <Text style={styles.dockLabel}>Targets</Text>
                <Text style={styles.dockGoal}>{target ? "Edit" : "Set"}</Text>
              </TouchableOpacity>
            </View>

            {/* Today's Meals Section */}
            <View style={styles.mealsSection}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Today's meals</Text>
                <Text style={styles.sectionProgress}>
                  {completedMealCount} of {MEAL_TYPES.length} logged
                </Text>
              </View>

              {MEAL_TYPES.map((meal) => {
                const items = logsByMeal[meal.key];
                const mealTotals = sumFoodLogMacros(items);
                const hasItems = items.length > 0;

                return (
                  <View key={meal.key} style={styles.mealCard}>
                    <View style={styles.mealRow}>
                      <View
                        style={[
                          styles.mealIconBox,
                          hasItems && styles.mealIconBoxActive,
                        ]}
                      >
                        <Ionicons
                          name={MEAL_ICONS[meal.key]}
                          size={19}
                          color={hasItems ? theme.colors.accentDark : theme.colors.textSecondary}
                        />
                      </View>

                      <View style={styles.mealCopy}>
                        <Text style={styles.mealOverline} numberOfLines={1}>
                          {hasItems
                            ? `${mealTotals.calories} kcal · P ${mealTotals.protein_g}g · C ${mealTotals.carbs_g}g · F ${mealTotals.fat_g}g`
                            : "Tap + to log food"}
                        </Text>
                        <Text style={styles.mealTitle}>{meal.label}</Text>
                      </View>

                      <View style={styles.mealActions}>
                        <TouchableOpacity
                          style={styles.repeatIconBtn}
                          onPress={() => void handleRepeatMeal(meal.key, meal.label)}
                          disabled={isSubmitting}
                          activeOpacity={0.75}
                          accessibilityLabel={`Repeat last ${meal.label}`}
                        >
                          <Ionicons name="refresh" size={16} color={theme.colors.textSecondary} />
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[
                            styles.addCircleBtn,
                            hasItems && styles.addCircleBtnLogged,
                          ]}
                          onPress={() => setAddModalMeal(meal.key)}
                          activeOpacity={0.8}
                          accessibilityLabel={`Add food to ${meal.label}`}
                        >
                          <Ionicons
                            name="add"
                            size={19}
                            color={hasItems ? theme.colors.accentDark : "#ffffff"}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>

                    {hasItems ? (
                      <View style={styles.entriesList}>
                        {items.map((entry) => (
                          <TouchableOpacity
                            key={entry.id}
                            style={styles.entryRow}
                            onPress={() => setEditingEntry(entry)}
                            activeOpacity={0.75}
                          >
                            <View style={styles.entryLeft}>
                              <Text style={styles.entryName} numberOfLines={1}>
                                {entry.name}
                              </Text>
                              <Text style={styles.entrySub}>
                                {entry.grams}g · P {entry.protein_g}g · C {entry.carbs_g}g · F{" "}
                                {entry.fat_g}g
                              </Text>
                            </View>
                            <Text style={styles.entryKcal}>{Math.round(entry.calories)} kcal</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </>
        )}
      </ScrollView>

      <TargetsModal
        visible={isTargetsOpen}
        currentTarget={target}
        characterGoal={character?.goal}
        trainingDays={character?.training_days}
        isSaving={isSubmitting}
        onClose={() => setIsTargetsOpen(false)}
        onSave={handleSaveTargets}
      />

      <AddFoodModal
        visible={addModalMeal !== null}
        mealType={addModalMeal ?? "breakfast"}
        userId={user?.id ?? ""}
        recentSuggestions={recentSuggestions}
        foods={foods}
        recipes={recipes}
        isSubmitting={isSubmitting}
        onClose={() => setAddModalMeal(null)}
        onLogFood={handleLogFood}
        onCreateCustomFood={handleCreateCustomFood}
        onCreateRecipe={handleCreateRecipe}
      />

      <EditLogModal
        entry={editingEntry}
        isSubmitting={isSubmitting}
        onClose={() => setEditingEntry(null)}
        onSaveGrams={handleUpdateGrams}
        onDelete={handleDeleteEntry}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 12,
    paddingBottom: 38,
    gap: 18,
  },
  topHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  headerLeft: {
    flex: 1,
    gap: 2,
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  dateArrow: {
    padding: 2,
  },
  dateEyebrow: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.textSecondary,
  },
  pageHeadline: {
    fontSize: 24,
    fontWeight: "900",
    color: theme.colors.textPrimary,
    letterSpacing: -0.4,
  },
  caloriePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    ...theme.shadows.card,
  },
  caloriePillText: {
    fontSize: 12,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  toastBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radii.input,
    backgroundColor: theme.colors.surfaceTint,
  },
  toastText: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.accentDark,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: theme.radii.input,
    backgroundColor: theme.colors.dangerBg,
  },
  errorBannerText: {
    flex: 1,
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.danger,
  },
  retryText: {
    fontSize: 13,
    fontWeight: "800",
    color: theme.colors.danger,
    marginLeft: 10,
  },
  loadingBox: {
    paddingVertical: 64,
    alignItems: "center",
  },
  ringSection: {
    paddingVertical: 6,
    alignItems: "center",
  },
  segmentedDock: {
    flexDirection: "row",
    backgroundColor: theme.colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
    paddingVertical: 14,
    ...theme.shadows.card,
  },
  dockSegment: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
    gap: 4,
  },
  dockDivider: {
    borderRightWidth: 1,
    borderRightColor: theme.colors.border,
  },
  dockValue: {
    fontSize: 15,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  miniTrack: {
    width: "76%",
    height: 4,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceMuted,
    overflow: "hidden",
  },
  miniFill: {
    height: "100%",
    borderRadius: 999,
  },
  dockLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },
  dockGoal: {
    fontSize: 10,
    fontWeight: "600",
    color: theme.colors.textMuted,
  },
  targetsIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: theme.colors.surfaceTint,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 1,
  },
  mealsSection: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 2,
    marginBottom: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  sectionProgress: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.textSecondary,
  },
  mealCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: theme.colors.border,
    padding: 14,
    gap: 10,
    ...theme.shadows.card,
  },
  mealRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  mealIconBox: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  mealIconBoxActive: {
    backgroundColor: theme.colors.surfaceTint,
  },
  mealCopy: {
    flex: 1,
    gap: 2,
  },
  mealOverline: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
  },
  mealTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  mealActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  repeatIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  addCircleBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: theme.colors.accentDark,
    alignItems: "center",
    justifyContent: "center",
  },
  addCircleBtnLogged: {
    backgroundColor: theme.colors.surfaceTint,
  },
  entriesList: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
    paddingTop: 10,
  },
  entryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: theme.radii.input,
    backgroundColor: theme.colors.surfaceMuted,
  },
  entryLeft: {
    flex: 1,
    gap: 2,
  },
  entryName: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.textPrimary,
  },
  entrySub: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  entryKcal: {
    fontSize: 13,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
});
