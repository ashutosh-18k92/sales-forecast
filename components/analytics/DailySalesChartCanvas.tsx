"use client";

import { useCallback, useEffect, useRef } from "react";
import { DailySalesChart } from "@/lib/charts";
import { useAnalyticsStore } from "@/store/analyticsStore";
import CanvasBox, { type CanvasController } from "@/components/ui/CanvasBox";

export default function DailySalesChartCanvas() {
  const days = useAnalyticsStore((s) => s.days);
  const selectedDayIdx = useAnalyticsStore((s) => s.selectedDayIdx);
  const currency = useAnalyticsStore((s) => s.currency);

  const chartRef = useRef<DailySalesChart | null>(null);

  const handleMount = useCallback((canvas: HTMLCanvasElement): CanvasController => {
    const chart = new DailySalesChart(canvas, (idx) => {
      useAnalyticsStore.getState().selectDay(idx);
    });
    chartRef.current = chart;

    const initial = useAnalyticsStore.getState();
    chart.setData(initial.days, initial.selectedDayIdx, initial.currency);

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
