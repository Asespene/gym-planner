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

import { FoodLogEntry } from "../../lib/supabase/nutrition";
import { tokens } from "../../src/theme/tokens";
import { OakButton } from "../graal/GraalControls";
import { PixelIcon } from "../graal/PixelArt";

interface EditLogModalProps {
  entry: FoodLogEntry | null;
  isSubmitting: boolean;
  onClose: () => void;
  onSaveGrams: (entry: FoodLogEntry, nextGrams: number) => Promise<void>;
  onDelete: (entry: FoodLogEntry) => Promise<void>;
}

export function EditLogModal({
  entry,
  isSubmitting,
  onClose,
  onSaveGrams,
  onDelete,
}: EditLogModalProps) {
  const reducedMotion = useReducedMotion();
  const [gramsText, setGramsText] = useState(() => (entry ? String(entry.grams) : ""));
  const [prevEntryId, setPrevEntryId] = useState<string | null>(entry?.id ?? null);

  if ((entry?.id ?? null) !== prevEntryId) {
    setPrevEntryId(entry?.id ?? null);
    if (entry) {
      setGramsText(String(entry.grams));
    }
  }

  if (!entry) {
    return null;
  }

  const parsedGrams = Number.parseFloat(gramsText.replace(",", "."));
  const validGrams = Number.isFinite(parsedGrams) && parsedGrams > 0 ? parsedGrams : 0;
  const ratio = entry.grams > 0 ? validGrams / entry.grams : 1;

  const previewKcal = Math.round(entry.calories * ratio);
  const previewProtein = Math.round(entry.protein_g * ratio * 10) / 10;
  const previewCarbs = Math.round(entry.carbs_g * ratio * 10) / 10;
  const previewFat = Math.round(entry.fat_g * ratio * 10) / 10;

  return (
    <Modal
      visible={Boolean(entry)}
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
            <Text style={[styles.title, tokens.typography.crispPixelText]} numberOfLines={2}>
              {entry.name}
            </Text>
            <Pressable
              onPress={onClose}
              style={({ pressed }) => [styles.closeBtn, pressed && styles.pressed]}
              accessibilityRole="button"
              accessibilityLabel="Close edit entry modal"
            >
              <PixelIcon name="close" color={tokens.colors.text.onLight} pixelSize={2} />
            </Pressable>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Portion (grams)</Text>
            <TextInput
              style={[
                styles.input,
                Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
              ]}
              value={gramsText}
              onChangeText={setGramsText}
              keyboardType="decimal-pad"
              placeholder="100"
              placeholderTextColor={tokens.colors.text.mutedOnDark}
            />
          </View>

          <View style={styles.previewRow}>
            <View style={styles.previewItem}>
              <Text style={styles.previewValue}>{previewKcal}</Text>
              <Text style={styles.previewLabel}>kcal</Text>
            </View>
            <View style={styles.previewItem}>
              <Text style={[styles.previewValue, styles.proteinValue]}>{previewProtein}g</Text>
              <Text style={styles.previewLabel}>Protein</Text>
            </View>
            <View style={styles.previewItem}>
              <Text style={styles.previewValue}>{previewCarbs}g</Text>
              <Text style={styles.previewLabel}>Carbs</Text>
            </View>
            <View style={styles.previewItem}>
              <Text style={styles.previewValue}>{previewFat}g</Text>
              <Text style={styles.previewLabel}>Fat</Text>
            </View>
          </View>

          <View style={styles.actions}>
            <OakButton
              label="Delete"
              variant="destructive"
              onPress={() => void onDelete(entry)}
              disabled={isSubmitting}
              style={styles.deleteFlex}
            />
            <OakButton
              label={isSubmitting ? "Saving..." : "Update Entry"}
              variant="primary"
              onPress={() => {
                if (validGrams > 0) {
                  void onSaveGrams(entry, validGrams);
                }
              }}
              disabled={isSubmitting || validGrams <= 0}
              style={styles.saveFlex}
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
    maxWidth: 380,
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
  title: {
    flex: 1,
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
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
  field: {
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
    paddingHorizontal: tokens.spacing.sm + 4,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  previewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.oakDark,
    paddingVertical: tokens.spacing.sm + 2,
    paddingHorizontal: tokens.spacing.sm,
  },
  previewItem: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  previewValue: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  proteinValue: {
    color: tokens.colors.surfaces.meadowDeep,
  },
  previewLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 10,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  actions: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
  },
  deleteFlex: {
    flex: 1,
  },
  saveFlex: {
    flex: 1.5,
  },
});
