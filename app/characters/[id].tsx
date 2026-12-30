import AsyncStorage from "@react-native-async-storage/async-storage";
import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { getGuildRankLetterForLevel } from "../../components/graal/AdventurerGuildCard";
import {
  buildDossierBookmarks,
  type DossierBookmarkItem,
  DossierBookShell,
} from "../../components/graal/DossierBook";
import { OakButton } from "../../components/graal/GraalControls";
import {
  getGralatTierForLevel,
  GraalXpBar,
} from "../../components/graal/GraalHudElements";
import {
  PixelGralat,
  PixelIcon,
  PixelSprite,
  PixelStarGlint,
  PixelYinYangOrb,
} from "../../components/graal/PixelArt";
import {
  SLIME_SPRITES,
  TENSURA_SLIME_SPRITES,
} from "../../components/graal/pixelSprites";
import { MoreToolsModal } from "../../components/MoreToolsModal";
import {
  Character,
  fetchCharacter,
  updateCharacterCosmetics,
} from "../../lib/supabase/characters";
import {
  DayRoutineDetails,
  fetchCurrentActiveWorkoutPlan,
  fetchCurrentDayRoutine,
  fetchPlanDashboardData,
  PlannedExercise,
  Routine,
  RoutineVariant,
  RoutineWithDetails,
  WorkoutPlan,
} from "../../lib/supabase/workout_plans";
import {
  ActiveSessionDetails,
  CharacterProgressData,
  createActiveWorkoutSession,
  fetchCharacterProgressData,
  fetchLatestCompletedSessionToday,
  fetchOpenWorkoutSession,
  LatestCompletedSessionSummary,
} from "../../lib/supabase/workout_sessions";
import { getSpriteSkinById } from "../../src/modules/rpg/achievements";
import {
  AttributeKey,
  CharacterAttribute,
  computeCharacterProgression,
} from "../../src/modules/rpg/progression";
import { useWeightUnitStore } from "../../src/modules/settings/useWeightUnitStore";
import { CharacterToolId } from "../../src/modules/tools/registry";
import {
  getRecentToolOrder,
  useToolOrderStore,
} from "../../src/modules/tools/useToolOrderStore";
import { tokens } from "../../src/theme/tokens";

const SLIME_TINTS = [
  {
    id: "sky",
    light: tokens.colors.semantic.pondBlueLight,
    main: tokens.colors.semantic.pondBlue,
    shade: tokens.colors.rarity.blueShade,
    deep: tokens.colors.rarity.blueDeep,
  },
  {
    id: "meadow",
    light: tokens.colors.semantic.gralatGreenLight,
    main: tokens.colors.semantic.gralatGreen,
    shade: tokens.colors.surfaces.meadowBase,
    deep: tokens.colors.surfaces.meadowDeep,
  },
  {
    id: "crimson",
    light: tokens.colors.semantic.heartRedLight,
    main: tokens.colors.semantic.heartRed,
    shade: tokens.colors.rarity.redShade,
    deep: tokens.colors.rarity.redDeep,
  },
  {
    id: "gold",
    light: tokens.colors.semantic.gralatGoldLight,
    main: tokens.colors.semantic.gralatGold,
    shade: tokens.colors.rarity.goldShade,
    deep: tokens.colors.rarity.goldDeep,
  },
] as const;

const MEDALLION_RING_ROWS: readonly string[] = [
  "...............KKKKKK...............",
  "...........KKKKKKKKKKKKKK...........",
  ".........KKKLLLLLLLLLLLGKKK.........",
  "........KKLLLLLLLLLLLLGGGGKK........",
  "......KKKLLLLKKKKKKKKKKGGGGKKK......",
  ".....KKLLLLKKKDDDDDDDDKKKGGGGKK.....",
  "....KKLLLLKKDDDDDDDDDDDDKKGGGBKK....",
  "....KLLLKKDDDDDDDDDDDDDDDDKKBBBK....",
  "...KKLLKKDDDDDDDDDDDDDDDDDDKKBBKK...",
  "..KKLLLKDDDDDDDDDDDDDDDDDDDDKBBBKK..",
  "..KLLLKDDDDDDDDDDDDDDDDDDDDDDKBBBK..",
  ".KKLLKKDDDDDDDDDDDDDDDDDDDDDDKKBBKK.",
  ".KLLLKDDDDDDDDDDDDDDDDDDDDDDDDKBBSK.",
  ".KLLKKDDDDDDDDDDDDDDDDDDDDDDDDKKSSK.",
  ".KLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSK.",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKGGKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKGGKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSKK",
  "KKLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSKK",
  ".KLLKDDDDDDDDDDDDDDDDDDDDDDDDDDKSSK.",
  ".KLGKKDDDDDDDDDDDDDDDDDDDDDDDDKKSSK.",
  ".KGGGKDDDDDDDDDDDDDDDDDDDDDDDDKSSSK.",
  ".KKGGKKDDDDDDDDDDDDDDDDDDDDDDKKSSKK.",
  "..KGGGKDDDDDDDDDDDDDDDDDDDDDDKSSSK..",
  "..KKGGGKDDDDDDDDDDDDDDDDDDDDKSSSKK..",
  "...KKGGKKDDDDDDDDDDDDDDDDDDKKSSKK...",
  "....KGGBKKDDDDDDDDDDDDDDDDKKSSSK....",
  "....KKBBBBKKDDDDDDDDDDDDKKSSSSKK....",
  ".....KKBBBBKKKDDDDDDDDKKKSSSSKK.....",
  "......KKKBBBBKKKKKKKKKKSSSSKKK......",
  "........KKBBBSSSSGGSSSSSSSKK........",
  ".........KKKSSSSSGGSSSSSKKK.........",
  "...........KKKKKKKKKKKKKK...........",
  "...............KKKKKK...............",
];

const MEDALLION_PALETTE: Record<string, string> = {
  K: tokens.colors.hardware.pixelInk,
  L: tokens.colors.semantic.gralatGoldLight,
  G: tokens.colors.semantic.gralatGold,
  B: tokens.colors.surfaces.oakBase,
  S: tokens.colors.surfaces.oakDark,
  D: tokens.colors.surfaces.hudDeep,
};

const ATTR_THEME: Record<AttributeKey, { color: string; shine: string }> = {
  strength: {
    color: tokens.colors.semantic.gralatGreen,
    shine: tokens.colors.semantic.gralatGreenLight,
  },
  endurance: {
    color: tokens.colors.semantic.pondBlue,
    shine: tokens.colors.semantic.pondBlueLight,
  },
  consistency: {
    color: tokens.colors.semantic.gralatGold,
    shine: tokens.colors.semantic.gralatGoldLight,
  },
  power: {
    color: tokens.colors.rarity.purple,
    shine: tokens.colors.rarity.purpleLight,
  },
};

const PARAPET_MERLONS = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

function formatCompactVolume(volume: number): string {
  if (volume >= 1000000) {
    return `${(volume / 1000000).toFixed(1)}m`;
  }
  if (volume >= 1000) {
    return `${Math.round(volume / 1000)}k`;
  }
  return volume.toLocaleString();
}

