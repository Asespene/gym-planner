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

import { FoodLogEntry } from "../../lib/supabase/nutrition";
import { theme } from "../../src/theme/theme";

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
  const [gramsText, setGramsText] = useState("");

  useEffect(() => {
    if (entry) {
      setGramsText(String(entry.grams));
    }
  }, [entry]);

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
    <Modal visible={Boolean(entry)} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={2}>
              {entry.name}
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.75}>
              <Ionicons name="close" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Portion (grams)</Text>
            <TextInput
              style={styles.input}
              value={gramsText}
              onChangeText={setGramsText}
              keyboardType="decimal-pad"
              placeholder="100"
              placeholderTextColor={theme.colors.textMuted}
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
            <TouchableOpacity
              style={styles.deleteBtn}
              onPress={() => void onDelete(entry)}
              disabled={isSubmitting}
              activeOpacity={0.75}
            >
              <Ionicons name="trash-outline" size={18} color={theme.colors.danger} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveBtn, validGrams <= 0 && styles.saveBtnDisabled]}
              onPress={() => {
                if (validGrams > 0) {
                  void onSaveGrams(entry, validGrams);
                }
              }}
              disabled={isSubmitting || validGrams <= 0}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Text style={styles.saveText}>Update Entry</Text>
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
    maxWidth: 380,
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
    flex: 1,
    fontSize: 17,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },
  input: {
    height: 48,
    borderRadius: theme.radii.input,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: "#ffffff",
    paddingHorizontal: 14,
    fontSize: 17,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  previewRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radii.cardInner,
    paddingVertical: 12,
    paddingHorizontal: 10,
  },
  previewItem: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  previewValue: {
    fontSize: 15,
    fontWeight: "800",
    color: theme.colors.textPrimary,
  },
  proteinValue: {
    color: theme.colors.accentDark,
  },
  previewLabel: {
    fontSize: 11,
    fontWeight: "600",
    color: theme.colors.textSecondary,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  deleteBtn: {
    width: 48,
    height: 46,
    borderRadius: theme.radii.button,
    backgroundColor: theme.colors.dangerBg,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtn: {
    flex: 1,
    height: 46,
    borderRadius: theme.radii.button,
    backgroundColor: theme.colors.accentDark,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnDisabled: {
    opacity: 0.5,
  },
  saveText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#ffffff",
  },
});
