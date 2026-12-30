import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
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
import { useReducedMotion } from "react-native-reanimated";

import { DraggableExerciseRow } from "../../../components/DraggableExerciseRow";
import {
    ExercisePickerModal,
    PickedExercisePayload,
} from "../../../components/ExercisePickerModal";
import {
    buildDossierBookmarks,
    type DossierBookmarkItem,
    DossierBookShell,
} from "../../../components/graal/DossierBook";
import { OakButton } from "../../../components/graal/GraalControls";
import { PixelIcon } from "../../../components/graal/PixelArt";
import { MoreToolsModal } from "../../../components/MoreToolsModal";
import {
    createPlannedExercise,
    createPlannedExercisesBatch,
    createRoutine,
    createRoutineVariant,
    deletePlannedExercise,
    deleteRoutine,
    deleteRoutineVariant,
    deleteRoutineVariantOverride,
    fetchPlanDashboardData,
    PlanDashboardData,
    reorderPlannedExercises,
    ResolvedPlannedExercise,
    resolveRoutineExercises,
    RoutineWithDetails,
    updatePlannedExercise,
    updatePlannedExerciseRestSeconds,
    updateRoutine,
    updateRoutineDayAssignment,
    upsertRoutineVariantOverride,
} from "../../../lib/supabase/workout_plans";
import {
    formatExerciseRange,
    isTimedExercise,
    SET_REP_PRESETS,
} from "../../../src/data/exercises";
import { CharacterToolId } from "../../../src/modules/tools/registry";
import {
    getRecentToolOrder,
    useToolOrderStore,
} from "../../../src/modules/tools/useToolOrderStore";
import { tokens } from "../../../src/theme/tokens";


const REST_PRESETS = [0, 60, 90, 120, 150, 180] as const;

function formatRestDuration(seconds?: number | null): string {
    const value = seconds ?? 90;
    if (value <= 0) {
        return "Off";
    }
    const mins = Math.floor(value / 60);
    const secs = value % 60;
    if (mins === 0) {
        return `${secs}s`;
    }
    return `${mins}:${String(secs).padStart(2, "0")}`;
}

const DAYS_OF_WEEK = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday'
];

const SHORT_DAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

