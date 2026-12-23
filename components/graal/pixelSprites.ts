import { tokens } from "../../src/theme/tokens";

export interface SpriteDefinition {
  rows: readonly string[];
  palette: Record<string, string>;
  label: string;
}

export type YinYangTone = "heart" | "completed" | "water" | "empty";
export type GralatColor = "green" | "blue" | "red" | "gold" | "black" | "rainbow";
export type StandardGralatColor = Exclude<GralatColor, "rainbow">;

const INK = tokens.colors.hardware.pixelInk;
const WHITE = tokens.colors.text.onDark;
const HIGHLIGHT = tokens.colors.hardware.trimHighlight;
const GOLD = tokens.colors.semantic.gralatGold;
const RED = tokens.colors.semantic.heartRed;

/**
 * Keyed palettes over the shared 12x12 Yin-Yang Heart Orb grid.
 */
export const YIN_YANG_PALETTES: Record<YinYangTone, Record<string, string>> = {
  heart: {
    K: INK,
    W: WHITE,
    L: HIGHLIGHT,
    R: tokens.colors.semantic.heartRed,
    H: tokens.colors.semantic.heartRedLight,
  },
  completed: {
    K: INK,
    W: WHITE,
    L: HIGHLIGHT,
    R: tokens.colors.semantic.gralatGreen,
    H: tokens.colors.semantic.gralatGreenLight,
  },
  water: {
    K: INK,
    W: WHITE,
    L: HIGHLIGHT,
    R: tokens.colors.semantic.pondBlue,
    H: tokens.colors.semantic.pondBlueLight,
  },
  empty: {
    K: INK,
    W: tokens.colors.surfaces.hudRaised,
    L: tokens.colors.hardware.trimOak,
    R: tokens.colors.surfaces.hudDeep,
    H: tokens.colors.surfaces.hudBase,
  },
};

/**
 * Keyed palettes over the shared 14x14 Twin-Crystal Gralat grid.
 */
export const GRALAT_PALETTES: Record<StandardGralatColor, Record<string, string>> = {
  green: {
    K: INK,
    W: WHITE,
    L: tokens.colors.semantic.gralatGreenLight,
    B: tokens.colors.semantic.gralatGreen,
    S: tokens.colors.surfaces.meadowBase,
    D: tokens.colors.surfaces.meadowDeep,
  },
  blue: {
    K: INK,
    W: WHITE,
    L: tokens.colors.semantic.pondBlueLight,
    B: tokens.colors.semantic.pondBlue,
    S: tokens.colors.rarity.blueShade,
    D: tokens.colors.rarity.blueDeep,
  },
  red: {
    K: INK,
    W: WHITE,
    L: tokens.colors.semantic.heartRedLight,
    B: tokens.colors.semantic.heartRed,
    S: tokens.colors.rarity.redShade,
    D: tokens.colors.rarity.redDeep,
  },
  gold: {
    K: INK,
    W: WHITE,
    L: tokens.colors.semantic.gralatGoldLight,
    B: tokens.colors.semantic.gralatGold,
    S: tokens.colors.rarity.goldShade,
    D: tokens.colors.rarity.goldDeep,
  },
  black: {
    K: INK,
    W: WHITE,
    L: tokens.colors.rarity.blackLight,
    B: tokens.colors.rarity.black,
    S: tokens.colors.rarity.blackShade,
    D: tokens.colors.rarity.blackDeep,
  },
};

/**
 * Single source of truth for all Graal-Classic pixel sprite grids and palettes.
 * Rules: '.' is transparent, 'K' is always pixelInk, all colors come from src/theme/tokens.ts.
 */
