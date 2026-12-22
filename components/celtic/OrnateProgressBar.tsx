import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { tokens } from "../../src/theme/celticTokens";

type BarMeaning = "xp" | "health" | "energy" | "danger";

interface OrnateProgressBarProps {
  label: string;
  valueLabel: string;
  progress: number; // 0 to 1
  meaning?: BarMeaning;
  variant?: "thin" | "standard" | "heavy";
}

function getFillStyle(meaning: BarMeaning) {
  switch (meaning) {
    case "health":
      return {
        base: tokens.colors.semantic.emerald,
        highlight: tokens.colors.semantic.emeraldLight,
        gradient: tokens.gradients.fillHealth,
      };
    case "energy":
      return {
        base: tokens.colors.semantic.cyan,
        highlight: tokens.colors.semantic.cyanLight,
        gradient: tokens.gradients.fillEnergy,
      };
    case "danger":
      return {
        base: tokens.colors.semantic.crimson,
        highlight: tokens.colors.semantic.crimsonLight,
        gradient: tokens.gradients.fillDanger,
      };
    default:
      return {
        base: tokens.colors.semantic.goldFocus,
        highlight: tokens.colors.semantic.goldFocusLight,
        gradient: tokens.gradients.fillXp,
      };
  }
}

/**
 * Signature Celtic Heroes ornate metallic HUD bar:
 * - Heavy 3dp gold-to-bronze beveled frame (when variant="heavy")
 * - Pointed diamond Celtic end-caps flanking the deep inset trough
 * - 2-stop glossed gradient fill + top specular highlight line
 * - Respects reduce-motion; glows gently when full
 */
export function OrnateProgressBar({
  label,
  valueLabel,
  progress,
  meaning = "xp",
  variant = "heavy",
}: OrnateProgressBarProps) {
  const reduceMotion = useReducedMotion();
  const targetPct = Math.max(6, Math.min(100, Math.round(progress * 100)));
  const fillPct = useSharedValue(reduceMotion ? targetPct : 6);

  useEffect(() => {
    fillPct.value = reduceMotion
      ? targetPct
      : withTiming(targetPct, {
          duration: tokens.motion.barGainMs,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        });
  }, [fillPct, reduceMotion, targetPct]);

  const animatedFillStyle = useAnimatedStyle(() => ({
    width: `${fillPct.value}%`,
  }));

  const { base, highlight, gradient } = getFillStyle(meaning);
  const barHeight = variant === "thin" ? 8 : variant === "standard" ? 14 : 18;
  const frameWidth =
    variant === "heavy"
      ? tokens.borders.frameHeavyWidth
      : tokens.borders.frameStandardWidth;
  const isFull = targetPct >= 95;
  const isHeavy = variant === "heavy";

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <Text style={styles.labelText}>{label}</Text>
        <Text style={styles.valueText}>{valueLabel}</Text>
      </View>

      <View style={styles.barAssembly}>
        {isHeavy ? (
          <View style={styles.pointedCapLeft}>
            <View style={styles.pointedCapDiamond} />
          </View>
        ) : null}

        <View
          style={[
            styles.frame,
            tokens.gradients.metalFrame,
            { borderWidth: frameWidth },
            isFull && styles.frameFullGlow,
          ]}
        >
          <View style={[styles.trough, { height: barHeight }]}>
            <Animated.View
              style={[
                styles.fill,
                { backgroundColor: base },
                gradient,
                animatedFillStyle,
              ]}
            >
              <View style={[styles.fillGloss, { backgroundColor: highlight }]} />
            </Animated.View>
          </View>
          {isHeavy ? <View style={styles.centerClasp} /> : null}
        </View>

        {isHeavy ? (
          <View style={styles.pointedCapRight}>
            <View style={styles.pointedCapDiamond} />
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: tokens.spacing.xs,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  labelText: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    color: tokens.colors.text.mutedOnDark,
    ...tokens.typography.textShadows.onDark,
  },
  valueText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gold,
    fontVariant: tokens.typography.numericVariant,
    ...tokens.typography.textShadows.onDark,
  },
  barAssembly: {
    flexDirection: "row",
    alignItems: "center",
  },
  pointedCapLeft: {
    width: 14,
    height: 14,
    marginRight: -7,
    zIndex: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  pointedCapRight: {
    width: 14,
    height: 14,
    marginLeft: -7,
    zIndex: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  pointedCapDiamond: {
    width: 12,
    height: 12,
    backgroundColor: tokens.colors.metals.gold,
    borderWidth: tokens.borders.frameStandardWidth,
    borderTopColor: tokens.colors.metals.goldHighlight,
    borderLeftColor: tokens.colors.metals.goldHighlight,
    borderBottomColor: tokens.colors.metals.bevelShadow,
    borderRightColor: tokens.colors.metals.bronzeDark,
    transform: [{ rotate: "45deg" }],
  },
  frame: {
    position: "relative",
    flex: 1,
    borderRadius: tokens.radii.sm,
    borderTopColor: tokens.colors.metals.goldHighlight,
    borderLeftColor: tokens.colors.metals.gold,
    borderBottomColor: tokens.colors.metals.bevelShadow,
    borderRightColor: tokens.colors.metals.bronzeDark,
    backgroundColor: tokens.colors.metals.bronzeMid,
    padding: 2,
    ...tokens.elevation.flat,
  },
  frameFullGlow: {
    borderColor: tokens.colors.semantic.goldFocus,
    boxShadow: `0px 0px 8px ${tokens.colors.semantic.goldFocus40}`,
  },
  trough: {
    width: "100%",
    backgroundColor: tokens.colors.surfaces.wellDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.metals.bevelShadow,
    overflow: "hidden",
    ...tokens.elevation.inset1,
  },
  fill: {
    height: "100%",
    overflow: "hidden",
  },
  fillGloss: {
    width: "100%",
    height: 3,
    opacity: 0.45,
  },
  centerClasp: {
    position: "absolute",
    top: "50%",
    left: "50%",
    width: 8,
    height: 8,
    marginTop: -4,
    marginLeft: -4,
    backgroundColor: tokens.colors.metals.gold,
    borderWidth: 1,
    borderColor: tokens.colors.metals.bevelShadow,
    transform: [{ rotate: "45deg" }],
  },
});
