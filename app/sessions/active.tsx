import { Ionicons } from "@expo/vector-icons";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  Vibration,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "../../lib/supabase/client";
import {
  fetchVariantOverrides,
  PlannedExercise,
  ResolvedPlannedExercise,
  resolveRoutineExercises,
} from "../../lib/supabase/workout_plans";
import {
  ActiveSessionDetails,
  completeWorkoutSession,
  createActiveWorkoutSession,
  deleteWorkoutSet,
  discardWorkoutSession,
  fetchLastExercisePerformance,
  fetchOpenWorkoutSession,
  fetchWorkoutSessionById,
  PreviousExercisePerformance,
  recordWorkoutSet,
  updateWorkoutSet,
} from "../../lib/supabase/workout_sessions";
import { useWeightUnitStore } from "../../src/modules/settings/useWeightUnitStore";
import { theme } from "../../src/theme/theme";

interface LoggedSetData {
  id?: string;
  setNumber: number;
  weight: string;
  reps: string;
}

interface CurrentSetInputs {
  weight: string;
  reps: string;
}

interface EditingSetTarget {
  exerciseId: string;
  exerciseName: string;
  setIndex: number;
  set: LoggedSetData;
}

function formatElapsedTime(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
    : `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatHeroTimer(totalSeconds: number): { hours: number; minutes: string; seconds: string } {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = String(Math.floor((totalSeconds % 3600) / 60)).padStart(2, "0");
  const seconds = String(totalSeconds % 60).padStart(2, "0");
  return { hours, minutes, seconds };
}

type WebAudioContextCtor = new () => {
  state: string;
  currentTime: number;
  destination: unknown;
  resume: () => Promise<void>;
  createOscillator: () => {
    type: string;
    frequency: { setValueAtTime: (value: number, time: number) => void };
    connect: (dest: unknown) => void;
    start: (time?: number) => void;
    stop: (time?: number) => void;
  };
  createGain: () => {
    gain: {
      setValueAtTime: (value: number, time: number) => void;
      exponentialRampToValueAtTime: (value: number, time: number) => void;
    };
    connect: (dest: unknown) => void;
  };
};

let sharedAudioCtx: InstanceType<WebAudioContextCtor> | null = null;

function getWebAudioContext(): InstanceType<WebAudioContextCtor> | null {
  if (Platform.OS !== "web" || typeof window === "undefined") {
    return null;
  }
  const win = window as unknown as {
    AudioContext?: WebAudioContextCtor;
    webkitAudioContext?: WebAudioContextCtor;
  };
  const Ctor = win.AudioContext ?? win.webkitAudioContext;
  if (!Ctor) {
    return null;
  }
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctor();
  }
  return sharedAudioCtx;
}

function unlockWebAudio() {
  try {
    const ctx = getWebAudioContext();
    if (ctx && ctx.state === "suspended") {
      void ctx.resume();
    }
  } catch {
    // Ignore audio unlock errors on restricted browsers
  }
}

function playRestCompleteAlert() {
  if (Platform.OS === "web") {
    try {
      const ctx = getWebAudioContext();
      if (ctx) {
        if (ctx.state === "suspended") {
          void ctx.resume();
        }
        const now = ctx.currentTime;
        const notes = [
          { freq: 660, start: now, duration: 0.16 },
          { freq: 880, start: now + 0.18, duration: 0.24 },
        ];
        for (const note of notes) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(note.freq, note.start);
          gain.gain.setValueAtTime(0.001, note.start);
          gain.gain.exponentialRampToValueAtTime(0.28, note.start + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, note.start + note.duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(note.start);
          osc.stop(note.start + note.duration);
        }
      }
    } catch {
      // Ignore Web Audio errors
    }

    try {
      if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
        navigator.vibrate([200, 100, 200]);
      }
    } catch {
      // Ignore unsupported vibrate
    }
    return;
  }

  try {
    Vibration.vibrate([0, 250, 120, 250]);
  } catch {
    // Ignore vibration errors
  }
}

function getFutureTimestampMs(seconds: number): number {
  return Date.now() + seconds * 1000;
}

function showCrossPlatformAlert(title: string, message: string) {
  if (Platform.OS === "web") {
    window.alert(`${title}\n\n${message}`);
  } else {
    Alert.alert(title, message);
  }
}

export default function ActiveSessionScreen() {
  const router = useRouter();
  const {
    characterId: characterIdParam,
    id,
    routineDayId: routineDayIdParam,
    routineId: routineIdParam,
    routineName: routineNameParam,
    sessionId: sessionIdParam,
    variantId: variantIdParam,
  } = useLocalSearchParams<{
    characterId?: string | string[];
    id?: string | string[];
    routineDayId?: string | string[];
    routineId?: string | string[];
    routineName?: string | string[];
    sessionId?: string | string[];
    variantId?: string | string[];
  }>();

  const characterId = Array.isArray(characterIdParam) ? characterIdParam[0] : characterIdParam;
  const routineDayId = Array.isArray(routineDayIdParam) ? routineDayIdParam[0] : routineDayIdParam;
  const routineId =
    (Array.isArray(routineIdParam) ? routineIdParam[0] : routineIdParam) ??
    (Array.isArray(id) ? id[0] : id);
  const routineName = Array.isArray(routineNameParam) ? routineNameParam[0] : routineNameParam;
  const requestedSessionId = Array.isArray(sessionIdParam) ? sessionIdParam[0] : sessionIdParam;
  const requestedVariantId = Array.isArray(variantIdParam) ? variantIdParam[0] : variantIdParam;

  const [sessionId, setSessionId] = useState<string | null>(requestedSessionId ?? null);
  const [activeCharacterId, setActiveCharacterId] = useState<string | null>(characterId ?? null);
  const [activeRoutineName, setActiveRoutineName] = useState(routineName ?? "");
  const [persistedLoggedSetsCount, setPersistedLoggedSetsCount] = useState(0);
  const [exercises, setExercises] = useState<ResolvedPlannedExercise[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loggedHistory, setLoggedHistory] = useState<Record<string, LoggedSetData[]>>({});
  const [currentInputs, setCurrentInputs] = useState<Record<string, CurrentSetInputs>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [workoutStartedAt, setWorkoutStartedAt] = useState<string | null>(null);
  const [baselines, setBaselines] = useState<Record<string, PreviousExercisePerformance | null>>({});
  const [baselineLoading, setBaselineLoading] = useState<Record<string, boolean>>({});
  const [baselineErrors, setBaselineErrors] = useState<Record<string, boolean>>({});
  const [isSubmittingWorkout, setIsSubmittingWorkout] = useState(false);
  const [isFinishConfirmOpen, setIsFinishConfirmOpen] = useState(false);
  const [isDiscardConfirmOpen, setIsDiscardConfirmOpen] = useState(false);
  const [isDiscardingWorkout, setIsDiscardingWorkout] = useState(false);
  const [savingExerciseId, setSavingExerciseId] = useState<string | null>(null);

  // Rest timer state (timestamp-based so it stays accurate even if phone locks)
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const weightUnit = useWeightUnitStore((state) => state.unit);
  const [restJustFinished, setRestJustFinished] = useState(false);
  const [exerciseFilter, setExerciseFilter] = useState<"all" | "remaining" | "done">("all");

  // Edit/delete logged set modal state
  const [editingSet, setEditingSet] = useState<EditingSetTarget | null>(null);
  const [editWeight, setEditWeight] = useState("");
  const [editReps, setEditReps] = useState("");
  const [isUpdatingSet, setIsUpdatingSet] = useState(false);

  // Add ad-hoc exercise modal state
  const [isAddExerciseOpen, setIsAddExerciseOpen] = useState(false);
  const [newExerciseName, setNewExerciseName] = useState("");
  const [newExerciseSets, setNewExerciseSets] = useState("3");
  const [newExerciseMinReps, setNewExerciseMinReps] = useState("8");
  const [newExerciseMaxReps, setNewExerciseMaxReps] = useState("12");

  const isSubmittingWorkoutRef = useRef(false);
  const savingSetRef = useRef(false);

  const totalLoggedSetsCount = persistedLoggedSetsCount;
  const totalPlannedSetsCount = exercises.reduce((sum, ex) => sum + ex.target_sets, 0);
  const remainingSetsCount = exercises.reduce(
    (sum, exercise) =>
      sum + Math.max(0, exercise.target_sets - (loggedHistory[exercise.id]?.length ?? 0)),
    0
  );
  const completionPercent =
    totalPlannedSetsCount > 0
      ? Math.min(100, Math.round((totalLoggedSetsCount / totalPlannedSetsCount) * 100))
      : 0;
  const doneExercisesCount = exercises.filter(
    (ex) => (loggedHistory[ex.id]?.length ?? 0) >= ex.target_sets
  ).length;
  const remainingExercisesCount = exercises.length - doneExercisesCount;
  const visibleExercises = exercises.filter((ex) => {
    const isDone = (loggedHistory[ex.id]?.length ?? 0) >= ex.target_sets;
    if (exerciseFilter === "remaining") {
      return !isDone;
    }
    if (exerciseFilter === "done") {
      return isDone;
    }
    return true;
  });
  const heroTime = formatHeroTimer(elapsedSeconds);

  // Elapsed workout timer
  useEffect(() => {
    if (!workoutStartedAt) {
      return;
    }

    const updateElapsed = () => {
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - Date.parse(workoutStartedAt)) / 1000))
      );
    };
    updateElapsed();
    const timer = setInterval(updateElapsed, 1000);
    return () => clearInterval(timer);
  }, [workoutStartedAt]);

  function startRestTimer(seconds: number) {
    unlockWebAudio();
    const safeSeconds = Math.max(1, Math.round(seconds));
    setRestJustFinished(false);
    setRestEndsAt(getFutureTimestampMs(safeSeconds));
    setRestSecondsLeft(safeSeconds);
  }

  function adjustRestTimer(deltaSeconds: number) {
    unlockWebAudio();
    setRestEndsAt((prev) => {
      if (!prev) {
        return null;
      }
      const nextEndsAt = prev + deltaSeconds * 1000;
      const remaining = Math.ceil((nextEndsAt - Date.now()) / 1000);
      if (remaining <= 0) {
        setRestSecondsLeft(0);
        return null;
      }
      setRestSecondsLeft(remaining);
      return nextEndsAt;
    });
  }

  function skipRestTimer() {
    setRestEndsAt(null);
    setRestSecondsLeft(0);
    setRestJustFinished(false);
  }

  // Countdown rest timer (timestamp-accurate)
  useEffect(() => {
    if (!restEndsAt) {
      return;
    }

    const tick = () => {
      const remaining = Math.ceil((restEndsAt - Date.now()) / 1000);
      if (remaining <= 0) {
        setRestEndsAt(null);
        setRestSecondsLeft(0);
        setRestJustFinished(true);
        playRestCompleteAlert();
      } else {
        setRestSecondsLeft(remaining);
      }
    };

    tick();
    const timer = setInterval(tick, 250);
    return () => clearInterval(timer);
  }, [restEndsAt]);

  // Auto-dismiss "Rest complete!" banner after 5 seconds
  useEffect(() => {
    if (!restJustFinished) {
      return;
    }
    const timeout = setTimeout(() => setRestJustFinished(false), 5000);
    return () => clearTimeout(timeout);
  }, [restJustFinished]);

  useEffect(() => {
    let isActive = true;

    async function loadExercises() {
      try {
        setIsLoading(true);
        setLoadError(null);
        setSessionId(requestedSessionId ?? null);

        let activeSession: ActiveSessionDetails | null = null;
        if (requestedSessionId) {
          activeSession = await fetchWorkoutSessionById(requestedSessionId);
          if (!activeSession) {
            throw new Error("This workout session is no longer in progress.");
          }
        } else if (characterId) {
          activeSession = await fetchOpenWorkoutSession(characterId);
          if (!activeSession) {
            if (!routineId || !routineName) {
              throw new Error("A workout routine is required to start a session.");
            }
            const newSessionId = await createActiveWorkoutSession({
              characterId,
              routineId,
              routineDayId: routineDayId ?? null,
              variantId: requestedVariantId || null,
              routineNameSnapshot: routineName,
            });
            activeSession = await fetchWorkoutSessionById(newSessionId);
            if (!activeSession) {
              throw new Error("The new workout session could not be loaded.");
            }
          }
        } else {
          throw new Error("A character ID is required to start a workout session.");
        }

        const resolvedRoutineId = activeSession.routine_id ?? routineId;
        const resolvedVariantId = activeSession.variant_id ?? (requestedVariantId || null);
        if (!resolvedRoutineId) {
          throw new Error("A workout routine is required.");
        }

        const [exerciseResult, variantOverrides] = await Promise.all([
          supabase
            .from("planned_exercises")
            .select("*")
            .eq("routine_id", resolvedRoutineId)
            .order("order_index", { ascending: true }),
          resolvedVariantId ? fetchVariantOverrides(resolvedVariantId) : Promise.resolve([]),
        ]);

        if (exerciseResult.error) {
          throw exerciseResult.error;
        }

        if (isActive) {
          const planned = resolveRoutineExercises(
            (exerciseResult.data ?? []) as PlannedExercise[],
            variantOverrides
          );
          const plannedNames = new Set(planned.map((e) => e.exercise_name));

          // Restore any ad-hoc exercises that already have logged sets in this session
          const adHocNames: string[] = [];
          for (const set of activeSession.logged_sets) {
            if (set.is_completed && !plannedNames.has(set.exercise_name) && !adHocNames.includes(set.exercise_name)) {
              adHocNames.push(set.exercise_name);
            }
          }

          const adHocExercises: ResolvedPlannedExercise[] = adHocNames.map((name, idx) => {
            const count = activeSession.logged_sets.filter(
              (s) => s.exercise_name === name && s.is_completed
            ).length;
            return {
              id: `adhoc-${idx}-${name}`,
              routine_day_id: activeSession.routine_day_id ?? "",
              routine_id: activeSession.routine_id,
              exercise_name: name,
              target_sets: Math.max(3, count),
              min_reps: 8,
              max_reps: 12,
              rest_seconds: 90,
              order_index: planned.length + idx,
              isSwapped: false,
              baseExerciseName: name,
            };
          });

          const loadedExercises = [...planned, ...adHocExercises];
          const existingHistory: Record<string, LoggedSetData[]> = {};
          const adjustedExercises = loadedExercises.map((exercise) => {
            const setsForExercise = activeSession.logged_sets
              .filter((set) => set.exercise_name === exercise.exercise_name && set.is_completed)
              .sort((left, right) => left.set_number - right.set_number)
              .map((set) => ({
                id: set.id,
                setNumber: set.set_number,
                weight: String(set.weight_used),
                reps: String(set.reps_completed),
              }));
            existingHistory[exercise.id] = setsForExercise;
            return setsForExercise.length > exercise.target_sets
              ? { ...exercise, target_sets: setsForExercise.length }
              : exercise;
          });

          setSessionId(activeSession.id);
          setActiveCharacterId(activeSession.character_id);
          setActiveRoutineName(activeSession.routine_name_snapshot);
          setExercises(adjustedExercises);
          setLoggedHistory(existingHistory);
          setPersistedLoggedSetsCount(
            activeSession.logged_sets.filter((set) => set.is_completed).length
          );
          setWorkoutStartedAt(activeSession.started_at);
          setBaselines({});
          setBaselineErrors({});

          const loadingState = Object.fromEntries(
            adjustedExercises.map((exercise) => [exercise.id, Boolean(activeSession.character_id)])
          );
          setBaselineLoading(loadingState);

          if (activeSession.character_id && adjustedExercises.length > 0) {
            const exerciseIdsByName = new Map<string, string[]>();
            for (const exercise of adjustedExercises) {
              const exerciseIds = exerciseIdsByName.get(exercise.exercise_name) ?? [];
              exerciseIds.push(exercise.id);
              exerciseIdsByName.set(exercise.exercise_name, exerciseIds);
            }

            void Promise.all(
              Array.from(exerciseIdsByName.entries()).map(async ([exerciseName, exerciseIds]) => {
                try {
                  const performance = await fetchLastExercisePerformance(
                    activeSession.character_id,
                    exerciseName,
                    activeSession.id
                  );
                  return { exerciseIds, performance, error: false };
                } catch (err) {
                  console.error(`Failed to load baseline for ${exerciseName}:`, err);
                  return { exerciseIds, performance: null, error: true };
                }
              })
            ).then((results) => {
              if (!isActive) {
                return;
              }

              const nextBaselines: Record<string, PreviousExercisePerformance | null> = {};
              const nextErrors: Record<string, boolean> = {};
              const nextLoading: Record<string, boolean> = {};
              for (const result of results) {
                for (const exerciseId of result.exerciseIds) {
                  nextBaselines[exerciseId] = result.performance;
                  nextErrors[exerciseId] = result.error;
                  nextLoading[exerciseId] = false;
                }
              }
              setBaselines((previous) => ({ ...previous, ...nextBaselines }));
              setBaselineErrors((previous) => ({ ...previous, ...nextErrors }));
              setBaselineLoading((previous) => ({ ...previous, ...nextLoading }));
            });
          }
        }
      } catch (err) {
        console.error("Error loading planned exercises:", err);
        if (isActive) {
          setLoadError(
            err instanceof Error
              ? err.message
              : "Failed to load the planned exercises. Please try again."
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    void loadExercises();
    return () => {
      isActive = false;
    };
  }, [characterId, requestedSessionId, requestedVariantId, routineDayId, routineId, routineName]);

  async function handleCompleteSet(exercise: PlannedExercise) {
    if (savingSetRef.current) {
      return;
    }

    const currentHistory = loggedHistory[exercise.id] ?? [];
    if (currentHistory.length >= exercise.target_sets) {
      return;
    }

    const currentWeight = currentInputs[exercise.id]?.weight || "0";
    const currentReps = currentInputs[exercise.id]?.reps ?? String(exercise.min_reps);
    const weight = Number(currentWeight);
    const reps = Number(currentReps);
    if (!Number.isFinite(weight) || weight < 0 || !Number.isInteger(reps) || reps < 1) {
      showCrossPlatformAlert(
        "Invalid set data",
        "Enter a valid non-negative weight and positive whole-number reps."
      );
      return;
    }

    const nextSetNumber =
      currentHistory.reduce((highest, s) => Math.max(highest, s.setNumber), 0) + 1;

    savingSetRef.current = true;
    setSavingExerciseId(exercise.id);
    unlockWebAudio();

    try {
      if (!sessionId) {
        throw new Error("The active workout session is not ready to save sets.");
      }
      const insertedId = await recordWorkoutSet(sessionId, {
        exercise_name: exercise.exercise_name,
        set_number: nextSetNumber,
        weight_used: weight,
        reps_completed: reps,
      });
      setPersistedLoggedSetsCount((previous) => previous + 1);
      setLoggedHistory((previous) => ({
        ...previous,
        [exercise.id]: [
          ...(previous[exercise.id] ?? []),
          {
            id: insertedId,
            setNumber: nextSetNumber,
            weight: currentWeight,
            reps: currentReps,
          },
        ],
      }));
      setCurrentInputs((previous) => ({
        ...previous,
        [exercise.id]: {
          weight: currentWeight,
          reps: String(exercise.min_reps),
        },
      }));
      // Start rest timer automatically (default 90s; 0 means rest timer off)
      const restDuration = exercise.rest_seconds ?? 90;
      if (restDuration > 0) {
        startRestTimer(restDuration);
      }
    } catch (err) {
      console.error("Failed to save workout set:", err);
      const message = err instanceof Error ? err.message : "Could not save this set.";
      if (Platform.OS === "web") {
        if (
          window.confirm(
            `Set not saved\n\n${message}\nYour inputs are still here. Retry saving?`
          )
        ) {
          savingSetRef.current = false;
          setSavingExerciseId(null);
          void handleCompleteSet(exercise);
          return;
        }
      } else {
        Alert.alert("Set not saved", `${message}\nYour inputs are still here. Try saving again.`, [
          { text: "Keep Editing", style: "cancel" },
          {
            text: "Retry",
            onPress: () => void handleCompleteSet(exercise),
          },
        ]);
      }
    } finally {
      savingSetRef.current = false;
      setSavingExerciseId(null);
    }
  }

  function handleAddExtraSet(exerciseId: string) {
    setExercises((prev) =>
      prev.map((ex) => (ex.id === exerciseId ? { ...ex, target_sets: ex.target_sets + 1 } : ex))
    );
  }

  function handleOpenEditSet(exercise: PlannedExercise, setIndex: number, set: LoggedSetData) {
    if (!set.id) {
      showCrossPlatformAlert("Unavailable", "This set cannot be edited right now.");
      return;
    }
    setEditingSet({
      exerciseId: exercise.id,
      exerciseName: exercise.exercise_name,
      setIndex,
      set,
    });
    setEditWeight(set.weight);
    setEditReps(set.reps);
  }

  async function handleSaveEditedSet() {
    if (!editingSet?.set.id || isUpdatingSet) {
      return;
    }

    const weight = Number(editWeight || "0");
    const reps = Number(editReps);
    if (!Number.isFinite(weight) || weight < 0 || !Number.isInteger(reps) || reps < 1) {
      showCrossPlatformAlert(
        "Invalid set data",
        "Enter a valid non-negative weight and positive whole-number reps."
      );
      return;
    }

    setIsUpdatingSet(true);
    try {
      await updateWorkoutSet(editingSet.set.id, {
        weight_used: weight,
        reps_completed: reps,
      });
      setLoggedHistory((prev) => {
        const list = [...(prev[editingSet.exerciseId] ?? [])];
        if (list[editingSet.setIndex]) {
          list[editingSet.setIndex] = {
            ...list[editingSet.setIndex],
            weight: String(weight),
            reps: String(reps),
          };
        }
        return { ...prev, [editingSet.exerciseId]: list };
      });
      setEditingSet(null);
    } catch (err) {
      console.error("Failed to update set:", err);
      showCrossPlatformAlert(
        "Update Failed",
        err instanceof Error ? err.message : "Could not update this set."
      );
    } finally {
      setIsUpdatingSet(false);
    }
  }

  async function handleDeleteEditedSet() {
    if (!editingSet?.set.id || isUpdatingSet) {
      return;
    }

    setIsUpdatingSet(true);
    try {
      await deleteWorkoutSet(editingSet.set.id);
      setLoggedHistory((prev) => {
        const list = (prev[editingSet.exerciseId] ?? []).filter(
          (_, idx) => idx !== editingSet.setIndex
        );
        return { ...prev, [editingSet.exerciseId]: list };
      });
      setPersistedLoggedSetsCount((prev) => Math.max(0, prev - 1));
      setEditingSet(null);
    } catch (err) {
      console.error("Failed to delete set:", err);
      showCrossPlatformAlert(
        "Delete Failed",
        err instanceof Error ? err.message : "Could not delete this set."
      );
    } finally {
      setIsUpdatingSet(false);
    }
  }

  function handleAddAdHocExercise() {
    const trimmed = newExerciseName.trim();
    if (!trimmed) {
      showCrossPlatformAlert("Missing Name", "Enter an exercise name.");
      return;
    }

    const sets = Number.parseInt(newExerciseSets, 10);
    const min = Number.parseInt(newExerciseMinReps, 10);
    const max = Number.parseInt(newExerciseMaxReps, 10);
    if (
      !Number.isInteger(sets) ||
      sets < 1 ||
      !Number.isInteger(min) ||
      min < 1 ||
      !Number.isInteger(max) ||
      max < min
    ) {
      showCrossPlatformAlert(
        "Invalid Targets",
        "Enter valid sets and reps. Max reps must be at least min reps."
      );
      return;
    }

    const adHocId = `adhoc-${Date.now()}`;
    const newExercise: ResolvedPlannedExercise = {
      id: adHocId,
      routine_day_id: routineDayId ?? "",
      routine_id: routineId ?? null,
      exercise_name: trimmed,
      target_sets: sets,
      min_reps: min,
      max_reps: max,
      rest_seconds: 90,
      order_index: exercises.length,
      isSwapped: false,
      baseExerciseName: trimmed,
    };

    setExercises((prev) => [...prev, newExercise]);
    setNewExerciseName("");
    setNewExerciseSets("3");
    setNewExerciseMinReps("8");
    setNewExerciseMaxReps("12");
    setIsAddExerciseOpen(false);

    if (activeCharacterId) {
      setBaselineLoading((prev) => ({ ...prev, [adHocId]: true }));
      void fetchLastExercisePerformance(activeCharacterId, trimmed, sessionId)
        .then((performance) => {
          setBaselines((prev) => ({ ...prev, [adHocId]: performance }));
          setBaselineErrors((prev) => ({ ...prev, [adHocId]: false }));
        })
        .catch(() => {
          setBaselineErrors((prev) => ({ ...prev, [adHocId]: true }));
        })
        .finally(() => {
          setBaselineLoading((prev) => ({ ...prev, [adHocId]: false }));
        });
    }
  }

  function handlePromptFinishWorkout() {
    if (savingSetRef.current) {
      showCrossPlatformAlert(
        "Set still saving",
        "Wait for the current set to finish saving before completing this workout."
      );
      return;
    }

    setIsFinishConfirmOpen(true);
  }

  async function handleConfirmFinishWorkout() {
    if (isSubmittingWorkoutRef.current) {
      return;
    }

    const targetCharId = activeCharacterId ?? characterId;
    if (!sessionId || !targetCharId) {
      showCrossPlatformAlert(
        "Unable to save workout",
        "The active workout session or character is missing."
      );
      return;
    }

    isSubmittingWorkoutRef.current = true;
    setIsSubmittingWorkout(true);
    try {
      await completeWorkoutSession(sessionId);
      setIsFinishConfirmOpen(false);
      router.replace({
        pathname: "/characters/[id]",
        params: { id: targetCharId },
      });
    } catch (err) {
      console.error("Failed to finish workout:", err);
      showCrossPlatformAlert(
        "Unable to save workout",
        err instanceof Error ? err.message : "Failed to record workout session."
      );
    } finally {
      isSubmittingWorkoutRef.current = false;
      setIsSubmittingWorkout(false);
    }
  }

  async function handleConfirmDiscardWorkout() {
    if (!sessionId || isDiscardingWorkout) {
      return;
    }

    const targetCharId = activeCharacterId ?? characterId;
    setIsDiscardingWorkout(true);
    try {
      await discardWorkoutSession(sessionId);
      setIsDiscardConfirmOpen(false);
      if (targetCharId) {
        router.replace({
          pathname: "/characters/[id]",
          params: { id: targetCharId },
        });
      } else {
        router.back();
      }
    } catch (err) {
      console.error("Failed to discard workout:", err);
      showCrossPlatformAlert(
        "Discard Failed",
        err instanceof Error ? err.message : "Could not discard this workout."
      );
    } finally {
      setIsDiscardingWorkout(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <Stack.Screen
        options={{
          title: activeRoutineName ? `Workout: ${activeRoutineName}` : "Active Workout",
          headerShown: false,
          headerBackVisible: false,
          gestureEnabled: false,
        }}
      />
      <Stack.Screen.BackButton hidden />

      {isLoading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={theme.colors.accent} />
          <Text style={styles.emptyText}>Loading workout...</Text>
        </View>
      ) : loadError ? (
        <View style={styles.centerContainer}>
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{loadError}</Text>
            <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
              <Text style={styles.backButtonText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.splitContainer}>
          {/* Top Hero Stage (Timer + Routine + Rest Timer) */}
          <View style={styles.heroStage}>
            <View style={styles.heroGlow} />

            <View style={styles.heroTopMeta}>
              <Text style={styles.heroEyebrow}>You&apos;re training</Text>
              <Text style={styles.heroRoutineTitle} numberOfLines={1}>
                {activeRoutineName || "Active Workout"}
              </Text>
            </View>

            {workoutStartedAt ? (
              <View style={styles.heroTimerBlock}>
                <Text style={styles.heroTimerValue}>
                  {heroTime.hours > 0 ? (
                    <>
                      {heroTime.hours}
                      <Text style={styles.heroTimerUnit}>hr </Text>
                    </>
                  ) : null}
                  {heroTime.minutes}
                  <Text style={styles.heroTimerUnit}>m </Text>
                  {heroTime.seconds}
                  <Text style={styles.heroTimerUnit}>s</Text>
                </Text>

                <Text style={styles.heroProgressText}>
                  {totalLoggedSetsCount} of {totalPlannedSetsCount} sets · {completionPercent}% done
                </Text>

                <View style={styles.heroProgressTrack}>
                  <View
                    style={[styles.heroProgressFill, { width: `${completionPercent}%` }]}
                  />
                </View>
              </View>
            ) : null}

            {/* Integrated Rest Timer Pill */}
            <View
              style={[
                styles.heroRestPill,
                restSecondsLeft > 0 && styles.heroRestPillActive,
                restJustFinished && restSecondsLeft === 0 && styles.heroRestPillDone,
              ]}
            >
              {restSecondsLeft > 0 ? (
                <View style={styles.heroRestActiveRow}>
                  <View style={styles.heroRestTimeGroup}>
                    <Ionicons name="timer-outline" size={16} color={theme.colors.accentDark} />
                    <Text style={styles.heroRestActiveText}>
                      Rest {formatElapsedTime(restSecondsLeft)}
                    </Text>
                  </View>
                  <View style={styles.restTimerControls}>
                    <TouchableOpacity
                      style={styles.heroRestAdjustBtn}
                      onPress={() => adjustRestTimer(-15)}
                    >
                      <Text style={styles.heroRestAdjustText}>-15s</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.heroRestAdjustBtn}
                      onPress={() => adjustRestTimer(15)}
                    >
                      <Text style={styles.heroRestAdjustText}>+15s</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.heroRestSkipBtn}
                      onPress={skipRestTimer}
                    >
                      <Text style={styles.heroRestSkipText}>Skip</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : restJustFinished ? (
                <TouchableOpacity
                  style={styles.heroRestDoneRow}
                  activeOpacity={0.85}
                  onPress={() => setRestJustFinished(false)}
                >
                  <View style={styles.heroRestTimeGroup}>
                    <Ionicons name="checkmark-circle" size={18} color={theme.colors.success} />
                    <Text style={styles.heroRestDoneText}>Rest complete! Next set ready</Text>
                  </View>
                  <Text style={styles.heroRestDismissText}>Dismiss</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.heroRestIdleRow}>
                  <View style={styles.heroRestTimeGroup}>
                    <Ionicons name="timer-outline" size={15} color="#ccfbf1" />
                    <Text style={styles.heroRestIdleLabel}>Rest timer</Text>
                  </View>
                  <View style={styles.restTimerControls}>
                    {[60, 90, 120].map((sec) => (
                      <TouchableOpacity
                        key={sec}
                        style={styles.heroRestPresetBtn}
                        onPress={() => startRestTimer(sec)}
                      >
                        <Text style={styles.heroRestPresetText}>{sec}s</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}
            </View>
          </View>

          {/* Bottom Scrollable White Sheet */}
          <View style={styles.sheetPanel}>
            <View style={styles.sheetHandle} />

            <View style={styles.sheetHeader}>
              <View style={styles.sheetTitleRow}>
                <Ionicons name="barbell-outline" size={18} color={theme.colors.textPrimary} />
                <Text style={styles.sheetTitle}>Your Exercises</Text>
              </View>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.filterPillsRow}
              >
                {(
                  [
                    { key: "all", label: `All (${exercises.length})` },
                    { key: "remaining", label: `Remaining (${remainingExercisesCount})` },
                    { key: "done", label: `Done (${doneExercisesCount})` },
                  ] as const
                ).map((tab) => {
                  const isActive = exerciseFilter === tab.key;
                  return (
                    <TouchableOpacity
                      key={tab.key}
                      style={[styles.filterPill, isActive && styles.filterPillActive]}
                      onPress={() => setExerciseFilter(tab.key)}
                      accessibilityRole="button"
                    >
                      <Text
                        style={[styles.filterPillText, isActive && styles.filterPillTextActive]}
                      >
                        {tab.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>

            <ScrollView
              style={styles.sheetScroll}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {exercises.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>
                    No planned exercises found for this routine. Add one below to start logging.
                  </Text>
                </View>
              ) : visibleExercises.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Text style={styles.emptyText}>
                    {exerciseFilter === "remaining"
                      ? "All exercises are finished!"
                      : "No completed exercises yet."}
                  </Text>
                </View>
              ) : (
                visibleExercises.map((exercise) => {
              const history = loggedHistory[exercise.id] ?? [];
              const currentSetNumber = history.length + 1;
              const isAllSetsCompleted = history.length >= exercise.target_sets;
              const activeWeight = currentInputs[exercise.id]?.weight ?? "";
              const activeReps = currentInputs[exercise.id]?.reps ?? String(exercise.min_reps);
              const baseline = baselines[exercise.id];
              const previousSet = baseline?.sets.find(
                (set) => set.set_number === currentSetNumber
              );
              const baselineDate = baseline?.completedAt
                ? new Date(baseline.completedAt).toLocaleDateString(undefined, {
                    month: "short",
                    day: "numeric",
                  })
                : null;

              return (
                <View key={exercise.id} style={styles.exerciseCard}>
                  <View style={styles.exerciseHeader}>
                    <View style={styles.exerciseDetails}>
                      <View style={styles.exerciseTitleRow}>
                        <Text style={styles.exerciseName}>{exercise.exercise_name}</Text>
                        {exercise.isSwapped ? (
                          <View style={styles.swappedBadge}>
                            <Text style={styles.swappedBadgeText}>Swapped</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.targetReps}>
                        Target: {exercise.target_sets} sets × {exercise.min_reps}–{exercise.max_reps} reps
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.progressBadge,
                        isAllSetsCompleted && styles.progressBadgeDone,
                      ]}
                    >
                      {isAllSetsCompleted
                        ? "Completed ✓"
                        : `Set ${currentSetNumber} of ${exercise.target_sets}`}
                    </Text>
                  </View>

                  {history.length > 0 ? (
                    <View style={styles.historyChipsWrap}>
                      <View style={styles.historyChipsRow}>
                        {history.map((set, index) => (
                          <TouchableOpacity
                            key={set.id ?? `${exercise.id}-${index}`}
                            style={styles.historyChip}
                            onPress={() => handleOpenEditSet(exercise, index, set)}
                            activeOpacity={0.75}
                            accessibilityRole="button"
                            accessibilityLabel={`Edit set ${index + 1} of ${exercise.exercise_name}`}
                          >
                            <Text style={styles.historyChipText}>
                              Set {index + 1}: {set.weight} {weightUnit} × {set.reps} ✎
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                      <Text style={styles.editHintText}>Tap any logged set to edit or delete</Text>
                    </View>
                  ) : null}

                  {!isAllSetsCompleted ? (
                    <>
                      <View style={styles.baselineRow} accessibilityLiveRegion="polite">
                        <Text style={styles.baselineLabel}>Last Time:</Text>
                        {baselineLoading[exercise.id] ? (
                          <Text style={styles.baselineValueMuted}>Loading baseline...</Text>
                        ) : baselineErrors[exercise.id] ? (
                          <Text style={styles.baselineValueError}>Baseline unavailable</Text>
                        ) : !baseline ? (
                          <Text style={styles.baselineValueMuted}>No previous workout</Text>
                        ) : previousSet ? (
                          <Text style={styles.baselineValueHighlight}>
                            {previousSet.weight_used} {weightUnit} × {previousSet.reps_completed} reps
                            {baselineDate ? ` (${baselineDate})` : ""}
                          </Text>
                        ) : (
                          <Text style={styles.baselineValueMuted}>
                            No prior Set {currentSetNumber}
                          </Text>
                        )}
                      </View>

                      <View style={styles.stepperContainer}>
                        <View style={styles.stepperInputsRow}>
                          <View style={styles.inputGroup}>
                            <Text style={styles.inputMiniLabel}>Weight ({weightUnit})</Text>
                            <TextInput
                              style={styles.stepperInput}
                              placeholder="0"
                              placeholderTextColor="#94a3b8"
                              keyboardType="numeric"
                              value={activeWeight}
                              onChangeText={(weight) =>
                                setCurrentInputs((previous) => ({
                                  ...previous,
                                  [exercise.id]: {
                                    weight,
                                    reps: previous[exercise.id]?.reps ?? String(exercise.min_reps),
                                  },
                                }))
                              }
                              accessibilityLabel={`Weight for set ${currentSetNumber} of ${exercise.exercise_name}`}
                            />
                          </View>

                          <View style={styles.inputGroup}>
                            <Text style={styles.inputMiniLabel}>Reps</Text>
                            <TextInput
                              style={styles.stepperInput}
                              placeholder={String(exercise.min_reps)}
                              placeholderTextColor="#94a3b8"
                              keyboardType="numeric"
                              value={activeReps}
                              onChangeText={(reps) =>
                                setCurrentInputs((previous) => ({
                                  ...previous,
                                  [exercise.id]: {
                                    weight: previous[exercise.id]?.weight ?? "",
                                    reps,
                                  },
                                }))
                              }
                              accessibilityLabel={`Reps for set ${currentSetNumber} of ${exercise.exercise_name}`}
                            />
                          </View>

                          <TouchableOpacity
                            style={[
                              styles.completeSetButton,
                              savingExerciseId === exercise.id && styles.disabledButton,
                            ]}
                            onPress={() => void handleCompleteSet(exercise)}
                            disabled={savingExerciseId !== null}
                            accessibilityRole="button"
                            accessibilityLabel={`Log set ${currentSetNumber} of ${exercise.exercise_name}`}
                          >
                            <Text style={styles.completeSetButtonText}>
                              Log Set {currentSetNumber}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </>
                  ) : (
                    <View style={styles.doneBannerRow}>
                      <Text style={styles.doneBannerText}>All target sets finished</Text>
                      <TouchableOpacity
                        style={styles.extraSetButton}
                        onPress={() => handleAddExtraSet(exercise.id)}
                        accessibilityRole="button"
                      >
                        <Text style={styles.extraSetButtonText}>+ Extra Set</Text>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })
          )}

              {/* Add Ad-hoc Exercise Button */}
              <TouchableOpacity
                style={styles.addExerciseButton}
                onPress={() => setIsAddExerciseOpen(true)}
                accessibilityRole="button"
              >
                <Text style={styles.addExerciseButtonText}>+ Add Exercise to This Workout</Text>
              </TouchableOpacity>
            </ScrollView>

            {/* Sticky Bottom Finish Action */}
            {workoutStartedAt ? (
              <View style={styles.sheetFooter}>
                <TouchableOpacity
                  style={[styles.finishButton, isSubmittingWorkout && styles.disabledButton]}
                  onPress={handlePromptFinishWorkout}
                  disabled={isSubmittingWorkout || isDiscardingWorkout}
                  accessibilityRole="button"
                >
                  <Text style={styles.finishButtonText}>
                    {isSubmittingWorkout ? "Saving Workout..." : "Finish Workout"}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        </View>
      )}

      {/* Edit / Delete Logged Set Modal */}
      <Modal
        visible={editingSet !== null}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isUpdatingSet) {
            setEditingSet(null);
          }
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.confirmModalOverlay}
        >
          <View style={styles.confirmModalCard}>
            <Text style={styles.confirmModalTitle}>
              Edit Set {editingSet ? editingSet.setIndex + 1 : ""}
            </Text>
            <Text style={styles.confirmModalMessage}>{editingSet?.exerciseName}</Text>

            <View style={styles.stepperInputsRow}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputMiniLabel}>Weight ({weightUnit})</Text>
                <TextInput
                  style={styles.stepperInput}
                  keyboardType="numeric"
                  value={editWeight}
                  onChangeText={setEditWeight}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputMiniLabel}>Reps</Text>
                <TextInput
                  style={styles.stepperInput}
                  keyboardType="numeric"
                  value={editReps}
                  onChangeText={setEditReps}
                />
              </View>
            </View>

            <View style={styles.confirmModalActions}>
              <TouchableOpacity
                style={[styles.confirmButton, styles.confirmCancelBtn]}
                onPress={() => setEditingSet(null)}
                disabled={isUpdatingSet}
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.confirmButton,
                  styles.confirmFinishBtn,
                  isUpdatingSet && styles.disabledButton,
                ]}
                onPress={() => void handleSaveEditedSet()}
                disabled={isUpdatingSet}
              >
                <Text style={styles.confirmFinishText}>
                  {isUpdatingSet ? "Saving..." : "Save"}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.deleteSetLink, isUpdatingSet && styles.disabledButton]}
              onPress={() => void handleDeleteEditedSet()}
              disabled={isUpdatingSet}
            >
              <Text style={styles.deleteSetLinkText}>Delete This Set</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add Ad-hoc Exercise Modal */}
      <Modal
        visible={isAddExerciseOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsAddExerciseOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.confirmModalOverlay}
        >
          <View style={styles.confirmModalCard}>
            <Text style={styles.confirmModalTitle}>Add Exercise</Text>
            <Text style={styles.confirmModalMessage}>
              Log an extra movement in this session without changing your saved plan.
            </Text>

            <TextInput
              style={styles.modalInput}
              placeholder="Exercise name (e.g. Cable Fly)"
              placeholderTextColor="#94a3b8"
              value={newExerciseName}
              onChangeText={setNewExerciseName}
              autoFocus
            />

            <View style={styles.stepperInputsRow}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputMiniLabel}>Sets</Text>
                <TextInput
                  style={styles.stepperInput}
                  keyboardType="number-pad"
                  value={newExerciseSets}
                  onChangeText={setNewExerciseSets}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputMiniLabel}>Min Reps</Text>
                <TextInput
                  style={styles.stepperInput}
                  keyboardType="number-pad"
                  value={newExerciseMinReps}
                  onChangeText={setNewExerciseMinReps}
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputMiniLabel}>Max Reps</Text>
                <TextInput
                  style={styles.stepperInput}
                  keyboardType="number-pad"
                  value={newExerciseMaxReps}
                  onChangeText={setNewExerciseMaxReps}
                />
              </View>
            </View>

            <View style={styles.confirmModalActions}>
              <TouchableOpacity
                style={[styles.confirmButton, styles.confirmCancelBtn]}
                onPress={() => setIsAddExerciseOpen(false)}
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.confirmButton, styles.confirmFinishBtn]}
                onPress={handleAddAdHocExercise}
              >
                <Text style={styles.confirmFinishText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Finish Workout Confirmation Modal */}
      <Modal
        visible={isFinishConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isSubmittingWorkout) {
            setIsFinishConfirmOpen(false);
          }
        }}
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.confirmModalCard}>
            <Text style={styles.confirmModalTitle}>Finish Workout?</Text>

            <Text style={styles.confirmModalMessage}>
              {totalLoggedSetsCount === 0 ? (
                "You haven't logged any sets yet. Log at least one set to save this session, or discard it below."
              ) : (
                <>
                  You have logged{" "}
                  <Text style={styles.boldText}>
                    {totalLoggedSetsCount} set{totalLoggedSetsCount === 1 ? "" : "s"}
                  </Text>
                  .
                  {remainingSetsCount > 0
                    ? ` ${remainingSetsCount} planned set${remainingSetsCount === 1 ? "" : "s"} remain unfinished.`
                    : ""}
                  {"\n\n"}
                  Finishing will stop your workout timer and save this session to your history.
                </>
              )}
            </Text>

            <View style={styles.confirmModalActions}>
              <TouchableOpacity
                style={[styles.confirmButton, styles.confirmCancelBtn]}
                onPress={() => setIsFinishConfirmOpen(false)}
                disabled={isSubmittingWorkout}
                activeOpacity={0.7}
                accessibilityRole="button"
              >
                <Text style={styles.confirmCancelText}>Keep Going</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.confirmButton,
                  styles.confirmFinishBtn,
                  (isSubmittingWorkout || totalLoggedSetsCount === 0) && styles.disabledButton,
                ]}
                onPress={() => void handleConfirmFinishWorkout()}
                disabled={isSubmittingWorkout || totalLoggedSetsCount === 0}
                activeOpacity={0.7}
                accessibilityRole="button"
              >
                <Text style={styles.confirmFinishText}>
                  {isSubmittingWorkout ? "Saving..." : "Confirm Finish"}
                </Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={[styles.discardInlineLink, isSubmittingWorkout && styles.disabledButton]}
              onPress={() => {
                setIsFinishConfirmOpen(false);
                setIsDiscardConfirmOpen(true);
              }}
              disabled={isSubmittingWorkout}
              accessibilityRole="button"
            >
              <Text style={styles.discardInlineLinkPrompt}>
                Started the wrong routine?{" "}
                <Text style={styles.discardInlineLinkText}>Discard workout</Text>
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Discard Workout Confirmation Modal */}
      <Modal
        visible={isDiscardConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!isDiscardingWorkout) {
            setIsDiscardConfirmOpen(false);
          }
        }}
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.confirmModalCard}>
            <Text style={styles.confirmModalTitle}>Discard Workout?</Text>
            <Text style={styles.confirmModalMessage}>
              This will permanently delete this in-progress session and any sets logged so far.
            </Text>
            <View style={styles.confirmModalActions}>
              <TouchableOpacity
                style={[styles.confirmButton, styles.confirmCancelBtn]}
                onPress={() => setIsDiscardConfirmOpen(false)}
                disabled={isDiscardingWorkout}
              >
                <Text style={styles.confirmCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.confirmButton,
                  styles.confirmDiscardBtn,
                  isDiscardingWorkout && styles.disabledButton,
                ]}
                onPress={() => void handleConfirmDiscardWorkout()}
                disabled={isDiscardingWorkout}
              >
                <Text style={styles.confirmFinishText}>
                  {isDiscardingWorkout ? "Discarding..." : "Discard"}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: theme.colors.accentDark,
  },
  splitContainer: {
    flex: 1,
    backgroundColor: theme.colors.accentDark,
  },
  heroStage: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 20,
    gap: 12,
    overflow: "hidden",
  },
  heroGlow: {
    position: "absolute",
    top: -40,
    right: -40,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "rgba(94, 234, 212, 0.16)",
  },
  heroTopMeta: {
    gap: 2,
  },
  heroEyebrow: {
    color: "#ccfbf1",
    fontSize: 13,
    fontWeight: "600",
  },
  heroRoutineTitle: {
    color: theme.colors.white,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  heroTimerBlock: {
    gap: 6,
  },
  heroTimerValue: {
    color: theme.colors.white,
    fontSize: 34,
    fontWeight: "900",
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"],
  },
  heroTimerUnit: {
    fontSize: 18,
    fontWeight: "700",
    color: "#ccfbf1",
  },
  heroProgressText: {
    color: "#ccfbf1",
    fontSize: 13,
    fontWeight: "600",
  },
  heroProgressTrack: {
    height: 5,
    borderRadius: theme.radii.pill,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
    overflow: "hidden",
    marginTop: 2,
  },
  heroProgressFill: {
    height: "100%",
    borderRadius: theme.radii.pill,
    backgroundColor: "#5eead4",
  },
  heroRestPill: {
    backgroundColor: "rgba(255, 255, 255, 0.14)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.22)",
    borderRadius: theme.radii.pill,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  heroRestPillActive: {
    backgroundColor: theme.colors.surface,
    borderColor: theme.colors.surface,
  },
  heroRestPillDone: {
    backgroundColor: theme.colors.successBg,
    borderColor: theme.colors.successBg,
  },
  heroRestDoneRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    paddingVertical: 2,
  },
  heroRestDoneText: {
    color: theme.colors.success,
    fontSize: 14,
    fontWeight: "800",
  },
  heroRestDismissText: {
    color: theme.colors.success,
    fontSize: 12,
    fontWeight: "700",
  },
  heroRestIdleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  heroRestActiveRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  heroRestTimeGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  heroRestIdleLabel: {
    color: theme.colors.white,
    fontSize: 13,
    fontWeight: "700",
  },
  heroRestActiveText: {
    color: theme.colors.textPrimary,
    fontSize: 15,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  heroRestPresetBtn: {
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    borderRadius: theme.radii.pill,
    paddingHorizontal: 11,
    paddingVertical: 5,
  },
  heroRestPresetText: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: "800",
  },
  heroRestAdjustBtn: {
    backgroundColor: theme.colors.surfaceMuted,
    borderRadius: theme.radii.pill,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  heroRestAdjustText: {
    color: theme.colors.textPrimary,
    fontSize: 12,
    fontWeight: "700",
  },
  heroRestSkipBtn: {
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radii.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  heroRestSkipText: {
    color: theme.colors.white,
    fontSize: 12,
    fontWeight: "800",
  },
  sheetPanel: {
    flex: 1,
    backgroundColor: theme.colors.bg,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: "hidden",
  },
  sheetHandle: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: theme.radii.pill,
    backgroundColor: "#cbd5e1",
    marginTop: 10,
    marginBottom: 8,
  },
  sheetHeader: {
    paddingHorizontal: 18,
    paddingBottom: 10,
    gap: 10,
  },
  sheetTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  sheetTitle: {
    color: theme.colors.textPrimary,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  filterPillsRow: {
    flexDirection: "row",
    gap: 8,
  },
  filterPill: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  filterPillActive: {
    backgroundColor: theme.colors.textPrimary,
    borderColor: theme.colors.textPrimary,
  },
  filterPillText: {
    color: theme.colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
  },
  filterPillTextActive: {
    color: theme.colors.white,
  },
  sheetScroll: {
    flex: 1,
  },
  sheetFooter: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    backgroundColor: theme.colors.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colors.divider,
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    backgroundColor: theme.colors.bg,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 4,
    gap: 14,
    paddingBottom: 24,
  },
  timerCard: {
    alignItems: "center",
    backgroundColor: theme.colors.surfaceTint,
    borderRadius: theme.radii.card,
    paddingVertical: 14,
    gap: 2,
    ...theme.shadows.card,
  },
  timerLabel: {
    color: theme.colors.accentDark,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  timerValue: {
    color: theme.colors.textPrimary,
    fontSize: 24,
    fontWeight: "800",
    fontVariant: ["tabular-nums"],
  },
  restTimerCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.card,
    paddingHorizontal: 16,
    paddingVertical: 12,
    ...theme.shadows.card,
  },
  restTimerActiveRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  restTimerIdleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  restTimerLabel: {
    color: "#0f766e",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.5,
  },
  restTimerValue: {
    color: "#172033",
    fontSize: 20,
    fontWeight: "900",
    fontVariant: ["tabular-nums"],
  },
  restTimerIdleLabel: {
    color: "#64748b",
    fontSize: 13,
    fontWeight: "700",
  },
  restTimerControls: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  restAdjustBtn: {
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  restAdjustBtnText: {
    color: "#334155",
    fontSize: 12,
    fontWeight: "800",
  },
  restSkipBtn: {
    backgroundColor: "#0f766e",
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  restSkipBtnText: {
    color: "#ffffff",
    fontSize: 12,
    fontWeight: "800",
  },
  restPresetBtn: {
    backgroundColor: "#f0fdfa",
    borderWidth: 1,
    borderColor: "#99f6e4",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  restPresetBtnText: {
    color: "#0f766e",
    fontSize: 12,
    fontWeight: "800",
  },
  exerciseCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radii.card,
    padding: 16,
    gap: 10,
    ...theme.shadows.card,
  },
  exerciseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
    paddingBottom: 8,
  },
  exerciseTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  exerciseName: {
    fontSize: 16,
    fontWeight: "800",
    color: "#172033",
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
  targetReps: {
    fontSize: 12,
    fontWeight: "600",
    color: "#64748b",
  },
  exerciseDetails: {
    flex: 1,
    gap: 4,
  },
  progressBadge: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0f766e",
    backgroundColor: "#f0fdfa",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  progressBadgeDone: {
    color: "#047857",
    backgroundColor: "#d1fae5",
  },
  historyChipsWrap: {
    gap: 4,
  },
  historyChipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 6,
  },
  historyChip: {
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  historyChipText: {
    fontSize: 11,
    fontWeight: "700",
    color: "#334155",
  },
  editHintText: {
    fontSize: 11,
    color: "#94a3b8",
    fontWeight: "600",
  },
  baselineRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    paddingVertical: 2,
  },
  baselineLabel: {
    fontSize: 12,
    fontWeight: "800",
    color: "#64748b",
    textTransform: "uppercase",
  },
  baselineValueHighlight: {
    fontSize: 13,
    fontWeight: "800",
    color: "#0f766e",
  },
  baselineValueMuted: {
    fontSize: 12,
    fontWeight: "600",
    color: "#94a3b8",
    fontStyle: "italic",
  },
  baselineValueError: {
    fontSize: 12,
    fontWeight: "600",
    color: "#e11d48",
  },
  stepperContainer: {
    backgroundColor: "#f8fafc",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 8,
    padding: 10,
  },
  stepperInputsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 10,
  },
  inputGroup: {
    flex: 1,
    gap: 4,
  },
  inputMiniLabel: {
    fontSize: 11,
    fontWeight: "700",
    color: "#64748b",
  },
  stepperInput: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 15,
    fontWeight: "700",
    color: "#172033",
    textAlign: "center",
  },
  modalInput: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: "600",
    color: "#172033",
  },
  completeSetButton: {
    backgroundColor: "#0f766e",
    borderRadius: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    justifyContent: "center",
    alignItems: "center",
  },
  completeSetButtonText: {
    color: "#ffffff",
    fontSize: 13,
    fontWeight: "800",
  },
  doneBannerRow: {
    backgroundColor: "#f0fdf4",
    borderWidth: 1,
    borderColor: "#bbf7d0",
    borderRadius: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  doneBannerText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#16a34a",
  },
  extraSetButton: {
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#86efac",
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  extraSetButtonText: {
    fontSize: 12,
    fontWeight: "800",
    color: "#0f766e",
  },
  addExerciseButton: {
    backgroundColor: theme.colors.surfaceTint,
    borderWidth: 1,
    borderColor: theme.colors.accentBorder,
    borderStyle: "dashed",
    borderRadius: theme.radii.pill,
    paddingVertical: 13,
    alignItems: "center",
  },
  addExerciseButtonText: {
    color: theme.colors.accentDark,
    fontSize: 14,
    fontWeight: "700",
  },
  sessionFooterActions: {
    gap: 10,
    marginTop: 4,
  },
  finishButton: {
    backgroundColor: theme.colors.accent,
    borderRadius: theme.radii.pill,
    paddingVertical: 15,
    alignItems: "center",
    ...theme.shadows.card,
  },
  finishButtonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800",
  },
  discardButton: {
    backgroundColor: "#fef2f2",
    borderWidth: 1,
    borderColor: "#fecaca",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
  },
  discardButtonText: {
    color: "#b91c1c",
    fontSize: 14,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.5,
  },
  confirmModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
  },
  confirmModalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#ffffff",
    borderRadius: 14,
    padding: 22,
    gap: 12,
    boxShadow: "0px 4px 10px rgba(0, 0, 0, 0.15)",
    elevation: 6,
  },
  confirmModalTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#172033",
    textAlign: "center",
  },
  confirmModalMessage: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
    lineHeight: 20,
  },
  boldText: {
    fontWeight: "700",
    color: "#0f766e",
  },
  confirmModalActions: {
    flexDirection: "row",
    gap: 12,
    marginTop: 4,
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmCancelBtn: {
    backgroundColor: "#f1f5f9",
    borderWidth: 1,
    borderColor: "#cbd5e1",
  },
  confirmCancelText: {
    color: "#475569",
    fontSize: 15,
    fontWeight: "700",
  },
  confirmFinishBtn: {
    backgroundColor: "#0f766e",
  },
  confirmDiscardBtn: {
    backgroundColor: "#dc2626",
  },
  confirmFinishText: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
  },
  deleteSetLink: {
    alignItems: "center",
    paddingVertical: 8,
  },
  deleteSetLinkText: {
    color: "#dc2626",
    fontSize: 14,
    fontWeight: "700",
  },
  discardInlineLink: {
    alignItems: "center",
    paddingTop: 6,
    paddingBottom: 2,
  },
  discardInlineLinkPrompt: {
    color: "#64748b",
    fontSize: 13,
    fontWeight: "600",
    textAlign: "center",
  },
  discardInlineLinkText: {
    color: "#dc2626",
    fontWeight: "800",
  },
  emptyCard: {
    width: "100%",
    maxWidth: 420,
    padding: 24,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#dbe4ee",
    borderRadius: 8,
    alignItems: "center",
    gap: 12,
  },
  emptyText: {
    color: "#64748b",
    fontSize: 14,
    textAlign: "center",
  },
  backButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: "#0f766e",
    borderRadius: 6,
  },
  backButtonText: {
    color: "#ffffff",
    fontWeight: "700",
    fontSize: 13,
  },
});
