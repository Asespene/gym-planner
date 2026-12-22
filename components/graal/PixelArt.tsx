import { memo, useMemo } from "react";
import { View } from "react-native";

import {
  GRALAT_PALETTES,
  type GralatColor,
  type PixelIconName,
  SPRITES,
  YIN_YANG_PALETTES,
  type YinYangTone,
} from "./pixelSprites";

export type { GralatColor, PixelIconName, SpriteName, YinYangTone } from "./pixelSprites";

interface PixelSpan {
  col: number;
  len: number;
  color: string;
}

interface PixelSpriteProps {
  rows: readonly string[];
  palette: Record<string, string>;
  pixelSize?: number;
  accessibilityLabel?: string;
}

/**
 * Single run-length-encoded 16-bit pixel sprite renderer.
 * Draws integer pixel blocks with zero anti-aliasing or scaling transforms.
 * Meaningful sprites expose accessibilityLabel; decorative sprites hide from screen readers.
 */
export const PixelSprite = memo(function PixelSprite({
  rows,
  palette,
  pixelSize = 2,
  accessibilityLabel,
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

  const isMeaningful = Boolean(accessibilityLabel);

  return (
    <View
      accessible={isMeaningful}
      accessibilityRole={isMeaningful ? "image" : undefined}
      accessibilityLabel={accessibilityLabel}
      accessibilityElementsHidden={!isMeaningful}
      importantForAccessibility={isMeaningful ? "yes" : "no-hide-descendants"}
      style={{ width, height, position: "relative" }}
    >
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

export function PixelYinYangOrb({
  tone = "heart",
  pixelSize = 2,
  accessibilityLabel,
}: {
  tone?: YinYangTone;
  pixelSize?: number;
  accessibilityLabel?: string;
}) {
  return (
    <PixelSprite
      rows={SPRITES.yinYang.rows}
      palette={YIN_YANG_PALETTES[tone]}
      pixelSize={pixelSize}
      accessibilityLabel={accessibilityLabel}
    />
  );
}

export function PixelGralat({
  color = "gold",
  pixelSize = 2,
  accessibilityLabel,
}: {
  color?: GralatColor;
  pixelSize?: number;
  accessibilityLabel?: string;
}) {
  if (color === "rainbow") {
    return (
      <PixelSprite
        rows={SPRITES.rainbowGralat.rows}
        palette={SPRITES.rainbowGralat.palette}
        pixelSize={pixelSize}
        accessibilityLabel={accessibilityLabel}
      />
    );
  }

  return (
    <PixelSprite
      rows={SPRITES.gralat.rows}
      palette={GRALAT_PALETTES[color]}
      pixelSize={pixelSize}
      accessibilityLabel={accessibilityLabel}
    />
  );
}

export function PixelIcon({
  name,
  color,
  accentColor,
  pixelSize = 2,
  accessibilityLabel,
}: {
  name: PixelIconName;
  color?: string;
  accentColor?: string;
  pixelSize?: number;
  accessibilityLabel?: string;
}) {
  const sprite = SPRITES[name];

  const palette = useMemo<Record<string, string>>(() => {
    if (!color && !accentColor) {
      return sprite.palette;
    }
    const next: Record<string, string> = { ...sprite.palette };
    if (color && "B" in next) {
      next.B = color;
    }
    if (accentColor && "G" in next) {
      next.G = accentColor;
    }
    return next;
  }, [accentColor, color, sprite.palette]);

  return (
    <PixelSprite
      rows={sprite.rows}
      palette={palette}
      pixelSize={pixelSize}
      accessibilityLabel={accessibilityLabel}
    />
  );
}

export function PixelStarGlint({
  pixelSize = 2,
  accessibilityLabel,
}: {
  pixelSize?: number;
  accessibilityLabel?: string;
}) {
  return (
    <PixelSprite
      rows={SPRITES.starGlint.rows}
      palette={SPRITES.starGlint.palette}
      pixelSize={pixelSize}
      accessibilityLabel={accessibilityLabel}
    />
  );
}
