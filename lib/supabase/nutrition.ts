import { supabase } from "./client";

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";
export type FoodSource = "custom" | "usda" | "openfoodfacts";

export const MEAL_TYPES: { key: MealType; label: string }[] = [
  { key: "breakfast", label: "Breakfast" },
  { key: "lunch", label: "Lunch" },
  { key: "dinner", label: "Dinner" },
  { key: "snack", label: "Snacks" },
];

export interface MacroTotals {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface Per100gMacros {
  kcal_per_100g: number;
  protein_per_100g: number;
  carbs_per_100g: number;
  fat_per_100g: number;
}

export interface NutritionTarget {
  character_id: string;
  user_id: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  created_at: string;
  updated_at: string;
}

export interface UpsertNutritionTargetInput {
  character_id: string;
  user_id: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export interface FoodItem extends Per100gMacros {
  id: string;
  user_id: string;
  source: FoodSource;
  external_id: string | null;
  barcode: string | null;
  name: string;
  brand: string | null;
  default_serving_g: number;
  created_at: string;
  updated_at: string;
}

export interface CreateFoodInput extends Per100gMacros {
  user_id: string;
  source?: FoodSource;
  external_id?: string | null;
  barcode?: string | null;
  name: string;
  brand?: string | null;
  default_serving_g?: number;
}

export interface Recipe extends Per100gMacros {
  id: string;
  user_id: string;
  name: string;
  total_weight_g: number;
  created_at: string;
  updated_at: string;
}

export interface RecipeIngredient extends Per100gMacros {
  id: string;
  recipe_id: string;
  food_id: string | null;
  food_name: string;
  grams: number;
  created_at: string;
}

export interface RecipeWithIngredients extends Recipe {
  recipe_ingredients: RecipeIngredient[];
}

export interface CreateRecipeIngredientInput extends Per100gMacros {
  food_id?: string | null;
  food_name: string;
  grams: number;
}

export interface CreateRecipeInput {
  user_id: string;
  name: string;
  total_weight_g: number;
  ingredients: CreateRecipeIngredientInput[];
}

export interface FoodLogEntry extends MacroTotals {
  id: string;
  character_id: string;
  user_id: string;
  logged_date: string;
  meal_type: MealType;
  food_id: string | null;
  recipe_id: string | null;
  name: string;
  grams: number;
  created_at: string;
  updated_at: string;
}

export interface LogFoodEntryInput extends MacroTotals {
  character_id: string;
  user_id: string;
  logged_date: string;
  meal_type: MealType;
  food_id?: string | null;
  recipe_id?: string | null;
  name: string;
  grams: number;
}

export interface RecentFoodSuggestion extends Per100gMacros {
  key: string;
  name: string;
  food_id: string | null;
  recipe_id: string | null;
  last_grams: number;
  times_logged: number;
  last_logged_at: string;
}

export interface DailyNutritionSummary {
  target: NutritionTarget | null;
  totals: MacroTotals;
  remaining: MacroTotals | null;
  entryCount: number;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function calculateMacrosForGrams(
  per100g: Per100gMacros,
  grams: number
): MacroTotals {
  const factor = Math.max(0, grams) / 100;
  return {
    calories: Math.round(per100g.kcal_per_100g * factor),
    protein_g: round1(per100g.protein_per_100g * factor),
    carbs_g: round1(per100g.carbs_per_100g * factor),
    fat_g: round1(per100g.fat_per_100g * factor),
  };
}

export function sumFoodLogMacros(logs: Pick<FoodLogEntry, keyof MacroTotals>[]): MacroTotals {
  let calories = 0;
  let protein_g = 0;
  let carbs_g = 0;
  let fat_g = 0;

  for (const log of logs) {
    calories += Number(log.calories) || 0;
    protein_g += Number(log.protein_g) || 0;
    carbs_g += Number(log.carbs_g) || 0;
    fat_g += Number(log.fat_g) || 0;
  }

  return {
    calories: Math.round(calories),
    protein_g: round1(protein_g),
    carbs_g: round1(carbs_g),
    fat_g: round1(fat_g),
  };
}

export function calculateRecipePer100g(
  ingredients: CreateRecipeIngredientInput[],
  totalWeightG: number
): Per100gMacros {
  if (totalWeightG <= 0) {
    return {
      kcal_per_100g: 0,
      protein_per_100g: 0,
      carbs_per_100g: 0,
      fat_per_100g: 0,
    };
  }

  let totalKcal = 0;
  let totalProtein = 0;
  let totalCarbs = 0;
  let totalFat = 0;

  for (const ing of ingredients) {
    const factor = ing.grams / 100;
    totalKcal += ing.kcal_per_100g * factor;
    totalProtein += ing.protein_per_100g * factor;
    totalCarbs += ing.carbs_per_100g * factor;
    totalFat += ing.fat_per_100g * factor;
  }

  const scale = 100 / totalWeightG;
  return {
    kcal_per_100g: round2(totalKcal * scale),
    protein_per_100g: round2(totalProtein * scale),
    carbs_per_100g: round2(totalCarbs * scale),
    fat_per_100g: round2(totalFat * scale),
  };
}

export function getSuggestedTargetsForCharacter(
  goal: string | null | undefined,
  trainingDays: number
): MacroTotals {
  const normalizedGoal = (goal ?? "").toLowerCase();
  const activeBonus = Math.max(0, Math.min(trainingDays, 7) - 3) * 75;

  let calories = 2200 + activeBonus;
  let protein_g = 170;
  let fat_g = 65;

  if (normalizedGoal.includes("bulk") || normalizedGoal.includes("mass") || normalizedGoal.includes("gain")) {
    calories = 2750 + activeBonus;
    protein_g = 180;
    fat_g = 75;
  } else if (normalizedGoal.includes("cut") || normalizedGoal.includes("lose") || normalizedGoal.includes("lean")) {
    calories = 2050 + activeBonus;
    protein_g = 180;
    fat_g = 60;
  }

  const carbs_g = Math.max(50, Math.round((calories - protein_g * 4 - fat_g * 9) / 4));
  return { calories, protein_g, carbs_g, fat_g };
}

function normalizeTargetRow(row: NutritionTarget): NutritionTarget {
  return {
    ...row,
    calories: Number(row.calories),
    protein_g: Number(row.protein_g),
    carbs_g: Number(row.carbs_g),
    fat_g: Number(row.fat_g),
  };
}

function normalizeFoodRow(row: FoodItem): FoodItem {
  return {
    ...row,
    kcal_per_100g: Number(row.kcal_per_100g),
    protein_per_100g: Number(row.protein_per_100g),
    carbs_per_100g: Number(row.carbs_per_100g),
    fat_per_100g: Number(row.fat_per_100g),
    default_serving_g: Number(row.default_serving_g),
  };
}

function normalizeLogRow(row: FoodLogEntry): FoodLogEntry {
  return {
    ...row,
    grams: Number(row.grams),
    calories: Number(row.calories),
    protein_g: Number(row.protein_g),
    carbs_g: Number(row.carbs_g),
    fat_g: Number(row.fat_g),
  };
}

export async function fetchNutritionTarget(
  characterId: string
): Promise<NutritionTarget | null> {
  if (!characterId) {
    return null;
  }

  const { data, error } = await supabase
    .from("nutrition_targets")
    .select("*")
    .eq("character_id", characterId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? normalizeTargetRow(data as NutritionTarget) : null;
}

export async function upsertNutritionTarget(
  input: UpsertNutritionTargetInput
): Promise<NutritionTarget> {
  const payload = {
    character_id: input.character_id,
    user_id: input.user_id,
    calories: Math.max(0, Math.round(input.calories)),
    protein_g: Math.max(0, round1(input.protein_g)),
    carbs_g: Math.max(0, round1(input.carbs_g)),
    fat_g: Math.max(0, round1(input.fat_g)),
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("nutrition_targets")
    .upsert(payload, { onConflict: "character_id" })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return normalizeTargetRow(data as NutritionTarget);
}

export async function fetchDailyFoodLogs(
  characterId: string,
  loggedDate: string = formatLocalDateKey()
): Promise<FoodLogEntry[]> {
  if (!characterId) {
    return [];
  }

  const { data, error } = await supabase
    .from("food_logs")
    .select("*")
    .eq("character_id", characterId)
    .eq("logged_date", loggedDate)
    .order("created_at", { ascending: true });

  if (error) {
    throw error;
  }

  return ((data ?? []) as FoodLogEntry[]).map(normalizeLogRow);
}

export async function fetchDailyNutritionSummary(
  characterId: string,
  loggedDate: string = formatLocalDateKey()
): Promise<DailyNutritionSummary> {
  const [target, logs] = await Promise.all([
    fetchNutritionTarget(characterId),
    fetchDailyFoodLogs(characterId, loggedDate),
  ]);

  const totals = sumFoodLogMacros(logs);
  const remaining = target
    ? {
        calories: Math.round(target.calories - totals.calories),
        protein_g: round1(target.protein_g - totals.protein_g),
        carbs_g: round1(target.carbs_g - totals.carbs_g),
        fat_g: round1(target.fat_g - totals.fat_g),
      }
    : null;

  return {
    target,
    totals,
    remaining,
    entryCount: logs.length,
  };
}

export async function logFoodEntry(
  input: LogFoodEntryInput
): Promise<FoodLogEntry> {
  const payload = {
    character_id: input.character_id,
    user_id: input.user_id,
    logged_date: input.logged_date,
    meal_type: input.meal_type,
    food_id: input.food_id ?? null,
    recipe_id: input.recipe_id ?? null,
    name: input.name.trim(),
    grams: Math.max(0.1, round1(input.grams)),
    calories: Math.max(0, round1(input.calories)),
    protein_g: Math.max(0, round1(input.protein_g)),
    carbs_g: Math.max(0, round1(input.carbs_g)),
    fat_g: Math.max(0, round1(input.fat_g)),
  };

  const { data, error } = await supabase
    .from("food_logs")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return normalizeLogRow(data as FoodLogEntry);
}

export async function updateFoodLogGrams(
  entry: FoodLogEntry,
  nextGrams: number
): Promise<FoodLogEntry> {
  const safeGrams = Math.max(0.1, round1(nextGrams));
  const ratio = entry.grams > 0 ? safeGrams / entry.grams : 1;

  const { data, error } = await supabase
    .from("food_logs")
    .update({
      grams: safeGrams,
      calories: Math.round(entry.calories * ratio),
      protein_g: round1(entry.protein_g * ratio),
      carbs_g: round1(entry.carbs_g * ratio),
      fat_g: round1(entry.fat_g * ratio),
      updated_at: new Date().toISOString(),
    })
    .eq("id", entry.id)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return normalizeLogRow(data as FoodLogEntry);
}

export async function deleteFoodLogEntry(logId: string): Promise<void> {
  const { error } = await supabase.from("food_logs").delete().eq("id", logId);

  if (error) {
    throw error;
  }
}

export async function repeatLastMeal(
  characterId: string,
  userId: string,
  targetDate: string,
  mealType: MealType
): Promise<FoodLogEntry[]> {
  const { data: latestRow, error: latestError } = await supabase
    .from("food_logs")
    .select("logged_date")
    .eq("character_id", characterId)
    .eq("meal_type", mealType)
    .lt("logged_date", targetDate)
    .order("logged_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (latestError) {
    throw latestError;
  }

  if (!latestRow?.logged_date) {
    return [];
  }

  const { data: priorRows, error: priorError } = await supabase
    .from("food_logs")
    .select("*")
    .eq("character_id", characterId)
    .eq("meal_type", mealType)
    .eq("logged_date", latestRow.logged_date)
    .order("created_at", { ascending: true });

  if (priorError) {
    throw priorError;
  }

  const entries = (priorRows ?? []) as FoodLogEntry[];
  if (entries.length === 0) {
    return [];
  }

  const clones = entries.map((item) => ({
    character_id: characterId,
    user_id: userId,
    logged_date: targetDate,
    meal_type: mealType,
    food_id: item.food_id,
    recipe_id: item.recipe_id,
    name: item.name,
    grams: Number(item.grams),
    calories: Number(item.calories),
    protein_g: Number(item.protein_g),
    carbs_g: Number(item.carbs_g),
    fat_g: Number(item.fat_g),
  }));

  const { data: inserted, error: insertError } = await supabase
    .from("food_logs")
    .insert(clones)
    .select("*");

  if (insertError) {
    throw insertError;
  }

  return ((inserted ?? []) as FoodLogEntry[]).map(normalizeLogRow);
}

export async function fetchUserFoods(
  userId: string,
  searchQuery?: string
): Promise<FoodItem[]> {
  if (!userId) {
    return [];
  }

  let query = supabase
    .from("foods")
    .select("*")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false })
    .limit(60);

  const trimmed = searchQuery?.trim();
  if (trimmed) {
    query = query.ilike("name", `%${trimmed}%`);
  }

  const { data, error } = await query;

  if (error) {
    throw error;
  }

  return ((data ?? []) as FoodItem[]).map(normalizeFoodRow);
}

export async function createCustomFood(
  input: CreateFoodInput
): Promise<FoodItem> {
  const payload = {
    user_id: input.user_id,
    source: input.source ?? "custom",
    external_id: input.external_id ?? null,
    barcode: input.barcode ?? null,
    name: input.name.trim(),
    brand: input.brand?.trim() || null,
    kcal_per_100g: Math.max(0, round2(input.kcal_per_100g)),
    protein_per_100g: Math.max(0, round2(input.protein_per_100g)),
    carbs_per_100g: Math.max(0, round2(input.carbs_per_100g)),
    fat_per_100g: Math.max(0, round2(input.fat_per_100g)),
    default_serving_g: Math.max(1, round1(input.default_serving_g ?? 100)),
  };

  const { data, error } = await supabase
    .from("foods")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return normalizeFoodRow(data as FoodItem);
}

export async function upsertExternalFood(
  input: CreateFoodInput & { source: Exclude<FoodSource, "custom">; external_id: string }
): Promise<FoodItem> {
  const { data: existing, error: existingError } = await supabase
    .from("foods")
    .select("*")
    .eq("user_id", input.user_id)
    .eq("source", input.source)
    .eq("external_id", input.external_id)
    .maybeSingle();

  if (existingError) {
    throw existingError;
  }

  if (existing) {
    return normalizeFoodRow(existing as FoodItem);
  }

  return createCustomFood(input);
}

export async function deleteFood(foodId: string): Promise<void> {
  const { error } = await supabase.from("foods").delete().eq("id", foodId);
  if (error) {
    throw error;
  }
}

export async function fetchRecentFoodSuggestions(
  userId: string,
  limit = 20
): Promise<RecentFoodSuggestion[]> {
  if (!userId) {
    return [];
  }

  const { data, error } = await supabase
    .from("food_logs")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(150);

  if (error) {
    throw error;
  }

  const byKey = new Map<string, RecentFoodSuggestion>();

  for (const raw of (data ?? []) as FoodLogEntry[]) {
    const row = normalizeLogRow(raw);
    if (row.grams <= 0) {
      continue;
    }

    const key = row.recipe_id
      ? `recipe:${row.recipe_id}`
      : row.food_id
        ? `food:${row.food_id}`
        : `name:${row.name.toLowerCase()}`;

    const existing = byKey.get(key);
    if (existing) {
      existing.times_logged += 1;
      continue;
    }

    const scale = 100 / row.grams;
    byKey.set(key, {
      key,
      name: row.name,
      food_id: row.food_id,
      recipe_id: row.recipe_id,
      last_grams: row.grams,
      times_logged: 1,
      last_logged_at: row.created_at,
      kcal_per_100g: round2(row.calories * scale),
      protein_per_100g: round2(row.protein_g * scale),
      carbs_per_100g: round2(row.carbs_g * scale),
      fat_per_100g: round2(row.fat_g * scale),
    });
  }

  return Array.from(byKey.values()).slice(0, limit);
}

export async function fetchRecipesWithIngredients(
  userId: string
): Promise<RecipeWithIngredients[]> {
  if (!userId) {
    return [];
  }

  const { data, error } = await supabase
    .from("recipes")
    .select("*, recipe_ingredients(*)")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) {
    throw error;
  }

