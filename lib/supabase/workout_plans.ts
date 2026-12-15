import { WorkoutSplitTemplate } from "../../src/data/splitTemplates";
import { supabase } from "./client";


export interface WorkoutPlan {
    id: string;
    character_id: string;
    description?: string | null;
    name: string;
    is_active: boolean;
    created_at: string;
}

export interface PlannedExercise {
    id: string;
    routine_day_id?: string | null;
    routine_id?: string | null;
    exercise_name: string;
    target_sets: number;
    min_reps: number;
    max_reps: number;
    rest_seconds?: number | null;
    notes?: string | null;
    order_index: number;
    created_at?: string;
}

export interface RoutineVariantOverride {
    id: string;
    variant_id: string;
    planned_exercise_id: string;
    exercise_name: string;
    target_sets?: number | null;
    min_reps?: number | null;
    max_reps?: number | null;
    created_at?: string;
}

export interface RoutineVariant {
    id: string;
    routine_id: string;
    name: string;
    created_at?: string;
    routine_variant_overrides?: RoutineVariantOverride[];
}

export interface ResolvedPlannedExercise extends PlannedExercise {
    isSwapped: boolean;
    baseExerciseName: string;
    overrideId?: string;
}

export interface Routine {
    id: string;
    workout_plan_id: string;
    name: string;
    description?: string | null;
    order_index: number;
    created_at: string;
    updated_at: string;
}

export type RoutineWithDetails = Routine & {
    planned_exercises: PlannedExercise[];
    routine_variants: RoutineVariant[];
};

export type RoutineDay = {
    id: string;
    workout_plan_id: string; 
    name?: string | null;
    routine_id: string | null;
    variant_id?: string | null;
    day_of_week: number;
    is_rest_day: boolean;
}


//shape of an active routine ready for a workout session
export interface DayRoutineDetails {
    routine_day_id: string;
    day_of_week: number;
    isRestDay: boolean;
    variantId: string | null;
    variantName: string | null;
    routine: (Routine & { planned_exercises: PlannedExercise[] }) | null;
    resolvedExercises: ResolvedPlannedExercise[];
}

//complete payload for plan dashboard
export interface PlanDashboardData {
    plan: WorkoutPlan;
    routines: RoutineWithDetails[];
    scheduleDays: {
        id: string;
        dayOfWeek: number;
        routineId: string | null;
        routineName: string;
        variantId: string | null;
        variantName: string | null;
        isRest: boolean;
    }[];
}

export function resolveRoutineExercises(
    baseExercises: PlannedExercise[],
    overrides?: RoutineVariantOverride[] | null
): ResolvedPlannedExercise[] {
    const overrideByExerciseId = new Map<string, RoutineVariantOverride>();
    for (const override of overrides ?? []) {
        overrideByExerciseId.set(override.planned_exercise_id, override);
    }

    return [...baseExercises]
        .sort((a, b) => a.order_index - b.order_index)
        .map((base) => {
            const override = overrideByExerciseId.get(base.id);
            if (!override) {
                return {
                    ...base,
                    isSwapped: false,
                    baseExerciseName: base.exercise_name,
                };
            }

            return {
                ...base,
                exercise_name: override.exercise_name,
                target_sets: override.target_sets ?? base.target_sets,
                min_reps: override.min_reps ?? base.min_reps,
                max_reps: override.max_reps ?? base.max_reps,
                isSwapped: true,
                baseExerciseName: base.exercise_name,
                overrideId: override.id,
            };
        });
}





//grab the current active workoutplan id from the table
export async function fetchCurrentActiveWorkoutPlan(characterId: string): Promise<WorkoutPlan | null> {
    if (!characterId) {
        throw new Error("A characterId is required!");
    }

    try {
        const { data, error } = await supabase
        .from("workout_plans")
        .select("*")
        .eq("character_id", characterId)
        .eq("is_active", true)
        .maybeSingle()

        if (error) {
            throw error;
        }

        return data as WorkoutPlan;
    } catch (err) {
        console.error("Error, failed to fetch an active plan", err);
        throw err;
    }
}

