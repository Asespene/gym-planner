import { memo, useMemo } from "react";
import { View } from "react-native";

import { tokens } from "../../src/theme/tokens";

interface PixelSpan {
  col: number;
  len: number;
  color: string;
}

interface PixelSpriteProps {
  rows: readonly string[];
  palette: Record<string, string>;
  pixelSize?: number;
}

/**
 * Zero-dependency run-length-encoded 16-bit pixel sprite renderer.
 * Merges horizontally contiguous pixels into single crisp View spans
 * so every sprite renders with razor-sharp integer pixels on Web, iOS, and Android.
 */
export const PixelSprite = memo(function PixelSprite({
  rows,
  palette,
  pixelSize = 2,
}: PixelSpriteProps) {
  const { width, height, spansByRow } = useMemo(() => {
    const numRows = rows.length;
    const numCols = rows[0]?.length ?? 0;
    const compiled: PixelSpan[][] = [];

    for (let r = 0; r < numRows; r++) {
      const line = rows[r];
      const rowSpans: PixelSpan[] = [];
      let c = 0;
      while (c < line.length) {
        const ch = line[c];
        const color = palette[ch];
        if (!color) {
          c++;
          continue;
        }
        let len = 1;
        while (c + len < line.length && line[c + len] === ch) {
          len++;
        }
        rowSpans.push({ col: c, len, color });
        c += len;
      }
      compiled.push(rowSpans);
    }

    return {
      width: numCols * pixelSize,
      height: numRows * pixelSize,
      spansByRow: compiled,
    };
  }, [palette, pixelSize, rows]);

  return (
    <View style={{ width, height, position: "relative" }}>
      {spansByRow.map((rowSpans, rIdx) =>
        rowSpans.map((span) => (
          <View
            key={`${rIdx}-${span.col}`}
            style={{
              position: "absolute",
              top: rIdx * pixelSize,
              left: span.col * pixelSize,
              width: span.len * pixelSize,
              height: pixelSize,
              backgroundColor: span.color,
            }}
          />
        ))
      )}
    </View>
  );
});

/* ============================================================================
 * 1. Iconic Graal-Classic Swirled Yin-Yang Heart Orb (12x12 pixel grid)
 * ========================================================================== */
const YINYANG_ROWS = [
  "...KKKKKK...",
  "..KWWWWWWK..",
  ".KWWLLWWWWK.",
  ".KWWRRWWWWK.",
  "KWWRRRRWWWWK",
  "KWWWRRRRRWWK",
  "KWWWWWRRRRRK",
  "KWWWWWRRRHRK",
  ".KWWWWWRRRK.",
  ".KWWWRRRRRK.",
  "..KKRRRRKK..",
  "...KKKKKK...",
] as const;

export type YinYangTone = "heart" | "completed" | "water" | "empty";

export function PixelYinYangOrb({
  tone = "heart",
  pixelSize = 2,
}: {
  tone?: YinYangTone;
  pixelSize?: number;
}) {
  const palette = useMemo<Record<string, string>>(() => {
    const ink = tokens.colors.hardware.pixelInk;
    if (tone === "empty") {
      return {
        K: ink,
        W: tokens.colors.surfaces.hudRaised,
        L: tokens.colors.hardware.trimOak,
        R: tokens.colors.surfaces.hudDeep,
        H: tokens.colors.surfaces.hudBase,
      };
    }
    const primary =
      tone === "completed"
        ? tokens.colors.semantic.gralatGreen
        : tone === "water"
          ? tokens.colors.semantic.pondBlue
          : tokens.colors.semantic.heartRed;
    const highlight =
      tone === "completed"
        ? tokens.colors.semantic.gralatGreenLight
        : tone === "water"
          ? tokens.colors.semantic.pondBlueLight
          : tokens.colors.semantic.heartRedLight;

    return {
      K: ink,
      W: tokens.colors.text.onDark,
      L: tokens.colors.hardware.trimHighlight,
      R: primary,
      H: highlight,
    };
  }, [tone]);

  return <PixelSprite rows={YINYANG_ROWS} palette={palette} pixelSize={pixelSize} />;
}

/* ============================================================================
 * 2. Authentic 14x14 Multi-Faceted Twin-Crystal Graal Gralat
 *    Tilted diagonal crystal prism with internal facet creases, angled base cap,
 *    specular highlight streak, and sharp crystal spur sprouting off the right.
 * ========================================================================== */
