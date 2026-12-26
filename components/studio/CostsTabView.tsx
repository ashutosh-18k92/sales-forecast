"use client";

import { memo } from "react";
import RangeControl from "@/components/ui/RangeControl";
import SummaryBox from "@/components/ui/SummaryBox";
import { useCostsTabModel } from "./useStudioModel";

const CostsTabView = memo(function CostsTabView() {
  const { active, model, updateParam } = useCostsTabModel();
  if (!model) return null;

  return (
    <div className={`studio-pane studio-pane-params${active ? " active" : ""}`}>
      <div className="param-section">
        <h2 className="section-heading">{model.payrollHeading}</h2>
        <RangeControl data={model.staffCount} onChange={(v) => updateParam("STAFF_COUNT", v)} />
        <RangeControl
          data={model.avgStaffSalary}
          onChange={(v) => updateParam("AVG_STAFF_SALARY", v)}
        />
      </div>

      <div className="param-section">
        <h2 className="section-heading">Facility &amp; Utilities</h2>
        <RangeControl data={model.monthlyRent} onChange={(v) => updateParam("MONTHLY_RENT", v)} />
        <div className="param-grid-2">
          <RangeControl
            data={model.electricityBill}
            onChange={(v) => updateParam("ELECTRICITY_BILL", v)}
          />
          <RangeControl data={model.gasBill} onChange={(v) => updateParam("GAS_BILL", v)} />
        </div>
      </div>

      <div className="param-section">
        <h2 className="section-heading">Margin &amp; Taxes</h2>
        <RangeControl
          data={model.profitMargin}
          onChange={(v) => updateParam("PROFIT_MARGIN", v)}
        />
        <RangeControl data={model.taxRate} onChange={(v) => updateParam("TAX_RATE", v)} />
      </div>

      <SummaryBox data={model.summaryBox} />
    </div>
  );
});

export default CostsTabView;
