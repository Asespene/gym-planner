import { supabase } from "./client";

export interface PreviousSetBaseline {
  set_number: number;
  weight_used: number;
  reps_completed: number;
}

export interface PreviousExercisePerformance {
  sessionId: string;
  completedAt: string;
  sets: PreviousSetBaseline[];
}

export interface CompletedWorkoutSet {
  exercise_name: string;
  set_number: number;
  weight_used: number;
  reps_completed: number;
}

export interface ActiveSessionSet extends CompletedWorkoutSet {
  id?: string;
  is_completed: boolean;
}

export interface ActiveSessionDetails {
  id: string;
  character_id: string;
  routine_id: string | null;
  routine_day_id: string | null;
  variant_id: string | null;
  routine_name_snapshot: string;
  started_at: string;
  logged_sets: ActiveSessionSet[];
}

export interface LatestCompletedSessionSummary {
  id: string;
  routine_name_snapshot: string;
  started_at: string;
  completed_at: string;
  total_sets: number;
  duration_minutes: number;
}

export async function createActiveWorkoutSession(input: {
  characterId: string;
  routineId: string | null;
  routineDayId: string | null;
  variantId?: string | null;
  routineNameSnapshot: string;
}): Promise<string> {
  if (!input.characterId || !input.routineNameSnapshot.trim()) {
    throw new Error("Character and routine details are required to start a workout.");
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError) {
    console.error("Error getting authenticated user to start workout:", userError);
    throw userError;
  }
  if (!userData.user) {
    throw new Error("Sign in before starting a workout.");
  }

  const openSession = await fetchOpenWorkoutSession(input.characterId);
  if (openSession) {
    throw new Error(`Finish or resume "${openSession.routine_name_snapshot}" before starting another workout.`);
  }

  const { data, error } = await supabase
    .from("workout_sessions")
    .insert({
      user_id: userData.user.id,
      character_id: input.characterId,
      routine_id: input.routineId,
      routine_day_id: input.routineDayId,
      variant_id: input.variantId ?? null,
      routine_name_snapshot: input.routineNameSnapshot.trim(),
      status: "in_progress",
      started_at: new Date().toISOString(),
      completed_at: null,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Error creating active workout session:", error);
    throw error;
  }

  return data.id;
}

export async function fetchWorkoutSessionById(sessionId: string): Promise<ActiveSessionDetails | null> {
  if (!sessionId) {
    throw new Error("Session ID is required.");
  }

  const { data, error } = await supabase
    .from("workout_sessions")
    .select(`
      id,
      character_id,
      routine_id,
      routine_day_id,
      variant_id,
      routine_name_snapshot,
      started_at,
      logged_sets (
        id,
        exercise_name,
        set_number,
        weight_used,
        reps_completed,
        is_completed
      )
    `)
    .eq("id", sessionId)
    .eq("status", "in_progress")
    .maybeSingle();

  if (error) {
    console.error("Error fetching active workout session:", error);
    throw error;
  }

  if (!data) {
    return null;
  }

  return {
    ...data,
    logged_sets: (data.logged_sets ?? []) as ActiveSessionSet[],
  } as ActiveSessionDetails;
}

export async function fetchOpenWorkoutSession(
  characterId: string
): Promise<ActiveSessionDetails | null> {
  if (!characterId) {
    throw new Error("Character ID is required to find an active workout.");
  }

  const { data, error } = await supabase
    .from("workout_sessions")
    .select(`
      id,
      character_id,
      routine_id,
      routine_day_id,
      variant_id,
      routine_name_snapshot,
      started_at,
      logged_sets (
        id,
        exercise_name,
        set_number,
        weight_used,
        reps_completed,
        is_completed
      )
    `)
    .eq("character_id", characterId)
    .eq("status", "in_progress")
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) {
    console.error("Error fetching active workout session:", error);
    throw error;
  }

  if (!data) {
    return null;
  }

  return {
    ...data,
    logged_sets: (data.logged_sets ?? []) as ActiveSessionSet[],
  } as ActiveSessionDetails;
}

export async function recordWorkoutSet(
  sessionId: string,
  set: CompletedWorkoutSet
): Promise<string> {
  if (!sessionId) {
    throw new Error("Session ID is required to save a workout set.");
  }

  const { data, error } = await supabase
    .from("logged_sets")
    .insert({
      ...set,
      workout_session_id: sessionId,
      is_completed: true,
    })
    .select("id")
    .single();

  if (error) {
    console.error("Error saving workout set:", error);
    throw error;
  }

  return data.id;
}

