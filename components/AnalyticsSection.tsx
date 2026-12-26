"use client";

import { useEffect, useLayoutEffect } from "react";
import type { CurrencyCode, DayResult } from "@/lib/simulation";
import { useAnalyticsStore } from "@/store/analyticsStore";
import AnalyticsView from "./analytics/AnalyticsView";

export interface AnalyticsSectionProps {
  days: DayResult[];
  selectedDayIdx: number;
  simTime: number;
  currency: CurrencyCode;
  onScrub: (minutes: number) => void;
  onSelectDay: (dayIdx: number) => void;
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Thin prop-to-Zustand bridge preserving the existing AnalyticsSection API
 * while isolating 60 FPS simTime updates from React reconciliation inside AnalyticsView.
 */
export default function AnalyticsSection({
  days,
  selectedDayIdx,
  simTime,
  currency,
  onScrub,
  onSelectDay,
}: AnalyticsSectionProps) {
  useEffect(() => {
    void useAnalyticsStore.persist?.rehydrate();
  }, []);

  useIsomorphicLayoutEffect(() => {
    useAnalyticsStore.getState().syncSimulation({
      days,
      selectedDayIdx,
      currency,
      onScrub,
      onSelectDay,
    });
  }, [days, selectedDayIdx, currency, onScrub, onSelectDay]);

  useIsomorphicLayoutEffect(() => {
    useAnalyticsStore.getState().syncSimTime(simTime);
  }, [simTime]);

  return <AnalyticsView />;
}
