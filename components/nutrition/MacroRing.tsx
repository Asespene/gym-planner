import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { theme } from "../../src/theme/theme";

interface MacroRingProps {
  size?: number;
  strokeWidth?: number;
  progress: number; // 0 to 1
  headlineValue: string;
  headlineLabel: string;
  sublabel: string;
  isGoalHit?: boolean;
  onPress?: () => void;
}

export function MacroRing({
  size = 212,
  strokeWidth = 15,
  progress,
  headlineValue,
  headlineLabel,
  sublabel,
  isGoalHit = false,
  onPress,
}: MacroRingProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const degrees = clamped * 360;
  const rightDeg = Math.min(degrees, 180);
  const leftDeg = Math.max(0, degrees - 180);
  const radius = size / 2;

  const activeColor = isGoalHit ? "#059669" : theme.colors.accentDark;

  return (
    <TouchableOpacity
      activeOpacity={0.86}
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={[styles.wrapper, { width: size + 24, height: size + 24 }]}
    >
      {/* Subtle ambient glow behind ring */}
      <View
        style={[
          styles.ambientGlow,
          {
            width: size + 16,
            height: size + 16,
            borderRadius: (size + 16) / 2,
          },
        ]}
      />

      <View style={[styles.ringContainer, { width: size, height: size }]}>
        {/* Base track circle */}
        <View
          style={[
            styles.trackCircle,
            {
              width: size,
              height: size,
              borderRadius: radius,
              borderWidth: strokeWidth,
            },
          ]}
        />

        {/* Right half arc (0° -> 180°) */}
        <View
          style={[
            styles.halfClip,
            {
              right: 0,
              width: radius,
              height: size,
            },
          ]}
        >
          <View
            style={[
              styles.arcCircle,
              {
                width: size,
                height: size,
                borderRadius: radius,
                borderWidth: strokeWidth,
                left: -radius,
                borderTopColor: activeColor,
                borderRightColor: activeColor,
                borderBottomColor: "transparent",
                borderLeftColor: "transparent",
                transform: [{ rotate: `${-135 + rightDeg}deg` }],
              },
            ]}
          />
        </View>

        {/* Left half arc (180° -> 360°) */}
        <View
          style={[
            styles.halfClip,
            {
              left: 0,
              width: radius,
              height: size,
            },
          ]}
        >
          <View
            style={[
              styles.arcCircle,
              {
                width: size,
                height: size,
                borderRadius: radius,
                borderWidth: strokeWidth,
                left: 0,
                borderBottomColor: activeColor,
                borderLeftColor: activeColor,
                borderTopColor: "transparent",
                borderRightColor: "transparent",
                transform: [{ rotate: `${-135 + leftDeg}deg` }],
              },
            ]}
          />
        </View>

        {/* Center interactive content */}
        <View
          style={[
            styles.innerCircle,
            {
              width: size - strokeWidth * 2 - 4,
              height: size - strokeWidth * 2 - 4,
              borderRadius: (size - strokeWidth * 2 - 4) / 2,
            },
          ]}
        >
          <Ionicons
            name={isGoalHit ? "checkmark-circle" : "restaurant-outline"}
            size={20}
            color={activeColor}
          />
          <Text style={styles.headlineValue}>{headlineValue}</Text>
          <Text style={styles.headlineLabel}>{headlineLabel}</Text>
          <Text style={styles.sublabel} numberOfLines={1}>
            {sublabel}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
  },
  ambientGlow: {
    position: "absolute",
    backgroundColor: "rgba(20, 184, 166, 0.08)",
  },
  ringContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  trackCircle: {
    position: "absolute",
    borderColor: "#e2f1ee",
  },
  halfClip: {
    position: "absolute",
    top: 0,
    overflow: "hidden",
  },
  arcCircle: {
    position: "absolute",
    top: 0,
  },
  innerCircle: {
    backgroundColor: theme.colors.surface,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    gap: 3,
    boxShadow: "0px 4px 18px rgba(15, 23, 42, 0.05)",
  },
  headlineValue: {
    fontSize: 32,
    fontWeight: "900",
    color: theme.colors.textPrimary,
    letterSpacing: -0.6,
    lineHeight: 36,
  },
  headlineLabel: {
    fontSize: 13,
    fontWeight: "700",
    color: theme.colors.textSecondary,
  },
  sublabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "700",
    color: theme.colors.accentDark,
  },
});
