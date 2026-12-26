"use client";

import { create, type StateCreator } from "zustand";
import type { CurrencyCode, PresetConfig } from "@/lib/simulation";

export interface TopBarPayload {
  activePreset: PresetConfig["id"] | null;
  currency: CurrencyCode;
  onSelectPreset: (presetId: PresetConfig["id"]) => void;
  onChangeCurrency: (code: CurrencyCode) => void;
  onResimulate: () => void;
  onExportCsv: () => void;
}

export interface TopBarSlice {
  activePreset: PresetConfig["id"] | null;
  currency: CurrencyCode;
  currencyMenuOpen: boolean;
  onSelectPreset: (presetId: PresetConfig["id"]) => void;
  onChangeCurrency: (code: CurrencyCode) => void;
  onResimulate: () => void;
  onExportCsv: () => void;
  syncTopBar: (payload: TopBarPayload) => void;
  toggleCurrencyMenu: () => void;
  setCurrencyMenuOpen: (open: boolean) => void;
  selectPreset: (presetId: PresetConfig["id"]) => void;
  changeCurrency: (code: CurrencyCode) => void;
  resimulate: () => void;
  exportCsv: () => void;
}

const noop = () => {};

/**
 * Slice-ready creator so TopBar state can merge cleanly into the shared
 * root simulation store in Phase 2.
 */
export const createTopBarSlice: StateCreator<TopBarSlice, [], [], TopBarSlice> = (set, get) => ({
  activePreset: "default",
  currency: "INR",
  currencyMenuOpen: false,
  onSelectPreset: noop,
  onChangeCurrency: noop,
  onResimulate: noop,
  onExportCsv: noop,

  syncTopBar: (payload) => {
    const cur = get();
    if (
      cur.activePreset === payload.activePreset &&
      cur.currency === payload.currency &&
      cur.onSelectPreset === payload.onSelectPreset &&
      cur.onChangeCurrency === payload.onChangeCurrency &&
      cur.onResimulate === payload.onResimulate &&
      cur.onExportCsv === payload.onExportCsv
    ) {
      return;
    }
    set({
      activePreset: payload.activePreset,
      currency: payload.currency,
      onSelectPreset: payload.onSelectPreset,
      onChangeCurrency: payload.onChangeCurrency,
      onResimulate: payload.onResimulate,
      onExportCsv: payload.onExportCsv,
    });
  },

  toggleCurrencyMenu: () => set((state) => ({ currencyMenuOpen: !state.currencyMenuOpen })),

  setCurrencyMenuOpen: (open) => {
    if (get().currencyMenuOpen === open) return;
    set({ currencyMenuOpen: open });
  },

  selectPreset: (presetId) => {
    get().onSelectPreset(presetId);
  },

  changeCurrency: (code) => {
    set({ currencyMenuOpen: false });
    get().onChangeCurrency(code);
  },

  resimulate: () => {
    get().onResimulate();
  },

  exportCsv: () => {
    get().onExportCsv();
  },
});

export const useTopBarStore = create<TopBarSlice>()(createTopBarSlice);
