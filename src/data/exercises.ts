export type MuscleGroup =
  | "Chest"
  | "Back"
  | "Shoulders"
  | "Legs"
  | "Arms"
  | "Core";

export type EquipmentType =
  | "Barbell"
  | "Dumbbell"
  | "Cable"
  | "Machine"
  | "Bodyweight";

export type ExerciseTrackingMode = "reps" | "seconds";

export type LiftPattern = "squat" | "hinge" | "push" | "ohp" | "pull" | "accessory";

export interface ResolvedExerciseMeta {
  equipment: EquipmentType;
  pattern: LiftPattern;
  isBodyweight: boolean;
  isMachine: boolean;
  isTimed: boolean;
  catalogItem: ExerciseLibraryItem | null;
}

export interface ExerciseLibraryItem {
  id: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: EquipmentType;
  trackingMode: ExerciseTrackingMode;
  defaultSets: number;
  defaultMinReps: number;
  defaultMaxReps: number;
}

export const MUSCLE_GROUPS: MuscleGroup[] = [
  "Chest",
  "Back",
  "Shoulders",
  "Legs",
  "Arms",
  "Core",
];

export interface SetRepPreset {
  label: string;
  tag: string;
  sets: number;
  minReps: number;
  maxReps: number;
}

export const SET_REP_PRESETS: SetRepPreset[] = [
  { label: "3 × 8–12", tag: "Muscle Growth", sets: 3, minReps: 8, maxReps: 12 },
  { label: "4 × 6–8", tag: "Strength", sets: 4, minReps: 6, maxReps: 8 },
  { label: "3 × 12–15", tag: "High Reps", sets: 3, minReps: 12, maxReps: 15 },
  { label: "4 × 8–10", tag: "Main Lift", sets: 4, minReps: 8, maxReps: 10 },
];

type CompactExerciseTuple = [
  name: string,
  muscleGroup: MuscleGroup,
  equipment: EquipmentType,
  sets?: number,
  minReps?: number,
  maxReps?: number,
  trackingMode?: ExerciseTrackingMode,
];

