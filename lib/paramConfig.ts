import { type SimulationParams, sanitizeParams } from "./simulation";

export type ConfigurableParamKey =
  | "OP_DAYS"
  | "OP_HOURS_PER_DAY"
  | "INGRESS"
  | "INGRESS_MARGIN"
  | "GROUP_SIZE"
  | "GROUP_SIZE_MARGIN"
  | "TTS"
  | "TTC"
  | "IDLE_TIME"
  | "EGRESS_MARGIN"
  | "INDV_EXP"
  | "INDV_EXP_MARGIN"
  | "ADDITIONAL_ORDERS"
  | "MAX_SITTING_CAPACITY"
  | "TWO_SEAT_TABLES"
  | "FOUR_SEAT_TABLES"
  | "PARTY_CORNER_SEATS"
  | "PARTY_BOOKINGS_PER_DAY"
  | "FRIEND_JOIN_PROB"
  | "FRIEND_WAIT_TIME"
  | "STAFF_COUNT"
  | "AVG_STAFF_SALARY"
  | "MONTHLY_RENT"
  | "ELECTRICITY_BILL"
  | "GAS_BILL"
  | "PROFIT_MARGIN"
  | "TAX_RATE";

export type ParamConfigGroup = "schedule" | "capacity" | "costs";

export interface ParamControlConfig {
  min: number;
  max: number;
  stepSizeUnit: number;
  stepSizeCoarse: number;
  stepSizeFine: number;
}

export type MasterParamConfig = Record<ConfigurableParamKey, ParamControlConfig>;

export interface ParamConfigMeta {
  key: ConfigurableParamKey;
  group: ParamConfigGroup;
  label: string;
  unitHint?: string;
  hardMin: number;
  hardMax: number;
  allowDecimal?: boolean;
  dynamicMaxNote?: string;
}

export const DEFAULT_MASTER_CONFIG: MasterParamConfig = {
  // Schedule
  OP_DAYS: { min: 1, max: 31, stepSizeUnit: 1, stepSizeCoarse: 5, stepSizeFine: 1 },
  OP_HOURS_PER_DAY: { min: 2, max: 18, stepSizeUnit: 1, stepSizeCoarse: 2, stepSizeFine: 1 },
  INGRESS: { min: 3, max: 30, stepSizeUnit: 1, stepSizeCoarse: 5, stepSizeFine: 1 },
  INGRESS_MARGIN: { min: 0, max: 29, stepSizeUnit: 1, stepSizeCoarse: 2, stepSizeFine: 1 },
  GROUP_SIZE: { min: 1, max: 14, stepSizeUnit: 1, stepSizeCoarse: 2, stepSizeFine: 1 },
  GROUP_SIZE_MARGIN: { min: 0, max: 13, stepSizeUnit: 1, stepSizeCoarse: 1, stepSizeFine: 1 },
  TTS: { min: 5, max: 45, stepSizeUnit: 1, stepSizeCoarse: 5, stepSizeFine: 1 },
  TTC: { min: 5, max: 60, stepSizeUnit: 1, stepSizeCoarse: 5, stepSizeFine: 1 },
  IDLE_TIME: { min: 0, max: 45, stepSizeUnit: 1, stepSizeCoarse: 5, stepSizeFine: 1 },
  EGRESS_MARGIN: { min: 0, max: 60, stepSizeUnit: 1, stepSizeCoarse: 5, stepSizeFine: 1 },
  INDV_EXP: { min: 50, max: 1500, stepSizeUnit: 10, stepSizeCoarse: 5, stepSizeFine: 1 },
  INDV_EXP_MARGIN: { min: 0, max: 1500, stepSizeUnit: 10, stepSizeCoarse: 5, stepSizeFine: 1 },
  ADDITIONAL_ORDERS: { min: 0, max: 30000, stepSizeUnit: 500, stepSizeCoarse: 5, stepSizeFine: 1 },

  // Capacity
  MAX_SITTING_CAPACITY: { min: 12, max: 120, stepSizeUnit: 1, stepSizeCoarse: 4, stepSizeFine: 1 },
  TWO_SEAT_TABLES: { min: 0, max: 15, stepSizeUnit: 1, stepSizeCoarse: 2, stepSizeFine: 1 },
  FOUR_SEAT_TABLES: { min: 0, max: 15, stepSizeUnit: 1, stepSizeCoarse: 2, stepSizeFine: 1 },
  PARTY_CORNER_SEATS: { min: 0, max: 30, stepSizeUnit: 1, stepSizeCoarse: 4, stepSizeFine: 2 },
  PARTY_BOOKINGS_PER_DAY: { min: 0, max: 6, stepSizeUnit: 1, stepSizeCoarse: 1, stepSizeFine: 1 },
  FRIEND_JOIN_PROB: { min: 0, max: 60, stepSizeUnit: 1, stepSizeCoarse: 5, stepSizeFine: 1 },
  FRIEND_WAIT_TIME: { min: 0, max: 45, stepSizeUnit: 1, stepSizeCoarse: 5, stepSizeFine: 1 },

  // Costs
  STAFF_COUNT: { min: 0, max: 40, stepSizeUnit: 1, stepSizeCoarse: 5, stepSizeFine: 1 },
  AVG_STAFF_SALARY: { min: 0, max: 100000, stepSizeUnit: 1000, stepSizeCoarse: 5, stepSizeFine: 1 },
  MONTHLY_RENT: { min: 0, max: 400000, stepSizeUnit: 2500, stepSizeCoarse: 4, stepSizeFine: 1 },
  ELECTRICITY_BILL: { min: 0, max: 120000, stepSizeUnit: 1000, stepSizeCoarse: 5, stepSizeFine: 1 },
  GAS_BILL: { min: 0, max: 100000, stepSizeUnit: 1000, stepSizeCoarse: 5, stepSizeFine: 1 },
  PROFIT_MARGIN: { min: 10, max: 90, stepSizeUnit: 1, stepSizeCoarse: 5, stepSizeFine: 1 },
  TAX_RATE: { min: 0, max: 35, stepSizeUnit: 0.5, stepSizeCoarse: 2, stepSizeFine: 1 },
};

