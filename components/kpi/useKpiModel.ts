"use client";

import { useMemo } from "react";
import {
  type CurrencyCode,
  type DayResult,
  type SimulationParams,
  type SimulationSummary,
  formatAmount,
  formatCompactAmount,
} from "@/lib/simulation";
import { useSimulationStore } from "@/store/simulationStore";
import type { MetricCardData } from "@/components/ui/MetricCard";

/**
 * Pure data-object mapper transforming simulation summary & active day into
 * formatted MetricCardData objects so components/ui/MetricCard stays domain-agnostic.
 */
export function buildKpiCards(
  summary: SimulationSummary,
  day: DayResult,
  params: SimulationParams,
  currency: CurrencyCode
): MetricCardData[] {
  const isLoss = summary.estimatedMonthlyEarnings < 0;
  const fmtSigned = (v: number) => `${v < 0 ? "−" : "+"}${formatAmount(Math.abs(v), currency)}`;
  const netPct = summary.netMarginPct.toFixed(1);
  const beText =
    summary.breakEvenSales !== null
      ? ` · Break-even ${formatCompactAmount(summary.breakEvenSales, currency)}/mo`
      : " · Margin ≤ Tax";

  const spreadSubtitle =
    summary.bestDay && summary.worstDay
      ? `Best D${summary.bestDay.dayNumber} (${formatCompactAmount(
          summary.bestDay.projected_sales,
          currency
        )}) · Low D${summary.worstDay.dayNumber} (${formatCompactAmount(
          summary.worstDay.projected_sales,
          currency
        )})${beText}`
      : "—";

  return [
    {
      id: "monthly-gross-sales",
      label: "Monthly Gross Sales",
      value: formatAmount(summary.monthlyGrossSales, currency),
      subtitle: `Across ${params.OP_DAYS} days · ${summary.totalGuestsServed.toLocaleString("en-IN")} guests served`,
      variant: "highlight",
    },
    {
      id: "est-monthly-earnings",
      label: "Est. Monthly Earnings",
      value: fmtSigned(summary.estimatedMonthlyEarnings),
      badge: `${isLoss ? "" : "+"}${netPct}% net`,
      subtitle: `Gross ${formatCompactAmount(summary.grossProfit, currency)} (${params.PROFIT_MARGIN}%) − OpEx ${formatCompactAmount(summary.fixedOpEx, currency)} − Tax ${formatCompactAmount(summary.monthlyTaxes, currency)}`,
      variant: isLoss ? "loss" : "earnings",
    },
    {
      id: "selected-day-sales",
      label: "Selected Day Projected Sales",
      value: formatAmount(day.projected_sales, currency),
      subtitle: `Dining ${formatAmount(day.sales, currency)} + ${formatAmount(day.additional_orders, currency)} − ${formatAmount(day.misc, currency)} misc`,
      variant: "default",
    },
    {
      id: "avg-ticket-person",
      label: "Avg Ticket / Person",
      value: formatAmount(day.avgTicketPerPerson, currency),
      subtitle: `Monthly avg ${formatAmount(summary.avgTicketPerPerson, currency)}/person · Table avg ${formatAmount(day.avgTicketPerGroup, currency)}`,
      variant: "default",
    },
    {
      id: "seat-utilization",
      label: "Seat Utilization (Selected Day)",
      value: `${Math.round(day.avgOccupancyPct)}%`,
      subtitle: `Peak ${Math.round(day.peakOccupancyPct)}% · ${day.groupsSeated} groups seated · ${day.groupsRejected} turned away`,
      variant: "default",
    },
    {
      id: "daily-avg-spread",
      label: "Daily Avg & Spread",
      value: formatAmount(summary.avgDailySales, currency),
      subtitle: spreadSubtitle,
      variant: "default",
    },
  ];
}

/**
 * Main interface hook connecting Zustand KPI store state to KpiView.
 */
export function useKpiModel(): MetricCardData[] {
  const summary = useSimulationStore((s) => s.simResult?.summary ?? null);
  const day = useSimulationStore((s) => {
    if (!s.simResult) return null;
    return s.simResult.days[s.selectedDayIdx] ?? s.simResult.days[0] ?? null;
  });
  const params = useSimulationStore((s) => s.params);
  const currency = useSimulationStore((s) => s.currency);

  return useMemo(() => {
    if (!summary || !day) return [];
    return buildKpiCards(summary, day, params, currency);
  }, [summary, day, params, currency]);
}