//now grab the current day routine, make sure it matches to the active workout_plan
export async function fetchCurrentDayRoutine(workoutPlanId: string, dayOfWeek: number): Promise<DayRoutineDetails | null> {
    if (!workoutPlanId || dayOfWeek === undefined || dayOfWeek === null || dayOfWeek < 0 || dayOfWeek > 6) {
        throw new Error("Requires a valid workout plan ID as well as day of the week value!");
    }

    try {
        const { data, error } = await supabase
        .from("routine_days")
        .select(`
            id,
            day_of_week,
            routine_id,
            variant_id,
            is_rest_day,
            routines (
                *,
                planned_exercises (*)    
            ),
            routine_variants (
                id,
                name,
                routine_variant_overrides (*)
            )
        `)
        .eq("workout_plan_id", workoutPlanId)
        .eq("day_of_week", dayOfWeek)
        .maybeSingle()

        if (error) {
            throw error;
        }

        if (!data) {
            return null;
        }

        const assignedRoutine = (Array.isArray(data.routines) ? data.routines[0] : data.routines) as
            | (Routine & { planned_exercises: PlannedExercise[] })
            | null;
        const assignedVariant = (Array.isArray(data.routine_variants)
            ? data.routine_variants[0]
            : data.routine_variants) as RoutineVariant | null;

        const resolvedExercises = assignedRoutine
            ? resolveRoutineExercises(
                assignedRoutine.planned_exercises ?? [],
                assignedVariant?.routine_variant_overrides ?? []
            )
            : [];

        return {
            routine_day_id: data.id,
            day_of_week: data.day_of_week,
            isRestDay: !data.routine_id || data.is_rest_day,
            variantId: data.variant_id ?? null,
            variantName: assignedVariant?.name ?? null,
            routine: assignedRoutine ?? null,
            resolvedExercises,
        };
    } catch (err) {
        console.error("Error in fetching the current day routine", err);
        throw err;
    }
} 

//make a workoutplan which is a table that consist of another table routine
export async function createSimpleWorkoutPlan(input: {
    character_id: string;
    name: string;
    description?: string | null; }) : Promise<WorkoutPlan> {
        if (!input.character_id) {
            throw new Error("Character ID is missing");
        }
        if (!input.name || !input.name.trim()) {
            throw new Error("A workout plan name is required");
        }

        try {
            const { data : newPlan, error } = await supabase
            .from("workout_plans")
            .insert({
                character_id: input.character_id,
                name: input.name.trim(),
                description: input.description?.trim() || null,
                is_active: true,
            })
            .select()
            .single();

            if (error) {
                throw error;
            }

            const dayNames = [
                "Sunday",
                "Monday",
                "Tuesday",
                "Wednesday",
                "Thursday",
                "Friday",
                "Saturday",
            ];
            const initialDays = dayNames.map((name, dayIndex) => ({
                workout_plan_id: newPlan.id,
                day_of_week: dayIndex,
                name,
                is_rest_day: true,
                order_index: dayIndex,
                routine_id: null,
            }));

            const { error: daysError } = await supabase
                .from("routine_days")
                .insert(initialDays);

            if (daysError) {
                console.error("Error creating initial routine days:", daysError);
                throw daysError;
            }

            return newPlan as WorkoutPlan;
        } catch (err) {
            console.error("Error in creating a workout container", err);
            throw err;
        }
    } 

export async function createRoutine(input: {
    workout_plan_id: string;
    name: string;
    description?: string | null;
    order_index?: number;
}): Promise<Routine> {
    if (!input.workout_plan_id) {
        throw new Error("Workout Plan ID is required.");
    }
    if (!input.name || !input.name.trim()) {
        throw new Error("Routine name is required.");
    }

    const { data, error } = await supabase
        .from("routines")
        .insert({
            workout_plan_id: input.workout_plan_id,
            name: input.name.trim(),
            description: input.description?.trim() || null,
            order_index: input.order_index ?? 0,
        })
        .select()
        .single();

    if (error) {
        console.error("Error creating routine:", error);
        throw error;
    }

    return data as Routine;
}

