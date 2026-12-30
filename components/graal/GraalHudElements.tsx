import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";

import { tokens } from "../../src/theme/tokens";
import { type GralatColor, PixelGralat } from "./PixelArt";

const TOTAL_SEGMENTS = 16;

interface TierVisual {
  gem: GralatColor;
  bezel: string;
  fill: string;
  shine: string;
  text: string;
}

const RAINBOW_SPECTRUM: { fill: string; shine: string }[] = [
  {
    fill: tokens.colors.semantic.heartRed,
    shine: tokens.colors.semantic.heartRedLight,
  },
  {
    fill: tokens.colors.semantic.gralatGold,
    shine: tokens.colors.semantic.gralatGoldLight,
  },
  {
    fill: tokens.colors.semantic.gralatGreen,
    shine: tokens.colors.semantic.gralatGreenLight,
  },
  {
    fill: tokens.colors.semantic.pondBlue,
    shine: tokens.colors.semantic.pondBlueLight,
  },
  {
    fill: tokens.colors.rarity.purple,
    shine: tokens.colors.rarity.purpleLight,
  },
];

/**
 * Graal-Classic Level-to-Gralat Tier Scale (Lv. 1–100):
 * - Lv. 1–19:  Green Gralat (Tier C)
 * - Lv. 20–34: Blue Gralat (Tier B)
 * - Lv. 35–54: Yellow / Gold Gralat (Tier A)
 * - Lv. 55–74: Red Gralat (Tier S)
 * - Lv. 75–91: Black Obsidian Gralat (Tier SS)
 * - Lv. 92+:   Rainbow Gralat (Tier SSS)
 */
export function getGralatTierForLevel(level: number): TierVisual {
  if (level >= 92) {
    return {
      gem: "rainbow",
      bezel: tokens.colors.semantic.gralatGold,
      fill: tokens.colors.semantic.gralatGold,
      shine: tokens.colors.semantic.gralatGoldLight,
      text: tokens.colors.semantic.gralatGoldLight,
    };
  }
  if (level >= 75) {
    return {
      gem: "black",
      bezel: tokens.colors.rarity.blackLight,
      fill: tokens.colors.rarity.black,
      shine: tokens.colors.rarity.blackLight,
      text: tokens.colors.text.onDark,
    };
  }
  if (level >= 55) {
    return {
      gem: "red",
      bezel: tokens.colors.semantic.heartRed,
      fill: tokens.colors.semantic.heartRed,
      shine: tokens.colors.semantic.heartRedLight,
      text: tokens.colors.semantic.heartRedLight,
    };
  }
  if (level >= 35) {
    return {
      gem: "gold",
      bezel: tokens.colors.semantic.gralatGold,
      fill: tokens.colors.semantic.gralatGold,
      shine: tokens.colors.semantic.gralatGoldLight,
      text: tokens.colors.text.gralatGold,
    };
  }
  if (level >= 20) {
    return {
      gem: "blue",
      bezel: tokens.colors.semantic.pondBlue,
      fill: tokens.colors.semantic.pondBlue,
      shine: tokens.colors.semantic.pondBlueLight,
      text: tokens.colors.semantic.pondBlueLight,
    };
  }
  return {
    gem: "green",
    bezel: tokens.colors.semantic.gralatGreen,
    fill: tokens.colors.semantic.gralatGreen,
    shine: tokens.colors.semantic.gralatGreenLight,
    text: tokens.colors.semantic.gralatGreenLight,
  };
}

interface GraalXpBarProps {
  level?: number;
  label: string;
  valueLabel: string;
  progress: number; // 0 to 1
}

/**
 * Signature Moment: Heavy-framed 16-bit Segmented Pixel XP Bar.
 * Defaults to gralatGold when no level is provided; when leveled, scales its
 * crystal, bezel, and 16 chunky pixel segments across Green (1–9) -> Blue (10–19) ->
 * Gold (20–29) -> Red (30–39) -> Black Obsidian (40–59) -> Rainbow (60+).
 */
