import { addDays, format, isToday, isYesterday, subDays } from "date-fns";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import {
  type DossierBookmarkItem,
  DossierBookShell,
} from "../../../components/graal/DossierBook";
import { PixelIcon, type PixelIconName } from "../../../components/graal/PixelArt";
import { MoreToolsModal } from "../../../components/MoreToolsModal";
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
  getSuggestedTargetsForCharacter,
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
import { CharacterToolId } from "../../../src/modules/tools/registry";
import {
  getRecentToolOrder,
  useToolOrderStore,
} from "../../../src/modules/tools/useToolOrderStore";
import { tokens } from "../../../src/theme/tokens";

const MEAL_ICONS: Record<MealType, PixelIconName> = {
  breakfast: "lantern",
  lunch: "fist",
  dinner: "moon",
  snack: "bomb",
};

function clampPercent(value: number, target: number): number {
  if (target <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round((value / target) * 100)));
}

export default function CharacterNutritionScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const characterId = Array.isArray(id) ? id[0] : id;
  const { user } = useAuth();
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
          router.replace({
            pathname: "/characters/[id]/progress",
            params: { id: characterId ?? "" },
          });
          return;
        case "nutrition":
          return;
      }
    },
    [characterId, recordToolUse, router]
  );

  const bookmarks = useMemo<DossierBookmarkItem[]>(
    () => [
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
        sub: "History",
        icon: "sword",
        ribbonBg: tokens.colors.rarity.blueShade,
        ribbonLeft: tokens.colors.semantic.pondBlue,
        ribbonRight: tokens.colors.rarity.blueDeep,
        textColor: tokens.colors.text.onDark,
        subColor: tokens.colors.semantic.pondBlueLight,
        iconColor: tokens.colors.semantic.pondBlueLight,
        height: 88,
        pageDepth: 2,
        onPress: () => router.replace(`/characters/${characterId ?? ""}/history`),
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
    ],
    [characterId, router]
  );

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
    ? "Today"
    : isYesterday(selectedDate)
      ? "Yesterday"
      : format(selectedDate, "EEE, MMM d");

  const effectiveTarget = useMemo<MacroTotals>(
    () =>
      target ??
      getSuggestedTargetsForCharacter(character?.goal, character?.training_days ?? 4),
    [character?.goal, character?.training_days, target]
  );

  const proteinRemaining = Math.round(effectiveTarget.protein_g - totals.protein_g);
  const caloriesRemaining = Math.round(effectiveTarget.calories - totals.calories);
  const proteinProgress =
    effectiveTarget.protein_g > 0 ? totals.protein_g / effectiveTarget.protein_g : 0;
  const isProteinHit = proteinRemaining <= 0;

  const ringHeadlineValue = isProteinHit
    ? `${Math.round(totals.protein_g)}g`
    : `${proteinRemaining}g`;

  const ringHeadlineLabel = isProteinHit
    ? "protein target hit"
    : "protein left";

  const ringSublabel =
    caloriesRemaining >= 0
      ? `${caloriesRemaining} kcal left — Tap to log`
      : `${Math.abs(caloriesRemaining)} kcal over — Tap to log`;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <DossierBookShell
        title="NUTRITION"
        subtitle={character?.name ? `${character.name} — ${dateTitle}` : dateTitle}
        activeBookmark="tools"
        onBack={() => router.back()}
        backAccessibilityLabel="Back to overview"
        bookmarks={bookmarks}
        ruledLineCount={26}
        rightStamp={
          <Pressable
            style={({ pressed }) => [styles.calorieStamp, pressed && styles.pressed]}
            onPress={() => setIsTargetsOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Edit daily targets"
          >
            <Text style={[styles.calorieStampText, tokens.typography.crispPixelText]}>
              {totals.calories}/{effectiveTarget.calories}
            </Text>
          </Pressable>
        }
      >
        {/* Date Stepper Bar */}
        <View style={styles.dateStepperBar}>
          <Pressable
            onPress={() => setSelectedDate((d) => subDays(d, 1))}
            style={({ pressed }) => [styles.dateArrowBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Previous day"
          >
            <View style={styles.flipLeft}>
              <PixelIcon name="chevron" color={tokens.colors.text.onLight} pixelSize={2} />
            </View>
          </Pressable>

          <Pressable
            onPress={() => setSelectedDate(new Date())}
            style={styles.dateCenterBtn}
            accessibilityRole="button"
          >
            <Text style={[styles.pageHeadline, tokens.typography.crispPixelText]}>
              {dateTitle}
            </Text>
            <Text style={styles.dateEyebrow}>{format(selectedDate, "EEE, MMM d")}</Text>
          </Pressable>

          <Pressable
            onPress={() => setSelectedDate((d) => addDays(d, 1))}
            style={({ pressed }) => [styles.dateArrowBtn, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel="Next day"
          >
            <PixelIcon name="chevron" color={tokens.colors.text.onLight} pixelSize={2} />
          </Pressable>
        </View>

        {statusMessage ? (
          <View style={styles.toastBanner}>
            <PixelIcon
              name="check"
              color={tokens.colors.semantic.gralatGreenLight}
              pixelSize={1}
            />
            <Text style={styles.toastText}>{statusMessage}</Text>
          </View>
        ) : null}

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorBannerText}>{error}</Text>
            <Pressable onPress={() => void loadNutritionData()}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        {isLoading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={tokens.colors.surfaces.meadowBase} />
          </View>
        ) : (
          <View style={styles.bodyStack}>
            {/* Segmented Protein & Calories Plate */}
            <MacroRing
              progress={proteinProgress}
              headlineValue={ringHeadlineValue}
              headlineLabel={ringHeadlineLabel}
              sublabel={ringSublabel}
              isGoalHit={isProteinHit}
              onPress={() => setAddModalMeal(nextMealToLog)}
            />

            {/* 4-Column Macro & Targets Ledger */}
            <View style={styles.segmentedDock}>
              {(
                [
                  {
                    key: "protein",
                    label: "Protein",
                    value: `${Math.round(totals.protein_g)}g`,
                    goal: `/${effectiveTarget.protein_g}g`,
                    pct: clampPercent(totals.protein_g, effectiveTarget.protein_g),
                    color: tokens.colors.semantic.gralatGreen,
                  },
                  {
                    key: "carbs",
                    label: "Carbs",
                    value: `${Math.round(totals.carbs_g)}g`,
                    goal: `/${effectiveTarget.carbs_g}g`,
                    pct: clampPercent(totals.carbs_g, effectiveTarget.carbs_g),
                    color: tokens.colors.semantic.gralatGold,
                  },
                  {
                    key: "fat",
                    label: "Fat",
                    value: `${Math.round(totals.fat_g)}g`,
                    goal: `/${effectiveTarget.fat_g}g`,
                    pct: clampPercent(totals.fat_g, effectiveTarget.fat_g),
                    color: tokens.colors.semantic.pondBlue,
                  },
                ] as const
              ).map((macro) => (
                <Pressable
                  key={macro.key}
                  style={({ pressed }) => [
                    styles.dockSegment,
                    styles.dockDivider,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => setIsTargetsOpen(true)}
                  accessibilityRole="button"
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
                </Pressable>
              ))}

              <Pressable
                style={({ pressed }) => [styles.dockSegment, pressed && styles.pressed]}
                onPress={() => setIsTargetsOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Daily Targets"
              >
                <View style={styles.targetsIconWrap}>
                  <PixelIcon
                    name="shield"
                    color={tokens.colors.semantic.gralatGold}
                    pixelSize={1}
                  />
                </View>
                <Text style={styles.dockLabel}>Targets</Text>
                <Text style={styles.dockGoal}>{target ? "Edit" : "Set"}</Text>
              </Pressable>
            </View>

            {/* Today's Meals Section */}
            <View style={styles.mealsSection}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, tokens.typography.crispPixelText]}>
                  TODAY&apos;S MEALS
                </Text>
                <Text style={styles.sectionProgress}>
                  {completedMealCount}/{MEAL_TYPES.length} logged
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
                        <PixelIcon
                          name={MEAL_ICONS[meal.key]}
                          pixelSize={2}
                          color={
                            hasItems
                              ? tokens.colors.semantic.gralatGold
                              : tokens.colors.text.mutedOnDark
                          }
                        />
                      </View>

                      <View style={styles.mealCopy}>
                        <Text style={styles.mealTitle}>{meal.label}</Text>
                        <Text style={styles.mealOverline} numberOfLines={1}>
                          {hasItems
                            ? `${mealTotals.calories} kcal — P ${mealTotals.protein_g}g / C ${mealTotals.carbs_g}g / F ${mealTotals.fat_g}g`
                            : "Tap + to log food"}
                        </Text>
                      </View>

                      <View style={styles.mealActions}>
                        <Pressable
                          style={({ pressed }) => [
                            styles.repeatBtn,
                            pressed && styles.pressed,
                            Platform.OS === "web"
                              ? ({ outlineStyle: "none" } as object)
                              : null,
                          ]}
                          onPress={() => void handleRepeatMeal(meal.key, meal.label)}
                          disabled={isSubmitting}
                          accessibilityRole="button"
                          accessibilityLabel={`Repeat last ${meal.label}`}
                        >
                          <Text style={styles.repeatBtnText}>Last</Text>
                        </Pressable>

                        <Pressable
                          style={({ pressed }) => [
                            styles.addBtn,
                            hasItems && styles.addBtnLogged,
                            pressed && styles.pressed,
                            Platform.OS === "web"
                              ? ({ outlineStyle: "none" } as object)
                              : null,
                          ]}
                          onPress={() => setAddModalMeal(meal.key)}
                          accessibilityRole="button"
                          accessibilityLabel={`Add food to ${meal.label}`}
                        >
                          <PixelIcon
                            name="plus"
                            pixelSize={1}
                            color={
                              hasItems
                                ? tokens.colors.text.onLight
                                : tokens.colors.text.onDark
                            }
                          />
                        </Pressable>
                      </View>
                    </View>

                    {hasItems ? (
                      <View style={styles.entriesList}>
                        {items.map((entry) => (
                          <Pressable
                            key={entry.id}
                            style={({ pressed }) => [
                              styles.entryRow,
                              pressed && styles.pressed,
                            ]}
                            onPress={() => setEditingEntry(entry)}
                            accessibilityRole="button"
                          >
                            <View style={styles.entryLeft}>
                              <Text style={styles.entryName} numberOfLines={1}>
                                {entry.name}
                              </Text>
                              <Text style={styles.entrySub}>
                                {entry.grams}g — P {entry.protein_g}g / C {entry.carbs_g}g / F{" "}
                                {entry.fat_g}g
                              </Text>
                            </View>
                            <Text style={styles.entryKcal}>
                              {Math.round(entry.calories)} kcal
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        )}
      </DossierBookShell>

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
  pressed: {
    opacity: 0.82,
  },
  calorieStamp: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  calorieStampText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    lineHeight: 11,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  dateStepperBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 4,
    marginBottom: tokens.spacing.sm + 2,
  },
  dateArrowBtn: {
    width: 44,
    height: 44,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  flipLeft: {
    transform: [{ scaleX: -1 }],
  },
  dateCenterBtn: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  pageHeadline: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  dateEyebrow: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  toastBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: tokens.spacing.sm + 4,
    paddingVertical: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    marginBottom: tokens.spacing.sm,
  },
  toastText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: tokens.spacing.sm + 4,
    paddingVertical: tokens.spacing.sm,
    backgroundColor: tokens.colors.rarity.redDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    marginBottom: tokens.spacing.sm,
  },
  errorBannerText: {
    flex: 1,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.onDark,
  },
  retryText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    marginLeft: 10,
  },
  loadingBox: {
    paddingVertical: 56,
    alignItems: "center",
  },
  bodyStack: {
    gap: tokens.spacing.md,
  },
  segmentedDock: {
    flexDirection: "row",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingVertical: tokens.spacing.sm + 2,
  },
  dockSegment: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
    gap: 4,
  },
  dockDivider: {
    borderRightWidth: 1,
    borderRightColor: tokens.colors.surfaces.oakDark,
  },
  dockValue: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  miniTrack: {
    width: "76%",
    height: 5,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  miniFill: {
    height: "100%",
  },
  dockLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 10,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  dockGoal: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 10,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  targetsIconWrap: {
    width: 26,
    height: 26,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  mealsSection: {
    gap: tokens.spacing.sm + 2,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  sectionProgress: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  mealCard: {
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.sm + 4,
    gap: tokens.spacing.sm,
  },
  mealRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm + 2,
  },
  mealIconBox: {
    width: 40,
    height: 40,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  mealIconBoxActive: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  mealCopy: {
    flex: 1,
    gap: 2,
  },
  mealTitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  mealOverline: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  mealActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  repeatBtn: {
    minHeight: 38,
    paddingHorizontal: 8,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.oakDark,
    alignItems: "center",
    justifyContent: "center",
  },
  repeatBtnText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  addBtn: {
    width: 38,
    height: 38,
    backgroundColor: tokens.colors.surfaces.meadowBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnLogged: {
    backgroundColor: tokens.colors.surfaces.oakLight,
  },
  entriesList: {
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: tokens.colors.surfaces.oakDark,
    paddingTop: tokens.spacing.sm,
  },
  entryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
    paddingVertical: 8,
    paddingHorizontal: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.cobbleDark,
  },
  entryLeft: {
    flex: 1,
    gap: 2,
  },
  entryName: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  entrySub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  entryKcal: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "700",
    color: tokens.colors.surfaces.meadowDeep,
  },
});
