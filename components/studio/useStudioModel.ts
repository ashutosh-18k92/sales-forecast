"use client";

import { useCallback, useMemo } from "react";
import {
  type CurrencyCode,
  type SavedScenario,
  type SeatingMode,
  type SimulationParams,
  type SimulationSummary,
  formatAmount,
  formatCompactAmount,
} from "@/lib/simulation";
import { type StudioTab, useSimulationStore } from "@/store/simulationStore";
import type { DualRangeControlData } from "@/components/ui/DualRangeControl";
import type { RangeControlData } from "@/components/ui/RangeControl";
import type { SegmentedControlData } from "@/components/ui/SegmentedControl";
import type { SummaryBoxData } from "@/components/ui/SummaryBox";
import type { TabOption } from "@/components/ui/TabBar";
import type { ToggleSwitchData } from "@/components/ui/ToggleSwitch";
import { PARAM_INFO } from "./paramInfo";

export interface ScheduleTabModel {
  days: RangeControlData;
  hours: RangeControlData;
  capacity: RangeControlData;
  ingress: DualRangeControlData;
  groupSize: DualRangeControlData;
  diningHeading: string;
  tts: RangeControlData;
  ttc: RangeControlData;
  idleTime: RangeControlData;
  egressMargin: RangeControlData;
  individualSpend: DualRangeControlData;
  additionalOrders: RangeControlData;
  miscMargin: RangeControlData;
}

export interface TablesTabModel {
  isTablesMode: boolean;
  seatingModel: SegmentedControlData;
  capacityHeading: string;
  twoSeatTables: RangeControlData;
  fourSeatTables: RangeControlData;
  partyCornerSeats: RangeControlData;
  partyBookings: RangeControlData;
  allowTableJoining: ToggleSwitchData;
  friendJoinProb: RangeControlData;
  friendWaitTime: RangeControlData;
  summaryBox: SummaryBoxData;
}

export interface CostsTabModel {
  payrollHeading: string;
  staffCount: RangeControlData;
  avgStaffSalary: RangeControlData;
  monthlyRent: RangeControlData;
  electricityBill: RangeControlData;
  gasBill: RangeControlData;
  profitMargin: RangeControlData;
  taxRate: RangeControlData;
  summaryBox: SummaryBoxData;
}

export interface ScenarioCardData {
  key: string;
  index: number;
  name: string;
  salesText: string;
  metaText: string;
}

const VALID_TABS = new Set<StudioTab>(["schedule", "tables", "costs", "scenarios"]);

export function buildStudioTabs(savedCount: number): TabOption[] {
  return [
    { id: "schedule", label: "Schedule" },
    { id: "tables", label: "Tables" },
    { id: "costs", label: "Costs" },
    { id: "scenarios", label: "Saved", badgeCount: savedCount },
  ];
}

function getBrokenDownCapacity(params: SimulationParams) {
  const partyActiveCap = params.PARTY_CORNER_SEATS >= 10 ? params.PARTY_CORNER_SEATS : 0;
  const brokenDownCap = params.TWO_SEAT_TABLES * 2 + params.FOUR_SEAT_TABLES * 4 + partyActiveCap;
  return { partyActiveCap, brokenDownCap };
}

/**
 * Pure mapper building typed control data objects for the Schedule tab.
 */