export async function updateWorkoutSet(
  setId: string,
  updates: { weight_used: number; reps_completed: number }
): Promise<void> {
  if (!setId) {
    throw new Error("Set ID is required to update a workout set.");
  }

  const { error } = await supabase
    .from("logged_sets")
    .update({
      weight_used: updates.weight_used,
      reps_completed: updates.reps_completed,
    })
    .eq("id", setId);

  if (error) {
    console.error("Error updating workout set:", error);
    throw error;
  }
}

export async function deleteWorkoutSet(setId: string): Promise<void> {
  if (!setId) {
    throw new Error("Set ID is required to delete a workout set.");
  }

  const { error } = await supabase
    .from("logged_sets")
    .delete()
    .eq("id", setId);

  if (error) {
    console.error("Error deleting workout set:", error);
    throw error;
  }
}

export async function discardWorkoutSession(sessionId: string): Promise<void> {
  if (!sessionId) {
    throw new Error("Session ID is required to discard a workout.");
  }

  const { error: setsError } = await supabase
    .from("logged_sets")
    .delete()
    .eq("workout_session_id", sessionId);

  if (setsError) {
    console.error("Error deleting sets while discarding workout:", setsError);
    throw setsError;
  }

  const { error: sessionError } = await supabase
    .from("workout_sessions")
    .delete()
    .eq("id", sessionId)
    .eq("status", "in_progress");

  if (sessionError) {
    console.error("Error discarding workout session:", sessionError);
    throw sessionError;
  }
}

export async function completeWorkoutSession(sessionId: string): Promise<void> {
  if (!sessionId) {
    throw new Error("Session ID is required to complete a workout.");
  }

  const { data, error } = await supabase
    .from("workout_sessions")
    .update({
      status: "completed",
      completed_at: new Date().toISOString(),
    })
    .eq("id", sessionId)
    .eq("status", "in_progress")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Error completing workout session:", error);
    throw error;
  }
  if (!data) {
    throw new Error("This workout session is no longer in progress.");
  }
}

export async function fetchLatestCompletedSessionToday(
  characterId: string
): Promise<LatestCompletedSessionSummary | null> {
  if (!characterId) {
    throw new Error("Character ID is required.");
  }

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const startOfNextDay = new Date(startOfDay);
  startOfNextDay.setDate(startOfNextDay.getDate() + 1);

  const { data: session, error: sessionError } = await supabase
    .from("workout_sessions")
    .select("id, routine_name_snapshot, started_at, completed_at")
    .eq("character_id", characterId)
    .eq("status", "completed")
    .gte("completed_at", startOfDay.toISOString())
    .lt("completed_at", startOfNextDay.toISOString())
    .order("completed_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (sessionError) {
    console.error("Error checking today's completed workout:", sessionError);
    throw sessionError;
  }
  if (!session) {
    return null;
  }
  if (!session.completed_at) {
    throw new Error("The latest completed workout is missing its completion time.");
  }

  const { count, error: countError } = await supabase
    .from("logged_sets")
    .select("id", { count: "exact", head: true })
    .eq("workout_session_id", session.id)
    .eq("is_completed", true);

  if (countError) {
    console.error("Error fetching set count for completed workout:", countError);
    throw countError;
  }

  const durationMinutes = Math.max(
    1,
    Math.round(
      (Date.parse(session.completed_at) - Date.parse(session.started_at)) / 60000
    )
  );

  return {
    id: session.id,
    routine_name_snapshot: session.routine_name_snapshot,
    started_at: session.started_at,
    completed_at: session.completed_at,
    total_sets: count ?? 0,
    duration_minutes: durationMinutes,
  };
}

export async function reopenCompletedWorkoutSession(sessionId: string): Promise<void> {
  if (!sessionId) {
    throw new Error("Session ID is required.");
  }

  const { data: session, error: fetchError } = await supabase
    .from("workout_sessions")
    .select("id, character_id")
    .eq("id", sessionId)
    .eq("status", "completed")
    .maybeSingle();

  if (fetchError) {
    console.error("Error fetching workout to reopen:", fetchError);
    throw fetchError;
  }
  if (!session) {
    throw new Error("This workout is no longer completed.");
  }

  const openSession = await fetchOpenWorkoutSession(session.character_id);
  if (openSession) {
    throw new Error(`Finish or resume "${openSession.routine_name_snapshot}" before reopening another workout.`);
  }

  const { data, error } = await supabase
    .from("workout_sessions")
    .update({
      status: "in_progress",
      completed_at: null,
    })
    .eq("id", sessionId)
    .eq("status", "completed")
    .select("id")
    .maybeSingle();

  if (error) {
    console.error("Error reopening workout session:", error);
    throw error;
  }
  if (!data) {
    throw new Error("Could not reopen this workout. It may have changed status.");
  }
}

