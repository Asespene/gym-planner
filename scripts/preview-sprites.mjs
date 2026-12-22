import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import zlib from "node:zlib";
import ts from "typescript";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const tokensPath = path.join(rootDir, "src/theme/tokens.ts");
const spritesPath = path.join(rootDir, "components/graal/pixelSprites.ts");
const previewOutDir = path.join(rootDir, ".agents/previews");
const themeSpriteDir = path.join(rootDir, ".agents/themes/graal-classic/sprites");

/* ============================================================================
 * 1. Load live TypeScript tokens & sprite registry (zero external runtime deps)
 * ========================================================================== */
function loadTsModule(filePath, customRequire) {
  const source = fs.readFileSync(filePath, "utf8");
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
    fileName: filePath,
  });

  const moduleObj = { exports: {} };
  const fn = new Function("exports", "require", "module", outputText);
  fn(moduleObj.exports, customRequire, moduleObj);
  return moduleObj.exports;
}

const rnMock = {
  Platform: {
    OS: "web",
    select: (spec) => spec.web ?? spec.default,
  },
};

const { tokens } = loadTsModule(tokensPath, (id) => {
  if (id === "react-native") return rnMock;
  throw new Error(`Unexpected import in tokens.ts: ${id}`);
});

const { SPRITES, YIN_YANG_PALETTES, GRALAT_PALETTES } = loadTsModule(
  spritesPath,
  (id) => {
    if (id.endsWith("src/theme/tokens")) return { tokens };
    throw new Error(`Unexpected import in pixelSprites.ts: ${id}`);
  }
);

/* ============================================================================
 * 2. Minimal Pure-Node Lossless RGBA PNG Encoder + Nearest-Neighbor Canvas
 * ========================================================================== */
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, "ascii");
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgbaBuffer) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0; // filter: None
    rgbaBuffer.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function parseColor(colorStr) {
  if (colorStr.startsWith("#")) {
    const hex = colorStr.slice(1);
    const full =
      hex.length === 3
        ? hex
            .split("")
            .map((ch) => ch + ch)
            .join("")
        : hex;
    const r = parseInt(full.slice(0, 2), 16);
    const g = parseInt(full.slice(2, 4), 16);
    const b = parseInt(full.slice(4, 6), 16);
    const a = full.length === 8 ? parseInt(full.slice(6, 8), 16) : 255;
    return [r, g, b, a];
  }
  const match = colorStr.match(
    /rgba?\(\s*([0-9.]+)\s*,\s*([0-9.]+)\s*,\s*([0-9.]+)(?:\s*,\s*([0-9.]+))?\s*\)/i
  );
  if (match) {
    return [
      Math.round(Number(match[1])),
      Math.round(Number(match[2])),
      Math.round(Number(match[3])),
      match[4] !== undefined ? Math.round(Number(match[4]) * 255) : 255,
    ];
  }
  return [255, 0, 255, 255];
}

class PixelCanvas {
  constructor(width, height, bgColor) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4);
    this.fillRect(0, 0, width, height, bgColor);
  }

  setPixel(x, y, rgba) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const idx = (y * this.width + x) * 4;
    const srcA = rgba[3] / 255;
    if (srcA >= 1) {
      this.data[idx] = rgba[0];
      this.data[idx + 1] = rgba[1];
      this.data[idx + 2] = rgba[2];
      this.data[idx + 3] = 255;
      return;
    }
    const invA = 1 - srcA;
    this.data[idx] = Math.round(rgba[0] * srcA + this.data[idx] * invA);
    this.data[idx + 1] = Math.round(rgba[1] * srcA + this.data[idx + 1] * invA);
    this.data[idx + 2] = Math.round(rgba[2] * srcA + this.data[idx + 2] * invA);
    this.data[idx + 3] = 255;
  }

  fillRect(x, y, w, h, colorStr) {
    const rgba = parseColor(colorStr);
    for (let dy = 0; dy < h; dy++) {
      for (let dx = 0; dx < w; dx++) {
        this.setPixel(x + dx, y + dy, rgba);
      }
    }
  }

  strokeRect(x, y, w, h, thickness, colorStr) {
    this.fillRect(x, y, w, thickness, colorStr);
    this.fillRect(x, y + h - thickness, w, thickness, colorStr);
    this.fillRect(x, y, thickness, h, colorStr);
    this.fillRect(x + w - thickness, y, thickness, h, colorStr);
  }

  drawSprite(rows, palette, originX, originY, pixelSize) {
    const parsedPalette = {};
    for (const [k, v] of Object.entries(palette)) {
      parsedPalette[k] = parseColor(v);
    }
    for (let r = 0; r < rows.length; r++) {
      const row = rows[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        const rgba = parsedPalette[ch];
        if (!rgba) continue;
        for (let py = 0; py < pixelSize; py++) {
          for (let px = 0; px < pixelSize; px++) {
            this.setPixel(
              originX + c * pixelSize + px,
              originY + r * pixelSize + py,
              rgba
            );
          }
        }
      }
    }
  }

  drawText(text, x, y, colorStr, scale = 1) {
    const rgba = parseColor(colorStr);
    const upper = text.toUpperCase();
    let cursorX = x;
    for (const ch of upper) {
      const glyph = FONT_5X7[ch] ?? FONT_5X7[" "];
      for (let r = 0; r < glyph.length; r++) {
        const line = glyph[r];
        for (let c = 0; c < line.length; c++) {
          if (line[c] !== "#") continue;
          for (let sy = 0; sy < scale; sy++) {
            for (let sx = 0; sx < scale; sx++) {
              this.setPixel(
                cursorX + c * scale + sx,
                y + r * scale + sy,
                rgba
              );
            }
          }
        }
      }
      cursorX += 6 * scale;
    }
  }

  toPngBuffer() {
    return encodePng(this.width, this.height, this.data);
  }
}

