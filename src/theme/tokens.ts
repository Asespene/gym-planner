import { Platform, type TextStyle, type ViewStyle } from "react-native";

const crispPixelText: TextStyle =
  Platform.OS === "web"
    ? ({
        WebkitFontSmoothing: "none",
        MozOsxFontSmoothing: "grayscale",
      } as unknown as TextStyle)
    : {};

/**
 * Single source of truth for the active design theme: graal-classic (16-bit Pixel)
 * Strictly mirrors `.agents/themes/graal-classic/TOKENS.md`.
 */
export const tokens = {
  colors: {
    surfaces: {
      meadowDeep: "#14471A",
      meadowBase: "#1F6E24",
      meadowLight: "#3BA838",
      cobbleLight: "#E4DEC9",
      cobbleBase: "#D4CCB2",
      cobbleDark: "#B5AC90",
      oakLight: "#D9B682",
      oakBase: "#BA915A",
      oakDark: "#8A6536",
      hudDeep: "#16120E",
      hudBase: "#241D17",
      hudRaised: "#332920",
      hudGlassGreen: "rgba(31, 110, 36, 0.75)",
      modalScrim: "rgba(22, 18, 14, 0.80)",
    },
    overlays: {
      water: "rgba(59, 125, 216, 0.45)",
      torch: "rgba(247, 201, 72, 0.22)",
    },
    hardware: {
      pixelInk: "#1A120B",
      trimHighlight: "#EFE2C2",
      trimHighlight55: "rgba(239, 226, 194, 0.55)",
      trimHighlight30: "rgba(239, 226, 194, 0.30)",
      trimOak: "#8A6536",
      trimShadow: "#4A331C",
      hudRim: "rgba(255, 248, 235, 0.80)",
    },
    semantic: {
      gralatGreen: "#28A745",
      gralatGreenLight: "#5CE076",
      pondBlue: "#3B7DD8",
      pondBlueLight: "#79B4FF",
      heartRed: "#D92B2B",
      heartRedLight: "#FF6B6B",
      gralatGold: "#F7C948",
      gralatGoldLight: "#FFE68A",
      gralatGold40: "rgba(247, 201, 72, 0.40)",
    },
    rarity: {
      green: "#28A745",
      blue: "#3B7DD8",
      blueShade: "#26569E",
      blueDeep: "#1A3A6E",
      red: "#D92B2B",
      redShade: "#991B1B",
      redDeep: "#5C1111",
      gold: "#F7C948",
      goldShade: "#C9961A",
      goldDeep: "#8C640B",
      blackLight: "#8C8984",
      black: "#4E4A46",
      blackShade: "#332F2B",
      blackDeep: "#211D1A",
      purpleLight: "#C78CF0",
      purple: "#9B4DCA",
      purpleShade: "#6E2F99",
      purpleDeep: "#431B61",
    },
    text: {
      onLight: "#21170E",
      mutedOnLight: "#4D3B26",
      onDark: "#FFF8EB",
      mutedOnDark: "#CFC2A8",
      gralatGold: "#F7C948",
    },
  },

  typography: {
    crispPixelText,
    fonts: {
      crestTitle: Platform.select({
        web: "'Cinzel Decorative', 'Cinzel', Georgia, serif",
        ios: "CinzelDecorative_700Bold",
        android: "CinzelDecorative_700Bold",
        default: "CinzelDecorative_700Bold",
      }),
      crestSubtitle: Platform.select({
        web: "'Cinzel', Georgia, serif",
        ios: "Cinzel_700Bold",
        android: "Cinzel_700Bold",
        default: "Cinzel_700Bold",
      }),
      display: Platform.select({
        web: "'Silkscreen', monospace",
        ios: "Silkscreen_700Bold",
        android: "Silkscreen_700Bold",
        default: "Silkscreen_700Bold",
      }),
      body: Platform.select({
        web: "'IBM Plex Sans', system-ui, sans-serif",
        ios: "IBMPlexSans_500Medium",
        android: "IBMPlexSans_500Medium",
        default: "IBMPlexSans_500Medium",
      }),
    },
    roles: {
      display: { fontSize: 20, lineHeight: 26, fontWeight: "700" as const },
      sectionTitle: { fontSize: 16, lineHeight: 22, fontWeight: "700" as const },
      cardTitle: { fontSize: 14, lineHeight: 20, fontWeight: "700" as const },
      body: { fontSize: 15, lineHeight: 22, fontWeight: "500" as const },
      bodySmall: { fontSize: 14, lineHeight: 20, fontWeight: "500" as const },
      numeric: { fontSize: 18, lineHeight: 24, fontWeight: "700" as const },
      numericSm: { fontSize: 13, lineHeight: 18, fontWeight: "700" as const },
      caption: { fontSize: 12, lineHeight: 16, fontWeight: "700" as const },
    },
    numericVariant: ["lining-nums", "tabular-nums"] as TextStyle["fontVariant"],
    textShadows: {
      onDark: {
        textShadowColor: "#1A120B",
        textShadowOffset: { width: 0, height: 2 },
        textShadowRadius: 0,
      } as TextStyle,
      onLight: {
        textShadowColor: "rgba(239, 226, 194, 0.55)",
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 0,
      } as TextStyle,
      crestTitle: (Platform.OS === "web"
        ? {
            textShadow:
              "-1.5px -1.5px 0 #1A120B, 1.5px -1.5px 0 #1A120B, -1.5px 1.5px 0 #1A120B, 1.5px 1.5px 0 #1A120B, 0px 3px 0 #1A120B",
          }
        : {
            textShadowColor: "#1A120B",
            textShadowOffset: { width: 0, height: 2 },
            textShadowRadius: 0,
          }) as TextStyle,
    },
  },

  borders: {
    frameThinWidth: 2,
    frameStandardWidth: 2,
    frameHeavyWidth: 3,
    bevelWidth: 3,
  },

  radii: {
    pixel: 0,
  },

  disabledOpacity: 0.55,

  elevation: {
    inset1: {
      boxShadow:
        "inset 0px 3px 0px rgba(26, 18, 11, 0.75), inset 3px 0px 0px rgba(26, 18, 11, 0.45)",
    } as ViewStyle,
    inset2: {
      boxShadow: "inset 0px 4px 0px rgba(26, 18, 11, 0.90)",
    } as ViewStyle,
    flat: {
      boxShadow: "0px 2px 0px #1A120B",
      elevation: 2,
    } as ViewStyle,
    raised1: {
      boxShadow: "0px 4px 0px #1A120B",
      elevation: 4,
    } as ViewStyle,
    raised2: {
      boxShadow: "0px 6px 0px #1A120B",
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
    pressMs: 120,
    rewardMs: 380,
    barGainMs: 400,
  },
} as const;