  return ((data ?? []) as RecipeWithIngredients[]).map((recipe) => ({
    ...recipe,
    total_weight_g: Number(recipe.total_weight_g),
    kcal_per_100g: Number(recipe.kcal_per_100g),
    protein_per_100g: Number(recipe.protein_per_100g),
    carbs_per_100g: Number(recipe.carbs_per_100g),
    fat_per_100g: Number(recipe.fat_per_100g),
    recipe_ingredients: (recipe.recipe_ingredients ?? []).map((ing) => ({
      ...ing,
      grams: Number(ing.grams),
      kcal_per_100g: Number(ing.kcal_per_100g),
      protein_per_100g: Number(ing.protein_per_100g),
      carbs_per_100g: Number(ing.carbs_per_100g),
      fat_per_100g: Number(ing.fat_per_100g),
    })),
  }));
}

export async function createRecipe(
  input: CreateRecipeInput
): Promise<RecipeWithIngredients> {
  const per100g = calculateRecipePer100g(input.ingredients, input.total_weight_g);

  const { data: recipeData, error: recipeError } = await supabase
    .from("recipes")
    .insert({
      user_id: input.user_id,
      name: input.name.trim(),
      total_weight_g: Math.max(1, round1(input.total_weight_g)),
      ...per100g,
    })
    .select("*")
    .single();

  if (recipeError) {
    throw recipeError;
  }

  const recipe = recipeData as Recipe;
  let insertedIngredients: RecipeIngredient[] = [];

  if (input.ingredients.length > 0) {
    const ingredientRows = input.ingredients.map((ing) => ({
      recipe_id: recipe.id,
      food_id: ing.food_id ?? null,
      food_name: ing.food_name.trim(),
      grams: Math.max(0.1, round1(ing.grams)),
      kcal_per_100g: Math.max(0, round2(ing.kcal_per_100g)),
      protein_per_100g: Math.max(0, round2(ing.protein_per_100g)),
      carbs_per_100g: Math.max(0, round2(ing.carbs_per_100g)),
      fat_per_100g: Math.max(0, round2(ing.fat_per_100g)),
    }));

    const { data: ingData, error: ingError } = await supabase
      .from("recipe_ingredients")
      .insert(ingredientRows)
      .select("*");

    if (ingError) {
      throw ingError;
    }

    insertedIngredients = (ingData ?? []) as RecipeIngredient[];
  }

  return {
    ...recipe,
    total_weight_g: Number(recipe.total_weight_g),
    kcal_per_100g: Number(recipe.kcal_per_100g),
    protein_per_100g: Number(recipe.protein_per_100g),
    carbs_per_100g: Number(recipe.carbs_per_100g),
    fat_per_100g: Number(recipe.fat_per_100g),
    recipe_ingredients: insertedIngredients,
  };
}

export async function deleteRecipe(recipeId: string): Promise<void> {
  const { error } = await supabase.from("recipes").delete().eq("id", recipeId);
  if (error) {
    throw error;
  }
}
