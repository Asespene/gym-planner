import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { DossierBookShell } from "../../components/graal/DossierBook";
import { PixelGralat, PixelIcon, type PixelIconName } from "../../components/graal/PixelArt";
import { tokens } from "../../src/theme/tokens";

interface GuildToolItem {
  id: string;
  title: string;
  subtitle: string;
  icon: PixelIconName;
  accentBg: string;
  accentBorder: string;
  iconColor: string;
}

const GUILD_TOOLS: GuildToolItem[] = [
  {
    id: "plan",
    title: "Workout Plan",
    subtitle: "GODLY PPL schedule",
    icon: "calendar",
    accentBg: tokens.colors.surfaces.meadowDeep,
    accentBorder: tokens.colors.semantic.gralatGreen,
    iconColor: tokens.colors.semantic.gralatGreenLight,
  },
  {
    id: "history",
    title: "Workout History",
    subtitle: "6 completed runs",
    icon: "sword",
    accentBg: tokens.colors.rarity.blueDeep,
    accentBorder: tokens.colors.semantic.pondBlue,
    iconColor: tokens.colors.semantic.pondBlueLight,
  },
  {
    id: "progress",
    title: "Progress & PRs",
    subtitle: "21 tracked lifts",
    icon: "trophy",
    accentBg: tokens.colors.surfaces.hudDeep,
    accentBorder: tokens.colors.semantic.gralatGold,
    iconColor: tokens.colors.semantic.gralatGold,
  },
  {
    id: "nutrition",
    title: "Nutrition",
    subtitle: "Daily fuel & macros",
    icon: "lantern",
    accentBg: tokens.colors.rarity.redDeep,
    accentBorder: tokens.colors.semantic.heartRed,
    iconColor: tokens.colors.semantic.heartRedLight,
  },
];

export default function ToolsDossierPreviewScreen() {
  const reducedMotion = useReducedMotion();
  const [focusedTool, setFocusedTool] = useState<string | null>(null);

  return (
    <DossierBookShell
      title="GUILD TOOLS"
      subtitle="Dossier Index"
      activeBookmark="tools"
      onBack={() => {}}
      backAccessibilityLabel="Back to character dossier"
      ruledLineCount={16}
      testID="preview-ready"
      rightStamp={
        <View style={styles.toolsStamp}>
          <PixelIcon
            name="shield"
            color={tokens.colors.semantic.heartRedLight}
            pixelSize={1}
          />
          <Text style={[styles.toolsStampText, tokens.typography.crispPixelText]}>
            4
          </Text>
        </View>
      }
    >
      {/* Index Note Banner */}
      <View style={styles.indexIntroBox}>
        <PixelGralat color="gold" pixelSize={2} />
        <Text style={styles.indexIntroText}>
          Select a dossier chapter or guild ledger below.
        </Text>
      </View>

      {/* 2x2 Guild Tool Grid */}
      <View style={styles.toolsGrid}>
        {GUILD_TOOLS.map((tool) => {
          const isFocused = focusedTool === tool.id;
          return (
            <Pressable
              key={tool.id}
              onPress={() => {}}
              onFocus={() => setFocusedTool(tool.id)}
              onBlur={() => setFocusedTool((curr) => (curr === tool.id ? null : curr))}
              accessibilityRole="button"
              accessibilityLabel={`${tool.title}, ${tool.subtitle}`}
              style={({ pressed }) => [
                styles.toolCard,
                pressed && styles.toolCardPressed,
                pressed && !reducedMotion && styles.toolCardPressedShift,
                isFocused && styles.toolCardFocused,
                Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null,
              ]}
            >
              <View
                style={[
                  styles.toolIconWell,
                  {
                    backgroundColor: tool.accentBg,
                    borderColor: tool.accentBorder,
                  },
                ]}
              >
                <PixelIcon
                  name={tool.icon}
                  color={tool.iconColor}
                  accentColor={tokens.colors.semantic.gralatGold}
                  pixelSize={2}
                />
              </View>

              <Text style={styles.toolTitle} numberOfLines={2}>
                {tool.title}
              </Text>
              <Text style={styles.toolSub} numberOfLines={2}>
                {tool.subtitle}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </DossierBookShell>
  );
}

const styles = StyleSheet.create({
  toolsStamp: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    borderWidth: tokens.borders.frameThinWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    paddingHorizontal: tokens.spacing.sm,
    paddingVertical: tokens.spacing.xs,
  },
  toolsStampText: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.heartRedLight,
    fontVariant: ["lining-nums", "tabular-nums"],
  },
  indexIntroBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.sm + 2,
  },
  indexIntroText: {
    flex: 1,
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.onDark,
  },
  toolsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
  },
  toolCard: {
    width: "47%",
    flexGrow: 1,
    minHeight: 126,
    backgroundColor: tokens.colors.surfaces.cobbleLight,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.sm + 2,
    alignItems: "center",
    justifyContent: "center",
    gap: tokens.spacing.xs + 2,
    ...tokens.elevation.flat,
  },
  toolCardPressed: {
    backgroundColor: tokens.colors.surfaces.cobbleDark,
  },
  toolCardPressedShift: {
    transform: [{ translateY: 2 }],
  },
  toolCardFocused: {
    borderColor: tokens.colors.semantic.gralatGold,
  },
  toolIconWell: {
    width: 44,
    height: 44,
    borderWidth: tokens.borders.frameStandardWidth,
    borderRadius: tokens.radii.pixel,
    alignItems: "center",
    justifyContent: "center",
  },
  toolTitle: {
    textAlign: "center",
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.body.fontSize,
    lineHeight: tokens.typography.roles.body.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
  },
  toolSub: {
    textAlign: "center",
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "500",
    color: tokens.colors.text.mutedOnLight,
  },
});
