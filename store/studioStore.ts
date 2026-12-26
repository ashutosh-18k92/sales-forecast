"use client";

import { create, type StateCreator } from "zustand";
import {
  DEFAULT_PARAMS,
  type CurrencyCode,
  type SavedScenario,
  type SimulationParams,
  type SimulationSummary,
} from "@/lib/simulation";

export type StudioTab = "schedule" | "tables" | "costs" | "scenarios";

export type ParamUpdater = <K extends keyof SimulationParams>(
  key: K,
  value: SimulationParams[K]
) => void;

export interface StudioPayload {
  params: SimulationParams;
  summary: SimulationSummary;
  currency: CurrencyCode;
  activeTab: StudioTab;
  savedScenarios: SavedScenario[];
  onChangeTab: (tab: StudioTab) => void;
  onUpdateParam: ParamUpdater;
  onSaveScenario: (name: string) => void;
  onLoadScenario: (index: number) => void;
  onDeleteScenario: (index: number) => void;
}

export interface StudioSlice {
  params: SimulationParams;
  summary: SimulationSummary | null;
  currency: CurrencyCode;
  activeTab: StudioTab;
  savedScenarios: SavedScenario[];
  scenarioName: string;
  onChangeTab: (tab: StudioTab) => void;
  onUpdateParam: ParamUpdater;
  onSaveScenario: (name: string) => void;
  onLoadScenario: (index: number) => void;
  onDeleteScenario: (index: number) => void;
  syncStudio: (payload: StudioPayload) => void;
  setScenarioName: (name: string) => void;
  changeTab: (tab: StudioTab) => void;
  updateParam: ParamUpdater;
  updatePartyCornerSeats: (rawSeats: number) => void;
  submitSaveScenario: () => void;
  loadScenario: (index: number) => void;
  deleteScenario: (index: number) => void;
}

const noop = () => {};

/**
 * Slice-ready creator so ParameterStudio state can merge cleanly into the
 * unified root simulation store in Phase 2.
 */
export const createStudioSlice: StateCreator<StudioSlice, [], [], StudioSlice> = (set, get) => ({
  params: DEFAULT_PARAMS,
  summary: null,
  currency: "INR",
  activeTab: "schedule",
  savedScenarios: [],
  scenarioName: "",
  onChangeTab: noop,
  onUpdateParam: noop,
  onSaveScenario: noop,
  onLoadScenario: noop,
  onDeleteScenario: noop,

  syncStudio: (payload) => {
    const cur = get();
    if (
      cur.params === payload.params &&
      cur.summary === payload.summary &&
      cur.currency === payload.currency &&
      cur.activeTab === payload.activeTab &&
      cur.savedScenarios === payload.savedScenarios &&
      cur.onChangeTab === payload.onChangeTab &&
      cur.onUpdateParam === payload.onUpdateParam &&
      cur.onSaveScenario === payload.onSaveScenario &&
      cur.onLoadScenario === payload.onLoadScenario &&
      cur.onDeleteScenario === payload.onDeleteScenario
    ) {
      return;
    }
    set({
      params: payload.params,
      summary: payload.summary,
      currency: payload.currency,
      activeTab: payload.activeTab,
      savedScenarios: payload.savedScenarios,
      onChangeTab: payload.onChangeTab,
      onUpdateParam: payload.onUpdateParam,
      onSaveScenario: payload.onSaveScenario,
      onLoadScenario: payload.onLoadScenario,
      onDeleteScenario: payload.onDeleteScenario,
    });
  },

  setScenarioName: (scenarioName) => set({ scenarioName }),

  changeTab: (tab) => {
    get().onChangeTab(tab);
  },

  updateParam: (key, value) => {
    get().onUpdateParam(key, value);
  },

  updatePartyCornerSeats: (rawSeats) => {
    const current = get().params.PARTY_CORNER_SEATS;
    let next = rawSeats;
    if (next > 0 && next < 10) {
      next = next > current ? 10 : 0;
    }
    get().onUpdateParam("PARTY_CORNER_SEATS", next);
  },

  submitSaveScenario: () => {
    const trimmed = get().scenarioName.trim();
    if (!trimmed) return;
    get().onSaveScenario(trimmed);
    set({ scenarioName: "" });
  },

  loadScenario: (index) => {
    get().onLoadScenario(index);
  },

  deleteScenario: (index) => {
    get().onDeleteScenario(index);
  },
});

export const useStudioStore = create<StudioSlice>()(createStudioSlice);
