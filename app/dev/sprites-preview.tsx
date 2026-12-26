import { useEffect, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  CASTLE_PALETTE,
  HERO_PALETTE,
  HERO_PANT_FRAME_A,
  HERO_PANT_FRAME_B,
  HERO_RUN_FRAME_A,
  HERO_RUN_FRAME_B,
  PIXEL_BUSH_ROWS,
  PIXEL_CASTLE_TOWER_ROWS,
  PIXEL_SIGNPOST_ROWS,
  PIXEL_TREE_ROWS,
  SIGNPOST_PALETTE,
  TREE_PALETTE,
} from "../../components/graal/AdventureRunnerBanner";
import { PixelSprite } from "../../components/graal/PixelArt";
import {
  GRALAT_PALETTES,
  SLIME_SPRITES,
  SPRITES,
  YIN_YANG_PALETTES,
} from "../../components/graal/pixelSprites";
import { tokens } from "../../src/theme/tokens";

interface CatalogSpriteItem {
  id: string;
  name: string;
  rows: readonly string[];
  palette: Record<string, string>;
  pixelSize: number;
}

const GRALAT_COLORS = [
  "green",
  "blue",
  "red",
  "gold",
  "black",
] as const;

const HERO_AND_WORLD_SPRITES: readonly CatalogSpriteItem[] = [
  {
    id: "hero-run-a",
    name: "Hero Walk A",
    rows: HERO_RUN_FRAME_A,
    palette: HERO_PALETTE,
    pixelSize: 2,
  },
  {
    id: "hero-run-b",
    name: "Hero Walk B",
    rows: HERO_RUN_FRAME_B,
    palette: HERO_PALETTE,
    pixelSize: 2,
  },
  {
    id: "hero-pant-a",
    name: "Hero Pant A",
    rows: HERO_PANT_FRAME_A,
    palette: HERO_PALETTE,
    pixelSize: 2,
  },
  {
    id: "hero-pant-b",
    name: "Hero Pant B",
    rows: HERO_PANT_FRAME_B,
    palette: HERO_PALETTE,
    pixelSize: 2,
  },
  {
    id: "meadow-tree",
    name: "Meadow Tree",
    rows: PIXEL_TREE_ROWS,
    palette: TREE_PALETTE,
    pixelSize: 3,
  },
  {
    id: "meadow-bush",
    name: "Meadow Bush",
    rows: PIXEL_BUSH_ROWS,
    palette: TREE_PALETTE,
    pixelSize: 3,
  },
  {
    id: "castle-tower",
    name: "Castle Tower",
    rows: PIXEL_CASTLE_TOWER_ROWS,
    palette: CASTLE_PALETTE,
    pixelSize: 3,
  },
  {
    id: "trail-signpost",
    name: "Signpost",
    rows: PIXEL_SIGNPOST_ROWS,
    palette: SIGNPOST_PALETTE,
    pixelSize: 3,
  },
];

