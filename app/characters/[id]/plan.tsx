import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Modal,
    NativeScrollEvent,
    NativeSyntheticEvent,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    useWindowDimensions,
    View,
} from "react-native";

import { DraggableExerciseRow } from "../../../components/DraggableExerciseRow";
import {
    ExercisePickerModal,
    PickedExercisePayload,
} from "../../../components/ExercisePickerModal";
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
import { SET_REP_PRESETS } from "../../../src/data/exercises";
import { theme } from "../../../src/theme/theme";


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

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function PlanDashBoard() {
    const { width: windowWidth } = useWindowDimensions();
    const dayCardWidth = Math.min(windowWidth - 40, 440);
    const dayCardGap = 12;
    const dayScrollRef = useRef<ScrollView | null>(null);

    const [dashboardData, setDashboardData] = useState<PlanDashboardData | null>(null);
    const [activeDayIndex, setActiveDayIndex] = useState<number>(() => new Date().getDay());
    const hasInitializedScroll = useRef(false);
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

    const programmaticTargetRef = useRef<number | null>(null);
    const programmaticTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const scrollToDay = useCallback(
        (dayIndex: number) => {
            const clamped = ((dayIndex % 7) + 7) % 7;
            programmaticTargetRef.current = clamped;
            if (programmaticTimerRef.current) {
                clearTimeout(programmaticTimerRef.current);
            }
            programmaticTimerRef.current = setTimeout(() => {
                programmaticTargetRef.current = null;
            }, 420);
            setActiveDayIndex(clamped);
            dayScrollRef.current?.scrollTo({
                x: clamped * (dayCardWidth + dayCardGap),
                animated: true,
            });
        },
        [dayCardWidth]
    );

    const syncDayIndexFromOffset = (offsetX: number) => {
        const stride = dayCardWidth + dayCardGap;
        if (stride <= 0) {
            return;
        }
        const nextIndex = Math.max(0, Math.min(6, Math.round(offsetX / stride)));
        if (programmaticTargetRef.current !== null) {
            if (nextIndex === programmaticTargetRef.current) {
                programmaticTargetRef.current = null;
            }
            return;
        }
        setActiveDayIndex((prev) => (prev === nextIndex ? prev : nextIndex));
    };

    const handleDayCarouselScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        syncDayIndexFromOffset(event.nativeEvent.contentOffset.x);
    };

    const handleDayCarouselScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        programmaticTargetRef.current = null;
        syncDayIndexFromOffset(event.nativeEvent.contentOffset.x);
    };

    const loadPlan = useCallback(async (showLoading = true) => {
        if (!characterId) {
            setIsLoading(false);
            setError("Invalid or missing character ID.");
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
            <View style={styles.centeredState}>
                <ActivityIndicator 
                    size="large"
                    color="#0f766e"
                />
                <Text style={styles.stateMessage}>
                    Loading workout plan...
                </Text>
            </View>
        );
    }

    //error state
    if (error) {
        return (
            <View style={styles.centeredState}>
                <View style={styles.stateCard}>
                    <Text style={styles.stateTitle}>Error</Text>
                    <Text style={styles.stateMessage}>{error}</Text>
                    <TouchableOpacity 
                        style={styles.button}
                        onPress={() => router.back()}
                    >
                        <Text style={styles.buttonText}>Go Back</Text>
                    </TouchableOpacity>
                </View>
            </View>
        );
    }

    //empty state
    if (!dashboardData) {
        return (
            <View style={styles.centeredState}>
                <View style={styles.stateCard}>
                    <Text style={styles.stateTitle}>No Active Plan</Text>
                    <Text style={styles.stateMessage}>
                        This currrent character does not have an active plan yet!
                    </Text>

                    <TouchableOpacity
                        style={styles.button}
                        onPress={() => router.push({
                            pathname: "/characters/create_workout_plan",
                            params: { characterId },
                        })}
                    >
                        <Text style={styles.buttonText}>Create Workout Plan</Text>
                    </TouchableOpacity>
                    
                </View>
            </View>
        );
    }

    //normal state
    const { plan, routines, scheduleDays } = dashboardData;
    const activeTrainingDaysCount = scheduleDays.filter((d) => !d.isRest).length;

    return (
        <ScrollView
            style={styles.container}
            contentContainerStyle={styles.content}
            showsVerticalScrollIndicator={false}
        >
            {/* Bevel-style Hero Header */}
            <View style={styles.bevelHeader}>
                <Text style={styles.heroTitle}>Weekly Schedule</Text>

                <View style={styles.statusPillsRow}>
                    <View style={[styles.bevelPill, styles.bevelPillPrimary]}>
                        <View style={styles.bevelPillIconCircle}>
                            <Ionicons name="barbell" size={16} color="#ffffff" />
                        </View>
                        <View style={styles.bevelPillCopy}>
                            <Text style={styles.bevelPillTitle} numberOfLines={1}>
                                {plan.name}
                            </Text>
                            <Text style={styles.bevelPillSubtitle} numberOfLines={1}>
                                {plan.description ? plan.description : plan.is_active ? "Active plan" : "Saved plan"}
                            </Text>
                        </View>
                    </View>

                    <View style={styles.bevelPillCompact}>
                        <View style={styles.bevelPillNeutralCircle}>
                            <Ionicons name="calendar-outline" size={15} color="#475569" />
                        </View>
                        <View>
                            <Text style={styles.bevelPillTitle}>{activeTrainingDaysCount}/7</Text>
                            <Text style={styles.bevelPillSubtitle}>Days</Text>
                        </View>
                    </View>
                </View>

                {/* Compact Weekday Selector Strip */}
                <View style={styles.weekdayStrip}>
                    {SHORT_DAYS.map((shortLabel, idx) => {
                        const dayEntry = scheduleDays.find((d) => d.dayOfWeek === idx);
                        const isSelected = activeDayIndex === idx;
                        const hasWorkout = Boolean(dayEntry && !dayEntry.isRest);
                        return (
                            <TouchableOpacity
                                key={shortLabel}
                                style={[
                                    styles.weekdayPill,
                                    isSelected && styles.weekdayPillSelected,
                                ]}
                                onPress={() => scrollToDay(idx)}
                                accessibilityRole="button"
                                accessibilityLabel={`View ${DAYS_OF_WEEK[idx]}`}
                            >
                                <Text
                                    style={[
                                        styles.weekdayPillText,
                                        isSelected && styles.weekdayPillTextSelected,
                                    ]}
                                >
                                    {shortLabel}
                                </Text>
                                <View
                                    style={[
                                        styles.weekdayDot,
                                        hasWorkout && styles.weekdayDotActive,
                                        isSelected && hasWorkout && styles.weekdayDotOnSelected,
                                    ]}
                                />
                            </TouchableOpacity>
                        );
                    })}
                </View>
            </View>

            {/* Swipeable Day Block Carousel (Rich Top Section) */}
            <View style={styles.carouselWrapper}>
                <ScrollView
                    ref={dayScrollRef}
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    decelerationRate="fast"
                    snapToInterval={dayCardWidth + dayCardGap}
                    snapToAlignment="start"
                    onLayout={() => {
                        if (!hasInitializedScroll.current) {
                            hasInitializedScroll.current = true;
                            dayScrollRef.current?.scrollTo({
                                x: activeDayIndex * (dayCardWidth + dayCardGap),
                                animated: false,
                            });
                        }
                    }}
                    onScrollBeginDrag={() => {
                        programmaticTargetRef.current = null;
                    }}
                    onScroll={handleDayCarouselScroll}
                    scrollEventThrottle={16}
                    onScrollEndDrag={handleDayCarouselScrollEnd}
                    onMomentumScrollEnd={handleDayCarouselScrollEnd}
                    contentContainerStyle={styles.dayCarouselContent}
                >
                    {DAYS_OF_WEEK.map((dayLabel, dayIdx) => {
                        const dayEntry = scheduleDays.find((d) => d.dayOfWeek === dayIdx);
                        const assignedRoutine =
                            dayEntry && !dayEntry.isRest && dayEntry.routineId
                                ? routines.find((r) => r.id === dayEntry.routineId) ?? null
                                : null;
                        const assignedVariant =
                            assignedRoutine && dayEntry?.variantId
                                ? assignedRoutine.routine_variants.find(
                                      (v) => v.id === dayEntry.variantId
                                  ) ?? null
                                : null;
                        const resolvedExercises = assignedRoutine
                            ? resolveRoutineExercises(
                                  assignedRoutine.planned_exercises,
                                  assignedVariant?.routine_variant_overrides
                              )
                            : [];
                        const totalSets = resolvedExercises.reduce(
                            (sum, ex) => sum + ex.target_sets,
                            0
                        );
                        const swappedCount = resolvedExercises.filter((ex) => ex.isSwapped).length;

                        return (
                            <View
                                key={dayLabel}
                                style={[styles.bevelHeroCard, { width: dayCardWidth }]}
                            >
                                {/* Hero Card Top Row */}
                                <View style={styles.heroCardHeader}>
                                    <View style={styles.heroDayNav}>
                                        <TouchableOpacity
                                            style={styles.miniArrowBtn}
                                            onPress={() => scrollToDay(dayIdx - 1)}
                                            accessibilityLabel="Previous day"
                                        >
                                            <Ionicons name="chevron-back" size={16} color="#475569" />
                                        </TouchableOpacity>
                                        <Text style={styles.heroDayTitle}>{dayLabel}</Text>
                                        <TouchableOpacity
                                            style={styles.miniArrowBtn}
                                            onPress={() => scrollToDay(dayIdx + 1)}
                                            accessibilityLabel="Next day"
                                        >
                                            <Ionicons name="chevron-forward" size={16} color="#475569" />
                                        </TouchableOpacity>
                                    </View>

                                    <TouchableOpacity
                                        style={styles.changeAssignPill}
                                        disabled={!dayEntry}
                                        onPress={() => {
                                            if (dayEntry) {
                                                setAssignmentError(null);
                                                setSelectedDayForAssignment(dayEntry);
                                            }
                                        }}
                                        accessibilityRole="button"
                                        accessibilityLabel={`Change ${dayLabel} routine`}
                                    >
                                        <Text style={styles.changeAssignPillText}>Assign</Text>
                                        <Ionicons name="chevron-down" size={14} color="#0f766e" />
                                    </TouchableOpacity>
                                </View>

                                {/* 3-Column Bevel Metrics Strip */}
                                {assignedRoutine ? (
                                    <View style={styles.metricsStrip}>
                                        <View style={styles.metricCol}>
                                            <Text style={styles.metricBigValue}>
                                                {resolvedExercises.length}
                                            </Text>
                                            <Text style={styles.metricCaption}>Exercises</Text>
                                        </View>
                                        <View style={styles.metricDivider} />
                                        <View style={styles.metricCol}>
                                            <Text style={styles.metricBigValue}>{totalSets}</Text>
                                            <Text style={styles.metricCaption}>Total Sets</Text>
                                        </View>
                                        <View style={styles.metricDivider} />
                                        <View style={styles.metricCol}>
                                            <Text style={styles.metricBigValue} numberOfLines={1}>
                                                {assignedVariant ? assignedVariant.name : "Base"}
                                            </Text>
                                            <Text style={styles.metricCaption}>
                                                {swappedCount > 0
                                                    ? `${swappedCount} swapped`
                                                    : "Version"}
                                            </Text>
                                        </View>
                                    </View>
                                ) : (
                                    <View style={styles.restHeroBox}>
                                        <View style={styles.restIconCircle}>
                                            <Ionicons name="moon-outline" size={22} color="#64748b" />
                                        </View>
                                        <Text style={styles.restHeroTitle}>Rest Day</Text>
                                        <Text style={styles.restHeroSubtitle}>
                                            Recovery day — tap Assign to schedule a routine here.
                                        </Text>
                                    </View>
                                )}

                                {/* Bottom Insight / Routine Exercise Preview */}
                                {assignedRoutine ? (
                                    <View style={styles.heroDetailsSection}>
                                        <View style={styles.heroRoutineMetaRow}>
                                            <View style={styles.heroRoutineTitleWrap}>
                                                <Text style={styles.heroRoutineName}>
                                                    {assignedRoutine.name}
                                                </Text>
                                                {assignedVariant ? (
                                                    <View style={styles.variantChip}>
                                                        <Text style={styles.variantChipText}>
                                                            {assignedVariant.name}
                                                        </Text>
                                                    </View>
                                                ) : null}
                                            </View>
                                            <TouchableOpacity
                                                onPress={() => handleOpenEditRoutine(assignedRoutine)}
                                            >
                                                <Text style={styles.heroEditLink}>Edit routine</Text>
                                            </TouchableOpacity>
                                        </View>

                                        {assignedRoutine.description ? (
                                            <Text style={styles.heroRoutineDesc}>
                                                {assignedRoutine.description}
                                            </Text>
                                        ) : null}

                                        <View style={styles.heroExerciseList}>
                                            {resolvedExercises.length === 0 ? (
                                                <Text style={styles.emptyExerciseText}>
                                                    No exercises added to this routine yet.
                                                </Text>
                                            ) : (
                                                resolvedExercises.map((exercise) => (
                                                    <View
                                                        key={exercise.id}
                                                        style={styles.heroExerciseRow}
                                                    >
                                                        <View style={styles.heroExerciseNameWrap}>
                                                            <Text style={styles.exerciseName}>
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
                                                        <Text style={styles.exerciseTargets}>
                                                            {exercise.target_sets} × {exercise.min_reps}–
                                                            {exercise.max_reps}
                                                        </Text>
                                                    </View>
                                                ))
                                            )}
                                        </View>
                                    </View>
                                ) : null}
                            </View>
                        );
                    })}
                </ScrollView>
            </View>

            {/* Collapsible / Hideable Workout Routines Section */}
            <View style={styles.routinesSection}>
                <View style={styles.bevelCollapsibleCard}>
                    <TouchableOpacity
                        style={styles.collapsibleHeader}
                        activeOpacity={0.78}
                        onPress={() => setIsRoutinesExpanded((prev) => !prev)}
                        accessibilityRole="button"
                    >
                        <View style={styles.collapsibleLeft}>
                            <Text style={styles.sectionTitle}>Workout Routines</Text>
                            <Text style={styles.collapsibleSubtitle}>
                                {routines.length} routine{routines.length === 1 ? "" : "s"} in{" "}
                                {plan.name}
                            </Text>
                        </View>
                        <View style={styles.collapsibleRight}>
                            <TouchableOpacity
                                style={styles.addRoutinePill}
                                onPress={() => {
                                    setRoutineError(null);
                                    setIsRoutineModalOpen(true);
                                }}
                            >
                                <Ionicons name="add" size={15} color="#ffffff" />
                                <Text style={styles.addRoutineButtonText}>Add</Text>
                            </TouchableOpacity>
                            <View style={styles.moreTogglePill}>
                                <Text style={styles.moreToggleText}>
                                    {isRoutinesExpanded ? "Hide" : "More"}
                                </Text>
                                <Ionicons
                                    name={isRoutinesExpanded ? "chevron-up" : "chevron-down"}
                                    size={14}
                                    color="#334155"
                                />
                            </View>
                        </View>
                    </TouchableOpacity>

                    {isRoutinesExpanded ? (
                        <View style={styles.collapsibleBody}>
                            {routines.length === 0 ? (
                                <Text style={styles.stateMessage}>
                                    No routines added to this plan yet.
                                </Text>
                            ) : (
                                routines.map((routine) => (
                                    <View key={routine.id} style={styles.routineCard}>
                                        <View style={styles.routineHeaderRow}>
                                            <View style={styles.routineHeaderCopy}>
                                                <View style={styles.routineTitleWrap}>
                                                    <Text style={styles.routineTitle}>
                                                        {routine.name}
                                                    </Text>
                                                    {routine.routine_variants.length > 0 ? (
                                                        <View style={styles.variantCountBadge}>
                                                            <Text style={styles.variantCountBadgeText}>
                                                                {routine.routine_variants.length} variant
                                                                {routine.routine_variants.length === 1
                                                                    ? ""
                                                                    : "s"}
                                                            </Text>
                                                        </View>
                                                    ) : null}
                                                </View>
                                                {routine.description ? (
                                                    <Text style={styles.routineDescription}>
                                                        {routine.description}
                                                    </Text>
                                                ) : null}
                                            </View>
                                            <TouchableOpacity
                                                style={styles.editRoutineButton}
                                                onPress={() => handleOpenEditRoutine(routine)}
                                            >
                                                <Text style={styles.editRoutineButtonText}>Edit</Text>
                                            </TouchableOpacity>
                                        </View>

                                        <View style={styles.exerciseList}>
                                            {routine.planned_exercises.length === 0 ? (
                                                <Text style={styles.emptyExerciseText}>
                                                    No exercises assigned yet.
                                                </Text>
                                            ) : (
                                                routine.planned_exercises.map((exercise) => (
                                                    <View
                                                        key={exercise.id}
                                                        style={styles.exerciseRow}
                                                    >
                                                        <Text style={styles.exerciseName}>
                                                            {exercise.exercise_name}
                                                        </Text>
                                                        <Text style={styles.exerciseTargets}>
                                                            {exercise.target_sets} sets ×{" "}
                                                            {exercise.min_reps}–{exercise.max_reps}{" "}
                                                            reps
                                                        </Text>
                                                    </View>
                                                ))
                                            )}
                                        </View>
                                    </View>
                                ))
                            )}
                        </View>
                    ) : null}
                </View>
            </View>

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
                            placeholderTextColor="#94a3b8"
                            value={routineName}
                            onChangeText={setRoutineName}
                            autoFocus
                        />

                        <TextInput
                            style={[styles.input, styles.textArea]}
                            placeholder="Description or notes (optional)"
                            placeholderTextColor="#94a3b8"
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
                                        <Ionicons
                                            name={isEditingRoutineDetails ? "close" : "pencil-outline"}
                                            size={15}
                                            color={isEditingRoutineDetails ? "#0f766e" : "#475569"}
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
                                        placeholderTextColor="#94a3b8"
                                        value={editRoutineName}
                                        onChangeText={setEditRoutineName}
                                        autoFocus
                                    />
                                    <TextInput
                                        style={styles.input}
                                        placeholder="Description or notes (optional)"
                                        placeholderTextColor="#94a3b8"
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
                                            <Ionicons name="trash-outline" size={15} color="#dc2626" />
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
                                            placeholderTextColor="#94a3b8"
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
                                                <Ionicons name="search" size={16} color="#ffffff" />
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
                                                placeholderTextColor="#94a3b8"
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
                                                    <Text style={styles.inputLabel}>Min Reps</Text>
                                                    <TextInput
                                                        style={styles.input}
                                                        keyboardType="number-pad"
                                                        value={minReps}
                                                        onChangeText={setMinReps}
                                                    />
                                                </View>
                                                <View style={styles.numInputGroup}>
                                                    <Text style={styles.inputLabel}>Max Reps</Text>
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
                                                                        accessibilityLabel={`Edit sets and reps for ${exercise.exercise_name}`}
                                                                    >
                                                                        <Text style={styles.prescBadgeText}>
                                                                            {exercise.target_sets} × {exercise.min_reps}–
                                                                            {exercise.max_reps}
                                                                        </Text>
                                                                        <Ionicons
                                                                            name="pencil-outline"
                                                                            size={11}
                                                                            color="#475569"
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
                                                                        <Ionicons
                                                                            name="timer-outline"
                                                                            size={12}
                                                                            color="#0f766e"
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
                                                                Sets &amp; Reps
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
                                                                    <Text style={styles.inputLabel}>Min</Text>
                                                                    <TextInput
                                                                        style={styles.customRestInput}
                                                                        keyboardType="number-pad"
                                                                        value={editPrescMinReps}
                                                                        onChangeText={setEditPrescMinReps}
                                                                    />
                                                                </View>
                                                                <View style={styles.numInputGroup}>
                                                                    <Text style={styles.inputLabel}>Max</Text>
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
                                                                    placeholderTextColor="#94a3b8"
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
                                                                    {exercise.max_reps} reps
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
                                                                        <Ionicons name="search" size={13} color="#0f766e" />
                                                                        <Text style={styles.swapPickBtnText}>Library</Text>
                                                                    </TouchableOpacity>
                                                                </View>
                                                                <TextInput
                                                                    style={styles.input}
                                                                    placeholder="Replacement exercise (e.g. JM Press)"
                                                                    placeholderTextColor="#94a3b8"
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
                                                                        <Text style={styles.inputLabel}>Min Reps</Text>
                                                                        <TextInput
                                                                            style={styles.input}
                                                                            keyboardType="number-pad"
                                                                            value={swapMinReps}
                                                                            onChangeText={setSwapMinReps}
                                                                        />
                                                                    </View>
                                                                    <View style={styles.numInputGroup}>
                                                                        <Text style={styles.inputLabel}>Max Reps</Text>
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
        </ScrollView>


    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: theme.colors.bg,
    },
    content: {
        flexGrow: 1,
        paddingVertical: 14,
        paddingBottom: 36,
        gap: 18,
    },
    bevelHeader: {
        paddingHorizontal: 20,
        gap: 14,
    },
    heroTitle: {
        color: theme.colors.textPrimary,
        fontSize: 26,
        fontWeight: "800",
        letterSpacing: -0.4,
    },
    statusPillsRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
    },
    bevelPill: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radii.pill,
        paddingVertical: 8,
        paddingLeft: 8,
        paddingRight: 16,
        ...theme.shadows.card,
    },
    bevelPillPrimary: {
        flex: 1.6,
    },
    bevelPillCompact: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radii.pill,
        paddingVertical: 8,
        paddingLeft: 8,
        paddingRight: 14,
        ...theme.shadows.card,
    },
    bevelPillIconCircle: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: theme.colors.accent,
        alignItems: "center",
        justifyContent: "center",
    },
    bevelPillNeutralCircle: {
        width: 34,
        height: 34,
        borderRadius: 17,
        backgroundColor: theme.colors.surfaceMuted,
        alignItems: "center",
        justifyContent: "center",
    },
    bevelPillCopy: {
        flex: 1,
        minWidth: 0,
    },
    bevelPillTitle: {
        color: theme.colors.textPrimary,
        fontSize: 13,
        fontWeight: "700",
    },
    bevelPillSubtitle: {
        color: theme.colors.textSecondary,
        fontSize: 11,
        fontWeight: "500",
    },
    weekdayStrip: {
        flexDirection: "row",
        justifyContent: "space-between",
        gap: 4,
    },
    weekdayPill: {
        flex: 1,
        alignItems: "center",
        paddingVertical: 8,
        borderRadius: theme.radii.cardInner,
        backgroundColor: theme.colors.surface,
        gap: 4,
    },
    weekdayPillSelected: {
        backgroundColor: theme.colors.accent,
    },
    weekdayPillText: {
        color: theme.colors.textSecondary,
        fontSize: 12,
        fontWeight: "700",
    },
    weekdayPillTextSelected: {
        color: theme.colors.white,
    },
    weekdayDot: {
        width: 5,
        height: 5,
        borderRadius: 2.5,
        backgroundColor: "transparent",
    },
    weekdayDotActive: {
        backgroundColor: theme.colors.accent,
    },
    weekdayDotOnSelected: {
        backgroundColor: theme.colors.accentSoft,
    },
    carouselWrapper: {
        width: "100%",
    },
    dayCarouselContent: {
        paddingHorizontal: 20,
        gap: 12,
    },
    bevelHeroCard: {
        backgroundColor: theme.colors.surface,
        borderRadius: theme.radii.card,
        padding: 18,
        gap: 16,
        ...theme.shadows.card,
    },
    heroCardHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
    },
    heroDayNav: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    miniArrowBtn: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: "#f1f5f9",
        alignItems: "center",
        justifyContent: "center",
    },
    heroDayTitle: {
        color: "#172033",
        fontSize: 20,
        fontWeight: "900",
        minWidth: 108,
        textAlign: "center",
    },
    changeAssignPill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: "#f0fdfa",
        borderWidth: 1,
        borderColor: "#99f6e4",
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    changeAssignPillText: {
        color: "#0f766e",
        fontSize: 12,
        fontWeight: "800",
    },
    metricsStrip: {
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "#f8fafc",
        borderRadius: 16,
        paddingVertical: 14,
        paddingHorizontal: 8,
    },
    metricCol: {
        flex: 1,
        alignItems: "center",
        gap: 3,
        paddingHorizontal: 4,
    },
    metricDivider: {
        width: 1,
        height: 30,
        backgroundColor: "#e2e8f0",
    },
    metricBigValue: {
        color: "#172033",
        fontSize: 18,
        fontWeight: "900",
        textAlign: "center",
    },
    metricCaption: {
        color: "#64748b",
        fontSize: 11,
        fontWeight: "700",
    },
    restHeroBox: {
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#f8fafc",
        borderRadius: 16,
        paddingVertical: 26,
        paddingHorizontal: 18,
        gap: 8,
    },
    restIconCircle: {
        width: 46,
        height: 46,
        borderRadius: 23,
        backgroundColor: "#e2e8f0",
        alignItems: "center",
        justifyContent: "center",
    },
    restHeroTitle: {
        color: "#172033",
        fontSize: 18,
        fontWeight: "800",
    },
    restHeroSubtitle: {
        color: "#64748b",
        fontSize: 13,
        fontWeight: "600",
        textAlign: "center",
        lineHeight: 19,
    },
    heroDetailsSection: {
        borderTopWidth: 1,
        borderTopColor: "#f1f5f9",
        paddingTop: 14,
        gap: 10,
    },
    heroRoutineMetaRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
    },
    heroRoutineTitleWrap: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8,
    },
    heroRoutineName: {
        color: "#172033",
        fontSize: 16,
        fontWeight: "800",
    },
    heroEditLink: {
        color: "#0f766e",
        fontSize: 13,
        fontWeight: "800",
    },
    heroRoutineDesc: {
        color: "#64748b",
        fontSize: 13,
        lineHeight: 18,
    },
    heroExerciseList: {
        gap: 8,
    },
    heroExerciseRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
        paddingVertical: 2,
    },
    heroExerciseNameWrap: {
        flex: 1,
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 6,
    },
    routinesSection: {
        paddingHorizontal: 20,
    },
    bevelCollapsibleCard: {
        backgroundColor: "#ffffff",
        borderRadius: 22,
        padding: 16,
        gap: 14,
        boxShadow: "0px 6px 16px rgba(15, 23, 42, 0.05)",
        elevation: 2,
    },
    collapsibleHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
    },
    collapsibleLeft: {
        flex: 1,
        gap: 2,
    },
    collapsibleSubtitle: {
        color: "#64748b",
        fontSize: 12,
        fontWeight: "600",
    },
    collapsibleRight: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    addRoutinePill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 3,
        backgroundColor: "#0f766e",
        borderRadius: 999,
        paddingHorizontal: 11,
        paddingVertical: 6,
    },
    moreTogglePill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        backgroundColor: "#f1f5f9",
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 6,
    },
    moreToggleText: {
        color: "#334155",
        fontSize: 12,
        fontWeight: "800",
    },
    collapsibleBody: {
        borderTopWidth: 1,
        borderTopColor: "#f1f5f9",
        paddingTop: 12,
        gap: 10,
    },
    sectionTitle: {
        color: "#172033",
        fontSize: 17,
        fontWeight: "800",
    },
    addRoutineButtonText: {
        color: "#ffffff",
        fontSize: 12,
        fontWeight: "800",
    },
    routineCard: {
        padding: 14,
        backgroundColor: "#f8fafc",
        borderWidth: 1,
        borderColor: "#e2e8f0",
        borderRadius: 16,
        gap: 10,
    },
    routineHeaderRow: {
        flexDirection: "row",
        alignItems: "flex-start",
        justifyContent: "space-between",
        gap: 12,
    },
    routineHeaderCopy: {
        flex: 1,
        gap: 4,
    },
    routineTitle: {
        color: "#172033",
        fontSize: 18,
        fontWeight: "700",
    },
    routineDescription: {
        color: "#64748b",
        fontSize: 14,
        lineHeight: 20,
    },
    editRoutineButton: {
        paddingHorizontal: 12,
        paddingVertical: 5,
        backgroundColor: "#f1f5f9",
        borderWidth: 1,
        borderColor: "#cbd5e1",
        borderRadius: 6,
    },
    editRoutineButtonText: {
        color: "#334155",
        fontSize: 12,
        fontWeight: "700",
    },
    exerciseList: {
        borderTopWidth: 1,
        borderTopColor: "#f1f5f9",
        paddingTop: 8,
        gap: 8,
    },
    exerciseRow: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        gap: 12,
    },
    exerciseName: {
        flex: 1,
        color: "#334155",
        fontSize: 14,
        fontWeight: "600",
    },
    exerciseTargets: {
        color: "#64748b",
        fontSize: 13,
        textAlign: "right",
    },
    emptyExerciseText: {
        color: "#94a3b8",
        fontSize: 13,
        fontStyle: "italic",
    },
    modalOverlay: {
        flex: 1,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
    },
    routineEditorOverlay: {
        flex: 1,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        justifyContent: "flex-end",
    },
    modalSheetContent: {
        backgroundColor: "#ffffff",
        borderTopLeftRadius: 16,
        borderTopRightRadius: 16,
        padding: 18,
        maxHeight: "85%",
        width: "100%",
        gap: 12,
    },
    sheetHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingBottom: 8,
        borderBottomWidth: 1,
        borderBottomColor: "#edf2f7",
        gap: 12,
    },
    sheetHeadingCopy: {
        flex: 1,
        gap: 4,
    },
    sheetTitle: {
        fontSize: 18,
        fontWeight: "800",
        color: "#0f172a",
    },
    sheetSubtitle: {
        fontSize: 12,
        fontWeight: "600",
        color: "#64748b",
    },
    closeSheetButton: {
        paddingHorizontal: 12,
        paddingVertical: 6,
        backgroundColor: "#0f766e",
        borderRadius: 6,
    },
    closeSheetButtonText: {
        color: "#ffffff",
        fontSize: 13,
        fontWeight: "700",
    },
    routineEditorScroll: {
        flexShrink: 1,
    },
    routineEditorContent: {
        gap: 12,
        paddingBottom: 8,
    },
    openAddExerciseBar: {
        backgroundColor: "#f0fdfa",
        borderWidth: 1,
        borderColor: "#99f6e4",
        borderStyle: "dashed",
        borderRadius: 8,
        paddingVertical: 12,
        alignItems: "center",
    },
    openAddExerciseBarText: {
        color: "#0f766e",
        fontSize: 14,
        fontWeight: "800",
    },
    inlineFormCard: {
        backgroundColor: "#f8fafc",
        borderWidth: 1,
        borderColor: "#e2e8f0",
        borderRadius: 8,
        padding: 12,
        gap: 8,
    },
    formHeading: {
        fontSize: 13,
        fontWeight: "700",
        color: "#1e293b",
    },
    manageExerciseRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        paddingVertical: 10,
        borderBottomWidth: 1,
        borderBottomColor: "#f1f5f9",
        gap: 12,
    },
    manageExerciseCopy: {
        flex: 1,
    },
    manageExerciseName: {
        fontSize: 15,
        fontWeight: "700",
        color: "#172033",
    },
    manageExerciseMeta: {
        fontSize: 12,
        fontWeight: "600",
        color: "#64748b",
        marginTop: 2,
    },
    deleteExerciseButton: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#fee2e2",
        alignItems: "center",
        justifyContent: "center",
    },
    deleteExerciseButtonText: {
        fontSize: 20,
        fontWeight: "800",
        color: "#dc2626",
        lineHeight: 22,
    },
    modalContent: {
        width: "100%",
        maxWidth: 400,
        backgroundColor: "#ffffff",
        borderRadius: 12,
        padding: 20,
        gap: 14,
    },
    modalTitle: {
        fontSize: 18,
        fontWeight: "800",
        color: "#172033",
    },
    input: {
        borderWidth: 1,
        borderColor: "#dbe4ee",
        borderRadius: 8,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontSize: 15,
        color: "#172033",
    },
    numInputsRow: {
        flexDirection: "row",
        gap: 10,
    },
    numInputGroup: {
        flex: 1,
        gap: 4,
    },
    inputLabel: {
        color: "#64748b",
        fontSize: 12,
        fontWeight: "600",
    },
    textArea: {
        height: 72,
        textAlignVertical: "top",
    },
    routineError: {
        color: "#b91c1c",
        fontSize: 14,
    },
    modalButtonRow: {
        flexDirection: "row",
        justifyContent: "flex-end",
        gap: 10,
        marginTop: 6,
    },
    modalButton: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 8,
        alignItems: "center",
    },
    cancelButton: {
        backgroundColor: "#f1f5f9",
    },
    cancelButtonText: {
        color: "#64748b",
        fontWeight: "600",
        fontSize: 14,
    },
    submitButton: {
        backgroundColor: "#0f766e",
    },
    submitButtonText: {
        color: "#ffffff",
        fontWeight: "700",
        fontSize: 14,
    },
    disabledButton: {
        opacity: 0.5,
    },
    optionListScroll: {
        maxHeight: 340,
    },
    optionList: {
        gap: 8,
    },
    variantChip: {
        marginTop: 4,
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: "#ecfdf5",
        borderWidth: 1,
        borderColor: "#99f6e4",
    },
    variantChipText: {
        color: "#0f766e",
        fontSize: 11,
        fontWeight: "800",
    },
    routineTitleWrap: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8,
    },
    variantCountBadge: {
        paddingHorizontal: 7,
        paddingVertical: 2,
        borderRadius: 999,
        backgroundColor: "#f0fdfa",
        borderWidth: 1,
        borderColor: "#99f6e4",
    },
    variantCountBadgeText: {
        color: "#0f766e",
        fontSize: 11,
        fontWeight: "700",
    },
    variantSection: {
        gap: 8,
    },
    variantSectionHeader: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
    },
    addVariantLink: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 6,
        backgroundColor: "#f0fdfa",
        borderWidth: 1,
        borderColor: "#99f6e4",
    },
    addVariantLinkText: {
        color: "#0f766e",
        fontSize: 12,
        fontWeight: "800",
    },
    variantPillsRow: {
        flexDirection: "row",
        gap: 8,
        paddingVertical: 2,
    },
    variantPill: {
        paddingHorizontal: 14,
        paddingVertical: 7,
        borderRadius: 999,
        backgroundColor: "#f1f5f9",
        borderWidth: 1,
        borderColor: "#cbd5e1",
    },
    variantPillActive: {
        backgroundColor: "#0f766e",
        borderColor: "#0f766e",
    },
    variantPillText: {
        color: "#334155",
        fontSize: 13,
        fontWeight: "700",
    },
    variantPillTextActive: {
        color: "#ffffff",
    },
    variantInfoBanner: {
        backgroundColor: "#f0fdfa",
        borderWidth: 1,
        borderColor: "#99f6e4",
        borderRadius: 8,
        padding: 10,
        gap: 6,
    },
    variantInfoText: {
        color: "#115e59",
        fontSize: 12,
        fontWeight: "600",
        lineHeight: 17,
    },
    deleteVariantText: {
        color: "#dc2626",
        fontSize: 12,
        fontWeight: "800",
    },
    variantSlotCard: {
        borderBottomWidth: 1,
        borderBottomColor: "#f1f5f9",
        paddingVertical: 10,
        gap: 8,
    },
    manageExerciseRowBorderless: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 10,
    },
    slotNameRow: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 6,
    },
    swappedBadge: {
        backgroundColor: "#fef3c7",
        borderWidth: 1,
        borderColor: "#fde68a",
        borderRadius: 4,
        paddingHorizontal: 6,
        paddingVertical: 1,
    },
    swappedBadgeText: {
        color: "#92400e",
        fontSize: 10,
        fontWeight: "800",
        textTransform: "uppercase",
    },
    baseReferenceText: {
        color: "#94a3b8",
        fontSize: 11,
        fontWeight: "600",
        marginTop: 2,
    },
    swapActionsRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 6,
    },
    swapButton: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: "#f0fdfa",
        borderWidth: 1,
        borderColor: "#99f6e4",
    },
    swapButtonText: {
        color: "#0f766e",
        fontSize: 12,
        fontWeight: "800",
    },
    resetSwapButton: {
        paddingHorizontal: 9,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: "#fef2f2",
        borderWidth: 1,
        borderColor: "#fecaca",
    },
    resetSwapButtonText: {
        color: "#b91c1c",
        fontSize: 12,
        fontWeight: "800",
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
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 6,
        backgroundColor: "#f8fafc",
        borderWidth: 1,
        borderColor: "#cbd5e1",
    },
    assignVariantChipSelected: {
        backgroundColor: "#f0fdfa",
        borderColor: "#0f766e",
    },
    assignVariantChipText: {
        color: "#334155",
        fontSize: 12,
        fontWeight: "700",
    },
    assignVariantChipTextSelected: {
        color: "#0f766e",
    },
    optionCard: {
        padding: 14,
        borderWidth: 1,
        borderColor: "#dbe4ee",
        borderRadius: 8,
        backgroundColor: "#ffffff",
    },
    optionCardSelected: {
        borderColor: "#0f766e",
        backgroundColor: "#f0fdfa",
    },
    optionTitle: {
        color: "#172033",
        fontSize: 16,
        fontWeight: "700",
    },
    optionSubtitle: {
        color: "#64748b",
        fontSize: 13,
        marginTop: 2,
    },
    assignmentCancelButton: {
        alignSelf: "flex-end",
    },
    centeredState: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        padding: 24,
        gap: 12,
        backgroundColor: "#f6f8fb",
    },
    stateCard: {
        width: "100%",
        maxWidth: 420,
        alignItems: "center",
        padding: 24,
        gap: 12,
        backgroundColor: "#ffffff",
        borderWidth: 1,
        borderColor: "#dbe4ee",
        borderRadius: 8,
    },
    stateTitle: {
        color: "#172033",
        fontSize: 20,
        fontWeight: "800",
        textAlign: "center",
    },
    stateMessage: {
        color: "#64748b",
        fontSize: 15,
        lineHeight: 22,
        textAlign: "center",
    },
    button: {
        alignSelf: "stretch",
        alignItems: "center",
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: "#0f766e",
        borderRadius: 8,
    },
    buttonText: {
        color: "#ffffff",
        fontSize: 15,
        fontWeight: "700",
    },
    addExerciseActionRow: {
        flexDirection: "row",
        gap: 8,
    },
    libraryPickerBtn: {
        flex: 1.5,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        paddingVertical: 11,
        paddingHorizontal: 14,
        borderRadius: 10,
        backgroundColor: "#0f766e",
    },
    libraryPickerBtnText: {
        color: "#ffffff",
        fontSize: 14,
        fontWeight: "800",
    },
    customExerciseBtn: {
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingVertical: 11,
        paddingHorizontal: 12,
        borderRadius: 10,
        borderWidth: 1.5,
        borderColor: "#99f6e4",
        backgroundColor: "#f0fdfa",
    },
    presetChipsRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        gap: 6,
    },
    setRepPresetChip: {
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 8,
        backgroundColor: "#f1f5f9",
        borderWidth: 1,
        borderColor: "#e2e8f0",
    },
    setRepPresetChipActive: {
        backgroundColor: "#ccfbf1",
        borderColor: "#0f766e",
    },
    setRepPresetText: {
        fontSize: 12,
        fontWeight: "700",
        color: "#475569",
    },
    setRepPresetTextActive: {
        color: "#0f766e",
    },
    swapHeadingRow: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 8,
    },
    swapPickBtn: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: 8,
        backgroundColor: "#f0fdfa",
        borderWidth: 1,
        borderColor: "#99f6e4",
    },
    swapPickBtnText: {
        fontSize: 12,
        fontWeight: "800",
        color: "#0f766e",
    },
    sheetTitleRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    editTitleButton: {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: "#f1f5f9",
        alignItems: "center",
        justifyContent: "center",
    },
    editTitleButtonActive: {
        backgroundColor: "#ccfbf1",
    },
    deleteRoutineDivider: {
        height: 1,
        backgroundColor: "#e2e8f0",
        marginVertical: 2,
    },
    deleteRoutineButton: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
        paddingVertical: 10,
        borderRadius: 10,
        backgroundColor: "#fef2f2",
        borderWidth: 1,
        borderColor: "#fecaca",
    },
    deleteRoutineButtonText: {
        fontSize: 13,
        fontWeight: "700",
        color: "#dc2626",
    },
    confirmDeleteRoutineRow: {
        flexDirection: "row",
        gap: 8,
    },
    confirmDeleteCancelBtn: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 10,
        backgroundColor: "#f1f5f9",
        alignItems: "center",
        justifyContent: "center",
    },
    confirmDeleteCancelText: {
        fontSize: 13,
        fontWeight: "700",
        color: "#475569",
    },
    confirmDeleteBtn: {
        flex: 1,
        paddingVertical: 10,
        borderRadius: 10,
        backgroundColor: "#dc2626",
        alignItems: "center",
        justifyContent: "center",
    },
    confirmDeleteBtnText: {
        fontSize: 13,
        fontWeight: "800",
        color: "#ffffff",
    },
    restInlineGroup: {
        gap: 6,
    },
    manageExerciseBlock: {
        gap: 6,
    },
    manageExerciseMetaRow: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 8,
    },
    restBadgePill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: "#f0fdfa",
        borderWidth: 1,
        borderColor: "#99f6e4",
    },
    restBadgePillActive: {
        backgroundColor: "#ccfbf1",
        borderColor: "#0f766e",
    },
    restBadgeText: {
        fontSize: 11,
        fontWeight: "700",
        color: "#0f766e",
    },
    inlineRestEditor: {
        backgroundColor: "#f8fafc",
        borderRadius: 12,
        borderWidth: 1,
        borderColor: "#dbe4ee",
        padding: 12,
        gap: 8,
    },
    restEditorTitle: {
        fontSize: 12,
        fontWeight: "800",
        color: "#334155",
    },
    customRestRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
    },
    customRestInput: {
        flex: 1,
        height: 38,
        borderRadius: 8,
        borderWidth: 1,
        borderColor: "#cbd5e1",
        backgroundColor: "#ffffff",
        paddingHorizontal: 10,
        fontSize: 13,
        fontWeight: "700",
        color: "#172033",
    },
    customRestSaveBtn: {
        height: 38,
        paddingHorizontal: 14,
        borderRadius: 8,
        backgroundColor: "#0f766e",
        alignItems: "center",
        justifyContent: "center",
    },
    customRestSaveText: {
        fontSize: 13,
        fontWeight: "800",
        color: "#ffffff",
    },
    reorderColumn: {
        gap: 2,
        alignItems: "center",
        justifyContent: "center",
    },
    reorderBtn: {
        width: 24,
        height: 22,
        borderRadius: 6,
        backgroundColor: "#f1f5f9",
        alignItems: "center",
        justifyContent: "center",
    },
    reorderBtnDisabled: {
        opacity: 0.3,
    },
    prescBadgePill: {
        flexDirection: "row",
        alignItems: "center",
        gap: 4,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 999,
        backgroundColor: "#f1f5f9",
        borderWidth: 1,
        borderColor: "#dbe4ee",
    },
    prescBadgeText: {
        fontSize: 11,
        fontWeight: "700",
        color: "#334155",
    },
});