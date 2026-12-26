"use client";

import { memo } from "react";
import TabBar from "@/components/ui/TabBar";
import CostsTabView from "./CostsTabView";
import ScenariosTabView from "./ScenariosTabView";
import ScheduleTabView from "./ScheduleTabView";
import TablesTabView from "./TablesTabView";
import { useStudioTabsModel } from "./useStudioModel";

/**
 * Pure declarative ParameterStudio shell composed from TabBar and focused tab views.
 * Memoized with zero props so 60 FPS simTime ticks in SalesForecastApp never re-render tabs.
 */
const StudioView = memo(function StudioView() {
  const { tabs, activeTab, selectTab } = useStudioTabsModel();

  return (
    <aside className="studio-card" aria-label="Simulation parameters">
      <TabBar tabs={tabs} activeId={activeTab} onSelect={selectTab} />
      <ScheduleTabView />
      <TablesTabView />
      <CostsTabView />
      <ScenariosTabView />
    </aside>
  );
});

export default StudioView;