export function buildScheduleTabModel(
  params: SimulationParams,
  currency: CurrencyCode
): ScheduleTabModel {
  const isTablesMode = params.SEATING_MODE === "tables";
  const { brokenDownCap } = getBrokenDownCapacity(params);

  return {
    days: {
      id: "p_OP_DAYS",
      label: "Days",
      valueText: `${params.OP_DAYS} ${params.OP_DAYS === 1 ? "day" : "days"}`,
      min: 1,
      max: 60,
      step: 1,
      value: params.OP_DAYS,
      info: PARAM_INFO.OP_DAYS,
    },
    hours: {
      id: "p_OP_HOURS_PER_DAY",
      label: "Hours",
      valueText: `${params.OP_HOURS_PER_DAY} hrs`,
      min: 2,
      max: 18,
      step: 1,
      value: params.OP_HOURS_PER_DAY,
      info: PARAM_INFO.OP_HOURS_PER_DAY,
    },
    capacity: {
      id: "p_MAX_SITTING_CAPACITY",
      rowId: "classicCapacityRow",
      label: "Capacity",
      valueText: `${isTablesMode ? brokenDownCap : params.MAX_SITTING_CAPACITY} seats`,
      min: 12,
      max: 120,
      step: 4,
      value: isTablesMode
        ? Math.min(120, Math.max(12, brokenDownCap))
        : params.MAX_SITTING_CAPACITY,
      isDerived: isTablesMode,
      info: PARAM_INFO.MAX_SITTING_CAPACITY,
      inlineAction: isTablesMode
        ? {
            label: "↗ Tables",
            title: "Adjust 2-seaters, 4-seaters & Party Corner in Tables tab",
          }
        : undefined,
    },
    ingress: {
      label: "Arrival Interval",
      labelHint: "(base · ±)",
      valueText: `${params.INGRESS} ± ${params.INGRESS_MARGIN} min`,
      info: PARAM_INFO.INGRESS,
      base: {
        id: "p_INGRESS",
        min: 3,
        max: 30,
        step: 1,
        value: params.INGRESS,
        ariaLabel: "Base arrival interval",
      },
      margin: {
        id: "p_INGRESS_MARGIN",
        min: 0,
        max: Math.max(0, params.INGRESS - 1),
        step: 1,
        value: params.INGRESS_MARGIN,
        ariaLabel: "Arrival interval margin",
        title: "± Margin",
      },
    },
    groupSize: {
      label: "Group Size",
      labelHint: "(party · ±)",
      valueText: `${params.GROUP_SIZE} ± ${params.GROUP_SIZE_MARGIN} guests`,
      info: PARAM_INFO.GROUP_SIZE,
      base: {
        id: "p_GROUP_SIZE",
        min: 1,
        max: 14,
        step: 1,
        value: params.GROUP_SIZE,
        ariaLabel: "Base group size",
      },
      margin: {
        id: "p_GROUP_SIZE_MARGIN",
        min: 0,
        max: Math.max(0, params.GROUP_SIZE - 1),
        step: 1,
        value: params.GROUP_SIZE_MARGIN,
        ariaLabel: "Group size margin",
        title: "± Margin",
      },
    },
    diningHeading: `Dining Rhythm (Egress = ${params.EGRESS}m)`,
    tts: {
      id: "p_TTS",
      label: "Serve (TTS)",
      valueText: `${params.TTS} min`,
      min: 5,
      max: 45,
      step: 1,
      value: params.TTS,
      info: PARAM_INFO.TTS,
    },
    ttc: {
      id: "p_TTC",
      label: "Consume (TTC)",
      valueText: `${params.TTC} min`,
      min: 5,
      max: 60,
      step: 1,
      value: params.TTC,
      info: PARAM_INFO.TTC,
    },
    idleTime: {
      id: "p_IDLE_TIME",
      label: "Gossip & Bill",
      valueText: `${params.IDLE_TIME} min`,
      min: 0,
      max: 45,
      step: 1,
      value: params.IDLE_TIME,
      info: PARAM_INFO.IDLE_TIME,
    },
    egressMargin: {
      id: "p_EGRESS_MARGIN",
      label: "Egress ±",
      valueText: `± ${params.EGRESS_MARGIN} min`,
      min: 0,
      max: Math.max(0, params.EGRESS - 1),
      step: 1,
      value: params.EGRESS_MARGIN,
      info: PARAM_INFO.EGRESS_MARGIN,
    },
    individualSpend: {
      label: "Individual Spend",
      labelHint: `(${currency} · ±)`,
      valueText: `${formatAmount(params.INDV_EXP, currency)} ± ${formatAmount(
        params.INDV_EXP_MARGIN,
        currency
      )}`,
      info: PARAM_INFO.INDV_EXP,
      base: {
        id: "p_INDV_EXP",
        min: 50,
        max: 1500,
        step: 10,
        value: params.INDV_EXP,
        ariaLabel: "Base individual spend",
      },
      margin: {
        id: "p_INDV_EXP_MARGIN",
        min: 0,
        max: params.INDV_EXP,
        step: 10,
        value: params.INDV_EXP_MARGIN,
        ariaLabel: "Individual spend margin",
        title: "± Margin",
      },
    },
    additionalOrders: {
      id: "p_ADDITIONAL_ORDERS",
      label: "Add'l Orders",
      valueText: formatAmount(params.ADDITIONAL_ORDERS, currency),
      min: 0,
      max: 30000,
      step: 500,
      value: params.ADDITIONAL_ORDERS,
      info: PARAM_INFO.ADDITIONAL_ORDERS,
    },
    miscMargin: {
      id: "p_MISC_MARGIN",
      label: "Misc. Margin",
      valueText: `${params.MISC_MARGIN}%`,
      min: 0,
      max: 35,
      step: 1,
      value: params.MISC_MARGIN,
      info: PARAM_INFO.MISC_MARGIN,
    },
  };
}

