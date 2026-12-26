"use client";

import { useEffect } from "react";
import { useSimulationStore } from "@/store/simulationStore";
import AnalyticsView from "./analytics/AnalyticsView";
import KpiView from "./kpi/KpiView";
import SettingsDrawer from "./settings/SettingsDrawer";
import StageView from "./stage/StageView";
import StudioView from "./studio/StudioView";
import TopBarView from "./topbar/TopBarView";

/**
 * Top-level client shell.
 * Hydrates browser-only localStorage once on mount and composes all feature views
 * directly without passing props or subscribing to the 60 FPS animation clock.
 */
export default function SalesForecastApp() {
  const hasSimulation = useSimulationStore((s) => s.simResult !== null);

  useEffect(() => {
    useSimulationStore.getState().initialize();
  }, []);

  if (!hasSimulation) {
    return (
      <div className="app-shell">
        <div className="topbar">
          <div className="brand">
            <h1 className="brand-title">Sales Forecast</h1>
          </div>
          <span className="brand-subtitle">Preparing restaurant simulation...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <TopBarView />

      <main className="workspace">
        <StageView />
        <StudioView />
      </main>

      <KpiView />
      <AnalyticsView />
      <SettingsDrawer />
    </div>
  );
}
