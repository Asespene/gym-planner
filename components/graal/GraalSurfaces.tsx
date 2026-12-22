import { type ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import { tokens } from "../../src/theme/tokens";

interface OakSignboardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  showPegs?: boolean;
  elevated?: boolean;
}

/**
 * 16-bit Carved Guild Farm Oak Signboard:
 * Flat 3-band stepped wood shading (no gradients), 2px pixel-ink outline,
 * horizontal plank grain seam, and 4 corner pixel wood pegs.
 */
export function OakSignboard({
  children,
  style,
  showPegs = true,
  elevated = true,
}: OakSignboardProps) {
  return (
    <View
      style={[
        styles.oakOuter,
        elevated ? tokens.elevation.raised1 : tokens.elevation.flat,
        style,
      ]}
    >
      {/* Flat 3-band stepped pixel bevel */}
      <View style={styles.oakTopBand} />
      <View style={styles.oakLeftBand} />
      <View style={styles.oakBottomBand} />
      <View style={styles.oakRightBand} />
      <View style={styles.oakPlankSeam} />

      {showPegs ? (
        <>
          <View style={[styles.peg, styles.pegTL]} />
          <View style={[styles.peg, styles.pegTR]} />
          <View style={[styles.peg, styles.pegBL]} />
          <View style={[styles.peg, styles.pegBR]} />
        </>
      ) : null}

      {children}
    </View>
  );
}

interface CobblePanelProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
}

/**
 * 16-bit Town Cobblestone Panel:
 * Solid warm cobble fill with crisp 3px stepped pixel bevels and mortar notch ticks.
 */
export function CobblePanel({
  children,
  style,
  elevated = true,
}: CobblePanelProps) {
  return (
    <View
      style={[
        styles.cobbleOuter,
        elevated ? tokens.elevation.raised1 : tokens.elevation.flat,
        style,
      ]}
    >
      <View style={styles.cobbleTopBand} />
      <View style={styles.cobbleLeftBand} />
      <View style={styles.cobbleBottomBand} />
      <View style={styles.cobbleRightBand} />
      {/* Subtle stepped corner pixel notches */}
      <View style={[styles.cornerNotch, styles.notchTL]} />
      <View style={[styles.cornerNotch, styles.notchTR]} />
      <View style={[styles.cornerNotch, styles.notchBL]} />
      <View style={[styles.cornerNotch, styles.notchBR]} />
      {children}
    </View>
  );
}

interface HudTroughProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  deep?: boolean;
  active?: boolean;
}

/**
 * 16-bit Recessed Dark HUD Trough (0px radius, stepped inner shadow & oak lip).
 */
export function HudTrough({
  children,
  style,
  deep = false,
  active = false,
}: HudTroughProps) {
  return (
    <View
      style={[
        styles.troughOuter,
        deep && styles.troughDeep,
        active ? styles.troughActive : tokens.elevation.inset1,
        style,
      ]}
    >
      <View style={styles.troughBottomLip} />
      {children}
    </View>
  );
}

interface GraalDividerProps {
  gem?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function GraalDivider({ gem = false, style }: GraalDividerProps) {
  if (!gem) {
    return (
      <View style={[styles.dividerWrap, style]}>
        <View style={styles.dividerDark} />
        <View style={styles.dividerLight} />
      </View>
    );
  }

  return (
    <View style={[styles.gemDividerRow, style]}>
      <View style={styles.gemLineGroup}>
        <View style={styles.dividerDark} />
        <View style={styles.dividerLight} />
      </View>
      <View style={styles.pixelSquareKnot}>
        <View style={styles.pixelSquareKnotCore} />
      </View>
      <View style={styles.gemLineGroup}>
        <View style={styles.dividerDark} />
        <View style={styles.dividerLight} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  oakOuter: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.oakBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.lg,
    overflow: "hidden",
  },
  oakTopBand: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakLight,
  },
  oakLeftBand: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 3,
    backgroundColor: tokens.colors.surfaces.oakLight,
  },
  oakBottomBand: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.surfaces.oakDark,
  },
  oakRightBand: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: 3,
    backgroundColor: tokens.colors.surfaces.oakDark,
  },
  oakPlankSeam: {
    position: "absolute",
    top: "50%",
    left: 3,
    right: 3,
    height: 2,
    backgroundColor: tokens.colors.surfaces.oakDark,
    opacity: 0.35,
  },
  peg: {
    position: "absolute",
    width: 4,
    height: 4,
    backgroundColor: tokens.colors.hardware.trimShadow,
    borderTopWidth: 1,
    borderTopColor: tokens.colors.hardware.trimHighlight,
  },
  pegTL: { top: 6, left: 6 },
  pegTR: { top: 6, right: 6 },
  pegBL: { bottom: 6, left: 6 },
  pegBR: { bottom: 6, right: 6 },

  cobbleOuter: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.lg,
    overflow: "hidden",
  },
  cobbleTopBand: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  cobbleLeftBand: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    width: 3,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
  },
  cobbleBottomBand: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  cobbleRightBand: {
    position: "absolute",
    top: 0,
    bottom: 0,
    right: 0,
    width: 3,
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  cornerNotch: {
    position: "absolute",
    width: 4,
    height: 4,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  notchTL: { top: 0, left: 0 },
  notchTR: { top: 0, right: 0 },
  notchBL: { bottom: 0, left: 0 },
  notchBR: { bottom: 0, right: 0 },

  troughOuter: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.md,
    overflow: "hidden",
  },
  troughDeep: {
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  troughActive: {
    borderColor: tokens.colors.semantic.gralatGold,
    ...tokens.elevation.inset2,
  },
  troughBottomLip: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: tokens.colors.hardware.trimOak,
    opacity: 0.7,
  },

  dividerWrap: {
    width: "100%",
  },
  dividerDark: {
    height: 2,
    backgroundColor: tokens.colors.hardware.pixelInk,
  },
  dividerLight: {
    height: 2,
    backgroundColor: tokens.colors.hardware.trimHighlight30,
  },
  gemDividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  gemLineGroup: {
    flex: 1,
  },
  pixelSquareKnot: {
    width: 10,
    height: 10,
    backgroundColor: tokens.colors.hardware.pixelInk,
    padding: 2,
  },
  pixelSquareKnotCore: {
    flex: 1,
    backgroundColor: tokens.colors.semantic.gralatGold,
  },
});
