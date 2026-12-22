import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const tokensPath = path.join(rootDir, "src/theme/tokens.ts");
const spritesPath = path.join(rootDir, "components/graal/pixelSprites.ts");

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

function collectStringValues(obj, set = new Set()) {
  for (const val of Object.values(obj)) {
    if (typeof val === "string") {
      set.add(val);
    } else if (val && typeof val === "object") {
      collectStringValues(val, set);
    }
  }
  return set;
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

const validColorTokens = collectStringValues(tokens.colors);
const pixelInk = tokens.colors.hardware.pixelInk;

const { SPRITES, YIN_YANG_PALETTES, GRALAT_PALETTES } = loadTsModule(
  spritesPath,
  (id) => {
    if (id.endsWith("src/theme/tokens")) return { tokens };
    throw new Error(`Unexpected import in pixelSprites.ts: ${id}`);
  }
);

const errors = [];

// 0. Ensure pixelSprites.ts contains zero raw hex literals
const spriteSource = fs.readFileSync(spritesPath, "utf8");
const hexMatches = spriteSource.match(/#[0-9A-Fa-f]{3,8}\b/g);
if (hexMatches && hexMatches.length > 0) {
  errors.push(`pixelSprites.ts contains raw hex literal(s): ${hexMatches.join(", ")}`);
}

function validatePalette(contextName, rows, palette) {
  for (const [key, value] of Object.entries(palette)) {
    if (!validColorTokens.has(value)) {
      errors.push(`${contextName}: palette['${key}'] value "${value}" is not a token in src/theme/tokens.ts`);
    }
    if (key === "K" && value !== pixelInk) {
      errors.push(`${contextName}: palette['K'] must always be pixelInk ("${pixelInk}"), got "${value}"`);
    }
  }

  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c];
      if (ch === "." || ch === " ") continue;
      if (!(ch in palette)) {
        errors.push(`${contextName}: character '${ch}' at row ${r}, col ${c} missing from palette`);
      }
    }
  }
}

const spriteEntries = Object.entries(SPRITES);
console.log(`Validating ${spriteEntries.length} Graal-Classic sprites...`);

for (const [name, sprite] of spriteEntries) {
  const { rows, palette, label } = sprite;

  if (!label || typeof label !== "string" || label.trim().length === 0) {
    errors.push(`${name}: missing default accessibility label`);
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    errors.push(`${name}: rows must be a non-empty array`);
    continue;
  }

  const width = rows[0].length;
  const height = rows.length;

  if (width < 7 || width > 14 || height < 7 || height > 14) {
    errors.push(`${name}: size ${width}x${height} outside allowed 7x7..14x14 bounds`);
  }

  for (let r = 0; r < rows.length; r++) {
    if (rows[r].length !== width) {
      errors.push(`${name}: row ${r} length ${rows[r].length} !== expected width ${width}`);
    }
  }

  validatePalette(`SPRITES.${name}`, rows, palette);
  console.log(`  OK  ${name.padEnd(15)} ${width}x${height}  "${label}"`);
}

for (const [tone, pal] of Object.entries(YIN_YANG_PALETTES)) {
  validatePalette(`YIN_YANG_PALETTES.${tone}`, SPRITES.yinYang.rows, pal);
}
console.log(`  OK  YIN_YANG_PALETTES (${Object.keys(YIN_YANG_PALETTES).join(", ")})`);

for (const [color, pal] of Object.entries(GRALAT_PALETTES)) {
  validatePalette(`GRALAT_PALETTES.${color}`, SPRITES.gralat.rows, pal);
}
console.log(`  OK  GRALAT_PALETTES (${Object.keys(GRALAT_PALETTES).join(", ")})`);

if (errors.length > 0) {
  console.error("\nSprite validation FAILED:");
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  process.exit(1);
}

console.log("\nAll sprite checks PASSED (0 errors).");
