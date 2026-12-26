"use client";

import { create, type StateCreator } from "zustand";
import type {
  CurrencyCode,
  DayResult,
  SimulationParams,
  SimulationSummary,
} from "@/lib/simulation";

export interface KpiPayload {
  summary: SimulationSummary;
  day: DayResult;
  params: SimulationParams;
  currency: CurrencyCode;
}

export interface KpiSlice {
  summary: SimulationSummary | null;
  day: DayResult | null;
  params: SimulationParams | null;
  currency: CurrencyCode;
  syncKpi: (payload: KpiPayload) => void;
}

/**
 * Slice-ready creator so KPI state can be merged into a shared root
 * simulation store in Phase 2 without changing consumers.
 */
export const createKpiSlice: StateCreator<KpiSlice, [], [], KpiSlice> = (set, get) => ({
  summary: null,
  day: null,
  params: null,
  currency: "INR",

  syncKpi: (payload) => {
    const cur = get();
    if (
      cur.summary === payload.summary &&
      cur.day === payload.day &&
      cur.params === payload.params &&
      cur.currency === payload.currency
    ) {
      return;
    }
    set({
      summary: payload.summary,
      day: payload.day,
      params: payload.params,
      currency: payload.currency,
    });
  },
});

export const useKpiStore = create<KpiSlice>()(createKpiSlice);
