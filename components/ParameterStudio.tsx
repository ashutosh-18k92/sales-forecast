"use client";

import { useEffect, useLayoutEffect } from "react";
import type {
  CurrencyCode,
  SavedScenario,
  SimulationParams,
  SimulationSummary,
} from "@/lib/simulation";
import { type ParamUpdater, type StudioTab, useStudioStore } from "@/store/studioStore";
import StudioView from "./studio/StudioView";

export type { StudioTab };

export interface ParameterStudioProps {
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

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Thin prop-to-Zustand bridge preserving the existing ParameterStudio API
 * while isolating all 4 parameter tabs from 60 FPS simTime re-renders.
 */
export default function ParameterStudio({
  params,
  summary,
  currency,
  activeTab,
  savedScenarios,
  onChangeTab,
  onUpdateParam,
  onSaveScenario,
  onLoadScenario,
  onDeleteScenario,
}: ParameterStudioProps) {
  useIsomorphicLayoutEffect(() => {
    useStudioStore.getState().syncStudio({
      params,
      summary,
      currency,
      activeTab,
      savedScenarios,
      onChangeTab,
      onUpdateParam,
      onSaveScenario,
      onLoadScenario,
      onDeleteScenario,
    });
  }, [
    params,
    summary,
    currency,
    activeTab,
    savedScenarios,
    onChangeTab,
    onUpdateParam,
    onSaveScenario,
    onLoadScenario,
    onDeleteScenario,
  ]);

  return <StudioView />;
}
