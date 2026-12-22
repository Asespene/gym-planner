import { type ReactNode } from "react";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

import { darkFantasy } from "../../src/theme/darkFantasyTheme";

interface OrnamentalFrameProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  goldCorners?: boolean;
}

export function OrnamentalFrame({
  children,
  style,
  goldCorners = true,
}: OrnamentalFrameProps) {
  const cornerColor = goldCorners
    ? darkFantasy.colors.borderGold
    : darkFantasy.colors.borderBronze;

  return (
    <View style={[styles.panel, style]}>
      <View
        style={[
          styles.corner,
          styles.cornerTL,
          { borderTopColor: cornerColor, borderLeftColor: cornerColor },
        ]}
      />
      <View
        style={[
          styles.corner,
          styles.cornerTR,
          { borderTopColor: cornerColor, borderRightColor: cornerColor },
        ]}
      />
      <View
        style={[
          styles.corner,
          styles.cornerBL,
          { borderBottomColor: cornerColor, borderLeftColor: cornerColor },
        ]}
      />
      <View
        style={[
          styles.corner,
          styles.cornerBR,
          { borderBottomColor: cornerColor, borderRightColor: cornerColor },
        ]}
      />
      {children}
    </View>
  );
}

export function DiamondDivider({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.dividerRow, style]}>
      <View style={styles.dividerLine} />
      <View style={styles.diamond} />
      <View style={styles.dividerLine} />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    position: "relative",
    backgroundColor: darkFantasy.colors.bgPanel,
    borderWidth: 1,
    borderColor: darkFantasy.colors.borderBronze,
    borderRadius: darkFantasy.radius.md,
    padding: darkFantasy.spacing.lg,
  },
  corner: {
    position: "absolute",
    width: 10,
    height: 10,
    zIndex: 2,
  },
  cornerTL: {
    top: -1,
    left: -1,
    borderTopWidth: 2,
    borderLeftWidth: 2,
  },
  cornerTR: {
    top: -1,
    right: -1,
    borderTopWidth: 2,
    borderRightWidth: 2,
  },
  cornerBL: {
    bottom: -1,
    left: -1,
    borderBottomWidth: 2,
    borderLeftWidth: 2,
  },
  cornerBR: {
    bottom: -1,
    right: -1,
    borderBottomWidth: 2,
    borderRightWidth: 2,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: darkFantasy.spacing.sm,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: darkFantasy.colors.borderBronze,
    opacity: 0.45,
  },
  diamond: {
    width: 6,
    height: 6,
    backgroundColor: darkFantasy.colors.borderGold,
    transform: [{ rotate: "45deg" }],
  },
});
