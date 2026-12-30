export interface TemplateExercise {
  exercise_name: string;
  target_sets: number;
  min_reps: number;
  max_reps: number;
}

export interface TemplateRoutine {
  key: string;
  name: string;
  description: string;
  exercises: TemplateExercise[];
}

export interface WorkoutSplitTemplate {
  id: string;
  name: string;
  shortTag: string;
  daysPerWeek: number;
  description: string;
  routines: TemplateRoutine[];
  /** Day index 0=Sun .. 6=Sat mapped to routine key (or null for rest) */
  schedule: Record<number, string | null>;
}

export const WORKOUT_SPLIT_TEMPLATES: WorkoutSplitTemplate[] = [
  {
    id: "beginner-2d",
    name: "Beginner 2-Day Starter",
    shortTag: "2 days/wk",
    daysPerWeek: 2,
    description: "Easy-to-follow full-body workouts on Tue and Fri. Great for getting started.",
    routines: [
      {
        key: "beg-a",
        name: "Full Body A",
        description: "Legs, chest, back, and core basics",
        exercises: [
          { exercise_name: "Goblet Squat", target_sets: 3, min_reps: 10, max_reps: 12 },
          { exercise_name: "Machine Chest Press", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Seated Cable Row", target_sets: 3, min_reps: 10, max_reps: 12 },
          { exercise_name: "Dumbbell Lateral Raise", target_sets: 3, min_reps: 12, max_reps: 15 },
          { exercise_name: "Plank", target_sets: 3, min_reps: 30, max_reps: 45 },
        ],
      },
      {
        key: "beg-b",
        name: "Full Body B",
        description: "Lower body, shoulders, upper back, and arms",
        exercises: [
          { exercise_name: "Leg Press", target_sets: 3, min_reps: 10, max_reps: 12 },
          { exercise_name: "Machine Shoulder Press", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Wide-Grip Lat Pulldown", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Dumbbell Bicep Curl", target_sets: 3, min_reps: 10, max_reps: 12 },
          { exercise_name: "Tricep Rope Pushdown", target_sets: 3, min_reps: 10, max_reps: 15 },
        ],
      },
    ],
    schedule: { 0: null, 1: null, 2: "beg-a", 3: null, 4: null, 5: "beg-b", 6: null },
  },
  {
    id: "home-bodyweight-3d",
    name: "Home Bodyweight 3-Day",
    shortTag: "3 days/wk",
    daysPerWeek: 3,
    description: "No gym required. Bodyweight workouts on Mon, Wed, and Fri.",
    routines: [
      {
        key: "home-a",
        name: "Home Full Body",
        description: "Push-ups, lunges, pull-ups, and core",
        exercises: [
          { exercise_name: "Push-Up", target_sets: 3, min_reps: 10, max_reps: 20 },
          { exercise_name: "Walking Dumbbell Lunge", target_sets: 3, min_reps: 10, max_reps: 12 },
          { exercise_name: "Pull-Up", target_sets: 3, min_reps: 5, max_reps: 10 },
          { exercise_name: "Back Extension", target_sets: 3, min_reps: 12, max_reps: 15 },
          { exercise_name: "Plank", target_sets: 3, min_reps: 30, max_reps: 60 },
        ],
      },
    ],
    schedule: { 0: null, 1: "home-a", 2: null, 3: "home-a", 4: null, 5: "home-a", 6: null },
  },
  {
    id: "full-body-3d",
    name: "Full Body 3-Day",
    shortTag: "3 days/wk",
    daysPerWeek: 3,
    description: "Balanced full-body gym workouts on Mon, Wed, and Fri.",
    routines: [
      {
        key: "fb-a",
        name: "Full Body A",
        description: "Legs, chest, back, shoulders, and biceps",
        exercises: [
          { exercise_name: "Barbell Back Squat", target_sets: 3, min_reps: 6, max_reps: 8 },
          { exercise_name: "Barbell Bench Press", target_sets: 3, min_reps: 6, max_reps: 8 },
          { exercise_name: "Seated Cable Row", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Dumbbell Lateral Raise", target_sets: 3, min_reps: 12, max_reps: 15 },
          { exercise_name: "Dumbbell Bicep Curl", target_sets: 3, min_reps: 10, max_reps: 12 },
        ],
      },
      {
        key: "fb-b",
        name: "Full Body B",
        description: "Hamstrings, shoulders, back, legs, and triceps",
        exercises: [
          { exercise_name: "Romanian Deadlift (RDL)", target_sets: 3, min_reps: 6, max_reps: 10 },
          { exercise_name: "Seated Dumbbell Shoulder Press", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Wide-Grip Lat Pulldown", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Leg Press", target_sets: 3, min_reps: 10, max_reps: 12 },
          { exercise_name: "Tricep Rope Pushdown", target_sets: 3, min_reps: 10, max_reps: 15 },
        ],
      },
      {
        key: "fb-c",
        name: "Full Body C",
        description: "Incline chest, back, single-leg squats, and core",
        exercises: [
          { exercise_name: "Incline Dumbbell Press", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Chest-Supported Row", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Bulgarian Split Squat", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Seated Leg Curl", target_sets: 3, min_reps: 10, max_reps: 15 },
          { exercise_name: "Cable Crunch", target_sets: 3, min_reps: 12, max_reps: 15 },
        ],
      },
    ],
    schedule: { 0: null, 1: "fb-a", 2: null, 3: "fb-b", 4: null, 5: "fb-c", 6: null },
  },
  {
    id: "upper-lower-4d",
    name: "Upper / Lower",
    shortTag: "4 days/wk",
    daysPerWeek: 4,
    description: "Classic 4-day split alternating upper and lower body (Mon/Tue & Thu/Fri).",
    routines: [
      {
        key: "upper-a",
        name: "Upper A",
        description: "Chest, back, shoulders, and arms",
        exercises: [
          { exercise_name: "Barbell Bench Press", target_sets: 4, min_reps: 6, max_reps: 8 },
          { exercise_name: "Barbell Bent-Over Row", target_sets: 3, min_reps: 8, max_reps: 10 },
          { exercise_name: "Seated Dumbbell Shoulder Press", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Wide-Grip Lat Pulldown", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Dumbbell Lateral Raise", target_sets: 3, min_reps: 12, max_reps: 15 },
          { exercise_name: "Tricep Rope Pushdown", target_sets: 3, min_reps: 10, max_reps: 15 },
        ],
      },
      {
        key: "lower-a",
        name: "Lower A",
        description: "Quad-focused squat day + hamstrings and calves",
        exercises: [
          { exercise_name: "Barbell Back Squat", target_sets: 4, min_reps: 6, max_reps: 8 },
          { exercise_name: "Romanian Deadlift (RDL)", target_sets: 3, min_reps: 8, max_reps: 10 },
          { exercise_name: "Leg Press", target_sets: 3, min_reps: 10, max_reps: 12 },
          { exercise_name: "Seated Leg Curl", target_sets: 3, min_reps: 10, max_reps: 15 },
          { exercise_name: "Standing Calf Raise", target_sets: 4, min_reps: 10, max_reps: 15 },
        ],
      },
      {
        key: "upper-b",
        name: "Upper B",
        description: "Incline push, vertical pull, rear delts, and biceps",
        exercises: [
          { exercise_name: "Incline Dumbbell Press", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Pull-Up", target_sets: 3, min_reps: 6, max_reps: 10 },
          { exercise_name: "Chest-Supported Row", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Cable Chest Fly", target_sets: 3, min_reps: 12, max_reps: 15 },
          { exercise_name: "Face Pull", target_sets: 3, min_reps: 12, max_reps: 15 },
          { exercise_name: "EZ-Bar Curl", target_sets: 3, min_reps: 8, max_reps: 12 },
        ],
      },
      {
        key: "lower-b",
        name: "Lower B",
        description: "Posterior chain, lunges, extensions, and core",
        exercises: [
          { exercise_name: "Hack Squat", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Dumbbell Romanian Deadlift", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Bulgarian Split Squat", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Leg Extension", target_sets: 3, min_reps: 12, max_reps: 15 },
          { exercise_name: "Cable Crunch", target_sets: 3, min_reps: 12, max_reps: 15 },
        ],
      },
    ],
    schedule: { 0: null, 1: "upper-a", 2: "lower-a", 3: null, 4: "upper-b", 5: "lower-b", 6: null },
  },
  {
    id: "ppl-ul-5d",
    name: "PPL + Upper / Lower",
    shortTag: "5 days/wk",
    daysPerWeek: 5,
    description: "Popular 5-day bodybuilding split hitting every muscle 2×/week.",
    routines: [
      {
        key: "push",
        name: "Push",
        description: "Chest, front/side delts, and triceps",
        exercises: [
          { exercise_name: "Barbell Bench Press", target_sets: 4, min_reps: 6, max_reps: 8 },
          { exercise_name: "Incline Dumbbell Press", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Seated Dumbbell Shoulder Press", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Cable Lateral Raise", target_sets: 3, min_reps: 12, max_reps: 15 },
          { exercise_name: "Tricep Rope Pushdown", target_sets: 3, min_reps: 10, max_reps: 15 },
        ],
      },
      {
        key: "pull",
        name: "Pull",
        description: "Lats, upper back, rear delts, and biceps",
        exercises: [
          { exercise_name: "Wide-Grip Lat Pulldown", target_sets: 4, min_reps: 8, max_reps: 12 },
          { exercise_name: "Chest-Supported Row", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Seated Cable Row", target_sets: 3, min_reps: 10, max_reps: 12 },
          { exercise_name: "Face Pull", target_sets: 3, min_reps: 12, max_reps: 15 },
          { exercise_name: "Incline Dumbbell Curl", target_sets: 3, min_reps: 10, max_reps: 12 },
        ],
      },
      {
        key: "legs",
        name: "Legs",
        description: "Quads, hamstrings, glutes, and calves",
        exercises: [
          { exercise_name: "Barbell Back Squat", target_sets: 4, min_reps: 6, max_reps: 8 },
          { exercise_name: "Romanian Deadlift (RDL)", target_sets: 3, min_reps: 8, max_reps: 10 },
          { exercise_name: "Leg Extension", target_sets: 3, min_reps: 10, max_reps: 15 },
          { exercise_name: "Seated Leg Curl", target_sets: 3, min_reps: 10, max_reps: 15 },
          { exercise_name: "Standing Calf Raise", target_sets: 4, min_reps: 10, max_reps: 15 },
        ],
      },
      {
        key: "upper",
        name: "Upper",
        description: "Full upper-body volume session",
        exercises: [
          { exercise_name: "Incline Machine Chest Press", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Pull-Up", target_sets: 3, min_reps: 6, max_reps: 10 },
          { exercise_name: "Dumbbell Lateral Raise", target_sets: 3, min_reps: 12, max_reps: 15 },
          { exercise_name: "Hammer Curl", target_sets: 3, min_reps: 10, max_reps: 12 },
          { exercise_name: "Overhead Cable Tricep Extension", target_sets: 3, min_reps: 10, max_reps: 15 },
        ],
      },
      {
        key: "lower",
        name: "Lower",
        description: "Second leg session + core",
        exercises: [
          { exercise_name: "Leg Press", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Bulgarian Split Squat", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Lying Leg Curl", target_sets: 3, min_reps: 10, max_reps: 15 },
          { exercise_name: "Seated Calf Raise", target_sets: 4, min_reps: 12, max_reps: 15 },
          { exercise_name: "Hanging Leg Raise", target_sets: 3, min_reps: 10, max_reps: 15 },
        ],
      },
    ],
    schedule: { 0: null, 1: "push", 2: "pull", 3: "legs", 4: null, 5: "upper", 6: "lower" },
  },
  {
    id: "ppl-6d",
    name: "Push / Pull / Legs",
    shortTag: "6 days/wk",
    daysPerWeek: 6,
    description: "High-frequency 6-day PPL (Mon–Sat, Sunday rest).",
    routines: [
      {
        key: "push",
        name: "Push",
        description: "Chest, shoulders, and triceps",
        exercises: [
          { exercise_name: "Barbell Bench Press", target_sets: 4, min_reps: 6, max_reps: 8 },
          { exercise_name: "Incline Dumbbell Press", target_sets: 3, min_reps: 8, max_reps: 12 },
          { exercise_name: "Cable Chest Fly", target_sets: 3, min_reps: 12, max_reps: 15 },
          { exercise_name: "Dumbbell Lateral Raise", target_sets: 4, min_reps: 12, max_reps: 15 },
          { exercise_name: "Tricep Rope Pushdown", target_sets: 3, min_reps: 10, max_reps: 15 },
        ],
      },
      {
        key: "pull",
        name: "Pull",
        description: "Back, rear delts, and biceps",
        exercises: [
          { exercise_name: "Wide-Grip Lat Pulldown", target_sets: 4, min_reps: 8, max_reps: 12 },
          { exercise_name: "Barbell Bent-Over Row", target_sets: 3, min_reps: 6, max_reps: 10 },
          { exercise_name: "Seated Cable Row", target_sets: 3, min_reps: 10, max_reps: 12 },
          { exercise_name: "Reverse Pec Deck", target_sets: 3, min_reps: 12, max_reps: 15 },
          { exercise_name: "EZ-Bar Curl", target_sets: 3, min_reps: 8, max_reps: 12 },
        ],
      },
      {
        key: "legs",
        name: "Legs",
        description: "Quads, hamstrings, calves, and core",
        exercises: [
          { exercise_name: "Barbell Back Squat", target_sets: 4, min_reps: 6, max_reps: 8 },
          { exercise_name: "Romanian Deadlift (RDL)", target_sets: 3, min_reps: 8, max_reps: 10 },
          { exercise_name: "Leg Press", target_sets: 3, min_reps: 10, max_reps: 12 },
          { exercise_name: "Seated Leg Curl", target_sets: 3, min_reps: 10, max_reps: 15 },
          { exercise_name: "Standing Calf Raise", target_sets: 4, min_reps: 10, max_reps: 15 },
        ],
      },
    ],
    schedule: { 0: null, 1: "push", 2: "pull", 3: "legs", 4: "push", 5: "pull", 6: "legs" },
  },
];
