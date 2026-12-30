import { useMemo, useState } from "react";
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { OakButton } from "./graal/GraalControls";
import { PixelIcon } from "./graal/PixelArt";
import {
  ExerciseLibraryItem,
  filterExerciseLibrary,
  formatExerciseRange,
  isTimedExercise,
  MUSCLE_GROUPS,
  MuscleGroup,
  SET_REP_PRESETS,
  SetRepPreset,
} from "../src/data/exercises";
import { tokens } from "../src/theme/tokens";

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
  const reducedMotion = useReducedMotion();
  const [query, setQuery] = useState("");
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroup | "All">("All");
  const [selectedMap, setSelectedMap] = useState<Record<string, ExerciseLibraryItem>>({});
  const [activePreset, setActivePreset] = useState<SetRepPreset | null>(null);

  const [prevVisible, setPrevVisible] = useState(visible);

  if (visible && !prevVisible) {
    setPrevVisible(true);
    setQuery("");
    setMuscleFilter("All");
    setSelectedMap({});
    setActivePreset(null);
  } else if (!visible && prevVisible) {
    setPrevVisible(false);
  }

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

  const toPayload = (item: ExerciseLibraryItem): PickedExercisePayload => {
    const isTimed = item.trackingMode === "seconds" || isTimedExercise(item.name);
    return {
      exercise_name: item.name,
      target_sets: activePreset ? activePreset.sets : item.defaultSets,
      min_reps: !isTimed && activePreset ? activePreset.minReps : item.defaultMinReps,
      max_reps: !isTimed && activePreset ? activePreset.maxReps : item.defaultMaxReps,
    };
  };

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
    const isTimed = isTimedExercise(trimmedQuery);
    const customItem: ExerciseLibraryItem = {
      id: `custom-${trimmedQuery.toLowerCase()}`,
      name: trimmedQuery,
      muscleGroup: muscleFilter === "All" ? "Chest" : muscleFilter,
      equipment: isTimed ? "Bodyweight" : "Barbell",
      defaultSets: activePreset?.sets ?? 3,
      defaultMinReps: isTimed ? 30 : (activePreset?.minReps ?? 8),
      defaultMaxReps: isTimed ? 60 : (activePreset?.maxReps ?? 12),
      trackingMode: isTimed ? "seconds" : "reps",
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
        <View style={styles.topTrim} accessibilityElementsHidden />

        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={[styles.title, tokens.typography.crispPixelText]}>
              {title}
            </Text>
            <Text style={styles.subtitle}>
              {mode === "multi"
                ? "Select one or more exercises"
                : "Choose a replacement"}
            </Text>
          </View>
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Close exercise library"
            style={({ pressed }) => [
              styles.closeBtn,
              pressed && styles.pressedState,
              Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
            ]}
          >
            <PixelIcon name="close" color={tokens.colors.text.onLight} pixelSize={2} />
          </Pressable>
        </View>

        {/* Recessed Search Input */}
        <View style={styles.searchRow}>
          <PixelIcon name="search" color={tokens.colors.text.mutedOnDark} pixelSize={2} />
          <TextInput
            style={[
              styles.searchInput,
              Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
            ]}
            value={query}
            onChangeText={setQuery}
            placeholder="Search exercises..."
            placeholderTextColor={tokens.colors.text.mutedOnDark}
            autoCorrect={false}
          />
          {query.length > 0 ? (
            <Pressable
              onPress={() => setQuery("")}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={styles.clearSearchBtn}
            >
              <PixelIcon name="close" color={tokens.colors.text.mutedOnDark} pixelSize={1} />
            </Pressable>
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
              <Pressable
                key={group}
                style={({ pressed }) => [
                  styles.filterChip,
                  active && styles.filterChipActive,
                  pressed && styles.pressedState,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
                onPress={() => setMuscleFilter(group)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    tokens.typography.crispPixelText,
                    active && styles.filterChipTextActive,
                  ]}
                >
                  {group}
                </Text>
              </Pressable>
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
              <Pressable
                style={({ pressed }) => [
                  styles.presetPill,
                  activePreset === null && styles.presetPillActive,
                  pressed && styles.pressedState,
                ]}
                onPress={() => setActivePreset(null)}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.presetPillText,
                    activePreset === null && styles.presetPillTextActive,
                  ]}
                >
                  Smart default
                </Text>
              </Pressable>
              {SET_REP_PRESETS.map((preset) => {
                const isActive = activePreset?.label === preset.label;
                return (
                  <Pressable
                    key={preset.label}
                    style={({ pressed }) => [
                      styles.presetPill,
                      isActive && styles.presetPillActive,
                      pressed && styles.pressedState,
                    ]}
                    onPress={() => setActivePreset(preset)}
                    accessibilityRole="button"
                  >
                    <Text
                      style={[
                        styles.presetPillText,
                        isActive && styles.presetPillTextActive,
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </Pressable>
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
            <Pressable
              style={({ pressed }) => [
                styles.customAddRow,
                pressed && styles.pressedState,
              ]}
              onPress={handleSelectCustom}
              accessibilityRole="button"
            >
              <PixelIcon name="plus" color={tokens.colors.surfaces.meadowDeep} pixelSize={2} />
              <Text style={styles.customAddText}>Add &quot;{trimmedQuery}&quot;</Text>
            </Pressable>
          ) : null}

          {filtered.map((item) => {
            const isSelected = Boolean(selectedMap[item.id]);
            const alreadyInRoutine = existingSet.has(item.name.toLowerCase());
            const isTimed = item.trackingMode === "seconds" || isTimedExercise(item.name);
            const displaySets = activePreset ? activePreset.sets : item.defaultSets;
            const displayMin =
              !isTimed && activePreset ? activePreset.minReps : item.defaultMinReps;
            const displayMax =
              !isTimed && activePreset ? activePreset.maxReps : item.defaultMaxReps;

            return (
              <Pressable
                key={item.id}
                style={({ pressed }) => [
                  styles.exerciseRow,
                  isSelected && styles.exerciseRowSelected,
                  pressed && styles.pressedState,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
                onPress={() => handleSelectItem(item)}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
              >
                <View style={styles.exerciseCopy}>
                  <View style={styles.nameLine}>
                    <Text style={styles.exerciseName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    {alreadyInRoutine ? (
                      <View style={styles.inRoutineBadge}>
                        <Text
                          style={[
                            styles.inRoutineBadgeText,
                            tokens.typography.crispPixelText,
                          ]}
                        >
                          Added
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={styles.exerciseMeta}>
                    {item.muscleGroup} / {item.equipment} — {displaySets} ×{" "}
                    {formatExerciseRange(displayMin, displayMax, item.name)}
                  </Text>
                </View>

                {mode === "multi" ? (
                  <View
                    style={[
                      styles.checkBox,
                      isSelected && styles.checkBoxSelected,
                    ]}
                  >
                    {isSelected ? (
                      <PixelIcon
                        name="check"
                        color={tokens.colors.text.onDark}
                        pixelSize={1}
                      />
                    ) : null}
                  </View>
                ) : (
                  <PixelIcon
                    name="chevron"
                    color={tokens.colors.text.mutedOnLight}
                    pixelSize={2}
                  />
                )}
              </Pressable>
            );
          })}
        </ScrollView>

        {mode === "multi" ? (
          <View style={styles.footer}>
            <OakButton
              label={
                isSubmitting
                  ? "Adding..."
                  : selectedList.length === 0
                    ? "Select exercises to add"
                    : `Add ${selectedList.length} exercise${selectedList.length === 1 ? "" : "s"}`
              }
              variant="primary"
              onPress={handleConfirmMulti}
              disabled={selectedList.length === 0 || isSubmitting}
              style={styles.confirmBtn}
            />
          </View>
        ) : null}
      </View>
    </View>
  );

  if (inline) {
    return content;
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? "none" : "fade"}
      onRequestClose={onClose}
    >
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
    backgroundColor: tokens.colors.surfaces.modalScrim,
  },
  sheet: {
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderLeftWidth: tokens.borders.frameStandardWidth,
    borderRightWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: tokens.spacing.md,
    paddingBottom: tokens.spacing.lg,
    height: "88%",
  },
  topTrim: {
    height: 4,
    backgroundColor: tokens.colors.surfaces.oakBase,
    marginHorizontal: -tokens.spacing.md,
    marginBottom: tokens.spacing.sm + 2,
    borderBottomWidth: 2,
    borderBottomColor: tokens.colors.hardware.pixelInk,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: tokens.spacing.sm + 2,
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
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
    marginTop: 2,
  },
  closeBtn: {
    width: 44,
    height: 44,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  pressedState: {
    opacity: 0.82,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    height: 48,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    paddingHorizontal: tokens.spacing.sm + 2,
    marginBottom: tokens.spacing.sm + 2,
  },
  searchInput: {
    flex: 1,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.onDark,
  },
  clearSearchBtn: {
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  filterScroll: {
    flexGrow: 0,
    marginBottom: tokens.spacing.sm,
  },
  filterContent: {
    gap: 6,
    paddingRight: 8,
  },
  filterChip: {
    minHeight: 36,
    paddingHorizontal: 10,
    justifyContent: "center",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  filterChipActive: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  filterChipText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    lineHeight: 11,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  filterChipTextActive: {
    color: tokens.colors.text.gralatGold,
  },
  presetSection: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    marginBottom: tokens.spacing.sm,
  },
  presetLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnLight,
  },
  presetScroll: {
    gap: 6,
  },
  presetPill: {
    minHeight: 32,
    paddingHorizontal: 10,
    justifyContent: "center",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.oakDark,
  },
  presetPillActive: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  presetPillText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  presetPillTextActive: {
    color: tokens.colors.text.onDark,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: tokens.spacing.sm,
    paddingBottom: tokens.spacing.md,
  },
  customAddRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    padding: tokens.spacing.sm + 4,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.surfaces.meadowDeep,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    minHeight: 48,
  },
  customAddText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
    color: tokens.colors.surfaces.meadowDeep,
  },
  exerciseRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm + 2,
    padding: tokens.spacing.sm + 2,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.surfaces.oakDark,
    minHeight: 54,
  },
  exerciseRowSelected: {
    backgroundColor: tokens.colors.surfaces.oakLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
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
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    flexShrink: 1,
  },
  inRoutineBadge: {
    paddingHorizontal: 5,
    paddingVertical: 2,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  inRoutineBadgeText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 8,
    lineHeight: 10,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  exerciseMeta: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  checkBox: {
    width: 24,
    height: 24,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    alignItems: "center",
    justifyContent: "center",
  },
  checkBoxSelected: {
    backgroundColor: tokens.colors.surfaces.meadowBase,
  },
  footer: {
    paddingTop: tokens.spacing.sm + 2,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.surfaces.oakDark,
  },
  confirmBtn: {
    width: "100%",
  },
});