const RAW_EXERCISES: CompactExerciseTuple[] = [
  // Chest
  ["Barbell Bench Press", "Chest", "Barbell", 4, 6, 8],
  ["Incline Barbell Bench Press", "Chest", "Barbell", 3, 6, 10],
  ["Decline Barbell Bench Press", "Chest", "Barbell", 3, 8, 10],
  ["Dumbbell Bench Press", "Chest", "Dumbbell", 3, 8, 12],
  ["Incline Dumbbell Press", "Chest", "Dumbbell", 3, 8, 12],
  ["Dumbbell Chest Fly", "Chest", "Dumbbell", 3, 10, 15],
  ["Incline Dumbbell Fly", "Chest", "Dumbbell", 3, 10, 15],
  ["Machine Chest Press", "Chest", "Machine", 3, 8, 12],
  ["Incline Machine Chest Press", "Chest", "Machine", 3, 8, 12],
  ["Pec Deck Machine Fly", "Chest", "Machine", 3, 12, 15],
  ["Cable Chest Fly", "Chest", "Cable", 3, 12, 15],
  ["Low-to-High Cable Fly", "Chest", "Cable", 3, 12, 15],
  ["High-to-Low Cable Fly", "Chest", "Cable", 3, 12, 15],
  ["Weighted Chest Dip", "Chest", "Bodyweight", 3, 8, 12],
  ["Push-Up", "Chest", "Bodyweight", 3, 12, 20],
  ["Smith Machine Incline Press", "Chest", "Machine", 3, 8, 12],

  // Back
  ["Conventional Deadlift", "Back", "Barbell", 3, 5, 6],
  ["Barbell Bent-Over Row", "Back", "Barbell", 4, 6, 10],
  ["Pendlay Row", "Back", "Barbell", 3, 6, 8],
  ["T-Bar Row", "Back", "Machine", 3, 8, 12],
  ["Chest-Supported Row", "Back", "Machine", 3, 8, 12],
  ["Seated Cable Row", "Back", "Cable", 3, 10, 12],
  ["Wide-Grip Lat Pulldown", "Back", "Cable", 3, 8, 12],
  ["Neutral-Grip Lat Pulldown", "Back", "Cable", 3, 8, 12],
  ["Single-Arm Cable Pulldown", "Back", "Cable", 3, 10, 12],
  ["Straight-Arm Cable Pulldown", "Back", "Cable", 3, 12, 15],
  ["Pull-Up", "Back", "Bodyweight", 3, 6, 10],
  ["Weighted Pull-Up", "Back", "Bodyweight", 3, 5, 8],
  ["Chin-Up", "Back", "Bodyweight", 3, 6, 10],
  ["Assisted Pull-Up", "Back", "Machine", 3, 8, 12],
  ["Single-Arm Dumbbell Row", "Back", "Dumbbell", 3, 8, 12],
  ["Chest-Supported Dumbbell Row", "Back", "Dumbbell", 3, 10, 12],
  ["Dumbbell Pullover", "Back", "Dumbbell", 3, 10, 15],
  ["Machine High Row", "Back", "Machine", 3, 8, 12],
  ["Barbell Shrug", "Back", "Barbell", 3, 10, 15],
  ["Dumbbell Shrug", "Back", "Dumbbell", 3, 12, 15],
  ["Back Extension", "Back", "Bodyweight", 3, 12, 15],

  // Shoulders
  ["Barbell Overhead Press", "Shoulders", "Barbell", 4, 6, 8],
  ["Seated Dumbbell Shoulder Press", "Shoulders", "Dumbbell", 3, 8, 12],
  ["Arnold Press", "Shoulders", "Dumbbell", 3, 8, 12],
  ["Machine Shoulder Press", "Shoulders", "Machine", 3, 8, 12],
  ["Dumbbell Lateral Raise", "Shoulders", "Dumbbell", 3, 12, 15],
  ["Cable Lateral Raise", "Shoulders", "Cable", 3, 12, 15],
  ["Machine Lateral Raise", "Shoulders", "Machine", 3, 12, 15],
  ["Face Pull", "Shoulders", "Cable", 3, 12, 15],
  ["Reverse Pec Deck", "Shoulders", "Machine", 3, 12, 15],
  ["Rear Delt Dumbbell Fly", "Shoulders", "Dumbbell", 3, 12, 15],
  ["Cable Rear Delt Fly", "Shoulders", "Cable", 3, 12, 15],
  ["Dumbbell Front Raise", "Shoulders", "Dumbbell", 3, 12, 15],
  ["Cable Upright Row", "Shoulders", "Cable", 3, 10, 15],
  ["EZ-Bar Upright Row", "Shoulders", "Barbell", 3, 10, 12],

  // Legs
  ["Barbell Back Squat", "Legs", "Barbell", 4, 6, 8],
  ["Front Squat", "Legs", "Barbell", 3, 6, 8],
  ["Hack Squat", "Legs", "Machine", 3, 8, 12],
  ["Smith Machine Squat", "Legs", "Machine", 3, 8, 12],
  ["Leg Press", "Legs", "Machine", 3, 8, 12],
  ["Bulgarian Split Squat", "Legs", "Dumbbell", 3, 8, 12],
  ["Goblet Squat", "Legs", "Dumbbell", 3, 10, 12],
  ["Walking Dumbbell Lunge", "Legs", "Dumbbell", 3, 10, 12],
  ["Romanian Deadlift (RDL)", "Legs", "Barbell", 3, 6, 10],
  ["Dumbbell Romanian Deadlift", "Legs", "Dumbbell", 3, 8, 12],
  ["Stiff-Leg Deadlift", "Legs", "Barbell", 3, 8, 10],
  ["Barbell Hip Thrust", "Legs", "Barbell", 3, 8, 12],
  ["Machine Hip Thrust", "Legs", "Machine", 3, 8, 12],
  ["Leg Extension", "Legs", "Machine", 3, 10, 15],
  ["Seated Leg Curl", "Legs", "Machine", 3, 10, 15],
  ["Lying Leg Curl", "Legs", "Machine", 3, 10, 15],
  ["Hip Adduction Machine", "Legs", "Machine", 3, 12, 15],
  ["Hip Abduction Machine", "Legs", "Machine", 3, 12, 15],
  ["Standing Calf Raise", "Legs", "Machine", 4, 10, 15],
  ["Seated Calf Raise", "Legs", "Machine", 4, 12, 15],
  ["Leg Press Calf Raise", "Legs", "Machine", 4, 12, 15],
  ["Cable Pull-Through", "Legs", "Cable", 3, 12, 15],

  // Arms
  ["Barbell Curl", "Arms", "Barbell", 3, 8, 12],
  ["EZ-Bar Curl", "Arms", "Barbell", 3, 8, 12],
  ["EZ-Bar Preacher Curl", "Arms", "Barbell", 3, 8, 12],
  ["Machine Preacher Curl", "Arms", "Machine", 3, 10, 12],
  ["Dumbbell Bicep Curl", "Arms", "Dumbbell", 3, 10, 12],
  ["Incline Dumbbell Curl", "Arms", "Dumbbell", 3, 10, 12],
  ["Hammer Curl", "Arms", "Dumbbell", 3, 10, 12],
  ["Concentration Curl", "Arms", "Dumbbell", 3, 10, 12],
  ["Cable Bicep Curl", "Arms", "Cable", 3, 10, 15],
  ["Bayesian Cable Curl", "Arms", "Cable", 3, 10, 15],
  ["Rope Hammer Curl", "Arms", "Cable", 3, 10, 15],
  ["Tricep Rope Pushdown", "Arms", "Cable", 3, 10, 15],
  ["Straight-Bar Tricep Pushdown", "Arms", "Cable", 3, 10, 15],
  ["Overhead Cable Tricep Extension", "Arms", "Cable", 3, 10, 15],
  ["Single-Arm Cable Tricep Extension", "Arms", "Cable", 3, 12, 15],
  ["EZ-Bar Skull Crusher", "Arms", "Barbell", 3, 8, 12],
  ["Dumbbell Overhead Tricep Extension", "Arms", "Dumbbell", 3, 10, 12],
  ["Close-Grip Bench Press", "Arms", "Barbell", 3, 6, 10],
  ["Dip Machine", "Arms", "Machine", 3, 8, 12],
  ["Wrist Curl", "Arms", "Dumbbell", 3, 15, 20],
  ["Reverse EZ-Bar Curl", "Arms", "Barbell", 3, 12, 15],

  // Core
  ["Cable Crunch", "Core", "Cable", 3, 12, 15],
  ["Hanging Leg Raise", "Core", "Bodyweight", 3, 10, 15],
  ["Captain's Chair Knee Raise", "Core", "Bodyweight", 3, 12, 15],
  ["Ab Wheel Rollout", "Core", "Bodyweight", 3, 8, 12],
  ["Decline Sit-Up", "Core", "Bodyweight", 3, 12, 20],
  ["Plank", "Core", "Bodyweight", 3, 45, 60, "seconds"],
  ["Side Plank", "Core", "Bodyweight", 3, 30, 45, "seconds"],
  ["Hollow Body Hold", "Core", "Bodyweight", 3, 30, 45, "seconds"],
  ["Wall Sit", "Legs", "Bodyweight", 3, 45, 60, "seconds"],
  ["Dead Hang", "Back", "Bodyweight", 3, 30, 60, "seconds"],
  ["Pallof Press", "Core", "Cable", 3, 10, 12],
  ["Cable Woodchopper", "Core", "Cable", 3, 12, 15],
  ["Machine Ab Crunch", "Core", "Machine", 3, 12, 15],
  ["Russian Twist", "Core", "Bodyweight", 3, 16, 24],
];