/* Crisp 5x7 pixel bitmap font for nearest-neighbor labels */
const FONT_5X7 = {
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".####", "#....", "#....", "#....", "#....", "#....", ".####"],
  D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  G: [".####", "#....", "#....", "#.###", "#...#", "#...#", ".###."],
  H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  J: ["..###", "...#.", "...#.", "...#.", "#..#.", "#..#.", ".##.."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#...#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  Q: [".###.", "#...#", "#...#", "#...#", "#.#.#", "#..#.", ".##.#"],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
  U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  V: ["#...#", "#...#", "#...#", "#...#", "#...#", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#...#", "#...#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
  Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
  Z: ["#####", "....#", "...#.", "..#..", ".#...", "#....", "#####"],
  "0": [".###.", "#..##", "#.#.#", "#.#.#", "##..#", "#...#", ".###."],
  "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
  "2": [".###.", "#...#", "....#", "..##.", ".#...", "#....", "#####"],
  "3": ["####.", "....#", "....#", ".###.", "....#", "....#", "####."],
  "4": ["#...#", "#...#", "#...#", "#####", "....#", "....#", "....#"],
  "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
  "6": [".###.", "#....", "####.", "#...#", "#...#", "#...#", ".###."],
  "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
  "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
  "9": [".###.", "#...#", "#...#", ".####", "....#", "....#", ".###."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "-": [".....", ".....", ".....", "#####", ".....", ".....", "....."],
  "_": [".....", ".....", ".....", ".....", ".....", ".....", "#####"],
  ":": [".....", "..#..", ".....", ".....", ".....", "..#..", "....."],
  ".": [".....", ".....", ".....", ".....", ".....", ".....", "..#.."],
};

/* ============================================================================
 * 3. Resolve Variants & Render Preview Sheets
 * ========================================================================== */
function getVariantsForSprite(name, sprite) {
  if (name === "yinYang") {
    return Object.entries(YIN_YANG_PALETTES).map(([variant, palette]) => ({
      variant,
      palette,
    }));
  }
  if (name === "gralat") {
    return Object.entries(GRALAT_PALETTES).map(([variant, palette]) => ({
      variant,
      palette,
    }));
  }
  return [{ variant: "default", palette: sprite.palette }];
}

function renderSpriteSheetPng(name, sprite) {
  const rows = sprite.rows;
  const gridW = rows[0].length;
  const gridH = rows.length;
  const variants = getVariantsForSprite(name, sprite);

  const pad = 16;
  const headerH = 38;
  const colHeaderH = 18;
  const labelColW = variants.length > 1 ? 86 : 0;
  const cellW = Math.max(64, gridW * 3 + 24);
  const cellH = Math.max(60, gridH * 3 + 20);
  const cellGap = 10;
  const rowGap = 10;

  const cols = [
    { title: "2X DARK", bg: tokens.colors.surfaces.hudDeep, size: 2 },
    { title: "3X DARK", bg: tokens.colors.surfaces.hudDeep, size: 3 },
    { title: "2X COBBLE", bg: tokens.colors.surfaces.cobbleBase, size: 2 },
    { title: "3X COBBLE", bg: tokens.colors.surfaces.cobbleBase, size: 3 },
  ];

  const totalW =
    pad * 2 + labelColW + cols.length * cellW + (cols.length - 1) * cellGap;
  const totalH =
    pad * 2 +
    headerH +
    colHeaderH +
    variants.length * cellH +
    (variants.length - 1) * rowGap;

  const canvas = new PixelCanvas(totalW, totalH, tokens.colors.surfaces.hudBase);
  canvas.strokeRect(0, 0, totalW, totalH, 2, tokens.colors.hardware.pixelInk);
  canvas.fillRect(2, 2, totalW - 4, 3, tokens.colors.surfaces.oakBase);

  // Header title: NAME (WxH)
  const headerText = `${name} (${gridW}X${gridH})`;
  canvas.drawText(headerText, pad, pad + 4, tokens.colors.text.gralatGold, 2);
  canvas.fillRect(pad, pad + headerH - 6, totalW - pad * 2, 2, tokens.colors.hardware.pixelInk);

  // Column labels
  const colStartX = pad + labelColW;
  const colLabelY = pad + headerH + 2;
  for (let i = 0; i < cols.length; i++) {
    const cx = colStartX + i * (cellW + cellGap);
    canvas.drawText(cols[i].title, cx + 4, colLabelY, tokens.colors.text.mutedOnDark, 1);
  }

  // Variant rows
  for (let vIdx = 0; vIdx < variants.length; vIdx++) {
    const { variant, palette } = variants[vIdx];
    const rowY = pad + headerH + colHeaderH + vIdx * (cellH + rowGap);

    if (labelColW > 0) {
      canvas.drawText(
        variant,
        pad,
        rowY + Math.floor((cellH - 7) / 2),
        tokens.colors.text.onDark,
        1
      );
    }

    for (let cIdx = 0; cIdx < cols.length; cIdx++) {
      const col = cols[cIdx];
      const cx = colStartX + cIdx * (cellW + cellGap);
      canvas.fillRect(cx, rowY, cellW, cellH, col.bg);
      canvas.strokeRect(cx, rowY, cellW, cellH, 2, tokens.colors.hardware.pixelInk);

      const sprW = gridW * col.size;
      const sprH = gridH * col.size;
      const ox = cx + Math.floor((cellW - sprW) / 2);
      const oy = rowY + Math.floor((cellH - sprH) / 2);
      canvas.drawSprite(rows, palette, ox, oy, col.size);
    }
  }

  return canvas.toPngBuffer();
}

function renderStandaloneTilePng(rows, palette, scale = 8) {
  const gridW = rows[0].length;
  const gridH = rows.length;
  const pad = 16;
  const w = gridW * scale + pad * 2;
  const h = gridH * scale + pad * 2;
  const canvas = new PixelCanvas(w, h, tokens.colors.surfaces.hudDeep);
  canvas.strokeRect(0, 0, w, h, 2, tokens.colors.hardware.pixelInk);
  canvas.drawSprite(rows, palette, pad, pad, scale);
  return canvas.toPngBuffer();
}

/* ============================================================================
 * 4. CLI Entry Point
 * ========================================================================== */
const rawArgs = process.argv.slice(2).filter((a) => a !== "--");
const exportPng = rawArgs.includes("--export-png") || rawArgs.includes("--export");
const targetName = rawArgs.find((a) => !a.startsWith("--"));

const allNames = Object.keys(SPRITES);
if (targetName && !(targetName in SPRITES)) {
  console.error(
    `Unknown sprite "${targetName}". Available sprites: ${allNames.join(", ")}`
  );
  process.exit(1);
}

const selectedNames = targetName ? [targetName] : allNames;

if (exportPng) {
  fs.mkdirSync(themeSpriteDir, { recursive: true });
  const written = [];
  for (const name of selectedNames) {
    const sprite = SPRITES[name];
    const variants = getVariantsForSprite(name, sprite);
    for (const { variant, palette } of variants) {
      const fileName =
        variants.length > 1 ? `${name}-${variant}.png` : `${name}.png`;
      const outPath = path.join(themeSpriteDir, fileName);
      const pngBuf = renderStandaloneTilePng(sprite.rows, palette, 8);
      fs.writeFileSync(outPath, pngBuf);
      written.push(path.relative(rootDir, outPath));
    }
  }
  console.log(
    `Exported ${written.length} lossless sprite PNG(s) to ${path.relative(rootDir, themeSpriteDir)}/:`
  );
  for (const p of written) {
    console.log(`  ${p}`);
  }
} else {
  fs.mkdirSync(previewOutDir, { recursive: true });
  const written = [];
  for (const name of selectedNames) {
    const sprite = SPRITES[name];
    const outPath = path.join(previewOutDir, `${name}.png`);
    const pngBuf = renderSpriteSheetPng(name, sprite);
    fs.writeFileSync(outPath, pngBuf);
    written.push(path.relative(rootDir, outPath));
  }
  console.log(`Generated ${written.length} sprite preview PNG(s):`);
  for (const p of written) {
    console.log(`  ${p}`);
  }
}
