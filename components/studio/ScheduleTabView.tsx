"use client";

import { memo } from "react";
import DualRangeControl from "@/components/ui/DualRangeControl";
import RangeControl from "@/components/ui/RangeControl";
import { useScheduleTabModel } from "./useStudioModel";

const ScheduleTabView = memo(function ScheduleTabView() {
  const { active, model, updateParam, jumpToTables } = useScheduleTabModel();

  return (
    <div className={`studio-pane studio-pane-params${active ? " active" : ""}`}>
      <div className="param-section">
        <h2 className="section-heading">Schedule &amp; Capacity</h2>
        <div className="param-grid-3">
          <RangeControl data={model.days} onChange={(v) => updateParam("OP_DAYS", v)} />
          <RangeControl data={model.hours} onChange={(v) => updateParam("OP_HOURS_PER_DAY", v)} />
          <RangeControl
            data={model.capacity}
            onChange={(v) => updateParam("MAX_SITTING_CAPACITY", v)}
            onInlineAction={jumpToTables}
          />
        </div>
      </div>

      <div className="param-section">
        <h2 className="section-heading">Guest Arrivals (Ingress)</h2>
        <DualRangeControl
          data={model.ingress}
          onChangeBase={(v) => updateParam("INGRESS", v)}
          onChangeMargin={(v) => updateParam("INGRESS_MARGIN", v)}
        />
        <DualRangeControl
          data={model.groupSize}
          onChangeBase={(v) => updateParam("GROUP_SIZE", v)}
          onChangeMargin={(v) => updateParam("GROUP_SIZE_MARGIN", v)}
        />
      </div>

      <div className="param-section">
        <h2 className="section-heading">{model.diningHeading}</h2>
        <div className="param-grid-2">
          <RangeControl data={model.tts} onChange={(v) => updateParam("TTS", v)} />
          <RangeControl data={model.ttc} onChange={(v) => updateParam("TTC", v)} />
          <RangeControl data={model.idleTime} onChange={(v) => updateParam("IDLE_TIME", v)} />
          <RangeControl
            data={model.egressMargin}
            onChange={(v) => updateParam("EGRESS_MARGIN", v)}
          />
        </div>
      </div>

      <div className="param-section">
        <h2 className="section-heading">Spend &amp; Adjustments</h2>
        <DualRangeControl
          data={model.individualSpend}
          onChangeBase={(v) => updateParam("INDV_EXP", v)}
          onChangeMargin={(v) => updateParam("INDV_EXP_MARGIN", v)}
        />
        <div className="param-grid-2">
          <RangeControl
            data={model.additionalOrders}
            onChange={(v) => updateParam("ADDITIONAL_ORDERS", v)}
          />
          <RangeControl data={model.miscMargin} onChange={(v) => updateParam("MISC_MARGIN", v)} />
        </div>
      </div>
    </div>
  );
});

export default ScheduleTabView;
