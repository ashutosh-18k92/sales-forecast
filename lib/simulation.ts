/**
 * Restaurant Sales Forecast — Core Simulation Engine (TypeScript ES Module)
 *
 * Includes:
 * 1. Verbatim `index.js` Classic Seat-Pool engine (`capacity_distribution`)
 * 2. Realistic Discrete-Table engine (`capacity_distribution_tables`):
 *    - 2-Seater tables, 4-Seater tables, and dedicated advance-booked Party Corner (10+)
 *    - Minimum-waste mixed table joining for groups < 10
 *    - Exclusive table occupancy & locked spare seats
 *    - Probabilistic friend reunions with extra wait time
 * 3. Operational Costs & Profit Margin P&L (`computeFinancialSummary`)
 */

export type CurrencyCode = "INR" | "USD" | "EUR" | "GBP" | "JPY" | "AUD" | "CAD" | "AED";
export type SeatingMode = "tables" | "classic";

export interface CurrencyConfig {
  code: CurrencyCode;
  locale: string;
  symbol: string;
  badgeSymbol: string;
  name: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
  INR: { code: "INR", locale: "en-IN", symbol: "₹", badgeSymbol: "₹", name: "Rupee" },
  USD: { code: "USD", locale: "en-US", symbol: "$", badgeSymbol: "$", name: "US Dollar" },
  EUR: { code: "EUR", locale: "en-IE", symbol: "€", badgeSymbol: "€", name: "Euro" },
  GBP: { code: "GBP", locale: "en-GB", symbol: "£", badgeSymbol: "£", name: "Pound" },
  JPY: { code: "JPY", locale: "ja-JP", symbol: "¥", badgeSymbol: "¥", name: "Yen" },
  AUD: { code: "AUD", locale: "en-AU", symbol: "A$", badgeSymbol: "A$", name: "Aus Dollar" },
  CAD: { code: "CAD", locale: "en-CA", symbol: "CA$", badgeSymbol: "CA$", name: "Can Dollar" },
  AED: { code: "AED", locale: "en-AE", symbol: "AED", badgeSymbol: "د.إ", name: "Dirham" },
};

export interface SimulationParams {
  OP_DAYS: number;
  OP_HOURS_PER_DAY: number;
  INGRESS: number;
  INGRESS_MARGIN: number;
  MAX_SITTING_CAPACITY: number;
  MISC_MARGIN: number;
  ADDITIONAL_ORDERS: number;
  GROUP_SIZE: number;
  GROUP_SIZE_MARGIN: number;
  TTS: number;
  TTC: number;
  IDLE_TIME: number;
  EGRESS: number;
  EGRESS_MARGIN: number;
  INDV_EXP: number;
  INDV_EXP_MARGIN: number;
  // Operational Costs & Serving Profit Margin
  STAFF_COUNT: number;
  AVG_STAFF_SALARY: number;
  MONTHLY_RENT: number;
  ELECTRICITY_BILL: number;
  GAS_BILL: number;
  TAX_RATE: number;
  PROFIT_MARGIN: number;
  // Realistic Table Seating Rules
  SEATING_MODE: SeatingMode;
  TWO_SEAT_TABLES: number;
  FOUR_SEAT_TABLES: number;
  PARTY_CORNER_SEATS: number;
  PARTY_BOOKINGS_PER_DAY: number;
  ALLOW_TABLE_JOINING: boolean;
  FRIEND_JOIN_PROB: number;
  FRIEND_WAIT_TIME: number;
}

export const DEFAULT_PARAMS: SimulationParams = Object.freeze({
  OP_DAYS: 25,
  OP_HOURS_PER_DAY: 10,
  INGRESS: 10,
  INGRESS_MARGIN: 2,
  MAX_SITTING_CAPACITY: 60,
  MISC_MARGIN: 5,
  ADDITIONAL_ORDERS: 5000,
  GROUP_SIZE: 6,
  GROUP_SIZE_MARGIN: 2,
  TTS: 20,
  TTC: 20,
  IDLE_TIME: 15,
  EGRESS: 55,
  EGRESS_MARGIN: 10,
  INDV_EXP: 150,
  INDV_EXP_MARGIN: 50,
  STAFF_COUNT: 8,
  AVG_STAFF_SALARY: 18000,
  MONTHLY_RENT: 85000,
  ELECTRICITY_BILL: 22000,
  GAS_BILL: 16000,
  TAX_RATE: 5,
  PROFIT_MARGIN: 55,
  SEATING_MODE: "tables",
  TWO_SEAT_TABLES: 5,
  FOUR_SEAT_TABLES: 5,
  PARTY_CORNER_SEATS: 12,
  PARTY_BOOKINGS_PER_DAY: 2,
  ALLOW_TABLE_JOINING: true,
  FRIEND_JOIN_PROB: 20,
  FRIEND_WAIT_TIME: 15,
});

export interface PresetConfig {
  id: "default" | "dense" | "sparse";
  name: string;
  shortName: string;
  description: string;
  params: SimulationParams;
}

