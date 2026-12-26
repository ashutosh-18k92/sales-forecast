"use client";

import { useCallback, useEffect, useRef } from "react";
import { OccupancyChart } from "@/lib/charts";
import { useAnalyticsStore } from "@/store/analyticsStore";
import CanvasBox, { type CanvasController } from "@/components/ui/CanvasBox";

export default function OccupancyChartCanvas() {
  const days = useAnalyticsStore((s) => s.days);
  const selectedDayIdx = useAnalyticsStore((s) => s.selectedDayIdx);
  const day = days[selectedDayIdx] ?? days[0] ?? null;

  const chartRef = useRef<OccupancyChart | null>(null);

  const handleMount = useCallback((canvas: HTMLCanvasElement): CanvasController => {
    const chart = new OccupancyChart(canvas, (minutes) => {
      useAnalyticsStore.getState().scrub(minutes);
    });
    chartRef.current = chart;

    const initial = useAnalyticsStore.getState();
    const initialDay = initial.days[initial.selectedDayIdx] ?? initial.days[0] ?? null;
    chart.setDay(initialDay);
    chart.setSimTime(initial.simTime);

    // Transient subscription keeps the 60 FPS playhead strictly inside Canvas 2D
    const unsubscribeSimTime = useAnalyticsStore.subscribe((state, prevState) => {
      if (state.simTime !== prevState.simTime) {
        chart.setSimTime(state.simTime);
      }
    });

    return {
      render: () => chart.render(),
      destroy: () => {
        unsubscribeSimTime();
        chart.destroy();
        chartRef.current = null;
      },
    };
  }, []);

  useEffect(() => {
    chartRef.current?.setDay(day);
  }, [day]);

  return <CanvasBox onMount={handleMount} ariaLabel="Seat occupancy timeline chart" />;
}