/**
 * Pure mapper building typed control data objects for the Tables tab.
 */
export function buildTablesTabModel(
  params: SimulationParams,
  summary: SimulationSummary
): TablesTabModel {
  const isTablesMode = params.SEATING_MODE === "tables";
  const { partyActiveCap, brokenDownCap } = getBrokenDownCapacity(params);

  return {
    isTablesMode,
    seatingModel: {
      ariaLabel: "Seating model",
      activeId: params.SEATING_MODE,
      options: [
        { id: "tables", label: "Realistic Tables" },
        { id: "classic", label: "Classic Pool (index.js)" },
      ],
      caption: isTablesMode
        ? "Exclusive tables, mixed joining for parties < 10, advance-booked Party Corner for 10+, and friend reunions."
        : "Original index.js seat-pool model: any vacant seat can be immediately filled by arriving guests.",
    },
    capacityHeading: `Capacity Breakdown (${params.TWO_SEAT_TABLES}×2 + ${params.FOUR_SEAT_TABLES}×4 + ${partyActiveCap} = ${brokenDownCap})`,
    twoSeatTables: {
      id: "p_TWO_SEAT_TABLES",
      label: "2-Seater Tables",
      valueText: `${params.TWO_SEAT_TABLES} (${params.TWO_SEAT_TABLES * 2})`,
      min: 0,
      max: 15,
      step: 1,
      value: params.TWO_SEAT_TABLES,
      info: PARAM_INFO.TWO_SEAT_TABLES,
    },
    fourSeatTables: {
      id: "p_FOUR_SEAT_TABLES",
      label: "4-Seater Tables",
      valueText: `${params.FOUR_SEAT_TABLES} (${params.FOUR_SEAT_TABLES * 4})`,
      min: 0,
      max: 15,
      step: 1,
      value: params.FOUR_SEAT_TABLES,
      info: PARAM_INFO.FOUR_SEAT_TABLES,
    },
    partyCornerSeats: {
      id: "p_PARTY_CORNER_SEATS",
      label: "Party Corner (10+)",
      valueText: partyActiveCap >= 10 ? `${partyActiveCap} seats` : "Off",
      min: 0,
      max: 30,
      step: 2,
      value: params.PARTY_CORNER_SEATS,
      info: PARAM_INFO.PARTY_CORNER_SEATS,
    },
    partyBookings: {
      id: "p_PARTY_BOOKINGS_PER_DAY",
      label: "Booked Parties",
      valueText: partyActiveCap >= 10 ? `${params.PARTY_BOOKINGS_PER_DAY} / day` : "Off",
      min: 0,
      max: 6,
      step: 1,
      disabled: partyActiveCap < 10,
      value: params.PARTY_BOOKINGS_PER_DAY,
      info: PARAM_INFO.PARTY_BOOKINGS_PER_DAY,
    },
    allowTableJoining: {
      id: "p_ALLOW_TABLE_JOINING",
      label: "Join Tables for Groups < 10",
      subtitle: "Combine 2 & 4-seaters (10+ uses Party Corner)",
      checked: params.ALLOW_TABLE_JOINING,
      info: PARAM_INFO.ALLOW_TABLE_JOINING,
    },
    friendJoinProb: {
      id: "p_FRIEND_JOIN_PROB",
      label: "Friend Chance",
      valueText: `${params.FRIEND_JOIN_PROB}%`,
      min: 0,
      max: 60,
      step: 5,
      value: params.FRIEND_JOIN_PROB,
      info: PARAM_INFO.FRIEND_JOIN_PROB,
    },
    friendWaitTime: {
      id: "p_FRIEND_WAIT_TIME",
      label: "Extra Wait",
      valueText: `+${params.FRIEND_WAIT_TIME} min`,
      min: 0,
      max: 45,
      step: 5,
      value: params.FRIEND_WAIT_TIME,
      info: PARAM_INFO.FRIEND_WAIT_TIME,
    },
    summaryBox: {
      tone: "table",
      rows: [
        {
          id: "locked-joined",
          label: "Avg Locked Seats · Joined (<10)",
          value: isTablesMode
            ? `${summary.avgBlockedSeatsMonthly.toFixed(1)} locked · ${summary.totalJoinedTableParties} joined`
            : "0 (classic seat pool)",
        },
        {
          id: "party-friends",
          label: "Party Corner (10+) · Friend Reunions",
          value: isTablesMode
            ? `${summary.totalPartyCornerEvents} parties · ${summary.totalFriendJoins} reunions`
            : "—",
        },
      ],
    },
  };
}

