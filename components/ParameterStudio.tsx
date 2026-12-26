"use client";

import { FormEvent, useState } from "react";
import ParamInfoTooltip from "./ParamInfoTooltip";
import {
  CurrencyCode,
  SavedScenario,
  SeatingMode,
  SimulationParams,
  SimulationSummary,
  formatAmount,
  formatCompactAmount,
} from "@/lib/simulation";

const PARAM_INFO = {
  OP_DAYS: {
    label: "Operating Days",
    description: "Total days open in the forecast period (e.g., 25 operating days per month).",
    impact:
      "More days scale monthly sales, guest volume, and gross profit proportionally while fixed monthly OpEx stays flat, improving net earnings.",
  },
  OP_HOURS_PER_DAY: {
    label: "Operating Hours / Day",
    description: "Number of open hours each day during which new guest parties arrive.",
    impact:
      "Longer hours allow more arrival waves and table turns per day, raising daily and monthly revenue without increasing rent.",
  },
  MAX_SITTING_CAPACITY: {
    label: "Seating Capacity",
    description:
      "Total seats available. Editable directly in Classic Pool mode; in Realistic Tables mode it is summed from your 2-seaters, 4-seaters, and Party Corner.",
    impact:
      "More seats reduce turned-away parties during rush windows and lift peak occupancy and sales.",
  },
  INGRESS: {
    label: "Arrival Interval (Ingress)",
    description:
      "Average minutes between arriving guest groups (left slider) and random ± variance (right slider).",
    impact:
      "Lowering the interval brings guests in faster (boosting sales until tables saturate); raising ± creates burstier, less even traffic.",
  },
  GROUP_SIZE: {
    label: "Group Size",
    description:
      "Average number of guests per arriving party (left slider) and random ± spread (right slider).",
    impact:
      "Larger parties raise revenue per arrival, but in Realistic Tables mode they require more table joins, lock more spare seats, or need the Party Corner (10+).",
  },
  TTS: {
    label: "Time to Serve (TTS)",
    description: "Minutes from seating until the kitchen delivers food to the table.",
    impact:
      "Directly adds to total stay duration (Egress). Lowering TTS speeds up table turnover and cuts turnaways during busy periods.",
  },
  TTC: {
    label: "Time to Consume (TTC)",
    description: "Minutes guests spend eating once their food is served.",
    impact:
      "Longer dining times extend Egress and hold tables longer, which can lower throughput when demand is high.",
  },
  IDLE_TIME: {
    label: "Gossip & Bill",
    description: "Post-meal dwell time guests spend chatting and settling the check before leaving.",
    impact:
      "Reducing idle time frees tables earlier for the next wave without speeding up food prep or eating.",
  },
  EGRESS_MARGIN: {
    label: "Egress ± Variance",
    description:
      "Random ± minute swing applied around total dining duration (TTS + TTC + Gossip & Bill).",
    impact:
      "Higher variance creates a mix of quick turns and lingering tables, making peak crowding less predictable.",
  },
  INDV_EXP: {
    label: "Individual Spend",
    description:
      "Average bill per guest in the active currency (left slider) plus random ± variance (right slider).",
    impact:
      "Raising spend directly increases Average Ticket / Person, daily revenue, and gross profit with zero extra seating pressure.",
  },
  ADDITIONAL_ORDERS: {
    label: "Additional Orders",
    description:
      "Extra non-seated daily revenue (takeaway, delivery, catering, or counter add-ons) added per operating day.",
    impact:
      "Increases daily and monthly sales linearly with Operating Days regardless of dine-in seating limits.",
  },
  MISC_MARGIN: {
    label: "Misc. Margin",
    description:
      "Percentage buffer/uplift applied on top of daily sales for miscellaneous charges or extras.",
    impact: "Higher values lift projected daily and monthly sales proportionally.",
  },
  SEATING_MODE: {
    label: "Seating Model",
    description:
      "Choose Realistic Tables (exclusive tables, joining, Party Corner, friend reunions) or Classic Pool (original index.js shared seat pool).",
    impact:
      "Classic Pool shows a theoretical upper bound where every vacant seat fills immediately; Realistic Tables reveals locked-seat waste and real-world turnaways.",
  },
  TWO_SEAT_TABLES: {
    label: "2-Seater Tables",
    description: "Count of dedicated 2-seat tables on the dining floor (2 seats each).",
    impact:
      "Lets solo diners and couples sit without locking spare seats on 4-seaters, and pairs efficiently with 4-seaters when joining tables (e.g., 4+2 for 6 guests).",
  },
  FOUR_SEAT_TABLES: {
    label: "4-Seater Tables",
    description: "Count of standard 4-seat tables on the dining floor (4 seats each).",
    impact:
      "Primary capacity for mid-sized groups (3–9 guests); adding more reduces turnaways during busy waves.",
  },
  PARTY_CORNER_SEATS: {
    label: "Party Corner (10+)",
    description:
      "Dedicated banquet terrace reserved for large parties of 10 or more guests (set to 0/Off to disable).",
    impact:
      "Groups of 10+ only sit here. Larger capacity hosts bigger celebrations; turning it off turns away 10+ groups.",
  },
  PARTY_BOOKINGS_PER_DAY: {
    label: "Booked Parties / Day",
    description:
      "Advance-reserved large-party bookings scheduled daily in the Party Corner (held 20 min before arrival).",
    impact:
      "More bookings add predictable high-ticket spikes while reserving the Party Corner ahead of each arrival window.",
  },
  ALLOW_TABLE_JOINING: {
    label: "Join Tables for Groups < 10",
    description:
      "Allows pushing adjacent 2-seater and 4-seater tables together with minimum seat waste to seat groups of 5–9.",
    impact:
      "Turning this off prevents combining tables, so any party larger than 4 (and under 10) is turned away.",
  },
  FRIEND_JOIN_PROB: {
    label: "Friend Reunion Chance",
    description:
      "Probability that a small arriving group turns out to be friends joining an occupied table with spare seats.",
    impact:
      "Higher chance reclaims locked empty stools and boosts effective seating capacity during rushes.",
  },
  FRIEND_WAIT_TIME: {
    label: "Friend Extra Wait",
    description:
      "Extra minutes added to a table's stay whenever friends reunite there (waiting and catching up).",
    impact:
      "Longer wait time keeps reunited tables occupied longer, slightly slowing turnover for later arrivals.",
  },
  STAFF_COUNT: {
    label: "Number of Staff",
    description:
      "Total monthly headcount across kitchen and floor (also scales animated waiters on stage, 1–4 visible).",
    impact:
      "Increases fixed monthly payroll (Staff × Avg Salary) and raises break-even sales. Updates earnings live without re-rolling arrivals.",
  },
  AVG_STAFF_SALARY: {
    label: "Avg Monthly Salary / Staff",
    description: "Average monthly pay per employee across your team.",
    impact:
      "Scales fixed monthly payroll linearly, reducing Estimated Monthly Earnings and raising break-even sales.",
  },
  MONTHLY_RENT: {
    label: "Monthly Rent",
    description: "Fixed monthly lease or space cost for the restaurant.",
    impact:
      "Directly adds to Fixed OpEx and raises the monthly revenue needed to break even.",
  },
  ELECTRICITY_BILL: {
    label: "Electricity Bill",
    description: "Estimated monthly power, HVAC, lighting, and refrigeration cost.",
    impact: "Adds directly to Fixed OpEx and lowers Estimated Monthly Earnings.",
  },
  GAS_BILL: {
    label: "Cooking Gas Bill",
    description: "Estimated monthly kitchen fuel and cooking gas expense.",
    impact: "Adds to Fixed OpEx alongside rent and electricity, raising break-even sales.",
  },
  PROFIT_MARGIN: {
    label: "Avg Profit Margin / Serving",
    description: "Gross margin percentage kept on each serving after food and ingredient costs (COGS).",
    impact:
      "Higher margins convert the same sales into substantially higher Gross Profit and lower your break-even revenue threshold.",
  },
  TAX_RATE: {
    label: "Taxes (% of Gross Sales)",
    description: "Effective tax rate applied to gross monthly sales.",
    impact:
      "Higher tax rates increase total deductions and reduce Estimated Monthly Earnings and Net Margin %.",
  },
} as const;

