import { StyleSheet, Text, View } from "react-native";

import { tokens } from "../../src/theme/tokens";
import { PixelYinYangOrb } from "./PixelArt";

export interface WeeklyRealmStop {
  dayIndex: number;
  short: string;
  full: string;
  isToday: boolean;
  isWorkout: boolean;
  isCompleted: boolean;
}

const STOP_Y_OFFSETS: readonly number[] = [34, 10, 28, 44, 12, 38, 18];

const WEST_BORDER_DOTS: readonly { leftPct: number; top: number }[] = [
  { leftPct: 33, top: 10 },
  { leftPct: 35, top: 22 },
  { leftPct: 34, top: 34 },
  { leftPct: 31, top: 46 },
  { leftPct: 28, top: 58 },
  { leftPct: 26, top: 72 },
  { leftPct: 27, top: 86 },
  { leftPct: 25, top: 100 },
  { leftPct: 24, top: 114 },
  { leftPct: 26, top: 128 },
  { leftPct: 25, top: 142 },
];

const EAST_BORDER_DOTS: readonly { leftPct: number; top: number }[] = [
  { leftPct: 63, top: 10 },
  { leftPct: 61, top: 22 },
  { leftPct: 64, top: 36 },
  { leftPct: 67, top: 48 },
  { leftPct: 69, top: 62 },
  { leftPct: 68, top: 76 },
  { leftPct: 71, top: 90 },
  { leftPct: 72, top: 104 },
  { leftPct: 70, top: 118 },
  { leftPct: 73, top: 132 },
  { leftPct: 72, top: 144 },
];

function PixelMountain({ left, top }: { left: `${number}%`; top: number }) {
  return (
    <View style={[styles.mapMountain, { left, top }]} accessibilityElementsHidden>
      <View style={styles.mountainPeakSnow} />
      <View style={styles.mountainMid} />
      <View style={styles.mountainBase} />
    </View>
  );
}

function PixelTree({ left, top }: { left: `${number}%`; top: number }) {
  return (
    <View style={[styles.mapTree, { left, top }]} accessibilityElementsHidden>
      <View style={styles.treeCanopyTop} />
      <View style={styles.treeCanopyBase} />
      <View style={styles.treeTrunk} />
    </View>
  );
}

function PixelCastle({ left, top }: { left: `${number}%`; top: number }) {
  return (
    <View style={[styles.mapCastle, { left, top }]} accessibilityElementsHidden>
      <View style={styles.castleBattlements}>
        <View style={styles.castleMerlon} />
        <View style={styles.castleMerlon} />
        <View style={styles.castleMerlon} />
      </View>
      <View style={styles.castleWall}>
        <View style={styles.castleGate} />
      </View>
    </View>
  );
}

function PixelCactus({ left, top }: { left: `${number}%`; top: number }) {
  return (
    <View style={[styles.mapCactus, { left, top }]} accessibilityElementsHidden>
      <View style={styles.cactusArmLeft} />
      <View style={styles.cactusTrunk} />
      <View style={styles.cactusArmRight} />
    </View>
  );
}

function PixelHill({
  left,
  top,
  wide = false,
}: {
  left: `${number}%`;
  top: number;
  wide?: boolean;
}) {
  return (
    <View style={[styles.mapHill, { left, top }]} accessibilityElementsHidden>
      <View style={[styles.hillTop, wide && styles.hillTopWide]} />
      <View style={[styles.hillSlope, wide && styles.hillSlopeWide]} />
      <View style={[styles.hillBase, wide && styles.hillBaseWide]} />
    </View>
  );
}

function PixelCompassRose() {
  return (
    <View style={styles.compassWrap} accessibilityElementsHidden>
      <View style={styles.compassVert} />
      <View style={styles.compassHoriz} />
      <View style={styles.compassCore} />
    </View>
  );
}

interface WeeklyRealmMapProps {
  trainingDays: number;
  stops: WeeklyRealmStop[];
}

/**
 * 16-bit Tattered-Edge Painted RPG Realm Map for the Weekly Schedule:
 * Full-section parchment map spanning Emerald Woods (west), Golden Desert (center),
 * and Dusk Mountains (east) with an organic town-to-town stepping-stone trail.
 */
