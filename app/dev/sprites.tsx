import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CobblePanel, HudTrough } from "../../components/graal/GraalSurfaces";
import { PixelSprite } from "../../components/graal/PixelArt";
import {
  GRALAT_PALETTES,
  SPRITES,
  YIN_YANG_PALETTES,
} from "../../components/graal/pixelSprites";
import { tokens } from "../../src/theme/tokens";

interface GalleryEntry {
  key: string;
  title: string;
  sizeLabel: string;
  rows: readonly string[];
  palette: Record<string, string>;
  label: string;
}

function buildGalleryEntries(): GalleryEntry[] {
  const entries: GalleryEntry[] = [];

  for (const [name, sprite] of Object.entries(SPRITES)) {
    const width = sprite.rows[0]?.length ?? 0;
    const height = sprite.rows.length;
    const sizeLabel = `${width}x${height}`;

    if (name === "yinYang") {
      for (const [tone, palette] of Object.entries(YIN_YANG_PALETTES)) {
        entries.push({
          key: `${name}-${tone}`,
          title: `${name} (${tone})`,
          sizeLabel,
          rows: sprite.rows,
          palette,
          label: `${sprite.label} ${tone}`,
        });
      }
      continue;
    }

    if (name === "gralat") {
      for (const [color, palette] of Object.entries(GRALAT_PALETTES)) {
        entries.push({
          key: `${name}-${color}`,
          title: `${name} (${color})`,
          sizeLabel,
          rows: sprite.rows,
          palette,
          label: `${color} ${sprite.label}`,
        });
      }
      continue;
    }

    entries.push({
      key: name,
      title: name,
      sizeLabel,
      rows: sprite.rows,
      palette: sprite.palette,
      label: sprite.label,
    });
  }

  return entries;
}

const GALLERY_ENTRIES = buildGalleryEntries();

export default function DevSpriteGalleryScreen() {
  if (!__DEV__) {
    return null;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, tokens.typography.crispPixelText]}>
          Sprite Gallery
        </Text>
        <Text style={styles.headerMeta}>
          {GALLERY_ENTRIES.length} entries rendered at 2x and 3x
        </Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.grid}>
          {GALLERY_ENTRIES.map((entry) => (
            <CobblePanel key={entry.key} style={styles.card}>
              <View style={styles.cardHeader}>
                <Text
                  style={[styles.cardTitle, tokens.typography.crispPixelText]}
                  numberOfLines={1}
                >
                  {entry.title}
                </Text>
                <Text style={styles.cardSize}>{entry.sizeLabel}</Text>
              </View>

              <View style={styles.swatchRow}>
                <HudTrough style={styles.darkSwatch} deep>
                  <PixelSprite
                    rows={entry.rows}
                    palette={entry.palette}
                    pixelSize={2}
                    accessibilityLabel={`${entry.label} 2x dark`}
                  />
                  <PixelSprite
                    rows={entry.rows}
                    palette={entry.palette}
                    pixelSize={3}
                    accessibilityLabel={`${entry.label} 3x dark`}
                  />
                </HudTrough>

                <View style={styles.cobbleSwatch}>
                  <PixelSprite
                    rows={entry.rows}
                    palette={entry.palette}
                    pixelSize={2}
                    accessibilityLabel={`${entry.label} 2x cobble`}
                  />
                  <PixelSprite
                    rows={entry.rows}
                    palette={entry.palette}
                    pixelSize={3}
                    accessibilityLabel={`${entry.label} 3x cobble`}
                  />
                </View>
              </View>
            </CobblePanel>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.meadowBase,
  },
  header: {
    paddingHorizontal: tokens.spacing.lg,
    paddingVertical: tokens.spacing.md,
    backgroundColor: tokens.colors.surfaces.meadowBase,
    borderBottomWidth: tokens.borders.frameStandardWidth,
    borderBottomColor: tokens.colors.hardware.pixelInk,
    gap: tokens.spacing.xs,
  },
  headerTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.display.fontSize,
    lineHeight: tokens.typography.roles.display.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onDark,
    ...tokens.typography.textShadows.onDark,
  },
  headerMeta: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    color: tokens.colors.text.mutedOnDark,
    ...tokens.typography.textShadows.onDark,
  },
  scroll: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.meadowDeep,
  },
  scrollContent: {
    padding: tokens.spacing.lg,
    paddingBottom: tokens.spacing.xxl,
  },
  grid: {
    gap: tokens.spacing.md,
  },
  card: {
    gap: tokens.spacing.md,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  cardTitle: {
    flexShrink: 1,
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.cardTitle.fontSize,
    lineHeight: tokens.typography.roles.cardTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    ...tokens.typography.textShadows.onLight,
  },
  cardSize: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
  swatchRow: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
  },
  darkSwatch: {
    flex: 1,
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    gap: tokens.spacing.sm,
  },
  cobbleSwatch: {
    flex: 1,
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-evenly",
    gap: tokens.spacing.sm,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    padding: tokens.spacing.md,
    ...tokens.elevation.inset1,
  },
});