/**
 * Pure mapper building typed control & P&L summary objects for the Costs tab.
 */
export function buildCostsTabModel(
  params: SimulationParams,
  summary: SimulationSummary,
  currency: CurrencyCode
): CostsTabModel {
  const isLoss = summary.estimatedMonthlyEarnings < 0;
  const fmtSigned = (v: number) => `${v < 0 ? "−" : "+"}${formatAmount(Math.abs(v), currency)}`;

  return {
    payrollHeading: `Staffing & Payroll (${formatAmount(
      params.STAFF_COUNT * params.AVG_STAFF_SALARY,
      currency
    )}/mo)`,
    staffCount: {
      id: "p_STAFF_COUNT",
      label: "Number of Staff",
      valueText: `${params.STAFF_COUNT} ${params.STAFF_COUNT === 1 ? "person" : "staff"}`,
      min: 0,
      max: 40,
      step: 1,
      value: params.STAFF_COUNT,
      info: PARAM_INFO.STAFF_COUNT,
    },
    avgStaffSalary: {
      id: "p_AVG_STAFF_SALARY",
      label: "Avg Monthly Salary / Staff",
      valueText: formatAmount(params.AVG_STAFF_SALARY, currency),
      min: 0,
      max: 100000,
      step: 1000,
      value: params.AVG_STAFF_SALARY,
      info: PARAM_INFO.AVG_STAFF_SALARY,
    },
    monthlyRent: {
      id: "p_MONTHLY_RENT",
      label: "Monthly Rent",
      valueText: formatAmount(params.MONTHLY_RENT, currency),
      min: 0,
      max: 400000,
      step: 2500,
      value: params.MONTHLY_RENT,
      info: PARAM_INFO.MONTHLY_RENT,
    },
    electricityBill: {
      id: "p_ELECTRICITY_BILL",
      label: "Electricity",
      valueText: formatAmount(params.ELECTRICITY_BILL, currency),
      min: 0,
      max: 120000,
      step: 1000,
      value: params.ELECTRICITY_BILL,
      info: PARAM_INFO.ELECTRICITY_BILL,
    },
    gasBill: {
      id: "p_GAS_BILL",
      label: "Cooking Gas",
      valueText: formatAmount(params.GAS_BILL, currency),
      min: 0,
      max: 100000,
      step: 1000,
      value: params.GAS_BILL,
      info: PARAM_INFO.GAS_BILL,
    },
    profitMargin: {
      id: "p_PROFIT_MARGIN",
      label: "Avg Profit Margin / Serving",
      valueText: `${params.PROFIT_MARGIN}%`,
      min: 10,
      max: 90,
      step: 1,
      value: params.PROFIT_MARGIN,
      info: PARAM_INFO.PROFIT_MARGIN,
    },
    taxRate: {
      id: "p_TAX_RATE",
      label: "Taxes (% of Gross Sales)",
      valueText: `${params.TAX_RATE}%`,
      min: 0,
      max: 35,
      step: 0.5,
      value: params.TAX_RATE,
      info: PARAM_INFO.TAX_RATE,
    },
    summaryBox: {
      tone: isLoss ? "loss" : "cost",
      rows: [
        {
          id: "gross-profit",
          label: `Gross Profit (${params.PROFIT_MARGIN}%)`,
          value: formatAmount(summary.grossProfit, currency),
        },
        {
          id: "opex-taxes",
          label: "OpEx + Taxes",
          value: `−${formatAmount(summary.totalOperationalCost, currency)}`,
        },
        {
          id: "net-earnings",
          label: "Est. Monthly Earnings",
          value: fmtSigned(summary.estimatedMonthlyEarnings),
          emphasized: true,
          dividerBefore: true,
        },
      ],
    },
  };
}