export type StudioTab = "schedule" | "tables" | "costs" | "scenarios";

interface ParameterStudioProps {
  params: SimulationParams;
  summary: SimulationSummary;
  currency: CurrencyCode;
  activeTab: StudioTab;
  savedScenarios: SavedScenario[];
  onChangeTab: (tab: StudioTab) => void;
  onUpdateParam: <K extends keyof SimulationParams>(key: K, value: SimulationParams[K]) => void;
  onSaveScenario: (name: string) => void;
  onLoadScenario: (index: number) => void;
  onDeleteScenario: (index: number) => void;
}

export default function ParameterStudio({
  params,
  summary,
  currency,
  activeTab,
  savedScenarios,
  onChangeTab,
  onUpdateParam,
  onSaveScenario,
  onLoadScenario,
  onDeleteScenario,
}: ParameterStudioProps) {
  const [scenarioName, setScenarioName] = useState("");

  const isTablesMode = params.SEATING_MODE === "tables";
  const partyActiveCap = params.PARTY_CORNER_SEATS >= 10 ? params.PARTY_CORNER_SEATS : 0;
  const brokenDownCap = params.TWO_SEAT_TABLES * 2 + params.FOUR_SEAT_TABLES * 4 + partyActiveCap;
  const isLoss = summary.estimatedMonthlyEarnings < 0;
  const fmtSigned = (v: number) => `${v < 0 ? "−" : "+"}${formatAmount(Math.abs(v), currency)}`;

  const handleSaveSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = scenarioName.trim();
    if (!trimmed) return;
    onSaveScenario(trimmed);
    setScenarioName("");
  };

  return (
    <aside className="studio-card" aria-label="Simulation parameters">
      <div className="studio-tabs" role="tablist">
        {(
          [
            { id: "schedule", label: "Schedule" },
            { id: "tables", label: "Tables" },
            { id: "costs", label: "Costs" },
            { id: "scenarios", label: "Saved" },
          ] as { id: StudioTab; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={`studio-tab${activeTab === tab.id ? " active" : ""}`}
            onClick={() => onChangeTab(tab.id)}
          >
            {tab.label}
            {tab.id === "scenarios" && <span className="badge-count">{savedScenarios.length}</span>}
          </button>
        ))}
      </div>

      {/* Tab 1: Schedule */}
      <div className={`studio-pane studio-pane-params${activeTab === "schedule" ? " active" : ""}`}>
        <div className="param-section">
          <h2 className="section-heading">Schedule &amp; Capacity</h2>
          <div className="param-grid-3">
            <div className="control-row">
              <div className="control-label">
                <span className="control-label-title">
                  <label htmlFor="p_OP_DAYS">Days</label>
                  <ParamInfoTooltip {...PARAM_INFO.OP_DAYS} />
                </span>
                <output>
                  {params.OP_DAYS} {params.OP_DAYS === 1 ? "day" : "days"}
                </output>
              </div>
              <input
                type="range"
                id="p_OP_DAYS"
                min={1}
                max={60}
                step={1}
                value={params.OP_DAYS}
                onChange={(e) => onUpdateParam("OP_DAYS", Number(e.target.value))}
              />
            </div>

            <div className="control-row">
              <div className="control-label">
                <span className="control-label-title">
                  <label htmlFor="p_OP_HOURS_PER_DAY">Hours</label>
                  <ParamInfoTooltip {...PARAM_INFO.OP_HOURS_PER_DAY} />
                </span>
                <output>{params.OP_HOURS_PER_DAY} hrs</output>
              </div>
              <input
                type="range"
                id="p_OP_HOURS_PER_DAY"
                min={2}
                max={18}
                step={1}
                value={params.OP_HOURS_PER_DAY}
                onChange={(e) => onUpdateParam("OP_HOURS_PER_DAY", Number(e.target.value))}
              />
            </div>

            <div className={`control-row${isTablesMode ? " is-derived" : ""}`} id="classicCapacityRow">
              <div className="control-label">
                <span className="control-label-title">
                  <label htmlFor="p_MAX_SITTING_CAPACITY">Capacity</label>
                  <ParamInfoTooltip {...PARAM_INFO.MAX_SITTING_CAPACITY} />
                  {isTablesMode && (
                    <button
                      type="button"
                      className="inline-jump"
                      title="Adjust 2-seaters, 4-seaters & Party Corner in Tables tab"
                      onClick={() => onChangeTab("tables")}
                    >
                      ↗ Tables
                    </button>
                  )}
                </span>
                <output>{isTablesMode ? brokenDownCap : params.MAX_SITTING_CAPACITY} seats</output>
              </div>
              <input
                type="range"
                id="p_MAX_SITTING_CAPACITY"
                min={12}
                max={120}
                step={4}
                value={isTablesMode ? Math.min(120, Math.max(12, brokenDownCap)) : params.MAX_SITTING_CAPACITY}
                onChange={(e) => onUpdateParam("MAX_SITTING_CAPACITY", Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        <div className="param-section">
          <h2 className="section-heading">Guest Arrivals (Ingress)</h2>
          <div className="control-row">
            <div className="control-label">
              <span className="control-label-title">
                <label htmlFor="p_INGRESS">
                  Arrival Interval <span className="label-hint">(base · ±)</span>
                </label>
                <ParamInfoTooltip {...PARAM_INFO.INGRESS} />
              </span>
              <output>
                {params.INGRESS} ± {params.INGRESS_MARGIN} min
              </output>
            </div>
            <div className="dual-slider">
              <input
                type="range"
                id="p_INGRESS"
                min={3}
                max={30}
                step={1}
                value={params.INGRESS}
                aria-label="Base arrival interval"
                onChange={(e) => onUpdateParam("INGRESS", Number(e.target.value))}
              />
              <input
                type="range"
                id="p_INGRESS_MARGIN"
                min={0}
                max={Math.max(0, params.INGRESS - 1)}
                step={1}
                value={params.INGRESS_MARGIN}
                aria-label="Arrival interval margin"
                title="± Margin"
                onChange={(e) => onUpdateParam("INGRESS_MARGIN", Number(e.target.value))}
              />
            </div>
          </div>

          <div className="control-row">
            <div className="control-label">
              <span className="control-label-title">
                <label htmlFor="p_GROUP_SIZE">
                  Group Size <span className="label-hint">(party · ±)</span>
                </label>
                <ParamInfoTooltip {...PARAM_INFO.GROUP_SIZE} />
              </span>
              <output>
                {params.GROUP_SIZE} ± {params.GROUP_SIZE_MARGIN} guests
              </output>
            </div>
            <div className="dual-slider">
              <input
                type="range"
                id="p_GROUP_SIZE"
                min={1}
                max={14}
                step={1}
                value={params.GROUP_SIZE}
                aria-label="Base group size"
                onChange={(e) => onUpdateParam("GROUP_SIZE", Number(e.target.value))}
              />
              <input
                type="range"
                id="p_GROUP_SIZE_MARGIN"
                min={0}
                max={Math.max(0, params.GROUP_SIZE - 1)}
                step={1}
                value={params.GROUP_SIZE_MARGIN}
                aria-label="Group size margin"
                title="± Margin"
                onChange={(e) => onUpdateParam("GROUP_SIZE_MARGIN", Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        <div className="param-section">
          <h2 className="section-heading">Dining Rhythm (Egress = {params.EGRESS}m)</h2>
          <div className="param-grid-2">
            <div className="control-row">
              <div className="control-label">
                <span className="control-label-title">
                  <label htmlFor="p_TTS">Serve (TTS)</label>
                  <ParamInfoTooltip {...PARAM_INFO.TTS} />
                </span>
                <output>{params.TTS} min</output>
              </div>
              <input
                type="range"
                id="p_TTS"
                min={5}
                max={45}
                step={1}
                value={params.TTS}
                onChange={(e) => onUpdateParam("TTS", Number(e.target.value))}
              />
            </div>

            <div className="control-row">
              <div className="control-label">
                <span className="control-label-title">
                  <label htmlFor="p_TTC">Consume (TTC)</label>
                  <ParamInfoTooltip {...PARAM_INFO.TTC} />
                </span>
                <output>{params.TTC} min</output>
              </div>
              <input
                type="range"
                id="p_TTC"
                min={5}
                max={60}
                step={1}
                value={params.TTC}
                onChange={(e) => onUpdateParam("TTC", Number(e.target.value))}
              />
            </div>

            <div className="control-row">
              <div className="control-label">
                <span className="control-label-title">
                  <label htmlFor="p_IDLE_TIME">Gossip &amp; Bill</label>
                  <ParamInfoTooltip {...PARAM_INFO.IDLE_TIME} />
                </span>
                <output>{params.IDLE_TIME} min</output>
              </div>
              <input
                type="range"
                id="p_IDLE_TIME"
                min={0}
                max={45}
                step={1}
                value={params.IDLE_TIME}
                onChange={(e) => onUpdateParam("IDLE_TIME", Number(e.target.value))}
              />
            </div>

            <div className="control-row">
              <div className="control-label">
                <span className="control-label-title">
                  <label htmlFor="p_EGRESS_MARGIN">Egress ±</label>
                  <ParamInfoTooltip {...PARAM_INFO.EGRESS_MARGIN} />
                </span>
                <output>± {params.EGRESS_MARGIN} min</output>
              </div>
              <input
                type="range"
                id="p_EGRESS_MARGIN"
                min={0}
                max={Math.max(0, params.EGRESS - 1)}
                step={1}
                value={params.EGRESS_MARGIN}
                onChange={(e) => onUpdateParam("EGRESS_MARGIN", Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        <div className="param-section">
          <h2 className="section-heading">Spend &amp; Adjustments</h2>
          <div className="control-row">
            <div className="control-label">
              <span className="control-label-title">
                <label htmlFor="p_INDV_EXP">
                  Individual Spend <span className="label-hint">({currency} · ±)</span>
                </label>
                <ParamInfoTooltip {...PARAM_INFO.INDV_EXP} />
              </span>
              <output>
                {formatAmount(params.INDV_EXP, currency)} ± {formatAmount(params.INDV_EXP_MARGIN, currency)}
              </output>
            </div>
            <div className="dual-slider">
              <input
                type="range"
                id="p_INDV_EXP"
                min={50}
                max={1500}
                step={10}
                value={params.INDV_EXP}
                aria-label="Base individual spend"
                onChange={(e) => onUpdateParam("INDV_EXP", Number(e.target.value))}
              />
              <input
                type="range"
                id="p_INDV_EXP_MARGIN"
                min={0}
                max={params.INDV_EXP}
                step={10}
                value={params.INDV_EXP_MARGIN}
                aria-label="Individual spend margin"
                title="± Margin"
                onChange={(e) => onUpdateParam("INDV_EXP_MARGIN", Number(e.target.value))}
              />
            </div>
          </div>

          <div className="param-grid-2">
            <div className="control-row">
              <div className="control-label">
                <span className="control-label-title">
                  <label htmlFor="p_ADDITIONAL_ORDERS">Add&apos;l Orders</label>
                  <ParamInfoTooltip {...PARAM_INFO.ADDITIONAL_ORDERS} />
                </span>
                <output>{formatAmount(params.ADDITIONAL_ORDERS, currency)}</output>
              </div>
              <input
                type="range"
                id="p_ADDITIONAL_ORDERS"
                min={0}
                max={30000}
                step={500}
                value={params.ADDITIONAL_ORDERS}
                onChange={(e) => onUpdateParam("ADDITIONAL_ORDERS", Number(e.target.value))}
              />
            </div>

            <div className="control-row">
              <div className="control-label">
                <span className="control-label-title">
                  <label htmlFor="p_MISC_MARGIN">Misc. Margin</label>
                  <ParamInfoTooltip {...PARAM_INFO.MISC_MARGIN} />
                </span>
                <output>{params.MISC_MARGIN}%</output>
              </div>
              <input
                type="range"
                id="p_MISC_MARGIN"
                min={0}
                max={35}
                step={1}
                value={params.MISC_MARGIN}
                onChange={(e) => onUpdateParam("MISC_MARGIN", Number(e.target.value))}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Tab 2: Tables */}
      <div className={`studio-pane studio-pane-params${activeTab === "tables" ? " active" : ""}`}>
        <div className="param-section">
          <div className="section-heading-row">
            <h2 className="section-heading">Seating Model</h2>
            <ParamInfoTooltip {...PARAM_INFO.SEATING_MODE} />
          </div>
          <div className="segmented-toggle" role="group" aria-label="Seating model">
            {(
              [
                { id: "tables", label: "Realistic Tables" },
                { id: "classic", label: "Classic Pool (index.js)" },
              ] as { id: SeatingMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                className={`seg-btn${params.SEATING_MODE === m.id ? " active" : ""}`}
                onClick={() => onUpdateParam("SEATING_MODE", m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <p className="mode-caption">
            {isTablesMode
              ? "Exclusive tables, mixed joining for parties < 10, advance-booked Party Corner for 10+, and friend reunions."
              : "Original index.js seat-pool model: any vacant seat can be immediately filled by arriving guests."}
          </p>
        </div>

        <div className={`table-rules-controls${!isTablesMode ? " is-disabled" : ""}`}>
          <div className="param-section">
            <h2 className="section-heading">
              Capacity Breakdown ({params.TWO_SEAT_TABLES}×2 + {params.FOUR_SEAT_TABLES}×4 + {partyActiveCap} ={" "}
              {brokenDownCap})
            </h2>

            <div className="param-grid-2">
              <div className="control-row">
                <div className="control-label">
                  <span className="control-label-title">
                    <label htmlFor="p_TWO_SEAT_TABLES">2-Seater Tables</label>
                    <ParamInfoTooltip {...PARAM_INFO.TWO_SEAT_TABLES} />
                  </span>
                  <output>
                    {params.TWO_SEAT_TABLES} ({params.TWO_SEAT_TABLES * 2})
                  </output>
                </div>
                <input
                  type="range"
                  id="p_TWO_SEAT_TABLES"
                  min={0}
                  max={15}
                  step={1}
                  value={params.TWO_SEAT_TABLES}
                  onChange={(e) => onUpdateParam("TWO_SEAT_TABLES", Number(e.target.value))}
                />
              </div>

              <div className="control-row">
                <div className="control-label">
                  <span className="control-label-title">
                    <label htmlFor="p_FOUR_SEAT_TABLES">4-Seater Tables</label>
                    <ParamInfoTooltip {...PARAM_INFO.FOUR_SEAT_TABLES} />
                  </span>
                  <output>
                    {params.FOUR_SEAT_TABLES} ({params.FOUR_SEAT_TABLES * 4})
                  </output>
                </div>
                <input
                  type="range"
                  id="p_FOUR_SEAT_TABLES"
                  min={0}
                  max={15}
                  step={1}
                  value={params.FOUR_SEAT_TABLES}
                  onChange={(e) => onUpdateParam("FOUR_SEAT_TABLES", Number(e.target.value))}
                />
              </div>

              <div className="control-row">
                <div className="control-label">
                  <span className="control-label-title">
                    <label htmlFor="p_PARTY_CORNER_SEATS">Party Corner (10+)</label>
                    <ParamInfoTooltip {...PARAM_INFO.PARTY_CORNER_SEATS} />
                  </span>
                  <output>{partyActiveCap >= 10 ? `${partyActiveCap} seats` : "Off"}</output>
                </div>
                <input
                  type="range"
                  id="p_PARTY_CORNER_SEATS"
                  min={0}
                  max={30}
                  step={2}
                  value={params.PARTY_CORNER_SEATS}
                  onChange={(e) => {
                    let next = Number(e.target.value);
                    if (next > 0 && next < 10) next = next > params.PARTY_CORNER_SEATS ? 10 : 0;
                    onUpdateParam("PARTY_CORNER_SEATS", next);
                  }}
                />
              </div>

              <div className="control-row">
                <div className="control-label">
                  <span className="control-label-title">
                    <label htmlFor="p_PARTY_BOOKINGS_PER_DAY">Booked Parties</label>
                    <ParamInfoTooltip {...PARAM_INFO.PARTY_BOOKINGS_PER_DAY} />
                  </span>
                  <output>{partyActiveCap >= 10 ? `${params.PARTY_BOOKINGS_PER_DAY} / day` : "Off"}</output>
                </div>
                <input
                  type="range"
                  id="p_PARTY_BOOKINGS_PER_DAY"
                  min={0}
                  max={6}
                  step={1}
                  disabled={partyActiveCap < 10}
                  value={params.PARTY_BOOKINGS_PER_DAY}
                  onChange={(e) => onUpdateParam("PARTY_BOOKINGS_PER_DAY", Number(e.target.value))}
                />
              </div>
            </div>

            <div className="toggle-row">
              <span>
                <span className="control-label-title">
                  <label htmlFor="p_ALLOW_TABLE_JOINING">
                    <strong>Join Tables for Groups &lt; 10</strong>
                  </label>
                  <ParamInfoTooltip {...PARAM_INFO.ALLOW_TABLE_JOINING} />
                </span>
                <small>Combine 2 &amp; 4-seaters (10+ uses Party Corner)</small>
              </span>
              <label className="toggle-switch" htmlFor="p_ALLOW_TABLE_JOINING">
                <input
                  type="checkbox"
                  id="p_ALLOW_TABLE_JOINING"
                  checked={params.ALLOW_TABLE_JOINING}
                  onChange={(e) => onUpdateParam("ALLOW_TABLE_JOINING", e.target.checked)}
                />
                <span className="toggle-track" aria-hidden="true" />
              </label>
            </div>
          </div>

          <div className="param-section">
            <h2 className="section-heading">Friends Joining Partial Tables</h2>
            <div className="param-grid-2">
              <div className="control-row">
                <div className="control-label">
                  <span className="control-label-title">
                    <label htmlFor="p_FRIEND_JOIN_PROB">Friend Chance</label>
                    <ParamInfoTooltip {...PARAM_INFO.FRIEND_JOIN_PROB} />
                  </span>
                  <output>{params.FRIEND_JOIN_PROB}%</output>
                </div>
                <input
                  type="range"
                  id="p_FRIEND_JOIN_PROB"
                  min={0}
                  max={60}
                  step={5}
                  value={params.FRIEND_JOIN_PROB}
                  onChange={(e) => onUpdateParam("FRIEND_JOIN_PROB", Number(e.target.value))}
                />
              </div>

              <div className="control-row">
                <div className="control-label">
                  <span className="control-label-title">
                    <label htmlFor="p_FRIEND_WAIT_TIME">Extra Wait</label>
                    <ParamInfoTooltip {...PARAM_INFO.FRIEND_WAIT_TIME} />
                  </span>
                  <output>+{params.FRIEND_WAIT_TIME} min</output>
                </div>
                <input
                  type="range"
                  id="p_FRIEND_WAIT_TIME"
                  min={0}
                  max={45}
                  step={5}
                  value={params.FRIEND_WAIT_TIME}
                  onChange={(e) => onUpdateParam("FRIEND_WAIT_TIME", Number(e.target.value))}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="table-summary-box">
          <div className="cost-summary-row">
            <span>Avg Locked Seats · Joined (&lt;10)</span>
            <strong>
              {isTablesMode
                ? `${summary.avgBlockedSeatsMonthly.toFixed(1)} locked · ${summary.totalJoinedTableParties} joined`
                : "0 (classic seat pool)"}
            </strong>
          </div>
          <div className="cost-summary-row">
            <span>Party Corner (10+) · Friend Reunions</span>
            <strong>
              {isTablesMode
                ? `${summary.totalPartyCornerEvents} parties · ${summary.totalFriendJoins} reunions`
                : "—"}
            </strong>
          </div>
        </div>
      </div>

      {/* Tab 3: Costs & Margin */}
      <div className={`studio-pane studio-pane-params${activeTab === "costs" ? " active" : ""}`}>
        <div className="param-section">
          <h2 className="section-heading">
            Staffing &amp; Payroll ({formatAmount(params.STAFF_COUNT * params.AVG_STAFF_SALARY, currency)}/mo)
          </h2>

          <div className="control-row">
            <div className="control-label">
              <span className="control-label-title">
                <label htmlFor="p_STAFF_COUNT">Number of Staff</label>
                <ParamInfoTooltip {...PARAM_INFO.STAFF_COUNT} />
              </span>
              <output>
                {params.STAFF_COUNT} {params.STAFF_COUNT === 1 ? "person" : "staff"}
              </output>
            </div>
            <input
              type="range"
              id="p_STAFF_COUNT"
              min={0}
              max={40}
              step={1}
              value={params.STAFF_COUNT}
              onChange={(e) => onUpdateParam("STAFF_COUNT", Number(e.target.value))}
            />
          </div>

          <div className="control-row">
            <div className="control-label">
              <span className="control-label-title">
                <label htmlFor="p_AVG_STAFF_SALARY">Avg Monthly Salary / Staff</label>
                <ParamInfoTooltip {...PARAM_INFO.AVG_STAFF_SALARY} />
              </span>
              <output>{formatAmount(params.AVG_STAFF_SALARY, currency)}</output>
            </div>
            <input
              type="range"
              id="p_AVG_STAFF_SALARY"
              min={0}
              max={100000}
              step={1000}
              value={params.AVG_STAFF_SALARY}
              onChange={(e) => onUpdateParam("AVG_STAFF_SALARY", Number(e.target.value))}
            />
          </div>
        </div>

        <div className="param-section">
          <h2 className="section-heading">Facility &amp; Utilities</h2>

          <div className="control-row">
            <div className="control-label">
              <span className="control-label-title">
                <label htmlFor="p_MONTHLY_RENT">Monthly Rent</label>
                <ParamInfoTooltip {...PARAM_INFO.MONTHLY_RENT} />
              </span>
              <output>{formatAmount(params.MONTHLY_RENT, currency)}</output>
            </div>
            <input
              type="range"
              id="p_MONTHLY_RENT"
              min={0}
              max={400000}
              step={2500}
              value={params.MONTHLY_RENT}
              onChange={(e) => onUpdateParam("MONTHLY_RENT", Number(e.target.value))}
            />
          </div>

          <div className="param-grid-2">
            <div className="control-row">
              <div className="control-label">
                <span className="control-label-title">
                  <label htmlFor="p_ELECTRICITY_BILL">Electricity</label>
                  <ParamInfoTooltip {...PARAM_INFO.ELECTRICITY_BILL} />
                </span>
                <output>{formatAmount(params.ELECTRICITY_BILL, currency)}</output>
              </div>
              <input
                type="range"
                id="p_ELECTRICITY_BILL"
                min={0}
                max={120000}
                step={1000}
                value={params.ELECTRICITY_BILL}
                onChange={(e) => onUpdateParam("ELECTRICITY_BILL", Number(e.target.value))}
              />
            </div>

            <div className="control-row">
              <div className="control-label">
                <span className="control-label-title">
                  <label htmlFor="p_GAS_BILL">Cooking Gas</label>
                  <ParamInfoTooltip {...PARAM_INFO.GAS_BILL} />
                </span>
                <output>{formatAmount(params.GAS_BILL, currency)}</output>
              </div>
              <input
                type="range"
                id="p_GAS_BILL"
                min={0}
                max={100000}
                step={1000}
                value={params.GAS_BILL}
                onChange={(e) => onUpdateParam("GAS_BILL", Number(e.target.value))}
              />
            </div>
          </div>
        </div>

        <div className="param-section">
          <h2 className="section-heading">Margin &amp; Taxes</h2>

          <div className="control-row">
            <div className="control-label">
              <span className="control-label-title">
                <label htmlFor="p_PROFIT_MARGIN">Avg Profit Margin / Serving</label>
                <ParamInfoTooltip {...PARAM_INFO.PROFIT_MARGIN} />
              </span>
              <output>{params.PROFIT_MARGIN}%</output>
            </div>
            <input
              type="range"
              id="p_PROFIT_MARGIN"
              min={10}
              max={90}
              step={1}
              value={params.PROFIT_MARGIN}
              onChange={(e) => onUpdateParam("PROFIT_MARGIN", Number(e.target.value))}
            />
          </div>

          <div className="control-row">
            <div className="control-label">
              <span className="control-label-title">
                <label htmlFor="p_TAX_RATE">Taxes (% of Gross Sales)</label>
                <ParamInfoTooltip {...PARAM_INFO.TAX_RATE} />
              </span>
              <output>{params.TAX_RATE}%</output>
            </div>
            <input
              type="range"
              id="p_TAX_RATE"
              min={0}
              max={35}
              step={0.5}
              value={params.TAX_RATE}
              onChange={(e) => onUpdateParam("TAX_RATE", Number(e.target.value))}
            />
          </div>
        </div>

        <div className={`cost-summary-box${isLoss ? " is-loss" : ""}`}>
          <div className="cost-summary-row">
            <span>Gross Profit ({params.PROFIT_MARGIN}%)</span>
            <strong>{formatAmount(summary.grossProfit, currency)}</strong>
          </div>
          <div className="cost-summary-row">
            <span>OpEx + Taxes</span>
            <strong>−{formatAmount(summary.totalOperationalCost, currency)}</strong>
          </div>
          <div className="cost-summary-divider" />
          <div className="cost-summary-row cost-summary-net">
            <span>Est. Monthly Earnings</span>
            <strong>{fmtSigned(summary.estimatedMonthlyEarnings)}</strong>
          </div>
        </div>
      </div>

      {/* Tab 4: Saved Scenarios (Client-side localStorage) */}
      <div className={`studio-pane studio-pane-scenarios${activeTab === "scenarios" ? " active" : ""}`}>
        <p className="storage-note">
          Saved locally in your browser&apos;s memory (<code>localStorage</code>) — no server or database required.
        </p>
        <form className="save-form" onSubmit={handleSaveSubmit}>
          <input
            type="text"
            placeholder="e.g. Weekend Rush 80-Seat..."
            maxLength={40}
            required
            value={scenarioName}
            onChange={(e) => setScenarioName(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            Save
          </button>
        </form>

        <div className="scenario-list">
          {savedScenarios.length === 0 ? (
            <div className="empty-scenarios">
              No saved scenarios yet.
              <br />
              Tune the parameters and save one here to compare configurations side-by-side.
            </div>
          ) : (
            savedScenarios.map((sc, idx) => {
              const scCur = sc.currency || currency;
              const estNet =
                typeof sc.monthlyEarnings === "number"
                  ? ` · Net ${sc.monthlyEarnings < 0 ? "−" : "+"}${formatCompactAmount(
                      Math.abs(sc.monthlyEarnings),
                      scCur
                    )}`
                  : "";
              const scSeats =
                sc.params.SEATING_MODE === "tables"
                  ? sc.params.TWO_SEAT_TABLES * 2 +
                    sc.params.FOUR_SEAT_TABLES * 4 +
                    (sc.params.PARTY_CORNER_SEATS >= 10 ? sc.params.PARTY_CORNER_SEATS : 0)
                  : sc.params.MAX_SITTING_CAPACITY;
              return (
                <div key={`${sc.savedAt}-${idx}`} className="scenario-item">
                  <div className="scenario-top">
                    <span className="scenario-name">{sc.name}</span>
                    <span className="scenario-sales">{formatAmount(sc.monthlySales, scCur)}</span>
                  </div>
                  <div className="scenario-meta">
                    {sc.params.OP_DAYS}d · {scSeats} seats · Party {sc.params.GROUP_SIZE} ·{" "}
                    {formatAmount(sc.params.INDV_EXP, scCur)}/guest{estNet}
                  </div>
                  <div className="scenario-actions">
                    <button type="button" className="btn-tiny" onClick={() => onLoadScenario(idx)}>
                      Load Setup
                    </button>
                    <button type="button" className="btn-tiny danger" onClick={() => onDeleteScenario(idx)}>
                      Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}
