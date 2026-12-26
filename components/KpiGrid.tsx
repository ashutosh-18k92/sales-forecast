"use client";

import { useEffect, useLayoutEffect } from "react";
import type {
  CurrencyCode,
  DayResult,
  SimulationParams,
  SimulationSummary,
} from "@/lib/simulation";
import { useKpiStore } from "@/store/kpiStore";
import KpiView from "./kpi/KpiView";

export interface KpiGridProps {
  summary: SimulationSummary;
  day: DayResult;
  params: SimulationParams;
  currency: CurrencyCode;
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Thin prop-to-Zustand bridge preserving the existing KpiGrid API
 * while isolating KPI cards from 60 FPS simTime re-renders in SalesForecastApp.
 */
export default function KpiGrid({ summary, day, params, currency }: KpiGridProps) {
  useIsomorphicLayoutEffect(() => {
    useKpiStore.getState().syncKpi({ summary, day, params, currency });
  }, [summary, day, params, currency]);

  return <KpiView />;
}