export default function SpritesPreviewScreen() {
  const reducedMotion = useReducedMotion();
  const [hopFrame, setHopFrame] = useState(0);
  const [restFrame, setRestFrame] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      return;
    }
    const hopTimer = setInterval(() => {
      setHopFrame((prev) => (prev === 0 ? 1 : 0));
    }, 260);
    const restTimer = setInterval(() => {
      setRestFrame((prev) => (prev === 0 ? 1 : 0));
    }, 560);
    return () => {
      clearInterval(hopTimer);
      clearInterval(restTimer);
    };
  }, [reducedMotion]);

  const activeHop = reducedMotion ? 0 : hopFrame;
  const activeRest = reducedMotion ? 0 : restFrame;
  const registeredEntries = Object.entries(SPRITES);
  const totalCount =
    registeredEntries.length +
    GRALAT_COLORS.length +
    HERO_AND_WORLD_SPRITES.length +
    4;

  return (
    <SafeAreaView style={styles.screen} edges={["top", "bottom"]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.rootWrap} testID="preview-ready">
          {/* Header Banner */}
          <View style={styles.headerBanner}>
            <Text style={[styles.headerTitle, tokens.typography.crispPixelText]}>
              SPRITE CATALOG
            </Text>
            <Text style={styles.headerSubtitle}>
              {totalCount} pixel sprites · graal-classic theme
            </Text>
          </View>

          {/* Section 0: Slime Character Testing Dummy (Live Animated + Frames) */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, tokens.typography.crispPixelText]}>
              SLIME TESTING DUMMY (HOP &amp; REST)
            </Text>
            <View style={styles.slimeAnimRow}>
              <View style={styles.slimeAnimCard}>
                <View style={styles.slimeAnimStage}>
                  <PixelSprite
                    rows={
                      activeHop === 0
                        ? SLIME_SPRITES.hopA.rows
                        : SLIME_SPRITES.hopB.rows
                    }
                    palette={SLIME_SPRITES.hopA.palette}
                    pixelSize={3}
                  />
                </View>
                <Text style={styles.spriteName}>Hopping (Live)</Text>
                <Text style={styles.spriteMeta}>260ms bounce · 20×20</Text>
              </View>

              <View style={styles.slimeAnimCard}>
                <View style={styles.slimeAnimStage}>
                  <PixelSprite
                    rows={
                      activeRest === 0
                        ? SLIME_SPRITES.restA.rows
                        : SLIME_SPRITES.restB.rows
                    }
                    palette={SLIME_SPRITES.restA.palette}
                    pixelSize={3}
                  />
                </View>
                <Text style={styles.spriteName}>Resting (Live)</Text>
                <Text style={styles.spriteMeta}>560ms squish · 20×20</Text>
              </View>
            </View>

            <View style={styles.spriteGrid}>
              {(
                [
                  { id: "slimeHopA", name: "Slime Hop A", def: SLIME_SPRITES.hopA },
                  { id: "slimeHopB", name: "Slime Hop B", def: SLIME_SPRITES.hopB },
                  { id: "slimeRestA", name: "Slime Rest A", def: SLIME_SPRITES.restA },
                  { id: "slimeRestB", name: "Slime Rest B", def: SLIME_SPRITES.restB },
                ] as const
              ).map((frame) => (
                <View key={frame.id} style={styles.spriteCard}>
                  <View style={styles.spriteStage}>
                    <PixelSprite
                      rows={frame.def.rows}
                      palette={frame.def.palette}
                      pixelSize={2}
                    />
                  </View>
                  <Text style={styles.spriteName} numberOfLines={1}>
                    {frame.name}
                  </Text>
                  <Text style={styles.spriteMeta}>20×20</Text>
                </View>
              ))}
            </View>
          </View>

          {/* Section 1: Hero & World Runner Sprites */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, tokens.typography.crispPixelText]}>
              HERO &amp; WORLD ({HERO_AND_WORLD_SPRITES.length})
            </Text>
            <View style={styles.spriteGrid}>
              {HERO_AND_WORLD_SPRITES.map((item) => {
                const w = item.rows[0]?.length ?? 0;
                const h = item.rows.length;
                return (
                  <View key={item.id} style={styles.spriteCard}>
                    <View style={styles.spriteStage}>
                      <PixelSprite
                        rows={item.rows}
                        palette={item.palette}
                        pixelSize={item.pixelSize}
                      />
                    </View>
                    <Text style={styles.spriteName} numberOfLines={1}>
                      {item.name}
                    </Text>
                    <Text style={styles.spriteMeta}>
                      {w}×{h}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          {/* Section 2: Gralat Tier Gems */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, tokens.typography.crispPixelText]}>
              GRALAT TIERS ({GRALAT_COLORS.length})
            </Text>
            <View style={styles.spriteGrid}>
              {GRALAT_COLORS.map((color) => (
                <View key={color} style={styles.spriteCard}>
                  <View style={styles.spriteStage}>
                    <PixelSprite
                      rows={SPRITES.gralat.rows}
                      palette={GRALAT_PALETTES[color]}
                      pixelSize={3}
                    />
                  </View>
                  <Text style={styles.spriteName} numberOfLines={1}>
                    gralat ({color})
                  </Text>
                  <Text style={styles.spriteMeta}>
                    {SPRITES.gralat.rows[0].length}×{SPRITES.gralat.rows.length}
                  </Text>
                </View>
              ))}
            </View>
          </View>

          {/* Section 3: Registered UI & Icon Sprites */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, tokens.typography.crispPixelText]}>
              UI &amp; ICON SPRITES ({registeredEntries.length})
            </Text>
            <View style={styles.spriteGrid}>
              {registeredEntries.map(([key, def]) => {
                const w = def.rows[0]?.length ?? 0;
                const h = def.rows.length;
                const palette =
                  key === "gralat"
                    ? GRALAT_PALETTES.green
                    : key === "yinYang"
                      ? YIN_YANG_PALETTES.completed
                      : def.palette;
                return (
                  <View key={key} style={styles.spriteCard}>
                    <View style={styles.spriteStage}>
                      <PixelSprite rows={def.rows} palette={palette} pixelSize={3} />
                    </View>
                    <Text style={styles.spriteName} numberOfLines={1}>
                      {key}
                    </Text>
                    <Text style={styles.spriteMeta}>
                      {w}×{h}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: tokens.spacing.md,
    paddingBottom: tokens.spacing.xl,
  },
  rootWrap: {
    gap: tokens.spacing.md,
  },
  headerBanner: {
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.semantic.gralatGold,
    padding: tokens.spacing.md,
    gap: 4,
  },
  headerTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.sectionTitle.fontSize,
    lineHeight: tokens.typography.roles.sectionTitle.lineHeight,
    fontWeight: "700",
    color: tokens.colors.text.gralatGold,
  },
  headerSubtitle: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.caption.fontSize,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnDark,
  },
  sectionBlock: {
    gap: tokens.spacing.sm,
  },
  sectionTitle: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.caption.fontSize,
    lineHeight: tokens.typography.roles.caption.lineHeight,
    fontWeight: "700",
    color: tokens.colors.semantic.gralatGreenLight,
  },
  slimeAnimRow: {
    flexDirection: "row",
    gap: tokens.spacing.sm,
  },
  slimeAnimCard: {
    flex: 1,
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 8,
    alignItems: "center",
    gap: 4,
  },
  slimeAnimStage: {
    width: "100%",
    height: 76,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  spriteGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: tokens.spacing.sm,
  },
  spriteCard: {
    width: "30.5%",
    backgroundColor: tokens.colors.surfaces.cobbleBase,
    borderWidth: tokens.borders.frameStandardWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    padding: 6,
    alignItems: "center",
    gap: 4,
  },
  spriteStage: {
    width: "100%",
    height: 54,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: 1,
    borderColor: tokens.colors.hardware.pixelInk,
    alignItems: "center",
    justifyContent: "center",
  },
  spriteName: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 10,
    fontWeight: "700",
    color: tokens.colors.text.onLight,
    textAlign: "center",
  },
  spriteMeta: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: 9,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnLight,
  },
});
