"use client";

import { useCallback, useMemo } from "react";
import { CURRENCIES, type CurrencyCode, PRESETS, type PresetConfig } from "@/lib/simulation";
import { useSimulationStore } from "@/store/simulationStore";
import type { ActionButtonData } from "@/components/ui/ActionButton";
import type { ChipGroupData } from "@/components/ui/ChipGroup";
import type { PopoverSelectData } from "@/components/ui/PopoverSelect";

export interface TopBarBrandData {
  title: string;
  subtitle: string;
}

export interface TopBarViewModel {
  brand: TopBarBrandData;
  presets: ChipGroupData;
  currencyPicker: PopoverSelectData;
  actions: {
    resimulate: ActionButtonData;
    exportCsv: ActionButtonData;
  };
}

const PRESET_OPTIONS = (Object.values(PRESETS) as PresetConfig[]).map((preset) => ({
  id: preset.id,
  label: preset.shortName,
  title: preset.description,
}));

const CURRENCY_OPTIONS = Object.values(CURRENCIES).map((cur) => ({
  id: cur.code,
  badge: cur.badgeSymbol,
  label: cur.code,
  sublabel: cur.name,
}));

const BRAND_DATA: TopBarBrandData = {
  title: "Sales Forecast",
  subtitle: "Interactive Restaurant Simulator · Client-Side",
};

const ACTION_BUTTONS: TopBarViewModel["actions"] = {
  resimulate: {
    id: "resimulate",
    label: "Re-Simulate",
    icon: "↻",
    title: "Run a fresh randomized simulation with current parameters",
    variant: "primary",
  },
  exportCsv: {
    id: "export-csv",
    label: "Export CSV",
    title: "Download current day's event ledger as CSV",
    variant: "secondary",
  },
};

/**
 * Pure data-object mapper transforming TopBar state into domain-agnostic
 * UI primitive data objects.
 */
export function buildTopBarViewModel(
  activePreset: PresetConfig["id"] | null,
  currency: CurrencyCode
): TopBarViewModel {
  const safeCurrency: CurrencyCode = CURRENCIES[currency] ? currency : "INR";

  return {
    brand: BRAND_DATA,
    presets: {
      ariaLabel: "Built-in simulation presets",
      options: PRESET_OPTIONS,
      activeId: activePreset,
    },
    currencyPicker: {
      ariaLabel: "Select display currency",
      menuAriaLabel: "Currency options",
      triggerTitle: "Display currency",
      selectedId: safeCurrency,
      options: CURRENCY_OPTIONS,
    },
    actions: ACTION_BUTTONS,
  };
}

/**
 * Main interface hook connecting Zustand TopBar store state & actions to TopBarView.
 */
export function useTopBarModel() {
  const activePreset = useSimulationStore((s) => s.activePreset);
  const currency = useSimulationStore((s) => s.currency);
  const currencyMenuOpen = useSimulationStore((s) => s.currencyMenuOpen);
  const toggleCurrencyMenu = useSimulationStore((s) => s.toggleCurrencyMenu);
  const setCurrencyMenuOpen = useSimulationStore((s) => s.setCurrencyMenuOpen);
  const selectPresetRaw = useSimulationStore((s) => s.selectPreset);
  const changeCurrencyRaw = useSimulationStore((s) => s.changeCurrency);
  const resimulate = useSimulationStore((s) => s.resimulate);
  const exportCsv = useSimulationStore((s) => s.exportCsv);
  const openSettings = useSimulationStore((s) => s.openSettings);

  const model = useMemo(
    () => buildTopBarViewModel(activePreset, currency),
    [activePreset, currency]
  );

  const closeCurrencyMenu = useCallback(() => setCurrencyMenuOpen(false), [setCurrencyMenuOpen]);

  const selectPreset = useCallback(
    (id: string) => {
      if (id in PRESETS) {
        selectPresetRaw(id as PresetConfig["id"]);
      }
    },
    [selectPresetRaw]
  );

  const selectCurrency = useCallback(
    (id: string) => {
      if (id in CURRENCIES) {
        changeCurrencyRaw(id as CurrencyCode);
      }
    },
    [changeCurrencyRaw]
  );

  return {
    model,
    currencyMenuOpen,
    toggleCurrencyMenu,
    closeCurrencyMenu,
    selectPreset,
    selectCurrency,
    resimulate,
    exportCsv,
    openSettings,
  };
}
