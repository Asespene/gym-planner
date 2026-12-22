import { Platform, type TextStyle, type ViewStyle } from "react-native";

/**
 * Helper to apply CSS linear gradients across Web (`backgroundImage`)
 * and React Native 0.86+ (`experimental_backgroundImage`) using only active theme tokens.
 */
export function gradientBg(cssGradient: string): ViewStyle {
  return Platform.select({
    web: { backgroundImage: cssGradient } as unknown as ViewStyle,
    default: { experimental_backgroundImage: cssGradient },
  }) as ViewStyle;
}

/**
 * Single source of truth for the active design theme: celtic-rpg
 * Strictly mirrors `.agents/themes/celtic-rpg/TOKENS.md`.
 */
export const tokens = {
  colors: {
    surfaces: {
      parchmentLight: "#B3AC88",
      parchmentBase: "#9A9372",
      parchmentDark: "#7C7656",
      parchmentGrain: "rgba(94, 88, 64, 0.10)",
      wellDeep: "#120E0A",
      wellBase: "#1E1812",
      wellRaised: "#2B231B",
      charcoal: "#26241F",
    },
    overlays: {
      navy: "rgba(18, 32, 64, 0.55)",
      navyBorder: "rgba(18, 32, 64, 0.70)",
      crimson: "rgba(110, 20, 28, 0.55)",
      crimsonBorder: "rgba(110, 20, 28, 0.70)",
      forest: "rgba(22, 64, 40, 0.55)",
      forestBorder: "rgba(22, 64, 40, 0.70)",
    },
    metals: {
      goldHighlight: "#F0D68A",
      goldHighlight40: "rgba(240, 214, 138, 0.40)",
      goldHighlight15: "rgba(240, 214, 138, 0.15)",
      goldHighlight10: "rgba(240, 214, 138, 0.10)",
      goldHighlight08: "rgba(240, 214, 138, 0.08)",
      gold: "#C9A24A",
      gold60: "rgba(201, 162, 74, 0.60)",
      bronzeMid: "#9A6F2E",
      bronzeMid70: "rgba(154, 111, 46, 0.70)",
      bronzeDark: "#5E4219",
      bevelShadow: "#2A1C09",
    },
    semantic: {
      emerald: "#2FA66A",
      emeraldLight: "#5FD29A",
      cyan: "#3FB5D6",
      cyanLight: "#8FDCF0",
      crimson: "#C23A3A",
      crimsonLight: "#E86A6A",
      goldFocus: "#E8B84A",
      goldFocusLight: "#F6D57E",
      goldFocus40: "rgba(232, 184, 74, 0.40)",
    },
    rarity: {
      common: "#9A9372",
      rare: "#3FB5D6",
      epic: "#8E5BD1",
      legendary: "#E8B84A",
    },
    text: {
      onDark: "#EADFC4",
      mutedOnDark: "#A89C7C",
      onParchment: "#231E12",
      mutedOnParchment: "#4A4230",
      gold: "#E8B84A",
    },
  },

  gradients: {
    parchmentCanvas: gradientBg(
      "linear-gradient(180deg, #B3AC88 0%, #9A9372 45%, #9A9372 100%)"
    ),
    parchmentPlaque: gradientBg(
      "linear-gradient(180deg, #B3AC88 0%, #9A9372 68%, #7C7656 100%)"
    ),
    parchmentPlaquePressed: gradientBg(
      "linear-gradient(180deg, #7C7656 0%, #7C7656 100%)"
    ),
    bronzeButton: gradientBg(
      "linear-gradient(180deg, #C9A24A 0%, #9A6F2E 58%, #5E4219 100%)"
    ),
    stoneBar: gradientBg(
      "linear-gradient(180deg, #2B231B 0%, #1E1812 100%)"
    ),
    darkWell: gradientBg(
      "linear-gradient(180deg, #120E0A 0%, #1E1812 100%)"
    ),
    metalFrame: gradientBg(
      "linear-gradient(180deg, #F0D68A 0%, #C9A24A 45%, #9A6F2E 80%, #5E4219 100%)"
    ),
    fillXp: gradientBg("linear-gradient(180deg, #F6D57E 0%, #E8B84A 100%)"),
    fillHealth: gradientBg("linear-gradient(180deg, #5FD29A 0%, #2FA66A 100%)"),
    fillEnergy: gradientBg("linear-gradient(180deg, #8FDCF0 0%, #3FB5D6 100%)"),
    fillDanger: gradientBg("linear-gradient(180deg, #E86A6A 0%, #C23A3A 100%)"),
  },

  typography: {
    fonts: {
      display: Platform.select({
        web: "'Cinzel', Georgia, serif",
        ios: "Georgia",
        android: "serif",
        default: "serif",
      }),
      body: Platform.select({
        web: "'EB Garamond', Georgia, serif",
        ios: "Georgia",
        android: "serif",
        default: "serif",
      }),
    },
    roles: {
      display: { fontSize: 28, lineHeight: 34, fontWeight: "700" as const },
      sectionTitle: { fontSize: 20, lineHeight: 26, fontWeight: "600" as const },
      cardTitle: { fontSize: 16, lineHeight: 22, fontWeight: "600" as const },
      body: { fontSize: 17, lineHeight: 24, fontWeight: "400" as const },
      bodySmall: { fontSize: 15, lineHeight: 21, fontWeight: "400" as const },
      numeric: { fontSize: 20, lineHeight: 26, fontWeight: "700" as const },
      numericLg: { fontSize: 28, lineHeight: 34, fontWeight: "700" as const },
      numericSm: { fontSize: 16, lineHeight: 22, fontWeight: "700" as const },
      caption: { fontSize: 14, lineHeight: 19, fontWeight: "500" as const },
    },
    numericVariant: ["lining-nums", "tabular-nums"] as TextStyle["fontVariant"],
    textShadows: {
      onDark: {
        textShadowColor: "rgba(0, 0, 0, 0.85)",
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 0,
      } as TextStyle,
      onParchment: {
        textShadowColor: "rgba(255, 240, 200, 0.35)",
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 0,
      } as TextStyle,
      goldTitle: {
        textShadowColor: "#2A1C09",
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 4,
      } as TextStyle,
    },
  },

  borders: {
    frameThinWidth: 1,
    frameStandardWidth: 2,
    frameHeavyWidth: 3,
    dividerWidth: 1,
  },

  radii: {
    sm: 2,
    md: 4,
    lg: 8,
    round: 999,
  },

  elevation: {
    inset1: {
      boxShadow:
        "inset 0px 2px 4px rgba(0, 0, 0, 0.65), inset 0px -1px 0px rgba(240, 214, 138, 0.10)",
    } as ViewStyle,
    inset2: {
      boxShadow: "inset 0px 3px 6px rgba(0, 0, 0, 0.75)",
    } as ViewStyle,
    flat: {
      boxShadow: "0px 1px 0px #2A1C09",
      elevation: 1,
    } as ViewStyle,
    raised1: {
      boxShadow: "0px 2px 0px #2A1C09, 0px 4px 8px rgba(0, 0, 0, 0.45)",
      elevation: 3,
    } as ViewStyle,
    raised2: {
      boxShadow: "0px 6px 0px #2A1C09, 0px 12px 24px rgba(0, 0, 0, 0.60)",
      elevation: 8,
    } as ViewStyle,
  },

  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
    panelPaddingMin: 16,
    tapTargetMin: 48,
  },

  motion: {
    pressMs: 180,
    rewardMs: 500,
    barGainMs: 750,
  },
} as const;