const GRALAT_ROWS = [
  "..KKKK........",
  ".KLLWWK.......",
  "KLLWWLBK..KKK.",
  "KWWLBBBK.KWLK.",
  "KLLBBBSKKLBBK.",
  ".KLBBKBBBSBDK.",
  ".KLLBSBKKSDDK.",
  "..KLBBSBBSDDK.",
  "..KLLBBKSSDK..",
  "...KLBBSKDDK..",
  "...KLLBKKSDK..",
  "....KBBSSDK...",
  "....KSSDDK....",
  ".....KKKK.....",
] as const;

const RAINBOW_GRALAT_ROWS = [
  "..KKKK........",
  ".K11WWK.......",
  "K11WW12K..KKK.",
  "KWW1222K.KW1K.",
  "K223334KK223K.",
  ".K333K334344K.",
  ".K34454KK556K.",
  "..K455566566K.",
  "..K5566K778K..",
  "...K6677K88K..",
  "...K778KK99K..",
  "....K88999K...",
  "....K9999K....",
  ".....KKKK.....",
] as const;

export type GralatColor = "green" | "blue" | "red" | "gold" | "black" | "rainbow";

export function PixelGralat({
  color = "gold",
  pixelSize = 2,
}: {
  color?: GralatColor;
  pixelSize?: number;
}) {
  const palette = useMemo<Record<string, string>>(() => {
    const ink = tokens.colors.hardware.pixelInk;
    const shine = tokens.colors.text.onDark;
    if (color === "rainbow") {
      const rainbow: Record<string, string> = {
        K: ink,
        W: shine,
        "1": tokens.colors.semantic.heartRedLight,
        "2": tokens.colors.semantic.heartRed,
        "3": tokens.colors.semantic.gralatGoldLight,
        "4": tokens.colors.semantic.gralatGold,
        "5": tokens.colors.semantic.gralatGreenLight,
        "6": tokens.colors.semantic.gralatGreen,
        "7": tokens.colors.semantic.pondBlueLight,
        "8": tokens.colors.semantic.pondBlue,
        "9": tokens.colors.rarity.purple,
      };
      return rainbow;
    }
    switch (color) {
      case "green":
        return {
          K: ink,
          W: shine,
          L: tokens.colors.semantic.gralatGreenLight,
          B: tokens.colors.semantic.gralatGreen,
          S: tokens.colors.surfaces.meadowBase,
          D: tokens.colors.surfaces.meadowDeep,
        };
      case "blue":
        return {
          K: ink,
          W: shine,
          L: tokens.colors.semantic.pondBlueLight,
          B: tokens.colors.semantic.pondBlue,
          S: tokens.colors.rarity.blueShade,
          D: tokens.colors.rarity.blueDeep,
        };
      case "red":
        return {
          K: ink,
          W: shine,
          L: tokens.colors.semantic.heartRedLight,
          B: tokens.colors.semantic.heartRed,
          S: tokens.colors.rarity.redShade,
          D: tokens.colors.rarity.redDeep,
        };
      case "black":
        return {
          K: ink,
          W: shine,
          L: tokens.colors.rarity.blackLight,
          B: tokens.colors.rarity.black,
          S: tokens.colors.rarity.blackShade,
          D: tokens.colors.rarity.blackDeep,
        };
      default:
        return {
          K: ink,
          W: shine,
          L: tokens.colors.semantic.gralatGoldLight,
          B: tokens.colors.semantic.gralatGold,
          S: tokens.colors.surfaces.oakBase,
          D: tokens.colors.surfaces.oakDark,
        };
    }
  }, [color]);

  return (
    <PixelSprite
      rows={color === "rainbow" ? RAINBOW_GRALAT_ROWS : GRALAT_ROWS}
      palette={palette}
      pixelSize={pixelSize}
    />
  );
}

/* ============================================================================
 * 3. Handcrafted 16-bit Pixel UI Icons (replaces smooth vector Ionicons)
 * ========================================================================== */
