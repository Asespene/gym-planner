import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import {
  CHARACTER_TOOLS,
  CharacterToolId,
  DEFAULT_TOOL_ORDER,
} from "../src/modules/tools/registry";
import { tokens } from "../src/theme/tokens";
import { PixelIcon, type PixelIconName } from "./graal/PixelArt";

interface MoreToolsModalProps {
  visible: boolean;
  toolOrder?: CharacterToolId[];
  onClose: () => void;
  onSelectTool: (toolId: CharacterToolId) => void;
}

const TOOL_VISUALS: Record<
  CharacterToolId,
  { icon: PixelIconName; bg: string; border: string; iconColor: string }
> = {
  plan: {
    icon: "calendar",
    bg: tokens.colors.surfaces.meadowDeep,
    border: tokens.colors.semantic.gralatGreen,
    iconColor: tokens.colors.semantic.gralatGreenLight,
  },
  history: {
    icon: "sword",
    bg: tokens.colors.rarity.blueDeep,
    border: tokens.colors.semantic.pondBlue,
    iconColor: tokens.colors.semantic.pondBlueLight,
  },
  progress: {
    icon: "trophy",
    bg: tokens.colors.surfaces.hudDeep,
    border: tokens.colors.semantic.gralatGold,
    iconColor: tokens.colors.semantic.gralatGold,
  },
  achievements: {
    icon: "shield",
    bg: tokens.colors.rarity.goldDeep,
    border: tokens.colors.semantic.gralatGold,
    iconColor: tokens.colors.semantic.gralatGoldLight,
  },
  nutrition: {
    icon: "lantern",
    bg: tokens.colors.rarity.redDeep,
    border: tokens.colors.semantic.heartRed,
    iconColor: tokens.colors.semantic.heartRedLight,
  },
};

export function MoreToolsModal({
  visible,
  onClose,
  onSelectTool,
}: MoreToolsModalProps) {
  const reducedMotion = useReducedMotion();

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? "none" : "fade"}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityLabel="Close tools"
        />

        <View style={styles.sheet}>
          <View style={styles.topTrim} accessibilityElementsHidden />

          <View style={styles.header}>
            <View style={styles.titleCluster}>
              <PixelIcon
                name="shield"
                color={tokens.colors.semantic.gralatGold}
                pixelSize={2}
              />
              <Text style={[styles.title, tokens.typography.crispPixelText]}>
                MORE TOOLS
              </Text>
            </View>

            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close tools"
              style={({ pressed }) => [
                styles.closeButton,
                pressed && styles.closeButtonPressed,
                Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
              ]}
            >
              <PixelIcon
                name="close"
                color={tokens.colors.text.onLight}
                pixelSize={2}
              />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.grid}
            showsVerticalScrollIndicator={false}
          >
            {DEFAULT_TOOL_ORDER.map((toolId) => {
              const tool = CHARACTER_TOOLS[toolId];
              const visual = TOOL_VISUALS[toolId];
              return (
                <Pressable
                  key={tool.id}
                  onPress={() => onSelectTool(tool.id)}
                  accessibilityRole="button"
                  accessibilityLabel={tool.modalLabel}
                  style={({ pressed }) => [
                    styles.toolCard,
                    pressed && styles.toolCardPressed,
                    pressed && !reducedMotion && styles.toolCardPressedShift,
                    Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
                  ]}
                >
                  <View
                    style={[
                      styles.iconWell,
                      {
                        backgroundColor: visual.bg,
                        borderColor: visual.border,
                      },
                    ]}
                  >
                    <PixelIcon
                      name={visual.icon}
                      color={visual.iconColor}
                      accentColor={tokens.colors.semantic.gralatGold}
                      pixelSize={2}
                    />
                  </View>
                  <Text style={styles.label} numberOfLines={2}>
                    {tool.modalLabel}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: tokens.colors.surfaces.modalScrim,
  },
  sheet: {
    position: "relative",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderTopWidth: tokens.borders.frameStandardWidth,
    borderLeftWidth: tokens.borders.frameStandardWidth,
    borderRightWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingTop: tokens.spacing.md,
    paddingBottom: tokens.spacing.xl,
    paddingHorizontal: tokens.spacing.md,
    maxHeight: "74%",
    overflow: "hidden",
  },
  topTrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: tokens.colors.surfaces.oakBase,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: 2,
    borderBottomColor: tokens.colors.hardware.pixelInk,
    paddingBottom: tokens.spacing.sm,
    marginBottom: tokens.spacing.md,
  },
  titleCluster: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  title: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  closeButton: {
    width: 48,
    height: 48,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
  },
  closeButtonPressed: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
    paddingBottom: tokens.spacing.xs,
  },
  toolCard: {
    width: "47%",
    flexGrow: 1,
    minHeight: 112,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.sm + 2,
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.sm,
    ...tokens.elevation.flat,
  },
  toolCardPressed: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  toolCardPressedShift: {
    transform: [{ translateY: 2 }],
  },
  iconWell: {
    width: 44,
    height: 44,
    borderWidth: tokens.borders.frameStandardWidth,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    textAlign: "center",
  },
});