export async function updateRoutine(input: {
    routine_id: string;
    name: string;
    description?: string | null;
}): Promise<Routine> {
    if (!input.routine_id) {
        throw new Error("Routine ID is required.");
    }
    if (!input.name || !input.name.trim()) {
        throw new Error("Routine name is required.");
    }

    const { data, error } = await supabase
        .from("routines")
        .update({
            name: input.name.trim(),
            description: input.description?.trim() || null,
        })
        .eq("id", input.routine_id)
        .select()
        .single();

    if (error) {
        console.error("Error updating routine:", error);
        throw error;
    }

    return data as Routine;
}

export async function deleteRoutine(routineId: string): Promise<void> {
    if (!routineId) {
        throw new Error("Routine ID is required.");
    }

    const { error: daysError } = await supabase
        .from("routine_days")
        .update({
            routine_id: null,
            variant_id: null,
            is_rest_day: true,
        })
        .eq("routine_id", routineId);

    if (daysError) {
        console.error("Error clearing routine days before deleting routine:", daysError);
        throw daysError;
    }

    const { error: exError } = await supabase
        .from("planned_exercises")
        .delete()
        .eq("routine_id", routineId);

    if (exError) {
        console.error("Error deleting planned exercises for routine:", exError);
        throw exError;
    }

    const { error } = await supabase
        .from("routines")
        .delete()
        .eq("id", routineId);

    if (error) {
        console.error("Error deleting routine:", error);
        throw error;
    }
}

export async function updateRoutineDayAssignment(input: {
    routine_day_id: string;
    routine_id: string | null;
    variant_id?: string | null;
    is_rest_day: boolean;
}): Promise<void> {
    const { error } = await supabase
        .from("routine_days")
        .update({
            routine_id: input.routine_id,
            variant_id: input.is_rest_day || !input.routine_id ? null : (input.variant_id ?? null),
            is_rest_day: input.is_rest_day,
        })
        .eq("id", input.routine_day_id);

    if (error) {
        console.error("Error updating routine day assignment:", error);
        throw error;
    }
}

export async function createRoutineVariant(input: {
    routine_id: string;
    name: string;
}): Promise<RoutineVariant> {
    if (!input.routine_id) {
        throw new Error("Routine ID is required.");
    }
    if (!input.name || !input.name.trim()) {
        throw new Error("Variant name is required.");
    }

    const { data, error } = await supabase
        .from("routine_variants")
        .insert({
            routine_id: input.routine_id,
            name: input.name.trim(),
        })
        .select("*")
        .single();

    if (error) {
        console.error("Error creating routine variant:", error);
        throw error;
    }

    return {
        ...(data as RoutineVariant),
        routine_variant_overrides: [],
    };
}

export async function deleteRoutineVariant(variantId: string): Promise<void> {
    if (!variantId) {
        throw new Error("Variant ID is required.");
    }

    const { error } = await supabase
        .from("routine_variants")
        .delete()
        .eq("id", variantId);

    if (error) {
        console.error("Error deleting routine variant:", error);
        throw error;
    }
}

export async function upsertRoutineVariantOverride(input: {
    variant_id: string;
    planned_exercise_id: string;
    exercise_name: string;
    target_sets?: number | null;
    min_reps?: number | null;
    max_reps?: number | null;
}): Promise<RoutineVariantOverride> {
    if (!input.variant_id || !input.planned_exercise_id) {
        throw new Error("Variant ID and base exercise ID are required.");
    }
    if (!input.exercise_name || !input.exercise_name.trim()) {
        throw new Error("Exercise name is required.");
    }

    const { data, error } = await supabase
        .from("routine_variant_overrides")
        .upsert(
            {
                variant_id: input.variant_id,
                planned_exercise_id: input.planned_exercise_id,
                exercise_name: input.exercise_name.trim(),
                target_sets: input.target_sets ?? null,
                min_reps: input.min_reps ?? null,
                max_reps: input.max_reps ?? null,
            },
            { onConflict: "variant_id,planned_exercise_id" }
        )
        .select("*")
        .single();

    if (error) {
        console.error("Error saving routine variant override:", error);
        throw error;
    }

    return data as RoutineVariantOverride;
}

