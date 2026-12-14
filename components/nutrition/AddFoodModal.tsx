import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  calculateMacrosForGrams,
  calculateRecipePer100g,
  CreateFoodInput,
  CreateRecipeIngredientInput,
  CreateRecipeInput,
  FoodItem,
  MEAL_TYPES,
  MealType,
  Per100gMacros,
  RecentFoodSuggestion,
  RecipeWithIngredients,
} from "../../lib/supabase/nutrition";
import { theme } from "../../src/theme/theme";

type AddTab = "recent" | "foods" | "recipes" | "custom";

interface SelectedCandidate extends Per100gMacros {
  name: string;
  subtitle?: string | null;
  food_id: string | null;
  recipe_id: string | null;
  suggestedGrams: number;
}

interface AddFoodModalProps {
  visible: boolean;
  mealType: MealType;
  userId: string;
  recentSuggestions: RecentFoodSuggestion[];
  foods: FoodItem[];
  recipes: RecipeWithIngredients[];
  isSubmitting: boolean;
  onClose: () => void;
  onLogFood: (payload: {
    meal_type: MealType;
    food_id?: string | null;
    recipe_id?: string | null;
    name: string;
    grams: number;
    per100g: Per100gMacros;
  }) => Promise<void>;
  onCreateCustomFood: (
    input: CreateFoodInput,
    logImmediately: { grams: number; mealType: MealType } | null
  ) => Promise<FoodItem | null>;
  onCreateRecipe: (input: CreateRecipeInput) => Promise<RecipeWithIngredients | null>;
}

function parseNum(raw: string): number {
  const n = Number.parseFloat(raw.replace(",", "."));
  return Number.isFinite(n) && n >= 0 ? n : 0;
}

