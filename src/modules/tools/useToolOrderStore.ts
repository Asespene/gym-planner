import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

import { CharacterToolId, normalizeToolOrder } from "./registry";

const safeAsyncStorage: StateStorage = {
  getItem: async (name: string) => {
    if (Platform.OS === "web" && typeof window === "undefined") {
      return null;
    }
    return AsyncStorage.getItem(name);
  },
  setItem: async (name: string, value: string) => {
    if (Platform.OS === "web" && typeof window === "undefined") {
      return;
    }
    await AsyncStorage.setItem(name, value);
  },
  removeItem: async (name: string) => {
    if (Platform.OS === "web" && typeof window === "undefined") {
      return;
    }
    await AsyncStorage.removeItem(name);
  },
};

interface ToolOrderState {
  recentByCharacter: Record<string, CharacterToolId[]>;
  recordToolUse: (characterId: string, toolId: CharacterToolId) => void;
}

export const useToolOrderStore = create<ToolOrderState>()(
  persist(
    (set) => ({
      recentByCharacter: {},
      recordToolUse: (characterId, toolId) => {
        if (!characterId) {
          return;
        }

        set((state) => {
          const current = normalizeToolOrder(state.recentByCharacter[characterId]);
          const topThree = current.slice(0, 3);
          if (topThree.includes(toolId)) {
            return state;
          }

          const nextOrder: CharacterToolId[] = [
            toolId,
            ...current.filter((id) => id !== toolId),
          ];

          return {
            recentByCharacter: {
              ...state.recentByCharacter,
              [characterId]: nextOrder,
            },
          };
        });
      },
    }),
    {
      name: "@gym-planner:character_tool_order_v1",
      storage: createJSONStorage(() => safeAsyncStorage),
    }
  )
);

export function getRecentToolOrder(
  recentByCharacter: Record<string, CharacterToolId[]>,
  characterId?: string
): CharacterToolId[] {
  if (!characterId) {
    return normalizeToolOrder();
  }
  return normalizeToolOrder(recentByCharacter[characterId]);
}
