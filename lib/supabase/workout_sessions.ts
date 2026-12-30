import { resolveExercise } from "../../src/data/exercises";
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
    .select("id, character_id, completed_at")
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

  // Anti-cheat lock: prevent editing sessions completed more than 24 hours ago.
  if (session.completed_at) {
    const completedMs = Date.parse(session.completed_at);
    const LOCK_WINDOW_MS = 24 * 60 * 60 * 1000;
    if (Number.isFinite(completedMs) && Date.now() - completedMs > LOCK_WINDOW_MS) {
      throw new Error("Workouts older than 24 hours are locked and cannot be reopened.");
    }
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

export interface RollingStatsSnapshot {
  rolling8WeekHardSetsPerWeek: number;
  rolling8WeekAvgDurationMin: number;
  rolling8WeekAdherenceAvg: number; // 0..1
  rolling8WeekMissedWeeks: number;
  weeklyStreakWeeks: number;
  rolling8WeekPrRatio: number; // 0..1
  rolling8WeekPrCount: number;
  rolling8WeekActiveLiftCount: number;
  rolling8WeekVolumeTrendScore: number; // 0..100
  recent90DayExercises: {
    exerciseName: string;
    bestConfirmed1RM: number;
  }[];
}

export interface CharacterProgressData extends RollingStatsSnapshot {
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
  /** Monotonic base XP earned from immutable workout events */
  earnedBaseXp: number;
  /** Same rolling metrics evaluated 7 days ago for weekly stat deltas */
  previousWeekSnapshot: RollingStatsSnapshot | null;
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

const MAX_VALID_REPS = 30;
const MAX_VALID_SECONDS = 600;
const MAX_EPLEY_REPS = 12;
const MAX_SESSION_DURATION_MIN = 150;
const IDLE_AUTO_CLOSE_MIN = 180;
const OUTLIER_JUMP_THRESHOLD = 1.15;
const DEFAULT_BODYWEIGHT_LB = 165;
const DAILY_FULL_XP_SET_CAP = 20;
const MAX_FRESH_EXERCISES_PER_DAY = 5;

function getEffectiveBodyweight(
  bodyweightLb = DEFAULT_BODYWEIGHT_LB,
  unit: "lb" | "kg" = "lb"
): number {
  const raw = bodyweightLb > 0 ? bodyweightLb : DEFAULT_BODYWEIGHT_LB;
  return unit === "kg"
    ? Math.max(36, Math.round(raw / 2.20462))
    : Math.max(80, Math.round(raw));
}

function isValidSet(weight: number, reps: number, exerciseName?: string): boolean {
  const meta = resolveExercise(exerciseName);
  if (meta.isTimed) {
    return weight >= 0 && reps >= 5 && reps <= MAX_VALID_SECONDS;
  }
  return (weight > 0 || meta.isBodyweight) && reps >= 1 && reps <= MAX_VALID_REPS;
}

function estimateOneRepMax(weight: number, reps: number, maxReps = MAX_EPLEY_REPS): number {
  if (weight <= 0 || reps <= 0 || reps > maxReps) {
    return 0;
  }
  if (reps === 1) {
    return Math.round(weight);
  }
  return Math.round(weight * (1 + reps / 30));
}

function computeCappedSessionMinutes(
  startedAtIso: string,
  completedAtIso: string | null,
  validSetCount: number
): number {
  if (validSetCount <= 0) {
    return 0;
  }
  const startedMs = Date.parse(startedAtIso);
  const completedMs = completedAtIso ? Date.parse(completedAtIso) : NaN;
  if (!Number.isFinite(startedMs) || !Number.isFinite(completedMs) || completedMs <= startedMs) {
    return Math.min(MAX_SESSION_DURATION_MIN, Math.max(10, validSetCount * 3));
  }
  const rawMinutes = Math.round((completedMs - startedMs) / 60000);
  // Sessions left open past the 3-hour idle threshold lose idle time and normalize by valid sets
  if (rawMinutes > IDLE_AUTO_CLOSE_MIN) {
    return Math.min(MAX_SESSION_DURATION_MIN, Math.max(15, validSetCount * 3));
  }
  return Math.min(MAX_SESSION_DURATION_MIN, rawMinutes);
}

function toLocalStartOfWeekMs(date: Date): number {
  const start = new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() - date.getDay(),
    0,
    0,
    0,
    0
  );
  return start.getTime();
}

function computeRollingSnapshot(
  chronologicalHistory: CompletedSessionSummary[],
  safeTargetDays: number,
  referenceDate: Date,
  effectiveBodyweight: number
): RollingStatsSnapshot {
  const DAY_MS = 24 * 60 * 60 * 1000;
  const WEEK_MS = 7 * DAY_MS;
  const refMs = referenceDate.getTime();
  const eightWeeksAgo = refMs - 8 * WEEK_MS;
  const ninetyDaysAgo = refMs - 90 * DAY_MS;

  const confirmedBest1RMByEx = new Map<string, number>();
  const pendingOutlier1RMByEx = new Map<string, number>();
  const confirmedBestBwRepsByEx = new Map<string, number>();
  const pendingOutlierBwRepsByEx = new Map<string, number>();
  const recent90dBest1RMByEx = new Map<string, number>();

  let rolling8wValidSets = 0;
  let rolling8wDurationSum = 0;
  let rolling8wSessionCount = 0;
  const activeLiftsLast8w = new Set<string>();
  const prLiftsLast8w = new Set<string>();
  const weeklyWorkoutsMap = new Map<number, Set<number>>();
  const weeklyVolumeMap = new Map<number, number>();
  let earliestSessionWeekMs: number | null = null;

  for (const session of chronologicalHistory) {
    const sessionTimestamp = Date.parse(session.completed_at ?? session.started_at);
    if (!Number.isFinite(sessionTimestamp) || sessionTimestamp > refMs) {
      continue;
    }
    const isLast8Weeks = sessionTimestamp >= eightWeeksAgo;
    const isLast90Days = sessionTimestamp >= ninetyDaysAgo;

    let sessionValidSets = 0;
    let sessionValidVolume = 0;

    for (const exercise of session.exercises) {
      const meta = resolveExercise(exercise.name);
      let sessionRaw1RM = 0;
      let sessionBestBwReps = 0;
      let exerciseValidSets = 0;

      for (const set of exercise.sets) {
        if (!isValidSet(set.weight_used, set.reps_completed, exercise.name)) {
          continue;
        }
        exerciseValidSets += 1;
        sessionValidSets += 1;
        if (!meta.isTimed) {
          if (meta.isBodyweight) {
            if (set.weight_used > 0) {
              const totalLoad = effectiveBodyweight + set.weight_used;
              sessionValidVolume += totalLoad * set.reps_completed;
              const est = estimateOneRepMax(totalLoad, set.reps_completed, MAX_EPLEY_REPS);
              if (est > sessionRaw1RM) {
                sessionRaw1RM = est;
              }
            } else if (set.reps_completed > sessionBestBwReps) {
              sessionBestBwReps = set.reps_completed;
            }
          } else {
            sessionValidVolume += set.weight_used * set.reps_completed;
            const est = estimateOneRepMax(set.weight_used, set.reps_completed, MAX_EPLEY_REPS);
            if (est > sessionRaw1RM) {
              sessionRaw1RM = est;
            }
          }
        }
      }

      if (exerciseValidSets === 0) {
        continue;
      }

      let effective1RM = sessionRaw1RM;
      if (sessionRaw1RM > 0) {
        const prevConfirmed = confirmedBest1RMByEx.get(exercise.name) ?? 0;
        const prevPending = pendingOutlier1RMByEx.get(exercise.name) ?? 0;

        if (prevConfirmed === 0) {
          confirmedBest1RMByEx.set(exercise.name, sessionRaw1RM);
        } else if (sessionRaw1RM > prevConfirmed) {
          const isOutlierJump = sessionRaw1RM > prevConfirmed * OUTLIER_JUMP_THRESHOLD;
          if (isOutlierJump && prevPending === 0) {
            effective1RM = Math.round(prevConfirmed + (sessionRaw1RM - prevConfirmed) * 0.5);
            pendingOutlier1RMByEx.set(exercise.name, sessionRaw1RM);
          } else {
            const newBest = Math.max(
              sessionRaw1RM,
              prevPending > 0 ? Math.min(sessionRaw1RM, prevPending) : sessionRaw1RM
            );
            confirmedBest1RMByEx.set(exercise.name, newBest);
            pendingOutlier1RMByEx.delete(exercise.name);
            if (isLast8Weeks) {
              prLiftsLast8w.add(exercise.name);
            }
          }
        }
      }

      if (sessionBestBwReps > 0) {
        const prevConfirmedReps = confirmedBestBwRepsByEx.get(exercise.name) ?? 0;
        const prevPendingReps = pendingOutlierBwRepsByEx.get(exercise.name) ?? 0;

        if (prevConfirmedReps === 0) {
          confirmedBestBwRepsByEx.set(exercise.name, sessionBestBwReps);
        } else if (sessionBestBwReps > prevConfirmedReps) {
          const isOutlierJump = sessionBestBwReps > prevConfirmedReps * OUTLIER_JUMP_THRESHOLD;
          if (isOutlierJump && prevPendingReps === 0) {
            pendingOutlierBwRepsByEx.set(exercise.name, sessionBestBwReps);
          } else {
            const newBestReps = Math.max(
              sessionBestBwReps,
              prevPendingReps > 0 ? Math.min(sessionBestBwReps, prevPendingReps) : sessionBestBwReps
            );
            confirmedBestBwRepsByEx.set(exercise.name, newBestReps);
            pendingOutlierBwRepsByEx.delete(exercise.name);
            if (isLast8Weeks) {
              prLiftsLast8w.add(exercise.name);
            }
          }
        }
      }

      if (isLast8Weeks) {
        activeLiftsLast8w.add(exercise.name);
      }
      if (isLast90Days && effective1RM > 0) {
        const curr90 = recent90dBest1RMByEx.get(exercise.name) ?? 0;
        if (effective1RM > curr90) {
          recent90dBest1RMByEx.set(exercise.name, effective1RM);
        }
      }
    }

    if (sessionValidSets > 0) {
      const sessionMinutes = computeCappedSessionMinutes(
        session.started_at,
        session.completed_at,
        sessionValidSets
      );
      const sessionDate = new Date(sessionTimestamp);
      const dayKey = toLocalStartOfDayMs(sessionDate);
      const weekKey = toLocalStartOfWeekMs(sessionDate);

      if (earliestSessionWeekMs === null || weekKey < earliestSessionWeekMs) {
        earliestSessionWeekMs = weekKey;
      }

      const weekDays = weeklyWorkoutsMap.get(weekKey) ?? new Set<number>();
      weekDays.add(dayKey);
      weeklyWorkoutsMap.set(weekKey, weekDays);
      weeklyVolumeMap.set(weekKey, (weeklyVolumeMap.get(weekKey) ?? 0) + sessionValidVolume);

      if (isLast8Weeks) {
        rolling8wValidSets += sessionValidSets;
        rolling8wDurationSum += sessionMinutes;
        rolling8wSessionCount += 1;
      }
    }
  }

  const currentWeekStartMs = toLocalStartOfWeekMs(referenceDate);
  // Only evaluate weeks since the character's first workout week (up to 8 weeks)
  const weeksSinceStart =
    earliestSessionWeekMs !== null
      ? Math.max(1, Math.min(8, Math.round((currentWeekStartMs - earliestSessionWeekMs) / WEEK_MS) + 1))
      : 1;

  let adherenceSum = 0;
  let rolling8WeekMissedWeeks = 0;
  let weeklyStreakWeeks = 0;
  let streakBroken = false;
  const rollingWeekVolumes: number[] = [];

  for (let wOffset = 0; wOffset < weeksSinceStart; wOffset += 1) {
    const weekMs = currentWeekStartMs - wOffset * WEEK_MS;
    const daysDone = weeklyWorkoutsMap.get(weekMs)?.size ?? 0;
    const ratio = Math.min(1, daysDone / safeTargetDays);
    adherenceSum += ratio;
    rollingWeekVolumes.unshift(weeklyVolumeMap.get(weekMs) ?? 0);

    // Only penalize completed past weeks AFTER the user began training
    if (wOffset >= 1 && daysDone < safeTargetDays) {
      rolling8WeekMissedWeeks += 1;
    }

    if (!streakBroken) {
      if (daysDone >= safeTargetDays) {
        weeklyStreakWeeks += 1;
      } else if (wOffset >= 1) {
        streakBroken = true;
      }
    }
  }

  const rolling8WeekAdherenceAvg = weeksSinceStart > 0 ? adherenceSum / weeksSinceStart : 0;

  const nonZeroWeeks = rollingWeekVolumes.filter((v) => v > 0);
  let rolling8WeekVolumeTrendScore = 0;
  if (nonZeroWeeks.length >= 2) {
    let cappedGrowthSum = 0;
    let comparisons = 0;
    for (let i = 1; i < nonZeroWeeks.length; i += 1) {
      const prev = nonZeroWeeks[i - 1];
      const curr = nonZeroWeeks[i];
      if (prev > 0) {
        const rawDelta = (curr - prev) / prev;
        const cappedDelta = Math.max(-0.1, Math.min(0.1, rawDelta));
        cappedGrowthSum += cappedDelta;
        comparisons += 1;
      }
    }
    const avgWeeklyGrowth = comparisons > 0 ? cappedGrowthSum / comparisons : 0;
    rolling8WeekVolumeTrendScore = Math.max(
      0,
      Math.min(100, Math.round(50 + (avgWeeklyGrowth / 0.08) * 50))
    );
  } else if (nonZeroWeeks.length === 1) {
    rolling8WeekVolumeTrendScore = 50;
  }

  const rolling8WeekPrCount = prLiftsLast8w.size;
  const rolling8WeekActiveLiftCount = activeLiftsLast8w.size;
  const rolling8WeekPrRatio =
    rolling8WeekActiveLiftCount > 0
      ? Math.min(1, rolling8WeekPrCount / rolling8WeekActiveLiftCount)
      : 0;

  const rolling8WeekHardSetsPerWeek =
    Math.round((rolling8wValidSets / weeksSinceStart) * 10) / 10;
  const rolling8WeekAvgDurationMin =
    rolling8wSessionCount > 0
      ? Math.round(rolling8wDurationSum / rolling8wSessionCount)
      : 0;

  const recent90DayExercises = Array.from(recent90dBest1RMByEx.entries()).map(
    ([exerciseName, bestConfirmed1RM]) => ({
      exerciseName,
      bestConfirmed1RM,
    })
  );

  return {
    rolling8WeekHardSetsPerWeek,
    rolling8WeekAvgDurationMin,
    rolling8WeekAdherenceAvg,
    rolling8WeekMissedWeeks,
    weeklyStreakWeeks,
    rolling8WeekPrRatio,
    rolling8WeekPrCount,
    rolling8WeekActiveLiftCount,
    rolling8WeekVolumeTrendScore,
    recent90DayExercises,
  };
}

export async function fetchCharacterProgressData(
  characterId: string,
  trainingDaysPerWeek = 4,
  options?: { bodyweightLb?: number; unit?: "lb" | "kg" }
): Promise<CharacterProgressData> {
  const history = await fetchCharacterWorkoutHistory(characterId);
  const now = new Date();
  const nowMs = now.getTime();
  const DAY_MS = 24 * 60 * 60 * 1000;
  const WEEK_MS = 7 * DAY_MS;
  const sevenDaysAgo = nowMs - WEEK_MS;
  const safeTargetDays = Math.max(1, Math.min(7, Math.round(trainingDaysPerWeek)));
  const effectiveBodyweight = getEffectiveBodyweight(
    options?.bodyweightLb ?? DEFAULT_BODYWEIGHT_LB,
    options?.unit ?? "lb"
  );

  let totalSets = 0;
  let totalVolumeLb = 0;
  let totalDurationMinutes = 0;
  let workoutsLast7Days = 0;
  const sessionTimestamps: number[] = [];
  const setsByDay = new Map<number, number>();
  const freshExercisesByDay = new Map<number, number>();
  const exerciseMap = new Map<string, ExerciseSessionEntry[]>();

  const chronologicalHistory = [...history].sort(
    (a, b) =>
      Date.parse(a.completed_at ?? a.started_at) -
      Date.parse(b.completed_at ?? b.started_at)
  );

  const confirmedBest1RMByEx = new Map<string, number>();
  const pendingOutlier1RMByEx = new Map<string, number>();
  const confirmedBestBwRepsByEx = new Map<string, number>();
  const pendingOutlierBwRepsByEx = new Map<string, number>();
  const lastPerformedMsByEx = new Map<string, number>();
  const weeklyWorkoutsMap = new Map<number, Set<number>>();

  let earnedPrXp = 0;
  let earnedFreshExerciseXp = 0;

  for (const session of chronologicalHistory) {
    const sessionTimestamp = Date.parse(session.completed_at ?? session.started_at);
    const hasValidTs = Number.isFinite(sessionTimestamp);
    const sessionDayKey = hasValidTs ? toLocalStartOfDayMs(new Date(sessionTimestamp)) : null;

    let sessionValidSets = 0;
    let sessionValidVolume = 0;

    for (const exercise of session.exercises) {
      if (exercise.sets.length === 0) {
        continue;
      }

      const meta = resolveExercise(exercise.name);
      let topWeight = 0;
      let topReps = 0;
      let sessionRaw1RM = 0;
      let sessionBestBwReps = 0;
      let sessionVolume = 0;
      let exerciseValidSets = 0;

      for (const set of exercise.sets) {
        const w = set.weight_used;
        const r = set.reps_completed;
        if (!isValidSet(w, r, exercise.name)) {
          continue;
        }
        exerciseValidSets += 1;
        sessionValidSets += 1;
        if (!meta.isTimed) {
          if (meta.isBodyweight) {
            if (w > 0) {
              const totalLoad = effectiveBodyweight + w;
              sessionVolume += totalLoad * r;
              sessionValidVolume += totalLoad * r;
              const est = estimateOneRepMax(totalLoad, r, MAX_EPLEY_REPS);
              if (est > sessionRaw1RM) {
                sessionRaw1RM = est;
              }
            } else if (r > sessionBestBwReps) {
              sessionBestBwReps = r;
            }
          } else {
            sessionVolume += w * r;
            sessionValidVolume += w * r;

            const est = estimateOneRepMax(w, r, MAX_EPLEY_REPS);
            if (est > sessionRaw1RM) {
              sessionRaw1RM = est;
            }
          }
        }
        if (w > topWeight || (w === topWeight && r > topReps)) {
          topWeight = w;
          topReps = r;
        }
      }

      if (exerciseValidSets === 0) {
        continue;
      }

      if (hasValidTs && sessionDayKey !== null) {
        const prevMs = lastPerformedMsByEx.get(exercise.name);
        if (prevMs === undefined || sessionTimestamp - prevMs >= 30 * DAY_MS) {
          const usedToday = freshExercisesByDay.get(sessionDayKey) ?? 0;
          if (usedToday < MAX_FRESH_EXERCISES_PER_DAY) {
            earnedFreshExerciseXp += 25;
            freshExercisesByDay.set(sessionDayKey, usedToday + 1);
          }
        }
        lastPerformedMsByEx.set(exercise.name, sessionTimestamp);
      }

      let effective1RM = sessionRaw1RM;
      if (sessionRaw1RM > 0) {
        const prevConfirmed = confirmedBest1RMByEx.get(exercise.name) ?? 0;
        const prevPending = pendingOutlier1RMByEx.get(exercise.name) ?? 0;

        if (prevConfirmed === 0) {
          confirmedBest1RMByEx.set(exercise.name, sessionRaw1RM);
        } else if (sessionRaw1RM > prevConfirmed) {
          const isOutlierJump = sessionRaw1RM > prevConfirmed * OUTLIER_JUMP_THRESHOLD;
          if (isOutlierJump && prevPending === 0) {
            effective1RM = Math.round(prevConfirmed + (sessionRaw1RM - prevConfirmed) * 0.5);
            pendingOutlier1RMByEx.set(exercise.name, sessionRaw1RM);
          } else {
            const newBest = Math.max(
              sessionRaw1RM,
              prevPending > 0 ? Math.min(sessionRaw1RM, prevPending) : sessionRaw1RM
            );
            confirmedBest1RMByEx.set(exercise.name, newBest);
            pendingOutlier1RMByEx.delete(exercise.name);
            earnedPrXp += 100;
          }
        }
      }

      if (sessionBestBwReps > 0) {
        const prevConfirmedReps = confirmedBestBwRepsByEx.get(exercise.name) ?? 0;
        const prevPendingReps = pendingOutlierBwRepsByEx.get(exercise.name) ?? 0;

        if (prevConfirmedReps === 0) {
          confirmedBestBwRepsByEx.set(exercise.name, sessionBestBwReps);
        } else if (sessionBestBwReps > prevConfirmedReps) {
          const isOutlierJump = sessionBestBwReps > prevConfirmedReps * OUTLIER_JUMP_THRESHOLD;
          if (isOutlierJump && prevPendingReps === 0) {
            pendingOutlierBwRepsByEx.set(exercise.name, sessionBestBwReps);
          } else {
            const newBestReps = Math.max(
              sessionBestBwReps,
              prevPendingReps > 0 ? Math.min(sessionBestBwReps, prevPendingReps) : sessionBestBwReps
            );
            confirmedBestBwRepsByEx.set(exercise.name, newBestReps);
            pendingOutlierBwRepsByEx.delete(exercise.name);
            earnedPrXp += 100;
          }
        }
      }

      const entries = exerciseMap.get(exercise.name) ?? [];
      entries.push({
        sessionId: session.id,
        completedAt: session.completed_at ?? session.started_at,
        routineName: session.routine_name,
        topWeight,
        topReps,
        estimated1RM: effective1RM,
        sessionVolume,
        sets: exercise.sets,
      });
      exerciseMap.set(exercise.name, entries);
    }

    const sessionMinutes = computeCappedSessionMinutes(
      session.started_at,
      session.completed_at,
      sessionValidSets
    );
    totalSets += sessionValidSets;
    totalVolumeLb += sessionValidVolume;
    totalDurationMinutes += sessionMinutes;

    if (hasValidTs) {
      sessionTimestamps.push(sessionTimestamp);
      if (sessionTimestamp >= sevenDaysAgo && sessionValidSets > 0) {
        workoutsLast7Days += 1;
      }
      if (sessionValidSets > 0) {
        const sessionDate = new Date(sessionTimestamp);
        const dayKey = toLocalStartOfDayMs(sessionDate);
        const weekKey = toLocalStartOfWeekMs(sessionDate);
        setsByDay.set(dayKey, (setsByDay.get(dayKey) ?? 0) + sessionValidSets);

        const weekDays = weeklyWorkoutsMap.get(weekKey) ?? new Set<number>();
        weekDays.add(dayKey);
        weeklyWorkoutsMap.set(weekKey, weekDays);
      }
    }
  }

  const xpWorkoutDays = setsByDay.size;
  let xpEligibleSets = 0;
  let earnedSetXp = 0;
  for (const daySets of setsByDay.values()) {
    const cappedSets = Math.min(daySets, DAILY_FULL_XP_SET_CAP);
    const overflowSets = Math.max(0, daySets - DAILY_FULL_XP_SET_CAP);
    xpEligibleSets += cappedSets;
    earnedSetXp += cappedSets * 10 + overflowSets * 5;
  }

  // Deterministic week-by-week weekly streak bonus replay:
  // 100 + 20 * min(streakWeeks, 10) per qualifying Sun-Sat week (max 300 XP).
  let earnedWeeklyBonusXp = 0;
  if (weeklyWorkoutsMap.size > 0) {
    const weekKeys = Array.from(weeklyWorkoutsMap.keys()).sort((a, b) => a - b);
    const firstWeekMs = weekKeys[0];
    const lastWeekMs = weekKeys[weekKeys.length - 1];
    let runningStreak = 0;

    for (let wMs = firstWeekMs; wMs <= lastWeekMs; wMs += WEEK_MS) {
      const daysDone = weeklyWorkoutsMap.get(wMs)?.size ?? 0;
      if (daysDone >= safeTargetDays) {
        runningStreak += 1;
        earnedWeeklyBonusXp += 100 + 20 * Math.min(runningStreak, 10);
      } else {
        runningStreak = 0;
      }
    }
  }

  const earnedBaseXp =
    earnedSetXp +
    xpWorkoutDays * 50 +
    earnedFreshExerciseXp +
    earnedPrXp +
    earnedWeeklyBonusXp;

  const currentSnapshot = computeRollingSnapshot(
    chronologicalHistory,
    safeTargetDays,
    now,
    effectiveBodyweight
  );
  const hasOlderThan7Days = sessionTimestamps.some((ts) => ts < sevenDaysAgo);
  const previousWeekSnapshot = hasOlderThan7Days
    ? computeRollingSnapshot(
        chronologicalHistory,
        safeTargetDays,
        new Date(sevenDaysAgo),
        effectiveBodyweight
      )
    : null;

  const exercises: ExerciseProgressSummary[] = Array.from(exerciseMap.entries())
    .map(([exerciseName, entries]) => {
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
          if (!isValidSet(set.weight_used, set.reps_completed, exerciseName)) {
            continue;
          }
          const exMeta = resolveExercise(exerciseName);
          if (!exMeta.isTimed) {
            const vol = set.weight_used * set.reps_completed;
            if (vol > bestSetVolumeLb) {
              bestSetVolumeLb = vol;
            }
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
    earnedBaseXp,
    ...currentSnapshot,
    previousWeekSnapshot,
  };
}
