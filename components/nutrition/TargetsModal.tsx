import { useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import {
  getSuggestedTargetsForCharacter,
  MacroTotals,
  NutritionTarget,
} from "../../lib/supabase/nutrition";
import { tokens } from "../../src/theme/tokens";
import { OakButton } from "../graal/GraalControls";
import { PixelIcon } from "../graal/PixelArt";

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
  const reducedMotion = useReducedMotion();
  const [protein, setProtein] = useState("180");
  const [carbs, setCarbs] = useState("220");
  const [fat, setFat] = useState("65");
  const [calories, setCalories] = useState("2185");
  const [errorText, setErrorText] = useState<string | null>(null);

  const [prevVisible, setPrevVisible] = useState(visible);

  if (visible && !prevVisible) {
    setPrevVisible(true);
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
  } else if (!visible && prevVisible) {
    setPrevVisible(false);
  }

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
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? "none" : "fade"}
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.card}>
          <View style={styles.header}>
            <View style={styles.headerCopy}>
              <Text style={[styles.title, tokens.typography.crispPixelText]}>
                Daily Targets
              </Text>
              <Text style={styles.subtitle}>Adjust daily calories and macros.</Text>
            </View>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Close targets modal"
            >
              <PixelIcon name="close" color={tokens.colors.text.onLight} pixelSize={2} />
            </Pressable>
          </View>

          <View style={styles.presetRow}>
            <Pressable
              style={({ pressed }) => [styles.presetChip, pressed && styles.pressed]}
              onPress={handleUseSuggested}
              accessibilityRole="button"
            >
              <Text style={styles.presetChipText}>Use goal preset</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [styles.presetChip, pressed && styles.pressed]}
              onPress={handleAutoCalcCalories}
              accessibilityRole="button"
            >
              <Text style={styles.presetChipText}>Auto-calc kcal</Text>
            </Pressable>
          </View>

          <View style={styles.grid}>
            <View style={styles.field}>
              <Text style={styles.label}>Protein (g)</Text>
              <TextInput
                style={[
                  styles.input,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
                value={protein}
                onChangeText={setProtein}
                keyboardType="decimal-pad"
                placeholder="180"
                placeholderTextColor={tokens.colors.text.mutedOnDark}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Calories (kcal)</Text>
              <TextInput
                style={[
                  styles.input,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
                value={calories}
                onChangeText={setCalories}
                keyboardType="number-pad"
                placeholder="2200"
                placeholderTextColor={tokens.colors.text.mutedOnDark}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Carbs (g)</Text>
              <TextInput
                style={[
                  styles.input,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
                value={carbs}
                onChangeText={setCarbs}
                keyboardType="decimal-pad"
                placeholder="220"
                placeholderTextColor={tokens.colors.text.mutedOnDark}
              />
            </View>
            <View style={styles.field}>
              <Text style={styles.label}>Fat (g)</Text>
              <TextInput
                style={[
                  styles.input,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
                value={fat}
                onChangeText={setFat}
                keyboardType="decimal-pad"
                placeholder="65"
                placeholderTextColor={tokens.colors.text.mutedOnDark}
              />
            </View>
          </View>

          {errorText ? <Text style={styles.errorText}>{errorText}</Text> : null}

          <View style={styles.actions}>
            <OakButton
              label="Cancel"
              variant="secondary"
              onPress={onClose}
              disabled={isSaving}
              style={styles.actionFlex}
            />
            <OakButton
              label={isSaving ? "Saving..." : "Save Targets"}
              variant="primary"
              onPress={() => void handleSubmit()}
              disabled={isSaving}
              style={styles.actionPrimaryFlex}
            />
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
    padding: tokens.spacing.md,
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: tokens.colors.surfaces.modalScrim,
  },
  card: {
    width: "100%",
    maxWidth: 400,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.md + 4,
    gap: tokens.spacing.sm + 4,
    ...tokens.elevation.raised1,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  headerCopy: {
    flex: 1,
  },
  title: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  subtitle: {
    marginTop: 2,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  closeBtn: {
    width: 40,
    height: 40,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  pressed: {
    opacity: 0.82,
  },
  presetRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
  },
  presetChip: {
    minHeight: 36,
    paddingHorizontal: 10,
    justifyContent: "center",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.oakDark,
  },
  presetChipText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 12,
    fontWeight: "700",
    color: tokens.colors.surfaces.meadowDeep,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: tokens.spacing.sm + 2,
  },
  field: {
    width: "48%",
    gap: 4,
  },
  label: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnLight,
  },
  input: {
    height: 48,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    paddingHorizontal: tokens.spacing.sm + 2,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  errorText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "700",
    color: tokens.colors.rarity.redShade,
  },
  actions: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
    marginTop: 4,
  },
  actionFlex: {
    flex: 1,
  },
  actionPrimaryFlex: {
    flex: 1.4,
  },
});
