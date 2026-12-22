import { type ReactNode } from "react";
import { type StyleProp, StyleSheet, Text, View, type ViewStyle } from "react-native";

import { tokens } from "../../src/theme/celticTokens";

interface ParchmentPanelProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
  frame?: "thin" | "standard" | "heavy";
}

export function ParchmentPanel({
  children,
  style,
  elevated = true,
  frame = "standard",
}: ParchmentPanelProps) {
  const borderWidth =
    frame === "heavy"
      ? tokens.borders.frameHeavyWidth
      : frame === "thin"
        ? tokens.borders.frameThinWidth
        : tokens.borders.frameStandardWidth;

  return (
    <View
      style={[
        styles.parchmentOuter,
        tokens.gradients.parchmentPlaque,
        elevated ? tokens.elevation.raised1 : tokens.elevation.flat,
        { borderWidth },
        style,
      ]}
    >
      <View style={styles.parchmentInnerBevel} />
      {children}
    </View>
  );
}

interface DarkWellProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  deep?: boolean;
  active?: boolean;
  cornerOrnament?: boolean;
}

export function DarkWell({
  children,
  style,
  deep = false,
  active = false,
  cornerOrnament = false,
}: DarkWellProps) {
  return (
    <View
      style={[
        styles.wellBase,
        deep ? styles.wellDeep : tokens.gradients.darkWell,
        active ? styles.wellActive : tokens.elevation.inset1,
        style,
      ]}
    >
      {cornerOrnament ? (
        <>
          <View style={[styles.cornerTick, styles.cornerTL]} />
          <View style={[styles.cornerTick, styles.cornerTR]} />
          <View style={[styles.cornerTick, styles.cornerBL]} />
          <View style={[styles.cornerTick, styles.cornerBR]} />
        </>
      ) : null}
      {children}
    </View>
  );
}

interface CelticWindowHeaderProps {
  title: string;
  subtitle?: string;
  leftAction?: ReactNode;
  rightAction?: ReactNode;
}

/**
 * Iconic Celtic Heroes top bar: dark stone/bronze rail across the top,
 * with a weathered parchment title tab rising seamlessly out of the
 * parchment page body below.
 */
export function CelticWindowHeader({
  title,
  subtitle,
  leftAction,
  rightAction,
}: CelticWindowHeaderProps) {
  return (
    <View style={[styles.headerRail, tokens.gradients.stoneBar]}>
      <View style={styles.headerSideSlot}>{leftAction}</View>

      <View style={[styles.headerTab, tokens.gradients.parchmentPlaque]}>
        <View style={styles.headerTabTopSpecular} />
        {subtitle ? (
          <Text style={styles.headerTabSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
        <Text style={styles.headerTabTitle} numberOfLines={1}>
          {title}
        </Text>
      </View>

      <View style={styles.headerSideSlot}>{rightAction}</View>
    </View>
  );
}

interface CelticDividerProps {
  ornament?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function CelticDivider({ ornament = false, style }: CelticDividerProps) {
  if (!ornament) {
    return (
      <View style={[styles.dividerWrap, style]}>
        <View style={styles.dividerPrimary} />
        <View style={styles.dividerHighlight} />
      </View>
    );
  }

  return (
    <View style={[styles.ornamentRow, style]}>
      <View style={styles.ornamentLineGroup}>
        <View style={styles.dividerPrimary} />
        <View style={styles.dividerHighlight} />
      </View>
      <View style={styles.ornamentDiamondOuter}>
        <View style={styles.ornamentDiamondInner} />
      </View>
      <View style={styles.ornamentLineGroup}>
        <View style={styles.dividerPrimary} />
        <View style={styles.dividerHighlight} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  parchmentOuter: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.parchmentBase,
    borderColor: tokens.colors.metals.bevelShadow,
    borderTopColor: tokens.colors.metals.gold,
    borderLeftColor: tokens.colors.metals.bronzeMid,
    borderBottomColor: tokens.colors.metals.bevelShadow,
    borderRightColor: tokens.colors.metals.bronzeDark,
    borderRadius: tokens.radii.md,
    padding: tokens.spacing.lg,
    overflow: "hidden",
  },
  parchmentInnerBevel: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: tokens.colors.metals.goldHighlight40,
  },
  wellBase: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.wellBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.metals.bevelShadow,
    borderLeftColor: tokens.colors.metals.bevelShadow,
    borderBottomColor: tokens.colors.metals.bronzeMid70,
    borderRightColor: tokens.colors.metals.bronzeDark,
    borderRadius: tokens.radii.md,
    padding: tokens.spacing.md,
    overflow: "hidden",
  },
  wellDeep: {
    backgroundColor: tokens.colors.surfaces.wellDeep,
  },
  wellActive: {
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.metals.gold,
    ...tokens.elevation.inset2,
  },
  cornerTick: {
    position: "absolute",
    width: 10,
    height: 10,
    borderColor: tokens.colors.metals.bronzeMid70,
  },
  cornerTL: {
    top: 4,
    left: 4,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  cornerTR: {
    top: 4,
    right: 4,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  cornerBL: {
    bottom: 4,
    left: 4,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  cornerBR: {
    bottom: 4,
    right: 4,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },
  headerRail: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    backgroundColor: tokens.colors.surfaces.wellBase,
    borderBottomWidth: tokens.borders.frameStandardWidth,
    borderBottomColor: tokens.colors.metals.bevelShadow,
    paddingHorizontal: tokens.spacing.md,
    paddingTop: tokens.spacing.sm,
    gap: tokens.spacing.sm,
  },
  headerSideSlot: {
    paddingBottom: tokens.spacing.sm,
    minWidth: tokens.spacing.tapTargetMin,
    alignItems: "center",
  },
  headerTab: {
    flex: 1,
    minHeight: 54,
    backgroundColor: tokens.colors.surfaces.parchmentBase,
    borderTopLeftRadius: tokens.radii.md,
    borderTopRightRadius: tokens.radii.md,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderLeftWidth: tokens.borders.frameStandardWidth,
    borderRightWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.metals.goldHighlight,
    borderLeftColor: tokens.colors.metals.gold,
    borderRightColor: tokens.colors.metals.bronzeDark,
    marginBottom: -tokens.borders.frameStandardWidth,
    paddingHorizontal: tokens.spacing.md,
    paddingVertical: tokens.spacing.xs + 2,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  headerTabTopSpecular: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: tokens.colors.metals.goldHighlight,
    opacity: 0.6,
  },
  headerTabSubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    color: tokens.colors.text.mutedOnParchment,
  },
  headerTabTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onParchment,
    ...tokens.typography.textShadows.onParchment,
  },
  dividerWrap: {
    width: "100%",
  },
  dividerPrimary: {
    height: tokens.borders.dividerWidth,
    backgroundColor: tokens.colors.metals.bronzeDark,
  },
  dividerHighlight: {
    height: tokens.borders.dividerWidth,
    backgroundColor: tokens.colors.metals.goldHighlight40,
  },
  ornamentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  ornamentLineGroup: {
    flex: 1,
  },
  ornamentDiamondOuter: {
    width: 10,
    height: 10,
    backgroundColor: tokens.colors.metals.bevelShadow,
    alignItems: "center",
    justifyContent: "center",
    transform: [{ rotate: "45deg" }],
  },
  ornamentDiamondInner: {
    width: 6,
    height: 6,
    backgroundColor: tokens.colors.metals.gold,
  },
});
