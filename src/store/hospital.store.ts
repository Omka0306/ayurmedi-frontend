import { create } from "zustand";
import type { Hospital } from "@/lib/types";

interface HospitalState {
  hospital: Hospital | null;
  setHospital: (hospital: Hospital) => void;
  clearHospital: () => void;
}

export const useHospitalStore = create<HospitalState>((set) => ({
  hospital: null,
  setHospital: (hospital) => set({ hospital }),
  clearHospital: () => set({ hospital: null }),
}));