/**
 * Pure mapper formatting saved scenario cards for the Saved tab.
 */
export function buildScenariosTabModel(
  savedScenarios: SavedScenario[],
  currency: CurrencyCode
): ScenarioCardData[] {
  return savedScenarios.map((sc, idx) => {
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

    return {
      key: `${sc.savedAt}-${idx}`,
      index: idx,
      name: sc.name,
      salesText: formatAmount(sc.monthlySales, scCur),
      metaText: `${sc.params.OP_DAYS}d · ${scSeats} seats · Party ${sc.params.GROUP_SIZE} · ${formatAmount(
        sc.params.INDV_EXP,
        scCur
      )}/guest${estNet}`,
    };
  });
}

export function useStudioTabsModel() {
  const activeTab = useSimulationStore((s) => s.activeTab);
  const savedCount = useSimulationStore((s) => s.savedScenarios.length);
  const changeTabRaw = useSimulationStore((s) => s.changeTab);

  const tabs = useMemo(() => buildStudioTabs(savedCount), [savedCount]);
  const selectTab = useCallback(
    (id: string) => {
      if (VALID_TABS.has(id as StudioTab)) {
        changeTabRaw(id as StudioTab);
      }
    },
    [changeTabRaw]
  );

  return { tabs, activeTab, selectTab };
}

export function useScheduleTabModel() {
  const active = useSimulationStore((s) => s.activeTab === "schedule");
  const params = useSimulationStore((s) => s.params);
  const currency = useSimulationStore((s) => s.currency);
  const updateParam = useSimulationStore((s) => s.updateParam);
  const changeTab = useSimulationStore((s) => s.changeTab);

  const model = useMemo(() => buildScheduleTabModel(params, currency), [params, currency]);
  const jumpToTables = useCallback(() => changeTab("tables"), [changeTab]);

  return { active, model, updateParam, jumpToTables };
}

export function useTablesTabModel() {
  const active = useSimulationStore((s) => s.activeTab === "tables");
  const params = useSimulationStore((s) => s.params);
  const summary = useSimulationStore((s) => s.simResult?.summary ?? null);
  const updateParam = useSimulationStore((s) => s.updateParam);
  const updatePartyCornerSeats = useSimulationStore((s) => s.updatePartyCornerSeats);

  const model = useMemo(
    () => (summary ? buildTablesTabModel(params, summary) : null),
    [params, summary]
  );

  const selectSeatingMode = useCallback(
    (id: string) => {
      if (id === "tables" || id === "classic") {
        updateParam("SEATING_MODE", id as SeatingMode);
      }
    },
    [updateParam]
  );

  return { active, model, updateParam, updatePartyCornerSeats, selectSeatingMode };
}

export function useCostsTabModel() {
  const active = useSimulationStore((s) => s.activeTab === "costs");
  const params = useSimulationStore((s) => s.params);
  const summary = useSimulationStore((s) => s.simResult?.summary ?? null);
  const currency = useSimulationStore((s) => s.currency);
  const updateParam = useSimulationStore((s) => s.updateParam);

  const model = useMemo(
    () => (summary ? buildCostsTabModel(params, summary, currency) : null),
    [params, summary, currency]
  );

  return { active, model, updateParam };
}

export function useScenariosTabModel() {
  const active = useSimulationStore((s) => s.activeTab === "scenarios");
  const savedScenarios = useSimulationStore((s) => s.savedScenarios);
  const currency = useSimulationStore((s) => s.currency);
  const scenarioName = useSimulationStore((s) => s.scenarioName);
  const setScenarioName = useSimulationStore((s) => s.setScenarioName);
  const submitSaveScenario = useSimulationStore((s) => s.submitSaveScenario);
  const loadScenario = useSimulationStore((s) => s.loadScenario);
  const deleteScenario = useSimulationStore((s) => s.deleteScenario);

  const items = useMemo(
    () => buildScenariosTabModel(savedScenarios, currency),
    [savedScenarios, currency]
  );

  return {
    active,
    items,
    scenarioName,
    setScenarioName,
    submitSaveScenario,
    loadScenario,
    deleteScenario,
  };
}
