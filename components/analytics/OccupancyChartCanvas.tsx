"use client";

import { useCallback, useEffect, useRef } from "react";
import { OccupancyChart } from "@/lib/charts";
import { useSimulationStore } from "@/store/simulationStore";
import CanvasBox, { type CanvasController } from "@/components/ui/CanvasBox";

export default function OccupancyChartCanvas() {
  const day = useSimulationStore((s) => {
    if (!s.simResult) return null;
    return s.simResult.days[s.selectedDayIdx] ?? s.simResult.days[0] ?? null;
  });

  const chartRef = useRef<OccupancyChart | null>(null);

  const handleMount = useCallback((canvas: HTMLCanvasElement): CanvasController => {
    const chart = new OccupancyChart(canvas, (minutes) => {
      useSimulationStore.getState().scrub(minutes);
    });
    chartRef.current = chart;

    const initial = useSimulationStore.getState();
    const initialDay = initial.simResult
      ? initial.simResult.days[initial.selectedDayIdx] ?? initial.simResult.days[0] ?? null
      : null;
    chart.setDay(initialDay);
    chart.setSimTime(initial.simTime);

    // Transient subscription keeps the 60 FPS playhead strictly inside Canvas 2D
    const unsubscribeSimTime = useSimulationStore.subscribe((state, prevState) => {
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