export const PRESETS: Record<PresetConfig["id"], PresetConfig> = {
  default: {
    id: "default",
    name: "Original (index.js)",
    shortName: "Original",
    description: "25 days · 10 hrs · Groups of 6±2 · ₹150±50",
    params: { ...DEFAULT_PARAMS },
  },
  dense: {
    id: "dense",
    name: "Dense Cafe (dense_frequency.js)",
    shortName: "Dense Cafe",
    description: "7 days · 10 hrs · Groups of 3±2 · ₹350±80",
    params: {
      ...DEFAULT_PARAMS,
      OP_DAYS: 7,
      OP_HOURS_PER_DAY: 10,
      INGRESS: 15,
      INGRESS_MARGIN: 2,
      MAX_SITTING_CAPACITY: 60,
      GROUP_SIZE: 3,
      GROUP_SIZE_MARGIN: 2,
      TTS: 20,
      TTC: 15,
      IDLE_TIME: 12,
      EGRESS: 47,
      EGRESS_MARGIN: 10,
      INDV_EXP: 350,
      INDV_EXP_MARGIN: 80,
    },
  },
  sparse: {
    id: "sparse",
    name: "Evening Lounge (sparse_frequency.js)",
    shortName: "Evening Lounge",
    description: "7 days · 5 hrs · Groups of 3±2 · ₹350±80",
    params: {
      ...DEFAULT_PARAMS,
      OP_DAYS: 7,
      OP_HOURS_PER_DAY: 5,
      INGRESS: 10,
      INGRESS_MARGIN: 2,
      MAX_SITTING_CAPACITY: 60,
      GROUP_SIZE: 3,
      GROUP_SIZE_MARGIN: 2,
      TTS: 20,
      TTC: 15,
      IDLE_TIME: 12,
      EGRESS: 47,
      EGRESS_MARGIN: 10,
      INDV_EXP: 350,
      INDV_EXP_MARGIN: 80,
    },
  },
};

export interface DistEntry {
  time: number;
  gs: number;
  isIngress: boolean;
  ingressSize: number;
  isEgress: boolean;
  egressSize: number;
  capacity: number;
  physicalFreeSeats?: number;
  blockedSeats?: number;
  note?: string;
}

export interface LedgerRow extends DistEntry {
  unit_expense: number;
  group_expense: number;
}

export interface RejectedArrival {
  time: number;
  groupSize: number;
  availableSeats: number;
  reason?: string;
}

export interface TableDef {
  index: number;
  type: "two" | "four" | "party";
  seats: number;
  label: string;
}

export interface AdvanceBooking {
  arriveTime: number;
  leaveTime: number;
  reserveWindowStart: number;
  size: number;
  seated: boolean;
}

export interface PartyArrivalChunk {
  time: number;
  size: number;
  isFriendJoin: boolean;
}

export interface PartyEvent {
  id: number;
  tableIndices: number[];
  totalSeats: number;
  seatedCount: number;
  initialSize: number;
  arriveTime: number;
  leaveTime: number;
  isPartyCorner: boolean;
  isAdvanceBooking: boolean;
  friendJoined: boolean;
  friendJoinTime: number | null;
  friendCount: number;
  extraWait: number;
  arrivals: PartyArrivalChunk[];
}

export interface VisualParty extends PartyEvent {
  serveEnd: number;
  consumeEnd: number;
  unitExpense: number;
  groupExpense: number;
}

export interface VisualGroup {
  id: number;
  arriveTime: number;
  serveEnd: number;
  consumeEnd: number;
  leaveTime: number;
  size: number;
  unitExpense: number;
  groupExpense: number;
}

export interface TableStats {
  twoSeatTables: number;
  fourSeatTables: number;
  partyCornerSeats: number;
  numTables: number;
  totalPhysicalSeats: number;
  friendJoinsCount: number;
  joinedTablePartiesCount: number;
  partyCornerEventsCount: number;
}

export interface DayResult {
  dayNumber: number;
  seatingMode: SeatingMode;
  opsMinutes: number;
  avg_ingress: number;
  avg_egress: number;
  capacity: number;
  sales: number;
  additional_orders: number;
  misc: number;
  projected_sales: number;
  csv: (string | number | boolean)[][];
  rows: LedgerRow[];
  visualGroups: VisualGroup[];
  visualParties: VisualParty[];
  advanceBookings: AdvanceBooking[];
  tableDefs: TableDef[] | null;
  tableStats: TableStats | null;
  rejectedArrivals: RejectedArrival[];
  capacityTimeline: number[];
  blockedSeatsTimeline: number[];
  revenueTimeline: number[];
  guestsServed: number;
  groupsSeated: number;
  groupsRejected: number;
  guestsRejected: number;
  avgBlockedSeats: number;
  avgTicketPerPerson: number;
  avgTicketPerGroup: number;
  avgOccupancyPct: number;
  peakOccupancyPct: number;
}

export interface FinancialSummary {
  monthlyPayroll: number;
  monthlyRent: number;
  electricityBill: number;
  gasBill: number;
  fixedOpEx: number;
  monthlyTaxes: number;
  totalOperationalCost: number;
  grossProfit: number;
  estimatedMonthlyEarnings: number;
  estimatedDailyEarnings: number;
  netMarginPct: number;
  breakEvenSales: number | null;
}

export interface SimulationSummary extends FinancialSummary {
  monthlyGrossSales: number;
  totalDiningSales: number;
  avgDailySales: number;
  avgTicketPerPerson: number;
  avgTicketPerGroup: number;
  totalFriendJoins: number;
  totalJoinedTableParties: number;
  totalPartyCornerEvents: number;
  avgBlockedSeatsMonthly: number;
  bestDay: DayResult | null;
  worstDay: DayResult | null;
  totalGuestsServed: number;
  totalGroupsSeated: number;
  totalGroupsRejected: number;
  totalGuestsRejected: number;
}

export interface SimulationResult {
  params: SimulationParams;
  days: DayResult[];
  summary: SimulationSummary;
}

export interface SavedScenario {
  name: string;
  savedAt: number;
  currency: CurrencyCode;
  params: SimulationParams;
  monthlySales: number;
  monthlyEarnings: number;
}

