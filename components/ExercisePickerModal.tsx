import { Ionicons } from "@expo/vector-icons";
import { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import {
  ExerciseLibraryItem,
  filterExerciseLibrary,
  MUSCLE_GROUPS,
  MuscleGroup,
  SET_REP_PRESETS,
  SetRepPreset,
} from "../src/data/exercises";
import { theme } from "../src/theme/theme";

export interface PickedExercisePayload {
  exercise_name: string;
  target_sets: number;
  min_reps: number;
  max_reps: number;
}

interface ExercisePickerModalProps {
  visible: boolean;
  mode: "multi" | "single";
  title?: string;
  existingNames?: string[];
  isSubmitting?: boolean;
  inline?: boolean;
  onClose: () => void;
  onConfirm: (exercises: PickedExercisePayload[]) => Promise<void> | void;
}

export function ExercisePickerModal({
  visible,
  mode,
  title = "Exercise Library",
  existingNames = [],
  isSubmitting = false,
  inline = false,
  onClose,
  onConfirm,
}: ExercisePickerModalProps) {
  const [query, setQuery] = useState("");
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | "All">("All");
  const [selectedMap, setSelectedMap] = useState<Record<string, ExerciseLibraryItem>>({});
  const [activePreset, setActivePreset] = useState<SetRepPreset | null>(null);

  useEffect(() => {
    if (!visible) {
      return;
    }
    setQuery("");
    setMuscleFilter("All");
    setSelectedMap({});
    setActivePreset(null);
  }, [visible]);

  const existingSet = useMemo(
    () => new Set(existingNames.map((n) => n.trim().toLowerCase())),
    [existingNames]
  );

  const filtered = useMemo(
    () => filterExerciseLibrary(query, muscleFilter),
    [muscleFilter, query]
  );

  const trimmedQuery = query.trim();
  const hasExactMatch = useMemo(() => {
    if (!trimmedQuery) {
      return true;
    }
    const lower = trimmedQuery.toLowerCase();
    return filtered.some((item) => item.name.toLowerCase() === lower);
  }, [filtered, trimmedQuery]);

  const toPayload = (item: ExerciseLibraryItem): PickedExercisePayload => ({
    exercise_name: item.name,
    target_sets: activePreset ? activePreset.sets : item.defaultSets,
    min_reps: activePreset ? activePreset.minReps : item.defaultMinReps,
    max_reps: activePreset ? activePreset.maxReps : item.defaultMaxReps,
  });

  const handleSelectItem = (item: ExerciseLibraryItem) => {
    if (mode === "single") {
      void onConfirm([toPayload(item)]);
      return;
    }

    setSelectedMap((prev) => {
      if (prev[item.id]) {
        const next = { ...prev };
        delete next[item.id];
        return next;
      }
      return { ...prev, [item.id]: item };
    });
  };

  const handleSelectCustom = () => {
    if (!trimmedQuery) {
      return;
    }
    const customItem: ExerciseLibraryItem = {
      id: `custom-${trimmedQuery.toLowerCase()}`,
      name: trimmedQuery,
      muscleGroup: muscleFilter === "All" ? "Chest" : muscleFilter,
      equipment: "Barbell",
      defaultSets: activePreset?.sets ?? 3,
      defaultMinReps: activePreset?.minReps ?? 8,
      defaultMaxReps: activePreset?.maxReps ?? 12,
    };

    if (mode === "single") {
      void onConfirm([toPayload(customItem)]);
      return;
    }

    setSelectedMap((prev) => ({ ...prev, [customItem.id]: customItem }));
    setQuery("");
  };

  const selectedList = Object.values(selectedMap);

  const handleConfirmMulti = () => {
    if (selectedList.length === 0 || isSubmitting) {
      return;
    }
    void onConfirm(selectedList.map(toPayload));
  };

  if (inline && !visible) {
    return null;
  }

  const content = (
      <View style={inline ? styles.inlineOverlay : styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View>
              <Text style={styles.title}>{title}</Text>
              <Text style={styles.subtitle}>
                {mode === "multi"
                  ? "Select one or more exercises"
                  : "Choose a replacement"}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} activeOpacity={0.75}>
              <Ionicons name="close" size={20} color={theme.colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Search input */}
          <View style={styles.searchRow}>
            <Ionicons name="search" size={18} color="#64748b" />
            <TextInput
              style={styles.searchInput}
              value={query}
              onChangeText={setQuery}
              placeholder="Search exercises..."
              placeholderTextColor="#64748b"
              autoCorrect={false}
            />
            {query.length > 0 ? (
              <TouchableOpacity onPress={() => setQuery("")}>
                <Ionicons name="close-circle" size={18} color="#94a3b8" />
              </TouchableOpacity>
            ) : null}
          </View>

          {/* Muscle group filter chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterScroll}
            contentContainerStyle={styles.filterContent}
          >
            {(["All", ...MUSCLE_GROUPS] as const).map((group) => {
              const active = muscleFilter === group;
              return (
                <TouchableOpacity
                  key={group}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => setMuscleFilter(group)}
                  activeOpacity={0.78}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {group}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Optional Set/Rep Preset override for batch add */}
          {mode === "multi" ? (
            <View style={styles.presetSection}>
              <Text style={styles.presetLabel}>Sets × Reps:</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.presetScroll}
              >
                <TouchableOpacity
                  style={[styles.presetPill, activePreset === null && styles.presetPillActive]}
                  onPress={() => setActivePreset(null)}
                >
                  <Text
                    style={[
                      styles.presetPillText,
                      activePreset === null && styles.presetPillTextActive,
                    ]}
                  >
                    Smart default
                  </Text>
                </TouchableOpacity>
                {SET_REP_PRESETS.map((preset) => {
                  const isActive = activePreset?.label === preset.label;
                  return (
                    <TouchableOpacity
                      key={preset.label}
                      style={[styles.presetPill, isActive && styles.presetPillActive]}
                      onPress={() => setActivePreset(preset)}
                    >
                      <Text
                        style={[
                          styles.presetPillText,
                          isActive && styles.presetPillTextActive,
                        ]}
                      >
                        {preset.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          ) : null}

          {/* Exercise List */}
          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {trimmedQuery.length >= 2 && !hasExactMatch ? (
              <TouchableOpacity
                style={styles.customAddRow}
                onPress={handleSelectCustom}
                activeOpacity={0.78}
              >
                <Ionicons name="add-circle-outline" size={20} color="#0f766e" />
                <Text style={styles.customAddText}>
                  Add &quot;{trimmedQuery}&quot;
                </Text>
              </TouchableOpacity>
            ) : null}

            {filtered.map((item) => {
              const isSelected = Boolean(selectedMap[item.id]);
              const alreadyInRoutine = existingSet.has(item.name.toLowerCase());
              const displaySets = activePreset ? activePreset.sets : item.defaultSets;
              const displayMin = activePreset ? activePreset.minReps : item.defaultMinReps;
              const displayMax = activePreset ? activePreset.maxReps : item.defaultMaxReps;

              return (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.exerciseRow, isSelected && styles.exerciseRowSelected]}
                  onPress={() => handleSelectItem(item)}
                  activeOpacity={0.75}
                >
                  <View style={styles.exerciseCopy}>
                    <View style={styles.nameLine}>
                      <Text style={styles.exerciseName} numberOfLines={1}>
                        {item.name}
                      </Text>
                      {alreadyInRoutine ? (
                        <View style={styles.inRoutineBadge}>
                          <Text style={styles.inRoutineBadgeText}>Added</Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={styles.exerciseMeta}>
                      {item.muscleGroup} · {item.equipment} · {displaySets} × {displayMin}–
                      {displayMax}
                    </Text>
                  </View>

                  {mode === "multi" ? (
                    <View
                      style={[
                        styles.checkCircle,
                        isSelected && styles.checkCircleSelected,
                      ]}
                    >
                      {isSelected ? (
                        <Ionicons name="checkmark" size={16} color="#ffffff" />
                      ) : null}
                    </View>
                  ) : (
                    <Ionicons name="chevron-forward" size={18} color="#64748b" />
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {mode === "multi" ? (
            <View style={styles.footer}>
              <TouchableOpacity
                style={[
                  styles.confirmBtn,
                  (selectedList.length === 0 || isSubmitting) && styles.confirmBtnDisabled,
                ]}
                onPress={handleConfirmMulti}
                disabled={selectedList.length === 0 || isSubmitting}
                activeOpacity={0.82}
              >
                {isSubmitting ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.confirmBtnText}>
                    {selectedList.length === 0
                      ? "Select exercises to add"
                      : `Add ${selectedList.length} exercise${selectedList.length === 1 ? "" : "s"}`}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </View>
  );

  if (inline) {
    return content;
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {content}
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  inlineOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 50,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(15, 23, 42, 0.5)",
  },
  sheet: {
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 10,
    paddingHorizontal: 16,
    paddingBottom: 24,
    height: "86%",
    boxShadow: "0px -8px 24px rgba(15, 23, 42, 0.16)",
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
    marginBottom: 12,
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
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: theme.colors.surfaceMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    height: 44,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: "#ffffff",
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: "600",
    color: theme.colors.textPrimary,
  },
  filterScroll: {
    flexGrow: 0,
    marginBottom: 10,
  },
  filterContent: {
    gap: 6,
    paddingRight: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: theme.colors.surfaceMuted,
  },
  filterChipActive: {
    backgroundColor: theme.colors.accentDark,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
  },
  filterChipTextActive: {
    color: "#ffffff",
  },
  presetSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },
  presetLabel: {
    fontSize: 12,
    fontWeight: "700",
    color: "#475569",
  },
  presetScroll: {
    gap: 6,
  },
  presetPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  presetPillActive: {
    backgroundColor: theme.colors.surfaceTint,
    borderColor: theme.colors.accentDark,
  },
  presetPillText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#475569",
  },
  presetPillTextActive: {
    color: theme.colors.accentDark,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: 8,
    paddingBottom: 16,
  },
  customAddRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: "#0f766e",
    backgroundColor: theme.colors.surfaceTint,
  },
  customAddText: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0f766e",
  },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: theme.colors.surfaceMuted,
    borderWidth: 1.5,
    borderColor: "transparent",
  },
  exerciseRowSelected: {
    backgroundColor: theme.colors.surfaceTint,
    borderColor: theme.colors.accentDark,
  },
  exerciseCopy: {
    flex: 1,
    gap: 2,
  },
  nameLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  exerciseName: {
    fontSize: 14,
    fontWeight: "700",
    color: theme.colors.textPrimary,
    flexShrink: 1,
  },
  inRoutineBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: "#e2e8f0",
  },
  inRoutineBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#475569",
  },
  exerciseMeta: {
    fontSize: 12,
    fontWeight: "600",
    color: "#475569",
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#94a3b8",
    alignItems: "center",
    justifyContent: "center",
  },
  checkCircleSelected: {
    backgroundColor: theme.colors.accentDark,
    borderColor: theme.colors.accentDark,
  },
  footer: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
  confirmBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: theme.colors.accentDark,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmBtnDisabled: {
    opacity: 0.45,
  },
  confirmBtnText: {
    fontSize: 15,
    fontWeight: "800",
    color: "#ffffff",
  },
});