export const SPRITES = {
  shield: {
    rows: [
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
    palette: { K: INK, B: WHITE, W: WHITE, L: HIGHLIGHT },
    label: "Shield",
  },
  person: {
    rows: [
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
    palette: { K: INK, B: WHITE, W: WHITE },
    label: "Profile",
  },
  sword: {
    rows: [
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
    palette: { K: INK, B: WHITE, L: HIGHLIGHT, G: GOLD, R: RED },
    label: "Sword",
  },
  trophy: {
    rows: [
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
    palette: { K: INK, G: GOLD, L: HIGHLIGHT },
    label: "Trophy",
  },
  moon: {
    rows: [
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
    palette: { K: INK, B: tokens.colors.semantic.pondBlueLight, L: HIGHLIGHT },
    label: "Rest day moon",
  },
  calendar: {
    rows: [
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
    palette: { K: INK, W: WHITE, R: RED },
    label: "Calendar",
  },
  plus: {
    rows: [
      "....BB....",
      "....BB....",
      "....BB....",
      ".BBBBBBBB.",
      ".BBBBBBBB.",
      "....BB....",
      "....BB....",
      "....BB....",
      "..........",
      "..........",
    ],
    palette: { B: WHITE },
    label: "Add",
  },
  search: {
    rows: [
      "..BBBB....",
      ".B....B...",
      "B......B..",
      "B......B..",
      "B......B..",
      ".B....BB..",
      "..BBBB.BB.",
      "........BB",
      ".........B",
    ],
    palette: { B: tokens.colors.text.mutedOnDark },
    label: "Search",
  },
  close: {
    rows: [
      "BB......BB",
      ".BB....BB.",
      "..BB..BB..",
      "...BBBB...",
      "....BB....",
      "...BBBB...",
      "..BB..BB..",
      ".BB....BB.",
      "BB......BB",
    ],
    palette: { B: tokens.colors.text.mutedOnDark },
    label: "Close",
  },
  chevron: {
    rows: [
      ".BB.......",
      "..BB......",
      "...BB.....",
      "....BB....",
      ".....BB...",
      "....BB....",
      "...BB.....",
      "..BB......",
      ".BB.......",
    ],
    palette: { B: GOLD },
    label: "Next",
  },
  play: {
    rows: [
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
    palette: { K: INK, B: tokens.colors.text.onLight },
    label: "Play",
  },
  check: {
    rows: [
      ".......KK.",
      "......KLLK",
      ".....KLLBK",
      ".KK.KLLBK.",
      "KLLKLLBK..",
      "KLBBLBK...",
      ".KBBBK....",
      "..KBBK....",
      "...KK.....",
    ],
    palette: {
      K: INK,
      B: tokens.colors.semantic.gralatGreen,
      L: tokens.colors.semantic.gralatGreenLight,
    },
    label: "Completed",
  },
  cross: {
    rows: [
      ".KK....KK.",
      "KLLK..KLLK",
      "KLBBKKLBSK",
      ".KBBBBBSK.",
      "..KBBBSK..",
      "..KBBBSK..",
      ".KLBBBBSK.",
      "KLBSKKBBSK",
      "KBSK..KBSK",
      ".KK....KK.",
    ],
    palette: {
      K: INK,
      B: RED,
      L: tokens.colors.semantic.heartRedLight,
      S: tokens.colors.rarity.redShade,
    },
    label: "Not completed",
  },
  questExclaim: {
    rows: [
      "...KKKK...",
      "..KWWLBK..",
      "..KWLBBK..",
      "..KLBBSK..",
      "..KLBBSK..",
      "..KBBSSK..",
      "...KBSK...",
      "...KBSK...",
      "...KKKK...",
      "..........",
      "...KKKK...",
      "..KWLBSK..",
      "..KBBSSK..",
      "...KKKK...",
    ],
    palette: {
      K: INK,
      W: WHITE,
      L: tokens.colors.semantic.gralatGoldLight,
      B: GOLD,
      S: tokens.colors.rarity.goldShade,
    },
    label: "Daily quest marker",
  },
  questQuestion: {
    rows: [
      "..KKKKKK..",
      ".KWWLLBBK.",
      "KWLBBKBBSK",
      "KLBSK.KBSK",
      ".KKK.KLBSK",
      "...KKLBSK.",
      "...KLBSK..",
      "...KBSK...",
      "...KKKK...",
      "..........",
      "...KKKK...",
      "..KWLBSK..",
      "..KBBSSK..",
      "...KKKK...",
    ],
    palette: {
      K: INK,
      W: WHITE,
      L: tokens.colors.semantic.gralatGoldLight,
      B: GOLD,
      S: tokens.colors.rarity.goldShade,
    },
    label: "Mystery quest marker",
  },
  lantern: {
    rows: [
      "...KKK...",
      "..KSSSK..",
      ".KKKKKKK.",
      "KSSSSSSSK",
      ".KKLWLKK.",
      ".KGLWWGK.",
      ".KGLWGGK.",
      ".KGGSGGK.",
      ".KKGGGKK.",
      ".KSSSSSK.",
      "..KKKKK..",
      "...KSK...",
      "....K....",
    ],
    palette: {
      K: INK,
      S: tokens.colors.surfaces.hudRaised,
      W: WHITE,
      L: tokens.colors.semantic.gralatGoldLight,
      G: GOLD,
    },
    label: "Hanging lantern",
  },
  vineCluster: {
    rows: [
      "..KK....",
      ".KHLK...",
      ".KRGK.KK",
      "..KKKLLK",
      ".KK.KBGK",
      "KLLKKHRK",
      "KBGK.KRK",
      ".KK.KKK.",
      ".KHKLLK.",
      ".KRKBGK.",
      ".KKBKK..",
      "..KK....",
    ],
    palette: {
      K: INK,
      L: tokens.colors.surfaces.meadowLight,
      B: tokens.colors.semantic.gralatGreen,
      G: tokens.colors.surfaces.meadowBase,
      R: RED,
      H: tokens.colors.semantic.heartRedLight,
    },
    label: "Climbing ivy vine",
  },
  vineTrail: {
    rows: [
      ".KKK.....",
      "KLLBK....",
      "KBBGK.KK.",
      ".KKHKKLLK",
      "..KRKBBGK",
      ".KLLBKKK.",
      ".KBGK....",
      "..KK.KK..",
      "....KHLK.",
      "...KRRGK.",
      "....KKK..",
      "...KLLK..",
      "...KBGK..",
      "....KK...",
    ],
    palette: {
      K: INK,
      L: tokens.colors.surfaces.meadowLight,
      B: tokens.colors.semantic.gralatGreen,
      G: tokens.colors.surfaces.meadowBase,
      R: RED,
      H: tokens.colors.semantic.heartRedLight,
    },
    label: "Draping ivy vine",
  },
  fist: {
    rows: [
      "....KKKKKK....",
      "...KLLLRLLK...",
      "..KLRRRRRRSK..",
      "..KLRRRRRRSK..",
      ".KKKKKRRRRSSK.",
      "KLLRKKLLLLSSK.",
      "KLRRKKKKKKSSK.",
      "KLRRKRRRRSSK..",
      ".KLLRRRRRSSK..",
      "..KKKKKKKKK...",
      "...KLRWKWSK...",
      "...KRRKWKSK...",
      "...KLRWKWSK...",
      "....KKKKKK....",
    ],
    palette: {
      K: INK,
      W: WHITE,
      L: tokens.colors.semantic.heartRedLight,
      R: RED,
      S: tokens.colors.rarity.redShade,
    },
    label: "Workout boxing glove",
  },
  bomb: {
    rows: [
      "........GWG...",
      ".......KRGK...",
      "......KRGK....",
      "....KKKKKK....",
      "..KKBKGGKBKK..",
      ".KBBWKKKKBBBK.",
      "KBBWLLBLLBBBSK",
      "KBLLBBBBBBBBSK",
      "KBLLLLLBBBBBSK",
      "KBBLLLLBBBBSSK",
      ".KBBBBBBBBSSK.",
      "..KBBBBBSSSK..",
      "...KKSSSSKK...",
      ".....KKKK.....",
    ],
    palette: {
      K: INK,
      W: WHITE,
      G: GOLD,
      R: RED,
      L: tokens.colors.semantic.pondBlueLight,
      B: tokens.colors.semantic.pondBlue,
      S: tokens.colors.rarity.blueShade,
    },
    label: "Explosive sets bomb",
  },
  yinYang: {
    rows: [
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
    ],
    palette: YIN_YANG_PALETTES.heart,
    label: "Yin-yang heart orb",
  },
  gralat: {
    rows: [
      "..KKKK........",
      ".KLLBBK...KKK.",
      "KLBLLBSK.KWLBK",
      "KBBBLBDSKKLBSK",
      "KBBBLSDDKBSSK.",
      "KLLWLLSDKBSDK.",
      ".KBBWWLSLSDK..",
      "..KBBBLWSBK...",
      "...KBBLLBSBK..",
      "....KBBLWLLSK.",
      ".....KBLSDDDK.",
      "......KLSDDDK.",
      ".......KSDDK..",
      "........KKK...",
    ],
    palette: GRALAT_PALETTES.gold,
    label: "Gralat crystal",
  },
  rainbowGralat: {
    rows: [
      "..KKKK........",
      ".K1122K...KKK.",
      "K121122K.KW12K",
      "K2221242KK124K",
      "K2244444K244K.",
      "K33W3344K444K.",
      ".K44WW55566K..",
      "..K5556W66K...",
      "...K5667668K..",
      "....K667W778K.",
      ".....K77899PK.",
      "......K799PPK.",
      ".......K9PPK..",
      "........KKK...",
    ],
    palette: {
      K: INK,
      W: WHITE,
      "1": tokens.colors.semantic.heartRedLight,
      "2": tokens.colors.semantic.heartRed,
      "3": tokens.colors.semantic.gralatGoldLight,
      "4": tokens.colors.semantic.gralatGold,
      "5": tokens.colors.semantic.gralatGreenLight,
      "6": tokens.colors.semantic.gralatGreen,
      "7": tokens.colors.semantic.pondBlueLight,
      "8": tokens.colors.semantic.pondBlue,
      "9": tokens.colors.rarity.purple,
      P: tokens.colors.rarity.purpleShade,
    },
    label: "Rainbow gralat crystal",
  },
  starGlint: {
    rows: [
      "...G...",
      "...L...",
      "..LWL..",
      "GLWWWLG",
      "..LWL..",
      "...L...",
      "...G...",
    ],
    palette: {
      W: WHITE,
      L: tokens.colors.semantic.gralatGoldLight,
      G: GOLD,
    },
    label: "Star glint",
  },
} as const satisfies Record<string, SpriteDefinition>;

export type SpriteName = keyof typeof SPRITES;

export type PixelIconName =
  | "shield"
  | "person"
  | "sword"
  | "trophy"
  | "moon"
  | "calendar"
  | "plus"
  | "search"
  | "close"
  | "chevron"
  | "play"
  | "check"
  | "cross"
  | "questExclaim"
  | "questQuestion"
  | "lantern"
  | "vineCluster"
  | "vineTrail"
  | "fist"
  | "bomb";