export default function PlanDashBoard() {
    const reducedMotion = useReducedMotion();

    const [dashboardData, setDashboardData] = useState<PlanDashboardData | null>(null);
    const [activeDayIndex, setActiveDayIndex] = useState<number>(() => new Date().getDay());
    const [focusedDayIdx, setFocusedDayIdx] = useState<number | null>(null);
    const [isRoutinesExpanded, setIsRoutinesExpanded] = useState(false);

    const [isLoading, setIsLoading] = useState(true);

    const [error, setError] = useState<string | null>(null)
    const [isRoutineModalOpen, setIsRoutineModalOpen] = useState(false);
    const [routineName, setRoutineName] = useState("");
    const [routineDescription, setRoutineDescription] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [routineError, setRoutineError] = useState<string | null>(null);
    const [selectedDayForAssignment, setSelectedDayForAssignment] = useState<{
        id: string;
        dayOfWeek: number;
        routineId: string | null;
        variantId: string | null;
        isRest: boolean;
    } | null>(null);
    const [isAssigningDay, setIsAssigningDay] = useState(false);
    const [assignmentError, setAssignmentError] = useState<string | null>(null);
    const [editingRoutine, setEditingRoutine] = useState<RoutineWithDetails | null>(null);
    const [editRoutineName, setEditRoutineName] = useState("");
    const [editRoutineDescription, setEditRoutineDescription] = useState("");
    const [isSavingRoutineDetails, setIsSavingRoutineDetails] = useState(false);
    const [isEditingRoutineDetails, setIsEditingRoutineDetails] = useState(false);
    const [isConfirmingDeleteRoutine, setIsConfirmingDeleteRoutine] = useState(false);
    const [isDeletingRoutine, setIsDeletingRoutine] = useState(false);
    const [selectedVariantId, setSelectedVariantId] = useState<string | null>(null);
    const [isAddingVariant, setIsAddingVariant] = useState(false);
    const [newVariantName, setNewVariantName] = useState("");
    const [isSubmittingVariant, setIsSubmittingVariant] = useState(false);
    const [swappingExerciseId, setSwappingExerciseId] = useState<string | null>(null);
    const [swapExerciseName, setSwapExerciseName] = useState("");
    const [swapTargetSets, setSwapTargetSets] = useState("3");
    const [swapMinReps, setSwapMinReps] = useState("8");
    const [swapMaxReps, setSwapMaxReps] = useState("12");
    const [isSavingSwap, setIsSavingSwap] = useState(false);
    const [isAddingExerciseInline, setIsAddingExerciseInline] = useState(false);
    const [exercisePickerMode, setExercisePickerMode] = useState<"multi" | "single" | null>(null);
    const [exerciseName, setExerciseName] = useState("");
    const [targetSets, setTargetSets] = useState("3");
    const [minReps, setMinReps] = useState("8");
    const [maxReps, setMaxReps] = useState("12");
    const [restSeconds, setRestSeconds] = useState("90");
    const [editingRestExerciseId, setEditingRestExerciseId] = useState<string | null>(null);
    const [editingRestDraft, setEditingRestDraft] = useState("90");
    const [isSavingRest, setIsSavingRest] = useState(false);
    const [editingPrescriptionId, setEditingPrescriptionId] = useState<string | null>(null);
    const [editPrescSets, setEditPrescSets] = useState("3");
    const [editPrescMinReps, setEditPrescMinReps] = useState("8");
    const [editPrescMaxReps, setEditPrescMaxReps] = useState("12");
    const [isSavingPrescription, setIsSavingPrescription] = useState(false);
    const [isReorderingExercises, setIsReorderingExercises] = useState(false);
    const [dragFromIndex, setDragFromIndex] = useState<number | null>(null);
    const [dragHoverIndex, setDragHoverIndex] = useState<number | null>(null);
    const [isSubmittingExercise, setIsSubmittingExercise] = useState(false);
    const [exerciseError, setExerciseError] = useState<string | null>(null);
    const [deletingExerciseId, setDeletingExerciseId] = useState<string | null>(null);

    const { id, planId } = useLocalSearchParams<{ id: string, planId?: string }>();
    const router = useRouter(); 

    const characterId = Array.isArray(id) ? id[0] : id;
    const targetPlanId = Array.isArray(planId) ? planId[0] : planId;

    const selectDay = useCallback((dayIndex: number) => {
        const clamped = ((dayIndex % 7) + 7) % 7;
        setActiveDayIndex(clamped);
    }, []);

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
                case "achievements":
                    router.replace({
                        pathname: "/characters/[id]/achievements",
                        params: { id: characterId ?? "" },
                    });
                    return;
                case "nutrition":
                    router.replace({
                        pathname: "/characters/[id]/nutrition",
                        params: { id: characterId ?? "" },
                    });
                    return;
            }
        },
        [characterId, recordToolUse, router]
    );

    const bookmarks = useMemo<DossierBookmarkItem[]>(() => {
        const planShort = dashboardData?.plan.name ?? "Plan";
        return buildDossierBookmarks({
            toolOrder,
            onSelectTool: handleOpenTool,
            onOpenMoreTools: () => setIsMoreToolsOpen(true),
            subOverrides: {
                plan: planShort,
            },
        });
    }, [dashboardData?.plan.name, handleOpenTool, toolOrder]);

    const loadPlan = useCallback(async (showLoading = true) => {
        if (!characterId) {
            setIsLoading(false);
            setError("Invalid or missing profile ID.");
            return;
        }

        try {
            if (showLoading) {
                setIsLoading(true);
            }
            setError(null);
            const planData = await fetchPlanDashboardData(characterId, targetPlanId);
            setDashboardData(planData);
        } catch (err) {
            console.error("Error loading plan:", err);
            setError("Failed to load the plan!");
        } finally {
            if (showLoading) {
                setIsLoading(false);
            }
        }
    }, [characterId, targetPlanId]);

    useFocusEffect(
        useCallback(() => {
            void loadPlan();
        }, [loadPlan])
    );

    async function handleCreateRoutine() {
        if (!routineName.trim() || !dashboardData?.plan.id || isSubmitting) {
            return;
        }

        try {
            setIsSubmitting(true);
            setRoutineError(null);
            const created = await createRoutine({
                workout_plan_id: dashboardData.plan.id,
                name: routineName.trim(),
                description: routineDescription.trim() || null,
                order_index: dashboardData.routines.length,
            });

            setRoutineName("");
            setRoutineDescription("");
            setIsRoutineModalOpen(false);
            await loadPlan(false);
            handleOpenEditRoutine({
                ...created,
                planned_exercises: [],
                routine_variants: [],
            });
        } catch (err) {
            console.error("Error creating routine:", err);
            setRoutineError(err instanceof Error ? err.message : "Failed to create routine.");
        } finally {
            setIsSubmitting(false);
        }
    }

    async function handleAssignRoutine(
        routineId: string | null,
        isRest: boolean,
        variantId: string | null = null
    ) {
        if (!selectedDayForAssignment || isAssigningDay) {
            return;
        }

        try {
            setIsAssigningDay(true);
            setAssignmentError(null);
            await updateRoutineDayAssignment({
                routine_day_id: selectedDayForAssignment.id,
                routine_id: routineId,
                variant_id: variantId,
                is_rest_day: isRest,
            });

            setSelectedDayForAssignment(null);
            await loadPlan(false);
            setIsEditingRoutineDetails(false);
        } catch (err) {
            console.error("Error updating schedule assignment:", err);
            setAssignmentError(err instanceof Error ? err.message : "Failed to update schedule.");
        } finally {
            setIsAssigningDay(false);
        }
    }

    function handleOpenEditRoutine(routine: RoutineWithDetails) {
        setExerciseError(null);
        setIsAddingExerciseInline(false);
        setExerciseName("");
        setTargetSets("3");
        setMinReps("8");
        setMaxReps("12");
        setRestSeconds("90");
        setEditingRestExerciseId(null);
        setEditingPrescriptionId(null);
        setEditRoutineName(routine.name);
        setEditRoutineDescription(routine.description ?? "");
        setIsEditingRoutineDetails(false);
        setIsConfirmingDeleteRoutine(false);
        setSelectedVariantId(null);
        setIsAddingVariant(false);
        setNewVariantName("");
        setSwappingExerciseId(null);
        setEditingRoutine(routine);
    }

    async function handleCreateVariant() {
        if (!editingRoutine || !newVariantName.trim() || isSubmittingVariant) {
            return;
        }

        try {
            setIsSubmittingVariant(true);
            setExerciseError(null);
            const created = await createRoutineVariant({
                routine_id: editingRoutine.id,
                name: newVariantName.trim(),
            });
            setEditingRoutine((prev) =>
                prev && prev.id === editingRoutine.id
                    ? {
                        ...prev,
                        routine_variants: [...prev.routine_variants, created],
                    }
                    : prev
            );
            setSelectedVariantId(created.id);
            setNewVariantName("");
            setIsAddingVariant(false);
            await loadPlan(false);
            setIsEditingRoutineDetails(false);
        } catch (err) {
            console.error("Error creating variant:", err);
            setExerciseError(err instanceof Error ? err.message : "Failed to create variant.");
        } finally {
            setIsSubmittingVariant(false);
        }
    }

    async function handleDeleteVariant(variantId: string) {
        if (!editingRoutine || isSubmittingVariant) {
            return;
        }

        try {
            setIsSubmittingVariant(true);
            setExerciseError(null);
            await deleteRoutineVariant(variantId);
            setEditingRoutine((prev) =>
                prev && prev.id === editingRoutine.id
                    ? {
                        ...prev,
                        routine_variants: prev.routine_variants.filter((v) => v.id !== variantId),
                    }
                    : prev
            );
            setSelectedVariantId(null);
            setSwappingExerciseId(null);
            await loadPlan(false);
            setIsEditingRoutineDetails(false);
        } catch (err) {
            console.error("Error deleting variant:", err);
            setExerciseError(err instanceof Error ? err.message : "Failed to delete variant.");
        } finally {
            setIsSubmittingVariant(false);
        }
    }

    function handleStartSwap(exercise: ResolvedPlannedExercise) {
        setExerciseError(null);
        setSwappingExerciseId(exercise.id);
        setSwapExerciseName(exercise.exercise_name);
        setSwapTargetSets(String(exercise.target_sets));
        setSwapMinReps(String(exercise.min_reps));
        setSwapMaxReps(String(exercise.max_reps));
    }

    async function handleSaveSwap(baseExerciseId: string) {
        if (!editingRoutine || !selectedVariantId || isSavingSwap) {
            return;
        }

        const trimmedName = swapExerciseName.trim();
        if (!trimmedName) {
            setExerciseError("Swapped exercise name cannot be empty.");
            return;
        }

        const sets = Number.parseInt(swapTargetSets, 10);
        const min = Number.parseInt(swapMinReps, 10);
        const max = Number.parseInt(swapMaxReps, 10);
        if (
            !Number.isInteger(sets) ||
            sets < 1 ||
            !Number.isInteger(min) ||
            min < 1 ||
            !Number.isInteger(max) ||
            max < min
        ) {
            setExerciseError("Enter valid sets and reps. Maximum reps must be at least minimum reps.");
            return;
        }

        try {
            setIsSavingSwap(true);
            setExerciseError(null);
            const saved = await upsertRoutineVariantOverride({
                variant_id: selectedVariantId,
                planned_exercise_id: baseExerciseId,
                exercise_name: trimmedName,
                target_sets: sets,
                min_reps: min,
                max_reps: max,
            });
            setEditingRoutine((prev) =>
                prev && prev.id === editingRoutine.id
                    ? {
                        ...prev,
                        routine_variants: prev.routine_variants.map((variant) => {
                            if (variant.id !== selectedVariantId) {
                                return variant;
                            }
                            const existing = variant.routine_variant_overrides ?? [];
                            const filtered = existing.filter(
                                (o) => o.planned_exercise_id !== baseExerciseId
                            );
                            return {
                                ...variant,
                                routine_variant_overrides: [...filtered, saved],
                            };
                        }),
                    }
                    : prev
            );
            setSwappingExerciseId(null);
            await loadPlan(false);
            setIsEditingRoutineDetails(false);
        } catch (err) {
            console.error("Error saving swap override:", err);
            setExerciseError(err instanceof Error ? err.message : "Failed to save exercise swap.");
        } finally {
            setIsSavingSwap(false);
        }
    }

    async function handleResetSwap(overrideId: string, baseExerciseId: string) {
        if (!editingRoutine || !selectedVariantId || isSavingSwap) {
            return;
        }

        try {
            setIsSavingSwap(true);
            setExerciseError(null);
            await deleteRoutineVariantOverride(overrideId);
            setEditingRoutine((prev) =>
                prev && prev.id === editingRoutine.id
                    ? {
                        ...prev,
                        routine_variants: prev.routine_variants.map((variant) =>
                            variant.id === selectedVariantId
                                ? {
                                    ...variant,
                                    routine_variant_overrides: (
                                        variant.routine_variant_overrides ?? []
                                    ).filter((o) => o.planned_exercise_id !== baseExerciseId),
                                }
                                : variant
                        ),
                    }
                    : prev
            );
            if (swappingExerciseId === baseExerciseId) {
                setSwappingExerciseId(null);
            }
            await loadPlan(false);
            setIsEditingRoutineDetails(false);
        } catch (err) {
            console.error("Error resetting swap override:", err);
            setExerciseError(err instanceof Error ? err.message : "Failed to reset exercise swap.");
        } finally {
            setIsSavingSwap(false);
        }
    }

    async function handleSaveRoutineDetails() {
        if (!editingRoutine || isSavingRoutineDetails) {
            return;
        }

        const trimmedName = editRoutineName.trim();
        if (!trimmedName) {
            setExerciseError("Routine name cannot be empty.");
            return;
        }

        try {
            setIsSavingRoutineDetails(true);
            setExerciseError(null);
            const updated = await updateRoutine({
                routine_id: editingRoutine.id,
                name: trimmedName,
                description: editRoutineDescription.trim() || null,
            });
            setEditingRoutine((previous) =>
                previous && previous.id === editingRoutine.id
                    ? {
                        ...previous,
                        name: updated.name,
                        description: updated.description ?? null,
                    }
                    : previous
            );
            await loadPlan(false);
            setIsEditingRoutineDetails(false);
        } catch (err) {
            console.error("Error updating routine:", err);
            setExerciseError(err instanceof Error ? err.message : "Failed to update routine.");
        } finally {
            setIsSavingRoutineDetails(false);
        }
    }

    async function handleDeleteRoutine() {
        if (!editingRoutine || isDeletingRoutine) {
            return;
        }

        try {
            setIsDeletingRoutine(true);
            setExerciseError(null);
            await deleteRoutine(editingRoutine.id);
            setEditingRoutine(null);
            setIsEditingRoutineDetails(false);
            setIsConfirmingDeleteRoutine(false);
            await loadPlan(false);
        } catch (err) {
            console.error("Error deleting routine:", err);
            setExerciseError(getErrorMessage(err, "Failed to delete routine."));
        } finally {
            setIsDeletingRoutine(false);
        }
    }

    async function handleDeleteExercise(exerciseId: string) {
        if (!editingRoutine || deletingExerciseId) {
            return;
        }

        try {
            setDeletingExerciseId(exerciseId);
            setExerciseError(null);
            await deletePlannedExercise(exerciseId);
            setEditingRoutine((previous) =>
                previous
                    ? {
                        ...previous,
                        planned_exercises: previous.planned_exercises.filter(
                            (exercise) => exercise.id !== exerciseId
                        ),
                    }
                    : previous
            );
            await loadPlan(false);
            setIsEditingRoutineDetails(false);
        } catch (err) {
            console.error("Error deleting planned exercise:", err);
            setExerciseError(err instanceof Error ? err.message : "Failed to delete exercise.");
        } finally {
            setDeletingExerciseId(null);
        }
    }

    function getErrorMessage(err: unknown, fallback: string): string {
        if (err instanceof Error && err.message) {
            return err.message;
        }
        if (typeof err === "object" && err !== null && "message" in err) {
            const msg = (err as { message?: unknown }).message;
            if (typeof msg === "string" && msg.trim()) {
                return msg;
            }
        }
        return fallback;
    }

    async function handleBatchAddExercises(picked: PickedExercisePayload[]) {
        if (!editingRoutine || picked.length === 0 || isSubmittingExercise) {
            return;
        }

        const assignedDay = scheduleDays.find((day) => day.routineId === editingRoutine.id);

        try {
            setIsSubmittingExercise(true);
            setExerciseError(null);
            const nextOrderIndex =
                editingRoutine.planned_exercises.reduce(
                    (highest, exercise) => Math.max(highest, exercise.order_index),
                    -1
                ) + 1;

            const inserted = await createPlannedExercisesBatch({
                routine_id: editingRoutine.id,
                routine_day_id: assignedDay?.id ?? null,
                exercises: picked,
                startOrderIndex: nextOrderIndex,
            });

            setEditingRoutine((previous) =>
                previous && previous.id === editingRoutine.id
                    ? {
                        ...previous,
                        planned_exercises: [...previous.planned_exercises, ...inserted],
                    }
                    : previous
            );
            setExercisePickerMode(null);
            await loadPlan(false);
        } catch (err) {
            console.error("Error batch-adding exercises:", err);
            setExerciseError(getErrorMessage(err, "Failed to add exercises."));
        } finally {
            setIsSubmittingExercise(false);
        }
    }

    async function handleSavePrescription(exerciseId: string) {
        if (!editingRoutine || isSavingPrescription) {
            return;
        }
        const sets = Number.parseInt(editPrescSets, 10);
        const min = Number.parseInt(editPrescMinReps, 10);
        const max = Number.parseInt(editPrescMaxReps, 10);
        if (
            !Number.isInteger(sets) ||
            sets < 1 ||
            !Number.isInteger(min) ||
            min < 1 ||
            !Number.isInteger(max) ||
            max < min
        ) {
            setExerciseError("Enter valid sets and reps. Max reps must be at least min reps.");
            return;
        }

        try {
            setIsSavingPrescription(true);
            setExerciseError(null);
            const updated = await updatePlannedExercise({
                exercise_id: exerciseId,
                target_sets: sets,
                min_reps: min,
                max_reps: max,
            });
            setEditingRoutine((previous) =>
                previous && previous.id === editingRoutine.id
                    ? {
                        ...previous,
                        planned_exercises: previous.planned_exercises.map((ex) =>
                            ex.id === exerciseId
                                ? {
                                    ...ex,
                                    target_sets: updated.target_sets,
                                    min_reps: updated.min_reps,
                                    max_reps: updated.max_reps,
                                }
                                : ex
                        ),
                    }
                    : previous
            );
            setEditingPrescriptionId(null);
            await loadPlan(false);
        } catch (err) {
            console.error("Error updating sets/reps:", err);
            setExerciseError(getErrorMessage(err, "Failed to update sets and reps."));
        } finally {
            setIsSavingPrescription(false);
        }
    }

    async function handleReorderExercise(fromIndex: number, toIndex: number) {
        setDragFromIndex(null);
        setDragHoverIndex(null);
        if (!editingRoutine || isReorderingExercises || fromIndex === toIndex) {
            return;
        }
        const list = [...editingRoutine.planned_exercises];
        if (
            fromIndex < 0 ||
            fromIndex >= list.length ||
            toIndex < 0 ||
            toIndex >= list.length
        ) {
            return;
        }

        const [moved] = list.splice(fromIndex, 1);
        list.splice(toIndex, 0, moved);
        const reindexed = list.map((ex, idx) => ({ ...ex, order_index: idx }));

        const previousList = editingRoutine.planned_exercises;
        setEditingRoutine((prev) =>
            prev && prev.id === editingRoutine.id
                ? { ...prev, planned_exercises: reindexed }
                : prev
        );

        try {
            setIsReorderingExercises(true);
            setExerciseError(null);
            await reorderPlannedExercises(reindexed.map((ex) => ex.id));
            await loadPlan(false);
        } catch (err) {
            console.error("Error reordering exercises:", err);
            setEditingRoutine((prev) =>
                prev && prev.id === editingRoutine.id
                    ? { ...prev, planned_exercises: previousList }
                    : prev
            );
            setExerciseError(getErrorMessage(err, "Failed to reorder exercises."));
        } finally {
            setIsReorderingExercises(false);
        }
    }

    async function handleSaveExerciseRest(exerciseId: string, secondsValue: number) {
        if (!editingRoutine || isSavingRest) {
            return;
        }
        const safeSeconds = Math.max(0, Math.round(secondsValue));
        try {
            setIsSavingRest(true);
            setExerciseError(null);
            const updated = await updatePlannedExerciseRestSeconds(exerciseId, safeSeconds);
            setEditingRoutine((previous) =>
                previous && previous.id === editingRoutine.id
                    ? {
                        ...previous,
                        planned_exercises: previous.planned_exercises.map((ex) =>
                            ex.id === exerciseId
                                ? { ...ex, rest_seconds: updated.rest_seconds }
                                : ex
                        ),
                    }
                    : previous
            );
            setEditingRestExerciseId(null);
            await loadPlan(false);
        } catch (err) {
            console.error("Error updating rest time:", err);
            setExerciseError(getErrorMessage(err, "Failed to update rest time."));
        } finally {
            setIsSavingRest(false);
        }
    }

    async function handleCreateExerciseInline() {
        if (!editingRoutine || !exerciseName.trim() || isSubmittingExercise) {
            return;
        }

        const assignedDay = scheduleDays.find((day) => day.routineId === editingRoutine.id);

        const sets = Number.parseInt(targetSets, 10);
        const min = Number.parseInt(minReps, 10);
        const max = Number.parseInt(maxReps, 10);
        if (!Number.isInteger(sets) || sets < 1 ||
            !Number.isInteger(min) || min < 1 ||
            !Number.isInteger(max) || max < min) {
            setExerciseError("Enter valid sets and reps. Maximum reps must be at least minimum reps.");
            return;
        }

        try {
            setIsSubmittingExercise(true);
            setExerciseError(null);
            const nextOrderIndex = editingRoutine.planned_exercises.reduce(
                (highest, exercise) => Math.max(highest, exercise.order_index),
                -1
            ) + 1;
            const parsedRest = Number.parseInt(restSeconds, 10);
            const safeRest = Number.isFinite(parsedRest) && parsedRest >= 0 ? parsedRest : 90;
            const newExercise = await createPlannedExercise({
                routine_day_id: assignedDay?.id ?? null,
                routine_id: editingRoutine.id,
                exercise_name: exerciseName.trim(),
                target_sets: sets,
                min_reps: min,
                max_reps: max,
                rest_seconds: safeRest,
                order_index: nextOrderIndex,
            });

            setEditingRoutine((previous) =>
                previous && previous.id === editingRoutine.id
                    ? {
                        ...previous,
                        planned_exercises: [...previous.planned_exercises, newExercise],
                    }
                    : previous
            );
            setExerciseName("");
            setTargetSets("3");
            setMinReps("8");
            setMaxReps("12");
            setRestSeconds("90");
            setIsAddingExerciseInline(false);
            await loadPlan(false);
            setIsEditingRoutineDetails(false);
        } catch (err) {
            console.error("Error creating planned exercise:", err);
            setExerciseError(getErrorMessage(err, "Failed to add exercise."));
        } finally {
            setIsSubmittingExercise(false);
        }
    }

    //loading state
    if (isLoading) {
        return (
            <DossierBookShell
                title="WORKOUT PLAN"
                subtitle="Loading..."
                activeBookmark="plan"
                topLeftVariant="overview"
                onBack={() =>
                    router.replace({
                        pathname: "/characters/[id]",
                        params: { id: characterId ?? "" },
                    })
                }
                bookmarks={bookmarks}
            >
                <Stack.Screen options={{ headerShown: false }} />
                <View style={styles.dossierStateBox}>
                    <ActivityIndicator size="large" color={tokens.colors.surfaces.meadowBase} />
                    <Text style={styles.dossierStateText}>Loading workout plan...</Text>
                </View>
            </DossierBookShell>
        );
    }

    //error state
    if (error) {
        return (
            <DossierBookShell
                title="WORKOUT PLAN"
                subtitle="Unavailable"
                activeBookmark="plan"
                topLeftVariant="overview"
                onBack={() =>
                    router.replace({
                        pathname: "/characters/[id]",
                        params: { id: characterId ?? "" },
                    })
                }
                bookmarks={bookmarks}
            >
                <Stack.Screen options={{ headerShown: false }} />
                <View style={styles.dossierStateBox}>
                    <Text style={styles.dossierStateTitle}>Plan Unavailable</Text>
                    <Text style={styles.dossierStateText}>{error}</Text>
                    <OakButton label="Go Back" variant="secondary" onPress={() => router.back()} />
                </View>
            </DossierBookShell>
        );
    }

    //empty state
    if (!dashboardData) {
        return (
            <DossierBookShell
                title="WORKOUT PLAN"
                subtitle="No Active Plan"
                activeBookmark="plan"
                topLeftVariant="overview"
                onBack={() =>
                    router.replace({
                        pathname: "/characters/[id]",
                        params: { id: characterId ?? "" },
                    })
                }
                bookmarks={bookmarks}
            >
                <Stack.Screen options={{ headerShown: false }} />
                <View style={styles.dossierStateBox}>
                    <Text style={styles.dossierStateTitle}>No Active Plan</Text>
                    <Text style={styles.dossierStateText}>
                        This profile does not have an active workout plan yet.
                    </Text>
                    <OakButton
                        label="Create Workout Plan"
                        variant="primary"
                        onPress={() =>
                            router.push({
                                pathname: "/characters/create_workout_plan",
                                params: { characterId },
                            })
                        }
                    />
                </View>
            </DossierBookShell>
        );
    }

    //normal state
    const { plan, routines, scheduleDays } = dashboardData;
    const activeTrainingDaysCount = scheduleDays.filter((d) => !d.isRest).length;
    const activeDayLabel = DAYS_OF_WEEK[activeDayIndex];
    const activeDayEntry = scheduleDays.find((d) => d.dayOfWeek === activeDayIndex) ?? null;
    const assignedRoutine =
        activeDayEntry && !activeDayEntry.isRest && activeDayEntry.routineId
            ? routines.find((r) => r.id === activeDayEntry.routineId) ?? null
            : null;
    const assignedVariant =
        assignedRoutine && activeDayEntry?.variantId
            ? assignedRoutine.routine_variants.find((v) => v.id === activeDayEntry.variantId) ?? null
            : null;
    const resolvedExercises = assignedRoutine
        ? resolveRoutineExercises(
              assignedRoutine.planned_exercises,
              assignedVariant?.routine_variant_overrides
          )
        : [];
    const totalSets = resolvedExercises.reduce((sum, ex) => sum + ex.target_sets, 0);
    const swappedCount = resolvedExercises.filter((ex) => ex.isSwapped).length;

    return (
        <>
            <Stack.Screen options={{ headerShown: false }} />
            <DossierBookShell
                title="WORKOUT PLAN"
                subtitle="Weekly Schedule"
                activeBookmark="plan"
                topLeftVariant="overview"
                onBack={() =>
                    router.replace({
                        pathname: "/characters/[id]",
                        params: { id: characterId ?? "" },
                    })
                }
                backAccessibilityLabel="Go to main profile overview"
                bookmarks={bookmarks}
                ruledLineCount={26}
                rightStamp={
                    <View style={styles.daysStamp}>
                        <PixelIcon
                            name="calendar"
                            color={tokens.colors.semantic.gralatGreenLight}
                            accentColor={tokens.colors.semantic.heartRed}
                            pixelSize={1}
                        />
                        <Text style={[styles.daysStampText, tokens.typography.crispPixelText]}>
                            {activeTrainingDaysCount}/7
                        </Text>
                    </View>
                }
            >
                {/* Brass-Riveted Active Plan Crest Banner */}
                <View style={styles.planBanner}>
                    <View style={styles.planBannerTopAccent} accessibilityElementsHidden />
                    <View style={[styles.rivetDot, styles.rivetTL]} accessibilityElementsHidden />
                    <View style={[styles.rivetDot, styles.rivetTR]} accessibilityElementsHidden />
                    <View style={[styles.rivetDot, styles.rivetBL]} accessibilityElementsHidden />
                    <View style={[styles.rivetDot, styles.rivetBR]} accessibilityElementsHidden />

                    <View style={styles.planBannerRow}>
                        <View style={styles.planBannerIcon}>
                            <PixelIcon name="fist" pixelSize={2} />
                        </View>
                        <View style={styles.planBannerInfo}>
                            <Text
                                style={[styles.planBannerName, tokens.typography.crispPixelText]}
                                numberOfLines={1}
                            >
                                {plan.name}
                            </Text>
                            <Text style={styles.planBannerSub} numberOfLines={1}>
                                {plan.description
                                    ? plan.description
                                    : plan.is_active
                                      ? "Active training split"
                                      : "Saved training split"}
                            </Text>
                        </View>
                        <View style={styles.planDaysChip}>
                            <Text
                                style={[styles.planDaysChipText, tokens.typography.crispPixelText]}
                            >
                                {activeTrainingDaysCount} days
                            </Text>
                        </View>
                    </View>

                    {/* 7-Pip Weekly Split Cadence Bar */}
                    <View style={styles.cadenceRow} accessibilityElementsHidden>
                        {SHORT_DAYS.map((shortLabel, idx) => {
                            const entry = scheduleDays.find((d) => d.dayOfWeek === idx);
                            const hasWorkout = Boolean(entry && !entry.isRest);
                            return (
                                <View
                                    key={shortLabel}
                                    style={[
                                        styles.cadencePip,
                                        hasWorkout && styles.cadencePipActive,
                                        idx === activeDayIndex && styles.cadencePipSelected,
                                    ]}
                                />
                            );
                        })}
                    </View>
                </View>

                {/* Connected Day Folder Tabs + Selected Day Schedule Ledger */}
                <View style={styles.connectedLedgerWrap}>
                    <View style={styles.weekTabsRow}>
                        {SHORT_DAYS.map((shortLabel, idx) => {
                            const dayEntry = scheduleDays.find((d) => d.dayOfWeek === idx);
                            const isSelected = activeDayIndex === idx;
                            const isFocused = focusedDayIdx === idx;
                            const hasWorkout = Boolean(dayEntry && !dayEntry.isRest);

                            return (
                                <Pressable
                                    key={shortLabel}
                                    onPress={() => selectDay(idx)}
                                    onFocus={() => setFocusedDayIdx(idx)}
                                    onBlur={() =>
                                        setFocusedDayIdx((curr) => (curr === idx ? null : curr))
                                    }
                                    accessibilityRole="button"
                                    accessibilityState={{ selected: isSelected }}
                                    accessibilityLabel={`View ${DAYS_OF_WEEK[idx]}`}
                                    style={({ pressed }) => [
                                        styles.dayTabBtn,
                                        isSelected && styles.dayTabBtnSelected,
                                        pressed && !isSelected && styles.dayTabBtnPressed,
                                        pressed &&
                                            !reducedMotion &&
                                            styles.dayTabBtnPressedShift,
                                        isFocused && styles.dayTabBtnFocused,
                                        Platform.OS === "web"
                                            ? ({ outlineStyle: "none" } as object)
                                            : null,
                                    ]}
                                >
                                    <Text
                                        style={[
                                            styles.dayTabText,
                                            tokens.typography.crispPixelText,
                                            isSelected && styles.dayTabTextSelected,
                                            !hasWorkout && !isSelected && styles.dayTabTextRest,
                                        ]}
                                    >
                                        {shortLabel}
                                    </Text>
                                    <View
                                        style={[
                                            styles.dayDot,
                                            hasWorkout
                                                ? isSelected
                                                    ? styles.dayDotSelected
                                                    : styles.dayDotActive
                                                : styles.dayDotRest,
                                        ]}
                                        accessibilityElementsHidden
                                    />
                                </Pressable>
                            );
                        })}
                    </View>

                    <View style={styles.dayLedgerCard}>
                        {/* Emerald Day Header Band */}
                        <View style={styles.dayHeaderBand}>
                            <View style={styles.dayStepperRow}>
                                <Pressable
                                    onPress={() => selectDay(activeDayIndex - 1)}
                                    accessibilityRole="button"
                                    accessibilityLabel="Previous day"
                                    style={({ pressed }) => [
                                        styles.stepperBtn,
                                        pressed && styles.stepperBtnPressed,
                                    ]}
                                >
                                    <View style={styles.chevronFlip}>
                                        <PixelIcon
                                            name="chevron"
                                            color={tokens.colors.text.onDark}
                                            pixelSize={2}
                                        />
                                    </View>
                                </Pressable>

                                <View style={styles.dayTitleCenter}>
                                    <Text
                                        style={[
                                            styles.activeDayTitle,
                                            tokens.typography.crispPixelText,
                                        ]}
                                        numberOfLines={1}
                                    >
                                        {activeDayLabel}
                                    </Text>
                                    <Text style={styles.activeDayTag} numberOfLines={1}>
                                        {assignedRoutine ? "Training Day" : "Recovery Day"}
                                    </Text>
                                </View>

                                <Pressable
                                    onPress={() => selectDay(activeDayIndex + 1)}
                                    accessibilityRole="button"
                                    accessibilityLabel="Next day"
                                    style={({ pressed }) => [
                                        styles.stepperBtn,
                                        pressed && styles.stepperBtnPressed,
                                    ]}
                                >
                                    <PixelIcon
                                        name="chevron"
                                        color={tokens.colors.text.onDark}
                                        pixelSize={2}
                                    />
                                </Pressable>
                            </View>

                            <Pressable
                                disabled={!activeDayEntry}
                                onPress={() => {
                                    if (activeDayEntry) {
                                        setAssignmentError(null);
                                        setSelectedDayForAssignment(activeDayEntry);
                                    }
                                }}
                                accessibilityRole="button"
                                accessibilityLabel={`Assign routine to ${activeDayLabel}`}
                                style={({ pressed }) => [
                                    styles.assignBtn,
                                    pressed && styles.assignBtnPressed,
                                ]}
                            >
                                <Text
                                    style={[
                                        styles.assignBtnText,
                                        tokens.typography.crispPixelText,
                                    ]}
                                >
                                    Assign
                                </Text>
                            </Pressable>
                        </View>

                        {/* 3-Column Recessed Tactical Readout Strip OR Rest Day Box */}
                        {assignedRoutine ? (
                            <>
                                <View style={styles.routineStatsStrip}>
                                    <View style={styles.routineStatCell}>
                                        <View style={styles.routineStatTop}>
                                            <PixelIcon name="fist" pixelSize={1} />
                                            <Text
                                                style={[
                                                    styles.routineStatValGreen,
                                                    tokens.typography.crispPixelText,
                                                ]}
                                            >
                                                {resolvedExercises.length}
                                            </Text>
                                        </View>
                                        <Text style={styles.routineStatLabel}>Lifts</Text>
                                    </View>

                                    <View style={styles.routineStatDivider} />

                                    <View style={styles.routineStatCell}>
                                        <View style={styles.routineStatTop}>
                                            <PixelIcon name="bomb" pixelSize={1} />
                                            <Text
                                                style={[
                                                    styles.routineStatValGold,
                                                    tokens.typography.crispPixelText,
                                                ]}
                                            >
                                                {totalSets}
                                            </Text>
                                        </View>
                                        <Text style={styles.routineStatLabel}>Sets</Text>
                                    </View>

                                    <View style={styles.routineStatDivider} />

                                    <View style={styles.routineStatCell}>
                                        <View style={styles.routineStatTop}>
                                            <PixelIcon
                                                name={
                                                    assignedVariant ||
                                                    assignedRoutine.routine_variants.length > 0
                                                        ? "shield"
                                                        : "calendar"
                                                }
                                                color={tokens.colors.semantic.pondBlueLight}
                                                pixelSize={1}
                                            />
                                            <Text
                                                style={[
                                                    styles.routineStatValLight,
                                                    tokens.typography.crispPixelText,
                                                ]}
                                                numberOfLines={1}
                                            >
                                                {assignedVariant
                                                    ? assignedVariant.name
                                                    : assignedRoutine.routine_variants.length > 0
                                                      ? "Base"
                                                      : `~${Math.max(15, totalSets * 3)}m`}
                                            </Text>
                                        </View>
                                        <Text style={styles.routineStatLabel}>
                                            {swappedCount > 0
                                                ? `${swappedCount} swapped`
                                                : assignedVariant ||
                                                    assignedRoutine.routine_variants.length > 0
                                                  ? "Variant"
                                                  : "Est. time"}
                                        </Text>
                                    </View>
                                </View>

                                <View style={styles.dayLedgerBody}>
                                    <View style={styles.routineSubHeader}>
                                        <View style={styles.routineTitleCluster}>
                                            <View
                                                style={styles.routineEmeraldDot}
                                                accessibilityElementsHidden
                                            />
                                            <Text style={styles.routineName} numberOfLines={1}>
                                                {assignedRoutine.name}
                                            </Text>
                                        </View>

                                        <Pressable
                                            onPress={() => handleOpenEditRoutine(assignedRoutine)}
                                            hitSlop={4}
                                            accessibilityRole="button"
                                            accessibilityLabel="Edit routine"
                                            style={({ pressed }) => [
                                                styles.editRoutineBtn,
                                                pressed && styles.editRoutineBtnPressed,
                                            ]}
                                        >
                                            <Text style={styles.editRoutineText}>Edit routine</Text>
                                        </Pressable>
                                    </View>

                                    {assignedRoutine.description ? (
                                        <Text style={styles.dossierRoutineDesc}>
                                            {assignedRoutine.description}
                                        </Text>
                                    ) : null}

                                    <View style={styles.exerciseTable}>
                                        {resolvedExercises.length === 0 ? (
                                            <Text style={styles.dossierEmptyExText}>
                                                No exercises added to this routine yet.
                                            </Text>
                                        ) : (
                                            resolvedExercises.map((exercise, idx) => (
                                                <View
                                                    key={exercise.id}
                                                    style={[
                                                        styles.dossierExerciseRow,
                                                        idx > 0 && styles.exerciseRowBorder,
                                                        idx % 2 === 1 && styles.exerciseRowAlt,
                                                    ]}
                                                >
                                                    <Text
                                                        style={[
                                                            styles.exerciseIndex,
                                                            tokens.typography.crispPixelText,
                                                        ]}
                                                    >
                                                        {String(idx + 1).padStart(2, "0")}
                                                    </Text>
                                                    <View style={styles.dossierExerciseNameCol}>
                                                        <Text
                                                            style={styles.dossierExerciseName}
                                                            numberOfLines={1}
                                                        >
                                                            {exercise.exercise_name}
                                                        </Text>
                                                        {exercise.isSwapped ? (
                                                            <Text style={styles.swappedInlineTag}>
                                                                Swapped
                                                            </Text>
                                                        ) : null}
                                                    </View>
                                                    <View style={styles.exerciseRxTag}>
                                                        <Text
                                                            style={styles.exerciseRxText}
                                                            numberOfLines={1}
                                                        >
                                                            {exercise.target_sets}×
                                                            {formatExerciseRange(
                                                                exercise.min_reps,
                                                                exercise.max_reps,
                                                                exercise.exercise_name
                                                            )}
                                                        </Text>
                                                    </View>
                                                </View>
                                            ))
                                        )}
                                    </View>
                                </View>
                            </>
                        ) : (
                            <View style={styles.dossierRestBox}>
                                <View style={styles.dossierRestIconWell}>
                                    <PixelIcon
                                        name="moon"
                                        color={tokens.colors.semantic.gralatGoldLight}
                                        pixelSize={2}
                                    />
                                </View>
                                <Text
                                    style={[
                                        styles.dossierRestTitle,
                                        tokens.typography.crispPixelText,
                                    ]}
                                >
                                    Rest Day
                                </Text>
                                <Text style={styles.dossierRestSub}>
                                    Recovery day. Tap Assign above to schedule a routine.
                                </Text>
                            </View>
                        )}
                    </View>
                </View>

                {/* Workout Routines Roster Card */}
                <View style={styles.routinesFooterCard}>
                    <View style={styles.routinesFooterHeader}>
                        <Text
                            style={[
                                styles.routinesFooterTitle,
                                tokens.typography.crispPixelText,
                            ]}
                        >
                            ROUTINES
                        </Text>
                        <Text style={styles.routinesFooterSub}>
                            {routines.length} in {plan.name}
                        </Text>
                    </View>

                    {assignedRoutine && !isRoutinesExpanded ? (
                        <Pressable
                            onPress={() => handleOpenEditRoutine(assignedRoutine)}
                            accessibilityRole="button"
                            accessibilityLabel={`Edit ${assignedRoutine.name}`}
                            style={({ pressed }) => [
                                styles.routineOverviewPill,
                                styles.routineOverviewPillActive,
                                pressed && styles.routineOverviewPillPressed,
                            ]}
                        >
                            <Text
                                style={[
                                    styles.routinePillName,
                                    styles.routinePillNameActive,
                                ]}
                                numberOfLines={1}
                            >
                                {assignedRoutine.name}
                            </Text>
                            <Text
                                style={[
                                    styles.routinePillMeta,
                                    styles.routinePillMetaActive,
                                ]}
                            >
                                {assignedRoutine.planned_exercises.length} lifts
                            </Text>
                        </Pressable>
                    ) : null}

                    <View style={styles.routinesActionsRow}>
                        <OakButton
                            label="Add"
                            variant="primary"
                            onPress={() => {
                                setRoutineError(null);
                                setIsRoutineModalOpen(true);
                            }}
                            leftIcon={
                                <PixelIcon
                                    name="plus"
                                    color={tokens.colors.text.onLight}
                                    pixelSize={2}
                                />
                            }
                            style={styles.footerActionBtn}
                        />
                        <OakButton
                            label={isRoutinesExpanded ? "Hide" : "More"}
                            variant="secondary"
                            onPress={() => setIsRoutinesExpanded((prev) => !prev)}
                            style={styles.footerActionBtn}
                        />
                    </View>

                    {isRoutinesExpanded ? (
                        <View style={styles.dossierExpandedRoutines}>
                            {routines.length === 0 ? (
                                <Text style={styles.dossierEmptyExText}>
                                    No routines added to this plan yet.
                                </Text>
                            ) : (
                                routines.map((routine) => (
                                    <View key={routine.id} style={styles.dossierRoutineCard}>
                                        <View style={styles.dossierRoutineHeader}>
                                            <View style={styles.dossierRoutineHeaderCopy}>
                                                <Text style={styles.dossierRoutineTitle}>
                                                    {routine.name}
                                                </Text>
                                                {routine.routine_variants.length > 0 ? (
                                                    <Text style={styles.dossierVariantCount}>
                                                        {routine.routine_variants.length} variant
                                                        {routine.routine_variants.length === 1
                                                            ? ""
                                                            : "s"}
                                                    </Text>
                                                ) : null}
                                            </View>
                                            <Pressable
                                                style={styles.editRoutineBtn}
                                                onPress={() => handleOpenEditRoutine(routine)}
                                                accessibilityRole="button"
                                            >
                                                <Text style={styles.editRoutineText}>Edit</Text>
                                            </Pressable>
                                        </View>

                                        {routine.planned_exercises.length === 0 ? (
                                            <Text style={styles.dossierEmptyExText}>
                                                No exercises assigned yet.
                                            </Text>
                                        ) : (
                                            routine.planned_exercises.map((exercise) => (
                                                <View
                                                    key={exercise.id}
                                                    style={styles.dossierCompactExRow}
                                                >
                                                    <Text
                                                        style={styles.dossierExerciseName}
                                                        numberOfLines={1}
                                                    >
                                                        {exercise.exercise_name}
                                                    </Text>
                                                    <Text style={styles.dossierCompactRx}>
                                                        {exercise.target_sets}×
                                                        {formatExerciseRange(
                                                            exercise.min_reps,
                                                            exercise.max_reps,
                                                            exercise.exercise_name
                                                        )}
                                                    </Text>
                                                </View>
                                            ))
                                        )}
                                    </View>
                                ))
                            )}
                        </View>
                    ) : null}
                </View>
            </DossierBookShell>

            <Modal
                visible={isRoutineModalOpen}
                animationType="fade"
                transparent
                onRequestClose={() => {
                    if (!isSubmitting) {
                        setIsRoutineModalOpen(false);
                    }
                }}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    style={styles.modalOverlay}
                >
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>New Workout Routine</Text>

                        <TextInput
                            style={styles.input}
                            placeholder="Routine name (e.g., Chest + Tri, Upper)"
                            placeholderTextColor={tokens.colors.text.mutedOnDark}
                            value={routineName}
                            onChangeText={setRoutineName}
                            autoFocus
                        />

                        <TextInput
                            style={[styles.input, styles.textArea]}
                            placeholder="Description or notes (optional)"
                            placeholderTextColor={tokens.colors.text.mutedOnDark}
                            value={routineDescription}
                            onChangeText={setRoutineDescription}
                            multiline
                            numberOfLines={3}
                        />

                        {routineError ? (
                            <Text style={styles.routineError}>{routineError}</Text>
                        ) : null}

                        <View style={styles.modalButtonRow}>
                            <TouchableOpacity
                                style={[styles.modalButton, styles.cancelButton]}
                                onPress={() => {
                                    setRoutineName("");
                                    setRoutineDescription("");
                                    setRoutineError(null);
                                    setIsRoutineModalOpen(false);
                                }}
                                disabled={isSubmitting}
                            >
                                <Text style={styles.cancelButtonText}>Cancel</Text>
                            </TouchableOpacity>

                            <TouchableOpacity
                                style={[
                                    styles.modalButton,
                                    styles.submitButton,
                                    (!routineName.trim() || isSubmitting) && styles.disabledButton,
                                ]}
                                onPress={handleCreateRoutine}
                                disabled={!routineName.trim() || isSubmitting}
                            >
                                <Text style={styles.submitButtonText}>
                                    {isSubmitting ? "Creating..." : "Save Routine"}
                                </Text>
                            </TouchableOpacity>
                        </View>
                    </View>
                </KeyboardAvoidingView>
            </Modal>

            <Modal
                visible={editingRoutine !== null}
                animationType="slide"
                transparent
                onRequestClose={() => {
                    if (!isSubmittingExercise && !deletingExerciseId && !isSavingRoutineDetails) {
                        setEditingRoutine(null);
                        setIsAddingExerciseInline(false);
                    }
                }}
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === "ios" ? "padding" : "height"}
                    style={styles.routineEditorOverlay}
                >
                    <View style={styles.modalSheetContent}>
                        <View style={styles.sheetHeader}>
                            <View style={styles.sheetHeadingCopy}>
                                <View style={styles.sheetTitleRow}>
                                    <Text style={styles.sheetTitle} numberOfLines={1}>
                                        {editingRoutine?.name}
                                    </Text>
                                    <TouchableOpacity
                                        style={[
                                            styles.editTitleButton,
                                            isEditingRoutineDetails && styles.editTitleButtonActive,
                                        ]}
                                        onPress={() => {
                                            setIsEditingRoutineDetails((prev) => !prev);
                                            setIsConfirmingDeleteRoutine(false);
                                        }}
                                        activeOpacity={0.75}
                                        accessibilityRole="button"
                                        accessibilityLabel="Edit routine name and notes"
                                    >
                                        <PixelIcon
                                            name={isEditingRoutineDetails ? "close" : "sword"}
                                            pixelSize={1}
                                            color={
                                                isEditingRoutineDetails
                                                    ? tokens.colors.text.onDark
                                                    : tokens.colors.text.onLight
                                            }
                                        />
                                    </TouchableOpacity>
                                </View>
                                <Text style={styles.sheetSubtitle} numberOfLines={1}>
                                    {editingRoutine?.description?.trim() || "Exercises & variants"}
                                </Text>
                            </View>
                            <TouchableOpacity
                                style={styles.closeSheetButton}
                                onPress={() => {
                                    setEditingRoutine(null);
                                    setIsAddingExerciseInline(false);
                                    setIsEditingRoutineDetails(false);
                                }}
                                disabled={isSubmittingExercise || deletingExerciseId !== null || isSavingRoutineDetails}
                                accessibilityRole="button"
                                accessibilityLabel="Done managing routine"
                            >
                                <Text style={styles.closeSheetButtonText}>Done</Text>
                            </TouchableOpacity>
                        </View>

                        <ScrollView
                            style={styles.routineEditorScroll}
                            contentContainerStyle={styles.routineEditorContent}
                            keyboardShouldPersistTaps="handled"
                            scrollEnabled={dragFromIndex === null}
                        >
                            {isEditingRoutineDetails ? (
                                <View style={styles.inlineFormCard}>
                                    <Text style={styles.formHeading}>Routine Details</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Routine name"
                                        placeholderTextColor={tokens.colors.text.mutedOnDark}
                                        value={editRoutineName}
                                        onChangeText={setEditRoutineName}
                                        autoFocus
                                    />
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Description or notes (optional)"
                                        placeholderTextColor={tokens.colors.text.mutedOnDark}
                                        value={editRoutineDescription}
                                        onChangeText={setEditRoutineDescription}
                                    />
                                    <TouchableOpacity
                                        style={[
                                            styles.modalButton,
                                            styles.submitButton,
                                            (!editRoutineName.trim() ||
                                                isSavingRoutineDetails ||
                                                (editRoutineName.trim() === editingRoutine?.name &&
                                                    (editRoutineDescription.trim() || null) ===
                                                        (editingRoutine?.description ?? null))) &&
                                                styles.disabledButton,
                                        ]}
                                        onPress={() => void handleSaveRoutineDetails()}
                                        disabled={
                                            !editRoutineName.trim() ||
                                            isSavingRoutineDetails ||
                                            (editRoutineName.trim() === editingRoutine?.name &&
                                                (editRoutineDescription.trim() || null) ===
                                                    (editingRoutine?.description ?? null))
                                        }
                                    >
                                        <Text style={styles.submitButtonText}>
                                            {isSavingRoutineDetails ? "Saving..." : "Save Routine Details"}
                                        </Text>
                                    </TouchableOpacity>

                                    <View style={styles.deleteRoutineDivider} />

                                    {!isConfirmingDeleteRoutine ? (
                                        <TouchableOpacity
                                            style={styles.deleteRoutineButton}
                                            onPress={() => setIsConfirmingDeleteRoutine(true)}
                                            disabled={isSavingRoutineDetails || isDeletingRoutine}
                                            activeOpacity={0.78}
                                        >
                                            <PixelIcon
                                                name="cross"
                                                pixelSize={1}
                                                color={tokens.colors.rarity.redShade}
                                            />
                                            <Text style={styles.deleteRoutineButtonText}>
                                                Delete Routine
                                            </Text>
                                        </TouchableOpacity>
                                    ) : (
                                        <View style={styles.confirmDeleteRoutineRow}>
                                            <TouchableOpacity
                                                style={styles.confirmDeleteCancelBtn}
                                                onPress={() => setIsConfirmingDeleteRoutine(false)}
                                                disabled={isDeletingRoutine}
                                            >
                                                <Text style={styles.confirmDeleteCancelText}>Cancel</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={[
                                                    styles.confirmDeleteBtn,
                                                    isDeletingRoutine && styles.disabledButton,
                                                ]}
                                                onPress={() => void handleDeleteRoutine()}
                                                disabled={isDeletingRoutine}
                                            >
                                                <Text style={styles.confirmDeleteBtnText}>
                                                    {isDeletingRoutine ? "Deleting..." : "Confirm Delete"}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    )}
                                </View>
                            ) : null}
                            {/* Variant Switcher */}
                            <View style={styles.variantSection}>
                                <View style={styles.variantSectionHeader}>
                                    <Text style={styles.formHeading}>Routine Version</Text>
                                    {!isAddingVariant ? (
                                        <TouchableOpacity
                                            style={styles.addVariantLink}
                                            onPress={() => {
                                                setExerciseError(null);
                                                setIsAddingVariant(true);
                                            }}
                                        >
                                            <Text style={styles.addVariantLinkText}>+ New Variant</Text>
                                        </TouchableOpacity>
                                    ) : null}
                                </View>

                                <ScrollView
                                    horizontal
                                    showsHorizontalScrollIndicator={false}
                                    contentContainerStyle={styles.variantPillsRow}
                                >
                                    <TouchableOpacity
                                        style={[
                                            styles.variantPill,
                                            selectedVariantId === null && styles.variantPillActive,
                                        ]}
                                        onPress={() => {
                                            setSelectedVariantId(null);
                                            setSwappingExerciseId(null);
                                            setExerciseError(null);
                                        }}
                                    >
                                        <Text
                                            style={[
                                                styles.variantPillText,
                                                selectedVariantId === null && styles.variantPillTextActive,
                                            ]}
                                        >
                                            Base
                                        </Text>
                                    </TouchableOpacity>

                                    {editingRoutine?.routine_variants.map((variant) => {
                                        const isActive = selectedVariantId === variant.id;
                                        return (
                                            <TouchableOpacity
                                                key={variant.id}
                                                style={[
                                                    styles.variantPill,
                                                    isActive && styles.variantPillActive,
                                                ]}
                                                onPress={() => {
                                                    setSelectedVariantId(variant.id);
                                                    setIsAddingExerciseInline(false);
                                                    setSwappingExerciseId(null);
                                                    setExerciseError(null);
                                                }}
                                            >
                                                <Text
                                                    style={[
                                                        styles.variantPillText,
                                                        isActive && styles.variantPillTextActive,
                                                    ]}
                                                >
                                                    {variant.name}
                                                </Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </ScrollView>

                                {isAddingVariant ? (
                                    <View style={styles.inlineFormCard}>
                                        <Text style={styles.formHeading}>Create Variant</Text>
                                        <TextInput
                                            style={styles.input}
                                            placeholder="Variant name (e.g., Thursday, Variant B)"
                                            placeholderTextColor={tokens.colors.text.mutedOnDark}
                                            value={newVariantName}
                                            onChangeText={setNewVariantName}
                                            autoFocus
                                        />
                                        <View style={styles.modalButtonRow}>
                                            <TouchableOpacity
                                                style={[styles.modalButton, styles.cancelButton]}
                                                onPress={() => {
                                                    setIsAddingVariant(false);
                                                    setNewVariantName("");
                                                }}
                                                disabled={isSubmittingVariant}
                                            >
                                                <Text style={styles.cancelButtonText}>Cancel</Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={[
                                                    styles.modalButton,
                                                    styles.submitButton,
                                                    (!newVariantName.trim() || isSubmittingVariant) &&
                                                        styles.disabledButton,
                                                ]}
                                                onPress={() => void handleCreateVariant()}
                                                disabled={!newVariantName.trim() || isSubmittingVariant}
                                            >
                                                <Text style={styles.submitButtonText}>
                                                    {isSubmittingVariant ? "Creating..." : "Create"}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>
                                    </View>
                                ) : null}
                            </View>

                            {selectedVariantId === null ? (
                                <>
                                    {!isAddingExerciseInline ? (
                                        <View style={styles.addExerciseActionRow}>
                                            <TouchableOpacity
                                                style={styles.libraryPickerBtn}
                                                onPress={() => {
                                                    setExerciseError(null);
                                                    setExercisePickerMode("multi");
                                                }}
                                                accessibilityRole="button"
                                            >
                                                <PixelIcon
                                                    name="search"
                                                    pixelSize={2}
                                                    color={tokens.colors.text.onDark}
                                                />
                                                <Text style={styles.libraryPickerBtnText}>
                                                    Explore Exercises
                                                </Text>
                                            </TouchableOpacity>
                                            <TouchableOpacity
                                                style={styles.customExerciseBtn}
                                                onPress={() => {
                                                    setExerciseError(null);
                                                    setIsAddingExerciseInline(true);
                                                }}
                                                accessibilityRole="button"
                                            >
                                                <Text style={styles.openAddExerciseBarText}>+ Custom</Text>
                                            </TouchableOpacity>
                                        </View>
                                    ) : (
                                        <View style={styles.inlineFormCard}>
                                            <Text style={styles.formHeading}>New Exercise</Text>
                                            <TextInput
                                                style={styles.input}
                                                placeholder="Exercise name (e.g. Incline DB Press)"
                                                placeholderTextColor={tokens.colors.text.mutedOnDark}
                                                value={exerciseName}
                                                onChangeText={setExerciseName}
                                                autoFocus
                                            />

                                            <View style={styles.presetChipsRow}>
                                                {SET_REP_PRESETS.map((preset) => {
                                                    const active =
                                                        targetSets === String(preset.sets) &&
                                                        minReps === String(preset.minReps) &&
                                                        maxReps === String(preset.maxReps);
                                                    return (
                                                        <TouchableOpacity
                                                            key={preset.label}
                                                            style={[
                                                                styles.setRepPresetChip,
                                                                active && styles.setRepPresetChipActive,
                                                            ]}
                                                            onPress={() => {
                                                                setTargetSets(String(preset.sets));
                                                                setMinReps(String(preset.minReps));
                                                                setMaxReps(String(preset.maxReps));
                                                            }}
                                                        >
                                                            <Text
                                                                style={[
                                                                    styles.setRepPresetText,
                                                                    active && styles.setRepPresetTextActive,
                                                                ]}
                                                            >
                                                                {preset.label}
                                                            </Text>
                                                        </TouchableOpacity>
                                                    );
                                                })}
                                            </View>

                                            <View style={styles.numInputsRow}>
                                                <View style={styles.numInputGroup}>
                                                    <Text style={styles.inputLabel}>Sets</Text>
                                                    <TextInput
                                                        style={styles.input}
                                                        keyboardType="number-pad"
                                                        value={targetSets}
                                                        onChangeText={setTargetSets}
                                                    />
                                                </View>
                                                <View style={styles.numInputGroup}>
                                                    <Text style={styles.inputLabel}>
                                                        {isTimedExercise(exerciseName)
                                                            ? "Min Sec"
                                                            : "Min Reps"}
                                                    </Text>
                                                    <TextInput
                                                        style={styles.input}
                                                        keyboardType="number-pad"
                                                        value={minReps}
                                                        onChangeText={setMinReps}
                                                    />
                                                </View>
                                                <View style={styles.numInputGroup}>
                                                    <Text style={styles.inputLabel}>
                                                        {isTimedExercise(exerciseName)
                                                            ? "Max Sec"
                                                            : "Max Reps"}
                                                    </Text>
                                                    <TextInput
                                                        style={styles.input}
                                                        keyboardType="number-pad"
                                                        value={maxReps}
                                                        onChangeText={setMaxReps}
                                                    />
                                                </View>
                                            </View>

                                            <View style={styles.restInlineGroup}>
                                                <Text style={styles.inputLabel}>
                                                    Rest after set ({formatRestDuration(Number.parseInt(restSeconds, 10) || 0)})
                                                </Text>
                                                <View style={styles.presetChipsRow}>
                                                    {REST_PRESETS.map((sec) => {
                                                        const active = Number.parseInt(restSeconds, 10) === sec;
                                                        return (
                                                            <TouchableOpacity
                                                                key={sec}
                                                                style={[
                                                                    styles.setRepPresetChip,
                                                                    active && styles.setRepPresetChipActive,
                                                                ]}
                                                                onPress={() => setRestSeconds(String(sec))}
                                                            >
                                                                <Text
                                                                    style={[
                                                                        styles.setRepPresetText,
                                                                        active && styles.setRepPresetTextActive,
                                                                    ]}
                                                                >
                                                                    {formatRestDuration(sec)}
                                                                </Text>
                                                            </TouchableOpacity>
                                                        );
                                                    })}
                                                </View>
                                            </View>

                                            <View style={styles.modalButtonRow}>
                                                <TouchableOpacity
                                                    style={[styles.modalButton, styles.cancelButton]}
                                                    onPress={() => {
                                                        setIsAddingExerciseInline(false);
                                                        setExerciseError(null);
                                                    }}
                                                    disabled={isSubmittingExercise}
                                                >
                                                    <Text style={styles.cancelButtonText}>Cancel</Text>
                                                </TouchableOpacity>
                                                <TouchableOpacity
                                                    style={[
                                                        styles.modalButton,
                                                        styles.submitButton,
                                                        (!exerciseName.trim() || isSubmittingExercise) &&
                                                            styles.disabledButton,
                                                    ]}
                                                    onPress={() => void handleCreateExerciseInline()}
                                                    disabled={!exerciseName.trim() || isSubmittingExercise}
                                                >
                                                    <Text style={styles.submitButtonText}>
                                                        {isSubmittingExercise ? "Adding..." : "Save"}
                                                    </Text>
                                                </TouchableOpacity>
                                            </View>
                                        </View>
                                    )}

                                    {exerciseError ? (
                                        <Text style={styles.routineError}>{exerciseError}</Text>
                                    ) : null}

                                    {editingRoutine?.planned_exercises.length === 0 ? (
                                        <Text style={styles.emptyExerciseText}>
                                            No exercises in this routine yet.
                                        </Text>
                                    ) : (
                                        editingRoutine?.planned_exercises.map((exercise, exIndex) => {
                                            const isEditingRest = editingRestExerciseId === exercise.id;
                                            const isEditingPresc = editingPrescriptionId === exercise.id;
                                            const totalExercises = editingRoutine.planned_exercises.length;
                                            const isDraggingThis = dragFromIndex === exIndex;
                                            const isDropBefore =
                                                dragFromIndex !== null &&
                                                dragHoverIndex === exIndex &&
                                                dragHoverIndex < dragFromIndex;
                                            const isDropAfter =
                                                dragFromIndex !== null &&
                                                dragHoverIndex === exIndex &&
                                                dragHoverIndex > dragFromIndex;
                                            return (
                                                <DraggableExerciseRow
                                                    key={exercise.id}
                                                    index={exIndex}
                                                    totalCount={totalExercises}
                                                    isDragging={isDraggingThis}
                                                    isDropTargetBefore={isDropBefore}
                                                    isDropTargetAfter={isDropAfter}
                                                    disabled={
                                                        isReorderingExercises ||
                                                        totalExercises <= 1 ||
                                                        isEditingRest ||
                                                        isEditingPresc
                                                    }
                                                    onDragStart={(idx) => {
                                                        setEditingRestExerciseId(null);
                                                        setEditingPrescriptionId(null);
                                                        setDragFromIndex(idx);
                                                        setDragHoverIndex(idx);
                                                    }}
                                                    onDragHover={(targetIdx) => setDragHoverIndex(targetIdx)}
                                                    onDragEnd={(from, to) =>
                                                        void handleReorderExercise(from, to)
                                                    }
                                                    onDragCancel={() => {
                                                        setDragFromIndex(null);
                                                        setDragHoverIndex(null);
                                                    }}
                                                >
                                                    <View style={styles.manageExerciseBlock}>
                                                        <View style={styles.manageExerciseRow}>
                                                            <View style={styles.manageExerciseCopy}>
                                                                <Text style={styles.manageExerciseName}>
                                                                    {exercise.exercise_name}
                                                                </Text>
                                                                <View style={styles.manageExerciseMetaRow}>
                                                                    <TouchableOpacity
                                                                        style={[
                                                                            styles.prescBadgePill,
                                                                            isEditingPresc && styles.restBadgePillActive,
                                                                        ]}
                                                                        onPress={() => {
                                                                            if (isEditingPresc) {
                                                                                setEditingPrescriptionId(null);
                                                                            } else {
                                                                                setEditingRestExerciseId(null);
                                                                                setEditingPrescriptionId(exercise.id);
                                                                                setEditPrescSets(String(exercise.target_sets));
                                                                                setEditPrescMinReps(String(exercise.min_reps));
                                                                                setEditPrescMaxReps(String(exercise.max_reps));
                                                                            }
                                                                        }}
                                                                        activeOpacity={0.75}
                                                                        accessibilityRole="button"
                                                                        accessibilityLabel={`Edit sets and ${isTimedExercise(exercise.exercise_name) ? "seconds" : "reps"} for ${exercise.exercise_name}`}
                                                                    >
                                                                        <Text style={styles.prescBadgeText}>
                                                                            {exercise.target_sets} ×{" "}
                                                                            {formatExerciseRange(
                                                                                exercise.min_reps,
                                                                                exercise.max_reps,
                                                                                exercise.exercise_name
                                                                            )}
                                                                        </Text>
                                                                        <PixelIcon
                                                                            name="sword"
                                                                            pixelSize={1}
                                                                            color={tokens.colors.text.mutedOnLight}
                                                                        />
                                                                    </TouchableOpacity>
                                                                    <TouchableOpacity
                                                                        style={[
                                                                            styles.restBadgePill,
                                                                            isEditingRest && styles.restBadgePillActive,
                                                                        ]}
                                                                        onPress={() => {
                                                                            if (isEditingRest) {
                                                                                setEditingRestExerciseId(null);
                                                                            } else {
                                                                                setEditingPrescriptionId(null);
                                                                                setEditingRestExerciseId(exercise.id);
                                                                                setEditingRestDraft(
                                                                                    String(exercise.rest_seconds ?? 90)
                                                                                );
                                                                            }
                                                                        }}
                                                                        activeOpacity={0.75}
                                                                        accessibilityRole="button"
                                                                        accessibilityLabel={`Edit rest time for ${exercise.exercise_name}`}
                                                                    >
                                                                        <PixelIcon
                                                                            name="lantern"
                                                                            pixelSize={1}
                                                                            color={tokens.colors.surfaces.meadowDeep}
                                                                        />
                                                                        <Text style={styles.restBadgeText}>
                                                                            {formatRestDuration(exercise.rest_seconds)}
                                                                        </Text>
                                                                    </TouchableOpacity>
                                                                </View>
                                                            </View>
                                                            <TouchableOpacity
                                                                style={[
                                                                    styles.deleteExerciseButton,
                                                                    deletingExerciseId === exercise.id &&
                                                                        styles.disabledButton,
                                                                ]}
                                                                onPress={() => void handleDeleteExercise(exercise.id)}
                                                                disabled={deletingExerciseId !== null}
                                                                accessibilityRole="button"
                                                                accessibilityLabel={`Remove ${exercise.exercise_name}`}
                                                            >
                                                                <Text style={styles.deleteExerciseButtonText}>
                                                                    {deletingExerciseId === exercise.id ? "…" : "−"}
                                                                </Text>
                                                            </TouchableOpacity>
                                                        </View>

                                                    {isEditingPresc ? (
                                                        <View style={styles.inlineRestEditor}>
                                                            <Text style={styles.restEditorTitle}>
                                                                {isTimedExercise(exercise.exercise_name)
                                                                    ? "Sets & Seconds"
                                                                    : "Sets & Reps"}
                                                            </Text>
                                                            <View style={styles.presetChipsRow}>
                                                                {SET_REP_PRESETS.map((preset) => {
                                                                    const active =
                                                                        editPrescSets === String(preset.sets) &&
                                                                        editPrescMinReps === String(preset.minReps) &&
                                                                        editPrescMaxReps === String(preset.maxReps);
                                                                    return (
                                                                        <TouchableOpacity
                                                                            key={preset.label}
                                                                            style={[
                                                                                styles.setRepPresetChip,
                                                                                active && styles.setRepPresetChipActive,
                                                                            ]}
                                                                            onPress={() => {
                                                                                setEditPrescSets(String(preset.sets));
                                                                                setEditPrescMinReps(String(preset.minReps));
                                                                                setEditPrescMaxReps(String(preset.maxReps));
                                                                            }}
                                                                        >
                                                                            <Text
                                                                                style={[
                                                                                    styles.setRepPresetText,
                                                                                    active &&
                                                                                        styles.setRepPresetTextActive,
                                                                                ]}
                                                                            >
                                                                                {preset.label}
                                                                            </Text>
                                                                        </TouchableOpacity>
                                                                    );
                                                                })}
                                                            </View>
                                                            <View style={styles.numInputsRow}>
                                                                <View style={styles.numInputGroup}>
                                                                    <Text style={styles.inputLabel}>Sets</Text>
                                                                    <TextInput
                                                                        style={styles.customRestInput}
                                                                        keyboardType="number-pad"
                                                                        value={editPrescSets}
                                                                        onChangeText={setEditPrescSets}
                                                                    />
                                                                </View>
                                                                <View style={styles.numInputGroup}>
                                                                    <Text style={styles.inputLabel}>
                                                                        {isTimedExercise(exercise.exercise_name)
                                                                            ? "Min Sec"
                                                                            : "Min"}
                                                                    </Text>
                                                                    <TextInput
                                                                        style={styles.customRestInput}
                                                                        keyboardType="number-pad"
                                                                        value={editPrescMinReps}
                                                                        onChangeText={setEditPrescMinReps}
                                                                    />
                                                                </View>
                                                                <View style={styles.numInputGroup}>
                                                                    <Text style={styles.inputLabel}>
                                                                        {isTimedExercise(exercise.exercise_name)
                                                                            ? "Max Sec"
                                                                            : "Max"}
                                                                    </Text>
                                                                    <TextInput
                                                                        style={styles.customRestInput}
                                                                        keyboardType="number-pad"
                                                                        value={editPrescMaxReps}
                                                                        onChangeText={setEditPrescMaxReps}
                                                                    />
                                                                </View>
                                                            </View>
                                                            <View style={styles.customRestRow}>
                                                                <TouchableOpacity
                                                                    style={styles.confirmDeleteCancelBtn}
                                                                    onPress={() => setEditingPrescriptionId(null)}
                                                                    disabled={isSavingPrescription}
                                                                >
                                                                    <Text style={styles.confirmDeleteCancelText}>
                                                                        Cancel
                                                                    </Text>
                                                                </TouchableOpacity>
                                                                <TouchableOpacity
                                                                    style={[
                                                                        styles.customRestSaveBtn,
                                                                        isSavingPrescription && styles.disabledButton,
                                                                    ]}
                                                                    onPress={() =>
                                                                        void handleSavePrescription(exercise.id)
                                                                    }
                                                                    disabled={isSavingPrescription}
                                                                >
                                                                    <Text style={styles.customRestSaveText}>
                                                                        {isSavingPrescription ? "Saving..." : "Save"}
                                                                    </Text>
                                                                </TouchableOpacity>
                                                            </View>
                                                        </View>
                                                    ) : null}

                                                    {isEditingRest ? (
                                                        <View style={styles.inlineRestEditor}>
                                                            <Text style={styles.restEditorTitle}>
                                                                Rest after set
                                                            </Text>
                                                            <View style={styles.presetChipsRow}>
                                                                {REST_PRESETS.map((sec) => {
                                                                    const active =
                                                                        Number.parseInt(editingRestDraft, 10) === sec;
                                                                    return (
                                                                        <TouchableOpacity
                                                                            key={sec}
                                                                            style={[
                                                                                styles.setRepPresetChip,
                                                                                active && styles.setRepPresetChipActive,
                                                                            ]}
                                                                            onPress={() =>
                                                                                void handleSaveExerciseRest(exercise.id, sec)
                                                                            }
                                                                            disabled={isSavingRest}
                                                                        >
                                                                            <Text
                                                                                style={[
                                                                                    styles.setRepPresetText,
                                                                                    active &&
                                                                                        styles.setRepPresetTextActive,
                                                                                ]}
                                                                            >
                                                                                {formatRestDuration(sec)}
                                                                            </Text>
                                                                        </TouchableOpacity>
                                                                    );
                                                                })}
                                                            </View>
                                                            <View style={styles.customRestRow}>
                                                                <TextInput
                                                                    style={styles.customRestInput}
                                                                    keyboardType="number-pad"
                                                                    value={editingRestDraft}
                                                                    onChangeText={setEditingRestDraft}
                                                                    placeholder="Seconds (e.g. 90)"
                                                                    placeholderTextColor={tokens.colors.text.mutedOnDark}
                                                                />
                                                                <TouchableOpacity
                                                                    style={[
                                                                        styles.customRestSaveBtn,
                                                                        isSavingRest && styles.disabledButton,
                                                                    ]}
                                                                    onPress={() => {
                                                                        const parsed = Number.parseInt(
                                                                            editingRestDraft,
                                                                            10
                                                                        );
                                                                        void handleSaveExerciseRest(
                                                                            exercise.id,
                                                                            Number.isFinite(parsed) && parsed >= 0
                                                                                ? parsed
                                                                                : 90
                                                                        );
                                                                    }}
                                                                    disabled={isSavingRest}
                                                                >
                                                                    <Text style={styles.customRestSaveText}>
                                                                        {isSavingRest ? "Saving..." : "Save"}
                                                                    </Text>
                                                                </TouchableOpacity>
                                                            </View>
                                                        </View>
                                                    ) : null}
                                                    </View>
                                                </DraggableExerciseRow>
                                            );
                                        })
                                    )}
                                </>
                            ) : (() => {
                                const activeVariant = editingRoutine?.routine_variants.find(
                                    (v) => v.id === selectedVariantId
                                );
                                if (!activeVariant || !editingRoutine) {
                                    return null;
                                }
                                const resolved = resolveRoutineExercises(
                                    editingRoutine.planned_exercises,
                                    activeVariant.routine_variant_overrides
                                );

                                return (
                                    <>
                                        <View style={styles.variantInfoBanner}>
                                            <Text style={styles.variantInfoText}>
                                                Swaps here only affect &quot;{activeVariant.name}&quot;. Unswapped
                                                exercises inherit edits from Base.
                                            </Text>
                                            <TouchableOpacity
                                                onPress={() => void handleDeleteVariant(activeVariant.id)}
                                                disabled={isSubmittingVariant}
                                            >
                                                <Text style={styles.deleteVariantText}>Delete Variant</Text>
                                            </TouchableOpacity>
                                        </View>

                                        {exerciseError ? (
                                            <Text style={styles.routineError}>{exerciseError}</Text>
                                        ) : null}

                                        {resolved.length === 0 ? (
                                            <Text style={styles.emptyExerciseText}>
                                                Add exercises in Base first, then swap slots here.
                                            </Text>
                                        ) : (
                                            resolved.map((exercise) => {
                                                const isEditingThisSwap = swappingExerciseId === exercise.id;
                                                return (
                                                    <View key={exercise.id} style={styles.variantSlotCard}>
                                                        <View style={styles.manageExerciseRowBorderless}>
                                                            <View style={styles.manageExerciseCopy}>
                                                                <View style={styles.slotNameRow}>
                                                                    <Text style={styles.manageExerciseName}>
                                                                        {exercise.exercise_name}
                                                                    </Text>
                                                                    {exercise.isSwapped ? (
                                                                        <View style={styles.swappedBadge}>
                                                                            <Text style={styles.swappedBadgeText}>
                                                                                Swapped
                                                                            </Text>
                                                                        </View>
                                                                    ) : null}
                                                                </View>
                                                                <Text style={styles.manageExerciseMeta}>
                                                                    {exercise.target_sets} sets × {exercise.min_reps}–
                                                                    {exercise.max_reps}{" "}
                                                                    {isTimedExercise(exercise.exercise_name)
                                                                        ? "sec"
                                                                        : "reps"}
                                                                </Text>
                                                                {exercise.isSwapped ? (
                                                                    <Text style={styles.baseReferenceText}>
                                                                        Base: {exercise.baseExerciseName}
                                                                    </Text>
                                                                ) : null}
                                                            </View>

                                                            <View style={styles.swapActionsRow}>
                                                                <TouchableOpacity
                                                                    style={styles.swapButton}
                                                                    onPress={() => handleStartSwap(exercise)}
                                                                    disabled={isSavingSwap}
                                                                >
                                                                    <Text style={styles.swapButtonText}>
                                                                        {exercise.isSwapped ? "Edit" : "Swap"}
                                                                    </Text>
                                                                </TouchableOpacity>
                                                                {exercise.isSwapped && exercise.overrideId ? (
                                                                    <TouchableOpacity
                                                                        style={styles.resetSwapButton}
                                                                        onPress={() =>
                                                                            void handleResetSwap(
                                                                                exercise.overrideId!,
                                                                                exercise.id
                                                                            )
                                                                        }
                                                                        disabled={isSavingSwap}
                                                                    >
                                                                        <Text style={styles.resetSwapButtonText}>
                                                                            Reset
                                                                        </Text>
                                                                    </TouchableOpacity>
                                                                ) : null}
                                                            </View>
                                                        </View>

                                                        {isEditingThisSwap ? (
                                                            <View style={styles.inlineFormCard}>
                                                                <View style={styles.swapHeadingRow}>
                                                                    <Text style={styles.formHeading}>
                                                                        Swap for {activeVariant.name}
                                                                    </Text>
                                                                    <TouchableOpacity
                                                                        style={styles.swapPickBtn}
                                                                        onPress={() => setExercisePickerMode("single")}
                                                                    >
                                                                        <PixelIcon
                                                                            name="search"
                                                                            pixelSize={1}
                                                                            color={tokens.colors.surfaces.meadowDeep}
                                                                        />
                                                                        <Text style={styles.swapPickBtnText}>Library</Text>
                                                                    </TouchableOpacity>
                                                                </View>
                                                                <TextInput
                                                                    style={styles.input}
                                                                    placeholder="Replacement exercise (e.g. JM Press)"
                                                                    placeholderTextColor={tokens.colors.text.mutedOnDark}
                                                                    value={swapExerciseName}
                                                                    onChangeText={setSwapExerciseName}
                                                                    autoFocus
                                                                />
                                                                <View style={styles.presetChipsRow}>
                                                                    {SET_REP_PRESETS.map((preset) => {
                                                                        const active =
                                                                            swapTargetSets === String(preset.sets) &&
                                                                            swapMinReps === String(preset.minReps) &&
                                                                            swapMaxReps === String(preset.maxReps);
                                                                        return (
                                                                            <TouchableOpacity
                                                                                key={preset.label}
                                                                                style={[
                                                                                    styles.setRepPresetChip,
                                                                                    active && styles.setRepPresetChipActive,
                                                                                ]}
                                                                                onPress={() => {
                                                                                    setSwapTargetSets(String(preset.sets));
                                                                                    setSwapMinReps(String(preset.minReps));
                                                                                    setSwapMaxReps(String(preset.maxReps));
                                                                                }}
                                                                            >
                                                                                <Text
                                                                                    style={[
                                                                                        styles.setRepPresetText,
                                                                                        active && styles.setRepPresetTextActive,
                                                                                    ]}
                                                                                >
                                                                                    {preset.label}
                                                                                </Text>
                                                                            </TouchableOpacity>
                                                                        );
                                                                    })}
                                                                </View>
                                                                <View style={styles.numInputsRow}>
                                                                    <View style={styles.numInputGroup}>
                                                                        <Text style={styles.inputLabel}>Sets</Text>
                                                                        <TextInput
                                                                            style={styles.input}
                                                                            keyboardType="number-pad"
                                                                            value={swapTargetSets}
                                                                            onChangeText={setSwapTargetSets}
                                                                        />
                                                                    </View>
                                                                    <View style={styles.numInputGroup}>
                                                                        <Text style={styles.inputLabel}>
                                                                            {isTimedExercise(swapExerciseName)
                                                                                ? "Min Sec"
                                                                                : "Min Reps"}
                                                                        </Text>
                                                                        <TextInput
                                                                            style={styles.input}
                                                                            keyboardType="number-pad"
                                                                            value={swapMinReps}
                                                                            onChangeText={setSwapMinReps}
                                                                        />
                                                                    </View>
                                                                    <View style={styles.numInputGroup}>
                                                                        <Text style={styles.inputLabel}>
                                                                            {isTimedExercise(swapExerciseName)
                                                                                ? "Max Sec"
                                                                                : "Max Reps"}
                                                                        </Text>
                                                                        <TextInput
                                                                            style={styles.input}
                                                                            keyboardType="number-pad"
                                                                            value={swapMaxReps}
                                                                            onChangeText={setSwapMaxReps}
                                                                        />
                                                                    </View>
                                                                </View>
                                                                <View style={styles.modalButtonRow}>
                                                                    <TouchableOpacity
                                                                        style={[styles.modalButton, styles.cancelButton]}
                                                                        onPress={() => setSwappingExerciseId(null)}
                                                                        disabled={isSavingSwap}
                                                                    >
                                                                        <Text style={styles.cancelButtonText}>
                                                                            Cancel
                                                                        </Text>
                                                                    </TouchableOpacity>
                                                                    <TouchableOpacity
                                                                        style={[
                                                                            styles.modalButton,
                                                                            styles.submitButton,
                                                                            (!swapExerciseName.trim() || isSavingSwap) &&
                                                                                styles.disabledButton,
                                                                        ]}
                                                                        onPress={() =>
                                                                            void handleSaveSwap(exercise.id)
                                                                        }
                                                                        disabled={
                                                                            !swapExerciseName.trim() || isSavingSwap
                                                                        }
                                                                    >
                                                                        <Text style={styles.submitButtonText}>
                                                                            {isSavingSwap ? "Saving..." : "Save Swap"}
                                                                        </Text>
                                                                    </TouchableOpacity>
                                                                </View>
                                                            </View>
                                                        ) : null}
                                                    </View>
                                                );
                                            })
                                        )}
                                    </>
                                );
                            })()}
                        </ScrollView>
                    </View>

                    <ExercisePickerModal
                        visible={exercisePickerMode !== null}
                        inline
                        mode={exercisePickerMode ?? "multi"}
                        title={
                            exercisePickerMode === "single"
                                ? "Pick Replacement Exercise"
                                : "Add Exercises"
                        }
                        existingNames={
                            editingRoutine?.planned_exercises.map((e) => e.exercise_name) ?? []
                        }
                        isSubmitting={isSubmittingExercise}
                        onClose={() => setExercisePickerMode(null)}
                        onConfirm={async (picked) => {
                            if (exercisePickerMode === "single" && picked[0]) {
                                setSwapExerciseName(picked[0].exercise_name);
                                setSwapTargetSets(String(picked[0].target_sets));
                                setSwapMinReps(String(picked[0].min_reps));
                                setSwapMaxReps(String(picked[0].max_reps));
                                setExercisePickerMode(null);
                                return;
                            }
                            await handleBatchAddExercises(picked);
                        }}
                    />
                </KeyboardAvoidingView>
            </Modal>

            <Modal
                visible={selectedDayForAssignment !== null}
                animationType="fade"
                transparent
                onRequestClose={() => {
                    if (!isAssigningDay) {
                        setSelectedDayForAssignment(null);
                    }
                }}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <Text style={styles.modalTitle}>
                            {selectedDayForAssignment
                                ? `Assign Split to ${DAYS_OF_WEEK[selectedDayForAssignment.dayOfWeek]}`
                                : "Assign Schedule"}
                        </Text>

                        <ScrollView
                            style={styles.optionListScroll}
                            contentContainerStyle={styles.optionList}
                            showsVerticalScrollIndicator={false}
                        >
                            <TouchableOpacity
                                style={[
                                    styles.optionCard,
                                    selectedDayForAssignment?.isRest && styles.optionCardSelected,
                                ]}
                                onPress={() => void handleAssignRoutine(null, true, null)}
                                disabled={isAssigningDay}
                            >
                                <Text style={styles.optionTitle}>Rest Day</Text>
                                <Text style={styles.optionSubtitle}>No workouts scheduled for this day</Text>
                            </TouchableOpacity>

                            {routines.map((routine) => {
                                const isBaseSelected =
                                    !selectedDayForAssignment?.isRest &&
                                    selectedDayForAssignment?.routineId === routine.id &&
                                    !selectedDayForAssignment?.variantId;

                                return (
                                    <View key={routine.id} style={styles.assignRoutineGroup}>
                                        <TouchableOpacity
                                            style={[
                                                styles.optionCard,
                                                isBaseSelected && styles.optionCardSelected,
                                            ]}
                                            onPress={() => void handleAssignRoutine(routine.id, false, null)}
                                            disabled={isAssigningDay}
                                        >
                                            <Text style={styles.optionTitle}>
                                                {routine.name}
                                                {routine.routine_variants.length > 0 ? " (Base)" : ""}
                                            </Text>
                                            {routine.description ? (
                                                <Text style={styles.optionSubtitle}>{routine.description}</Text>
                                            ) : null}
                                        </TouchableOpacity>

                                        {routine.routine_variants.length > 0 ? (
                                            <View style={styles.assignVariantsRow}>
                                                {routine.routine_variants.map((variant) => {
                                                    const isVariantSelected =
                                                        !selectedDayForAssignment?.isRest &&
                                                        selectedDayForAssignment?.routineId === routine.id &&
                                                        selectedDayForAssignment?.variantId === variant.id;
                                                    return (
                                                        <TouchableOpacity
                                                            key={variant.id}
                                                            style={[
                                                                styles.assignVariantChip,
                                                                isVariantSelected &&
                                                                    styles.assignVariantChipSelected,
                                                            ]}
                                                            onPress={() =>
                                                                void handleAssignRoutine(
                                                                    routine.id,
                                                                    false,
                                                                    variant.id
                                                                )
                                                            }
                                                            disabled={isAssigningDay}
                                                        >
                                                            <Text
                                                                style={[
                                                                    styles.assignVariantChipText,
                                                                    isVariantSelected &&
                                                                        styles.assignVariantChipTextSelected,
                                                                ]}
                                                            >
                                                                {variant.name}
                                                            </Text>
                                                        </TouchableOpacity>
                                                    );
                                                })}
                                            </View>
                                        ) : null}
                                    </View>
                                );
                            })}
                        </ScrollView>

                        {assignmentError ? (
                            <Text style={styles.routineError}>{assignmentError}</Text>
                        ) : null}

                        <TouchableOpacity
                            style={[styles.modalButton, styles.cancelButton, styles.assignmentCancelButton]}
                            onPress={() => setSelectedDayForAssignment(null)}
                            disabled={isAssigningDay}
                        >
                            <Text style={styles.cancelButtonText}>Cancel</Text>
                        </TouchableOpacity>
                    </View>
                </View>
            </Modal>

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
    dossierStateBox: {
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: tokens.spacing.xl,
        gap: tokens.spacing.md,
    },
    dossierStateTitle: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.cardTitle.fontSize,
        lineHeight: tokens.typography.roles.cardTitle.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
        textAlign: "center",
    },
    dossierStateText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "500",
        color: tokens.colors.text.mutedOnLight,
        textAlign: "center",
    },
    daysStamp: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        borderRadius: tokens.radii.pixel,
        paddingHorizontal: tokens.spacing.sm,
        paddingVertical: tokens.spacing.xs,
    },
    daysStampText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.caption.fontSize,
        lineHeight: tokens.typography.roles.caption.lineHeight,
        fontWeight: "700",
        color: tokens.colors.semantic.gralatGreenLight,
        fontVariant: ["lining-nums", "tabular-nums"],
    },
    planBanner: {
        position: "relative",
        backgroundColor: tokens.colors.surfaces.hudBase,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        borderRadius: tokens.radii.pixel,
        paddingTop: tokens.spacing.sm + 4,
        paddingBottom: tokens.spacing.sm,
        paddingHorizontal: tokens.spacing.sm + 4,
        gap: tokens.spacing.sm,
        overflow: "hidden",
        ...tokens.elevation.flat,
    },
    planBannerTopAccent: {
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 3,
        backgroundColor: tokens.colors.semantic.gralatGreen,
    },
    rivetDot: {
        position: "absolute",
        width: 3,
        height: 3,
        backgroundColor: tokens.colors.semantic.gralatGold,
    },
    rivetTL: { top: 6, left: 4 },
    rivetTR: { top: 6, right: 4 },
    rivetBL: { bottom: 4, left: 4 },
    rivetBR: { bottom: 4, right: 4 },
    planBannerRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: tokens.spacing.sm,
    },
    planBannerIcon: {
        width: 38,
        height: 38,
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.hardware.trimOak,
        alignItems: "center",
        justifyContent: "center",
    },
    planBannerInfo: {
        flex: 1,
        gap: 1,
    },
    planBannerName: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.cardTitle.fontSize,
        lineHeight: tokens.typography.roles.cardTitle.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.gralatGold,
    },
    planBannerSub: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "500",
        color: tokens.colors.text.mutedOnDark,
    },
    planDaysChip: {
        backgroundColor: tokens.colors.surfaces.meadowDeep,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.semantic.gralatGreen,
        paddingHorizontal: tokens.spacing.xs + 3,
        paddingVertical: 3,
    },
    planDaysChipText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.caption.fontSize,
        lineHeight: tokens.typography.roles.caption.lineHeight,
        fontWeight: "700",
        color: tokens.colors.semantic.gralatGreenLight,
    },
    cadenceRow: {
        flexDirection: "row",
        gap: 4,
        paddingTop: 2,
    },
    cadencePip: {
        flex: 1,
        height: 5,
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderWidth: 1,
        borderColor: tokens.colors.hardware.pixelInk,
    },
    cadencePipActive: {
        backgroundColor: tokens.colors.surfaces.meadowBase,
    },
    cadencePipSelected: {
        backgroundColor: tokens.colors.semantic.gralatGold,
    },
    connectedLedgerWrap: {
        gap: 0,
    },
    weekTabsRow: {
        flexDirection: "row",
        gap: 3,
        zIndex: 4,
    },
    dayTabBtn: {
        flex: 1,
        minHeight: 48,
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: tokens.borders.frameThinWidth,
        borderBottomWidth: 0,
        borderColor: tokens.colors.hardware.pixelInk,
        borderRadius: tokens.radii.pixel,
        alignItems: "center",
        justifyContent: "center",
        gap: 5,
        paddingVertical: tokens.spacing.xs,
    },
    dayTabBtnSelected: {
        backgroundColor: tokens.colors.surfaces.meadowDeep,
        borderWidth: tokens.borders.frameStandardWidth,
        borderBottomWidth: 0,
        borderColor: tokens.colors.hardware.pixelInk,
        marginBottom: -2,
        paddingBottom: tokens.spacing.xs + 2,
    },
    dayTabBtnPressed: {
        backgroundColor: tokens.colors.surfaces.cobbleDark,
    },
    dayTabBtnPressedShift: {
        transform: [{ translateY: 2 }],
    },
    dayTabBtnFocused: {
        borderColor: tokens.colors.semantic.gralatGold,
    },
    dayTabText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.caption.fontSize,
        lineHeight: tokens.typography.roles.caption.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    dayTabTextSelected: {
        color: tokens.colors.text.gralatGold,
    },
    dayTabTextRest: {
        color: tokens.colors.text.mutedOnLight,
    },
    dayDot: {
        width: 6,
        height: 6,
        borderWidth: 1,
        borderColor: tokens.colors.hardware.pixelInk,
    },
    dayDotActive: {
        backgroundColor: tokens.colors.semantic.gralatGreen,
    },
    dayDotSelected: {
        backgroundColor: tokens.colors.semantic.gralatGold,
    },
    dayDotRest: {
        backgroundColor: tokens.colors.surfaces.cobbleDark,
        opacity: 0.45,
    },
    dayLedgerCard: {
        backgroundColor: tokens.colors.surfaces.cobbleLight,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        borderRadius: tokens.radii.pixel,
        overflow: "hidden",
        ...tokens.elevation.flat,
    },
    dayHeaderBand: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: tokens.spacing.xs,
        backgroundColor: tokens.colors.surfaces.meadowDeep,
        borderBottomWidth: tokens.borders.frameStandardWidth,
        borderBottomColor: tokens.colors.hardware.pixelInk,
        paddingHorizontal: tokens.spacing.sm,
        paddingVertical: tokens.spacing.sm,
    },
    dayStepperRow: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: tokens.spacing.xs,
    },
    stepperBtn: {
        width: 36,
        height: 36,
        backgroundColor: tokens.colors.surfaces.meadowBase,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        alignItems: "center",
        justifyContent: "center",
    },
    stepperBtnPressed: {
        backgroundColor: tokens.colors.surfaces.hudDeep,
    },
    chevronFlip: {
        transform: [{ scaleX: -1 }],
    },
    dayTitleCenter: {
        flex: 1,
        alignItems: "center",
    },
    activeDayTitle: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.cardTitle.fontSize,
        lineHeight: tokens.typography.roles.cardTitle.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.onDark,
    },
    activeDayTag: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "500",
        color: tokens.colors.semantic.gralatGreenLight,
    },
    assignBtn: {
        minHeight: 36,
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.semantic.gralatGold,
        paddingHorizontal: tokens.spacing.sm,
        alignItems: "center",
        justifyContent: "center",
    },
    assignBtnPressed: {
        backgroundColor: tokens.colors.surfaces.hudRaised,
    },
    assignBtnText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.caption.fontSize,
        lineHeight: tokens.typography.roles.caption.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.gralatGold,
    },
    routineStatsStrip: {
        flexDirection: "row",
        alignItems: "stretch",
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderBottomWidth: tokens.borders.frameStandardWidth,
        borderBottomColor: tokens.colors.hardware.pixelInk,
    },
    routineStatCell: {
        flex: 1,
        alignItems: "center",
        paddingVertical: tokens.spacing.xs + 3,
        gap: 2,
    },
    routineStatTop: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
    },
    routineStatDivider: {
        width: 1,
        backgroundColor: tokens.colors.surfaces.hudRaised,
    },
    routineStatValGreen: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.caption.fontSize,
        lineHeight: tokens.typography.roles.caption.lineHeight,
        fontWeight: "700",
        color: tokens.colors.semantic.gralatGreenLight,
        fontVariant: ["lining-nums", "tabular-nums"],
    },
    routineStatValGold: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.caption.fontSize,
        lineHeight: tokens.typography.roles.caption.lineHeight,
        fontWeight: "700",
        color: tokens.colors.semantic.gralatGoldLight,
        fontVariant: ["lining-nums", "tabular-nums"],
    },
    routineStatValLight: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.caption.fontSize,
        lineHeight: tokens.typography.roles.caption.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.onDark,
    },
    routineStatLabel: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "500",
        color: tokens.colors.text.mutedOnDark,
    },
    dayLedgerBody: {
        padding: tokens.spacing.sm + 2,
        gap: tokens.spacing.sm,
    },
    routineSubHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: tokens.spacing.sm,
    },
    routineTitleCluster: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: tokens.spacing.xs + 2,
    },
    routineEmeraldDot: {
        width: 8,
        height: 8,
        backgroundColor: tokens.colors.surfaces.meadowBase,
        borderWidth: 1,
        borderColor: tokens.colors.hardware.pixelInk,
    },
    routineName: {
        flex: 1,
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.body.fontSize,
        lineHeight: tokens.typography.roles.body.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    dossierRoutineDesc: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "500",
        color: tokens.colors.text.mutedOnLight,
    },
    editRoutineBtn: {
        minHeight: 34,
        justifyContent: "center",
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        paddingHorizontal: tokens.spacing.sm,
    },
    editRoutineBtnPressed: {
        backgroundColor: tokens.colors.surfaces.cobbleDark,
    },
    editRoutineText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "700",
        color: tokens.colors.surfaces.meadowDeep,
    },
    exerciseTable: {
        borderWidth: 1,
        borderColor: tokens.colors.surfaces.cobbleDark,
        backgroundColor: tokens.colors.surfaces.cobbleLight,
    },
    dossierExerciseRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: tokens.spacing.xs + 2,
        paddingVertical: 6,
        paddingHorizontal: tokens.spacing.xs + 2,
    },
    exerciseRowBorder: {
        borderTopWidth: 1,
        borderTopColor: tokens.colors.surfaces.cobbleDark,
    },
    exerciseRowAlt: {
        backgroundColor: tokens.colors.surfaces.cobbleBase,
    },
    exerciseIndex: {
        width: 22,
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.caption.fontSize,
        lineHeight: tokens.typography.roles.caption.lineHeight,
        fontWeight: "700",
        color: tokens.colors.surfaces.oakDark,
        fontVariant: ["lining-nums", "tabular-nums"],
    },
    dossierExerciseNameCol: {
        flex: 1,
    },
    dossierExerciseName: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    swappedInlineTag: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.caption.fontSize,
        lineHeight: tokens.typography.roles.caption.lineHeight,
        fontWeight: "700",
        color: tokens.colors.surfaces.meadowDeep,
    },
    exerciseRxTag: {
        flexShrink: 0,
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderWidth: 1,
        borderColor: tokens.colors.hardware.pixelInk,
        paddingHorizontal: 6,
        paddingVertical: 2,
    },
    exerciseRxText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "700",
        color: tokens.colors.semantic.gralatGoldLight,
        fontVariant: ["lining-nums", "tabular-nums"],
    },
    dossierEmptyExText: {
        padding: tokens.spacing.sm,
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "500",
        color: tokens.colors.text.mutedOnLight,
        textAlign: "center",
    },
    dossierRestBox: {
        alignItems: "center",
        paddingVertical: tokens.spacing.lg,
        paddingHorizontal: tokens.spacing.md,
        gap: tokens.spacing.xs + 2,
    },
    dossierRestIconWell: {
        width: 44,
        height: 44,
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        alignItems: "center",
        justifyContent: "center",
    },
    dossierRestTitle: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.cardTitle.fontSize,
        lineHeight: tokens.typography.roles.cardTitle.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    dossierRestSub: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "500",
        color: tokens.colors.text.mutedOnLight,
        textAlign: "center",
    },
    routinesFooterCard: {
        backgroundColor: tokens.colors.surfaces.cobbleLight,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        borderRadius: tokens.radii.pixel,
        padding: tokens.spacing.sm + 2,
        gap: tokens.spacing.sm,
    },
    routinesFooterHeader: {
        flexDirection: "row",
        alignItems: "baseline",
        justifyContent: "space-between",
    },
    routinesFooterTitle: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.caption.fontSize,
        lineHeight: tokens.typography.roles.caption.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    routinesFooterSub: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "500",
        color: tokens.colors.text.mutedOnLight,
    },
    routinePillsRow: {
        flexDirection: "row",
        gap: tokens.spacing.xs + 2,
    },
    routineOverviewPill: {
        flex: 1,
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        paddingVertical: tokens.spacing.xs + 2,
        paddingHorizontal: tokens.spacing.xs + 2,
        alignItems: "center",
        gap: 1,
    },
    routineOverviewPillActive: {
        backgroundColor: tokens.colors.surfaces.meadowDeep,
        borderColor: tokens.colors.semantic.gralatGreen,
    },
    routineOverviewPillPressed: {
        opacity: 0.85,
    },
    routinePillName: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    routinePillNameActive: {
        color: tokens.colors.text.onDark,
    },
    routinePillMeta: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "500",
        color: tokens.colors.text.mutedOnLight,
    },
    routinePillMetaActive: {
        color: tokens.colors.semantic.gralatGreenLight,
    },
    routinesActionsRow: {
        flexDirection: "row",
        gap: tokens.spacing.sm,
    },
    footerActionBtn: {
        flex: 1,
    },
    dossierExpandedRoutines: {
        gap: tokens.spacing.sm,
        borderTopWidth: 2,
        borderTopColor: tokens.colors.hardware.pixelInk,
        paddingTop: tokens.spacing.sm,
    },
    dossierRoutineCard: {
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        padding: tokens.spacing.sm,
        gap: tokens.spacing.xs,
    },
    dossierRoutineHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: tokens.spacing.sm,
    },
    dossierRoutineHeaderCopy: {
        flex: 1,
    },
    dossierRoutineTitle: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.body.fontSize,
        lineHeight: tokens.typography.roles.body.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    dossierVariantCount: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.caption.fontSize,
        lineHeight: tokens.typography.roles.caption.lineHeight,
        fontWeight: "700",
        color: tokens.colors.surfaces.meadowDeep,
    },
    dossierCompactExRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: tokens.spacing.sm,
        paddingTop: 3,
        borderTopWidth: 1,
        borderTopColor: tokens.colors.surfaces.cobbleDark,
    },
    dossierCompactRx: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        lineHeight: tokens.typography.roles.bodySmall.lineHeight,
        fontWeight: "500",
        color: tokens.colors.text.mutedOnLight,
    },
    /* Graal-Classic Modals & Routine Editor */
    modalOverlay: {
        flex: 1,
        backgroundColor: tokens.colors.surfaces.modalScrim,
        justifyContent: "center",
        alignItems: "center",
        padding: tokens.spacing.md,
    },
    modalContent: {
        width: "100%",
        maxWidth: 420,
        maxHeight: "88%",
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        padding: tokens.spacing.md + 4,
        gap: tokens.spacing.sm + 2,
        ...tokens.elevation.raised1,
    },
    modalTitle: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.cardTitle.fontSize,
        lineHeight: tokens.typography.roles.cardTitle.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    input: {
        minHeight: 46,
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        paddingHorizontal: tokens.spacing.sm + 4,
        paddingVertical: tokens.spacing.sm,
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        fontWeight: "600",
        color: tokens.colors.text.onDark,
    },
    textArea: {
        minHeight: 76,
        textAlignVertical: "top",
    },
    routineError: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.caption.fontSize,
        fontWeight: "700",
        color: tokens.colors.rarity.redShade,
    },
    modalButtonRow: {
        flexDirection: "row",
        gap: tokens.spacing.sm,
        marginTop: 4,
    },
    modalButton: {
        flex: 1,
        minHeight: 46,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        alignItems: "center",
        justifyContent: "center",
        paddingHorizontal: tokens.spacing.sm,
    },
    cancelButton: {
        backgroundColor: tokens.colors.surfaces.cobbleLight,
    },
    cancelButtonText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: 10,
        lineHeight: 12,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    submitButton: {
        backgroundColor: tokens.colors.surfaces.meadowBase,
    },
    submitButtonText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: 10,
        lineHeight: 12,
        fontWeight: "700",
        color: tokens.colors.text.onDark,
    },
    disabledButton: {
        opacity: 0.45,
    },
    assignmentCancelButton: {
        flex: 0,
        width: "100%",
    },
    routineEditorOverlay: {
        flex: 1,
        backgroundColor: tokens.colors.surfaces.modalScrim,
        justifyContent: "flex-end",
    },
    modalSheetContent: {
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderTopWidth: tokens.borders.frameStandardWidth,
        borderLeftWidth: tokens.borders.frameStandardWidth,
        borderRightWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        paddingHorizontal: tokens.spacing.md,
        paddingTop: tokens.spacing.md,
        paddingBottom: tokens.spacing.lg,
        maxHeight: "90%",
        gap: tokens.spacing.sm + 2,
    },
    sheetHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: tokens.spacing.sm,
        paddingBottom: tokens.spacing.sm,
        borderBottomWidth: tokens.borders.frameStandardWidth,
        borderBottomColor: tokens.colors.surfaces.oakDark,
    },
    sheetHeadingCopy: {
        flex: 1,
        gap: 2,
    },
    sheetTitleRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: tokens.spacing.sm,
    },
    sheetTitle: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: tokens.typography.roles.cardTitle.fontSize,
        lineHeight: tokens.typography.roles.cardTitle.lineHeight,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
        flexShrink: 1,
    },
    editTitleButton: {
        width: 34,
        height: 34,
        backgroundColor: tokens.colors.surfaces.cobbleLight,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        alignItems: "center",
        justifyContent: "center",
    },
    editTitleButtonActive: {
        backgroundColor: tokens.colors.surfaces.meadowBase,
    },
    sheetSubtitle: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.caption.fontSize,
        fontWeight: "600",
        color: tokens.colors.text.mutedOnLight,
    },
    closeSheetButton: {
        minHeight: 40,
        paddingHorizontal: 14,
        backgroundColor: tokens.colors.surfaces.meadowBase,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        alignItems: "center",
        justifyContent: "center",
    },
    closeSheetButtonText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: 10,
        lineHeight: 12,
        fontWeight: "700",
        color: tokens.colors.text.onDark,
    },
    routineEditorScroll: {
        flexGrow: 0,
    },
    routineEditorContent: {
        gap: tokens.spacing.sm + 4,
        paddingBottom: tokens.spacing.lg,
    },
    inlineFormCard: {
        backgroundColor: tokens.colors.surfaces.cobbleLight,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        padding: tokens.spacing.sm + 4,
        gap: tokens.spacing.sm,
    },
    formHeading: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: 11,
        lineHeight: 14,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    deleteRoutineDivider: {
        height: 2,
        backgroundColor: tokens.colors.surfaces.cobbleDark,
        marginVertical: 4,
    },
    deleteRoutineButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        minHeight: 44,
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.rarity.redShade,
    },
    deleteRoutineButtonText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        fontWeight: "700",
        color: tokens.colors.rarity.redShade,
    },
    confirmDeleteRoutineRow: {
        flexDirection: "row",
        gap: tokens.spacing.sm,
    },
    confirmDeleteCancelBtn: {
        flex: 1,
        minHeight: 44,
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        alignItems: "center",
        justifyContent: "center",
    },
    confirmDeleteCancelText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    confirmDeleteBtn: {
        flex: 1,
        minHeight: 44,
        backgroundColor: tokens.colors.rarity.redShade,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        alignItems: "center",
        justifyContent: "center",
    },
    confirmDeleteBtnText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        fontWeight: "700",
        color: tokens.colors.text.onDark,
    },
    variantSection: {
        gap: tokens.spacing.xs + 2,
    },
    variantSectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    addVariantLink: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        backgroundColor: tokens.colors.surfaces.cobbleLight,
        borderWidth: 1,
        borderColor: tokens.colors.surfaces.oakDark,
    },
    addVariantLinkText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: 11,
        fontWeight: "700",
        color: tokens.colors.surfaces.meadowDeep,
    },
    variantPillsRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 6,
    },
    variantPill: {
        minHeight: 36,
        paddingHorizontal: 12,
        justifyContent: "center",
        backgroundColor: tokens.colors.surfaces.cobbleLight,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.hardware.pixelInk,
    },
    variantPillActive: {
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderColor: tokens.colors.semantic.gralatGold,
    },
    variantPillText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: 10,
        lineHeight: 12,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    variantPillTextActive: {
        color: tokens.colors.text.gralatGold,
    },
    addExerciseActionRow: {
        flexDirection: "row",
        gap: tokens.spacing.sm,
    },
    libraryPickerBtn: {
        flex: 1.4,
        minHeight: 48,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: tokens.colors.surfaces.meadowBase,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        paddingHorizontal: tokens.spacing.sm,
    },
    libraryPickerBtnText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: 10,
        lineHeight: 12,
        fontWeight: "700",
        color: tokens.colors.text.onDark,
    },
    customExerciseBtn: {
        flex: 1,
        minHeight: 48,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: tokens.colors.surfaces.oakLight,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        paddingHorizontal: tokens.spacing.sm,
    },
    openAddExerciseBarText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: 10,
        lineHeight: 12,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    presetChipsRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 6,
    },
    setRepPresetChip: {
        minHeight: 34,
        paddingHorizontal: 10,
        justifyContent: "center",
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: 1,
        borderColor: tokens.colors.surfaces.oakDark,
    },
    setRepPresetChipActive: {
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderColor: tokens.colors.semantic.gralatGold,
    },
    setRepPresetText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: 11,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    setRepPresetTextActive: {
        color: tokens.colors.text.gralatGold,
    },
    numInputsRow: {
        flexDirection: "row",
        gap: tokens.spacing.sm,
    },
    numInputGroup: {
        flex: 1,
        gap: 4,
    },
    inputLabel: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: 11,
        fontWeight: "700",
        color: tokens.colors.text.mutedOnLight,
    },
    restInlineGroup: {
        gap: 6,
    },
    emptyExerciseText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        fontWeight: "600",
        color: tokens.colors.text.mutedOnLight,
        textAlign: "center",
        paddingVertical: tokens.spacing.md,
    },
    manageExerciseBlock: {
        backgroundColor: tokens.colors.surfaces.cobbleLight,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.surfaces.oakDark,
        paddingHorizontal: tokens.spacing.sm + 2,
        paddingVertical: tokens.spacing.sm,
        gap: tokens.spacing.xs + 2,
    },
    manageExerciseRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: tokens.spacing.sm,
    },
    manageExerciseRowBorderless: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: tokens.spacing.sm,
    },
    manageExerciseCopy: {
        flex: 1,
        gap: 4,
    },
    manageExerciseName: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    manageExerciseMeta: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.caption.fontSize,
        fontWeight: "600",
        color: tokens.colors.text.mutedOnLight,
    },
    manageExerciseMetaRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 6,
    },
    prescBadgePill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingHorizontal: 8,
        paddingVertical: 4,
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: 1,
        borderColor: tokens.colors.surfaces.oakDark,
    },
    prescBadgeText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: 11,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    restBadgePill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 4,
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: 1,
        borderColor: tokens.colors.surfaces.meadowDeep,
    },
    restBadgePillActive: {
        backgroundColor: tokens.colors.surfaces.oakLight,
        borderColor: tokens.colors.hardware.pixelInk,
    },
    restBadgeText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: 11,
        fontWeight: "700",
        color: tokens.colors.surfaces.meadowDeep,
    },
    deleteExerciseButton: {
        width: 36,
        height: 36,
        backgroundColor: tokens.colors.rarity.redDeep,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        alignItems: "center",
        justifyContent: "center",
    },
    deleteExerciseButtonText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: 14,
        lineHeight: 16,
        fontWeight: "700",
        color: tokens.colors.text.onDark,
    },
    inlineRestEditor: {
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: 1,
        borderColor: tokens.colors.surfaces.oakDark,
        padding: tokens.spacing.sm,
        gap: tokens.spacing.sm,
    },
    restEditorTitle: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: 11,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    customRestRow: {
        flexDirection: "row",
        gap: tokens.spacing.sm,
        alignItems: "center",
    },
    customRestInput: {
        flex: 1,
        minHeight: 40,
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        paddingHorizontal: tokens.spacing.sm,
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        fontWeight: "700",
        color: tokens.colors.text.onDark,
    },
    customRestSaveBtn: {
        minHeight: 40,
        paddingHorizontal: 14,
        backgroundColor: tokens.colors.surfaces.meadowBase,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        alignItems: "center",
        justifyContent: "center",
    },
    customRestSaveText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: 10,
        lineHeight: 12,
        fontWeight: "700",
        color: tokens.colors.text.onDark,
    },
    variantInfoBanner: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: tokens.spacing.sm,
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderWidth: 1,
        borderColor: tokens.colors.semantic.gralatGold,
        paddingHorizontal: tokens.spacing.sm + 2,
        paddingVertical: tokens.spacing.sm,
    },
    variantInfoText: {
        flex: 1,
        fontFamily: tokens.typography.fonts.body,
        fontSize: 11,
        fontWeight: "600",
        color: tokens.colors.text.onDark,
    },
    deleteVariantText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: 11,
        fontWeight: "700",
        color: tokens.colors.semantic.heartRedLight,
    },
    variantSlotCard: {
        backgroundColor: tokens.colors.surfaces.cobbleLight,
        borderWidth: tokens.borders.frameThinWidth,
        borderColor: tokens.colors.surfaces.oakDark,
        padding: tokens.spacing.sm + 2,
        gap: tokens.spacing.sm,
    },
    slotNameRow: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 6,
    },
    swappedBadge: {
        backgroundColor: tokens.colors.surfaces.oakLight,
        borderWidth: 1,
        borderColor: tokens.colors.surfaces.oakDark,
        paddingHorizontal: 6,
        paddingVertical: 1,
    },
    swappedBadgeText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: 8,
        lineHeight: 10,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    baseReferenceText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: 11,
        fontWeight: "600",
        color: tokens.colors.text.mutedOnLight,
    },
    swapActionsRow: {
        flexDirection: "row",
        gap: 6,
    },
    swapButton: {
        minHeight: 34,
        paddingHorizontal: 10,
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderWidth: 1,
        borderColor: tokens.colors.semantic.gralatGold,
        alignItems: "center",
        justifyContent: "center",
    },
    swapButtonText: {
        fontFamily: tokens.typography.fonts.display,
        fontSize: 9,
        lineHeight: 11,
        fontWeight: "700",
        color: tokens.colors.text.gralatGold,
    },
    resetSwapButton: {
        minHeight: 34,
        paddingHorizontal: 8,
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: 1,
        borderColor: tokens.colors.surfaces.oakDark,
        alignItems: "center",
        justifyContent: "center",
    },
    resetSwapButtonText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: 11,
        fontWeight: "700",
        color: tokens.colors.text.mutedOnLight,
    },
    swapHeadingRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: tokens.spacing.sm,
    },
    swapPickBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 5,
        paddingHorizontal: 8,
        paddingVertical: 4,
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: 1,
        borderColor: tokens.colors.surfaces.meadowDeep,
    },
    swapPickBtnText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: 11,
        fontWeight: "700",
        color: tokens.colors.surfaces.meadowDeep,
    },
    optionListScroll: {
        maxHeight: 360,
    },
    optionList: {
        gap: tokens.spacing.sm,
    },
    optionCard: {
        backgroundColor: tokens.colors.surfaces.cobbleLight,
        borderWidth: tokens.borders.frameStandardWidth,
        borderColor: tokens.colors.hardware.pixelInk,
        padding: tokens.spacing.sm + 4,
        gap: 2,
    },
    optionCardSelected: {
        backgroundColor: tokens.colors.surfaces.oakLight,
        borderColor: tokens.colors.surfaces.meadowDeep,
    },
    optionTitle: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.bodySmall.fontSize,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    optionSubtitle: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: tokens.typography.roles.caption.fontSize,
        fontWeight: "600",
        color: tokens.colors.text.mutedOnLight,
    },
    assignRoutineGroup: {
        gap: 6,
    },
    assignVariantsRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 6,
        paddingLeft: 8,
    },
    assignVariantChip: {
        minHeight: 32,
        paddingHorizontal: 10,
        justifyContent: "center",
        backgroundColor: tokens.colors.surfaces.cobbleBase,
        borderWidth: 1,
        borderColor: tokens.colors.surfaces.oakDark,
    },
    assignVariantChipSelected: {
        backgroundColor: tokens.colors.surfaces.hudDeep,
        borderColor: tokens.colors.semantic.gralatGold,
    },
    assignVariantChipText: {
        fontFamily: tokens.typography.fonts.body,
        fontSize: 11,
        fontWeight: "700",
        color: tokens.colors.text.onLight,
    },
    assignVariantChipTextSelected: {
        color: tokens.colors.text.gralatGold,
    },
});