export async function deleteRoutineVariantOverride(overrideId: string): Promise<void> {
    if (!overrideId) {
        throw new Error("Override ID is required.");
    }

    const { error } = await supabase
        .from("routine_variant_overrides")
        .delete()
        .eq("id", overrideId);

    if (error) {
        console.error("Error deleting routine variant override:", error);
        throw error;
    }
}

export async function fetchVariantOverrides(
    variantId: string
): Promise<RoutineVariantOverride[]> {
    if (!variantId) {
        return [];
    }

    const { data, error } = await supabase
        .from("routine_variant_overrides")
        .select("*")
        .eq("variant_id", variantId);

    if (error) {
        console.error("Error fetching variant overrides:", error);
        throw error;
    }

    return (data ?? []) as RoutineVariantOverride[];
}

export async function createWorkoutPlanFromTemplate(input: {
    character_id: string;
    template: WorkoutSplitTemplate;
}): Promise<WorkoutPlan> {
    if (!input.character_id) {
        throw new Error("Character ID is missing");
    }

    const { template } = input;

    const { data: newPlan, error: planError } = await supabase
        .from("workout_plans")
        .insert({
            character_id: input.character_id,
            name: template.name,
            description: template.description,
            is_active: true,
        })
        .select()
        .single();

    if (planError || !newPlan) {
        console.error("Error creating plan from template:", planError);
        throw planError ?? new Error("Failed to create workout plan.");
    }

    const routineRows = template.routines.map((routine, idx) => ({
        workout_plan_id: newPlan.id,
        name: routine.name,
        description: routine.description,
        order_index: idx,
    }));

    const { data: insertedRoutines, error: routinesError } = await supabase
        .from("routines")
        .insert(routineRows)
        .select();

    if (routinesError || !insertedRoutines) {
        console.error("Error creating template routines:", routinesError);
        throw routinesError ?? new Error("Failed to create template routines.");
    }

    const routineIdByKey = new Map<string, string>();
    template.routines.forEach((routine, idx) => {
        const created = (insertedRoutines as Routine[])[idx];
        if (created) {
            routineIdByKey.set(routine.key, created.id);
        }
    });

    const dayNames = [
        "Sunday",
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
    ];

    const dayRows = dayNames.map((name, dayIndex) => {
        const routineKey = template.schedule[dayIndex] ?? null;
        const routineId = routineKey ? routineIdByKey.get(routineKey) ?? null : null;
        return {
            workout_plan_id: newPlan.id,
            day_of_week: dayIndex,
            name,
            is_rest_day: routineId === null,
            order_index: dayIndex,
            routine_id: routineId,
        };
    });

    const { data: insertedDays, error: daysError } = await supabase
        .from("routine_days")
        .insert(dayRows)
        .select("id, routine_id");

    if (daysError) {
        console.error("Error creating template routine days:", daysError);
        throw daysError;
    }

    const firstDayIdByRoutineId = new Map<string, string>();
    for (const day of (insertedDays ?? []) as { id: string; routine_id: string | null }[]) {
        if (day.routine_id && !firstDayIdByRoutineId.has(day.routine_id)) {
            firstDayIdByRoutineId.set(day.routine_id, day.id);
        }
    }

    const exerciseRows: {
        routine_day_id: string | null;
        routine_id: string;
        exercise_name: string;
        target_sets: number;
        min_reps: number;
        max_reps: number;
        rest_seconds: number;
        order_index: number;
    }[] = [];

    for (const routine of template.routines) {
        const routineId = routineIdByKey.get(routine.key);
        if (!routineId) {
            continue;
        }
        const matchedDayId = firstDayIdByRoutineId.get(routineId) ?? null;
        routine.exercises.forEach((ex, exIdx) => {
            exerciseRows.push({
                routine_day_id: matchedDayId,
                routine_id: routineId,
                exercise_name: ex.exercise_name,
                target_sets: ex.target_sets,
                min_reps: ex.min_reps,
                max_reps: ex.max_reps,
                rest_seconds: 90,
                order_index: exIdx,
            });
        });
    }

    if (exerciseRows.length > 0) {
        const { error: exError } = await supabase
            .from("planned_exercises")
            .insert(exerciseRows);

        if (exError) {
            console.error("Error creating template exercises:", exError);
            throw exError;
        }
    }

    return newPlan as WorkoutPlan;
}

