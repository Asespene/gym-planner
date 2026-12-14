import { Ionicons } from "@expo/vector-icons";

import { theme } from "../../theme/theme";

export type CharacterToolId = "plan" | "history" | "progress" | "nutrition";

export interface CharacterToolDefinition {
  id: CharacterToolId;
  tileTitle: string;
  modalLabel: string;
  tileIcon: keyof typeof Ionicons.glyphMap;
  modalIcon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  iconBg: string;
}

export const DEFAULT_TOOL_ORDER: CharacterToolId[] = [
  "plan",
  "history",
  "progress",
  "nutrition",
];

export const CHARACTER_TOOLS: Record<CharacterToolId, CharacterToolDefinition> = {
  plan: {
    id: "plan",
    tileTitle: "Workout\nPlan",
    modalLabel: "Workout Plan",
    tileIcon: "calendar",
    modalIcon: "calendar-outline",
    iconColor: "#0f766e",
    iconBg: theme.colors.surfaceTint,
  },
  history: {
    id: "history",
    tileTitle: "Workout\nHistory",
    modalLabel: "Workout History",
    tileIcon: "time",
    modalIcon: "time-outline",
    iconColor: "#4f46e5",
    iconBg: "#e0e7ff",
  },
  progress: {
    id: "progress",
    tileTitle: "Progress\n& PRs",
    modalLabel: "Progress & PRs",
    tileIcon: "trophy",
    modalIcon: "trophy-outline",
    iconColor: "#d97706",
    iconBg: theme.colors.warningBg,
  },
  nutrition: {
    id: "nutrition",
    tileTitle: "Nutrition\nTracker",
    modalLabel: "Nutrition",
    tileIcon: "restaurant",
    modalIcon: "restaurant-outline",
    iconColor: "#059669",
    iconBg: "#dcfce7",
  },
};

export const CHARACTER_TOOL_LIST: CharacterToolDefinition[] = DEFAULT_TOOL_ORDER.map(
  (id) => CHARACTER_TOOLS[id]
);

export function normalizeToolOrder(order?: CharacterToolId[]): CharacterToolId[] {
  const validSet = new Set<CharacterToolId>(DEFAULT_TOOL_ORDER);
  const seen = new Set<CharacterToolId>();
  const normalized: CharacterToolId[] = [];

  for (const id of order ?? []) {
    if (validSet.has(id) && !seen.has(id)) {
      seen.add(id);
      normalized.push(id);
    }
  }

  for (const id of DEFAULT_TOOL_ORDER) {
    if (!seen.has(id)) {
      seen.add(id);
      normalized.push(id);
    }
  }

  return normalized;
}
