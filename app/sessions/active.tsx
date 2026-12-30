import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  Vibration,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { AdventureRunnerBanner } from "../../components/graal/AdventureRunnerBanner";
import { OakButton } from "../../components/graal/GraalControls";
import { PixelIcon } from "../../components/graal/PixelArt";
import {
  VictoryScrollData,
  VictoryScrollModal,
} from "../../components/graal/VictoryScrollModal";
import { syncCharacterAchievements } from "../../lib/supabase/achievements";
import {
  fetchCharacter,
  updateCharacterCosmetics,
} from "../../lib/supabase/characters";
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
  fetchCharacterProgressData,
  fetchLastExercisePerformance,
  fetchOpenWorkoutSession,
  fetchWorkoutSessionById,
  PreviousExercisePerformance,
  recordWorkoutSet,
  updateWorkoutSet,
} from "../../lib/supabase/workout_sessions";
import { isTimedExercise } from "../../src/data/exercises";
import { AchievementDefinition } from "../../src/modules/rpg/achievements";
import {
  computeCharacterProgression,
  computeSessionXp,
} from "../../src/modules/rpg/progression";
import { useWeightUnitStore } from "../../src/modules/settings/useWeightUnitStore";
import { tokens } from "../../src/theme/tokens";

const SLIP_TILTS = ["-1.2deg", "1.1deg", "-0.7deg", "0.9deg"] as const;
const SLIP_PIN_OFFSETS = [0, -18, 22, -10] as const;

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
  const bodyweightLb = useWeightUnitStore((state) => state.bodyweightLb);
  const reducedMotion = useReducedMotion();
  const [victoryData, setVictoryData] = useState<VictoryScrollData | null>(null);
  const [equippedSpriteSkin, setEquippedSpriteSkin] = useState<string | null>(null);

  useEffect(() => {
    const targetId = activeCharacterId ?? characterId;
    if (!targetId) {
      return;
    }
    let active = true;
    void fetchCharacter(targetId)
      .then((charData) => {
        if (active) {
          setEquippedSpriteSkin(charData.equipped_sprite_skin ?? null);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [activeCharacterId, characterId]);
  const [focusedInputKey, setFocusedInputKey] = useState<string | null>(null);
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
  const elapsedLabel =
    heroTime.hours > 0
      ? `${heroTime.hours}h ${heroTime.minutes}m ${heroTime.seconds}s`
      : `${heroTime.minutes}m ${heroTime.seconds}s`;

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
          throw new Error("A profile ID is required to start a workout session.");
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

    const isTimed = isTimedExercise(exercise.exercise_name);
    const currentWeight = currentInputs[exercise.id]?.weight || "0";
    const currentReps = currentInputs[exercise.id]?.reps ?? String(exercise.min_reps);
    const weight = Number(currentWeight);
    const reps = Number(currentReps);
    if (!Number.isFinite(weight) || weight < 0 || !Number.isInteger(reps) || reps < 1) {
      showCrossPlatformAlert(
        "Invalid set data",
        isTimed
          ? "Enter a valid non-negative weight and positive whole-number seconds."
          : "Enter a valid non-negative weight and positive whole-number reps."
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

    const isTimed = isTimedExercise(editingSet.exerciseName);
    const weight = Number(editWeight || "0");
    const reps = Number(editReps);
    if (!Number.isFinite(weight) || weight < 0 || !Number.isInteger(reps) || reps < 1) {
      showCrossPlatformAlert(
        "Invalid set data",
        isTimed
          ? "Enter a valid non-negative weight and positive whole-number seconds."
          : "Enter a valid non-negative weight and positive whole-number reps."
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
      const isTimed = isTimedExercise(trimmed);
      showCrossPlatformAlert(
        "Invalid Targets",
        isTimed
          ? "Enter valid sets and seconds. Max seconds must be at least min seconds."
          : "Enter valid sets and reps. Max reps must be at least min reps."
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
        "The active workout session or profile is missing."
      );
      return;
    }

    isSubmittingWorkoutRef.current = true;
    setIsSubmittingWorkout(true);
    try {
      const charData = await fetchCharacter(targetCharId).catch(() => null);
      const targetDays = charData?.training_days ?? 4;
      const progressOpts = {
        bodyweightLb: bodyweightLb ?? undefined,
        unit: weightUnit,
      };
      const beforeProgress = await fetchCharacterProgressData(
        targetCharId,
        targetDays,
        progressOpts
      ).catch(() => null);

      await completeWorkoutSession(sessionId);
      setIsFinishConfirmOpen(false);

      const afterProgress = await fetchCharacterProgressData(
        targetCharId,
        targetDays,
        progressOpts
      ).catch(() => null);

      if (afterProgress) {
        const beforeProgression = computeCharacterProgression(
          beforeProgress,
          targetDays,
          weightUnit,
          bodyweightLb ?? undefined
        );
        const afterProgression = computeCharacterProgression(
          afterProgress,
          targetDays,
          weightUnit,
          bodyweightLb ?? undefined
        );
        const newlyUnlocked = await syncCharacterAchievements(
          targetCharId,
          afterProgress,
          afterProgression
        ).catch(() => []);

        const loggedExerciseCount = Object.values(loggedHistory).filter(
          (sets) => sets.length > 0
        ).length;
        const isFirstToday =
          !beforeProgress || afterProgress.xpWorkoutDays > beforeProgress.xpWorkoutDays;
        const baseSessionXp = computeSessionXp({
          validSetCount: totalLoggedSetsCount,
          isFirstWorkoutToday: isFirstToday,
        });
        const actualXpDelta = beforeProgress
          ? Math.max(0, afterProgress.earnedBaseXp - beforeProgress.earnedBaseXp)
          : baseSessionXp.totalXp;
        const extraXp = Math.max(0, actualXpDelta - baseSessionXp.totalXp);
        const prCount = Math.max(
          0,
          afterProgress.rolling8WeekPrCount - (beforeProgress?.rolling8WeekPrCount ?? 0)
        );
        const inferredPrXp = Math.min(extraXp, prCount * 100);
        const afterPrExtra = Math.max(0, extraXp - inferredPrXp);
        const streakIncreased =
          afterProgress.weeklyStreakWeeks > (beforeProgress?.weeklyStreakWeeks ?? 0);
        const inferredStreakXp = streakIncreased
          ? Math.min(afterPrExtra, 100 + 20 * Math.min(afterProgress.weeklyStreakWeeks, 10))
          : 0;
        const inferredFreshXp = Math.max(0, afterPrExtra - inferredStreakXp);

        setVictoryData({
          routineName: activeRoutineName || "Workout",
          totalSets: totalLoggedSetsCount,
          exerciseCount: Math.max(1, loggedExerciseCount),
          elapsedLabel: workoutStartedAt ? elapsedLabel : "00m 00s",
          xpBreakdown: {
            ...baseSessionXp,
            freshExerciseXp: inferredFreshXp,
            prXp: inferredPrXp,
            weeklyStreakXp: inferredStreakXp,
            totalXp: Math.max(baseSessionXp.totalXp, actualXpDelta),
          },
          previousLevel: beforeProgression.level,
          progression: afterProgression,
          newlyUnlocked,
        });
        return;
      }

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

  async function handleEquipVictoryReward(achievement: AchievementDefinition) {
    const targetCharId = activeCharacterId ?? characterId;
    if (!targetCharId || !achievement.rewardId) {
      return;
    }
    if (achievement.rewardType === "sprite_skin") {
      await updateCharacterCosmetics(targetCharId, {
        equipped_sprite_skin: achievement.rewardId,
      });
    } else if (achievement.rewardType === "scroll_skin") {
      await updateCharacterCosmetics(targetCharId, {
        equipped_scroll_skin: achievement.rewardId,
      });
    }
  }

  function handleContinueFromVictory() {
    const targetCharId = activeCharacterId ?? characterId;
    setVictoryData(null);
    if (targetCharId) {
      router.replace({
        pathname: "/characters/[id]",
        params: { id: targetCharId },
      });
    } else {
      router.back();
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
          <ActivityIndicator size="large" color={tokens.colors.semantic.gralatGold} />
          <Text style={styles.loadingText}>Loading workout...</Text>
        </View>
      ) : loadError ? (
        <View style={styles.centerContainer}>
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{loadError}</Text>
            <OakButton
              label="Go Back"
              variant="primary"
              onPress={() => router.back()}
              style={styles.emptyActionBtn}
            />
          </View>
        </View>
      ) : (
        <View style={styles.splitContainer}>
          {/* TOP: Looping Side-Scrolling Adventure Runner + Timer + Rest Timer */}
          <AdventureRunnerBanner
            routineName={activeRoutineName || "Active Workout"}
            elapsedLabel={workoutStartedAt ? elapsedLabel : "00m 00s"}
            completedSets={totalLoggedSetsCount}
            totalSets={totalPlannedSetsCount}
            restSecondsLeft={restSecondsLeft}
            restJustFinished={restJustFinished}
            equippedSpriteSkin={equippedSpriteSkin}
            onStartRest={startRestTimer}
            onAdjustRest={adjustRestTimer}
            onSkipRest={skipRestTimer}
            onDismissRestDone={() => setRestJustFinished(false)}
          />

          {/* LOWER: Dark Oak Board with Tilted Thumbtack-Pinned Parchment Slips */}
          <View style={styles.woodBoardBody}>
            {[1, 2, 3, 4, 5, 6, 7].map((plank) => (
              <View
                key={plank}
                style={[styles.woodPlankSeam, { top: plank * 86 }]}
                accessibilityElementsHidden
              />
            ))}
            <View style={styles.boardBrassRail} accessibilityElementsHidden />

            <ScrollView
              style={styles.sheetScroll}
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Board Header + Filter Tabs */}
              <View style={styles.exercisesHeader}>
                <View style={styles.headerTitleCluster}>
                  <PixelIcon name="fist" pixelSize={2} />
                  <Text style={[styles.sectionTitle, tokens.typography.crispPixelText]}>
                    Your Exercises
                  </Text>
                </View>
                <Text style={styles.boardSubtitle}>Today&apos;s Log</Text>
              </View>

              <View style={styles.filterTabsRow}>
                {(
                  [
                    { key: "all", label: `All (${exercises.length})` },
                    { key: "remaining", label: `Left (${remainingExercisesCount})` },
                    { key: "done", label: `Done (${doneExercisesCount})` },
                  ] as const
                ).map((tab) => {
                  const isActive = exerciseFilter === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      onPress={() => setExerciseFilter(tab.key)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      style={({ pressed }) => [
                        styles.filterTabBtn,
                        isActive && styles.filterTabBtnActive,
                        pressed && styles.pressedState,
                        Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterTabText,
                          tokens.typography.crispPixelText,
                          isActive && styles.filterTabTextActive,
                        ]}
                      >
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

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
                <View style={styles.slipsList}>
                  {visibleExercises.map((exercise, idx) => {
                    const isTimed = isTimedExercise(exercise.exercise_name);
                    const history = loggedHistory[exercise.id] ?? [];
                    const currentSetNumber = history.length + 1;
                    const isAllSetsCompleted = history.length >= exercise.target_sets;
                    const activeWeight =
                      currentInputs[exercise.id]?.weight ?? (isTimed ? "0" : "");
                    const activeReps =
                      currentInputs[exercise.id]?.reps ?? String(exercise.min_reps);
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

                    const tiltDeg = SLIP_TILTS[idx % SLIP_TILTS.length];
                    const pinOffset = SLIP_PIN_OFFSETS[idx % SLIP_PIN_OFFSETS.length];
                    const tearSide = idx % 2 === 0 ? "right" : "left";

                    return (
                      <View
                        key={exercise.id}
                        style={[
                          styles.questSlipWrap,
                          { transform: [{ rotate: tiltDeg }] },
                        ]}
                      >
                        {/* Pixel Thumbtack Pin */}
                        <View
                          style={[styles.thumbtackPinPos, { marginLeft: pinOffset }]}
                          accessibilityElementsHidden
                        >
                          <View style={styles.pinCastShadow} />
                          <PixelIcon name="thumbtack" pixelSize={2} />
                        </View>

                        {/* Weathered Aged-Edge Parchment Slip */}
                        <View style={styles.questSlipPaper}>
                          <View
                            style={[styles.agedEdgeBorder, { pointerEvents: "none" }]}
                            accessibilityElementsHidden
                          />
                          <View
                            style={[styles.filigreeTick, styles.filigreeTL]}
                            accessibilityElementsHidden
                          />
                          <View
                            style={[styles.filigreeTick, styles.filigreeTR]}
                            accessibilityElementsHidden
                          />
                          <View
                            style={[styles.filigreeTick, styles.filigreeBL]}
                            accessibilityElementsHidden
                          />
                          <View
                            style={[styles.filigreeTick, styles.filigreeBR]}
                            accessibilityElementsHidden
                          />
                          <View
                            style={[
                              styles.slipTearBite,
                              tearSide === "right" ? styles.tearRight : styles.tearLeft,
                            ]}
                            accessibilityElementsHidden
                          />

                          {/* Framed Exercise Title Banner */}
                          <View style={styles.slipTitleBanner}>
                            <View style={styles.exerciseTitleCluster}>
                              <Text style={styles.exerciseName} numberOfLines={2}>
                                {exercise.exercise_name}
                              </Text>
                              {exercise.isSwapped ? (
                                <View style={styles.swappedBadge}>
                                  <Text
                                    style={[
                                      styles.swappedBadgeText,
                                      tokens.typography.crispPixelText,
                                    ]}
                                  >
                                    Swapped
                                  </Text>
                                </View>
                              ) : null}
                            </View>

                            <View
                              style={[
                                styles.setBadge,
                                isAllSetsCompleted && styles.setBadgeDone,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.setBadgeText,
                                  tokens.typography.crispPixelText,
                                  isAllSetsCompleted && styles.setBadgeTextDone,
                                ]}
                              >
                                {isAllSetsCompleted
                                  ? "Done"
                                  : `Set ${currentSetNumber}/${exercise.target_sets}`}
                              </Text>
                            </View>
                          </View>

                          <Text style={styles.exerciseTarget}>
                            Target: {exercise.target_sets} sets × {exercise.min_reps}–
                            {exercise.max_reps} {isTimed ? "sec" : "reps"}
                          </Text>

                          {/* Logged Sets Chips (Tap to Edit or Delete) */}
                          {history.length > 0 ? (
                            <View style={styles.historyChipsWrap}>
                              <View style={styles.historyChipsRow}>
                                {history.map((set, index) => (
                                  <Pressable
                                    key={set.id ?? `${exercise.id}-${index}`}
                                    style={({ pressed }) => [
                                      styles.historyChip,
                                      pressed && styles.pressedState,
                                      Platform.OS === "web"
                                        ? ({ outlineStyle: "none" } as object)
                                        : null,
                                    ]}
                                    onPress={() => handleOpenEditSet(exercise, index, set)}
                                    accessibilityRole="button"
                                    accessibilityLabel={`Edit set ${index + 1} of ${exercise.exercise_name}`}
                                  >
                                    <Text style={styles.historyChipText}>
                                      #{index + 1}:{" "}
                                      {isTimed
                                        ? Number(set.weight) > 0
                                          ? `${set.weight} ${weightUnit} × ${set.reps}s`
                                          : `${set.reps}s`
                                        : `${set.weight} ${weightUnit} × ${set.reps}`}
                                    </Text>
                                  </Pressable>
                                ))}
                              </View>
                              <Text style={styles.editHintText}>
                                Tap any logged set to edit or delete
                              </Text>
                            </View>
                          ) : null}

                          {!isAllSetsCompleted ? (
                            <>
                              {/* Last Time Baseline */}
                              <View
                                style={styles.lastTimeStrip}
                                accessibilityLiveRegion="polite"
                              >
                                <Text style={styles.lastTimeLabel}>Last:</Text>
                                {baselineLoading[exercise.id] ? (
                                  <Text style={styles.baselineValueMuted}>
                                    Loading baseline...
                                  </Text>
                                ) : baselineErrors[exercise.id] ? (
                                  <Text style={styles.baselineValueError}>
                                    Baseline unavailable
                                  </Text>
                                ) : !baseline ? (
                                  <Text style={styles.baselineValueMuted}>
                                    No previous workout
                                  </Text>
                                ) : previousSet ? (
                                  <Text style={styles.lastTimeVal}>
                                    {isTimed
                                      ? previousSet.weight_used > 0
                                        ? `${previousSet.weight_used} ${weightUnit} × ${previousSet.reps_completed} sec`
                                        : `${previousSet.reps_completed} sec`
                                      : `${previousSet.weight_used} ${weightUnit} × ${previousSet.reps_completed} reps`}
                                    {baselineDate ? ` (${baselineDate})` : ""}
                                  </Text>
                                ) : (
                                  <Text style={styles.baselineValueMuted}>
                                    No prior Set {currentSetNumber}
                                  </Text>
                                )}
                              </View>

                              {/* Recessed Weight & Reps Inputs + Log Button */}
                              <View style={styles.logInputsRow}>
                                <View style={styles.inputCol}>
                                  <Text style={styles.inputFieldLabel}>
                                    Weight ({weightUnit})
                                  </Text>
                                  <View
                                    style={[
                                      styles.darkInputTrough,
                                      focusedInputKey === `${exercise.id}-weight` &&
                                        styles.darkInputTroughFocused,
                                    ]}
                                  >
                                    <TextInput
                                      style={[
                                        styles.darkTextInput,
                                        Platform.OS === "web"
                                          ? ({ outlineStyle: "none" } as object)
                                          : null,
                                      ]}
                                      placeholder="0"
                                      placeholderTextColor={tokens.colors.text.mutedOnDark}
                                      keyboardType="numeric"
                                      value={activeWeight}
                                      onFocus={() =>
                                        setFocusedInputKey(`${exercise.id}-weight`)
                                      }
                                      onBlur={() =>
                                        setFocusedInputKey((curr) =>
                                          curr === `${exercise.id}-weight` ? null : curr
                                        )
                                      }
                                      onChangeText={(weight) =>
                                        setCurrentInputs((previous) => ({
                                          ...previous,
                                          [exercise.id]: {
                                            weight,
                                            reps:
                                              previous[exercise.id]?.reps ??
                                              String(exercise.min_reps),
                                          },
                                        }))
                                      }
                                      accessibilityLabel={`Weight for set ${currentSetNumber} of ${exercise.exercise_name}`}
                                    />
                                  </View>
                                </View>

                                <View style={styles.inputCol}>
                                  <Text style={styles.inputFieldLabel}>
                                    {isTimed ? "Seconds" : "Reps"}
                                  </Text>
                                  <View
                                    style={[
                                      styles.darkInputTrough,
                                      focusedInputKey === `${exercise.id}-reps` &&
                                        styles.darkInputTroughFocused,
                                    ]}
                                  >
                                    <TextInput
                                      style={[
                                        styles.darkTextInput,
                                        Platform.OS === "web"
                                          ? ({ outlineStyle: "none" } as object)
                                          : null,
                                      ]}
                                      placeholder={String(exercise.min_reps)}
                                      placeholderTextColor={tokens.colors.text.mutedOnDark}
                                      keyboardType="numeric"
                                      value={activeReps}
                                      onFocus={() =>
                                        setFocusedInputKey(`${exercise.id}-reps`)
                                      }
                                      onBlur={() =>
                                        setFocusedInputKey((curr) =>
                                          curr === `${exercise.id}-reps` ? null : curr
                                        )
                                      }
                                      onChangeText={(reps) =>
                                        setCurrentInputs((previous) => ({
                                          ...previous,
                                          [exercise.id]: {
                                            weight: previous[exercise.id]?.weight ?? "",
                                            reps,
                                          },
                                        }))
                                      }
                                      accessibilityLabel={`${isTimed ? "Seconds" : "Reps"} for set ${currentSetNumber} of ${exercise.exercise_name}`}
                                    />
                                  </View>
                                </View>

                                <View style={styles.logBtnCol}>
                                  <OakButton
                                    label={`Log #${currentSetNumber}`}
                                    variant="primary"
                                    onPress={() => void handleCompleteSet(exercise)}
                                    disabled={savingExerciseId !== null}
                                    style={styles.logSetBtn}
                                  />
                                </View>
                              </View>
                            </>
                          ) : (
                            <View style={styles.doneBannerRow}>
                              <View style={styles.doneBannerLeft}>
                                <PixelIcon
                                  name="check"
                                  color={tokens.colors.surfaces.meadowDeep}
                                  pixelSize={1}
                                />
                                <Text style={styles.doneBannerText}>
                                  All target sets finished
                                </Text>
                              </View>
                              <Pressable
                                style={({ pressed }) => [
                                  styles.extraSetButton,
                                  pressed && styles.pressedState,
                                  Platform.OS === "web"
                                    ? ({ outlineStyle: "none" } as object)
                                    : null,
                                ]}
                                onPress={() => handleAddExtraSet(exercise.id)}
                                accessibilityRole="button"
                                accessibilityLabel={`Add extra set for ${exercise.exercise_name}`}
                              >
                                <Text
                                  style={[
                                    styles.extraSetButtonText,
                                    tokens.typography.crispPixelText,
                                  ]}
                                >
                                  + Extra Set
                                </Text>
                              </Pressable>
                            </View>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}

              {/* Add Ad-hoc Exercise Button */}
              <Pressable
                style={({ pressed }) => [
                  styles.addExerciseButton,
                  pressed && styles.pressedState,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
                onPress={() => setIsAddExerciseOpen(true)}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.addExerciseButtonText,
                    tokens.typography.crispPixelText,
                  ]}
                >
                  + Add Exercise to This Workout
                </Text>
              </Pressable>
            </ScrollView>

            {/* Sticky Bottom Finish Action */}
            {workoutStartedAt ? (
              <View style={styles.footerDock}>
                <OakButton
                  label={isSubmittingWorkout ? "Saving Workout..." : "Finish Workout"}
                  variant="primary"
                  onPress={handlePromptFinishWorkout}
                  disabled={isSubmittingWorkout || isDiscardingWorkout}
                  leftIcon={<PixelIcon name="check" pixelSize={2} />}
                  style={styles.finishBtn}
                />
              </View>
            ) : null}
          </View>
        </View>
      )}

      {/* Edit / Delete Logged Set Modal */}
      <Modal
        visible={editingSet !== null}
        transparent
        animationType={reducedMotion ? "none" : "fade"}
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
            <Text style={[styles.confirmModalTitle, tokens.typography.crispPixelText]}>
              Edit Set {editingSet ? editingSet.setIndex + 1 : ""}
            </Text>
            <Text style={styles.confirmModalMessage}>{editingSet?.exerciseName}</Text>

            <View style={styles.logInputsRow}>
              <View style={styles.inputCol}>
                <Text style={styles.inputFieldLabel}>Weight ({weightUnit})</Text>
                <View style={styles.darkInputTrough}>
                  <TextInput
                    style={[
                      styles.darkTextInput,
                      Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                    ]}
                    keyboardType="numeric"
                    value={editWeight}
                    onChangeText={setEditWeight}
                  />
                </View>
              </View>
              <View style={styles.inputCol}>
                <Text style={styles.inputFieldLabel}>
                  {editingSet && isTimedExercise(editingSet.exerciseName) ? "Seconds" : "Reps"}
                </Text>
                <View style={styles.darkInputTrough}>
                  <TextInput
                    style={[
                      styles.darkTextInput,
                      Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                    ]}
                    keyboardType="numeric"
                    value={editReps}
                    onChangeText={setEditReps}
                  />
                </View>
              </View>
            </View>

            <View style={styles.confirmModalActions}>
              <OakButton
                label="Cancel"
                variant="secondary"
                onPress={() => setEditingSet(null)}
                disabled={isUpdatingSet}
                style={styles.modalActionFlex}
              />
              <OakButton
                label={isUpdatingSet ? "Saving..." : "Save"}
                variant="primary"
                onPress={() => void handleSaveEditedSet()}
                disabled={isUpdatingSet}
                style={styles.modalActionFlex}
              />
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.deleteSetLink,
                pressed && styles.pressedState,
                isUpdatingSet && styles.disabledButton,
              ]}
              onPress={() => void handleDeleteEditedSet()}
              disabled={isUpdatingSet}
              accessibilityRole="button"
            >
              <Text style={styles.deleteSetLinkText}>Delete This Set</Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add Ad-hoc Exercise Modal */}
      <Modal
        visible={isAddExerciseOpen}
        transparent
        animationType={reducedMotion ? "none" : "fade"}
        onRequestClose={() => setIsAddExerciseOpen(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={styles.confirmModalOverlay}
        >
          <View style={styles.confirmModalCard}>
            <Text style={[styles.confirmModalTitle, tokens.typography.crispPixelText]}>
              Add Exercise
            </Text>
            <Text style={styles.confirmModalMessage}>
              Log an extra movement in this session without changing your saved plan.
            </Text>

            <View style={styles.darkInputTrough}>
              <TextInput
                style={[
                  styles.darkTextInputLeft,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
                placeholder="Exercise name (e.g. Cable Fly)"
                placeholderTextColor={tokens.colors.text.mutedOnDark}
                value={newExerciseName}
                onChangeText={setNewExerciseName}
                autoFocus
              />
            </View>

            <View style={styles.logInputsRow}>
              <View style={styles.inputCol}>
                <Text style={styles.inputFieldLabel}>Sets</Text>
                <View style={styles.darkInputTrough}>
                  <TextInput
                    style={[
                      styles.darkTextInput,
                      Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                    ]}
                    keyboardType="number-pad"
                    value={newExerciseSets}
                    onChangeText={setNewExerciseSets}
                  />
                </View>
              </View>
              <View style={styles.inputCol}>
                <Text style={styles.inputFieldLabel}>
                  {isTimedExercise(newExerciseName) ? "Min Sec" : "Min Reps"}
                </Text>
                <View style={styles.darkInputTrough}>
                  <TextInput
                    style={[
                      styles.darkTextInput,
                      Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                    ]}
                    keyboardType="number-pad"
                    value={newExerciseMinReps}
                    onChangeText={setNewExerciseMinReps}
                  />
                </View>
              </View>
              <View style={styles.inputCol}>
                <Text style={styles.inputFieldLabel}>
                  {isTimedExercise(newExerciseName) ? "Max Sec" : "Max Reps"}
                </Text>
                <View style={styles.darkInputTrough}>
                  <TextInput
                    style={[
                      styles.darkTextInput,
                      Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                    ]}
                    keyboardType="number-pad"
                    value={newExerciseMaxReps}
                    onChangeText={setNewExerciseMaxReps}
                  />
                </View>
              </View>
            </View>

            <View style={styles.confirmModalActions}>
              <OakButton
                label="Cancel"
                variant="secondary"
                onPress={() => setIsAddExerciseOpen(false)}
                style={styles.modalActionFlex}
              />
              <OakButton
                label="Add"
                variant="primary"
                onPress={handleAddAdHocExercise}
                style={styles.modalActionFlex}
              />
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Finish Workout Confirmation Modal */}
      <Modal
        visible={isFinishConfirmOpen}
        transparent
        animationType={reducedMotion ? "none" : "fade"}
        onRequestClose={() => {
          if (!isSubmittingWorkout) {
            setIsFinishConfirmOpen(false);
          }
        }}
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.confirmModalCard}>
            <Text style={[styles.confirmModalTitle, tokens.typography.crispPixelText]}>
              Finish Workout?
            </Text>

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
              <OakButton
                label="Keep Going"
                variant="secondary"
                onPress={() => setIsFinishConfirmOpen(false)}
                disabled={isSubmittingWorkout}
                style={styles.modalActionFlex}
              />
              <OakButton
                label={isSubmittingWorkout ? "Saving..." : "Confirm Finish"}
                variant="primary"
                onPress={() => void handleConfirmFinishWorkout()}
                disabled={isSubmittingWorkout || totalLoggedSetsCount === 0}
                style={styles.modalActionFlex}
              />
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.discardInlineLink,
                pressed && styles.pressedState,
                isSubmittingWorkout && styles.disabledButton,
              ]}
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
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Discard Workout Confirmation Modal */}
      <Modal
        visible={isDiscardConfirmOpen}
        transparent
        animationType={reducedMotion ? "none" : "fade"}
        onRequestClose={() => {
          if (!isDiscardingWorkout) {
            setIsDiscardConfirmOpen(false);
          }
        }}
      >
        <View style={styles.confirmModalOverlay}>
          <View style={styles.confirmModalCard}>
            <Text style={[styles.confirmModalTitle, tokens.typography.crispPixelText]}>
              Discard Workout?
            </Text>
            <Text style={styles.confirmModalMessage}>
              This will permanently delete this in-progress session and any sets logged so far.
            </Text>
            <View style={styles.confirmModalActions}>
              <OakButton
                label="Cancel"
                variant="secondary"
                onPress={() => setIsDiscardConfirmOpen(false)}
                disabled={isDiscardingWorkout}
                style={styles.modalActionFlex}
              />
              <OakButton
                label={isDiscardingWorkout ? "Discarding..." : "Discard"}
                variant="destructive"
                onPress={() => void handleConfirmDiscardWorkout()}
                disabled={isDiscardingWorkout}
                style={styles.modalActionFlex}
              />
            </View>
          </View>
        </View>
      </Modal>
      {/* Post-Workout Victory Scroll Modal */}
      <VictoryScrollModal
        visible={victoryData !== null}
        data={victoryData}
        onEquipReward={handleEquipVictoryReward}
        onContinue={handleContinueFromVictory}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  splitContainer: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  centerContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: tokens.spacing.lg,
    backgroundColor: tokens.colors.hardware.trimShadow,
    gap: tokens.spacing.sm,
  },
  loadingText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.onDark,
  },

  /* Dark Oak Board Surface */
  woodBoardBody: {
    flex: 1,
    position: "relative",
    backgroundColor: tokens.colors.hardware.trimShadow,
    overflow: "hidden",
  },
  woodPlankSeam: {
    position: "absolute",
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    opacity: 0.45,
  },
  boardBrassRail: {
    height: 4,
    backgroundColor: tokens.colors.surfaces.oakBase,
    borderBottomWidth: 2,
    borderBottomColor: tokens.colors.hardware.pixelInk,
  },
  sheetScroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: tokens.spacing.md,
    paddingTop: tokens.spacing.md,
    paddingBottom: tokens.spacing.xl,
    gap: tokens.spacing.sm + 4,
  },
  exercisesHeader: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
  },
  headerTitleCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  sectionTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    ...tokens.typography.textShadows.onDark,
  },
  boardSubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnDark,
  },
  filterTabsRow: {
    flexDirection: "row",
    gap: tokens.spacing.xs + 2,
  },
  filterTabBtn: {
    flex: 1,
    minHeight: 44,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 6,
  },
  filterTabBtnActive: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  filterTabText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnDark,
  },
  filterTabTextActive: {
    color: tokens.colors.text.gralatGold,
  },
  pressedState: {
    opacity: 0.82,
  },

  /* Pinned Tilted Parchment Slips */
  slipsList: {
    gap: tokens.spacing.md + 4,
    paddingTop: 6,
    paddingHorizontal: 4,
  },
  questSlipWrap: {
    position: "relative",
    paddingTop: 8,
  },
  thumbtackPinPos: {
    position: "absolute",
    top: -4,
    alignSelf: "center",
    alignItems: "center",
    zIndex: 12,
  },
  pinCastShadow: {
    position: "absolute",
    top: 12,
    left: 4,
    width: 14,
    height: 6,
    backgroundColor: tokens.colors.hardware.pixelInk,
    opacity: 0.45,
  },
  questSlipPaper: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingTop: tokens.spacing.md,
    paddingBottom: tokens.spacing.sm + 4,
    paddingHorizontal: tokens.spacing.sm + 6,
    gap: tokens.spacing.xs + 3,
    ...tokens.elevation.raised1,
  },
  agedEdgeBorder: {
    position: "absolute",
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderWidth: 2,
    borderColor: tokens.colors.surfaces.oakBase,
    opacity: 0.5,
  },
  filigreeTick: {
    position: "absolute",
    width: 8,
    height: 8,
    borderColor: tokens.colors.surfaces.oakDark,
  },
  filigreeTL: { top: 5, left: 5, borderTopWidth: 2, borderLeftWidth: 2 },
  filigreeTR: { top: 5, right: 5, borderTopWidth: 2, borderRightWidth: 2 },
  filigreeBL: { bottom: 5, left: 5, borderBottomWidth: 2, borderLeftWidth: 2 },
  filigreeBR: { bottom: 5, right: 5, borderBottomWidth: 2, borderRightWidth: 2 },
  slipTearBite: {
    position: "absolute",
    top: 52,
    width: 6,
    height: 10,
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderColor: tokens.colors.hardware.pixelInk,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    zIndex: 4,
  },
  tearRight: {
    right: -2,
    borderLeftWidth: 2,
  },
  tearLeft: {
    left: -2,
    borderRightWidth: 2,
  },
  slipTitleBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.oakDark,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 5,
  },
  exerciseTitleCluster: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
  },
  exerciseName: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  swappedBadge: {
    backgroundColor: tokens.colors.surfaces.oakLight,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.oakDark,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  swappedBadgeText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 8,
    lineHeight: 10,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  setBadge: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.semantic.gralatGold,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  setBadgeDone: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderColor: tokens.colors.semantic.gralatGreenLight,
  },
  setBadgeText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  setBadgeTextDone: {
    color: tokens.colors.text.onDark,
  },
  exerciseTarget: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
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
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.oakDark,
    paddingHorizontal: 8,
    paddingVertical: 5,
    minHeight: 32,
    justifyContent: "center",
  },
  historyChipText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  editHintText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  lastTimeStrip: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 6,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.cobbleDark,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 4,
  },
  lastTimeLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnLight,
  },
  lastTimeVal: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
    color: tokens.colors.surfaces.meadowDeep,
  },
  baselineValueMuted: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  baselineValueError: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "700",
    color: tokens.colors.rarity.redShade,
  },
  logInputsRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: tokens.spacing.xs + 2,
  },
  inputCol: {
    flex: 1,
    gap: 3,
  },
  inputFieldLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 11,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnLight,
  },
  darkInputTrough: {
    height: 48,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    justifyContent: "center",
    paddingHorizontal: tokens.spacing.sm,
  },
  darkInputTroughFocused: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  darkTextInput: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    textAlign: "center",
  },
  darkTextInputLeft: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  logBtnCol: {
    minWidth: 92,
  },
  logSetBtn: {
    minHeight: 48,
  },
  doneBannerRow: {
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.meadowDeep,
    paddingVertical: 8,
    paddingHorizontal: tokens.spacing.sm,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  doneBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    flex: 1,
  },
  doneBannerText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
    color: tokens.colors.surfaces.meadowDeep,
  },
  extraSetButton: {
    minHeight: 38,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.semantic.gralatGold,
    paddingHorizontal: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  extraSetButtonText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    lineHeight: 11,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  addExerciseButton: {
    minHeight: 48,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.surfaces.oakBase,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: tokens.spacing.md,
    marginTop: 4,
  },
  addExerciseButtonText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  footerDock: {
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.surfaces.oakBase,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.sm + 2,
  },
  finishBtn: {
    width: "100%",
  },
  disabledButton: {
    opacity: 0.5,
  },

  /* Graal-Classic Parchment Modals */
  confirmModalOverlay: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.modalScrim,
    justifyContent: "center",
    alignItems: "center",
    padding: tokens.spacing.lg,
  },
  confirmModalCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.lg,
    gap: tokens.spacing.sm + 4,
    ...tokens.elevation.raised1,
  },
  confirmModalTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    textAlign: "center",
  },
  confirmModalMessage: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    color: tokens.colors.text.mutedOnLight,
    textAlign: "center",
    lineHeight: 20,
  },
  boldText: {
    fontWeight: "700",
    color: tokens.colors.surfaces.meadowDeep,
  },
  confirmModalActions: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
    marginTop: 4,
  },
  modalActionFlex: {
    flex: 1,
  },
  deleteSetLink: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
  },
  deleteSetLinkText: {
    fontFamily: tokens.typography.fonts.body,
    color: tokens.colors.rarity.redShade,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "700",
  },
  discardInlineLink: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 44,
    paddingTop: 4,
  },
  discardInlineLinkPrompt: {
    fontFamily: tokens.typography.fonts.body,
    color: tokens.colors.text.mutedOnLight,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    textAlign: "center",
  },
  discardInlineLinkText: {
    color: tokens.colors.rarity.redShade,
    fontWeight: "700",
  },
  emptyCard: {
    width: "100%",
    maxWidth: 420,
    padding: tokens.spacing.lg,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    gap: tokens.spacing.md,
  },
  emptyText: {
    fontFamily: tokens.typography.fonts.body,
    color: tokens.colors.text.onLight,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    fontWeight: "600",
    textAlign: "center",
  },
  emptyActionBtn: {
    minWidth: 140,
  },
});
