import { useEffect, useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { getSpriteSkinById } from "../../src/modules/rpg/achievements";
import { tokens } from "../../src/theme/tokens";
import { PixelIcon, PixelSprite, PixelStarGlint } from "./PixelArt";
import { SLIME_SPRITES, TENSURA_SLIME_SPRITES } from "./pixelSprites";

export const HERO_RUN_FRAME_A: readonly string[] = [
  "......KKKKKKKK......",
  "....KKHhHHHHhHKK....",
  "...KHHhHHHHHHhHHK...",
  "..KHHHHHHHHHHHHHHK..",
  "..KRRRRrRRRRrRRRRK..",
  "..KHHKKKKKKKKKKHHK..",
  "...KKSSSSSSSSSSKHK..",
  "...KSSSSSSKSSKSSKK..",
  "...KSSSSSSKSSKSSK...",
  "....KSSSSSSSSsSSK...",
  ".....KKSSSSSSSSK....",
  "......KKKKKKKKK.....",
  ".....KRRtTTTTtRK....",
  "....KRTtTTTTTTtTK...",
  "...KSTTTTTTTTTTTSK..",
  "...KSSKTTdTTdTKSSK..",
  "....KKBBBBGGBBBKK...",
  ".....KddTTTTTTddK...",
  "....KdddddddddddK...",
  "...KKKddKK..KddKK...",
  "..KBBK.......KBBK...",
  "..KKKK.......KKKK...",
  "....................",
];

export const HERO_RUN_FRAME_B: readonly string[] = [
  "....................",
  "......KKKKKKKK......",
  "....KKHhHHHHhHKK....",
  "...KHHhHHHHHHhHHK...",
  "..KHHHHHHHHHHHHHHK..",
  "..KRRRRrRRRRrRRRRK..",
  "..KHHKKKKKKKKKKHHK..",
  "...KKSSSSSSSSSSKHK..",
  "...KSSSSSSKSSKSSKK..",
  "...KSSSSSSKSSKSSK...",
  "....KSSSSSSSSsSSK...",
  ".....KKSSSSSSSSK....",
  "......KKKKKKKKK.....",
  ".....KRRtTTTTtRK....",
  "....KRTtTTTTTTtTK...",
  "....KTTTTTTTTTTTK...",
  ".....KTTdTTdTTKSK...",
  ".....KBBBBGGBBBK....",
  ".....KddTTTTTTddK...",
  "......KddddddddK....",
  "......KKddKKddKK....",
  ".......KBBKKBBK.....",
  ".......KKKKKKKK.....",
];

export const HERO_PANT_FRAME_A: readonly string[] = [
  "....................",
  ".......KKKKKKKK.....",
  ".....KKHhHHHHhHKK...",
  "....KHHhHHHHHHhHHK..",
  "...KHHHHHHHHHHHHHHK.",
  "...KRRRRrRRRRrRRRRK.",
  "...KHHKKKKKKKKKKHHK.",
  "....KKWSSSSSSSSSKHK.",
  "....KWWSSSSKSSKSSKK.",
  "....KSSSSSSKSSKSSK..",
  ".....KSSSSSSKKSSK...",
  "......KKSSSSSSSSK...",
  ".......KKKKKKKKK....",
  ".....KRRtTTTTtRK....",
  "....KRTtTTTTTTtTK...",
  "...KTTTTTTTTTTTTTK..",
  "...KTTKSSdTTdSSKTTK.",
  "....KKBBBBGGBBBKK...",
  ".....KddKSSKSSddK...",
  ".....KddddKKddddK...",
  ".....KKddK..KddKK...",
  ".....KBBBK..KBBBK...",
  ".....KKKKK..KKKKK...",
];

export const HERO_PANT_FRAME_B: readonly string[] = [
  "....................",
  "....................",
  ".......KKKKKKKK.....",
  ".....KKHhHHHHhHKK...",
  "....KHHhHHHHHHhHHK..",
  "...KHHHHHHHHHHHHHHK.",
  "...KRRRRrRRRRrRRRRK.",
  "...KHHKKKKKKKKKKHHK.",
  "....KKSSSSSSSSSSKHK.",
  "....KWWSSSSKSSKSSKK.",
  "....KWSSSSSKSSKSSK.P",
  ".....KSSSSSSKKSSKPP.",
  "......KKSSSSSSSSK.P.",
  ".......KKKKKKKKK....",
  ".....KRRtTTTTtRK....",
  "....KRTtTTTTTTtTK...",
  "...KTTKSSdTTdSSKTTK.",
  "....KKBBBBGGBBBKK...",
  ".....KddKSSKSSddK...",
  ".....KddddKKddddK...",
  ".....KKddK..KddKK...",
  ".....KBBBK..KBBBK...",
  ".....KKKKK..KKKKK...",
];

export const HERO_PALETTE: Record<string, string> = {
  K: tokens.colors.hardware.pixelInk,
  H: tokens.colors.surfaces.hudBase,
  h: tokens.colors.surfaces.hudRaised,
  R: tokens.colors.semantic.heartRed,
  r: tokens.colors.semantic.heartRedLight,
  S: tokens.colors.surfaces.oakLight,
  s: tokens.colors.surfaces.oakBase,
  T: tokens.colors.surfaces.meadowBase,
  t: tokens.colors.semantic.gralatGreenLight,
  d: tokens.colors.surfaces.meadowDeep,
  B: tokens.colors.surfaces.oakDark,
  G: tokens.colors.semantic.gralatGold,
  W: tokens.colors.semantic.pondBlueLight,
  P: tokens.colors.text.onDark,
};

export const PIXEL_TREE_ROWS: readonly string[] = [
  "...KKKK...",
  "..KLLGGK..",
  ".KLLGGGGK.",
  "KLGGGGDDGK",
  "KGGGDDDDGK",
  ".KKDDDDKK.",
  "...KBBK...",
  "...KBBK...",
  "..KKKKKK..",
];

export const TREE_PALETTE: Record<string, string> = {
  K: tokens.colors.hardware.pixelInk,
  L: tokens.colors.semantic.gralatGreenLight,
  G: tokens.colors.surfaces.meadowBase,
  D: tokens.colors.surfaces.meadowDeep,
  B: tokens.colors.surfaces.oakDark,
};

export const PIXEL_BUSH_ROWS: readonly string[] = [
  "..KKKKKK..",
  ".KLLGGGGK.",
  "KLGGGGDDGK",
  "KDDDDDDDDK",
  ".KKKKKKKK.",
];

export const PIXEL_CASTLE_TOWER_ROWS: readonly string[] = [
  "KK.KK.KK",
  "KKKKKKKK",
  ".KDDDDK.",
  ".KDKGDK.",
  ".KDDDDK.",
  ".KDDDDK.",
  ".KDKGDK.",
  ".KDDDDK.",
  "KKKKKKKK",
];

export const CASTLE_PALETTE: Record<string, string> = {
  K: tokens.colors.hardware.pixelInk,
  D: tokens.colors.surfaces.hudRaised,
  G: tokens.colors.semantic.gralatGold,
};

export const PIXEL_SIGNPOST_ROWS: readonly string[] = [
  "..KKKKKK..",
  ".KLLLLBBK.",
  ".KBBBBBBK.",
  "..KKKKKK..",
  "....KK....",
  "....KK....",
  "...KKKK...",
];

export const SIGNPOST_PALETTE: Record<string, string> = {
  K: tokens.colors.hardware.pixelInk,
  L: tokens.colors.surfaces.oakLight,
  B: tokens.colors.surfaces.oakBase,
};

const SCROLL_TILE_WIDTH = 320;
const PROGRESS_SEGMENTS = 16;

export interface AdventureRunnerBannerProps {
  routineName: string;
  elapsedLabel: string;
  completedSets: number;
  totalSets: number;
  restSecondsLeft: number;
  restJustFinished?: boolean;
  characterSprite?: "hero" | "slime";
  onStartRest: (seconds: number) => void;
  onAdjustRest?: (deltaSeconds: number) => void;
  onSkipRest: () => void;
  onDismissRestDone?: () => void;
  equippedSpriteSkin?: string | null;
}

function SceneryTile({ variant }: { variant: number }) {
  return (
    <View style={styles.sceneryTile} accessibilityElementsHidden>
      {/* Distant medieval hills & castle watchtowers */}
      <View style={[styles.farHill, { left: 8, width: 88, height: 22 }]} />
      <View style={[styles.farHill, { left: 126, width: 108, height: 28 }]} />
      <View style={[styles.farHill, { left: 244, width: 70, height: 20 }]} />

      <View style={[styles.propItem, { left: 162, bottom: 52 }]}>
        <PixelSprite rows={PIXEL_CASTLE_TOWER_ROWS} palette={CASTLE_PALETTE} pixelSize={2} />
      </View>

      {/* Medieval countryside trees, bushes, wooden signpost & lantern */}
      <View style={[styles.propItem, { left: 24, bottom: 28 }]}>
        <PixelSprite rows={PIXEL_TREE_ROWS} palette={TREE_PALETTE} pixelSize={2} />
      </View>
      <View style={[styles.propItem, { left: 96, bottom: 28 }]}>
        <PixelSprite rows={PIXEL_BUSH_ROWS} palette={TREE_PALETTE} pixelSize={2} />
      </View>
      <View style={[styles.propItem, { left: 138, bottom: 26 }]}>
        <PixelSprite rows={PIXEL_SIGNPOST_ROWS} palette={SIGNPOST_PALETTE} pixelSize={2} />
      </View>
      <View style={[styles.propItem, { left: 204, bottom: 28 }]}>
        <PixelSprite rows={PIXEL_TREE_ROWS} palette={TREE_PALETTE} pixelSize={2} />
      </View>

      {/* Medieval trail lantern post */}
      <View style={[styles.roadLantern, { left: 270, bottom: 26 }]}>
        <View style={styles.lanternGlow} />
        <PixelIcon name="lantern" pixelSize={2} />
        <View style={styles.lanternPost} />
      </View>

      {/* Natural medieval dirt trail pebbles & wildflower specks */}
      <View key={`${variant}-p1`} style={[styles.trailPebble, { left: 18, bottom: 8 }]} />
      <View key={`${variant}-p2`} style={[styles.trailPebbleSmall, { left: 66, bottom: 4 }]} />
      <View key={`${variant}-p3`} style={[styles.trailGrassTuft, { left: 112, bottom: 15 }]} />
      <View key={`${variant}-p4`} style={[styles.trailPebble, { left: 168, bottom: 6 }]} />
      <View key={`${variant}-p5`} style={[styles.trailFlower, { left: 224, bottom: 22 }]} />
      <View key={`${variant}-p6`} style={[styles.trailPebbleSmall, { left: 254, bottom: 9 }]} />
      <View key={`${variant}-p7`} style={[styles.trailGrassTuft, { left: 294, bottom: 15 }]} />
    </View>
  );
}

export function AdventureRunnerBanner({
  routineName,
  elapsedLabel,
  completedSets,
  totalSets,
  restSecondsLeft,
  restJustFinished = false,
  characterSprite = "slime",
  equippedSpriteSkin,
  onStartRest,
  onAdjustRest,
  onSkipRest,
  onDismissRestDone,
}: AdventureRunnerBannerProps) {
  const reducedMotion = useReducedMotion();
  const [walkFrame, setWalkFrame] = useState(0);
  const [isStageCollapsed, setIsStageCollapsed] = useState(false);
  const scrollX = useSharedValue(0);

  const isResting = restSecondsLeft > 0;
  const pct = totalSets > 0 ? Math.min(100, Math.round((completedSets / totalSets) * 100)) : 0;
  const filledSegments = Math.round((pct / 100) * PROGRESS_SEGMENTS);

  // Seamless linear world scroll: pauses in place during rest and resumes smoothly after
  useEffect(() => {
    if (reducedMotion || isResting) {
      cancelAnimation(scrollX);
      return;
    }

    const currentOffset = scrollX.value % SCROLL_TILE_WIDTH;
    const remainingDistance = SCROLL_TILE_WIDTH + currentOffset;
    const firstLegDuration = Math.max(
      50,
      Math.round((remainingDistance / SCROLL_TILE_WIDTH) * 4600)
    );

    scrollX.value = withSequence(
      withTiming(-SCROLL_TILE_WIDTH, {
        duration: firstLegDuration,
        easing: Easing.linear,
      }),
      withTiming(0, { duration: 0 }),
      withRepeat(
        withTiming(-SCROLL_TILE_WIDTH, {
          duration: 4600,
          easing: Easing.linear,
        }),
        -1,
        false
      )
    );
  }, [isResting, reducedMotion, scrollX]);

  // Crisp 2-frame animation: brisk walk/hop while training, rhythmic pant/rest while resting
  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    const intervalMs =
      characterSprite === "slime"
        ? isResting
          ? 560
          : 260
        : isResting
          ? 520
          : 240;
    const timer = setInterval(() => {
      setWalkFrame((prev) => (prev === 0 ? 1 : 0));
    }, intervalMs);
    return () => clearInterval(timer);
  }, [characterSprite, isResting, reducedMotion]);

  const activeFrame = reducedMotion ? 0 : walkFrame;
  const resolvedSkin = equippedSpriteSkin
    ? getSpriteSkinById(equippedSpriteSkin)
    : null;
  const isTensura = resolvedSkin?.spriteSet === "tensura";
  const slimeSpriteBank = isTensura ? TENSURA_SLIME_SPRITES : SLIME_SPRITES;
  const slimeFrameObj = isResting
    ? activeFrame === 0
      ? slimeSpriteBank.restA
      : slimeSpriteBank.restB
    : activeFrame === 0
      ? slimeSpriteBank.hopA
      : slimeSpriteBank.hopB;

  const slimeCustomPalette =
    !isTensura && resolvedSkin
      ? {
          K: tokens.colors.hardware.pixelInk,
          D: resolvedSkin.deep,
          S: resolvedSkin.shade,
          B: resolvedSkin.main,
          L: resolvedSkin.light,
          W: tokens.colors.text.onDark,
        }
      : slimeFrameObj.palette;

  const activeSprite =
    characterSprite === "slime"
      ? {
          rows: slimeFrameObj.rows,
          palette: slimeCustomPalette,
        }
      : {
          rows: isResting
            ? activeFrame === 0
              ? HERO_PANT_FRAME_A
              : HERO_PANT_FRAME_B
            : activeFrame === 0
              ? HERO_RUN_FRAME_A
              : HERO_RUN_FRAME_B,
          palette: HERO_PALETTE,
        };

  const parallaxStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: scrollX.value }],
  }));

  const restMin = Math.floor(restSecondsLeft / 60);
  const restSec = restSecondsLeft % 60;
  const restFormatted = `${restMin}:${String(restSec).padStart(2, "0")}`;

  return (
    <View style={styles.bannerOuter}>
      {/* Brass corner trims */}
      <View style={[styles.cornerPin, styles.pinTL]} accessibilityElementsHidden />
      <View style={[styles.cornerPin, styles.pinTR]} accessibilityElementsHidden />

      {/* Top HUD Row: Routine Name + Live Elapsed Clock + Set Counter */}
      <View style={styles.hudTopRow}>
        <View style={styles.hudLeftCol}>
          <Text style={styles.trainingLabel}>You&apos;re training</Text>
          <Text
            style={[styles.routineTitle, tokens.typography.crispPixelText]}
            numberOfLines={1}
          >
            {routineName}
          </Text>
        </View>

        <View style={styles.hudRightCol}>
          <View style={styles.hudClockToggleRow}>
            <Text style={[styles.elapsedClock, tokens.typography.crispPixelText]}>
              {elapsedLabel}
            </Text>
            <Pressable
              onPress={() => setIsStageCollapsed((prev) => !prev)}
              accessibilityRole="button"
              accessibilityLabel={isStageCollapsed ? "Show walking scene" : "Hide walking scene"}
              style={({ pressed }) => [
                styles.stageToggleChip,
                pressed && styles.stageToggleChipPressed,
              ]}
            >
              <Text style={[styles.stageToggleText, tokens.typography.crispPixelText]}>
                {isStageCollapsed ? "Show" : "Hide"}
              </Text>
            </Pressable>
          </View>
          <Text style={styles.setsCountText}>
            {completedSets}/{totalSets} sets ({pct}%)
          </Text>
        </View>
      </View>

      {/* Side-Scrolling Pixel Adventure Stage */}
      {!isStageCollapsed ? (
      <View style={styles.runnerViewport}>
        {/* Starry sky backdrop */}
        <View style={styles.skyTop} accessibilityElementsHidden />
        <View style={styles.skyMid} accessibilityElementsHidden />
        <View style={[styles.starDot, { top: 12, left: 42 }]} accessibilityElementsHidden />
        <View style={[styles.starDot, { top: 20, right: 64 }]} accessibilityElementsHidden />
        <View style={styles.starGlintPos} accessibilityElementsHidden>
          <PixelStarGlint pixelSize={1} />
        </View>

        {/* Looping World Scenery Track (2 identical seamless 320px tiles) */}
        <Animated.View style={[styles.sceneryTrack, parallaxStyle]}>
          <SceneryTile variant={0} />
          <SceneryTile variant={1} />
        </Animated.View>

        {/* Meadow Turf & Cobble Road Base */}
        <View style={styles.groundLayer} accessibilityElementsHidden>
          <View style={styles.turfLip} />
          <View style={styles.roadBand} />
        </View>

        {/* Center Character Sprite: Walks/hops while training, pauses & rests during rest */}
        <View style={styles.heroCenterAnchor}>
          <View style={styles.heroShadow} accessibilityElementsHidden />
          <PixelSprite
            rows={activeSprite.rows}
            palette={activeSprite.palette}
            pixelSize={3}
            accessibilityLabel={
              characterSprite === "slime"
                ? isResting
                  ? "Slime dummy resting"
                  : "Slime dummy hopping"
                : isResting
                  ? "Adventurer resting and catching breath"
                  : "Adventurer walking through meadow"
            }
          />
        </View>

        {/* Subtle status badge inside stage */}
        <View style={styles.stageModeChip}>
          <Text style={[styles.stageModeText, tokens.typography.crispPixelText]}>
            {isResting ? "RESTING" : "TRAINING"}
          </Text>
        </View>
      </View>
      ) : null}

      {/* 16-Segment Workout Completion Bar with Moving Stick-Figure & Finish Flag */}
      <View style={styles.progressTrackRow}>
        <View style={styles.progressBarColumn}>
          {/* Moving stick-figure runner indicator above the bar */}
          <View style={styles.stickRunnerLane} accessibilityElementsHidden>
            <View
              style={[
                styles.stickRunnerAnchor,
                { left: `${Math.min(92, Math.max(0, pct))}%` },
              ]}
            >
              <PixelIcon name="stickRunner" pixelSize={2} />
            </View>
          </View>

          <View style={styles.progressBarWrap} accessibilityElementsHidden>
            {Array.from({ length: PROGRESS_SEGMENTS }).map((_, idx) => {
              const isFilled = idx < filledSegments;
              return (
                <View
                  key={idx}
                  style={[
                    styles.progressSeg,
                    isFilled && styles.progressSegFilled,
                  ]}
                >
                  {isFilled ? <View style={styles.progressSegShine} /> : null}
                </View>
              );
            })}
          </View>
        </View>

        <View style={styles.finishFlagSlot} accessibilityElementsHidden>
          <PixelIcon name="finishFlag" pixelSize={2} />
        </View>
      </View>

      {/* Integrated Rest Timer Bar */}
      {!isResting && restJustFinished ? (
        <Pressable
          onPress={onDismissRestDone}
          accessibilityRole="button"
          accessibilityLabel="Rest complete, tap to dismiss"
          style={({ pressed }) => [
            styles.restTimerBar,
            styles.restDoneBar,
            pressed && styles.restPresetPressed,
            Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
          ]}
        >
          <View style={styles.restLeftCluster}>
            <PixelIcon
              name="check"
              color={tokens.colors.semantic.gralatGreenLight}
              pixelSize={1}
            />
            <Text style={[styles.restDoneText, tokens.typography.crispPixelText]}>
              Rest complete! Next set ready
            </Text>
          </View>
          <Text style={[styles.restPresetText, tokens.typography.crispPixelText]}>
            OK
          </Text>
        </Pressable>
      ) : (
        <View style={styles.restTimerBar}>
          <View style={styles.restLeftCluster}>
            <PixelIcon
              name={isResting ? "moon" : "lantern"}
              color={
                isResting
                  ? tokens.colors.semantic.gralatGoldLight
                  : tokens.colors.text.mutedOnDark
              }
              pixelSize={1}
            />
            <Text style={[styles.restLabel, tokens.typography.crispPixelText]}>
              {isResting ? `Rest ${restFormatted}` : "Rest timer"}
            </Text>
          </View>

          {isResting ? (
            <View style={styles.restPresetsRow}>
              {onAdjustRest ? (
                <Pressable
                  onPress={() => onAdjustRest(-15)}
                  accessibilityRole="button"
                  accessibilityLabel="Subtract 15 seconds rest"
                  style={({ pressed }) => [
                    styles.restPresetBtn,
                    pressed && styles.restPresetPressed,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                >
                  <Text style={[styles.restPresetText, tokens.typography.crispPixelText]}>
                    -15s
                  </Text>
                </Pressable>
              ) : null}
              <Pressable
                onPress={() =>
                  onAdjustRest ? onAdjustRest(15) : onStartRest(restSecondsLeft + 15)
                }
                accessibilityRole="button"
                accessibilityLabel="Add 15 seconds rest"
                style={({ pressed }) => [
                  styles.restPresetBtn,
                  pressed && styles.restPresetPressed,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
              >
                <Text style={[styles.restPresetText, tokens.typography.crispPixelText]}>
                  +15s
                </Text>
              </Pressable>
              <Pressable
                onPress={onSkipRest}
                accessibilityRole="button"
                accessibilityLabel="Skip rest timer"
                style={({ pressed }) => [
                  styles.restSkipBtn,
                  pressed && styles.restPresetPressed,
                  Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                ]}
              >
                <Text style={[styles.restSkipText, tokens.typography.crispPixelText]}>
                  Skip
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.restPresetsRow}>
              {[60, 90, 120].map((sec) => (
                <Pressable
                  key={sec}
                  onPress={() => onStartRest(sec)}
                  accessibilityRole="button"
                  accessibilityLabel={`Start ${sec} second rest timer`}
                  style={({ pressed }) => [
                    styles.restPresetBtn,
                    pressed && styles.restPresetPressed,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                >
                  <Text style={[styles.restPresetText, tokens.typography.crispPixelText]}>
                    {sec}s
                  </Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bannerOuter: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderBottomWidth: tokens.borders.frameStandardWidth,
    borderBottomColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: tokens.spacing.md,
    paddingTop: tokens.spacing.sm + 2,
    paddingBottom: tokens.spacing.sm + 4,
    gap: tokens.spacing.sm,
  },
  cornerPin: {
    position: "absolute",
    width: 6,
    height: 6,
    borderColor: tokens.colors.semantic.gralatGold,
    zIndex: 10,
  },
  pinTL: { top: 4, left: 4, borderTopWidth: 2, borderLeftWidth: 2 },
  pinTR: { top: 4, right: 4, borderTopWidth: 2, borderRightWidth: 2 },
  hudTopRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  hudLeftCol: {
    flex: 1,
    gap: 1,
  },
  trainingLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "600",
    color: tokens.colors.semantic.gralatGreenLight,
  },
  routineTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  hudRightCol: {
    alignItems: "flex-end",
    gap: 1,
  },
  hudClockToggleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.xs + 2,
  },
  stageToggleChip: {
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.trimOak,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  stageToggleChipPressed: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  stageToggleText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 14,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnDark,
  },
  elapsedClock: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGoldLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  setsCountText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnDark,
    fontVariant: ["lining-nums", "tabular-nums"],
  },

  /* Side-Scrolling Adventure Stage */
  runnerViewport: {
    height: 112,
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    overflow: "hidden",
  },
  skyTop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 36,
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  skyMid: {
    position: "absolute",
    top: 36,
    left: 0,
    right: 0,
    bottom: 28,
    backgroundColor: tokens.colors.surfaces.hudBase,
  },
  starDot: {
    position: "absolute",
    width: 2,
    height: 2,
    backgroundColor: tokens.colors.text.mutedOnDark,
    opacity: 0.7,
  },
  starGlintPos: {
    position: "absolute",
    top: 14,
    right: 112,
  },
  sceneryTrack: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: SCROLL_TILE_WIDTH * 2,
    flexDirection: "row",
    zIndex: 2,
  },
  sceneryTile: {
    width: SCROLL_TILE_WIDTH,
    height: "100%",
    position: "relative",
  },
  farHill: {
    position: "absolute",
    bottom: 28,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  propItem: {
    position: "absolute",
    zIndex: 3,
  },
  roadLantern: {
    position: "absolute",
    alignItems: "center",
    zIndex: 3,
  },
  lanternGlow: {
    position: "absolute",
    top: -6,
    width: 28,
    height: 28,
    backgroundColor: tokens.colors.overlays.torch,
  },
  lanternPost: {
    width: 4,
    height: 12,
    marginTop: -2,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  trailPebble: {
    position: "absolute",
    width: 6,
    height: 4,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    zIndex: 4,
  },
  trailPebbleSmall: {
    position: "absolute",
    width: 4,
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakBase,
    zIndex: 4,
  },
  trailGrassTuft: {
    position: "absolute",
    width: 8,
    height: 3,
    backgroundColor: tokens.colors.surfaces.meadowLight,
    zIndex: 4,
  },
  trailFlower: {
    position: "absolute",
    width: 4,
    height: 4,
    backgroundColor: tokens.colors.semantic.gralatGoldLight,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    zIndex: 4,
  },
  groundLayer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 30,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderTopWidth: 2,
    borderTopColor: tokens.colors.hardware.pixelInk,
    zIndex: 1,
  },
  turfLip: {
    height: 8,
    backgroundColor: tokens.colors.surfaces.meadowBase,
  },
  roadBand: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: 14,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderTopWidth: 2,
    borderTopColor: tokens.colors.surfaces.meadowDeep,
  },
  heroCenterAnchor: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 6,
  },
  heroShadow: {
    position: "absolute",
    bottom: 0,
    width: 44,
    height: 6,
    backgroundColor: tokens.colors.hardware.pixelInk,
    opacity: 0.6,
  },
  stageModeChip: {
    position: "absolute",
    top: 6,
    left: 6,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: 1,
    borderColor: tokens.colors.surfaces.oakBase,
    paddingHorizontal: 6,
    paddingVertical: 2,
    zIndex: 8,
  },
  stageModeText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 9,
    lineHeight: 11,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },

  /* 16-Segment Progress Bar + Stick Runner + Finish Flag */
  progressTrackRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 6,
  },
  progressBarColumn: {
    flex: 1,
    gap: 2,
  },
  stickRunnerLane: {
    height: 20,
    position: "relative",
    width: "100%",
  },
  stickRunnerAnchor: {
    position: "absolute",
    bottom: 0,
    marginLeft: -2,
  },
  finishFlagSlot: {
    paddingBottom: 1,
  },
  progressBarWrap: {
    flexDirection: "row",
    gap: 2,
    height: 10,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 1,
  },
  progressSeg: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    position: "relative",
  },
  progressSegFilled: {
    backgroundColor: tokens.colors.semantic.gralatGreen,
  },
  progressSegShine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: tokens.colors.semantic.gralatGreenLight,
  },

  /* Rest Timer Strip */
  restTimerBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: tokens.spacing.sm + 2,
    paddingVertical: tokens.spacing.xs + 2,
    minHeight: 48,
  },
  restDoneBar: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderColor: tokens.colors.semantic.gralatGreenLight,
  },
  restDoneText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  restLeftCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  restLabel: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
  restPresetsRow: {
    flexDirection: "row",
    gap: 6,
  },
  restPresetBtn: {
    minWidth: 44,
    minHeight: 34,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.surfaces.oakBase,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  restPresetPressed: {
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  restPresetText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  restSkipBtn: {
    minWidth: 48,
    minHeight: 34,
    backgroundColor: tokens.colors.rarity.redDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.semantic.heartRed,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
  },
  restSkipText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
  },
});