export interface CompletedSessionSummary {
  id: string;
  routine_id: string | null;
  routine_day_id: string | null;
  started_at: string;
  completed_at: string | null;
  routine_name: string;
  total_sets: number;
  total_volume_lb: number;
  exercises: {
    name: string;
    sets: {
      set_number: number;
      weight_used: number;
      reps_completed: number;
    }[];
  }[];
}

interface CompletedSessionRow {
  id: string;
  routine_id: string | null;
  routine_day_id: string | null;
  started_at: string;
  completed_at: string | null;
  routine_name_snapshot: string;
  logged_sets: {
    exercise_name: string;
    set_number: number;
    weight_used: number;
    reps_completed: number;
  }[] | null;
}

export async function fetchCharacterWorkoutHistory(
  characterId: string
): Promise<CompletedSessionSummary[]> {
  if (!characterId) {
    throw new Error("Character ID is required to load workout history.");
  }

  const { data, error } = await supabase
    .from("workout_sessions")
    .select(`
      id,
      routine_id,
      routine_day_id,
      started_at,
      completed_at,
      routine_name_snapshot,
      logged_sets (
        exercise_name,
        set_number,
        weight_used,
        reps_completed
      )
    `)
    .eq("character_id", characterId)
    .eq("status", "completed")
    .order("completed_at", { ascending: false });

  if (error) {
    console.error("Error fetching workout history:", error);
    throw error;
  }

  return ((data ?? []) as CompletedSessionRow[]).map((session) => {
    const sets = session.logged_sets ?? [];
    const exercisesByName = new Map<
      string,
      { set_number: number; weight_used: number; reps_completed: number }[]
    >();

    for (const set of sets) {
      const exerciseSets = exercisesByName.get(set.exercise_name) ?? [];
      exerciseSets.push({
        set_number: set.set_number,
        weight_used: Number(set.weight_used) || 0,
        reps_completed: Number(set.reps_completed) || 0,
      });
      exercisesByName.set(set.exercise_name, exerciseSets);
    }

    const exercises = Array.from(exercisesByName, ([name, exerciseSets]) => ({
      name,
      sets: exerciseSets.sort((left, right) => left.set_number - right.set_number),
    }));

    return {
      id: session.id,
      routine_id: session.routine_id,
      routine_day_id: session.routine_day_id,
      started_at: session.started_at,
      completed_at: session.completed_at,
      routine_name: session.routine_name_snapshot || "Custom Workout",
      total_sets: sets.length,
      total_volume_lb: sets.reduce(
        (total, set) =>
          total + (Number(set.weight_used) || 0) * (Number(set.reps_completed) || 0),
        0
      ),
      exercises,
    };
  });
}

export async function fetchLastExercisePerformance(
  characterId: string,
  exerciseName: string,
  currentSessionId?: string | null
): Promise<PreviousExercisePerformance | null> {
  if (!characterId || !exerciseName.trim()) {
    return null;
  }

  let query = supabase
    .from("workout_sessions")
    .select(`
      id,
      completed_at,
      logged_sets!inner (
        exercise_name
      )
    `)
    .eq("character_id", characterId)
    .eq("status", "completed")
    .not("completed_at", "is", null)
    .eq("logged_sets.exercise_name", exerciseName.trim())
    .order("completed_at", { ascending: false })
    .limit(1);

  if (currentSessionId) {
    query = query.neq("id", currentSessionId);
  }

  const { data: session, error: sessionError } = await query.maybeSingle();
  if (sessionError) {
    console.error("Error fetching previous workout session:", sessionError);
    throw sessionError;
  }

  if (!session) {
    return null;
  }

  if (!session.completed_at) {
    throw new Error("The previous completed workout is missing its completion time.");
  }

  const { data: sets, error: setsError } = await supabase
    .from("logged_sets")
    .select("set_number, weight_used, reps_completed")
    .eq("workout_session_id", session.id)
    .eq("exercise_name", exerciseName.trim())
    .order("set_number", { ascending: true });

  if (setsError) {
    console.error("Error fetching sets from previous workout:", setsError);
    throw setsError;
  }

  return {
    sessionId: session.id,
    completedAt: session.completed_at,
    sets: (sets ?? []) as PreviousSetBaseline[],
  };
}

