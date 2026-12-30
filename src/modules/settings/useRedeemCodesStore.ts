import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface RedeemCodesState {
  redeemedSkinIds: string[];
  addRedeemedSkinId: (skinId: string) => void;
}

export const useRedeemCodesStore = create<RedeemCodesState>()(
  persist(
    (set) => ({
      redeemedSkinIds: [],
      addRedeemedSkinId: (skinId) =>
        set((state) => {
          if (state.redeemedSkinIds.includes(skinId)) {
            return state;
          }
          return {
            redeemedSkinIds: [...state.redeemedSkinIds, skinId],
          };
        }),
    }),
    {
      name: "@gym-planner:redeemed_codes",
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
