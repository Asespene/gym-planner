import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { tokens } from "../../src/theme/tokens";
import { PixelIcon } from "../graal/PixelArt";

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

const GAUGE_SEGMENTS = 16;

export function MacroRing({
  progress,
  headlineValue,
  headlineLabel,
  sublabel,
  isGoalHit = false,
  onPress,
}: MacroRingProps) {
  const clamped = Math.max(0, Math.min(1, progress));
  const filledCount = Math.round(clamped * GAUGE_SEGMENTS);
  const pct = Math.round(clamped * 100);

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      style={({ pressed }) => [
        styles.plate,
        isGoalHit && styles.plateHit,
        pressed && styles.platePressed,
        Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
      ]}
    >
      {/* Brass corner ticks */}
      <View style={[styles.cornerTick, styles.tickTL]} accessibilityElementsHidden />
      <View style={[styles.cornerTick, styles.tickTR]} accessibilityElementsHidden />
      <View style={[styles.cornerTick, styles.tickBL]} accessibilityElementsHidden />
      <View style={[styles.cornerTick, styles.tickBR]} accessibilityElementsHidden />

      <View style={styles.topRow}>
        <View style={styles.badgeCluster}>
          <PixelIcon
            name={isGoalHit ? "check" : "lantern"}
            color={
              isGoalHit
                ? tokens.colors.semantic.gralatGreenLight
                : tokens.colors.semantic.gralatGold
            }
            pixelSize={2}
          />
          <Text style={[styles.labelText, tokens.typography.crispPixelText]}>
            {headlineLabel}
          </Text>
        </View>
        <Text style={[styles.pctText, tokens.typography.crispPixelText]}>
          {pct}%
        </Text>
      </View>

      <Text style={[styles.headlineValue, tokens.typography.crispPixelText]}>
        {headlineValue}
      </Text>

      {/* 16-segment pixel macro bar */}
      <View style={styles.segTrack} accessibilityElementsHidden>
        {Array.from({ length: GAUGE_SEGMENTS }).map((_, idx) => {
          const filled = idx < filledCount;
          return (
            <View
              key={idx}
              style={[
                styles.segCell,
                filled && (isGoalHit ? styles.segCellHit : styles.segCellActive),
              ]}
            >
              {filled ? <View style={styles.segShine} /> : null}
            </View>
          );
        })}
      </View>

      <Text style={styles.sublabel} numberOfLines={1}>
        {sublabel}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  plate: {
    width: "100%",
    position: "relative",
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: tokens.spacing.md,
    gap: tokens.spacing.sm,
    ...tokens.elevation.raised1,
  },
  plateHit: {
    borderColor: tokens.colors.semantic.gralatGreen,
  },
  platePressed: {
    opacity: 0.88,
  },
  cornerTick: {
    position: "absolute",
    width: 6,
    height: 6,
    borderColor: tokens.colors.semantic.gralatGold,
  },
  tickTL: { top: 4, left: 4, borderTopWidth: 2, borderLeftWidth: 2 },
  tickTR: { top: 4, right: 4, borderTopWidth: 2, borderRightWidth: 2 },
  tickBL: { bottom: 4, left: 4, borderBottomWidth: 2, borderLeftWidth: 2 },
  tickBR: { bottom: 4, right: 4, borderBottomWidth: 2, borderRightWidth: 2 },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  badgeCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  labelText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: tokens.colors.text.mutedOnDark,
  },
  pctText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 10,
    lineHeight: 12,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  headlineValue: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: 24,
    lineHeight: 28,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  segTrack: {
    flexDirection: "row",
    gap: 2,
    height: 12,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 1,
  },
  segCell: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.hudRaised,
    position: "relative",
  },
  segCellActive: {
    backgroundColor: tokens.colors.semantic.gralatGreen,
  },
  segCellHit: {
    backgroundColor: tokens.colors.semantic.gralatGold,
  },
  segShine: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: tokens.colors.text.onDark,
    opacity: 0.45,
  },
  sublabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.semantic.gralatGreenLight,
  },
});