export interface ExerciseSessionEntry {
  sessionId: string;
  completedAt: string;
  routineName: string;
  topWeight: number;
  topReps: number;
  estimated1RM: number;
  sessionVolume: number;
  sets: {
    set_number: number;
    weight_used: number;
    reps_completed: number;
  }[];
}

export interface ExerciseProgressSummary {
  exerciseName: string;
  totalSessions: number;
  totalSets: number;
  maxWeightLb: number;
  maxWeightReps: number;
  bestEstimated1RM: number;
  bestSetVolumeLb: number;
  latestWeightLb: number;
  latestReps: number;
  latestDate: string;
  weightDeltaLb: number | null;
  sessions: ExerciseSessionEntry[];
}

export interface CharacterProgressData {
  totalWorkouts: number;
  workoutsLast7Days: number;
  completedWeekDays: number[];
  totalSets: number;
  totalVolumeLb: number;
  totalDurationMinutes: number;
  currentStreak: number;
  xpWorkoutDays: number;
  xpEligibleSets: number;
  avgVolumePerWorkoutLb: number;
  exercises: ExerciseProgressSummary[];
}

export function getCompletedWeekDayIndices(
  sessionTimestamps: number[],
  now: Date = new Date()
): number[] {
  const weekStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - now.getDay(),
    0,
    0,
    0,
    0
  );
  const nextWeekStart = new Date(
    weekStart.getFullYear(),
    weekStart.getMonth(),
    weekStart.getDate() + 7,
    0,
    0,
    0,
    0
  );
  const weekStartMs = weekStart.getTime();
  const nextWeekStartMs = nextWeekStart.getTime();

  const completedDays = new Set<number>();
  for (const ts of sessionTimestamps) {
    if (Number.isFinite(ts) && ts >= weekStartMs && ts < nextWeekStartMs) {
      completedDays.add(new Date(ts).getDay());
    }
  }

  return Array.from(completedDays).sort((a, b) => a - b);
}

