import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

export type WeightUnit = "lb" | "kg";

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

interface WeightUnitState {
  unit: WeightUnit;
  setUnit: (unit: WeightUnit) => void;
  bodyweightLb: number | null;
  setBodyweightLb: (weightLb: number | null) => void;
}

export const useWeightUnitStore = create<WeightUnitState>()(
  persist(
    (set) => ({
      unit: "lb",
      setUnit: (unit) => set({ unit }),
      bodyweightLb: null,
      setBodyweightLb: (bodyweightLb) => set({ bodyweightLb }),
    }),
    {
      name: "@gym-planner:weight_unit_v1",
      storage: createJSONStorage(() => safeAsyncStorage),
    }
  )
);
