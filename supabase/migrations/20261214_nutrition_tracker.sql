-- Nutrition Tracker (Tier 1) additive migration
-- Safe to run on an existing database: does not drop or modify existing data.

-- 1. Daily macro targets per character
CREATE TABLE IF NOT EXISTS public.nutrition_targets (
  character_id uuid PRIMARY KEY REFERENCES public.characters(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  calories integer NOT NULL CHECK (calories >= 0),
  protein_g numeric(6, 1) NOT NULL CHECK (protein_g >= 0),
  carbs_g numeric(6, 1) NOT NULL CHECK (carbs_g >= 0),
  fat_g numeric(6, 1) NOT NULL CHECK (fat_g >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_nutrition_targets_user_id
  ON public.nutrition_targets(user_id);

-- 2. User food catalog (custom foods + cached USDA / Open Food Facts items)
CREATE TABLE IF NOT EXISTS public.foods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  source text NOT NULL DEFAULT 'custom' CHECK (source IN ('custom', 'usda', 'openfoodfacts')),
  external_id text,
  barcode text,
  name text NOT NULL,
  brand text,
  kcal_per_100g numeric(7, 2) NOT NULL CHECK (kcal_per_100g >= 0),
  protein_per_100g numeric(6, 2) NOT NULL CHECK (protein_per_100g >= 0),
  carbs_per_100g numeric(6, 2) NOT NULL CHECK (carbs_per_100g >= 0),
  fat_per_100g numeric(6, 2) NOT NULL CHECK (fat_per_100g >= 0),
  default_serving_g numeric(6, 1) NOT NULL DEFAULT 100 CHECK (default_serving_g > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_foods_user_name
  ON public.foods(user_id, name);

CREATE UNIQUE INDEX IF NOT EXISTS idx_foods_user_external_unique
  ON public.foods(user_id, source, external_id)
  WHERE external_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_foods_user_barcode
  ON public.foods(user_id, barcode)
  WHERE barcode IS NOT NULL;

-- 3. Saved recipes (computed per-100g macros from total_weight_g)
CREATE TABLE IF NOT EXISTS public.recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  name text NOT NULL,
  total_weight_g numeric(7, 1) NOT NULL CHECK (total_weight_g > 0),
  kcal_per_100g numeric(7, 2) NOT NULL DEFAULT 0 CHECK (kcal_per_100g >= 0),
  protein_per_100g numeric(6, 2) NOT NULL DEFAULT 0 CHECK (protein_per_100g >= 0),
  carbs_per_100g numeric(6, 2) NOT NULL DEFAULT 0 CHECK (carbs_per_100g >= 0),
  fat_per_100g numeric(6, 2) NOT NULL DEFAULT 0 CHECK (fat_per_100g >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recipes_user_id
  ON public.recipes(user_id);

-- 4. Recipe ingredients (snapshotted per-100g values so deleting a food doesn't break recipes)
CREATE TABLE IF NOT EXISTS public.recipe_ingredients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  food_id uuid REFERENCES public.foods(id) ON DELETE SET NULL,
  food_name text NOT NULL,
  grams numeric(7, 1) NOT NULL CHECK (grams > 0),
  kcal_per_100g numeric(7, 2) NOT NULL CHECK (kcal_per_100g >= 0),
  protein_per_100g numeric(6, 2) NOT NULL CHECK (protein_per_100g >= 0),
  carbs_per_100g numeric(6, 2) NOT NULL CHECK (carbs_per_100g >= 0),
  fat_per_100g numeric(6, 2) NOT NULL CHECK (fat_per_100g >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recipe_ingredients_recipe_id
  ON public.recipe_ingredients(recipe_id);

-- 5. Daily food log entries (snapshotted macros for accurate historical logs)
CREATE TABLE IF NOT EXISTS public.food_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  character_id uuid NOT NULL REFERENCES public.characters(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  logged_date date NOT NULL,
  meal_type text NOT NULL CHECK (meal_type IN ('breakfast', 'lunch', 'dinner', 'snack')),
  food_id uuid REFERENCES public.foods(id) ON DELETE SET NULL,
  recipe_id uuid REFERENCES public.recipes(id) ON DELETE SET NULL,
  name text NOT NULL,
  grams numeric(7, 1) NOT NULL CHECK (grams > 0),
  calories numeric(7, 1) NOT NULL CHECK (calories >= 0),
  protein_g numeric(6, 1) NOT NULL CHECK (protein_g >= 0),
  carbs_g numeric(6, 1) NOT NULL CHECK (carbs_g >= 0),
  fat_g numeric(6, 1) NOT NULL CHECK (fat_g >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_food_logs_character_date
  ON public.food_logs(character_id, logged_date, meal_type);

CREATE INDEX IF NOT EXISTS idx_food_logs_user_recent
  ON public.food_logs(user_id, created_at DESC);

-- 6. Row Level Security
ALTER TABLE public.nutrition_targets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.foods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipe_ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_logs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'nutrition_targets'
      AND policyname = 'Users can manage their own nutrition targets'
  ) THEN
    CREATE POLICY "Users can manage their own nutrition targets"
      ON public.nutrition_targets
      FOR ALL
      USING (
        user_id = auth.uid()
        AND EXISTS (
          SELECT 1
          FROM public.characters c
          WHERE c.id = nutrition_targets.character_id
            AND c.user_id = auth.uid()
        )
      )
      WITH CHECK (
        user_id = auth.uid()
        AND EXISTS (
          SELECT 1
          FROM public.characters c
          WHERE c.id = nutrition_targets.character_id
            AND c.user_id = auth.uid()
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'foods'
      AND policyname = 'Users can manage their own foods'
  ) THEN
    CREATE POLICY "Users can manage their own foods"
      ON public.foods
      FOR ALL
      USING (user_id = auth.uid())
      WITH CHECK (user_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'recipes'
      AND policyname = 'Users can manage their own recipes'
  ) THEN
    CREATE POLICY "Users can manage their own recipes"
      ON public.recipes
      FOR ALL
      USING (user_id = auth.uid())
      WITH CHECK (user_id = auth.uid());
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'recipe_ingredients'
      AND policyname = 'Users can manage their own recipe ingredients'
  ) THEN
    CREATE POLICY "Users can manage their own recipe ingredients"
      ON public.recipe_ingredients
      FOR ALL
      USING (
        EXISTS (
          SELECT 1
          FROM public.recipes r
          WHERE r.id = recipe_ingredients.recipe_id
            AND r.user_id = auth.uid()
        )
      )
      WITH CHECK (
        EXISTS (
          SELECT 1
          FROM public.recipes r
          WHERE r.id = recipe_ingredients.recipe_id
            AND r.user_id = auth.uid()
        )
      );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'food_logs'
      AND policyname = 'Users can manage their own food logs'
  ) THEN
    CREATE POLICY "Users can manage their own food logs"
      ON public.food_logs
      FOR ALL
      USING (
        user_id = auth.uid()
        AND EXISTS (
          SELECT 1
          FROM public.characters c
          WHERE c.id = food_logs.character_id
            AND c.user_id = auth.uid()
        )
      )
      WITH CHECK (
        user_id = auth.uid()
        AND EXISTS (
          SELECT 1
          FROM public.characters c
          WHERE c.id = food_logs.character_id
            AND c.user_id = auth.uid()
        )
      );
  END IF;
END $$;
