"use client";

import { memo } from "react";
import ChartCard from "@/components/ui/ChartCard";
import CollapsibleCard from "@/components/ui/CollapsibleCard";
import DataTable from "@/components/ui/DataTable";
import DailySalesChartCanvas from "./DailySalesChartCanvas";
import OccupancyChartCanvas from "./OccupancyChartCanvas";
import { useAnalyticsModel } from "./useAnalyticsModel";

/**
 * Pure declarative layout composed from reusable UI primitives.
 * Memoized with zero props so 60 FPS simTime syncs in AnalyticsSection
 * never trigger re-renders here.
 */
const AnalyticsView = memo(function AnalyticsView() {
  const { model, toggleLedger } = useAnalyticsModel();
  if (!model) return null;

  return (
    <>
      <section className="charts-grid" aria-label="Simulation analytics charts">
        <ChartCard data={model.occupancyCard}>
          <OccupancyChartCanvas />
        </ChartCard>

        <ChartCard data={model.dailySalesCard}>
          <DailySalesChartCanvas />
        </ChartCard>
      </section>

      <CollapsibleCard data={model.ledgerCard} onToggle={toggleLedger}>
        <DataTable data={model.ledgerTable} />
      </CollapsibleCard>
    </>
  );
});

export default AnalyticsView;