export function GraalXpBar({ level, label, valueLabel, progress }: GraalXpBarProps) {
  const reduceMotion = useReducedMotion();
  const tier =
    typeof level === "number"
      ? getGralatTierForLevel(level)
      : {
          gem: "gold" as GralatColor,
          bezel: tokens.colors.semantic.gralatGold,
          fill: tokens.colors.semantic.gralatGold,
          shine: tokens.colors.semantic.gralatGoldLight,
          text: tokens.colors.text.gralatGold,
        };
  const targetFilled = Math.max(
    1,
    Math.min(TOTAL_SEGMENTS, Math.round(progress * TOTAL_SEGMENTS))
  );
  const [animatedSegments, setAnimatedSegments] = useState(
    reduceMotion ? targetFilled : 1
  );
  const [prevTarget, setPrevTarget] = useState(targetFilled);

  if (prevTarget !== targetFilled) {
    setPrevTarget(targetFilled);
    setAnimatedSegments(reduceMotion ? targetFilled : 1);
  }

  useEffect(() => {
    if (reduceMotion || targetFilled <= 1) {
      return;
    }

    let current = 1;
    const stepMs = Math.max(24, Math.floor(tokens.motion.barGainMs / targetFilled));
    const timer = setInterval(() => {
      current += 1;
      setAnimatedSegments(current);
      if (current >= targetFilled) {
        clearInterval(timer);
      }
    }, stepMs);

    return () => clearInterval(timer);
  }, [reduceMotion, targetFilled]);

  const filledSegments = reduceMotion ? targetFilled : animatedSegments;

  const isFull = targetFilled >= TOTAL_SEGMENTS;
  const isRainbow = tier.gem === "rainbow";

  return (
    <View style={styles.xpWrap}>
      <View style={styles.xpHeaderRow}>
        <Text style={styles.xpLabel}>{label}</Text>
        <Text
          style={[
            styles.xpValue,
            tokens.typography.crispPixelText,
            { color: tier.text },
          ]}
        >
          {valueLabel}
        </Text>
      </View>

      <View style={styles.xpAssembly}>
        <View style={[styles.xpGemHolder, { borderColor: tier.bezel }]}>
          <PixelGralat color={tier.gem} pixelSize={2} />
        </View>

        <View
          style={[
            styles.xpHeavyFrame,
            { backgroundColor: tier.bezel },
            isFull && {
              boxShadow: `0px 0px 0px 2px ${tier.shine}`,
            },
          ]}
        >
          <View style={[styles.xpBezel, { borderColor: tier.bezel }]}>
            <View style={styles.xpTrough}>
              {Array.from({ length: TOTAL_SEGMENTS }).map((_, idx) => {
                const isLit = idx < filledSegments;
                const rainbowStop = isRainbow
                  ? RAINBOW_SPECTRUM[
                      Math.floor((idx / TOTAL_SEGMENTS) * RAINBOW_SPECTRUM.length)
                    ]
                  : null;
                const segFill = rainbowStop ? rainbowStop.fill : tier.fill;
                const segShine = rainbowStop ? rainbowStop.shine : tier.shine;

                return (
                  <View
                    key={idx}
                    style={[
                      styles.xpSegment,
                      isLit
                        ? { backgroundColor: segFill }
                        : styles.xpSegmentEmpty,
                    ]}
                  >
                    {isLit ? (
                      <View
                        style={[
                          styles.xpSegmentShine,
                          { backgroundColor: segShine },
                        ]}
                      />
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  xpWrap: {
    gap: tokens.spacing.xs + 2,
  },
  xpHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: tokens.spacing.sm,
  },
  xpLabel: {
    fontFamily: tokens.typography.fonts.body,
    fontSize: tokens.typography.roles.bodySmall.fontSize,
    lineHeight: tokens.typography.roles.bodySmall.lineHeight,
    fontWeight: "600",
    color: tokens.colors.text.mutedOnDark,
    ...tokens.typography.textShadows.onDark,
  },
  xpValue: {
    fontFamily: tokens.typography.fonts.display,
    fontSize: tokens.typography.roles.numericSm.fontSize,
    lineHeight: tokens.typography.roles.numericSm.lineHeight,
    fontWeight: "700",
    fontVariant: tokens.typography.numericVariant,
    ...tokens.typography.textShadows.onDark,
  },
  xpAssembly: {
    flexDirection: "row",
    alignItems: "center",
    gap: tokens.spacing.sm,
  },
  xpGemHolder: {
    width: 36,
    height: 36,
    borderRadius: tokens.radii.pixel,
    backgroundColor: tokens.colors.surfaces.hudBase,
    borderWidth: tokens.borders.frameStandardWidth,
    alignItems: "center",
    justifyContent: "center",
    ...tokens.elevation.flat,
  },
  xpHeavyFrame: {
    flex: 1,
    borderWidth: tokens.borders.frameHeavyWidth,
    borderColor: tokens.colors.hardware.pixelInk,
    borderRadius: tokens.radii.pixel,
    ...tokens.elevation.flat,
  },
  xpBezel: {
    borderWidth: tokens.borders.frameStandardWidth,
    backgroundColor: tokens.colors.surfaces.hudDeep,
    padding: 2,
  },
  xpTrough: {
    height: 18,
    flexDirection: "row",
    gap: 2,
    backgroundColor: tokens.colors.surfaces.hudDeep,
  },
  xpSegment: {
    flex: 1,
    height: "100%",
  },
  xpSegmentEmpty: {
    backgroundColor: tokens.colors.surfaces.hudBase,
  },
  xpSegmentShine: {
    width: "100%",
    height: 4,
  },
});