export function AddFoodModal({
  visible,
  mealType,
  userId,
  recentSuggestions,
  foods,
  recipes,
  isSubmitting,
  onClose,
  onLogFood,
  onCreateCustomFood,
  onCreateRecipe,
}: AddFoodModalProps) {
  const [activeTab, setActiveTab] = useState<AddTab>("recent");
  const [searchQuery, setSearchQuery] = useState("");
  const [selected, setSelected] = useState<SelectedCandidate | null>(null);
  const [gramsText, setGramsText] = useState("100");
  const [formError, setFormError] = useState<string | null>(null);

  // Custom food form state
  const [customName, setCustomName] = useState("");
  const [customBrand, setCustomBrand] = useState("");
  const [customKcal, setCustomKcal] = useState("");
  const [customProtein, setCustomProtein] = useState("");
  const [customCarbs, setCustomCarbs] = useState("");
  const [customFat, setCustomFat] = useState("");
  const [customServing, setCustomServing] = useState("100");

  // Recipe builder state
  const [isBuildingRecipe, setIsBuildingRecipe] = useState(false);
  const [recipeName, setRecipeName] = useState("");
  const [recipeTotalWeight, setRecipeTotalWeight] = useState("");
  const [recipeIngredients, setRecipeIngredients] = useState<CreateRecipeIngredientInput[]>([]);
  const [ingredientGramsDraft, setIngredientGramsDraft] = useState("100");

  const mealLabel = useMemo(
    () => MEAL_TYPES.find((m) => m.key === mealType)?.label ?? "Meal",
    [mealType]
  );

  useEffect(() => {
    if (!visible) {
      return;
    }
    setActiveTab(recentSuggestions.length > 0 ? "recent" : "foods");
    setSearchQuery("");
    setSelected(null);
    setGramsText("100");
    setFormError(null);
    setIsBuildingRecipe(false);
  }, [recentSuggestions.length, visible]);

  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return foods;
    }
    return foods.filter(
      (f) =>
        f.name.toLowerCase().includes(q) ||
        (f.brand && f.brand.toLowerCase().includes(q))
    );
  }, [foods, searchQuery]);

  const selectCandidate = (candidate: SelectedCandidate) => {
    setSelected(candidate);
    setGramsText(String(candidate.suggestedGrams || 100));
    setFormError(null);
  };

  const handleConfirmLog = async () => {
    if (!selected) {
      return;
    }
    const grams = parseNum(gramsText);
    if (grams <= 0) {
      setFormError("Enter grams greater than 0.");
      return;
    }
    setFormError(null);
    await onLogFood({
      meal_type: mealType,
      food_id: selected.food_id,
      recipe_id: selected.recipe_id,
      name: selected.name,
      grams,
      per100g: {
        kcal_per_100g: selected.kcal_per_100g,
        protein_per_100g: selected.protein_per_100g,
        carbs_per_100g: selected.carbs_per_100g,
        fat_per_100g: selected.fat_per_100g,
      },
    });
  };

  const handleSaveCustomFood = async (andLog: boolean) => {
    const trimmedName = customName.trim();
    if (!trimmedName) {
      setFormError("Enter a food name.");
      return;
    }
    const serving = parseNum(customServing) || 100;
    const protein = parseNum(customProtein);
    const carbs = parseNum(customCarbs);
    const fat = parseNum(customFat);
    const kcalRaw = parseNum(customKcal);
    const kcal = kcalRaw > 0 ? kcalRaw : Math.round(protein * 4 + carbs * 4 + fat * 9);

    setFormError(null);
    const created = await onCreateCustomFood(
      {
        user_id: userId,
        name: trimmedName,
        brand: customBrand.trim() || null,
        kcal_per_100g: kcal,
        protein_per_100g: protein,
        carbs_per_100g: carbs,
        fat_per_100g: fat,
        default_serving_g: serving,
      },
      andLog ? { grams: serving, mealType } : null
    );

    if (created && !andLog) {
      setCustomName("");
      setCustomBrand("");
      setCustomKcal("");
      setCustomProtein("");
      setCustomCarbs("");
      setCustomFat("");
      setCustomServing("100");
      setActiveTab("foods");
    }
  };

  const handleAddIngredientToRecipe = (food: FoodItem) => {
    const g = parseNum(ingredientGramsDraft) || food.default_serving_g || 100;
    setRecipeIngredients((prev) => [
      ...prev,
      {
        food_id: food.id,
        food_name: food.name,
        grams: g,
        kcal_per_100g: food.kcal_per_100g,
        protein_per_100g: food.protein_per_100g,
        carbs_per_100g: food.carbs_per_100g,
        fat_per_100g: food.fat_per_100g,
      },
    ]);
    if (!recipeTotalWeight.trim()) {
      const sumG = recipeIngredients.reduce((acc, item) => acc + item.grams, 0) + g;
      setRecipeTotalWeight(String(Math.round(sumG)));
    }
  };

  const handleSaveRecipe = async () => {
    const trimmed = recipeName.trim();
    if (!trimmed) {
      setFormError("Enter a recipe name.");
      return;
    }
    if (recipeIngredients.length === 0) {
      setFormError("Add at least one ingredient.");
      return;
    }
    const sumGrams = recipeIngredients.reduce((acc, item) => acc + item.grams, 0);
    const totalWeight = parseNum(recipeTotalWeight) || sumGrams;

    setFormError(null);
    const created = await onCreateRecipe({
      user_id: userId,
      name: trimmed,
      total_weight_g: totalWeight,
      ingredients: recipeIngredients,
    });

    if (created) {
      setRecipeName("");
      setRecipeTotalWeight("");
      setRecipeIngredients([]);
      setIsBuildingRecipe(false);
    }
  };

  const selectedGrams = parseNum(gramsText);
  const selectedPreview = selected
    ? calculateMacrosForGrams(selected, selectedGrams)
    : null;

  const recipeSumWeight = recipeIngredients.reduce((acc, item) => acc + item.grams, 0);
  const recipeEffectiveWeight = parseNum(recipeTotalWeight) || recipeSumWeight;
  const recipePreviewPer100g = calculateRecipePer100g(
    recipeIngredients,
    recipeEffectiveWeight
  );

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Add to {mealLabel}</Text>
              <Text style={styles.subtitle}>Log quickly in grams</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.75}>
              <Ionicons name="close" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {selected ? (
            <View style={styles.confirmSection}>
              <TouchableOpacity
                style={styles.backLink}
                onPress={() => setSelected(null)}
                activeOpacity={0.75}
              >
                <Ionicons name="arrow-back" size={16} color={theme.colors.accentDark} />
                <Text style={styles.backLinkText}>Choose another food</Text>
              </TouchableOpacity>

              <Text style={styles.selectedName}>{selected.name}</Text>
              {selected.subtitle ? (
                <Text style={styles.selectedSub}>{selected.subtitle}</Text>
              ) : null}

              <View style={styles.gramInputRow}>
                <TextInput
                  style={styles.gramInput}
                  value={gramsText}
                  onChangeText={setGramsText}
                  keyboardType="decimal-pad"
                  placeholder="100"
                  placeholderTextColor={theme.colors.textMuted}
                />
                <Text style={styles.gramUnit}>grams</Text>
              </View>

              <View style={styles.presetRow}>
                {[selected.suggestedGrams, 100, 150, 200, 250]
                  .filter((val, idx, arr) => val > 0 && arr.indexOf(val) === idx)
                  .slice(0, 4)
                  .map((preset) => (
                    <TouchableOpacity
                      key={preset}
                      style={[
                        styles.presetChip,
                        Number(gramsText) === preset && styles.presetChipActive,
                      ]}
                      onPress={() => setGramsText(String(preset))}
                      activeOpacity={0.75}
                    >
                      <Text
                        style={[
                          styles.presetChipText,
                          Number(gramsText) === preset && styles.presetChipTextActive,
                        ]}
                      >
                        {preset}g
                      </Text>
                    </TouchableOpacity>
                  ))}
              </View>

              {selectedPreview ? (
                <View style={styles.previewStrip}>
                  <View style={styles.previewCol}>
                    <Text style={styles.previewNum}>{selectedPreview.calories}</Text>
                    <Text style={styles.previewLbl}>kcal</Text>
                  </View>
                  <View style={styles.previewCol}>
                    <Text style={[styles.previewNum, styles.proteinText]}>
                      {selectedPreview.protein_g}g
                    </Text>
                    <Text style={styles.previewLbl}>Protein</Text>
                  </View>
                  <View style={styles.previewCol}>
                    <Text style={styles.previewNum}>{selectedPreview.carbs_g}g</Text>
                    <Text style={styles.previewLbl}>Carbs</Text>
                  </View>
                  <View style={styles.previewCol}>
                    <Text style={styles.previewNum}>{selectedPreview.fat_g}g</Text>
                    <Text style={styles.previewLbl}>Fat</Text>
                  </View>
                </View>
              ) : null}

              {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => void handleConfirmLog()}
                disabled={isSubmitting}
                activeOpacity={0.82}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.primaryBtnText}>Log to {mealLabel}</Text>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <>
              <View style={styles.tabsRow}>
                {(
                  [
                    { key: "recent", label: "Recent" },
                    { key: "foods", label: "Foods" },
                    { key: "recipes", label: "Recipes" },
                    { key: "custom", label: "+ Custom" },
                  ] as const
                ).map((tab) => (
                  <TouchableOpacity
                    key={tab.key}
                    style={[styles.tabPill, activeTab === tab.key && styles.tabPillActive]}
                    onPress={() => {
                      setActiveTab(tab.key);
                      setFormError(null);
                      setIsBuildingRecipe(false);
                    }}
                    activeOpacity={0.78}
                  >
                    <Text
                      style={[
                        styles.tabText,
                        activeTab === tab.key && styles.tabTextActive,
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {activeTab === "recent" ? (
                <ScrollView
                  style={styles.listScroll}
                  contentContainerStyle={styles.listContent}
                  showsVerticalScrollIndicator={false}
                >
                  {recentSuggestions.length === 0 ? (
                    <View style={styles.emptyBox}>
                      <Text style={styles.emptyTitle}>No recent foods yet</Text>
                      <Text style={styles.emptySub}>
                        Create a custom food or log your first item to unlock 2-tap repeat logging.
                      </Text>
                      <TouchableOpacity
                        style={styles.secondaryBtn}
                        onPress={() => setActiveTab("custom")}
                      >
                        <Text style={styles.secondaryBtnText}>+ Create Custom Food</Text>
                      </TouchableOpacity>
                    </View>
                  ) : (
                    recentSuggestions.map((item) => {
                      const preview = calculateMacrosForGrams(item, item.last_grams);
                      return (
                        <TouchableOpacity
                          key={item.key}
                          style={styles.foodRow}
                          onPress={() =>
                            selectCandidate({
                              name: item.name,
                              subtitle: `Last logged ${item.last_grams}g · ${item.times_logged}x`,
                              food_id: item.food_id,
                              recipe_id: item.recipe_id,
                              suggestedGrams: item.last_grams,
                              kcal_per_100g: item.kcal_per_100g,
                              protein_per_100g: item.protein_per_100g,
                              carbs_per_100g: item.carbs_per_100g,
                              fat_per_100g: item.fat_per_100g,
                            })
                          }
                          activeOpacity={0.75}
                        >
                          <View style={styles.foodInfo}>
                            <Text style={styles.foodName} numberOfLines={1}>
                              {item.name}
                            </Text>
                            <Text style={styles.foodMeta}>
                              {item.last_grams}g · {preview.calories} kcal · P {preview.protein_g}g
                            </Text>
                          </View>
                          <Ionicons name="add-circle" size={24} color={theme.colors.accentDark} />
                        </TouchableOpacity>
                      );
                    })
                  )}
                </ScrollView>
              ) : null}

              {activeTab === "foods" ? (
                <View style={styles.tabBody}>
                  <View style={styles.searchBar}>
                    <Ionicons name="search" size={18} color={theme.colors.textMuted} />
                    <TextInput
                      style={styles.searchInput}
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      placeholder="Search your saved foods..."
                      placeholderTextColor={theme.colors.textMuted}
                    />
                  </View>
                  <ScrollView
                    style={styles.listScroll}
                    contentContainerStyle={styles.listContent}
                    showsVerticalScrollIndicator={false}
                  >
                    {filteredFoods.length === 0 ? (
                      <View style={styles.emptyBox}>
                        <Text style={styles.emptyTitle}>No saved foods found</Text>
                        <Text style={styles.emptySub}>
                          Add custom foods with per-100g macros so you can log any gram portion.
                        </Text>
                        <TouchableOpacity
                          style={styles.secondaryBtn}
                          onPress={() => setActiveTab("custom")}
                        >
                          <Text style={styles.secondaryBtnText}>+ Create Custom Food</Text>
                        </TouchableOpacity>
                      </View>
                    ) : (
                      filteredFoods.map((food) => (
                        <TouchableOpacity
                          key={food.id}
                          style={styles.foodRow}
                          onPress={() =>
                            selectCandidate({
                              name: food.name,
                              subtitle: food.brand ? `${food.brand} · per 100g` : "Per 100g",
                              food_id: food.id,
                              recipe_id: null,
                              suggestedGrams: food.default_serving_g,
                              kcal_per_100g: food.kcal_per_100g,
                              protein_per_100g: food.protein_per_100g,
                              carbs_per_100g: food.carbs_per_100g,
                              fat_per_100g: food.fat_per_100g,
                            })
                          }
                          activeOpacity={0.75}
                        >
                          <View style={styles.foodInfo}>
                            <Text style={styles.foodName} numberOfLines={1}>
                              {food.name}
                            </Text>
                            <Text style={styles.foodMeta}>
                              100g: {Math.round(food.kcal_per_100g)} kcal · P {food.protein_per_100g}g · C{" "}
                              {food.carbs_per_100g}g · F {food.fat_per_100g}g
                            </Text>
                          </View>
                          <Ionicons name="add-circle" size={24} color={theme.colors.accentDark} />
                        </TouchableOpacity>
                      ))
                    )}
                  </ScrollView>
                </View>
              ) : null}

              {activeTab === "recipes" ? (
                <ScrollView
                  style={styles.listScroll}
                  contentContainerStyle={styles.listContent}
                  showsVerticalScrollIndicator={false}
                >
                  {!isBuildingRecipe ? (
                    <>
                      <TouchableOpacity
                        style={styles.secondaryBtn}
                        onPress={() => {
                          setIsBuildingRecipe(true);
                          setFormError(null);
                        }}
                        activeOpacity={0.78}
                      >
                        <Text style={styles.secondaryBtnText}>+ Build New Recipe</Text>
                      </TouchableOpacity>

                      {recipes.length === 0 ? (
                        <View style={styles.emptyBox}>
                          <Text style={styles.emptyTitle}>No saved recipes yet</Text>
                          <Text style={styles.emptySub}>
                            Combine ingredients once, set total cooked weight, and log any portion in grams.
                          </Text>
                        </View>
                      ) : (
                        recipes.map((recipe) => (
                          <TouchableOpacity
                            key={recipe.id}
                            style={styles.foodRow}
                            onPress={() =>
                              selectCandidate({
                                name: recipe.name,
                                subtitle: `Recipe · ${recipe.total_weight_g}g total batch`,
                                food_id: null,
                                recipe_id: recipe.id,
                                suggestedGrams: Math.min(250, Math.round(recipe.total_weight_g)),
                                kcal_per_100g: recipe.kcal_per_100g,
                                protein_per_100g: recipe.protein_per_100g,
                                carbs_per_100g: recipe.carbs_per_100g,
                                fat_per_100g: recipe.fat_per_100g,
                              })
                            }
                            activeOpacity={0.75}
                          >
                            <View style={styles.foodInfo}>
                              <Text style={styles.foodName} numberOfLines={1}>
                                {recipe.name}
                              </Text>
                              <Text style={styles.foodMeta}>
                                100g: {Math.round(recipe.kcal_per_100g)} kcal · P{" "}
                                {recipe.protein_per_100g}g · {recipe.total_weight_g}g batch
                              </Text>
                            </View>
                            <Ionicons name="add-circle" size={24} color={theme.colors.accentDark} />
                          </TouchableOpacity>
                        ))
                      )}
                    </>
                  ) : (
                    <View style={styles.formContainer}>
                      <TouchableOpacity
                        style={styles.backLink}
                        onPress={() => setIsBuildingRecipe(false)}
                      >
                        <Ionicons name="arrow-back" size={16} color={theme.colors.accentDark} />
                        <Text style={styles.backLinkText}>Back to recipes</Text>
                      </TouchableOpacity>

                      <TextInput
                        style={styles.input}
                        value={recipeName}
                        onChangeText={setRecipeName}
                        placeholder="Recipe name (e.g. Chicken Rice Bowl)"
                        placeholderTextColor={theme.colors.textMuted}
                      />

                      <TextInput
                        style={styles.input}
                        value={recipeTotalWeight}
                        onChangeText={setRecipeTotalWeight}
                        keyboardType="decimal-pad"
                        placeholder={`Total cooked weight in grams (sum: ${Math.round(recipeSumWeight)}g)`}
                        placeholderTextColor={theme.colors.textMuted}
                      />

                      {recipeIngredients.length > 0 ? (
                        <View style={styles.ingredientList}>
                          <Text style={styles.sectionMiniTitle}>
                            Ingredients ({recipeIngredients.length}) · Per 100g:{" "}
                            {Math.round(recipePreviewPer100g.kcal_per_100g)} kcal, P{" "}
                            {recipePreviewPer100g.protein_per_100g}g
                          </Text>
                          {recipeIngredients.map((ing, idx) => (
                            <View key={`${ing.food_name}-${idx}`} style={styles.ingredientChip}>
                              <Text style={styles.ingredientText}>
                                {ing.food_name} ({ing.grams}g)
                              </Text>
                              <TouchableOpacity
                                onPress={() =>
                                  setRecipeIngredients((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  )
                                }
                              >
                                <Ionicons name="close-circle" size={18} color={theme.colors.danger} />
                              </TouchableOpacity>
                            </View>
                          ))}
                        </View>
                      ) : null}

                      <Text style={styles.sectionMiniTitle}>Tap a saved food to add ingredient</Text>
                      <View style={styles.gramInputRow}>
                        <TextInput
                          style={styles.smallInput}
                          value={ingredientGramsDraft}
                          onChangeText={setIngredientGramsDraft}
                          keyboardType="decimal-pad"
                          placeholder="100"
                          placeholderTextColor={theme.colors.textMuted}
                        />
                        <Text style={styles.gramUnit}>g per tap</Text>
                      </View>

                      {foods.length === 0 ? (
                        <Text style={styles.emptySub}>
                          Create at least one custom food first to build recipes.
                        </Text>
                      ) : (
                        foods.slice(0, 12).map((food) => (
                          <TouchableOpacity
                            key={food.id}
                            style={styles.miniFoodRow}
                            onPress={() => handleAddIngredientToRecipe(food)}
                          >
                            <Text style={styles.foodName} numberOfLines={1}>
                              {food.name}
                            </Text>
                            <Text style={styles.addTag}>+ {ingredientGramsDraft || 100}g</Text>
                          </TouchableOpacity>
                        ))
                      )}

                      {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

                      <TouchableOpacity
                        style={styles.primaryBtn}
                        onPress={() => void handleSaveRecipe()}
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? (
                          <ActivityIndicator size="small" color="#ffffff" />
                        ) : (
                          <Text style={styles.primaryBtnText}>Save Recipe</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  )}
                </ScrollView>
              ) : null}

              {activeTab === "custom" ? (
                <ScrollView
                  style={styles.listScroll}
                  contentContainerStyle={styles.formContainer}
                  showsVerticalScrollIndicator={false}
                >
                  <Text style={styles.sectionMiniTitle}>Nutrition per 100g</Text>
                  <TextInput
                    style={styles.input}
                    value={customName}
                    onChangeText={setCustomName}
                    placeholder="Food name (e.g. Chicken Breast, Cooked)"
                    placeholderTextColor={theme.colors.textMuted}
                  />
                  <TextInput
                    style={styles.input}
                    value={customBrand}
                    onChangeText={setCustomBrand}
                    placeholder="Brand (optional)"
                    placeholderTextColor={theme.colors.textMuted}
                  />

                  <View style={styles.twoCol}>
                    <View style={styles.colField}>
                      <Text style={styles.fieldLbl}>Protein / 100g</Text>
                      <TextInput
                        style={styles.input}
                        value={customProtein}
                        onChangeText={setCustomProtein}
                        keyboardType="decimal-pad"
                        placeholder="31"
                        placeholderTextColor={theme.colors.textMuted}
                      />
                    </View>
                    <View style={styles.colField}>
                      <Text style={styles.fieldLbl}>Calories / 100g</Text>
                      <TextInput
                        style={styles.input}
                        value={customKcal}
                        onChangeText={setCustomKcal}
                        keyboardType="decimal-pad"
                        placeholder="Auto if blank"
                        placeholderTextColor={theme.colors.textMuted}
                      />
                    </View>
                    <View style={styles.colField}>
                      <Text style={styles.fieldLbl}>Carbs / 100g</Text>
                      <TextInput
                        style={styles.input}
                        value={customCarbs}
                        onChangeText={setCustomCarbs}
                        keyboardType="decimal-pad"
                        placeholder="0"
                        placeholderTextColor={theme.colors.textMuted}
                      />
                    </View>
                    <View style={styles.colField}>
                      <Text style={styles.fieldLbl}>Fat / 100g</Text>
                      <TextInput
                        style={styles.input}
                        value={customFat}
                        onChangeText={setCustomFat}
                        keyboardType="decimal-pad"
                        placeholder="3.6"
                        placeholderTextColor={theme.colors.textMuted}
                      />
                    </View>
                  </View>

                  <View style={styles.colFieldFull}>
                    <Text style={styles.fieldLbl}>Default portion (grams)</Text>
                    <TextInput
                      style={styles.input}
                      value={customServing}
                      onChangeText={setCustomServing}
                      keyboardType="decimal-pad"
                      placeholder="150"
                      placeholderTextColor={theme.colors.textMuted}
                    />
                  </View>

                  {formError ? <Text style={styles.errorText}>{formError}</Text> : null}

                  <View style={styles.customActions}>
                    <TouchableOpacity
                      style={styles.secondaryBtn}
                      onPress={() => void handleSaveCustomFood(false)}
                      disabled={isSubmitting}
                    >
                      <Text style={styles.secondaryBtnText}>Save Only</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.primaryBtn, styles.flexBtn]}
                      onPress={() => void handleSaveCustomFood(true)}
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <ActivityIndicator size="small" color="#ffffff" />
                      ) : (
                        <Text style={styles.primaryBtnText}>Save & Log</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                </ScrollView>
              ) : null}
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 23, 42, 0.45)",
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    paddingBottom: 28,
    paddingHorizontal: 18,
    height: "82%",
    boxShadow: "0px -8px 24px rgba(15, 23, 42, 0.14)",
    elevation: 12,
  },
  handle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    borderRadius: 999,
    backgroundColor: "#cbd5e1",
    marginBottom: 12,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: "600",
    color: theme.colors.textSecondary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  tabsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 14,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
  },
  tabPillActive: {
    backgroundColor: theme.colors.accentDark,
  },
  tabText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },
  tabTextActive: {
    color: "#ffffff",
  },
  tabBody: {
    flex: 1,
    gap: 10,
  },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    borderRadius: theme.radii.input,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    backgroundColor: "#ffffff",
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: theme.colors.textPrimary,
  },
  listScroll: {
    flex: 1,
  },
  listContent: {
    gap: 8,
    paddingBottom: 24,
  },
  foodRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: 12,
    borderRadius: theme.radii.cardInner,
    backgroundColor: theme.colors.surfaceMuted,
  },
  foodInfo: {
    flex: 1,
    gap: 2,
  },
  foodName: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.textPrimary,
  },
  foodMeta: {
    fontSize: 12,
    color: theme.colors.textSecondary,
  },
  emptyBox: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    textAlign: "center",
    lineHeight: 18,
  },
  confirmSection: {
    gap: 14,
  },
  backLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  backLinkText: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.accentDark,
  },
  selectedName: {
    fontSize: 19,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  selectedSub: {
    fontSize: 13,
    color: theme.colors.textSecondary,
    marginTop: -8,
  },
  gramInputRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  gramInput: {
    flex: 1,
    height: 50,
    borderRadius: theme.radii.input,
    borderWidth: 1.5,
    borderColor: theme.colors.accentDark,
    paddingHorizontal: 14,
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.textPrimary,
    backgroundColor: "#ffffff",
  },
  smallInput: {
    width: 96,
    height: 40,
    borderRadius: theme.radii.input,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.textPrimary,
    backgroundColor: "#ffffff",
  },
  gramUnit: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },
  presetRow: {
    flexDirection: "row",
    gap: 8,
    flexWrap: "wrap",
  },
  presetChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surfaceMuted,
  },
  presetChipActive: {
    backgroundColor: theme.colors.surfaceTint,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },
  presetChipTextActive: {
    color: theme.colors.accentDark,
  },
  previewStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radii.cardInner,
    paddingVertical: 14,
    paddingHorizontal: 10,
  },
  previewCol: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  previewNum: {
    fontSize: 16,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  proteinText: {
    color: theme.colors.accentDark,
  },
  previewLbl: {
    fontSize: 11,
    fontWeight: "600",
    color: theme.colors.textSecondary,
  },
  formContainer: {
    gap: 10,
    paddingBottom: 28,
  },
  sectionMiniTitle: {
    fontSize: 12,
    fontWeight: "800",
    color: theme.colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  input: {
    height: 44,
    borderRadius: theme.radii.input,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: "#ffffff",
    paddingHorizontal: 12,
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.textPrimary,
  },
  twoCol: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 10,
  },
  colField: {
    width: "48.5%",
    gap: 4,
  },
  colFieldFull: {
    gap: 4,
  },
  fieldLbl: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },
  customActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 6,
  },
  flexBtn: {
    flex: 1,
  },
  primaryBtn: {
    height: 48,
    borderRadius: theme.radii.button,
    backgroundColor: theme.colors.accentDark,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#ffffff",
  },
  secondaryBtn: {
    height: 44,
    borderRadius: theme.radii.button,
    backgroundColor: theme.colors.surfaceTint,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: "800",
    color: theme.colors.accentDark,
  },
  ingredientList: {
    gap: 6,
    padding: 10,
    borderRadius: theme.radii.cardInner,
    backgroundColor: theme.colors.surfaceMuted,
  },
  ingredientChip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  ingredientText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.textPrimary,
  },
  miniFoodRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: theme.radii.input,
    backgroundColor: theme.colors.surfaceMuted,
  },
  addTag: {
    fontSize: 12,
    fontWeight: "800",
    color: theme.colors.accentDark,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.danger,
  },
});
