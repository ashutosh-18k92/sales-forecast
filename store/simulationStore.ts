"use client";

import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type { TableHoverHit } from "@/lib/isometric-cafe";
import {
  DEFAULT_MASTER_CONFIG,
  type MasterParamConfig,
  clampParamsToMasterConfig,
  cloneMasterConfig,
  sanitizeMasterConfig,
} from "@/lib/paramConfig";
import {
  CURRENCIES,
  DEFAULT_PARAMS,
  PRESETS,
  type CurrencyCode,
  type DayResult,
  type PresetConfig,
  type SavedScenario,
  type SimulationParams,
  type SimulationResult,
  computeFinancialSummary,
  dayToCsvString,
  sanitizeParams,
  simulate,
} from "@/lib/simulation";

export type StudioTab = "schedule" | "tables" | "costs" | "scenarios";

export type ParamUpdater = <K extends keyof SimulationParams>(
  key: K,
  value: SimulationParams[K]
) => void;

export const STORAGE_SCENARIOS_KEY = "sales_forecast_scenarios_v1";
export const STORAGE_LAST_PARAMS_KEY = "sales_forecast_last_params_v1";
export const STORAGE_CURRENCY_KEY = "sales_forecast_currency_v1";
export const STORAGE_MASTER_CONFIG_KEY = "sales_forecast_master_config_v1";
export const ANALYTICS_UI_STORAGE_KEY = "sales_forecast_analytics_ui_v1";

export const EMPTY_DAYS: DayResult[] = [];

const OPEX_ONLY_KEYS = new Set<keyof SimulationParams>([
  "STAFF_COUNT",
  "AVG_STAFF_SALARY",
  "MONTHLY_RENT",
  "ELECTRICITY_BILL",
  "GAS_BILL",
  "TAX_RATE",
  "PROFIT_MARGIN",
]);

function detectMatchingPreset(params: SimulationParams): PresetConfig["id"] | null {
  const keys = Object.keys(DEFAULT_PARAMS) as (keyof SimulationParams)[];
  for (const preset of Object.values(PRESETS)) {
    if (keys.every((k) => preset.params[k] === params[k])) {
      return preset.id;
    }
  }
  return null;
}

function readStorage(name: string): string | null {
  try {
    return typeof window !== "undefined" ? window.localStorage.getItem(name) : null;
  } catch {
    return null;
  }
}

function writeStorage(name: string, value: string): void {
  try {
    if (typeof window !== "undefined") window.localStorage.setItem(name, value);
  } catch {
    // Ignore quota or restricted browsing mode errors
  }
}

function removeStorage(name: string): void {
  try {
    if (typeof window !== "undefined") window.localStorage.removeItem(name);
  } catch {
    // Ignore storage errors
  }
}

const safeLocalStorage: StateStorage = {
  getItem: readStorage,
  setItem: writeStorage,
  removeItem: removeStorage,
};

function persistParamsToStorage(next: SimulationParams) {
  writeStorage(STORAGE_LAST_PARAMS_KEY, JSON.stringify(next));
}

function persistScenariosToStorage(next: SavedScenario[]) {
  writeStorage(STORAGE_SCENARIOS_KEY, JSON.stringify(next));
}

function persistCurrencyToStorage(code: CurrencyCode) {
  writeStorage(STORAGE_CURRENCY_KEY, code);
}

function persistMasterConfigToStorage(next: MasterParamConfig) {
  writeStorage(STORAGE_MASTER_CONFIG_KEY, JSON.stringify(next));
}

let reSimTimer: ReturnType<typeof setTimeout> | null = null;

function clearPendingResim() {
  if (reSimTimer) {
    clearTimeout(reSimTimer);
    reSimTimer = null;
  }
}

export interface SimulationStore {
  // Core simulation state
  initialized: boolean;
  params: SimulationParams;
  masterConfig: MasterParamConfig;
  currency: CurrencyCode;
  simResult: SimulationResult | null;
  selectedDayIdx: number;
  simTime: number;
  playing: boolean;
  speed: number;
  tourMonth: boolean;
  activePreset: PresetConfig["id"] | null;
  savedScenarios: SavedScenario[];

  // Feature UI state
  currencyMenuOpen: boolean;
  settingsOpen: boolean;
  hoverHit: TableHoverHit | null;
  activeTab: StudioTab;
  scenarioName: string;
  ledgerExpanded: boolean;