const ICON_MATRICES = {
  shield: [
    ".KKKKKKKK.",
    "KLLBBBBBBK",
    "KLBBBBBBBK",
    "KLBWWWWBBK",
    "KLBBBBBBBK",
    "KLBBBBBBBK",
    ".KBBBBBBK.",
    "..KBBBBK..",
    "...KBBK...",
    "....KK....",
  ],
  person: [
    "...KKKK...",
    "..KWWWWK..",
    "..KWWWWK..",
    "...KKKK...",
    "..KBBBBK..",
    ".KBBBBBBK.",
    "KBBBBBBBBK",
    "KBBBBBBBBK",
    "KBBBBBBBBK",
    ".KKKKKKKK.",
  ],
  sword: [
    ".......KK.",
    "......KLLK",
    ".....KLLBK",
    "....KLLBK.",
    "...KLLBK..",
    ".KKLLBK...",
    "..KGGK....",
    ".KRRKK....",
    "KRRK......",
    ".KK.......",
  ],
  trophy: [
    ".KKKKKKKK.",
    "KGGGGGGGGK",
    "KGLGGGGGGK",
    "KGLGGGGGGK",
    ".KGGGGGGK.",
    "..KGGGGK..",
    "...KGGK...",
    "...KGGK...",
    "..KGGGGK..",
    ".KKKKKKKK.",
  ],
  moon: [
    "....KKKK..",
    "..KKLLLLK.",
    ".KLLBBKK..",
    "KLBBBK....",
    "KLBBK.....",
    "KLBBK.....",
    "KLBBBK....",
    ".KBBBBKK..",
    "..KKBBBBK.",
    "....KKKK..",
  ],
  calendar: [
    "..K....K..",
    ".KKKKKKKK.",
    "KRRRRRRRRK",
    "KKKKKKKKKK",
    "KWWWWWWWWK",
    "KWKWWKWWWK",
    "KWWWWWWWWK",
    "KWKWWKWWWK",
    "KWWWWWWWWK",
    ".KKKKKKKK.",
  ],
  plus: [
    "....KK....",
    "....KK....",
    "....KK....",
    ".KKKKKKKK.",
    ".KKKKKKKK.",
    "....KK....",
    "....KK....",
    "....KK....",
    "..........",
    "..........",
  ],
  search: [
    "..KKKK....",
    ".K....K...",
    "K......K..",
    "K......K..",
    "K......K..",
    ".K....KK..",
    "..KKKK.KK.",
    "........KK",
    ".........K",
  ],
  close: [
    "KK......KK",
    ".KK....KK.",
    "..KK..KK..",
    "...KKKK...",
    "....KK....",
    "...KKKK...",
    "..KK..KK..",
    ".KK....KK.",
    "KK......KK",
  ],
  chevron: [
    ".KK.......",
    "..KK......",
    "...KK.....",
    "....KK....",
    ".....KK...",
    "....KK....",
    "...KK.....",
    "..KK......",
    ".KK.......",
  ],
  play: [
    ".KK.......",
    ".KBBK.....",
    ".KBBBK....",
    ".KBBBBK...",
    ".KBBBBBK..",
    ".KBBBBK...",
    ".KBBBK....",
    ".KBBK.....",
    ".KK.......",
  ],
} as const;

export type PixelIconName = keyof typeof ICON_MATRICES;

export function PixelIcon({
  name,
  color = tokens.colors.text.onDark,
  accentColor = tokens.colors.semantic.gralatGold,
  pixelSize = 2,
}: {
  name: PixelIconName;
  color?: string;
  accentColor?: string;
  pixelSize?: number;
}) {
  const palette = useMemo<Record<string, string>>(() => {
    const isMono =
      name === "plus" ||
      name === "search" ||
      name === "close" ||
      name === "chevron";
    if (isMono) {
      const mono: Record<string, string> = { K: color };
      return mono;
    }
    const multi: Record<string, string> = {
      K: tokens.colors.hardware.pixelInk,
      B: color,
      W: tokens.colors.text.onDark,
      L: tokens.colors.hardware.trimHighlight,
      G: accentColor,
      R: tokens.colors.semantic.heartRed,
    };
    return multi;
  }, [accentColor, color, name]);

  return (
    <PixelSprite
      rows={ICON_MATRICES[name]}
      palette={palette}
      pixelSize={pixelSize}
    />
  );
}

/* ============================================================================
 * 4. 7x7 Pixel 4-Point Star Glint (echoes the starburst on the Graal title logo)
 * ========================================================================== */
const STAR_GLINT_ROWS = [
  "...G...",
  "...L...",
  "..LWL..",
  "GLWWWLG",
  "..LWL..",
  "...L...",
  "...G...",
] as const;

export function PixelStarGlint({ pixelSize = 2 }: { pixelSize?: number }) {
  const palette = useMemo<Record<string, string>>(
    () => ({
      W: tokens.colors.text.onDark,
      L: tokens.colors.semantic.gralatGoldLight,
      G: tokens.colors.semantic.gralatGold,
    }),
    []
  );

  return <PixelSprite rows={STAR_GLINT_ROWS} palette={palette} pixelSize={pixelSize} />;
}