export const EXERCISE_LIBRARY: ExerciseLibraryItem[] = RAW_EXERCISES.map(
  (
    [
      name,
      muscleGroup,
      equipment,
      sets = 3,
      minReps = 8,
      maxReps = 12,
      trackingMode = "reps",
    ],
    index
  ) => ({
    id: `ex-${index + 1}`,
    name,
    muscleGroup,
    equipment,
    trackingMode,
    defaultSets: sets,
    defaultMinReps: minReps,
    defaultMaxReps: maxReps,
  })
);

function normalizeExerciseKey(name?: string | null): string {
  return (name ?? "").trim().toLowerCase().replace(/\s+/g, " ");
}

export const EXERCISE_BY_NAME: Map<string, ExerciseLibraryItem> = new Map(
  EXERCISE_LIBRARY.map((item) => [normalizeExerciseKey(item.name), item])
);

const TIMED_EXERCISE_REGEX =
  /\b(plank|side plank|wall sit|dead hang|hollow hold|hollow body hold|l-sit|isometric hold|static hold|farmer'?s? walk|suitcase carry)\b/i;

const CUSTOM_BODYWEIGHT_REGEX =
  /\b(push-?up|pull-?up|chin-?up|dip|plank|wall sit|dead hang|hollow|l-sit|sit-?up|crunch|leg raise|knee raise|ab wheel|russian twist|back extension|bodyweight)\b/i;

const CUSTOM_MACHINE_REGEX =
  /\b(machine|leg press|hack squat|smith|pec deck|leg extension|leg curl|hip adduction|hip abduction|calf raise|assisted)\b/i;

function classifyPatternFromName(normalizedName: string): LiftPattern {
  if (!normalizedName) {
    return "accessory";
  }
  if (/calf raise|leg extension|leg curl|shrug|curl|pushdown|extension|fly|lateral raise|face pull|crunch|plank|hang|twist|sit-up|rollout/.test(normalizedName)) {
    return "accessory";
  }
  if (/squat|leg press|hack squat|split squat|lunge/.test(normalizedName)) {
    return "squat";
  }
  if (/deadlift|rdl|hip thrust|good morning|pull-through/.test(normalizedName)) {
    return "hinge";
  }
  if (/overhead press|shoulder press|military press|arnold press|\bohp\b/.test(normalizedName)) {
    return "ohp";
  }
  if (/bench|chest press|dip|incline press|push-?up/.test(normalizedName)) {
    return "push";
  }
  if (/pull-?up|chin-?up|pulldown|\brow\b|rows\b/.test(normalizedName)) {
    return "pull";
  }
  return "accessory";
}

const RESOLVED_EXERCISE_CACHE = new Map<string, ResolvedExerciseMeta>();

export function resolveExercise(exerciseName?: string | null): ResolvedExerciseMeta {
  const key = normalizeExerciseKey(exerciseName);
  const cached = RESOLVED_EXERCISE_CACHE.get(key);
  if (cached) {
    return cached;
  }

  const catalogItem = key ? (EXERCISE_BY_NAME.get(key) ?? null) : null;
  let equipment: EquipmentType;
  let isTimed: boolean;

  if (catalogItem) {
    equipment = catalogItem.equipment;
    isTimed = catalogItem.trackingMode === "seconds";
  } else {
    isTimed = Boolean(key) && TIMED_EXERCISE_REGEX.test(key);
    if (isTimed || (Boolean(key) && CUSTOM_BODYWEIGHT_REGEX.test(key) && !CUSTOM_MACHINE_REGEX.test(key))) {
      equipment = "Bodyweight";
    } else if (Boolean(key) && CUSTOM_MACHINE_REGEX.test(key)) {
      equipment = "Machine";
    } else {
      equipment = "Barbell";
    }
  }

  const resolved: ResolvedExerciseMeta = {
    equipment,
    pattern: classifyPatternFromName(key),
    isBodyweight: equipment === "Bodyweight",
    isMachine: equipment === "Machine",
    isTimed,
    catalogItem,
  };

  RESOLVED_EXERCISE_CACHE.set(key, resolved);
  return resolved;
}

export function isTimedExercise(exerciseName?: string | null): boolean {
  return resolveExercise(exerciseName).isTimed;
}

export function formatExerciseRange(
  min: number,
  max: number,
  exerciseName?: string | null
): string {
  const suffix = isTimedExercise(exerciseName) ? "s" : "";
  return `${min}–${max}${suffix}`;
}

export function formatLoggedSetCompact(
  weight: number,
  count: number,
  exerciseName?: string | null
): string {
  if (isTimedExercise(exerciseName)) {
    return weight > 0 ? `${weight}×${count}s` : `${count}s`;
  }
  return `${weight}×${count}`;
}

export function filterExerciseLibrary(
  query: string,
  muscleGroup: MuscleGroup | "All"
): ExerciseLibraryItem[] {
  const q = query.trim().toLowerCase();
  return EXERCISE_LIBRARY.filter((item) => {
    if (muscleGroup !== "All" && item.muscleGroup !== muscleGroup) {
      return false;
    }
    if (!q) {
      return true;
    }
    return (
      item.name.toLowerCase().includes(q) ||
      item.muscleGroup.toLowerCase().includes(q) ||
      item.equipment.toLowerCase().includes(q)
    );
  });
}
