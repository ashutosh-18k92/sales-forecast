"use client";

import { create, type StateCreator } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type { CurrencyCode, DayResult } from "@/lib/simulation";

export const ANALYTICS_UI_STORAGE_KEY = "sales_forecast_analytics_ui_v1";

export interface AnalyticsSimulationPayload {
  days: DayResult[];
  selectedDayIdx: number;
  currency: CurrencyCode;
  onScrub: (minutes: number) => void;
  onSelectDay: (dayIdx: number) => void;
}

export interface AnalyticsSlice {
  days: DayResult[];
  selectedDayIdx: number;
  simTime: number;
  currency: CurrencyCode;
  ledgerExpanded: boolean;
  onScrub: (minutes: number) => void;
  onSelectDay: (dayIdx: number) => void;
  syncSimulation: (payload: AnalyticsSimulationPayload) => void;
  syncSimTime: (simTime: number) => void;
  toggleLedger: () => void;
  setLedgerExpanded: (expanded: boolean) => void;
  scrub: (minutes: number) => void;
  selectDay: (dayIdx: number) => void;
}

const noop = () => {};

/**
 * Slice-ready creator so Analytics state can be merged directly into a shared
 * root simulation store in Phase 2 without rewriting consumers.
 */
export const createAnalyticsSlice: StateCreator<AnalyticsSlice, [], [], AnalyticsSlice> = (set, get) => ({
  days: [],
  selectedDayIdx: 0,
  simTime: 0,
  currency: "INR",
  ledgerExpanded: false,
  onScrub: noop,
  onSelectDay: noop,

  syncSimulation: (payload) => {
    const cur = get();
    if (
      cur.days === payload.days &&
      cur.selectedDayIdx === payload.selectedDayIdx &&
      cur.currency === payload.currency &&
      cur.onScrub === payload.onScrub &&
      cur.onSelectDay === payload.onSelectDay
    ) {
      return;
    }
    set({
      days: payload.days,
      selectedDayIdx: payload.selectedDayIdx,
      currency: payload.currency,
      onScrub: payload.onScrub,
      onSelectDay: payload.onSelectDay,
    });
  },

  syncSimTime: (simTime) => {
    if (get().simTime === simTime) return;
    set({ simTime });
  },

  toggleLedger: () => set((state) => ({ ledgerExpanded: !state.ledgerExpanded })),

  setLedgerExpanded: (expanded) => set({ ledgerExpanded: expanded }),

  scrub: (minutes) => {
    get().onScrub(minutes);
  },

  selectDay: (dayIdx) => {
    get().onSelectDay(dayIdx);
  },
});

const safeLocalStorage: StateStorage = {
  getItem: (name) => {
    try {
      return typeof window !== "undefined" ? window.localStorage.getItem(name) : null;
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      if (typeof window !== "undefined") window.localStorage.setItem(name, value);
    } catch {
      // Ignore quota or restricted browsing mode errors
    }
  },
  removeItem: (name) => {
    try {
      if (typeof window !== "undefined") window.localStorage.removeItem(name);
    } catch {
      // Ignore storage errors
    }
  },
};

export const useAnalyticsStore = create<AnalyticsSlice>()(
  persist(
    (...args) => ({
      ...createAnalyticsSlice(...args),
    }),
    {
      name: ANALYTICS_UI_STORAGE_KEY,
      skipHydration: true,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({ ledgerExpanded: state.ledgerExpanded }),
    }
  )
);