export const PARAM_CONFIG_META: ParamConfigMeta[] = [
  // Schedule
  { key: "OP_DAYS", group: "schedule", label: "Operating Days", unitHint: "days/mo", hardMin: 1, hardMax: 31 },
  { key: "OP_HOURS_PER_DAY", group: "schedule", label: "Operating Hours", unitHint: "hrs/day", hardMin: 1, hardMax: 24 },
  { key: "INGRESS", group: "schedule", label: "Arrival Interval (Base)", unitHint: "min", hardMin: 1, hardMax: 120 },
  {
    key: "INGRESS_MARGIN",
    group: "schedule",
    label: "Arrival Interval (±)",
    unitHint: "min",
    hardMin: 0,
    hardMax: 119,
    dynamicMaxNote: "Capped at Base − 1 at runtime",
  },
  { key: "GROUP_SIZE", group: "schedule", label: "Group Size (Base)", unitHint: "guests", hardMin: 1, hardMax: 30 },
  {
    key: "GROUP_SIZE_MARGIN",
    group: "schedule",
    label: "Group Size (±)",
    unitHint: "guests",
    hardMin: 0,
    hardMax: 29,
    dynamicMaxNote: "Capped at Base − 1 at runtime",
  },
  { key: "TTS", group: "schedule", label: "Serve (TTS)", unitHint: "min", hardMin: 1, hardMax: 120 },
  { key: "TTC", group: "schedule", label: "Consume (TTC)", unitHint: "min", hardMin: 1, hardMax: 180 },
  { key: "IDLE_TIME", group: "schedule", label: "Gossip & Bill", unitHint: "min", hardMin: 0, hardMax: 120 },
  {
    key: "EGRESS_MARGIN",
    group: "schedule",
    label: "Egress ± Variance",
    unitHint: "min",
    hardMin: 0,
    hardMax: 180,
    dynamicMaxNote: "Capped at Egress − 1 at runtime",
  },
  { key: "INDV_EXP", group: "schedule", label: "Individual Spend (Base)", unitHint: "currency", hardMin: 1, hardMax: 50000 },
  {
    key: "INDV_EXP_MARGIN",
    group: "schedule",
    label: "Individual Spend (±)",
    unitHint: "currency",
    hardMin: 0,
    hardMax: 50000,
    dynamicMaxNote: "Capped at Base spend at runtime",
  },
  { key: "ADDITIONAL_ORDERS", group: "schedule", label: "Add'l Orders", unitHint: "currency/day", hardMin: 0, hardMax: 500000 },

  // Capacity
  { key: "MAX_SITTING_CAPACITY", group: "capacity", label: "Max Seating Capacity (Classic)", unitHint: "seats", hardMin: 4, hardMax: 500 },
  { key: "TWO_SEAT_TABLES", group: "capacity", label: "2-Seater Tables", unitHint: "tables", hardMin: 0, hardMax: 40 },
  { key: "FOUR_SEAT_TABLES", group: "capacity", label: "4-Seater Tables", unitHint: "tables", hardMin: 0, hardMax: 40 },
  {
    key: "PARTY_CORNER_SEATS",
    group: "capacity",
    label: "Party Corner (10+)",
    unitHint: "seats",
    hardMin: 0,
    hardMax: 100,
    dynamicMaxNote: "Snaps to 0 (Off) or ≥ 10 seats",
  },
  { key: "PARTY_BOOKINGS_PER_DAY", group: "capacity", label: "Booked Parties", unitHint: "parties/day", hardMin: 0, hardMax: 20 },
  { key: "FRIEND_JOIN_PROB", group: "capacity", label: "Friend Chance", unitHint: "%", hardMin: 0, hardMax: 100 },
  { key: "FRIEND_WAIT_TIME", group: "capacity", label: "Extra Wait", unitHint: "min", hardMin: 0, hardMax: 120 },

  // Costs
  { key: "STAFF_COUNT", group: "costs", label: "Number of Staff", unitHint: "staff", hardMin: 0, hardMax: 200 },
  { key: "AVG_STAFF_SALARY", group: "costs", label: "Avg Monthly Salary", unitHint: "currency/mo", hardMin: 0, hardMax: 1000000 },
  { key: "MONTHLY_RENT", group: "costs", label: "Monthly Rent", unitHint: "currency/mo", hardMin: 0, hardMax: 5000000 },
  { key: "ELECTRICITY_BILL", group: "costs", label: "Electricity", unitHint: "currency/mo", hardMin: 0, hardMax: 1000000 },
  { key: "GAS_BILL", group: "costs", label: "Cooking Gas", unitHint: "currency/mo", hardMin: 0, hardMax: 1000000 },
  { key: "PROFIT_MARGIN", group: "costs", label: "Avg Profit Margin", unitHint: "%", hardMin: 1, hardMax: 99 },
  {
    key: "TAX_RATE",
    group: "costs",
    label: "Taxes (% of Gross Sales)",
    unitHint: "%",
    hardMin: 0,
    hardMax: 60,
    allowDecimal: true,
  },
];