export function WeeklyRealmMap({ trainingDays, stops }: WeeklyRealmMapProps) {
  const stopCount = stops.length || 7;
  const trailDots: { leftPct: number; top: number; completed: boolean }[] = [];

  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    const xA = ((i + 0.5) / stopCount) * 100;
    const xB = ((i + 1.5) / stopCount) * 100;
    const yA = (STOP_Y_OFFSETS[i] ?? 24) + 15;
    const yB = (STOP_Y_OFFSETS[i + 1] ?? 24) + 15;
    const steps = 4;
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      trailDots.push({
        leftPct: xA + (xB - xA) * t,
        top: Math.round(yA + (yB - yA) * t),
        completed: a.isCompleted && (b.isCompleted || b.isToday),
      });
    }
  }

  return (
    <View style={styles.mapSectionWrap}>
      <View style={styles.tatteredMapWrap}>
      <View style={styles.tatteredMapCanvas}>
        {/* Aged parchment bevel edges */}
        <View style={styles.mapTopBevel} accessibilityElementsHidden />
        <View style={styles.mapBottomBevel} accessibilityElementsHidden />
        <View style={styles.mapLeftBevel} accessibilityElementsHidden />
        <View style={styles.mapRightBevel} accessibilityElementsHidden />

        {/* 3 Asymmetric Colorful Painted Realm Territories (All Land, Edge-to-Edge) */}
        <View style={styles.realmEmeraldNorth} accessibilityElementsHidden />
        <View style={styles.realmEmeraldSouth} accessibilityElementsHidden />
        <View style={styles.realmEmeraldGlade} accessibilityElementsHidden />
        <View style={styles.realmDesertMain} accessibilityElementsHidden />
        <View style={styles.realmDesertDune} accessibilityElementsHidden />
        <View style={styles.realmEastNorth} accessibilityElementsHidden />
        <View style={styles.realmEastSouth} accessibilityElementsHidden />
        <View style={styles.realmEastPeak} accessibilityElementsHidden />

        {/* Subtle antique map fold creases */}
        <View style={styles.mapFoldHoriz} accessibilityElementsHidden />
        <View style={styles.mapFoldVert} accessibilityElementsHidden />

        {/* Cartographer inner map frame */}
        <View style={styles.mapCartoBorder} accessibilityElementsHidden />

        {/* Dotted Kingdom Territory Boundary Lines (top-to-bottom) */}
        {[...WEST_BORDER_DOTS, ...EAST_BORDER_DOTS].map((b, idx) => (
          <View
            key={`b-${idx}`}
            style={[styles.borderDash, { left: `${b.leftPct}%`, top: b.top }]}
            accessibilityElementsHidden
          />
        ))}

        {/* WEST: Asymmetric Emerald Woods Pine Groves + Compass Rose */}
        <PixelTree left="4%" top={28} />
        <PixelTree left="27%" top={26} />
        <PixelTree left="11%" top={46} />
        <PixelTree left="21%" top={124} />
        <PixelCompassRose />

        {/* MIDDLE: Asymmetric Desert Cacti, Dune Ripples & Keep */}
        <PixelCactus left="47%" top={14} />
        <View
          style={[styles.desertRipple, { top: 24, left: "53%" }]}
          accessibilityElementsHidden
        />
        <PixelCactus left="34%" top={50} />
        <View
          style={[styles.desertRipple, { top: 64, left: "44%" }]}
          accessibilityElementsHidden
        />
        <PixelCactus left="38%" top={118} />
        <PixelCastle left="55%" top={122} />
        <View
          style={[styles.desertRipple, { bottom: 16, left: "46%" }]}
          accessibilityElementsHidden
        />

        {/* EAST: Asymmetric Mountain Peaks & Hills */}
        <PixelMountain left="59%" top={10} />
        <PixelMountain left="84%" top={9} />
        <PixelHill left="66%" top={28} />
        <PixelMountain left="76%" top={40} />
        <PixelHill left="70%" top={118} wide />
        <PixelHill left="89%" top={96} />

        {/* Title Row Mounted Directly Inside the Top of the Map */}
        <View style={styles.mapInsideHeaderRow}>
          <Text style={[styles.mapInsideTitle, tokens.typography.crispPixelText]}>
            Weekly schedule
          </Text>
          <View style={styles.splitCountChip}>
            <Text style={[styles.mapInsideMeta, tokens.typography.crispPixelText]}>
              {trainingDays} {trainingDays === 1 ? "day" : "days"} per week
            </Text>
          </View>
        </View>

        {/* Winding Town-to-Town Trail + 7 Day Stops */}
        <View style={styles.mapTrailArea}>
          {trailDots.map((dot, idx) => (
            <View
              key={idx}
              style={[
                styles.trailDot,
                dot.completed && styles.trailDotCompleted,
                { left: `${dot.leftPct}%`, top: dot.top },
              ]}
              accessibilityElementsHidden
            />
          ))}

          <View style={styles.mapStopsRow}>
            {stops.map((stop, idx) => (
              <View
                key={stop.dayIndex}
                style={[styles.mapStopCol, { paddingTop: STOP_Y_OFFSETS[idx] ?? 24 }]}
                accessibilityLabel={`${stop.full}${stop.isToday ? ", today" : ""}${stop.isCompleted ? ", completed" : stop.isWorkout ? ", workout scheduled" : ", rest day"}`}
              >
                <View
                  style={[
                    styles.mapDayTile,
                    stop.isToday && styles.mapDayTileToday,
                    stop.isCompleted && styles.mapDayTileDone,
                  ]}
                >
                  <Text
                    style={[
                      styles.mapDayLetter,
                      tokens.typography.crispPixelText,
                      stop.isToday && styles.mapDayLetterToday,
                    ]}
                  >
                    {stop.short}
                  </Text>
                </View>

                <View style={styles.mapOrbWrap}>
                  {stop.isCompleted ? (
                    <PixelYinYangOrb tone="completed" pixelSize={2} />
                  ) : stop.isWorkout ? (
                    <PixelYinYangOrb tone="heart" pixelSize={2} />
                  ) : (
                    <PixelYinYangOrb tone="empty" pixelSize={2} />
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>
      </View>

      {/* Tattered Deckled Pixel Edge Bites & Corner Tears */}
      <View
        style={[styles.tatterBiteTop, { left: "14%", width: 12 }]}
        accessibilityElementsHidden
      />
      <View
        style={[styles.tatterBiteTop, { left: "58%", width: 16 }]}
        accessibilityElementsHidden
      />
      <View
        style={[styles.tatterBiteTop, { right: "12%", width: 10 }]}
        accessibilityElementsHidden
      />

      <View
        style={[styles.tatterBiteBottom, { left: "22%", width: 14 }]}
        accessibilityElementsHidden
      />
      <View
        style={[styles.tatterBiteBottom, { left: "66%", width: 12 }]}
        accessibilityElementsHidden
      />
      <View
        style={[styles.tatterBiteBottom, { right: "8%", width: 16 }]}
        accessibilityElementsHidden
      />

      <View
        style={[styles.tatterBiteLeft, { top: 24, height: 12 }]}
        accessibilityElementsHidden
      />
      <View
        style={[styles.tatterBiteLeft, { bottom: 26, height: 14 }]}
        accessibilityElementsHidden
      />

      <View
        style={[styles.tatterBiteRight, { top: 18, height: 14 }]}
        accessibilityElementsHidden
      />
      <View
        style={[styles.tatterBiteRight, { bottom: 22, height: 12 }]}
        accessibilityElementsHidden
      />

      <View
        style={[styles.tatterCorner, { top: 0, left: 0 }]}
        accessibilityElementsHidden
      />
      <View
        style={[styles.tatterCorner, { top: 0, right: 0 }]}
        accessibilityElementsHidden
      />
      <View
        style={[styles.tatterCorner, { bottom: 0, left: 0 }]}
        accessibilityElementsHidden
      />
      <View
        style={[styles.tatterCorner, { bottom: 0, right: 0 }]}
        accessibilityElementsHidden
      />
      </View>

      {/* Separate Compact Legend Under Bottom-Right of the Map */}
      <View style={styles.mapBottomLegendPill}>
        <View style={styles.legendItem}>
          <PixelYinYangOrb tone="completed" pixelSize={1} />
          <Text style={styles.legendText}>Done</Text>
        </View>
        <View style={styles.legendItem}>
          <PixelYinYangOrb tone="heart" pixelSize={1} />
          <Text style={styles.legendText}>Plan</Text>
        </View>
        <View style={styles.legendItem}>
          <PixelYinYangOrb tone="empty" pixelSize={1} />
          <Text style={styles.legendText}>Rest</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tatteredMapWrap: {
    position: "relative",
    width: "100%",
  },
  tatteredMapCanvas: {
    position: "relative",
    height: 158,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    overflow: "hidden",
    ...tokens.elevation.raised1,
  },
  mapInsideHeaderRow: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
    paddingHorizontal: tokens.spacing.md,
    paddingTop: tokens.spacing.sm + 2,
    paddingBottom: 2,
    zIndex: 6,
  },
  mapInsideTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    ...tokens.typography.textShadows.onLight,
  },
  splitCountChip: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.xs + 2,
    paddingVertical: 2,
  },
  mapInsideMeta: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  mapTrailArea: {
    flex: 1,
    position: "relative",
    zIndex: 5,
  },
  mapTopBevel: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  mapBottomBevel: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  mapLeftBevel: {
    position: "absolute",
    top: 3,
    bottom: 3,
    left: 0,
    width: 3,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  mapRightBevel: {
    position: "absolute",
    top: 3,
    bottom: 3,
    right: 0,
    width: 3,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  mapCartoBorder: {
    position: "absolute",
    top: 6,
    bottom: 6,
    left: 6,
    right: 6,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.trimOak,
    opacity: 0.65,
  },
  realmEmeraldNorth: {
    position: "absolute",
    top: 6,
    height: 62,
    left: 6,
    width: "33%",
    backgroundColor: tokens.colors.surfaces.meadowLight,
    opacity: 0.36,
  },
  realmEmeraldSouth: {
    position: "absolute",
    top: 68,
    bottom: 6,
    left: 6,
    width: "25%",
    backgroundColor: tokens.colors.surfaces.meadowLight,
    opacity: 0.34,
  },
  realmEmeraldGlade: {
    position: "absolute",
    top: 28,
    bottom: 24,
    left: "9%",
    width: "18%",
    backgroundColor: tokens.colors.semantic.gralatGreen,
    opacity: 0.24,
  },
  realmDesertMain: {
    position: "absolute",
    top: 6,
    bottom: 6,
    left: "26%",
    width: "44%",
    backgroundColor: tokens.colors.semantic.gralatGoldLight,
    opacity: 0.4,
  },
  realmDesertDune: {
    position: "absolute",
    bottom: 6,
    left: "27%",
    width: "44%",
    height: 56,
    backgroundColor: tokens.colors.surfaces.oakBase,
    opacity: 0.36,
  },
  realmEastNorth: {
    position: "absolute",
    top: 6,
    height: 68,
    right: 6,
    width: "37%",
    backgroundColor: tokens.colors.semantic.heartRedLight,
    opacity: 0.22,
  },
  realmEastSouth: {
    position: "absolute",
    top: 74,
    bottom: 6,
    right: 6,
    width: "29%",
    backgroundColor: tokens.colors.semantic.heartRedLight,
    opacity: 0.22,
  },
  realmEastPeak: {
    position: "absolute",
    top: 10,
    right: 10,
    width: "25%",
    height: 52,
    backgroundColor: tokens.colors.rarity.purpleLight,
    opacity: 0.22,
  },
  desertRipple: {
    position: "absolute",
    width: 16,
    height: 2,
    backgroundColor: tokens.colors.surfaces.oakDark,
    opacity: 0.45,
  },
  borderDash: {
    position: "absolute",
    width: 4,
    height: 2,
    backgroundColor: tokens.colors.hardware.trimShadow,
    opacity: 0.85,
    zIndex: 1,
  },
  mapMountain: {
    position: "absolute",
    alignItems: "center",
  },
  mountainPeakSnow: {
    width: 4,
    height: 3,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderTopWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  mountainMid: {
    width: 10,
    height: 4,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  mountainBase: {
    width: 16,
    height: 4,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  mapTree: {
    position: "absolute",
    alignItems: "center",
  },
  treeCanopyTop: {
    width: 6,
    height: 4,
    backgroundColor: tokens.colors.surfaces.meadowLight,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  treeCanopyBase: {
    width: 10,
    height: 5,
    marginTop: -1,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  treeTrunk: {
    width: 2,
    height: 3,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },
  mapCastle: {
    position: "absolute",
    alignItems: "center",
    zIndex: 2,
  },
  castleBattlements: {
    flexDirection: "row",
    gap: 2,
  },
  castleMerlon: {
    width: 3,
    height: 3,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  castleWall: {
    width: 14,
    height: 8,
    marginTop: -1,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "flex-end",
  },
  castleGate: {
    width: 4,
    height: 4,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  mapCactus: {
    position: "absolute",
    width: 12,
    height: 14,
    zIndex: 2,
  },
  cactusTrunk: {
    position: "absolute",
    left: 4,
    top: 0,
    width: 4,
    height: 14,
    backgroundColor: tokens.colors.semantic.gralatGreen,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  cactusArmLeft: {
    position: "absolute",
    left: 0,
    top: 4,
    width: 5,
    height: 6,
    backgroundColor: tokens.colors.surfaces.meadowLight,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  cactusArmRight: {
    position: "absolute",
    right: 0,
    top: 2,
    width: 5,
    height: 6,
    backgroundColor: tokens.colors.surfaces.meadowBase,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  mapHill: {
    position: "absolute",
    alignItems: "center",
    zIndex: 2,
  },
  hillTop: {
    width: 8,
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakBase,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  hillTopWide: {
    width: 12,
  },
  hillSlope: {
    width: 16,
    height: 4,
    backgroundColor: tokens.colors.surfaces.oakDark,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  hillSlopeWide: {
    width: 22,
  },
  hillBase: {
    width: 24,
    height: 4,
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  hillBaseWide: {
    width: 30,
  },
  tatterBiteTop: {
    position: "absolute",
    top: 0,
    height: 4,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    zIndex: 8,
  },
  tatterBiteBottom: {
    position: "absolute",
    bottom: 0,
    height: 4,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderTopWidth: 2,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    zIndex: 8,
  },
  tatterBiteLeft: {
    position: "absolute",
    left: 0,
    width: 4,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderRightWidth: 2,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    zIndex: 8,
  },
  tatterBiteRight: {
    position: "absolute",
    right: 0,
    width: 4,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderLeftWidth: 2,
    borderTopWidth: 2,
    borderBottomWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    zIndex: 8,
  },
  tatterCorner: {
    position: "absolute",
    width: 5,
    height: 5,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
    borderWidth: 2,
    borderColor: tokens.colors.hardware.pixelInk,
    zIndex: 9,
  },
  mapFoldHoriz: {
    position: "absolute",
    top: "50%",
    left: 6,
    right: 6,
    height: 1,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    opacity: 0.55,
  },
  mapFoldVert: {
    position: "absolute",
    left: "50%",
    top: 6,
    bottom: 6,
    width: 1,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
    opacity: 0.45,
  },
  compassWrap: {
    position: "absolute",
    bottom: 10,
    left: 12,
    width: 12,
    height: 12,
    alignItems: "center",
    justifyContent: "center",
    opacity: 0.85,
  },
  compassVert: {
    position: "absolute",
    width: 2,
    height: 12,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },
  compassHoriz: {
    position: "absolute",
    width: 12,
    height: 2,
    backgroundColor: tokens.colors.hardware.trimShadow,
  },
  compassCore: {
    width: 4,
    height: 4,
    backgroundColor: tokens.colors.semantic.gralatGold,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
  },
  trailDot: {
    position: "absolute",
    width: 5,
    height: 5,
    marginLeft: -2,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    zIndex: 2,
  },
  trailDotCompleted: {
    backgroundColor: tokens.colors.semantic.gralatGold,
  },
  mapStopsRow: {
    flex: 1,
    flexDirection: "row",
    zIndex: 4,
  },
  mapStopCol: {
    flex: 1,
    alignItems: "center",
    gap: 3,
  },
  mapDayTile: {
    width: 30,
    height: 30,
    borderRadius: tokens.radii.pixel,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderTopColor: tokens.colors.hardware.trimOak,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.flat,
  },
  mapDayTileToday: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderColor: tokens.colors.semantic.gralatGold,
    borderTopColor: tokens.colors.semantic.gralatGoldLight,
    ...tokens.elevation.inset2,
  },
  mapDayTileDone: {
    borderColor: tokens.colors.semantic.gralatGreenLight,
  },
  mapDayLetter: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  mapDayLetterToday: {
    color: tokens.colors.text.gralatGold,
  },
  mapOrbWrap: {
    height: 24,
    alignItems: "center",
    justifyContent: "center",
  },
  mapSectionWrap: {
    width: "100%",
    gap: tokens.spacing.xs + 2,
  },
  mapBottomLegendPill: {
    alignSelf: "flex-end",
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: 4,
    ...tokens.elevation.flat,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  legendText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 10,
    lineHeight: 13,
    fontWeight: "600",
    color: tokens.colors.text.onDark,
  },
});
