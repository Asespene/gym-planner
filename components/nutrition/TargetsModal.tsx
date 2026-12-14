import { Ionicons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  getSuggestedTargetsForCharacter,
  MacroTotals,
  NutritionTarget,
} from "../../lib/supabase/nutrition";
import { theme } from "../../src/theme/theme";

interface TargetsModalProps {
  visible: boolean;
  currentTarget: NutritionTarget | null;
  characterGoal?: string | null;
  trainingDays?: number;
  isSaving: boolean;
  onClose: () => void;
  onSave: (totals: MacroTotals) => Promise<void>;
}

function parsePositiveNumber(raw: string): number {
  const parsed = Number.parseFloat(raw.replace(",", "."));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
}

export function TargetsModal({
  visible,
  currentTarget,
  characterGoal,
  trainingDays = 4,
  isSaving,
  onClose,
  onSave,
}: TargetsModalProps) {
  const [protein, setProtein] = useState("180");
  const [carbs, setCarbs] = useState("220");
  const [fat, setFat] = useState("65");
  const [calories, setCalories] = useState("2185");
  const [errorText, setErrorText] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      return;
    }

    if (currentTarget) {
      setProtein(String(currentTarget.protein_g));
      setCarbs(String(currentTarget.carbs_g));
      setFat(String(currentTarget.fat_g));
      setCalories(String(currentTarget.calories));
    } else {
      const suggested = getSuggestedTargetsForCharacter(characterGoal, trainingDays);
      setProtein(String(suggested.protein_g));
      setCarbs(String(suggested.carbs_g));
      setFat(String(suggested.fat_g));
      setCalories(String(suggested.calories));
    }
    setErrorText(null);
  }, [characterGoal, currentTarget, trainingDays, visible]);

  const handleAutoCalcCalories = () => {
    const p = parsePositiveNumber(protein);
    const c = parsePositiveNumber(carbs);
    const f = parsePositiveNumber(fat);
    setCalories(String(Math.round(p * 4 + c * 4 + f * 9)));
  };

  const handleUseSuggested = () => {
    const suggested = getSuggestedTargetsForCharacter(characterGoal, trainingDays);
    setProtein(String(suggested.protein_g));
    setCarbs(String(suggested.carbs_g));
    setFat(String(suggested.fat_g));
    setCalories(String(suggested.calories));
  };

  const handleSubmit = async () => {
    const nextProtein = parsePositiveNumber(protein);
    const nextCarbs = parsePositiveNumber(carbs);
    const nextFat = parsePositiveNumber(fat);
    const nextCalories = Math.round(parsePositiveNumber(calories));

    if (nextCalories <= 0 && nextProtein <= 0) {
      setErrorText("Enter daily calories or macro targets.");
      return;
    }

    setErrorText(null);
    await onSave({
      calories: nextCalories,
      protein_g: nextProtein,
      carbs_g: nextCarbs,
      fat_g: nextFat,
    });
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.card}>
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Daily Macro Targets</Text>
              <Text style={styles.subtitle}>Set your exact grams and calories directly.</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.75}>
              <Ionicons name="close" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.presetRow}>
            <TouchableOpacity
              style={styles.presetChip}
              onPress={handleUseSuggested}
              activeOpacity={0.75}
            >
              <Ionicons name="sparkles-outline" size={14} color={theme.colors.accentDark} />
              <Text style={styles.presetChipText}>Suggest from goal</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.presetChip}
              onPress={handleAutoCalcCalories}
              activeOpacity={0.75}
            >
              <Ionicons name="calculator-outline" size={14} color={theme.colors.accentDark} />
              <Text style={styles.presetChipText}>Calc kcal from macros</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.grid}>
            <View style={styles.field}>
              <Text style={styles.label}>Protein (g)</Text>
              <TextInput
                style={styles.input}
                value={protein}
                onChangeText={setProtein}
                keyboardType="decimal-pad"
                placeholder="180"
                placeholderTextColor={theme.colors.textMuted}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Calories (kcal)</Text>
              <TextInput
                style={styles.input}
                value={calories}
                onChangeText={setCalories}
                keyboardType="number-pad"
                placeholder="2200"
                placeholderTextColor={theme.colors.textMuted}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Carbs (g)</Text>
              <TextInput
                style={styles.input}
                value={carbs}
                onChangeText={setCarbs}
                keyboardType="decimal-pad"
                placeholder="220"
                placeholderTextColor={theme.colors.textMuted}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Fat (g)</Text>
              <TextInput
                style={styles.input}
                value={fat}
                onChangeText={setFat}
                keyboardType="decimal-pad"
                placeholder="65"
                placeholderTextColor={theme.colors.textMuted}
              />
            </View>
          </View>

          {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

          <View style={styles.actions}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onClose}
              disabled={isSaving}
              activeOpacity={0.75}
            >
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={() => void handleSubmit()}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.saveText}>Save Targets</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
  },
  card: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.card,
    padding: 20,
    gap: 16,
    boxShadow: "0px 12px 28px rgba(15, 23, 42, 0.16)",
    elevation: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  subtitle: {
    marginTop: 2,
    fontSize: 13,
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
  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  presetChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: theme.radii.pill,
    backgroundColor: theme.colors.surfaceTint,
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.accentDark,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 12,
  },
  field: {
    width: "48%",
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },
  input: {
    height: 46,
    borderRadius: theme.radii.input,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: "#ffffff",
    paddingHorizontal: 12,
    fontSize: 16,
    fontWeight: "700",
    color: theme.colors.textPrimary,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "600",
    color: theme.colors.danger,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  cancelBtn: {
    flex: 1,
    height: 46,
    borderRadius: theme.radii.button,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  cancelText: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },
  saveBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: theme.radii.button,
    backgroundColor: theme.colors.accentDark,
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#ffffff",
  },
});
