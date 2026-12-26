"use client";

import { useEffect, useLayoutEffect } from "react";
import type { CurrencyCode, PresetConfig } from "@/lib/simulation";
import { useTopBarStore } from "@/store/topBarStore";
import TopBarView from "./topbar/TopBarView";

export interface TopBarProps {
  activePreset: PresetConfig["id"] | null;
  currency: CurrencyCode;
  onSelectPreset: (presetId: PresetConfig["id"]) => void;
  onChangeCurrency: (code: CurrencyCode) => void;
  onResimulate: () => void;
  onExportCsv: () => void;
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Thin prop-to-Zustand bridge preserving the existing TopBar API
 * while isolating header controls from 60 FPS simTime re-renders.
 */
export default function TopBar({
  activePreset,
  currency,
  onSelectPreset,
  onChangeCurrency,
  onResimulate,
  onExportCsv,
}: TopBarProps) {
  useIsomorphicLayoutEffect(() => {
    useTopBarStore.getState().syncTopBar({
      activePreset,
      currency,
      onSelectPreset,
      onChangeCurrency,
      onResimulate,
      onExportCsv,
    });
  }, [activePreset, currency, onSelectPreset, onChangeCurrency, onResimulate, onExportCsv]);

  return <TopBarView />;
}
