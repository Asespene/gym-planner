import { type PixelIconName } from "../../../components/graal/PixelArt";
import { tokens } from "../../theme/tokens";

export type CharacterToolId =
  | "plan"
  | "history"
  | "progress"
  | "achievements"
  | "nutrition";

export interface CharacterToolDefinition {
  id: CharacterToolId;
  tileTitle: string;
  modalLabel: string;
  icon: PixelIconName;
  iconColor: string;
  iconBg: string;
}

export const DEFAULT_TOOL_ORDER: CharacterToolId[] = [
  "plan",
  "history",
  "progress",
  "achievements",
  "nutrition",
];

export const CHARACTER_TOOLS: Record<CharacterToolId, CharacterToolDefinition> = {
  plan: {
    id: "plan",
    tileTitle: "Workout\nPlan",
    modalLabel: "Workout Plan",
    icon: "calendar",
    iconColor: tokens.colors.semantic.gralatGreenLight,
    iconBg: tokens.colors.surfaces.meadowDeep,
  },
  history: {
    id: "history",
    tileTitle: "Workout\nHistory",
    modalLabel: "Workout History",
    icon: "sword",
    iconColor: tokens.colors.semantic.pondBlueLight,
    iconBg: tokens.colors.rarity.blueDeep,
  },
  progress: {
    id: "progress",
    tileTitle: "Progress\n& PRs",
    modalLabel: "Progress & PRs",
    icon: "trophy",
    iconColor: tokens.colors.semantic.gralatGold,
    iconBg: tokens.colors.surfaces.hudDeep,
  },
  achievements: {
    id: "achievements",
    tileTitle: "Badges\n& Skins",
    modalLabel: "Achievements",
    icon: "shield",
    iconColor: tokens.colors.semantic.gralatGoldLight,
    iconBg: tokens.colors.rarity.goldDeep,
  },
  nutrition: {
    id: "nutrition",
    tileTitle: "Nutrition\nTracker",
    modalLabel: "Nutrition",
    icon: "lantern",
    iconColor: tokens.colors.semantic.heartRedLight,
    iconBg: tokens.colors.rarity.redDeep,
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