export async function createPlannedExercisesBatch(input: {
    routine_id: string;
    routine_day_id?: string | null;
    exercises: {
        exercise_name: string;
        target_sets: number;
        min_reps: number;
        max_reps: number;
    }[];
    startOrderIndex?: number;
}): Promise<PlannedExercise[]> {
    if (!input.routine_id) {
        throw new Error("routine_id is required.");
    }
    if (input.exercises.length === 0) {
        return [];
    }

    const startIndex = input.startOrderIndex ?? 0;
    const rows = input.exercises.map((ex, idx) => ({
        routine_day_id: input.routine_day_id ?? null,
        routine_id: input.routine_id,
        exercise_name: ex.exercise_name.trim(),
        target_sets: ex.target_sets,
        min_reps: ex.min_reps,
        max_reps: ex.max_reps,
        rest_seconds: 90,
        order_index: startIndex + idx,
    }));

    const { data, error } = await supabase
        .from("planned_exercises")
        .insert(rows)
        .select();

    if (error) {
        console.error("Error batch-creating planned exercises:", error);
        throw error;
    }

    return (data ?? []) as PlannedExercise[];
}

export async function createPlannedExercise(input: {
    routine_day_id?: string | null;
    routine_id?: string | null;
    exercise_name: string;
    target_sets?: number;
    min_reps?: number;
    max_reps?: number;
    rest_seconds?: number | null;
    notes?: string | null;
    order_index?: number;
}): Promise<PlannedExercise> {
    if (!input.routine_id && !input.routine_day_id) {
        throw new Error("routine_id or routine_day_id is required.");
    }
    if (!input.exercise_name || !input.exercise_name.trim()) {
        throw new Error("Exercise name is required.");
    }

    const { data, error } = await supabase
        .from("planned_exercises")
        .insert({
            routine_day_id: input.routine_day_id ?? null,
            routine_id: input.routine_id ?? null,
            exercise_name: input.exercise_name.trim(),
            target_sets: input.target_sets ?? 3,
            min_reps: input.min_reps ?? 8,
            max_reps: input.max_reps ?? 12,
            rest_seconds: input.rest_seconds ?? 90,
            notes: input.notes?.trim() ?? null,
            order_index: input.order_index ?? 0,
        })
        .select()
        .single();

    if (error) {
        console.error("Error creating planned exercise:", error);
        throw error;
    }

    return data as PlannedExercise;
}

export async function updatePlannedExercise(input: {
    exercise_id: string;
    target_sets: number;
    min_reps: number;
    max_reps: number;
}): Promise<PlannedExercise> {
    if (!input.exercise_id) {
        throw new Error("Exercise ID is required.");
    }

    const { data, error } = await supabase
        .from("planned_exercises")
        .update({
            target_sets: input.target_sets,
            min_reps: input.min_reps,
            max_reps: input.max_reps,
        })
        .eq("id", input.exercise_id)
        .select()
        .single();

    if (error) {
        console.error("Error updating planned exercise:", error);
        throw error;
    }

    return data as PlannedExercise;
}

export async function reorderPlannedExercises(orderedIds: string[]): Promise<void> {
    if (orderedIds.length === 0) {
        return;
    }

    const results = await Promise.all(
        orderedIds.map((exerciseId, idx) =>
            supabase
                .from("planned_exercises")
                .update({ order_index: idx })
                .eq("id", exerciseId)
        )
    );

    const failed = results.find((r) => r.error);
    if (failed?.error) {
        console.error("Error reordering planned exercises:", failed.error);
        throw failed.error;
    }
}

