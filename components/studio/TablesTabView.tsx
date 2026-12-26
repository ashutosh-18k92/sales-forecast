"use client";

import { memo } from "react";
import ParamInfoTooltip from "@/components/ParamInfoTooltip";
import RangeControl from "@/components/ui/RangeControl";
import SegmentedControl from "@/components/ui/SegmentedControl";
import SummaryBox from "@/components/ui/SummaryBox";
import ToggleSwitch from "@/components/ui/ToggleSwitch";
import { PARAM_INFO } from "./paramInfo";
import { useTablesTabModel } from "./useStudioModel";

const TablesTabView = memo(function TablesTabView() {
  const { active, model, updateParam, updatePartyCornerSeats, selectSeatingMode } =
    useTablesTabModel();

  if (!model) return null;

  return (
    <div className={`studio-pane studio-pane-params${active ? " active" : ""}`}>
      <div className="param-section">
        <div className="section-heading-row">
          <h2 className="section-heading">Seating Model</h2>
          <ParamInfoTooltip {...PARAM_INFO.SEATING_MODE} />
        </div>
        <SegmentedControl data={model.seatingModel} onSelect={selectSeatingMode} />
      </div>

      {!model.isTablesMode && (
        <div className="param-section">
          <h2 className="section-heading">Classic Pool Capacity</h2>
          <RangeControl
            data={model.classicCapacity}
            onChange={(v) => updateParam("MAX_SITTING_CAPACITY", v)}
          />
        </div>
      )}

      <div className={`table-rules-controls${!model.isTablesMode ? " is-disabled" : ""}`}>
        <div className="param-section">
          <h2 className="section-heading">{model.capacityHeading}</h2>

          <div className="param-grid-2">
            <RangeControl
              data={model.twoSeatTables}
              onChange={(v) => updateParam("TWO_SEAT_TABLES", v)}
            />
            <RangeControl
              data={model.fourSeatTables}
              onChange={(v) => updateParam("FOUR_SEAT_TABLES", v)}
            />
            <RangeControl data={model.partyCornerSeats} onChange={updatePartyCornerSeats} />
            <RangeControl
              data={model.partyBookings}
              onChange={(v) => updateParam("PARTY_BOOKINGS_PER_DAY", v)}
            />
          </div>

          <ToggleSwitch
            data={model.allowTableJoining}
            onChange={(checked) => updateParam("ALLOW_TABLE_JOINING", checked)}
          />
        </div>

        <div className="param-section">
          <h2 className="section-heading">Friends Joining Partial Tables</h2>
          <div className="param-grid-2">
            <RangeControl
              data={model.friendJoinProb}
              onChange={(v) => updateParam("FRIEND_JOIN_PROB", v)}
            />
            <RangeControl
              data={model.friendWaitTime}
              onChange={(v) => updateParam("FRIEND_WAIT_TIME", v)}
            />
          </div>
        </div>
      </div>

      <SummaryBox data={model.summaryBox} />
    </div>
  );
});

export default TablesTabView;