export const PARAM_CONFIG_META_MAP: Record<ConfigurableParamKey, ParamConfigMeta> =
  Object.fromEntries(PARAM_CONFIG_META.map((m) => [m.key, m])) as Record<
    ConfigurableParamKey,
    ParamConfigMeta
  >;

export const CONFIGURABLE_PARAM_KEYS: ConfigurableParamKey[] = PARAM_CONFIG_META.map((m) => m.key);

export function cloneMasterConfig(config: MasterParamConfig = DEFAULT_MASTER_CONFIG): MasterParamConfig {
  const out = {} as MasterParamConfig;
  for (const key of CONFIGURABLE_PARAM_KEYS) {
    out[key] = { ...config[key] };
  }
  return out;
}

export function sanitizeMasterConfig(
  raw: Partial<Record<ConfigurableParamKey, Partial<ParamControlConfig>>> | null | undefined
): MasterParamConfig {
  const result = cloneMasterConfig(DEFAULT_MASTER_CONFIG);
  if (!raw || typeof raw !== "object") return result;

  for (const meta of PARAM_CONFIG_META) {
    const entry = raw[meta.key];
    if (!entry || typeof entry !== "object") continue;
    const def = DEFAULT_MASTER_CONFIG[meta.key];

    const rawMin = Number(entry.min);
    const rawMax = Number(entry.max);
    const rawUnit = Number(entry.stepSizeUnit);
    const rawCoarse = Number(entry.stepSizeCoarse);
    const rawFine = Number(entry.stepSizeFine);

    const normalizeBound = (n: number) => (meta.allowDecimal ? n : Math.round(n));

    let min = Number.isFinite(rawMin)
      ? Math.max(meta.hardMin, Math.min(meta.hardMax, normalizeBound(rawMin)))
      : def.min;
    let max = Number.isFinite(rawMax)
      ? Math.max(meta.hardMin, Math.min(meta.hardMax, normalizeBound(rawMax)))
      : def.max;

    if (min >= max) {
      min = def.min;
      max = def.max;
    }

    const stepSizeUnit =
      Number.isFinite(rawUnit) && rawUnit > 0
        ? meta.allowDecimal
          ? Math.max(0.1, rawUnit)
          : Math.max(1, Math.round(rawUnit))
        : def.stepSizeUnit;

    const stepSizeCoarse =
      Number.isFinite(rawCoarse) && rawCoarse >= 1 ? Math.round(rawCoarse) : def.stepSizeCoarse;

    const stepSizeFine =
      Number.isFinite(rawFine) && rawFine >= 1 ? Math.round(rawFine) : def.stepSizeFine;

    result[meta.key] = { min, max, stepSizeUnit, stepSizeCoarse, stepSizeFine };
  }

  return result;
}

export function clampParamsToMasterConfig(
  params: SimulationParams,
  masterConfig: MasterParamConfig
): { params: SimulationParams; changedKeys: ConfigurableParamKey[] } {
  const next: Record<string, unknown> = { ...params };
  const changedKeys: ConfigurableParamKey[] = [];

  for (const key of CONFIGURABLE_PARAM_KEYS) {
    const cfg = masterConfig[key];
    const current = params[key];
    const clamped = Math.max(cfg.min, Math.min(cfg.max, current));
    if (clamped !== current) {
      next[key] = clamped;
      changedKeys.push(key);
    }
  }

  return {
    params: sanitizeParams(next as Partial<SimulationParams>),
    changedKeys,
  };
}