export async function updatePlannedExerciseRestSeconds(
    exerciseId: string,
    restSeconds: number
): Promise<PlannedExercise> {
    if (!exerciseId) {
        throw new Error("Exercise ID is required.");
    }

    const safeSeconds = Math.max(0, Math.round(restSeconds));
    const { data, error } = await supabase
        .from("planned_exercises")
        .update({ rest_seconds: safeSeconds })
        .eq("id", exerciseId)
        .select()
        .single();

    if (error) {
        console.error("Error updating planned exercise rest_seconds:", error);
        throw error;
    }

    return data as PlannedExercise;
}

export async function deletePlannedExercise(exerciseId: string): Promise<void> {
    if (!exerciseId) {
        throw new Error("Exercise ID is required.");
    }

    const { error } = await supabase
        .from("planned_exercises")
        .delete()
        .eq("id", exerciseId);

    if (error) {
        console.error("Error deleting planned exercise:", error);
        throw error;
    }
}

export async function fetchPlanDashboardData(characterId: string, planId?: string): Promise<PlanDashboardData | null> {
    if (!characterId) {
        throw new Error("Valid characterId is required.");
    }

    try {


        let query = supabase.from('workout_plans').select('*');

        if (planId) {
            query = query.eq('id', planId);
        } else {
            query = query.eq('character_id', characterId).eq('is_active', true);
        }

        const { data: plan, error: planError } = await query.maybeSingle();

        if (planError) {
            console.error('Error fetching the worktout plan DB!', planError);
            throw new Error(`Failed to load the workout plan: ${planError.message}`);
        }

        if (!plan) {
            return null;
        }

        const { data: routines, error: routinesError } = await supabase
            .from("routines")
            .select(`
                *,
                planned_exercises (*),
                routine_variants (
                    *,
                    routine_variant_overrides (*)
                )
            `)
            .eq("workout_plan_id", plan.id)
            .order("order_index", { ascending: true });

        if (routinesError) { throw routinesError; }

        const { data: days, error: daysError } = await supabase
            .from("routine_days")
            .select(`id, day_of_week, routine_id, variant_id, is_rest_day, routines (id, name), routine_variants (id, name)`)
            .eq("workout_plan_id", plan.id)
            .order("day_of_week", { ascending: true });

        if (daysError) {
            throw daysError;
        }

        let resolvedDays = days ?? [];
        if (resolvedDays.length === 0) {
            const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
            const initialDays = dayNames.map((name, index) => ({
                workout_plan_id: plan.id,
                day_of_week: index,
                name,
                is_rest_day: true,
                order_index: index,
                routine_id: null,
                variant_id: null,
            }));

            const { data: createdDays, error: seedError } = await supabase
                .from("routine_days")
                .insert(initialDays)
                .select(`id, day_of_week, routine_id, variant_id, is_rest_day, routines (id, name), routine_variants (id, name)`);

            if (seedError) {
                console.error("Error creating initial routine days:", seedError);
                throw seedError;
            }

            if (!createdDays) {
                throw new Error("Initial routine days were not returned after creation.");
            }

            resolvedDays = createdDays;
        }

        return {
            plan: plan as WorkoutPlan,
            routines: ((routines ?? []) as RoutineWithDetails[]).map((r) => ({
                ...r,
                planned_exercises: [...(r.planned_exercises ?? [])].sort(
                    (a, b) => a.order_index - b.order_index
                ),
                routine_variants: (r.routine_variants ?? []).map((v) => ({
                    ...v,
                    routine_variant_overrides: v.routine_variant_overrides ?? [],
                })),
            })),
            scheduleDays: resolvedDays.map((d) => {
                const assigned = Array.isArray(d.routines) ? d.routines[0] : d.routines;
                const assignedVariant = Array.isArray(d.routine_variants)
                    ? d.routine_variants[0]
                    : d.routine_variants;
                return {
                    id: d.id,
                    dayOfWeek: d.day_of_week,
                    routineId: d.routine_id,
                    routineName: assigned?.name ?? (d.is_rest_day ? "Rest Day" : "Unassigned"),
                    variantId: d.variant_id ?? null,
                    variantName: assignedVariant?.name ?? null,
                    isRest: !d.routine_id || d.is_rest_day,
                };
            }),
        };
    } catch (err) {
        console.error("Failed to fetch the plan dashbord data:", err);
        throw err;
    } 

}