function toLocalStartOfDayMs(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

function computeRestAwareStreak(
  sessionTimestamps: number[],
  trainingDaysPerWeek = 4
): number {
  if (sessionTimestamps.length === 0) {
    return 0;
  }

  // Allow planned rest days between workouts based on weekly schedule
  const clampedDays = Math.max(1, Math.min(7, Math.round(trainingDaysPerWeek)));
  const maxGapDays = Math.max(2, Math.min(4, 7 - clampedDays + 1));

  const uniqueDayStarts = Array.from(
    new Set(
      sessionTimestamps
        .filter((ts) => Number.isFinite(ts))
        .map((ts) => toLocalStartOfDayMs(new Date(ts)))
    )
  ).sort((a, b) => b - a); // newest first

  if (uniqueDayStarts.length === 0) {
    return 0;
  }

  const DAY_MS = 24 * 60 * 60 * 1000;
  const todayStart = toLocalStartOfDayMs(new Date());
  const daysSinceLatest = Math.round((todayStart - uniqueDayStarts[0]) / DAY_MS);

  if (daysSinceLatest > maxGapDays) {
    return 0;
  }

  let streak = 1;
  for (let i = 1; i < uniqueDayStarts.length; i += 1) {
    const gapDays = Math.round((uniqueDayStarts[i - 1] - uniqueDayStarts[i]) / DAY_MS);
    if (gapDays <= maxGapDays) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}

function estimateOneRepMax(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) {
    return 0;
  }
  if (reps === 1) {
    return Math.round(weight);
  }
  return Math.round(weight * (1 + reps / 30));
}

export async function fetchCharacterProgressData(
  characterId: string,
  trainingDaysPerWeek = 4
): Promise<CharacterProgressData> {
  const history = await fetchCharacterWorkoutHistory(characterId);
  const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;

  let totalSets = 0;
  let totalVolumeLb = 0;
  let totalDurationMinutes = 0;
  let workoutsLast7Days = 0;
  const sessionTimestamps: number[] = [];
  const setsByDay = new Map<number, number>();

  const exerciseMap = new Map<string, ExerciseSessionEntry[]>();

  for (const session of history) {
    totalSets += session.total_sets;
    totalVolumeLb += session.total_volume_lb;

    const startedMs = Date.parse(session.started_at);
    const completedMs = session.completed_at ? Date.parse(session.completed_at) : NaN;
    if (Number.isFinite(startedMs) && Number.isFinite(completedMs) && completedMs > startedMs) {
      totalDurationMinutes += Math.round((completedMs - startedMs) / 60000);
    }

    const sessionTimestamp = Date.parse(session.completed_at ?? session.started_at);
    if (Number.isFinite(sessionTimestamp)) {
      sessionTimestamps.push(sessionTimestamp);
      if (sessionTimestamp >= sevenDaysAgo) {
        workoutsLast7Days += 1;
      }
      if (session.total_sets > 0) {
        const dayKey = toLocalStartOfDayMs(new Date(sessionTimestamp));
        setsByDay.set(dayKey, (setsByDay.get(dayKey) ?? 0) + session.total_sets);
      }
    }

    for (const exercise of session.exercises) {
      if (exercise.sets.length === 0) {
        continue;
      }

      let topWeight = 0;
      let topReps = 0;
      let best1RM = 0;
      let sessionVolume = 0;

      for (const set of exercise.sets) {
        sessionVolume += set.weight_used * set.reps_completed;
        const est = estimateOneRepMax(set.weight_used, set.reps_completed);
        if (est > best1RM) {
          best1RM = est;
        }
        if (
          set.weight_used > topWeight ||
          (set.weight_used === topWeight && set.reps_completed > topReps)
        ) {
          topWeight = set.weight_used;
          topReps = set.reps_completed;
        }
      }

      const entries = exerciseMap.get(exercise.name) ?? [];
      entries.push({
        sessionId: session.id,
        completedAt: session.completed_at ?? session.started_at,
        routineName: session.routine_name,
        topWeight,
        topReps,
        estimated1RM: best1RM,
        sessionVolume,
        sets: exercise.sets,
      });
      exerciseMap.set(exercise.name, entries);
    }
  }

  const exercises: ExerciseProgressSummary[] = Array.from(exerciseMap.entries())
    .map(([exerciseName, entries]) => {
      // history is newest-first; sort entries newest-first explicitly
      const sortedNewestFirst = [...entries].sort(
        (a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt)
      );

      let maxWeightLb = 0;
      let maxWeightReps = 0;
      let bestEstimated1RM = 0;
      let bestSetVolumeLb = 0;
      let exerciseTotalSets = 0;

      for (const entry of sortedNewestFirst) {
        exerciseTotalSets += entry.sets.length;
        if (entry.estimated1RM > bestEstimated1RM) {
          bestEstimated1RM = entry.estimated1RM;
        }
        for (const set of entry.sets) {
          const vol = set.weight_used * set.reps_completed;
          if (vol > bestSetVolumeLb) {
            bestSetVolumeLb = vol;
          }
          if (
            set.weight_used > maxWeightLb ||
            (set.weight_used === maxWeightLb && set.reps_completed > maxWeightReps)
          ) {
            maxWeightLb = set.weight_used;
            maxWeightReps = set.reps_completed;
          }
        }
      }

      const latest = sortedNewestFirst[0];
      const previous = sortedNewestFirst[1];
      const weightDeltaLb = previous ? latest.topWeight - previous.topWeight : null;

      return {
        exerciseName,
        totalSessions: sortedNewestFirst.length,
        totalSets: exerciseTotalSets,
        maxWeightLb,
        maxWeightReps,
        bestEstimated1RM,
        bestSetVolumeLb,
        latestWeightLb: latest.topWeight,
        latestReps: latest.topReps,
        latestDate: latest.completedAt,
        weightDeltaLb,
        sessions: sortedNewestFirst,
      };
    })
    .sort((a, b) => Date.parse(b.latestDate) - Date.parse(a.latestDate));

  const currentStreak = computeRestAwareStreak(sessionTimestamps, trainingDaysPerWeek);
  const completedWeekDays = getCompletedWeekDayIndices(sessionTimestamps);
  const xpWorkoutDays = setsByDay.size;
  let xpEligibleSets = 0;
  for (const daySets of setsByDay.values()) {
    xpEligibleSets += Math.min(daySets, 30);
  }

  const recentNonEmptySessions = history
    .filter((session) => session.total_sets > 0)
    .slice(0, 10);
  const avgVolumePerWorkoutLb =
    recentNonEmptySessions.length > 0
      ? Math.round(
          recentNonEmptySessions.reduce((sum, s) => sum + s.total_volume_lb, 0) /
            recentNonEmptySessions.length
        )
      : 0;

  return {
    totalWorkouts: history.length,
    workoutsLast7Days,
    completedWeekDays,
    totalSets,
    totalVolumeLb,
    totalDurationMinutes,
    currentStreak,
    xpWorkoutDays,
    xpEligibleSets,
    avgVolumePerWorkoutLb,
    exercises,
  };
}
