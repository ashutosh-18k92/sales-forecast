"use client";

import { memo } from "react";
import MetricCard from "@/components/ui/MetricCard";
import { useKpiModel } from "./useKpiModel";

/**
 * Pure declarative 6-card KPI grid composed from MetricCard UI primitives.
 * Memoized with zero props so 60 FPS simTime updates in SalesForecastApp
 * never trigger KPI re-renders.
 */
const KpiView = memo(function KpiView() {
  const cards = useKpiModel();
  if (cards.length === 0) return null;

  return (
    <section className="kpi-grid" aria-label="Sales forecast metrics">
      {cards.map((card) => (
        <MetricCard key={card.id} data={card} />
      ))}
    </section>
  );
});

export default KpiView;
