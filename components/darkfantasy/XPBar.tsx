import { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";

import { darkFantasy } from "../../src/theme/darkFantasyTheme";

interface XPBarProps {
  level: number;
  xpIntoLevel: number;
  xpForNextLevel: number;
  progress: number; // 0 to 1
}

export function XPBar({
  level,
  xpIntoLevel,
  xpForNextLevel,
  progress,
}: XPBarProps) {
  const reduceMotion = useReducedMotion();
  // Start visibly filled slightly even at 0 XP so the trough reads as an active XP orb/bar
  const clampedPct = Math.max(4, Math.min(100, Math.round(progress * 100)));
  const fillPct = useSharedValue(reduceMotion ? clampedPct : 4);

  useEffect(() => {
    fillPct.value = reduceMotion
      ? clampedPct
      : withTiming(clampedPct, {
          duration: darkFantasy.motion.xpFill,
          easing: Easing.bezier(0.22, 1, 0.36, 1),
        });
  }, [clampedPct, fillPct, reduceMotion]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${fillPct.value}%`,
  }));

  const isNearlyFull = clampedPct >= 90;

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={styles.nextLabel}>XP to Lv. {level + 1}</Text>
        <Text style={styles.valueLabel}>
          {xpIntoLevel} / {xpForNextLevel} XP
        </Text>
      </View>

      <View style={[styles.trough, isNearlyFull && styles.troughGlow]}>
        <Animated.View style={[styles.liquidFill, fillStyle]}>
          <View style={styles.liquidHighlight} />
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: darkFantasy.spacing.xs,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: darkFantasy.spacing.sm,
  },
  nextLabel: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.xs,
    fontWeight: "700",
    color: darkFantasy.colors.textMuted,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  valueLabel: {
    fontFamily: darkFantasy.fonts.display,
    fontSize: darkFantasy.type.xs,
    fontWeight: "700",
    color: darkFantasy.colors.borderGold,
    fontVariant: ["tabular-nums"],
  },
  trough: {
    height: 12,
    backgroundColor: darkFantasy.colors.bgBase,
    borderWidth: 1,
    borderColor: darkFantasy.colors.borderBronze,
    borderRadius: darkFantasy.radius.sm,
    overflow: "hidden",
    padding: 1,
  },
  troughGlow: {
    borderColor: darkFantasy.colors.borderGold,
    boxShadow: "0px 0px 10px rgba(212, 169, 79, 0.35)",
  },
  liquidFill: {
    height: "100%",
    backgroundColor: darkFantasy.colors.accentEmber,
    borderRadius: darkFantasy.radius.none,
    overflow: "hidden",
  },
  liquidHighlight: {
    width: "100%",
    height: 3,
    backgroundColor: darkFantasy.colors.borderGold,
    opacity: 0.55,
  },
});