function randomInt(lower: number, upper: number): number {
  const min = Math.ceil(Math.min(lower, upper));
  const max = Math.floor(Math.max(lower, upper));
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function sanitizeParams(raw: Partial<SimulationParams>): SimulationParams {
  const merged: Record<string, unknown> = { ...DEFAULT_PARAMS, ...raw };
  const nonNumeric = new Set(["SEATING_MODE", "ALLOW_TABLE_JOINING"]);

  for (const k of Object.keys(DEFAULT_PARAMS)) {
    if (nonNumeric.has(k)) continue;
    const n = Number(merged[k]);
    merged[k] = Number.isFinite(n) ? n : DEFAULT_PARAMS[k as keyof SimulationParams];
  }

  const p = merged as unknown as SimulationParams;
  p.SEATING_MODE = raw.SEATING_MODE === "classic" ? "classic" : "tables";
  p.ALLOW_TABLE_JOINING =
    raw.ALLOW_TABLE_JOINING === undefined ? DEFAULT_PARAMS.ALLOW_TABLE_JOINING : Boolean(raw.ALLOW_TABLE_JOINING);
  p.OP_DAYS = Math.max(1, Math.min(31, Math.round(p.OP_DAYS)));
  p.OP_HOURS_PER_DAY = Math.max(1, Math.min(24, Math.round(p.OP_HOURS_PER_DAY)));
  p.INGRESS = Math.max(1, Math.round(p.INGRESS));
  p.INGRESS_MARGIN = Math.max(0, Math.min(p.INGRESS - 1, Math.round(p.INGRESS_MARGIN)));
  p.MAX_SITTING_CAPACITY = Math.max(4, Math.min(500, Math.round(p.MAX_SITTING_CAPACITY)));
  p.MISC_MARGIN = Math.max(0, Math.min(100, Number(p.MISC_MARGIN)));
  p.ADDITIONAL_ORDERS = Math.max(0, Math.round(p.ADDITIONAL_ORDERS));
  p.GROUP_SIZE = Math.max(1, Math.round(p.GROUP_SIZE));
  p.GROUP_SIZE_MARGIN = Math.max(0, Math.min(p.GROUP_SIZE - 1, Math.round(p.GROUP_SIZE_MARGIN)));
  p.TTS = Math.max(1, Math.round(p.TTS));
  p.TTC = Math.max(1, Math.round(p.TTC));
  p.IDLE_TIME = Math.max(0, Math.round(p.IDLE_TIME));
  p.EGRESS = p.TTS + p.TTC + p.IDLE_TIME;
  p.EGRESS_MARGIN = Math.max(0, Math.min(p.EGRESS - 1, Math.round(p.EGRESS_MARGIN)));
  p.INDV_EXP = Math.max(0, Math.round(p.INDV_EXP));
  p.INDV_EXP_MARGIN = Math.max(0, Math.min(p.INDV_EXP, Math.round(p.INDV_EXP_MARGIN)));
  p.STAFF_COUNT = Math.max(0, Math.min(200, Math.round(p.STAFF_COUNT)));
  p.AVG_STAFF_SALARY = Math.max(0, Math.round(p.AVG_STAFF_SALARY));
  p.MONTHLY_RENT = Math.max(0, Math.round(p.MONTHLY_RENT));
  p.ELECTRICITY_BILL = Math.max(0, Math.round(p.ELECTRICITY_BILL));
  p.GAS_BILL = Math.max(0, Math.round(p.GAS_BILL));
  p.TAX_RATE = Math.max(0, Math.min(60, Number(p.TAX_RATE)));
  p.PROFIT_MARGIN = Math.max(1, Math.min(99, Number(p.PROFIT_MARGIN)));
  p.TWO_SEAT_TABLES = Math.max(0, Math.min(40, Math.round(p.TWO_SEAT_TABLES)));
  p.FOUR_SEAT_TABLES = Math.max(0, Math.min(40, Math.round(p.FOUR_SEAT_TABLES)));
  p.PARTY_CORNER_SEATS = Math.max(0, Math.min(100, Math.round(p.PARTY_CORNER_SEATS)));
  if (p.TWO_SEAT_TABLES === 0 && p.FOUR_SEAT_TABLES === 0 && p.PARTY_CORNER_SEATS < 10) {
    p.FOUR_SEAT_TABLES = 1;
  }
  p.PARTY_BOOKINGS_PER_DAY = Math.max(0, Math.min(20, Math.round(p.PARTY_BOOKINGS_PER_DAY)));
  p.FRIEND_JOIN_PROB = Math.max(0, Math.min(100, Math.round(p.FRIEND_JOIN_PROB)));
  p.FRIEND_WAIT_TIME = Math.max(0, Math.min(120, Math.round(p.FRIEND_WAIT_TIME)));
  return p;
}

const avgGroupSize = (p: SimulationParams) => p.GROUP_SIZE + randomInt(-p.GROUP_SIZE_MARGIN, p.GROUP_SIZE_MARGIN);
const avgIngress = (p: SimulationParams) => p.INGRESS + randomInt(-p.INGRESS_MARGIN, p.INGRESS_MARGIN);
const avgEgress = (p: SimulationParams) => p.EGRESS + randomInt(-p.EGRESS_MARGIN, p.EGRESS_MARGIN);
const avgUnitExpense = (p: SimulationParams) => p.INDV_EXP + randomInt(-p.INDV_EXP_MARGIN, p.INDV_EXP_MARGIN);

/**
 * Verbatim capacity_distribution(avg_ingress, avg_egress) from sales-forecast/index.js.
 */
export function capacity_distribution(avg_ingress: number, avg_egress: number, params: SimulationParams) {
  const dist = new Map<number, DistEntry>();
  let curr_capacity = params.MAX_SITTING_CAPACITY;
  let i = 0;
  const totalMinutes = params.OP_HOURS_PER_DAY * 60;
  const rejectedArrivals: RejectedArrival[] = [];
  const capacityTimeline: number[] = new Array(totalMinutes + 1);

  while (i <= totalMinutes) {
    const avg_group_size = avgGroupSize(params);
    let isIngress = false;
    let isEgress = false;
    let ingressSize = 0;
    let egressSize = 0;

    if (i % avg_ingress === 0) {
      if (curr_capacity < avg_group_size) {
        ingressSize = 0;
        isIngress = false;
        rejectedArrivals.push({
          time: i,
          groupSize: avg_group_size,
          availableSeats: curr_capacity,
        });
      } else {
        curr_capacity = curr_capacity - avg_group_size;
        ingressSize = avg_group_size;
        isIngress = true;
      }
    }

    if ((i - avg_egress) % avg_ingress === 0) {
      const egress_group = dist.get(i - avg_egress);
      if (egress_group) {
        egressSize = -egress_group.gs;
        curr_capacity = curr_capacity - egressSize;
        isEgress = true;
      }
    }

    if (isEgress || isIngress) {
      dist.set(i, {
        time: i,
        gs: avg_group_size,
        isIngress,
        ingressSize,
        isEgress,
        egressSize,
        capacity: curr_capacity,
      });
    }

    capacityTimeline[i] = curr_capacity;
    i = i + 1;
  }

  return { dist, rejectedArrivals, capacityTimeline };
}

/**
 * Realistic discrete-table seating model with 2-seaters, 4-seaters, Party Corner (10+),
 * mixed table joining for groups < 10, and probabilistic friend reunions (+wait).
 */
export function capacity_distribution_tables(avg_ingress: number, avg_egress: number, params: SimulationParams) {
  const n2 = params.TWO_SEAT_TABLES;
  const n4 = params.FOUR_SEAT_TABLES;
  const partyCap = params.PARTY_CORNER_SEATS >= 10 ? params.PARTY_CORNER_SEATS : 0;
  const hasPartyCorner = partyCap >= 10;

  const tableDefs: TableDef[] = [];
  for (let k = 0; k < n2; k++) {
    tableDefs.push({ index: tableDefs.length, type: "two", seats: 2, label: `2T-${k + 1}` });
  }
  for (let k = 0; k < n4; k++) {
    tableDefs.push({ index: tableDefs.length, type: "four", seats: 4, label: `4T-${k + 1}` });
  }
  const partyTableIndex = hasPartyCorner ? tableDefs.length : -1;
  if (hasPartyCorner) {
    tableDefs.push({ index: partyTableIndex, type: "party", seats: partyCap, label: "Party Corner" });
  }

  const totalPhysicalSeats = tableDefs.reduce((s, t) => s + t.seats, 0);
  const totalMinutes = params.OP_HOURS_PER_DAY * 60;

  const advanceBookings: AdvanceBooking[] = [];
  const partyStayDuration = avg_egress + 15;
  if (hasPartyCorner && params.PARTY_BOOKINGS_PER_DAY > 0 && totalMinutes >= 60) {
    const slotSpan = totalMinutes / params.PARTY_BOOKINGS_PER_DAY;
    let lastEnd = -15;
    for (let b = 0; b < params.PARTY_BOOKINGS_PER_DAY; b++) {
      const idealMin = Math.round(b * slotSpan + Math.min(25, slotSpan * 0.25));
      const jitter = randomInt(-8, 8);
      const startMin = Math.max(lastEnd + 20, Math.min(totalMinutes - 30, Math.max(15, idealMin + jitter)));
      if (startMin > totalMinutes - 20) break;
      const size = randomInt(10, partyCap);
      advanceBookings.push({
        arriveTime: startMin,
        leaveTime: startMin + partyStayDuration,
        reserveWindowStart: Math.max(0, startMin - 20),
        size,
        seated: false,
      });
      lastEnd = startMin + partyStayDuration;
    }
  }

  const tableOwner: (number | null)[] = new Array(tableDefs.length).fill(null);
  const activeParties = new Map<number, PartyEvent>();
  const partyEvents: PartyEvent[] = [];
  const dist = new Map<number, DistEntry>();
  const rejectedArrivals: RejectedArrival[] = [];
  const capacityTimeline: number[] = new Array(totalMinutes + 1);
  const blockedSeatsTimeline: number[] = new Array(totalMinutes + 1);

  let nextPartyId = 1;
  let friendJoinsCount = 0;
  let joinedTablePartiesCount = 0;
  let partyCornerEventsCount = 0;

  const getFreeByType = (type: TableDef["type"]) => {
    const res: number[] = [];
    for (const td of tableDefs) {
      if (td.type === type && tableOwner[td.index] === null) res.push(td.index);
    }
    return res;
  };

  const pickContiguous = (arr: number[], count: number): number[] => {
    if (count <= 0) return [];
    if (count === 1) return [arr[0]];
    for (let idx = 0; idx <= arr.length - count; idx++) {
      let ok = true;
      for (let j = 1; j < count; j++) {
        if (arr[idx + j] !== arr[idx] + j) {
          ok = false;
          break;
        }
      }
      if (ok) return arr.slice(idx, idx + count);
    }
    return arr.slice(0, count);
  };

  const allocateRegularTables = (groupSize: number): number[] | null => {
    const free2 = getFreeByType("two");
    const free4 = getFreeByType("four");

    if (groupSize <= 2) {
      if (free2.length > 0) return [free2[0]];
      if (free4.length > 0) return [free4[0]];
      return null;
    }
    if (groupSize <= 4) {
      if (free4.length > 0) return [free4[0]];
      if (params.ALLOW_TABLE_JOINING && free2.length >= 2) {
        return pickContiguous(free2, 2);
      }
      return null;
    }

    if (!params.ALLOW_TABLE_JOINING) return null;

    let best: { c4: number; c2: number; waste: number; count: number } | null = null;
    for (let c4 = 0; c4 <= free4.length; c4++) {
      const rem = Math.max(0, groupSize - c4 * 4);
      const c2 = Math.ceil(rem / 2);
      if (c2 > free2.length) continue;
      const cap = c4 * 4 + c2 * 2;
      if (cap < groupSize) continue;
      const waste = cap - groupSize;
      const count = c4 + c2;
      if (!best || waste < best.waste || (waste === best.waste && count < best.count)) {
        best = { c4, c2, waste, count };
      }
    }
    if (!best) return null;
    return [...pickContiguous(free4, best.c4), ...pickContiguous(free2, best.c2)];
  };

  const isPartyCornerReservedNear = (minute: number, duration: number) => {
    for (const bk of advanceBookings) {
      if (!bk.seated && minute + duration > bk.reserveWindowStart && minute <= bk.leaveTime) {
        return true;
      }
    }
    return false;
  };

  const countOccupiedSeats = () => {
    let s = 0;
    for (const p of activeParties.values()) s += p.seatedCount;
    return s;
  };

  const countBlockedSeats = () => {
    let b = 0;
    for (const p of activeParties.values()) b += p.totalSeats - p.seatedCount;
    return b;
  };

  const countFreeBookableSeats = () => {
    let f = 0;
    for (const td of tableDefs) {
      if (tableOwner[td.index] === null) f += td.seats;
    }
    return f;
  };

  for (let i = 0; i <= totalMinutes; i++) {
    let isIngress = false;
    let isEgress = false;
    let ingressSize = 0;
    let egressSize = 0;
    const notes: string[] = [];

    for (const [pid, party] of activeParties.entries()) {
      if (party.leaveTime === i) {
        for (const ti of party.tableIndices) {
          tableOwner[ti] = null;
        }
        egressSize -= party.seatedCount;
        isEgress = true;
        activeParties.delete(pid);
      }
    }

    if (hasPartyCorner) {
      for (const bk of advanceBookings) {
        if (!bk.seated && bk.arriveTime === i && tableOwner[partyTableIndex] === null) {
          bk.seated = true;
          const pid = nextPartyId++;
          const party: PartyEvent = {
            id: pid,
            tableIndices: [partyTableIndex],
            totalSeats: partyCap,
            seatedCount: bk.size,
            initialSize: bk.size,
            arriveTime: i,
            leaveTime: bk.leaveTime,
            isPartyCorner: true,
            isAdvanceBooking: true,
            friendJoined: false,
            friendJoinTime: null,
            friendCount: 0,
            extraWait: 0,
            arrivals: [{ time: i, size: bk.size, isFriendJoin: false }],
          };
          tableOwner[partyTableIndex] = pid;
          activeParties.set(pid, party);
          partyEvents.push(party);
          partyCornerEventsCount++;

          ingressSize += bk.size;
          isIngress = true;
          const locked = partyCap - bk.size;
          notes.push(`Booked Party (${bk.size}/${partyCap}${locked > 0 ? `, ${locked} locked` : ""})`);
        }
      }
    }

    const avg_group_size = avgGroupSize(params);
    if (i % avg_ingress === 0) {
      let seated = false;

      if (avg_group_size >= 10) {
        if (
          hasPartyCorner &&
          avg_group_size <= partyCap &&
          tableOwner[partyTableIndex] === null &&
          !isPartyCornerReservedNear(i, avg_egress)
        ) {
          const pid = nextPartyId++;
          const party: PartyEvent = {
            id: pid,
            tableIndices: [partyTableIndex],
            totalSeats: partyCap,
            seatedCount: avg_group_size,
            initialSize: avg_group_size,
            arriveTime: i,
            leaveTime: i + avg_egress,
            isPartyCorner: true,
            isAdvanceBooking: false,
            friendJoined: false,
            friendJoinTime: null,
            friendCount: 0,
            extraWait: 0,
            arrivals: [{ time: i, size: avg_group_size, isFriendJoin: false }],
          };
          tableOwner[partyTableIndex] = pid;
          activeParties.set(pid, party);
          partyEvents.push(party);
          partyCornerEventsCount++;
          ingressSize += avg_group_size;
          isIngress = true;
          seated = true;
          notes.push(`Party Corner (${avg_group_size}/${partyCap})`);
        } else {
          rejectedArrivals.push({
            time: i,
            groupSize: avg_group_size,
            availableSeats: totalPhysicalSeats - countOccupiedSeats(),
            reason: !hasPartyCorner
              ? "No Party Corner for 10+ group"
              : avg_group_size > partyCap
                ? `Exceeds Party Corner (${partyCap})`
                : "Party Corner occupied/reserved",
          });
        }
      } else {
        if (params.FRIEND_JOIN_PROB > 0) {
          const eligibleHosts: PartyEvent[] = [];
          for (const party of activeParties.values()) {
            if (party.isPartyCorner) continue;
            const spare = party.totalSeats - party.seatedCount;
            const elapsed = i - party.arriveTime;
            if (
              !party.friendJoined &&
              spare >= avg_group_size &&
              elapsed > 0 &&
              elapsed <= Math.max(params.FRIEND_WAIT_TIME + 12, Math.floor(avg_egress * 0.55))
            ) {
              eligibleHosts.push(party);
            }
          }
          if (eligibleHosts.length > 0 && Math.random() * 100 < params.FRIEND_JOIN_PROB) {
            eligibleHosts.sort((a, b) => a.totalSeats - a.seatedCount - (b.totalSeats - b.seatedCount));
            const host = eligibleHosts[0];
            host.seatedCount += avg_group_size;
            host.friendJoined = true;
            host.friendJoinTime = i;
            host.friendCount = avg_group_size;
            host.extraWait = params.FRIEND_WAIT_TIME;
            host.leaveTime = Math.max(host.leaveTime + params.FRIEND_WAIT_TIME, i + avg_egress);
            host.arrivals.push({ time: i, size: avg_group_size, isFriendJoin: true });

            ingressSize += avg_group_size;
            isIngress = true;
            seated = true;
            friendJoinsCount++;
            const hostLabel = tableDefs[host.tableIndices[0]].label;
            notes.push(`Friends joined ${hostLabel} (+${params.FRIEND_WAIT_TIME}m)`);
          }
        }

        if (!seated) {
          const chosenTables = allocateRegularTables(avg_group_size);
          if (chosenTables && chosenTables.length > 0) {
            const pid = nextPartyId++;
            const claimedCap = chosenTables.reduce((s, ti) => s + tableDefs[ti].seats, 0);
            const party: PartyEvent = {
              id: pid,
              tableIndices: chosenTables,
              totalSeats: claimedCap,
              seatedCount: avg_group_size,
              initialSize: avg_group_size,
              arriveTime: i,
              leaveTime: i + avg_egress,
              isPartyCorner: false,
              isAdvanceBooking: false,
              friendJoined: false,
              friendJoinTime: null,
              friendCount: 0,
              extraWait: 0,
              arrivals: [{ time: i, size: avg_group_size, isFriendJoin: false }],
            };
            for (const ti of chosenTables) tableOwner[ti] = pid;
            activeParties.set(pid, party);
            partyEvents.push(party);

            if (chosenTables.length > 1) {
              joinedTablePartiesCount++;
              const locked = claimedCap - avg_group_size;
              const labels = chosenTables.map((ti) => tableDefs[ti].label).join("+");
              notes.push(`Joined ${labels}${locked > 0 ? ` (${locked} locked)` : ""}`);
            } else {
              const locked = claimedCap - avg_group_size;
              const lbl = tableDefs[chosenTables[0]].label;
              if (locked > 0) notes.push(`${lbl} (${locked} locked)`);
            }

            ingressSize += avg_group_size;
            isIngress = true;
            seated = true;
          } else {
            rejectedArrivals.push({
              time: i,
              groupSize: avg_group_size,
              availableSeats: totalPhysicalSeats - countOccupiedSeats(),
              reason:
                !params.ALLOW_TABLE_JOINING && avg_group_size > 4
                  ? "Party > 4 (table joining off)"
                  : "No suitable free tables",
            });
          }
        }
      }
    }

    const freePhysicalSeats = totalPhysicalSeats - countOccupiedSeats();
    const blockedSeats = countBlockedSeats();
    const freeBookableSeats = countFreeBookableSeats();

    if (isEgress || isIngress) {
      dist.set(i, {
        time: i,
        gs: avg_group_size,
        isIngress,
        ingressSize,
        isEgress,
        egressSize,
        capacity: freeBookableSeats,
        physicalFreeSeats: freePhysicalSeats,
        blockedSeats,
        note: notes.join(" · "),
      });
    }

    capacityTimeline[i] = freePhysicalSeats;
    blockedSeatsTimeline[i] = blockedSeats;
  }

  return {
    dist,
    rejectedArrivals,
    capacityTimeline,
    blockedSeatsTimeline,
    partyEvents,
    advanceBookings,
    tableDefs,
    tableStats: {
      twoSeatTables: n2,
      fourSeatTables: n4,
      partyCornerSeats: partyCap,
      numTables: tableDefs.length,
      totalPhysicalSeats,
      friendJoinsCount,
      joinedTablePartiesCount,
      partyCornerEventsCount,
    } satisfies TableStats,
  };
}

/**
 * Verbatim projectSales(jsmap) from sales-forecast/index.js.
 */
export function projectSales(jsmap: Map<number, DistEntry>, params: SimulationParams) {
  const csv: (string | number | boolean)[][] = [];
  let header: string[] | undefined;
  let sales = 0;
  const rows: LedgerRow[] = [];

  for (const v of jsmap.values()) {
    if (!header) {
      header = Object.keys(v);
      csv.push([...header, "unit_expense", "group_expense"]);
    }
    const row = Object.values(v) as (string | number | boolean)[];
    const avg_unit_expense = avgUnitExpense(params);
    const avg_group_expense = v.ingressSize * avg_unit_expense;
    csv.push([...row, avg_unit_expense, avg_group_expense]);
    rows.push({
      ...v,
      unit_expense: avg_unit_expense,
      group_expense: avg_group_expense,
    });
    sales += avg_group_expense;
  }

  const misc = sales * (params.MISC_MARGIN / 100);
  const projected_sales = sales + params.ADDITIONAL_ORDERS - misc;

  return {
    sales,
    additional_orders: params.ADDITIONAL_ORDERS,
    misc,
    projected_sales,
    csv,
    rows,
  };
}

function buildVisualParties(partyEvents: PartyEvent[], rows: LedgerRow[], params: SimulationParams): VisualParty[] {
  const baseSum = Math.max(1, params.TTS + params.TTC + params.IDLE_TIME);
  const ttsFrac = params.TTS / baseSum;
  const ttcFrac = params.TTC / baseSum;

  const expenseByMinute = new Map<number, { unitExpense: number; groupExpense: number }>();
  for (const r of rows) {
    if (r.isIngress && r.ingressSize > 0) {
      expenseByMinute.set(r.time, {
        unitExpense: r.unit_expense,
        groupExpense: r.group_expense,
      });
    }
  }

  return partyEvents.map((p) => {
    let totalExpense = 0;
    let firstUnitExp = params.INDV_EXP;
    for (let idx = 0; idx < p.arrivals.length; idx++) {
      const arr = p.arrivals[idx];
      const exp = expenseByMinute.get(arr.time);
      if (exp) {
        totalExpense += arr.size * exp.unitExpense;
        if (idx === 0) firstUnitExp = exp.unitExpense;
      }
    }
    const stayStart = p.friendJoined && p.friendJoinTime !== null ? p.friendJoinTime : p.arriveTime;
    const diningSpan = Math.max(1, p.leaveTime - stayStart);
    return {
      ...p,
      serveEnd: stayStart + diningSpan * ttsFrac,
      consumeEnd: stayStart + diningSpan * (ttsFrac + ttcFrac),
      unitExpense: p.seatedCount > 0 ? totalExpense / p.seatedCount : firstUnitExp,
      groupExpense: totalExpense,
    };
  });
}

function buildVisualGroups(rows: LedgerRow[], avg_egress: number, params: SimulationParams): VisualGroup[] {
  const baseSum = Math.max(1, params.TTS + params.TTC + params.IDLE_TIME);
  const ttsFrac = params.TTS / baseSum;
  const ttcFrac = params.TTC / baseSum;
  const groups: VisualGroup[] = [];
  let gid = 1;

  for (const r of rows) {
    if (r.isIngress && r.ingressSize > 0) {
      const arriveTime = r.time;
      const leaveTime = arriveTime + avg_egress;
      const serveEnd = arriveTime + avg_egress * ttsFrac;
      const consumeEnd = arriveTime + avg_egress * (ttsFrac + ttcFrac);
      groups.push({
        id: gid++,
        arriveTime,
        serveEnd,
        consumeEnd,
        leaveTime,
        size: r.ingressSize,
        unitExpense: r.unit_expense,
        groupExpense: r.group_expense,
      });
    }
  }
  return groups;
}

export function computeFinancialSummary(
  monthlyGrossSales: number,
  daysCount: number,
  params: SimulationParams
): FinancialSummary {
  const monthlyPayroll = params.STAFF_COUNT * params.AVG_STAFF_SALARY;
  const fixedOpEx = monthlyPayroll + params.MONTHLY_RENT + params.ELECTRICITY_BILL + params.GAS_BILL;
  const monthlyTaxes = monthlyGrossSales * (params.TAX_RATE / 100);
  const totalOperationalCost = fixedOpEx + monthlyTaxes;
  const grossProfit = monthlyGrossSales * (params.PROFIT_MARGIN / 100);
  const estimatedMonthlyEarnings = grossProfit - totalOperationalCost;
  const netMarginPct = monthlyGrossSales > 0 ? (estimatedMonthlyEarnings / monthlyGrossSales) * 100 : 0;
  const contributionRate = (params.PROFIT_MARGIN - params.TAX_RATE) / 100;
  const breakEvenSales = contributionRate > 0 ? fixedOpEx / contributionRate : null;

  return {
    monthlyPayroll,
    monthlyRent: params.MONTHLY_RENT,
    electricityBill: params.ELECTRICITY_BILL,
    gasBill: params.GAS_BILL,
    fixedOpEx,
    monthlyTaxes,
    totalOperationalCost,
    grossProfit,
    estimatedMonthlyEarnings,
    estimatedDailyEarnings: daysCount > 0 ? estimatedMonthlyEarnings / daysCount : 0,
    netMarginPct,
    breakEvenSales,
  };
}

export function simulate(rawParams: Partial<SimulationParams>): SimulationResult {
  const params = sanitizeParams(rawParams);
  const days: DayResult[] = [];
  let monthlyGrossSales = 0;
  let totalDiningSales = 0;
  let totalGuestsServed = 0;
  let totalGroupsSeated = 0;
  let totalGroupsRejected = 0;
  let totalGuestsRejected = 0;

  for (let d = 0; d < params.OP_DAYS; d++) {
    const avg_ingress = avgIngress(params);
    const avg_egress = avgEgress(params);
    const useTables = params.SEATING_MODE === "tables";

    let dist: Map<number, DistEntry>;
    let rejectedArrivals: RejectedArrival[];
    let capacityTimeline: number[];
    let blockedSeatsTimeline: number[];
    let partyEvents: PartyEvent[] | null = null;
    let advanceBookings: AdvanceBooking[] = [];
    let tableDefs: TableDef[] | null = null;
    let tableStats: TableStats | null = null;

    if (useTables) {
      const tRes = capacity_distribution_tables(avg_ingress, avg_egress, params);
      dist = tRes.dist;
      rejectedArrivals = tRes.rejectedArrivals;
      capacityTimeline = tRes.capacityTimeline;
      blockedSeatsTimeline = tRes.blockedSeatsTimeline;
      partyEvents = tRes.partyEvents;
      advanceBookings = tRes.advanceBookings;
      tableDefs = tRes.tableDefs;
      tableStats = tRes.tableStats;
    } else {
      const cRes = capacity_distribution(avg_ingress, avg_egress, params);
      dist = cRes.dist;
      rejectedArrivals = cRes.rejectedArrivals;
      capacityTimeline = cRes.capacityTimeline;
      blockedSeatsTimeline = new Array(params.OP_HOURS_PER_DAY * 60 + 1).fill(0);
    }

    const result = projectSales(dist, params);
    const visualGroups = useTables ? [] : buildVisualGroups(result.rows, avg_egress, params);
    const visualParties = useTables && partyEvents ? buildVisualParties(partyEvents, result.rows, params) : [];
    const effectiveCapacity = useTables && tableStats ? tableStats.totalPhysicalSeats : params.MAX_SITTING_CAPACITY;

    let guestsServed = 0;
    let cumulativeRevenue = 0;
    const totalMins = params.OP_HOURS_PER_DAY * 60;
    const revenueTimeline: number[] = new Array(totalMins + 1);
    const revByMinute = new Map<number, number>();

    for (const r of result.rows) {
      if (r.isIngress && r.ingressSize > 0) {
        guestsServed += r.ingressSize;
      }
      if (r.group_expense > 0) {
        revByMinute.set(r.time, (revByMinute.get(r.time) || 0) + r.group_expense);
      }
    }

    let peakOccupied = 0;
    let sumOccupied = 0;
    let sumBlocked = 0;
    for (let m = 0; m <= totalMins; m++) {
      cumulativeRevenue += revByMinute.get(m) || 0;
      revenueTimeline[m] = cumulativeRevenue;
      const occupied = Math.max(0, Math.min(effectiveCapacity, effectiveCapacity - capacityTimeline[m]));
      if (occupied > peakOccupied) peakOccupied = occupied;
      sumOccupied += occupied;
      sumBlocked += blockedSeatsTimeline[m] || 0;
    }

    const avgOccupancyPct =
      effectiveCapacity > 0 ? (sumOccupied / (totalMins + 1) / effectiveCapacity) * 100 : 0;
    const peakOccupancyPct = effectiveCapacity > 0 ? (peakOccupied / effectiveCapacity) * 100 : 0;
    const avgBlockedSeats = sumBlocked / (totalMins + 1);

    const guestsRejected = rejectedArrivals.reduce((s, x) => s + x.groupSize, 0);
    const groupsSeatedCount = useTables
      ? result.rows.filter((r) => r.isIngress && r.ingressSize > 0).length
      : visualGroups.length;
    const avgTicketPerPerson = guestsServed > 0 ? result.sales / guestsServed : 0;
    const avgTicketPerGroup = groupsSeatedCount > 0 ? result.sales / groupsSeatedCount : 0;

    monthlyGrossSales += result.projected_sales;
    totalDiningSales += result.sales;
    totalGuestsServed += guestsServed;
    totalGroupsSeated += groupsSeatedCount;
    totalGroupsRejected += rejectedArrivals.length;
    totalGuestsRejected += guestsRejected;

    days.push({
      dayNumber: d + 1,
      seatingMode: params.SEATING_MODE,
      opsMinutes: totalMins,
      avg_ingress,
      avg_egress,
      capacity: effectiveCapacity,
      sales: result.sales,
      additional_orders: result.additional_orders,
      misc: result.misc,
      projected_sales: result.projected_sales,
      csv: result.csv,
      rows: result.rows,
      visualGroups,
      visualParties,
      advanceBookings,
      tableDefs,
      tableStats,
      rejectedArrivals,
      capacityTimeline,
      blockedSeatsTimeline,
      revenueTimeline,
      guestsServed,
      groupsSeated: groupsSeatedCount,
      groupsRejected: rejectedArrivals.length,
      guestsRejected,
      avgBlockedSeats,
      avgTicketPerPerson,
      avgTicketPerGroup,
      avgOccupancyPct,
      peakOccupancyPct,
    });
  }

  const financials = computeFinancialSummary(monthlyGrossSales, days.length, params);
  const totalFriendJoins = days.reduce((s, d) => s + (d.tableStats ? d.tableStats.friendJoinsCount : 0), 0);
  const totalJoinedTableParties = days.reduce(
    (s, d) => s + (d.tableStats ? d.tableStats.joinedTablePartiesCount : 0),
    0
  );
  const totalPartyCornerEvents = days.reduce(
    (s, d) => s + (d.tableStats ? d.tableStats.partyCornerEventsCount : 0),
    0
  );
  const avgBlockedSeatsMonthly =
    days.length > 0 ? days.reduce((s, d) => s + (d.avgBlockedSeats || 0), 0) / days.length : 0;

  return {
    params,
    days,
    summary: {
      monthlyGrossSales,
      totalDiningSales,
      avgDailySales: days.length > 0 ? monthlyGrossSales / days.length : 0,
      avgTicketPerPerson: totalGuestsServed > 0 ? totalDiningSales / totalGuestsServed : 0,
      avgTicketPerGroup: totalGroupsSeated > 0 ? totalDiningSales / totalGroupsSeated : 0,
      totalFriendJoins,
      totalJoinedTableParties,
      totalPartyCornerEvents,
      avgBlockedSeatsMonthly,
      ...financials,
      bestDay: days.reduce<DayResult | null>(
        (best, cur) => (!best || cur.projected_sales > best.projected_sales ? cur : best),
        null
      ),
      worstDay: days.reduce<DayResult | null>(
        (worst, cur) => (!worst || cur.projected_sales < worst.projected_sales ? cur : worst),
        null
      ),
      totalGuestsServed,
      totalGroupsSeated,
      totalGroupsRejected,
      totalGuestsRejected,
    },
  };
}

export function formatAmount(amount: number, currency: CurrencyCode = "INR"): string {
  const cur = CURRENCIES[currency] || CURRENCIES.INR;
  return new Intl.NumberFormat(cur.locale, {
    currency: cur.code,
    style: "currency",
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatAmountExact(amount: number, currency: CurrencyCode = "INR"): string {
  const cur = CURRENCIES[currency] || CURRENCIES.INR;
  return new Intl.NumberFormat(cur.locale, {
    currency: cur.code,
    style: "currency",
  }).format(amount);
}

export function formatCompactAmount(amount: number, currency: CurrencyCode = "INR"): string {
  const cur = CURRENCIES[currency] || CURRENCIES.INR;
  const prefix = cur.code === "AED" ? "AED " : cur.symbol;
  if (Math.abs(amount) >= 1_000_000) {
    return `${prefix}${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(amount) >= 1_000) {
    return `${prefix}${(amount / 1_000).toFixed(0)}k`;
  }
  return `${prefix}${Math.round(amount)}`;
}

export function formatClock(minuteOffset: number, startHour = 10): string {
  const totalMins = startHour * 60 + Math.floor(minuteOffset);
  const hrs24 = Math.floor(totalMins / 60) % 24;
  const mins = totalMins % 60;
  const suffix = hrs24 >= 12 ? "PM" : "AM";
  const hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
  return `${hrs12}:${String(mins).padStart(2, "0")} ${suffix}`;
}

export function dayToCsvString(day: DayResult | null): string {
  if (!day || !day.csv || day.csv.length === 0) return "";
  return day.csv.map((row) => row.join(",")).join("\n");
}