  // Lifecycle
  initialize: () => void;

  // Master config actions
  openSettings: () => void;
  closeSettings: () => void;
  saveMasterConfig: (next: MasterParamConfig) => void;
  resetMasterConfig: () => void;

  // Parameter & preset actions
  updateParam: ParamUpdater;
  updatePartyCornerSeats: (rawSeats: number) => void;
  selectPreset: (presetId: PresetConfig["id"]) => void;
  changeCurrency: (code: CurrencyCode) => void;
  resimulate: () => void;
  exportCsv: () => void;

  // Playback & timeline actions
  scrub: (minutes: number) => void;
  selectDay: (dayIdx: number) => void;
  togglePlay: () => void;
  prevDay: () => void;
  nextDay: () => void;
  changeSpeed: (speed: number) => void;
  toggleTourMonth: () => void;
  tickFrame: (dtSeconds: number) => void;

  // Saved scenarios actions
  setScenarioName: (name: string) => void;
  submitSaveScenario: () => void;
  saveScenario: (name: string) => void;
  loadScenario: (index: number) => void;
  deleteScenario: (index: number) => void;

  // UI slice actions
  toggleCurrencyMenu: () => void;
  setCurrencyMenuOpen: (open: boolean) => void;
  setHoverHit: (hit: TableHoverHit | null) => void;
  changeTab: (tab: StudioTab) => void;
  toggleLedger: () => void;
  setLedgerExpanded: (expanded: boolean) => void;
}