function SegmentedAttributeBar({
  score,
  color,
  shine,
}: {
  score: number;
  color: string;
  shine: string;
}) {
  const segments = 10;
  const filled = Math.round((Math.max(0, Math.min(100, score)) / 100) * segments);

  return (
    <View style={styles.attrBarTrack} accessibilityElementsHidden>
      {Array.from({ length: segments }).map((_, idx) => {
        const isFilled = idx < filled;
        return (
          <View
            key={idx}
            style={[styles.attrBarSeg, isFilled && { backgroundColor: color }]}
          >
            {isFilled ? (
              <View style={[styles.attrBarShine, { backgroundColor: shine }]} />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export default function CharacterDetails() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const characterId = Array.isArray(id) ? id[0] : id;

  const router = useRouter();
  const reducedMotion = useReducedMotion();

  const [character, setCharacter] = useState<Character | null>(null);
  const [workoutPlan, setWorkoutPlan] = useState<WorkoutPlan | null>(null);
  const [todayRoutine, setTodayRoutine] = useState<DayRoutineDetails | null>(null);
  const [inProgressSession, setInProgressSession] = useState<ActiveSessionDetails | null>(null);
  const [latestCompletedToday, setLatestCompletedToday] =
    useState<LatestCompletedSessionSummary | null>(null);
  const [progressSummary, setProgressSummary] = useState<CharacterProgressData | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isStartConfirmOpen, setIsStartConfirmOpen] = useState(false);
  const [isStartingWorkout, setIsStartingWorkout] = useState(false);
  const [isChooserOpen, setIsChooserOpen] = useState(false);
  const [isMoreToolsOpen, setIsMoreToolsOpen] = useState(false);
  const [tunicIdx, setTunicIdx] = useState(0);
  const [isStageFocused, setIsStageFocused] = useState(false);
  const [isHangerFocused, setIsHangerFocused] = useState(false);
  const [selectedStat, setSelectedStat] = useState<CharacterAttribute | null>(null);
  const [isTierInfoOpen, setIsTierInfoOpen] = useState(false);
  const [levelUpCelebration, setLevelUpCelebration] = useState<number | null>(null);

  const recentByCharacter = useToolOrderStore((state) => state.recentByCharacter);
  const recordToolUse = useToolOrderStore((state) => state.recordToolUse);
  const orderedTools = getRecentToolOrder(recentByCharacter, characterId);
  const weightUnit = useWeightUnitStore((state) => state.unit);
  const bodyweightLb = useWeightUnitStore((state) => state.bodyweightLb);

  useEffect(() => {
    if (!characterId) {
      return;
    }
    let active = true;
    void AsyncStorage.getItem(`@gym-planner:char_tunic:${characterId}`).then((saved) => {
      if (!active || !saved) {
        return;
      }
      const parsed = Number.parseInt(saved, 10);
      if (Number.isFinite(parsed) && parsed >= 0) {
        setTunicIdx(parsed % SLIME_TINTS.length);
      }
    });
    return () => {
      active = false;
    };
  }, [characterId]);

  const handleCycleAvatarColor = useCallback(() => {
    setTunicIdx((curr) => {
      const next = (curr + 1) % SLIME_TINTS.length;
      const nextSkinId = SLIME_TINTS[next].id;
      if (characterId) {
        void AsyncStorage.setItem(`@gym-planner:char_tunic:${characterId}`, String(next));
        void updateCharacterCosmetics(characterId, {
          equipped_sprite_skin: nextSkinId,
        }).catch(() => {});
      }
      setCharacter((prev) =>
        prev ? { ...prev, equipped_sprite_skin: nextSkinId } : prev
      );
      return next;
    });
  }, [characterId]);

  const progression = useMemo(
    () =>
      computeCharacterProgression(
        progressSummary,
        character?.training_days ?? 4,
        weightUnit,
        bodyweightLb ?? undefined
      ),
    [bodyweightLb, character?.training_days, progressSummary, weightUnit]
  );

  // Level-up celebration check (monotonic maxLevelReached per character)
  useEffect(() => {
    if (!characterId || !progressSummary || isLoading) {
      return;
    }
    const key = `@gym-planner:char_max_level:${characterId}`;
    let active = true;
    void AsyncStorage.getItem(key).then((stored) => {
      if (!active) {
        return;
      }
      const prevMax = stored ? parseInt(stored, 10) : NaN;
      if (Number.isFinite(prevMax) && progression.level > prevMax) {
        setLevelUpCelebration(progression.level);
      }
      const nextMax = Number.isFinite(prevMax)
        ? Math.max(prevMax, progression.level)
        : progression.level;
      void AsyncStorage.setItem(key, String(nextMax));
    });
    return () => {
      active = false;
    };
  }, [characterId, isLoading, progressSummary, progression.level]);

  const [slimeFrame, setSlimeFrame] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    const timer = setInterval(() => {
      setSlimeFrame((prev) => (prev === 0 ? 1 : 0));
    }, 520);
    return () => clearInterval(timer);
  }, [reducedMotion]);

  const [availableRoutines, setAvailableRoutines] = useState<RoutineWithDetails[]>([]);
  const [isLoadingRoutines, setIsLoadingRoutines] = useState(false);
  const [chooserError, setChooserError] = useState<string | null>(null);
  const [pendingRoutine, setPendingRoutine] = useState<
    (Routine & { planned_exercises: PlannedExercise[] }) | null
  >(null);
  const [pendingRoutineDayId, setPendingRoutineDayId] = useState<string | null>(null);
  const [pendingVariantId, setPendingVariantId] = useState<string | null>(null);
  const [pendingVariantName, setPendingVariantName] = useState<string | null>(null);

  const handleOpenTool = useCallback(
    (toolId: CharacterToolId) => {
      setIsMoreToolsOpen(false);
      if (characterId) {
        recordToolUse(characterId, toolId);
      }

      switch (toolId) {
        case "plan":
          if (workoutPlan) {
            router.push(`/characters/${characterId ?? ""}/plan`);
          } else {
            router.push({
              pathname: "/characters/create_workout_plan",
              params: { characterId: characterId ?? "" },
            });
          }
          return;
        case "history":
          router.push(`/characters/${characterId ?? ""}/history`);
          return;
        case "progress":
          router.push({
            pathname: "/characters/[id]/progress",
            params: { id: characterId ?? "" },
          });
          return;
        case "achievements":
          router.push({
            pathname: "/characters/[id]/achievements",
            params: { id: characterId ?? "" },
          });
          return;
        case "nutrition":
          router.push({
            pathname: "/characters/[id]/nutrition",
            params: { id: characterId ?? "" },
          });
          return;
      }
    },
    [characterId, recordToolUse, router, workoutPlan]
  );

  useFocusEffect(
    useCallback(() => {
      if (!id || Array.isArray(id)) {
        return;
      }

      void AsyncStorage.setItem("@gym-planner:last_character_id", id);

      let isMounted = true;

      async function loadCharacter() {
        try {
          setIsLoading(true);
          setError(null);

          const characterData = await fetchCharacter(id as string);
          if (!isMounted) {
            return;
          }
          setCharacter(characterData);

          const [openSession, completedSession, progressData] = await Promise.all([
            fetchOpenWorkoutSession(id),
            fetchLatestCompletedSessionToday(id),
            fetchCharacterProgressData(id, characterData.training_days, {
              bodyweightLb: bodyweightLb ?? undefined,
              unit: weightUnit,
            }),
          ]);
          if (!isMounted) {
            return;
          }
          setInProgressSession(openSession);
          setLatestCompletedToday(completedSession);
          setProgressSummary(progressData);

          const workoutPlanData = await fetchCurrentActiveWorkoutPlan(id as string);
          if (!isMounted) {
            return;
          }
          setWorkoutPlan(workoutPlanData);

          if (workoutPlanData) {
            const dayOfWeek = new Date().getDay();
            const routineData = await fetchCurrentDayRoutine(workoutPlanData.id, dayOfWeek);
            if (!isMounted) {
              return;
            }
            setTodayRoutine(routineData);
          } else {
            setTodayRoutine(null);
          }
        } catch (err) {
          if (isMounted) {
            console.error("Error in loading the character", err);
            setError("Failed to load the character.");
          }
        } finally {
          if (isMounted) {
            setIsLoading(false);
          }
        }
      }

      void loadCharacter();

      return () => {
        isMounted = false;
      };
    }, [bodyweightLb, id, weightUnit])
  );

  const bookmarks = useMemo<DossierBookmarkItem[]>(() => {
    return buildDossierBookmarks({
      toolOrder: orderedTools,
      onSelectTool: handleOpenTool,
      onOpenMoreTools: () => setIsMoreToolsOpen(true),
    });
  }, [handleOpenTool, orderedTools]);

  const handleGoHome = useCallback(() => {
    if (router.canDismiss()) {
      router.dismissAll();
    }
    router.replace("/(tabs)");
  }, [router]);

  if (isLoading) {
    return (
      <DossierBookShell
        title="OVERVIEW"
        subtitle="Loading..."
        onBack={handleGoHome}
        bookmarks={bookmarks}
      >
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.stateBox}>
          <ActivityIndicator size="large" color={tokens.colors.surfaces.meadowBase} />
          <Text style={styles.stateText}>Loading training profile...</Text>
        </View>
      </DossierBookShell>
    );
  }

  if (error || !character) {
    return (
      <DossierBookShell
        title="OVERVIEW"
        subtitle="Unavailable"
        onBack={handleGoHome}
        bookmarks={bookmarks}
      >
        <Stack.Screen options={{ headerShown: false }} />
        <View style={styles.stateBox}>
          <Text style={styles.stateTitle}>{error || "Profile not found."}</Text>
          <OakButton label="Go Back" variant="secondary" onPress={handleGoHome} />
        </View>
      </DossierBookShell>
    );
  }

  async function openRoutineChooser() {
    if (!characterId || !workoutPlan?.id || isLoadingRoutines) {
      return;
    }
    setChooserError(null);
    setIsChooserOpen(true);
    try {
      setIsLoadingRoutines(true);
      const dashboard = await fetchPlanDashboardData(characterId, workoutPlan.id);
      setAvailableRoutines(dashboard?.routines ?? []);
    } catch (err) {
      console.error("Failed to load routines for workout:", err);
      setChooserError(err instanceof Error ? err.message : "Could not load routines.");
    } finally {
      setIsLoadingRoutines(false);
    }
  }

  const handlePrimaryAction = () => {
    if (!workoutPlan) {
      router.push({
        pathname: "/characters/create_workout_plan",
        params: { characterId: id },
      });
      return;
    }

    if (!todayRoutine?.routine || todayRoutine.isRestDay) {
      void openRoutineChooser();
      return;
    }

    setPendingRoutine(todayRoutine.routine);
    setPendingRoutineDayId(todayRoutine.routine_day_id);
    setPendingVariantId(todayRoutine.variantId ?? null);
    setPendingVariantName(todayRoutine.variantName ?? null);
    setIsStartConfirmOpen(true);
  };

  function handleSelectRoutine(
    routine: Routine & { planned_exercises: PlannedExercise[] },
    variant?: RoutineVariant | null
  ) {
    setIsChooserOpen(false);
    setPendingRoutine(routine);
    setPendingRoutineDayId(null);
    setPendingVariantId(variant?.id ?? null);
    setPendingVariantName(variant?.name ?? null);
    setIsStartConfirmOpen(true);
  }

  const pendingDisplayName = pendingRoutine
    ? pendingVariantName
      ? `${pendingRoutine.name} - ${pendingVariantName}`
      : pendingRoutine.name
    : "Workout";

  const handleConfirmStart = async () => {
    if (!pendingRoutine || !characterId || isStartingWorkout) {
      return;
    }

    setIsStartingWorkout(true);
    try {
      const sessionId = await createActiveWorkoutSession({
        characterId,
        routineId: pendingRoutine.id,
        routineDayId: pendingRoutineDayId,
        variantId: pendingVariantId,
        routineNameSnapshot: pendingDisplayName,
      });
      setIsStartConfirmOpen(false);
      router.push({
        pathname: "/sessions/active",
        params: {
          characterId,
          sessionId,
          routineId: pendingRoutine.id,
          routineDayId: pendingRoutineDayId ?? "",
          variantId: pendingVariantId ?? "",
          routineName: pendingDisplayName,
        },
      });
    } catch (err) {
      console.error("Failed to start workout:", err);
      const message = err instanceof Error ? err.message : "Could not start workout.";
      if (Platform.OS === "web") {
        window.alert(message);
      } else {
        Alert.alert("Start Failed", message);
      }
    } finally {
      setIsStartingWorkout(false);
    }
  };

  const isStartingCompletedRoutineAgain =
    pendingDisplayName === latestCompletedToday?.routine_name_snapshot;

  const tier = getGralatTierForLevel(progression.level);
  const rankLetter = getGuildRankLetterForLevel(progression.level);
  const equippedSkin = character.equipped_sprite_skin
    ? getSpriteSkinById(character.equipped_sprite_skin)
    : null;
  const isTensuraSkin = equippedSkin?.spriteSet === "tensura";
  const slimeTint = equippedSkin ?? SLIME_TINTS[tunicIdx % SLIME_TINTS.length];

  const slimePalette: Record<string, string> = isTensuraSkin
    ? TENSURA_SLIME_SPRITES.hopA.palette
    : {
        K: tokens.colors.hardware.pixelInk,
        D: slimeTint.deep,
        S: slimeTint.shade,
        B: slimeTint.main,
        L: slimeTint.light,
        W: tokens.colors.text.onDark,
      };

  const todayShortLabel = SHORT_WEEKDAYS[new Date().getDay()];
  const conScore =
    progression.attributes.find((a) => a.key === "consistency")?.score ?? 100;
  const isLowConsistency = conScore < 35 && (progressSummary?.totalWorkouts ?? 0) > 0;
  const activeSlimeFrame = reducedMotion ? 0 : slimeFrame;
  const activeSpriteBank = isTensuraSkin ? TENSURA_SLIME_SPRITES : SLIME_SPRITES;
  const activeSlimeRows = isLowConsistency
    ? activeSlimeFrame === 0
      ? activeSpriteBank.restA.rows
      : activeSpriteBank.restB.rows
    : activeSlimeFrame === 0
      ? activeSpriteBank.hopA.rows
      : activeSpriteBank.hopB.rows;
  const isAlmostLevelUp = progression.level < 100 && progression.levelProgress >= 0.85;
  const hasHeroAura = conScore >= 75 || isAlmostLevelUp;
  const xpRemainingToNext = Math.max(0, progression.xpForNextLevel - progression.xpIntoLevel);

  const primaryStartLabel = !workoutPlan
    ? "Create Workout Plan"
    : todayRoutine?.routine && !todayRoutine.isRestDay
      ? `Start "${todayRoutine.routine.name}${
          todayRoutine.variantName ? ` - ${todayRoutine.variantName}` : ""
        }" (${todayShortLabel})`
      : `Rest Day (${todayShortLabel}) - Pick Workout`;

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <DossierBookShell
        title="OVERVIEW"
        subtitle={character.name}
        onBack={handleGoHome}
        backAccessibilityLabel="Back to home"
        bookmarks={bookmarks}
        ruledLineCount={22}
        rightStamp={
          <Pressable
            onPress={() => setIsTierInfoOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={`Tier ${rankLetter}. Tap to see how levels and XP work.`}
            style={({ pressed }) => [
              styles.pageStampBadge,
              pressed && styles.hangerBtnPressed,
            ]}
          >
            <Text style={[styles.pageStampText, tokens.typography.crispPixelText]}>
              Tier <Text style={{ color: tier.text }}>{rankLetter}</Text>
            </Text>
          </Pressable>
        }
      >
        {/* CENTERPIECE GUILD COURTYARD HERO DIORAMA */}
        <View style={styles.heroCenterStageCard}>
          <View
            style={[styles.stageInnerRim, { borderColor: tier.bezel, pointerEvents: "none" }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.stageCorner, styles.cornerTL, { borderColor: tier.bezel }]}
            accessibilityElementsHidden
          />
          <View
            style={[styles.stageCorner, styles.cornerTR, { borderColor: tier.bezel }]}
            accessibilityElementsHidden
          />

          <View style={styles.dioramaViewport}>
            <View style={styles.skyBandTop} accessibilityElementsHidden />
            <View style={styles.skyBandMid} accessibilityElementsHidden />
            <View style={[styles.starDot, { top: 22, left: 96 }]} accessibilityElementsHidden />
            <View style={[styles.starDotBright, { top: 14, right: 86 }]} accessibilityElementsHidden />
            <View style={[styles.starDot, { top: 44, left: 74 }]} accessibilityElementsHidden />
            <View style={styles.starGlintWrap} accessibilityElementsHidden>
              <PixelStarGlint pixelSize={1} />
            </View>

            {/* Guild Courtyard Castle Battlement Wall Horizon */}
            <View style={styles.courtyardWall} accessibilityElementsHidden>
              <View style={styles.merlonsRow}>
                {PARAPET_MERLONS.map((m) => (
                  <View key={m} style={styles.merlonBlock} />
                ))}
              </View>
              <View style={styles.wallBaseStrip} />
            </View>

            {/* Warm Guild Lantern on Right Horizon Post */}
            <View style={styles.lanternPostWrap} accessibilityElementsHidden>
              <View style={styles.lanternHalo} />
              <PixelIcon name="lantern" pixelSize={2} />
              <View style={styles.lanternPostStem} />
            </View>

            <View style={styles.turfFloor} accessibilityElementsHidden>
              <View style={styles.turfTopEdge} />
              <View style={[styles.turfTuft, { left: 22, top: 12 }]} />
              <View style={[styles.turfTuft, { left: 82, top: 28 }]} />
              <View style={[styles.turfTuft, { right: 48, top: 14 }]} />
              <View style={[styles.turfTuft, { right: 18, top: 32 }]} />
              <View style={styles.heroSteppingStone}>
                <View style={styles.steppingStoneHighlight} />
              </View>
            </View>

            {/* Left Column: Level Plate + Circular Gralat Tier Medallion */}
            <View style={styles.stageLeftHud}>
              <View style={styles.stageLevelTag}>
                <Text style={[styles.stageLevelText, tokens.typography.crispPixelText]}>
                  Lv.{progression.level}
                </Text>
              </View>

              <View style={styles.stageMedallionWrap}>
                <PixelSprite
                  rows={MEDALLION_RING_ROWS}
                  palette={MEDALLION_PALETTE}
                  pixelSize={2}
                />
                <View style={styles.medallionContent}>
                  <PixelGralat color={tier.gem} pixelSize={3} />
                </View>
              </View>
            </View>

            {/* Dead-Center Hero Sprite (reacts to tier, high CON / near level-up aura, or low CON) */}
            <Pressable
              onPress={handleCycleAvatarColor}
              onFocus={() => setIsStageFocused(true)}
              onBlur={() => setIsStageFocused(false)}
              accessibilityRole="button"
              accessibilityLabel={`${character.name} avatar. Tap to change color.`}
              style={({ pressed }) => [
                styles.heroCenterWrap,
                pressed && !reducedMotion && styles.heroSpritePressed,
                isStageFocused && styles.heroSpriteFocused,
                Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
              ]}
            >
              {hasHeroAura ? (
                <View style={styles.heroAuraGlow} accessibilityElementsHidden />
              ) : null}
              <View style={styles.heroGroundShadow} accessibilityElementsHidden />
              <View style={isLowConsistency ? styles.heroDimmed : undefined}>
                {character.image_url ? (
                  <View style={styles.customAvatarFrame}>
                    <Image
                      source={{ uri: character.image_url }}
                      style={styles.customAvatarImage}
                      resizeMode="cover"
                    />
                  </View>
                ) : (
                  <PixelSprite
                    rows={activeSlimeRows}
                    palette={slimePalette}
                    pixelSize={4}
                    accessibilityLabel={`${character.name} avatar`}
                  />
                )}
              </View>
            </Pressable>

            {/* Top-Right: Labeled Hanger Customize Button */}
            <View style={styles.stageRightHud}>
              <Pressable
                onPress={handleCycleAvatarColor}
                onFocus={() => setIsHangerFocused(true)}
                onBlur={() => setIsHangerFocused(false)}
                accessibilityRole="button"
                accessibilityLabel="Change avatar color"
                style={({ pressed }) => [
                  styles.hangerBtn,
                  pressed && styles.hangerBtnPressed,
                  pressed && !reducedMotion && styles.hangerBtnPressedShift,
                  isHangerFocused && styles.hangerBtnFocused,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
              >
                <PixelIcon name="hanger" pixelSize={2} />
                <Text style={[styles.hangerCaption, tokens.typography.crispPixelText]}>
                  Look
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Integrated 16-Segment Pixel XP Bar + Almost-There Nudge */}
          <View style={styles.stageXpBand}>
            {isAlmostLevelUp ? (
              <View style={styles.almostUpBanner}>
                <PixelStarGlint pixelSize={1} />
                <Text style={[styles.almostUpText, tokens.typography.crispPixelText]}>
                  Almost Lv. {progression.level + 1} - {xpRemainingToNext} XP left
                </Text>
              </View>
            ) : null}
            <GraalXpBar
              level={progression.level}
              label={`XP to Lv. ${progression.level + 1}`}
              valueLabel={`${progression.xpIntoLevel} / ${progression.xpForNextLevel} XP`}
              progress={progression.levelProgress}
            />
          </View>

          {/* Primary Routine Action Pinned Directly to Hero Stage */}
          <View style={styles.stageStartBand}>
            {inProgressSession ? (
              <OakButton
                label={`Resume "${inProgressSession.routine_name_snapshot}"`}
                variant="primary"
                onPress={() =>
                  router.push({
                    pathname: "/sessions/active",
                    params: {
                      characterId: characterId ?? "",
                      sessionId: inProgressSession.id,
                      routineId: inProgressSession.routine_id ?? "",
                      routineDayId: inProgressSession.routine_day_id ?? "",
                      variantId: inProgressSession.variant_id ?? "",
                      routineName: inProgressSession.routine_name_snapshot,
                    },
                  })
                }
                leftIcon={
                  <PixelIcon
                    name="play"
                    color={tokens.colors.text.onLight}
                    accentColor={tokens.colors.semantic.gralatGold}
                    pixelSize={2}
                  />
                }
                style={styles.fullWidthBtn}
              />
            ) : latestCompletedToday ? (
              <View style={styles.completedStageStack}>
                <Pressable
                  onPress={() => router.push(`/characters/${characterId ?? ""}/history`)}
                  accessibilityRole="button"
                  accessibilityLabel="View completed workout in history"
                  style={({ pressed }) => [
                    styles.completedBanner,
                    pressed && styles.completedBannerPressed,
                  ]}
                >
                  <PixelIcon name="check" pixelSize={2} />
                  <View style={styles.completedBannerCopy}>
                    <Text
                      style={[styles.completedBannerTitle, tokens.typography.crispPixelText]}
                      numberOfLines={1}
                    >
                      {latestCompletedToday.routine_name_snapshot}
                    </Text>
                    <Text style={styles.completedBannerMeta} numberOfLines={1}>
                      Done today, {latestCompletedToday.total_sets} sets,{" "}
                      {latestCompletedToday.duration_minutes} min
                    </Text>
                  </View>
                  <PixelIcon
                    name="chevron"
                    color={tokens.colors.semantic.gralatGreenLight}
                    pixelSize={1}
                  />
                </Pressable>

                <OakButton
                  label="Log Another Workout"
                  variant="secondary"
                  onPress={() => void openRoutineChooser()}
                  style={styles.fullWidthBtn}
                />
              </View>
            ) : (
              <OakButton
                label={primaryStartLabel}
                variant="primary"
                onPress={handlePrimaryAction}
                leftIcon={
                  <PixelIcon
                    name={!workoutPlan ? "plus" : "play"}
                    color={tokens.colors.text.onLight}
                    accentColor={tokens.colors.semantic.gralatGold}
                    pixelSize={2}
                  />
                }
                style={styles.fullWidthBtn}
              />
            )}
          </View>
        </View>

        {/* UNIFIED RULED INK ADVENTURER LEDGER */}
        <View style={styles.unifiedLedgerCard}>
          <View style={styles.ledgerBioRow}>
            <View style={styles.bioStripCell}>
              <Text style={styles.bioStripLabel}>Goal</Text>
              <Text style={styles.bioStripVal} numberOfLines={1}>
                {character.goal ?? "No goal"}
              </Text>
            </View>
            <View style={styles.ledgerVertDivider} />
            <View style={styles.bioStripCell}>
              <Text style={styles.bioStripLabel}>Split</Text>
              <Text style={styles.bioStripVal} numberOfLines={1}>
                {character.training_days} days/wk
              </Text>
            </View>
          </View>

          <View style={styles.ledgerHorizRule} accessibilityElementsHidden />

          <View style={styles.ledgerStatsRow}>
            <View style={styles.inkStatCell}>
              <View style={styles.inkStatTop}>
                <PixelYinYangOrb tone="heart" pixelSize={1} />
                <Text style={[styles.inkStatNum, tokens.typography.crispPixelText]}>
                  {progressSummary?.currentStreak ?? 0}d
                </Text>
              </View>
              <Text style={styles.inkStatLabel}>Streak</Text>
            </View>

            <View style={styles.ledgerVertDivider} />

            <View style={styles.inkStatCell}>
              <View style={styles.inkStatTop}>
                <PixelIcon name="fist" pixelSize={1} />
                <Text style={[styles.inkStatNum, tokens.typography.crispPixelText]}>
                  {progressSummary?.totalWorkouts ?? 0}
                </Text>
              </View>
              <Text style={styles.inkStatLabel}>Sessions</Text>
            </View>

            <View style={styles.ledgerVertDivider} />

            <View style={styles.inkStatCell}>
              <View style={styles.inkStatTop}>
                <PixelIcon name="bomb" pixelSize={1} />
                <Text style={[styles.inkStatNum, tokens.typography.crispPixelText]}>
                  {progressSummary?.totalSets ?? 0}
                </Text>
              </View>
              <Text style={styles.inkStatLabel}>Sets</Text>
            </View>

            <View style={styles.ledgerVertDivider} />

            <View style={styles.inkStatCell}>
              <View style={styles.inkStatTop}>
                <PixelGralat color="gold" pixelSize={1} />
                <Text style={[styles.inkStatNum, tokens.typography.crispPixelText]}>
                  {formatCompactVolume(progressSummary?.totalVolumeLb ?? 0)}
                </Text>
              </View>
              <Text style={styles.inkStatLabel}>All {weightUnit}</Text>
            </View>
          </View>
        </View>

        {/* Hand-Drawn Section Divider */}
        <View style={styles.scribbleHeaderRow}>
          <Text style={[styles.inkSectionTitle, tokens.typography.crispPixelText]}>
            Training Stats
          </Text>
          <Text style={styles.tapStatHint}>Tap any stat for details</Text>
        </View>

        {/* 2x2 Pinned Dark Stat Plates with Parchment Tape & Brass Corner Tacks */}
        <View style={styles.attrGrid}>
          {progression.attributes.map((attr) => {
            const visual = ATTR_THEME[attr.key];
            const hasDelta = attr.weeklyDelta !== null && attr.weeklyDelta !== 0;
            const isPositiveDelta = (attr.weeklyDelta ?? 0) > 0;

            return (
              <Pressable
                key={attr.key}
                onPress={() => setSelectedStat(attr)}
                accessibilityRole="button"
                accessibilityLabel={`${attr.label}, ${attr.score} out of 100, Rank ${attr.rankLetter}. Tap for breakdown and tips.`}
                style={({ pressed }) => [
                  styles.attrNoteBox,
                  pressed && styles.attrNoteBoxPressed,
                  pressed && !reducedMotion && styles.attrNoteBoxShift,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
              >
                {/* Parchment tape strip pinning card to page */}
                <View style={styles.parchmentTape} accessibilityElementsHidden />
                {/* Brass corner tacks */}
                <View style={[styles.brassTack, { top: 5, left: 5 }]} accessibilityElementsHidden />
                <View style={[styles.brassTack, { top: 5, right: 5 }]} accessibilityElementsHidden />
                <View
                  style={[styles.attrTopAccent, { backgroundColor: visual.color }]}
                  accessibilityElementsHidden
                />
                <View style={styles.attrHeaderRow}>
                  <View style={styles.attrCodeCluster}>
                    <Text
                      style={[
                        styles.attrShort,
                        tokens.typography.crispPixelText,
                        { color: visual.shine },
                      ]}
                    >
                      {attr.shortLabel}
                    </Text>
                    <View
                      style={[
                        styles.attrRankChip,
                        { borderColor: visual.color },
                      ]}
                    >
                      <Text
                        style={[
                          styles.attrRankChipText,
                          tokens.typography.crispPixelText,
                          { color: visual.shine },
                        ]}
                      >
                        {attr.rankLetter}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.attrScoreCluster}>
                    {hasDelta ? (
                      <Text
                        style={[
                          styles.attrDeltaText,
                          tokens.typography.crispPixelText,
                          isPositiveDelta ? styles.deltaUp : styles.deltaDown,
                        ]}
                      >
                        {isPositiveDelta ? `+${attr.weeklyDelta}` : `${attr.weeklyDelta}`}
                      </Text>
                    ) : null}
                    <Text style={[styles.attrScore, tokens.typography.crispPixelText]}>
                      {attr.score}
                      <Text style={styles.attrScoreCap}>/100</Text>
                    </Text>
                  </View>
                </View>

                <Text style={styles.attrName} numberOfLines={1}>
                  {attr.label}
                </Text>

                <SegmentedAttributeBar
                  score={attr.score}
                  color={visual.color}
                  shine={visual.shine}
                />

                <Text style={styles.attrDetail} numberOfLines={1}>
                  {attr.detail}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </DossierBookShell>

      {/* Choose a Routine Modal */}
      <Modal
        visible={isChooserOpen}
        transparent
        animationType={reducedMotion ? "none" : "fade"}
        onRequestClose={() => {
          if (!isLoadingRoutines) {
            setIsChooserOpen(false);
          }
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={[styles.modalTitle, tokens.typography.crispPixelText]}>
              Choose a Routine
            </Text>
            <Text style={styles.modalMessage}>
              Select a routine to begin your workout.
            </Text>

            {isLoadingRoutines ? (
              <ActivityIndicator size="small" color={tokens.colors.surfaces.meadowBase} />
            ) : chooserError ? (
              <Text style={styles.modalError}>{chooserError}</Text>
            ) : availableRoutines.length > 0 ? (
              <ScrollView style={styles.routinesList}>
                {availableRoutines.map((routine) => (
                  <View key={routine.id} style={styles.routineOptionGroup}>
                    <Pressable
                      onPress={() => handleSelectRoutine(routine, null)}
                      accessibilityRole="button"
                      style={({ pressed }) => [
                        styles.routineOption,
                        pressed && styles.routineOptionPressed,
                      ]}
                    >
                      <Text style={styles.routineOptionName}>
                        {routine.name}
                        {routine.routine_variants.length > 0 ? " (Base)" : ""}
                      </Text>
                      {routine.description ? (
                        <Text style={styles.routineOptionDescription}>
                          {routine.description}
                        </Text>
                      ) : null}
                    </Pressable>

                    {routine.routine_variants.length > 0 ? (
                      <View style={styles.chooserVariantsRow}>
                        {routine.routine_variants.map((variant) => (
                          <Pressable
                            key={variant.id}
                            onPress={() => handleSelectRoutine(routine, variant)}
                            accessibilityRole="button"
                            style={({ pressed }) => [
                              styles.chooserVariantChip,
                              pressed && styles.chooserVariantChipPressed,
                            ]}
                          >
                            <Text style={styles.chooserVariantChipText}>
                              {variant.name}
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    ) : null}
                  </View>
                ))}
              </ScrollView>
            ) : (
              <Text style={styles.modalError}>
                No routines are available in this plan.
              </Text>
            )}

            <OakButton
              label="Cancel"
              variant="secondary"
              disabled={isLoadingRoutines}
              onPress={() => setIsChooserOpen(false)}
              style={styles.fullWidthBtn}
            />
          </View>
        </View>
      </Modal>

      <MoreToolsModal
        visible={isMoreToolsOpen}
        toolOrder={orderedTools}
        onClose={() => setIsMoreToolsOpen(false)}
        onSelectTool={handleOpenTool}
      />

      {/* Stat Breakdown & Coaching Modal */}
      <Modal
        visible={selectedStat !== null}
        transparent
        animationType={reducedMotion ? "none" : "fade"}
        onRequestClose={() => setSelectedStat(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            {selectedStat ? (
              <>
                <View style={styles.statModalTopRow}>
                  <Text style={[styles.modalTitle, tokens.typography.crispPixelText]}>
                    {selectedStat.shortLabel} - {selectedStat.label}
                  </Text>
                  <View style={styles.statModalRankBadge}>
                    <Text style={[styles.statModalRankText, tokens.typography.crispPixelText]}>
                      Rank {selectedStat.rankLetter}
                    </Text>
                  </View>
                </View>

                <View style={styles.statModalScoreBox}>
                  <Text style={[styles.statModalBigScore, tokens.typography.crispPixelText]}>
                    {selectedStat.score} / 100
                  </Text>
                  <Text style={styles.statModalDetail}>{selectedStat.detail}</Text>
                </View>

                <View style={styles.statModalSection}>
                  <Text style={styles.statModalLabel}>How it is scored</Text>
                  <Text style={styles.statModalBody}>{selectedStat.howItWorks}</Text>
                </View>

                <View style={styles.statModalTipBox}>
                  <Text style={styles.statModalTipHeading}>How to raise it</Text>
                  <Text style={styles.statModalTipBody}>{selectedStat.nextTip}</Text>
                </View>

                <OakButton
                  label="Got it"
                  variant="primary"
                  onPress={() => setSelectedStat(null)}
                  style={styles.fullWidthBtn}
                />
              </>
            ) : null}
          </View>
        </View>
      </Modal>

      {/* How Levels & XP Work Explainer Modal */}
      <Modal
        visible={isTierInfoOpen}
        transparent
        animationType={reducedMotion ? "none" : "fade"}
        onRequestClose={() => setIsTierInfoOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={[styles.modalTitle, tokens.typography.crispPixelText]}>
              HOW LEVELS & XP WORK
            </Text>
            <View style={styles.statModalSection}>
              <Text style={styles.statModalLabel}>Earning XP</Text>
              <Text style={styles.statModalBody}>
                First 20 valid sets per day earn 10 XP each (5 XP after 20), plus 50 XP per workout day, 25 XP for fresh exercises, 100 XP for confirmed PRs, and a weekly streak bonus.
              </Text>
            </View>
            <View style={styles.statModalSection}>
              <Text style={styles.statModalLabel}>Rank Tiers (Lv. 1–100)</Text>
              <Text style={styles.statModalBody}>
                Lv. 1–19: Tier C (Green), Lv. 20–34: Tier B (Blue), Lv. 35–54: Tier A (Gold), Lv. 55–74: Tier S (Red), Lv. 75–91: Tier SS (Obsidian), Lv. 92–100: Tier SSS (Rainbow).
              </Text>
            </View>
            <View style={styles.statModalTipBox}>
              <Text style={styles.statModalTipHeading}>
                Current Form: {progression.formRank} ({progression.formScore}/100)
              </Text>
              <Text style={styles.statModalTipBody}>
                Tier is how far you have come. Form is how you are training right now.
              </Text>
            </View>
            <OakButton
              label="Got it"
              variant="primary"
              onPress={() => setIsTierInfoOpen(false)}
              style={styles.fullWidthBtn}
            />
          </View>
        </View>
      </Modal>

      {/* Level-Up Celebration Modal */}
      <Modal
        visible={levelUpCelebration !== null}
        transparent
        animationType={reducedMotion ? "none" : "fade"}
        onRequestClose={() => setLevelUpCelebration(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.levelUpCenter}>
              <PixelGralat
                color={getGralatTierForLevel(levelUpCelebration ?? progression.level).gem}
                pixelSize={3}
              />
              <Text style={[styles.modalTitle, tokens.typography.crispPixelText]}>
                LEVEL UP!
              </Text>
              <Text style={styles.levelUpSub}>
                Reached Lv. {levelUpCelebration} — Tier{" "}
                {getGuildRankLetterForLevel(levelUpCelebration ?? progression.level)} (
                {progression.title})
              </Text>
              <Text style={styles.modalMessage}>
                Your tier progress is permanent. Keep logging workouts to reach the next Gralat crystal.
              </Text>
            </View>
            <OakButton
              label="Continue"
              variant="primary"
              onPress={() => setLevelUpCelebration(null)}
              style={styles.fullWidthBtn}
            />
          </View>
        </View>
      </Modal>

      {/* Start Workout Confirmation Modal */}
      <Modal
        visible={isStartConfirmOpen}
        transparent
        animationType={reducedMotion ? "none" : "fade"}
        onRequestClose={() => {
          if (!isStartingWorkout) {
            setIsStartConfirmOpen(false);
          }
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={[styles.modalTitle, tokens.typography.crispPixelText]}>
              {isStartingCompletedRoutineAgain
                ? "Begin Another Workout?"
                : `Start ${pendingDisplayName}?`}
            </Text>

            <Text style={styles.modalMessage}>
              {pendingRoutine?.planned_exercises?.length || 0} exercises planned.
              {"\n\n"}
              {isStartingCompletedRoutineAgain
                ? `You completed ${pendingDisplayName} today. Start another session?`
                : "Your session and workout timer will begin once you confirm."}
            </Text>

            <View style={styles.modalActionsRow}>
              <OakButton
                label="Cancel"
                variant="secondary"
                disabled={isStartingWorkout}
                onPress={() => setIsStartConfirmOpen(false)}
                style={styles.modalActionBtn}
              />
              <OakButton
                label={isStartingWorkout ? "Starting..." : "Begin"}
                variant="primary"
                disabled={isStartingWorkout}
                onPress={() => void handleConfirmStart()}
                style={styles.modalActionBtn}
              />
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  stateBox: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: tokens.spacing.xl,
    gap: tokens.spacing.md,
  },
  stateTitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    textAlign: "center",
  },
  stateText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
    textAlign: "center",
  },
  pageStampBadge: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
  pageStampText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },

  /* CENTERPIECE HERO SPRITE DIORAMA STAGE */
  heroCenterStageCard: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    overflow: "hidden",
    ...tokens.elevation.flat,
  },
  stageInnerRim: {
    position: "absolute",
    top: 2,
    left: 2,
    right: 2,
    bottom: 2,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.trimOak,
    opacity: 0.45,
    zIndex: 12,
  },
  stageCorner: {
    position: "absolute",
    width: 7,
    height: 7,
    borderColor: tokens.colors.semantic.gralatGold,
    zIndex: 14,
  },
  cornerTL: { top: 4, left: 4, borderTopWidth: 2, borderLeftWidth: 2 },
  cornerTR: { top: 4, right: 4, borderTopWidth: 2, borderRightWidth: 2 },
  dioramaViewport: {
    position: "relative",
    minHeight: 222,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: tokens.spacing.sm + 4,
    paddingTop: tokens.spacing.md + 4,
    paddingBottom: tokens.spacing.md + 4,
    overflow: "hidden",
  },
  skyBandTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 78,
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  skyBandMid: {
    position: "absolute",
    top: 78,
    left: 0,
    right: 0,
    bottom: 62,
    backgroundColor: tokens.colors.surfaces.hudBase,
  },
  starDot: {
    position: "absolute",
    width: 2,
    height: 2,
    backgroundColor: tokens.colors.text.mutedOnDark,
    opacity: 0.6,
  },
  starDotBright: {
    position: "absolute",
    width: 3,
    height: 3,
    backgroundColor: tokens.colors.semantic.gralatGoldLight,
    opacity: 0.85,
  },
  starGlintWrap: {
    position: "absolute",
    top: 26,
    left: 118,
    opacity: 0.9,
  },
  courtyardWall: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 62,
    zIndex: 1,
  },
  merlonsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 6,
  },
  merlonBlock: {
    width: 18,
    height: 8,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  wallBaseStrip: {
    height: 16,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderTopWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  lanternPostWrap: {
    position: "absolute",
    right: 26,
    bottom: 54,
    alignItems: "center",
    zIndex: 2,
  },
  lanternHalo: {
    position: "absolute",
    top: -6,
    width: 34,
    height: 34,
    backgroundColor: tokens.colors.overlays.torch,
  },
  lanternPostStem: {
    width: 4,
    height: 16,
    marginTop: -2,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  turfFloor: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 62,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderTopWidth: 2,
    borderTopColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
  },
  turfTopEdge: {
    width: "100%",
    height: 6,
    backgroundColor: tokens.colors.surfaces.meadowBase,
  },
  turfTuft: {
    position: "absolute",
    width: 8,
    height: 3,
    backgroundColor: tokens.colors.surfaces.meadowLight,
    opacity: 0.45,
  },
  heroSteppingStone: {
    position: "absolute",
    bottom: 16,
    width: 96,
    height: 20,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  steppingStoneHighlight: {
    height: 4,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
  },
  stageLeftHud: {
    width: 76,
    alignItems: "flex-start",
    justifyContent: "space-between",
    alignSelf: "stretch",
    zIndex: 4,
  },
  stageLevelTag: {
    backgroundColor: tokens.colors.semantic.heartRed,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  stageLevelText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  stageMedallionWrap: {
    width: 72,
    height: 72,
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
  },
  medallionContent: {
    position: "absolute",
    inset: 0,
    zIndex: 5,
    alignItems: "center",
    justifyContent: "center",
  },
  heroCenterWrap: {
    position: "relative",
    alignSelf: "stretch",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 6,
    paddingHorizontal: tokens.spacing.xs,
    zIndex: 6,
  },
  heroSpritePressed: {
    transform: [{ scale: 0.97 }, { translateY: 2 }],
  },
  heroSpriteFocused: {
    borderWidth: 1,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  heroAuraGlow: {
    position: "absolute",
    bottom: 8,
    width: 96,
    height: 96,
    backgroundColor: tokens.colors.overlays.torch,
  },
  heroDimmed: {
    opacity: 0.72,
  },
  heroGroundShadow: {
    position: "absolute",
    bottom: 2,
    width: 66,
    height: 10,
    backgroundColor: tokens.colors.hardware.pixelInk,
    opacity: 0.6,
  },
  customAvatarFrame: {
    width: 84,
    height: 92,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    overflow: "hidden",
  },
  customAvatarImage: {
    width: "100%",
    height: "100%",
  },
  stageRightHud: {
    width: 76,
    alignItems: "flex-end",
    justifyContent: "flex-start",
    alignSelf: "stretch",
    zIndex: 4,
  },
  hangerBtn: {
    width: 52,
    minHeight: 52,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.surfaces.oakBase,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 4,
    gap: 2,
    ...tokens.elevation.flat,
  },
  hangerCaption: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    lineHeight: 11,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  hangerBtnPressed: {
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  hangerBtnPressedShift: {
    transform: [{ scale: 0.96 }, { translateY: 2 }],
  },
  hangerBtnFocused: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  stageXpBand: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: tokens.spacing.sm + 2,
    paddingVertical: tokens.spacing.sm,
    gap: 6,
  },
  almostUpBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: 1,
    borderColor: tokens.colors.semantic.gralatGold,
    paddingVertical: 3,
    paddingHorizontal: tokens.spacing.sm,
  },
  almostUpText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGoldLight,
  },
  stageStartBand: {
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.sm,
  },
  completedStageStack: {
    gap: tokens.spacing.sm,
  },
  completedBanner: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.semantic.gralatGreen,
    paddingHorizontal: tokens.spacing.sm + 2,
    paddingVertical: tokens.spacing.xs + 2,
  },
  completedBannerPressed: {
    backgroundColor: tokens.colors.surfaces.meadowBase,
  },
  completedBannerCopy: {
    flex: 1,
    gap: 1,
  },
  completedBannerTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  completedBannerMeta: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.semantic.gralatGreenLight,
  },

  /* UNIFIED RULED INK ADVENTURER LEDGER */
  unifiedLedgerCard: {
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    overflow: "hidden",
  },
  ledgerBioRow: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
  },
  ledgerHorizRule: {
    height: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  ledgerStatsRow: {
    flexDirection: "row",
    alignItems: "stretch",
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  ledgerVertDivider: {
    width: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  bioStripCell: {
    flex: 1,
    alignItems: "center",
    paddingVertical: tokens.spacing.xs + 2,
    paddingHorizontal: 4,
    gap: 1,
  },
  bioStripLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
  bioStripVal: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  inkStatCell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: tokens.spacing.xs + 3,
    gap: 2,
  },
  inkStatTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  inkStatNum: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  inkStatLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },

  /* Hand-Drawn Section Divider */
  scribbleHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 1,
    borderBottomColor: tokens.colors.surfaces.oakDark,
    paddingBottom: 3,
    marginBottom: -2,
  },
  inkSectionTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  tapStatHint: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  doodleCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    opacity: 0.75,
  },

  /* 2x2 Pinned Dark Stat Plates */
  attrGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
    paddingTop: 2,
  },
  attrNoteBox: {
    width: "47%",
    flexGrow: 1,
    minHeight: 48,
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingTop: tokens.spacing.sm + 5,
    paddingHorizontal: tokens.spacing.sm,
    paddingBottom: tokens.spacing.sm,
    gap: tokens.spacing.xs,
    ...tokens.elevation.flat,
  },
  parchmentTape: {
    position: "absolute",
    top: -4,
    alignSelf: "center",
    width: 28,
    height: 7,
    backgroundColor: tokens.colors.surfaces.oakLight,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    zIndex: 6,
  },
  brassTack: {
    position: "absolute",
    width: 3,
    height: 3,
    backgroundColor: tokens.colors.semantic.gralatGold,
    zIndex: 5,
  },
  attrNoteBoxPressed: {
    backgroundColor: tokens.colors.surfaces.hudRaised,
  },
  attrNoteBoxShift: {
    transform: [{ scale: 0.97 }],
  },
  attrTopAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  attrHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
  },
  attrCodeCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  attrRankChip: {
    borderWidth: 1,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  attrRankChipText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
  },
  attrScoreCluster: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 4,
  },
  attrDeltaText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
  },
  deltaUp: {
    color: tokens.colors.semantic.gralatGreenLight,
  },
  deltaDown: {
    color: tokens.colors.semantic.heartRedLight,
  },
  attrScoreCap: {
    fontSize: 10,
    color: tokens.colors.text.mutedOnDark,
  },
  attrShort: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
  },
  attrName: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  attrScore: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  attrBarTrack: {
    flexDirection: "row",
    gap: 2,
    height: 9,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 1,
  },
  attrBarSeg: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    position: "relative",
  },
  attrBarShine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2,
  },
  attrDetail: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "600",
    color: tokens.colors.text.onDark,
  },
  statModalTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  statModalRankBadge: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.semantic.gralatGold,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 3,
  },
  statModalRankText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  statModalScoreBox: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.sm + 2,
    alignItems: "center",
    gap: 2,
  },
  statModalBigScore: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGoldLight,
  },
  statModalDetail: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "600",
    color: tokens.colors.text.onDark,
  },
  statModalSection: {
    gap: 2,
  },
  statModalLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  statModalBody: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
  statModalTipBox: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.semantic.gralatGreen,
    padding: tokens.spacing.sm + 2,
    gap: 2,
  },
  statModalTipHeading: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
  },
  statModalTipBody: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.onDark,
  },
  levelUpCenter: {
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  levelUpSub: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    fontWeight: "700",
    color: tokens.colors.surfaces.meadowDeep,
    textAlign: "center",
  },
  fullWidthBtn: {
    width: "100%",
  },

  /* Graal-Classic Modals */
  modalOverlay: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.modalScrim,
    justifyContent: "center",
    alignItems: "center",
    padding: tokens.spacing.md,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    maxHeight: "82%",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.md,
    gap: tokens.spacing.sm + 4,
  },
  modalTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    textAlign: "center",
  },
  modalMessage: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
    textAlign: "center",
  },
  modalError: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.heartRed,
    textAlign: "center",
  },
  routinesList: {
    flexGrow: 0,
    maxHeight: 280,
  },
  routineOptionGroup: {
    marginBottom: tokens.spacing.sm,
    gap: tokens.spacing.xs,
  },
  routineOption: {
    minHeight: 48,
    padding: tokens.spacing.sm + 2,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    justifyContent: "center",
  },
  routineOptionPressed: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  routineOptionName: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  routineOptionDescription: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
    marginTop: 2,
  },
  chooserVariantsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.xs,
    paddingLeft: tokens.spacing.sm,
  },
  chooserVariantChip: {
    minHeight: 36,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.semantic.gralatGreen,
    borderRadius: tokens.radii.pixel,
    justifyContent: "center",
  },
  chooserVariantChipPressed: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  chooserVariantChipText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
  },
  modalActionsRow: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
    marginTop: tokens.spacing.xs,
  },
  modalActionBtn: {
    flex: 1,
  },
});
