"use client";

import { useCallback, useMemo } from "react";
import { DEFAULT_MASTER_CONFIG, type MasterParamConfig } from "@/lib/paramConfig";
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
  ingress: DualRangeControlData;
  groupSize: DualRangeControlData;
  diningHeading: string;
  tts: RangeControlData;
  ttc: RangeControlData;
  idleTime: RangeControlData;
  egressMargin: RangeControlData;
  individualSpend: DualRangeControlData;
  additionalOrders: RangeControlData;
}

export interface TablesTabModel {
  isTablesMode: boolean;
  seatingModel: SegmentedControlData;
  classicCapacity: RangeControlData;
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
    { id: "tables", label: "Capacity" },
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
 * Pure mapper building typed control data objects for the Schedule tab
 * driven by the centralized MasterParamConfig.
 */
export function buildScheduleTabModel(
  params: SimulationParams,
  currency: CurrencyCode,
  mc: MasterParamConfig = DEFAULT_MASTER_CONFIG
): ScheduleTabModel {
  const ingressMarginMax = Math.min(mc.INGRESS_MARGIN.max, Math.max(0, params.INGRESS - 1));
  const groupMarginMax = Math.min(mc.GROUP_SIZE_MARGIN.max, Math.max(0, params.GROUP_SIZE - 1));
  const egressMarginMax = Math.min(mc.EGRESS_MARGIN.max, Math.max(0, params.EGRESS - 1));
  const spendMarginMax = Math.min(mc.INDV_EXP_MARGIN.max, Math.max(0, params.INDV_EXP));

  return {
    days: {
      id: "p_OP_DAYS",
      label: "Days",
      valueText: `${params.OP_DAYS}d`,
      ...mc.OP_DAYS,
      value: params.OP_DAYS,
      info: PARAM_INFO.OP_DAYS,
    },
    hours: {
      id: "p_OP_HOURS_PER_DAY",
      label: "Hours",
      valueText: `${params.OP_HOURS_PER_DAY}h`,
      ...mc.OP_HOURS_PER_DAY,
      value: params.OP_HOURS_PER_DAY,
      info: PARAM_INFO.OP_HOURS_PER_DAY,
    },
    ingress: {
      label: "Arrival Interval",
      labelHint: "(base · ±)",
      unitSuffix: "m",
      info: PARAM_INFO.INGRESS,
      base: {
        id: "p_INGRESS",
        ...mc.INGRESS,
        value: params.INGRESS,
        valueText: String(params.INGRESS),
        ariaLabel: "Base arrival interval",
      },
      margin: {
        id: "p_INGRESS_MARGIN",
        ...mc.INGRESS_MARGIN,
        min: Math.min(mc.INGRESS_MARGIN.min, ingressMarginMax),
        max: ingressMarginMax,
        value: params.INGRESS_MARGIN,
        valueText: String(params.INGRESS_MARGIN),
        ariaLabel: "Arrival interval margin",
        title: "± Margin",
      },
    },
    groupSize: {
      label: "Group Size",
      labelHint: "(party · ±)",
      info: PARAM_INFO.GROUP_SIZE,
      base: {
        id: "p_GROUP_SIZE",
        ...mc.GROUP_SIZE,
        value: params.GROUP_SIZE,
        valueText: String(params.GROUP_SIZE),
        ariaLabel: "Base group size",
      },
      margin: {
        id: "p_GROUP_SIZE_MARGIN",
        ...mc.GROUP_SIZE_MARGIN,
        min: Math.min(mc.GROUP_SIZE_MARGIN.min, groupMarginMax),
        max: groupMarginMax,
        value: params.GROUP_SIZE_MARGIN,
        valueText: String(params.GROUP_SIZE_MARGIN),
        ariaLabel: "Group size margin",
        title: "± Margin",
      },
    },
    diningHeading: `Dining Rhythm (Egress = ${params.EGRESS}m)`,
    tts: {
      id: "p_TTS",
      label: "Serve (TTS)",
      valueText: `${params.TTS}m`,
      ...mc.TTS,
      value: params.TTS,
      info: PARAM_INFO.TTS,
    },
    ttc: {
      id: "p_TTC",
      label: "Consume (TTC)",
      valueText: `${params.TTC}m`,
      ...mc.TTC,
      value: params.TTC,
      info: PARAM_INFO.TTC,
    },
    idleTime: {
      id: "p_IDLE_TIME",
      label: "Gossip & Bill",
      valueText: `${params.IDLE_TIME}m`,
      ...mc.IDLE_TIME,
      value: params.IDLE_TIME,
      info: PARAM_INFO.IDLE_TIME,
    },
    egressMargin: {
      id: "p_EGRESS_MARGIN",
      label: "Egress ±",
      valueText: `±${params.EGRESS_MARGIN}m`,
      ...mc.EGRESS_MARGIN,
      min: Math.min(mc.EGRESS_MARGIN.min, egressMarginMax),
      max: egressMarginMax,
      value: params.EGRESS_MARGIN,
      info: PARAM_INFO.EGRESS_MARGIN,
    },
    individualSpend: {
      label: "Individual Spend",
      labelHint: `(${currency} · ±)`,
      info: PARAM_INFO.INDV_EXP,
      base: {
        id: "p_INDV_EXP",
        ...mc.INDV_EXP,
        value: params.INDV_EXP,
        valueText: formatAmount(params.INDV_EXP, currency),
        ariaLabel: "Base individual spend",
      },
      margin: {
        id: "p_INDV_EXP_MARGIN",
        ...mc.INDV_EXP_MARGIN,
        min: Math.min(mc.INDV_EXP_MARGIN.min, spendMarginMax),
        max: spendMarginMax,
        value: params.INDV_EXP_MARGIN,
        valueText: formatAmount(params.INDV_EXP_MARGIN, currency),
        ariaLabel: "Individual spend margin",
        title: "± Margin",
      },
    },
    additionalOrders: {
      id: "p_ADDITIONAL_ORDERS",
      label: "Add'l Orders",
      valueText: formatAmount(params.ADDITIONAL_ORDERS, currency),
      ...mc.ADDITIONAL_ORDERS,
      value: params.ADDITIONAL_ORDERS,
      info: PARAM_INFO.ADDITIONAL_ORDERS,
    },
  };
}

/**
 * Pure mapper building typed control data objects for the Capacity tab.
 */
export function buildTablesTabModel(
  params: SimulationParams,
  summary: SimulationSummary,
  mc: MasterParamConfig = DEFAULT_MASTER_CONFIG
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
    classicCapacity: {
      id: "p_MAX_SITTING_CAPACITY",
      label: "Max Seating Capacity",
      valueText: `${params.MAX_SITTING_CAPACITY}`,
      ...mc.MAX_SITTING_CAPACITY,
      value: params.MAX_SITTING_CAPACITY,
      info: PARAM_INFO.MAX_SITTING_CAPACITY,
    },
    capacityHeading: `Capacity Breakdown (${params.TWO_SEAT_TABLES}×2 + ${params.FOUR_SEAT_TABLES}×4 + ${partyActiveCap} = ${brokenDownCap})`,
    twoSeatTables: {
      id: "p_TWO_SEAT_TABLES",
      label: "2-Seaters",
      valueText: `${params.TWO_SEAT_TABLES} (${params.TWO_SEAT_TABLES * 2})`,
      ...mc.TWO_SEAT_TABLES,
      value: params.TWO_SEAT_TABLES,
      info: PARAM_INFO.TWO_SEAT_TABLES,
    },
    fourSeatTables: {
      id: "p_FOUR_SEAT_TABLES",
      label: "4-Seaters",
      valueText: `${params.FOUR_SEAT_TABLES} (${params.FOUR_SEAT_TABLES * 4})`,
      ...mc.FOUR_SEAT_TABLES,
      value: params.FOUR_SEAT_TABLES,
      info: PARAM_INFO.FOUR_SEAT_TABLES,
    },
    partyCornerSeats: {
      id: "p_PARTY_CORNER_SEATS",
      label: "Party (10+)",
      valueText: partyActiveCap >= 10 ? `${partyActiveCap}` : "Off",
      ...mc.PARTY_CORNER_SEATS,
      value: params.PARTY_CORNER_SEATS,
      info: PARAM_INFO.PARTY_CORNER_SEATS,
    },
    partyBookings: {
      id: "p_PARTY_BOOKINGS_PER_DAY",
      label: "Booked",
      valueText: partyActiveCap >= 10 ? `${params.PARTY_BOOKINGS_PER_DAY}/d` : "Off",
      ...mc.PARTY_BOOKINGS_PER_DAY,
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
      ...mc.FRIEND_JOIN_PROB,
      value: params.FRIEND_JOIN_PROB,
      info: PARAM_INFO.FRIEND_JOIN_PROB,
    },
    friendWaitTime: {
      id: "p_FRIEND_WAIT_TIME",
      label: "Extra Wait",
      valueText: `+${params.FRIEND_WAIT_TIME}m`,
      ...mc.FRIEND_WAIT_TIME,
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
  currency: CurrencyCode,
  mc: MasterParamConfig = DEFAULT_MASTER_CONFIG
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
      valueText: `${params.STAFF_COUNT}`,
      ...mc.STAFF_COUNT,
      value: params.STAFF_COUNT,
      info: PARAM_INFO.STAFF_COUNT,
    },
    avgStaffSalary: {
      id: "p_AVG_STAFF_SALARY",
      label: "Avg Monthly Salary / Staff",
      valueText: formatAmount(params.AVG_STAFF_SALARY, currency),
      ...mc.AVG_STAFF_SALARY,
      value: params.AVG_STAFF_SALARY,
      info: PARAM_INFO.AVG_STAFF_SALARY,
    },
    monthlyRent: {
      id: "p_MONTHLY_RENT",
      label: "Monthly Rent",
      valueText: formatAmount(params.MONTHLY_RENT, currency),
      ...mc.MONTHLY_RENT,
      value: params.MONTHLY_RENT,
      info: PARAM_INFO.MONTHLY_RENT,
    },
    electricityBill: {
      id: "p_ELECTRICITY_BILL",
      label: "Electricity",
      valueText: formatCompactAmount(params.ELECTRICITY_BILL, currency),
      ...mc.ELECTRICITY_BILL,
      value: params.ELECTRICITY_BILL,
      info: PARAM_INFO.ELECTRICITY_BILL,
    },
    gasBill: {
      id: "p_GAS_BILL",
      label: "Cooking Gas",
      valueText: formatCompactAmount(params.GAS_BILL, currency),
      ...mc.GAS_BILL,
      value: params.GAS_BILL,
      info: PARAM_INFO.GAS_BILL,
    },
    profitMargin: {
      id: "p_PROFIT_MARGIN",
      label: "Avg Profit Margin / Serving",
      valueText: `${params.PROFIT_MARGIN}%`,
      ...mc.PROFIT_MARGIN,
      value: params.PROFIT_MARGIN,
      info: PARAM_INFO.PROFIT_MARGIN,
    },
    taxRate: {
      id: "p_TAX_RATE",
      label: "Taxes (% of Gross Sales)",
      valueText: `${params.TAX_RATE}%`,
      ...mc.TAX_RATE,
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
  const masterConfig = useSimulationStore((s) => s.masterConfig);
  const updateParam = useSimulationStore((s) => s.updateParam);

  const model = useMemo(
    () => buildScheduleTabModel(params, currency, masterConfig),
    [params, currency, masterConfig]
  );

  return { active, model, updateParam };
}

export function useTablesTabModel() {
  const active = useSimulationStore((s) => s.activeTab === "tables");
  const params = useSimulationStore((s) => s.params);
  const summary = useSimulationStore((s) => s.simResult?.summary ?? null);
  const masterConfig = useSimulationStore((s) => s.masterConfig);
  const updateParam = useSimulationStore((s) => s.updateParam);
  const updatePartyCornerSeats = useSimulationStore((s) => s.updatePartyCornerSeats);

  const model = useMemo(
    () => (summary ? buildTablesTabModel(params, summary, masterConfig) : null),
    [params, summary, masterConfig]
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
  const masterConfig = useSimulationStore((s) => s.masterConfig);
  const updateParam = useSimulationStore((s) => s.updateParam);

  const model = useMemo(
    () => (summary ? buildCostsTabModel(params, summary, currency, masterConfig) : null),
    [params, summary, currency, masterConfig]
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
