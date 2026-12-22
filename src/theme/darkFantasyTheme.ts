import { Platform } from "react-native";

export const darkFantasy = {
  colors: {
    bgBase: "#0C0A0B",
    bgPanel: "#17130F",
    borderBronze: "#8A6A3B",
    borderGold: "#D4A94F",
    accentEmber: "#E0572B",
    textPrimary: "#EDE3CF",
    textMuted: "#9A8C73",
    mana: "#4F7BD9",
    rarity: {
      common: "#9AA0B4",
      rare: "#3D8BFF",
      epic: "#A855F7",
      legendary: "#FFB020",
    },
  },
  fonts: {
    display: Platform.select({
      web: "'Cinzel', 'Cormorant SC', Georgia, serif",
      ios: "Georgia",
      android: "serif",
      default: "serif",
    }),
    body: Platform.select({
      web: "'Inter', 'Source Sans 3', system-ui, sans-serif",
      default: undefined,
    }),
  },
  type: {
    xs: 12,
    sm: 14,
    md: 16,
    lg: 20,
    xl: 28,
    xxl: 40,
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  radius: {
    none: 0,
    sm: 2,
    md: 4,
  },
  motion: {
    durationFast: 300,
    durationNormal: 380,
    durationSlow: 450,
    xpFill: 700,
  },
} as const;
