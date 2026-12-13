-- Routine Variants additive migration
-- Safe to run on an existing database: does not drop or modify existing data.

-- 1. Create routine_variants table
CREATE TABLE IF NOT EXISTS public.routine_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  routine_id uuid NOT NULL REFERENCES public.routines(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_routine_variants_routine_id
  ON public.routine_variants(routine_id);

-- 2. Create routine_variant_overrides table
CREATE TABLE IF NOT EXISTS public.routine_variant_overrides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  variant_id uuid NOT NULL REFERENCES public.routine_variants(id) ON DELETE CASCADE,
  planned_exercise_id uuid NOT NULL REFERENCES public.planned_exercises(id) ON DELETE CASCADE,
  exercise_name text NOT NULL,
  target_sets integer,
  min_reps integer,
  max_reps integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT routine_variant_overrides_unique_slot UNIQUE (variant_id, planned_exercise_id)
);

CREATE INDEX IF NOT EXISTS idx_routine_variant_overrides_variant_id
  ON public.routine_variant_overrides(variant_id);

-- 3. Add nullable variant_id to routine_days and workout_sessions
ALTER TABLE public.routine_days
  ADD COLUMN IF NOT EXISTS variant_id uuid REFERENCES public.routine_variants(id) ON DELETE SET NULL;

ALTER TABLE public.workout_sessions
  ADD COLUMN IF NOT EXISTS variant_id uuid REFERENCES public.routine_variants(id) ON DELETE SET NULL;

-- 4. Allow planned_exercises to belong to a routine even before it is assigned to a weekday
ALTER TABLE public.planned_exercises
  ALTER COLUMN routine_day_id DROP NOT NULL;

-- 5. Row Level Security for new tables
ALTER TABLE public.routine_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routine_variant_overrides ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'routine_variants'
      AND policyname = 'Users can manage their own routine variants'
  ) THEN
    CREATE POLICY "Users can manage their own routine variants"
      ON public.routine_variants
      FOR ALL
      USING (
        EXISTS (
          SELECT 1
          FROM public.routines r
          JOIN public.workout_plans wp ON wp.id = r.workout_plan_id
          JOIN public.characters c ON c.id = wp.character_id
          WHERE r.id = routine_variants.routine_id
            AND c.user_id = auth.uid()
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.routines r
          JOIN public.workout_plans wp ON wp.id = r.workout_plan_id
          JOIN public.characters c ON c.id = wp.character_id
          WHERE r.id = routine_variants.routine_id
            AND c.user_id = auth.uid()
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'routine_variant_overrides'
      AND policyname = 'Users can manage their own routine variant overrides'
  ) THEN
    CREATE POLICY "Users can manage their own routine variant overrides"
      ON public.routine_variant_overrides
      FOR ALL
      USING (
        EXISTS (
          SELECT 1
          FROM public.routine_variants rv
          JOIN public.routines r ON r.id = rv.routine_id
          JOIN public.workout_plans wp ON wp.id = r.workout_plan_id
          JOIN public.characters c ON c.id = wp.character_id
          WHERE rv.id = routine_variant_overrides.variant_id
            AND c.user_id = auth.uid()
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.routine_variants rv
          JOIN public.routines r ON r.id = rv.routine_id
          JOIN public.workout_plans wp ON wp.id = r.workout_plan_id
          JOIN public.characters c ON c.id = wp.character_id
          WHERE rv.id = routine_variant_overrides.variant_id
            AND c.user_id = auth.uid()
        )
      );
  END IF;
END $$;