export const useSimulationStore = create<SimulationStore>()(
  persist(
    (set, get) => ({
      initialized: false,
      params: DEFAULT_PARAMS,
      masterConfig: cloneMasterConfig(DEFAULT_MASTER_CONFIG),
      currency: "INR",
      simResult: null,
      selectedDayIdx: 0,
      simTime: 0,
      playing: true,
      speed: 9,
      tourMonth: false,
      activePreset: "default",
      savedScenarios: [],

      currencyMenuOpen: false,
      settingsOpen: false,
      hoverHit: null,
      activeTab: "schedule",
      scenarioName: "",
      ledgerExpanded: false,

      initialize: () => {
        if (get().initialized) return;

        void useSimulationStore.persist?.rehydrate();

        let initialParams: SimulationParams = DEFAULT_PARAMS;
        let initialPreset: PresetConfig["id"] | null = "default";
        let initialCurrency: CurrencyCode = "INR";
        let initialScenarios: SavedScenario[] = [];
        let initialMasterConfig: MasterParamConfig = cloneMasterConfig(DEFAULT_MASTER_CONFIG);

        try {
          const rawMaster = readStorage(STORAGE_MASTER_CONFIG_KEY);
          if (rawMaster) {
            initialMasterConfig = sanitizeMasterConfig(JSON.parse(rawMaster));
          }

          const rawCur = (readStorage(STORAGE_CURRENCY_KEY) ||
            readStorage("courtyard_bistro_currency_v1")) as CurrencyCode | null;
          if (rawCur && CURRENCIES[rawCur]) {
            initialCurrency = rawCur;
          }

          const rawParams =
            readStorage(STORAGE_LAST_PARAMS_KEY) ||
            readStorage("courtyard_bistro_last_params_v1");
          if (rawParams) {
            initialParams = sanitizeParams(JSON.parse(rawParams));
            initialPreset = detectMatchingPreset(initialParams);
          }

          const rawSc =
            readStorage(STORAGE_SCENARIOS_KEY) ||
            readStorage("courtyard_bistro_scenarios_v1");
          if (rawSc) {
            const parsed = JSON.parse(rawSc);
            if (Array.isArray(parsed)) {
              initialScenarios = parsed;
            }
          }
        } catch {
          // Ignore malformed or restricted storage entries
        }

        const simResult = simulate(initialParams);
        set({
          initialized: true,
          params: initialParams,
          masterConfig: initialMasterConfig,
          activePreset: initialPreset,
          currency: initialCurrency,
          savedScenarios: initialScenarios,
          simResult,
          selectedDayIdx: 0,
          simTime: 0,
        });
      },

      openSettings: () => set({ settingsOpen: true, currencyMenuOpen: false }),

      closeSettings: () => set({ settingsOpen: false }),

      saveMasterConfig: (rawNext) => {
        const sanitized = sanitizeMasterConfig(rawNext);
        persistMasterConfigToStorage(sanitized);

        const curParams = get().params;
        const { params: clampedParams, changedKeys } = clampParamsToMasterConfig(
          curParams,
          sanitized
        );

        if (changedKeys.length === 0) {
          set({ masterConfig: sanitized, settingsOpen: false });
          return;
        }

        persistParamsToStorage(clampedParams);
        const allOpexOnly = changedKeys.every((k) => OPEX_ONLY_KEYS.has(k));
        const curSim = get().simResult;

        if (allOpexOnly && curSim) {
          const financials = computeFinancialSummary(
            curSim.summary.monthlyGrossSales,
            curSim.days.length,
            clampedParams
          );
          set({
            masterConfig: sanitized,
            params: clampedParams,
            activePreset: detectMatchingPreset(clampedParams),
            settingsOpen: false,
            simResult: {
              ...curSim,
              params: clampedParams,
              summary: { ...curSim.summary, ...financials },
            },
          });
          return;
        }

        clearPendingResim();
        const fresh = simulate(clampedParams);
        set((state) => ({
          masterConfig: sanitized,
          params: clampedParams,
          activePreset: detectMatchingPreset(clampedParams),
          settingsOpen: false,
          simResult: fresh,
          selectedDayIdx: state.selectedDayIdx >= fresh.days.length ? 0 : state.selectedDayIdx,
        }));
      },

      resetMasterConfig: () => {
        const defaults = cloneMasterConfig(DEFAULT_MASTER_CONFIG);
        get().saveMasterConfig(defaults);
      },

      updateParam: (key, value) => {
        const next = sanitizeParams({ ...get().params, [key]: value });
        persistParamsToStorage(next);

        if (OPEX_ONLY_KEYS.has(key)) {
          // Recalculate earnings & break-even immediately without re-rolling arrivals
          const cur = get().simResult;
          if (!cur) {
            set({ params: next, activePreset: null });
            return;
          }
          const financials = computeFinancialSummary(
            cur.summary.monthlyGrossSales,
            cur.days.length,
            next
          );
          set({
            params: next,
            activePreset: null,
            simResult: {
              ...cur,
              params: next,
              summary: { ...cur.summary, ...financials },
            },
          });
          return;
        }

        set({ params: next, activePreset: null });
        clearPendingResim();
        reSimTimer = setTimeout(() => {
          reSimTimer = null;
          const latestParams = get().params;
          const fresh = simulate(latestParams);
          set((state) => ({
            simResult: fresh,
            selectedDayIdx: state.selectedDayIdx >= fresh.days.length ? 0 : state.selectedDayIdx,
          }));
        }, 70);
      },

      updatePartyCornerSeats: (rawSeats) => {
        const current = get().params.PARTY_CORNER_SEATS;
        let next = rawSeats;
        if (next > 0 && next < 10) {
          next = next > current ? 10 : 0;
        }
        get().updateParam("PARTY_CORNER_SEATS", next);
      },

      selectPreset: (presetId) => {
        const preset = PRESETS[presetId];
        if (!preset) return;
        clearPendingResim();
        const next = { ...preset.params };
        persistParamsToStorage(next);
        set({
          params: next,
          activePreset: presetId,
          simResult: simulate(next),
          selectedDayIdx: 0,
          simTime: 0,
        });
      },

      changeCurrency: (code) => {
        if (!CURRENCIES[code]) return;
        persistCurrencyToStorage(code);
        set({ currency: code, currencyMenuOpen: false });
      },

      resimulate: () => {
        clearPendingResim();
        const fresh = simulate(get().params);
        set((state) => ({
          simResult: fresh,
          selectedDayIdx: state.selectedDayIdx >= fresh.days.length ? 0 : state.selectedDayIdx,
          simTime: 0,
        }));
      },

      exportCsv: () => {
        const { simResult, selectedDayIdx } = get();
        if (!simResult || typeof document === "undefined") return;
        const day = simResult.days[selectedDayIdx] ?? simResult.days[0];
        if (!day) return;

        const csvText = dayToCsvString(day);
        const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `day-${day.dayNumber}-sales-forecast.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      },

      scrub: (minutes) => {
        if (get().simTime === minutes) return;
        set({ simTime: minutes });
      },

      selectDay: (dayIdx) => {
        const { simResult } = get();
        if (!simResult || simResult.days.length === 0) return;
        const clamped = Math.max(0, Math.min(simResult.days.length - 1, dayIdx));
        set({ tourMonth: false, selectedDayIdx: clamped, simTime: 0 });
      },

      togglePlay: () => set((state) => ({ playing: !state.playing })),

      prevDay: () => {
        const { simResult } = get();
        if (!simResult || simResult.days.length === 0) return;
        set((state) => ({
          selectedDayIdx: (state.selectedDayIdx - 1 + simResult.days.length) % simResult.days.length,
          simTime: 0,
        }));
      },

      nextDay: () => {
        const { simResult } = get();
        if (!simResult || simResult.days.length === 0) return;
        set((state) => ({
          selectedDayIdx: (state.selectedDayIdx + 1) % simResult.days.length,
          simTime: 0,
        }));
      },

      changeSpeed: (speed) => set({ speed }),

      toggleTourMonth: () =>
        set((state) => {
          const next = !state.tourMonth;
          return {
            tourMonth: next,
            playing: next ? true : state.playing,
          };
        }),

      tickFrame: (dtSeconds) => {
        const { simResult, playing, speed, tourMonth, selectedDayIdx, simTime } = get();
        if (!simResult || !playing) return;
        const day = simResult.days[selectedDayIdx];
        if (!day) return;

        const effectiveSpeed = tourMonth ? Math.max(110, speed * 10) : speed;
        let nextTime = simTime + dtSeconds * effectiveSpeed;

        if (nextTime > day.opsMinutes + 6) {
          if (tourMonth) {
            const nextDayIdx = (selectedDayIdx + 1) % simResult.days.length;
            set({ selectedDayIdx: nextDayIdx, simTime: 0 });
            return;
          }
          nextTime = 0;
        }

        set({ simTime: nextTime });
      },

      setScenarioName: (scenarioName) => set({ scenarioName }),

      submitSaveScenario: () => {
        const trimmed = get().scenarioName.trim();
        if (!trimmed) return;
        get().saveScenario(trimmed);
        set({ scenarioName: "" });
      },

      saveScenario: (name) => {
        const { simResult, currency, params, savedScenarios } = get();
        if (!simResult) return;
        const entry: SavedScenario = {
          name,
          savedAt: Date.now(),
          currency,
          params: { ...params },
          monthlySales: simResult.summary.monthlyGrossSales,
          monthlyEarnings: simResult.summary.estimatedMonthlyEarnings,
        };
        const next = [entry, ...savedScenarios].slice(0, 20);
        persistScenariosToStorage(next);
        set({ savedScenarios: next });
      },

      loadScenario: (index) => {
        const item = get().savedScenarios[index];
        if (!item) return;
        clearPendingResim();

        const nextCurrency =
          item.currency && CURRENCIES[item.currency] ? item.currency : get().currency;
        if (nextCurrency !== get().currency) {
          persistCurrencyToStorage(nextCurrency);
        }

        const nextParams = sanitizeParams(item.params);
        persistParamsToStorage(nextParams);

        set({
          currency: nextCurrency,
          params: nextParams,
          activePreset: detectMatchingPreset(nextParams),
          simResult: simulate(nextParams),
          selectedDayIdx: 0,
          simTime: 0,
        });
      },

      deleteScenario: (index) => {
        const next = get().savedScenarios.filter((_, i) => i !== index);
        persistScenariosToStorage(next);
        set({ savedScenarios: next });
      },

      toggleCurrencyMenu: () => set((state) => ({ currencyMenuOpen: !state.currencyMenuOpen })),

      setCurrencyMenuOpen: (open) => {
        if (get().currencyMenuOpen === open) return;
        set({ currencyMenuOpen: open });
      },

      setHoverHit: (hoverHit) => set({ hoverHit }),

      changeTab: (activeTab) => set({ activeTab }),

      toggleLedger: () => set((state) => ({ ledgerExpanded: !state.ledgerExpanded })),

      setLedgerExpanded: (ledgerExpanded) => set({ ledgerExpanded }),
    }),
    {
      name: ANALYTICS_UI_STORAGE_KEY,
      skipHydration: true,
      storage: createJSONStorage(() => safeLocalStorage),
      partialize: (state) => ({ ledgerExpanded: state.ledgerExpanded }),
    }
  )
);
