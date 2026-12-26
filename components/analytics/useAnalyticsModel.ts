"use client";

import { useMemo } from "react";
import { type CurrencyCode, type DayResult, formatAmount, formatClock } from "@/lib/simulation";
import { EMPTY_DAYS, useSimulationStore } from "@/store/simulationStore";
import type { ChartCardData } from "@/components/ui/ChartCard";
import type { CollapsibleCardData } from "@/components/ui/CollapsibleCard";
import type { DataTableColumn, DataTableData, DataTableRow } from "@/components/ui/DataTable";

export const LEDGER_COLUMNS: DataTableColumn[] = [
  { key: "time", header: "Time" },
  { key: "clock", header: "Clock" },
  { key: "gs", header: "Group (gs)" },
  { key: "ingress", header: "Ingress" },
  { key: "egress", header: "Egress" },
  { key: "capacity", header: "Free Seats" },
  { key: "unitExpense", header: "Unit Exp." },
  { key: "groupExpense", header: "Group Exp." },
  { key: "note", header: "Table Event" },
];

export interface AnalyticsViewModel {
  occupancyCard: ChartCardData;
  dailySalesCard: ChartCardData;
  ledgerCard: CollapsibleCardData;
  ledgerTable: DataTableData;
}

/**
 * Pure data-object mapper transforming raw simulation state into formatted,
 * UI-ready objects so components/ui/ remains 100% domain-agnostic.
 */
export function buildAnalyticsViewModel(
  days: DayResult[],
  selectedDayIdx: number,
  currency: CurrencyCode,
  ledgerExpanded: boolean
): AnalyticsViewModel | null {
  const day = days[selectedDayIdx] ?? days[0];
  if (!day) return null;

  const occupancyCard: ChartCardData = {
    title: "Seat Occupancy Timeline",
    subtitle: "Teal = seated guests · Ochre band = locked spare seats · Click/drag to scrub",
    badgeText: `Day ${day.dayNumber} · ${day.capacity} seats`,
  };

  const dailySalesCard: ChartCardData = {
    title: "Daily Projected Sales",
    subtitle: "Click any day column to inspect and animate that day on the floor",
    badgeText: `${days.length} Operating Days`,
  };

  const ledgerCard: CollapsibleCardData = {
    title: "Simulation Event Ledger (Verbatim",
    titleCode: "index.js",
    titleSuffix: "Output)",
    subtitle: `Day ${day.dayNumber}: ${day.rows.length} recorded capacity events · ops=${day.opsMinutes}m · ingress=${day.avg_ingress}m · egress=${day.avg_egress}m`,
    expandLabel: "Expand Table ▾",
    collapseLabel: "Collapse Table ▴",
    expanded: ledgerExpanded,
  };

  const rows: DataTableRow[] = ledgerExpanded
    ? day.rows.map((r) => ({
        key: r.time,
        cells: {
          time: { value: `${r.time}m` },
          clock: { value: formatClock(r.time) },
          gs: { value: String(r.gs) },
          ingress: {
            value: r.isIngress ? `+${r.ingressSize}` : "0",
            className: r.isIngress ? "tag-in" : undefined,
          },
          egress: {
            value: r.isEgress ? String(r.egressSize) : "0",
            className: r.isEgress ? "tag-out" : undefined,
          },
          capacity: { value: String(r.capacity) },
          unitExpense: { value: formatAmount(r.unit_expense, currency) },
          groupExpense: {
            value: r.group_expense > 0 ? formatAmount(r.group_expense, currency) : "—",
          },
          note: { value: r.note || "—" },
        },
      }))
    : [];

  return {
    occupancyCard,
    dailySalesCard,
    ledgerCard,
    ledgerTable: {
      columns: LEDGER_COLUMNS,
      rows,
      emptyMessage: "No capacity events recorded for this day.",
    },
  };
}

/**
 * Main interface hook connecting Zustand store state to AnalyticsView.
 * Deliberately excludes simTime so 60 FPS animation ticks never re-render React UI.
 */
export function useAnalyticsModel() {
  const days = useSimulationStore((s) => s.simResult?.days ?? EMPTY_DAYS);
  const selectedDayIdx = useSimulationStore((s) => s.selectedDayIdx);
  const currency = useSimulationStore((s) => s.currency);
  const ledgerExpanded = useSimulationStore((s) => s.ledgerExpanded);
  const toggleLedger = useSimulationStore((s) => s.toggleLedger);

  const model = useMemo(
    () => buildAnalyticsViewModel(days, selectedDayIdx, currency, ledgerExpanded),
    [days, selectedDayIdx, currency, ledgerExpanded]
  );

  return { model, toggleLedger };
}
