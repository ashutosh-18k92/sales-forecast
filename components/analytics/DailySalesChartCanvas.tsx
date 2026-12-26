"use client";

import { useCallback, useEffect, useRef } from "react";
import { DailySalesChart } from "@/lib/charts";
import { EMPTY_DAYS, useSimulationStore } from "@/store/simulationStore";
import CanvasBox, { type CanvasController } from "@/components/ui/CanvasBox";

export default function DailySalesChartCanvas() {
  const days = useSimulationStore((s) => s.simResult?.days ?? EMPTY_DAYS);
  const selectedDayIdx = useSimulationStore((s) => s.selectedDayIdx);
  const currency = useSimulationStore((s) => s.currency);

  const chartRef = useRef<DailySalesChart | null>(null);

  const handleMount = useCallback((canvas: HTMLCanvasElement): CanvasController => {
    const chart = new DailySalesChart(canvas, (idx) => {
      useSimulationStore.getState().selectDay(idx);
    });
    chartRef.current = chart;

    const initial = useSimulationStore.getState();
    chart.setData(initial.simResult?.days ?? EMPTY_DAYS, initial.selectedDayIdx, initial.currency);

    return {
      render: () => chart.render(),
      destroy: () => {
        chart.destroy();
        chartRef.current = null;
      },
    };
  }, []);

  useEffect(() => {
    chartRef.current?.setData(days, selectedDayIdx, currency);
  }, [days, selectedDayIdx, currency]);

  return <CanvasBox onMount={handleMount} ariaLabel="Daily projected sales bar chart" />;
}
