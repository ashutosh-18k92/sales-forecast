/**
 * Monument Valley-Inspired Isometric Cafe Renderer (TypeScript ES Module)
 */
import {
  AdvanceBooking,
  CurrencyCode,
  DayResult,
  SimulationParams,
  TableDef,
  VisualGroup,
  VisualParty,
  formatAmount,
} from "./simulation";

interface CloakPalette {
  light: string;
  dark: string;
  cap: string;
  name: string;
}

const GROUP_PALETTES: CloakPalette[] = [
  { light: "#E08B73", dark: "#C36C55", cap: "#F7EAE4", name: "Terracotta" },
  { light: "#6FA3A0", dark: "#52817F", cap: "#E6F2F1", name: "Sage" },
  { light: "#7C9BC1", dark: "#5D7BA1", cap: "#EBF1F8", name: "Cerulean" },
  { light: "#DFB06A", dark: "#BE8E4B", cap: "#FAF2E3", name: "Ochre" },
  { light: "#A887A8", dark: "#866788", cap: "#F3ECF3", name: "Plum" },
  { light: "#8BA682", dark: "#6C8764", cap: "#EDF3EB", name: "Olive" },
];

export interface FloorTable {
  id: number;
  label?: string;
  type?: "two" | "four" | "party";
  gx: number;
  gy: number;
  gz?: number;
  tableW?: number;
  tableD?: number;
  seats: number;
  seatOffsets: { dx: number; dy: number }[];
  aislePoint: { gx: number; gy: number };
  waiterSpot: { gx: number; gy: number };
}

export interface TableOccupancyInfo {
  group: {
    id: number;
    arriveTime: number;
    serveEnd: number;
    consumeEnd: number;
    leaveTime: number;
    size: number;
    unitExpense: number;
    groupExpense: number;
    isDiscreteTable?: boolean;
    isPartyCorner?: boolean;
    isAdvanceBooking?: boolean;
  };
  palette: CloakPalette;
  seatedCount: number;
  lockedSeats: number;
  isDiscreteTable: boolean;
  joinedCount: number;
  friendJoinActive: boolean;
  friendWaiting: boolean;
  extraWait: number;
  phase: "WAIT" | "TTS" | "TTC" | "IDLE";
  phaseProgress: number;
  remainingMins: number;
}

export interface TableHoverHit {
  table: FloorTable;
  occupancy: TableOccupancyInfo | null;
  upcomingBooking: AdvanceBooking | null;
  sx: number;
  sy: number;
  radius: number;
  clientX: number;
  clientY: number;
}

interface AllocatedSeat {
  tableIndex: number;
  initialSeatCount?: number;
  seatCount: number;
  tableCap?: number;
}

interface VisualAssignment {
  group: TableOccupancyInfo["group"];
  palette: CloakPalette;
  allocated: AllocatedSeat[];
  joinedTables: number[] | null;
  friendJoin: {
    joinTime: number;
    count: number;
    extraWait: number;
    tableIndex: number;
  } | null;
  waiterIndex: number;
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function lerpColor(hexA: string, hexB: string, t: number): string {
  const c = Math.max(0, Math.min(1, t));
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  const r = Math.round(a[0] + (b[0] - a[0]) * c);
  const g = Math.round(a[1] + (b[1] - a[1]) * c);
  const bl = Math.round(a[2] + (b[2] - a[2]) * c);
  return `rgb(${r}, ${g}, ${bl})`;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function buildTableLayout(maxCapacity: number): FloorTable[] {
  const cap = Math.max(4, maxCapacity);
  let tableCount: number;
  if (cap <= 20) tableCount = 4;
  else if (cap <= 36) tableCount = 6;
  else if (cap <= 54) tableCount = 9;
  else if (cap <= 80) tableCount = 10;
  else tableCount = 12;

  const baseSeats = Math.floor(cap / tableCount);
  const remainder = cap % tableCount;

  let cols: number;
  let rows: number;
  if (tableCount <= 4) {
    cols = 2;
    rows = 2;
  } else if (tableCount <= 6) {
    cols = 3;
    rows = 2;
  } else if (tableCount <= 9) {
    cols = 3;
    rows = 3;
  } else if (tableCount === 10) {
    cols = 5;
    rows = 2;
  } else {
    cols = 4;
    rows = 3;
  }

  const xStart = cols >= 5 ? 2.1 : 2.5;
  const xEnd = cols >= 5 ? 10.1 : 9.7;
  const yStart = rows === 2 ? 3.8 : 3.2;
  const yEnd = rows === 2 ? 8.2 : 8.7;
  const seatRadius = cols >= 5 ? 0.54 : 0.62;

  const tables: FloorTable[] = [];
  for (let idx = 0; idx < tableCount; idx++) {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const gx = cols === 1 ? 6 : xStart + (col / (cols - 1)) * (xEnd - xStart);
    const gy = rows === 1 ? 6 : yStart + (row / (rows - 1)) * (yEnd - yStart);
    const seats = baseSeats + (idx < remainder ? 1 : 0);

    const seatOffsets: { dx: number; dy: number }[] = [];
    for (let s = 0; s < seats; s++) {
      const angle = (s / Math.max(1, seats)) * Math.PI * 2 + Math.PI / 4;
      seatOffsets.push({ dx: Math.cos(angle) * seatRadius, dy: Math.sin(angle) * seatRadius });
    }

    const aisleY = row === 0 ? 2.15 : row === rows - 1 ? 9.8 : gy - 0.85;
    tables.push({
      id: idx + 1,
      gx,
      gy,
      seats,
      seatOffsets,
      aislePoint: { gx, gy: aisleY },
      waiterSpot: { gx: gx - 0.12, gy: gy - 0.72 },
    });
  }
  return tables;
}

function buildMixedTableLayout(tableDefs: TableDef[]): FloorTable[] {
  const twoDefs = tableDefs.filter((t) => t.type === "two");
  const fourDefs = tableDefs.filter((t) => t.type === "four");
  const partyDef = tableDefs.find((t) => t.type === "party") || null;

  const regularDefs = [...twoDefs, ...fourDefs];
  const hasParty = Boolean(partyDef);

  const slots: { gx: number; gy: number; aisleY: number }[] = [];
  const totalReg = regularDefs.length;
  if (totalReg > 0) {
    let cols: number;
    let rows: number;
    if (totalReg <= 6) {
      cols = 3;
      rows = 2;
    } else if (totalReg <= 10) {
      cols = 5;
      rows = 2;
    } else if (totalReg <= 15) {
      cols = 5;
      rows = 3;
    } else {
      cols = 6;
      rows = 4;
    }

    const xStart = 2.05;
    const xEnd = 10.05;
    const yStart = hasParty ? 5.15 : 3.2;
    const yEnd = 8.95;

    if (hasParty) {
      const backLeftCols = totalReg <= 10 ? 3 : 4;
      for (let c = 0; c < backLeftCols; c++) {
        const gx = 2.05 + (c / Math.max(1, backLeftCols - 1)) * 4.55;
        slots.push({ gx, gy: 3.15, aisleY: 2.15 });
      }
    }

    const mainRows = hasParty ? (totalReg <= 10 ? 2 : 3) : rows;
    const mainCols = hasParty ? Math.max(3, Math.ceil((totalReg - (totalReg <= 10 ? 3 : 4)) / mainRows)) : cols;
    for (let r = 0; r < mainRows; r++) {
      const gy = mainRows === 1 ? (yStart + yEnd) / 2 : yStart + (r / (mainRows - 1)) * (yEnd - yStart);
      const aisleY = r === mainRows - 1 ? 9.8 : gy - 0.85;
      for (let c = 0; c < mainCols; c++) {
        const gx = mainCols === 1 ? 6.0 : xStart + (c / (mainCols - 1)) * (xEnd - xStart);
        slots.push({ gx, gy, aisleY });
      }
    }
  }

  const tablesByIndex: (FloorTable | undefined)[] = new Array(tableDefs.length);
  const placedDefs = [...fourDefs, ...twoDefs];

  for (let i = 0; i < placedDefs.length; i++) {
    const def = placedDefs[i];
    const slot = slots[i % Math.max(1, slots.length)] || { gx: 5, gy: 6, aisleY: 9.7 };
    const isTwo = def.type === "two";
    const seatOffsets: { dx: number; dy: number }[] = [];
    if (isTwo) {
      seatOffsets.push({ dx: -0.5, dy: 0 }, { dx: 0.5, dy: 0 });
    } else {
      const r = totalReg > 12 ? 0.54 : 0.6;
      for (let s = 0; s < def.seats; s++) {
        const angle = (s / def.seats) * Math.PI * 2 + Math.PI / 4;
        seatOffsets.push({ dx: Math.cos(angle) * r, dy: Math.sin(angle) * r });
      }
    }

    tablesByIndex[def.index] = {
      id: def.index + 1,
      label: def.label,
      type: def.type,
      gx: slot.gx,
      gy: slot.gy,
      gz: 0,
      tableW: isTwo ? 0.68 : 0.9,
      tableD: isTwo ? 0.68 : 0.9,
      seats: def.seats,
      seatOffsets,
      aislePoint: { gx: slot.gx, gy: slot.aisleY },
      waiterSpot: { gx: slot.gx - 0.12, gy: slot.gy - 0.7 },
    };
  }

  if (partyDef) {
    const pgx = 9.25;
    const pgy = 2.95;
    const visualSeats = Math.min(16, partyDef.seats);
    const seatOffsets: { dx: number; dy: number }[] = [];
    const sidePairs = Math.floor((visualSeats - 2) / 2);
    const topCount = Math.ceil((visualSeats - 2) / 2);
    const botCount = sidePairs;

    for (let s = 0; s < topCount; s++) {
      const frac = topCount === 1 ? 0.5 : s / (topCount - 1);
      seatOffsets.push({ dx: -0.95 + frac * 1.9, dy: -0.68 });
    }
    for (let s = 0; s < botCount; s++) {
      const frac = botCount === 1 ? 0.5 : s / (botCount - 1);
      seatOffsets.push({ dx: -0.95 + frac * 1.9, dy: 0.68 });
    }
    seatOffsets.push({ dx: -1.32, dy: 0 });
    if (seatOffsets.length < visualSeats) {
      seatOffsets.push({ dx: 1.32, dy: 0 });
    }

    tablesByIndex[partyDef.index] = {
      id: partyDef.index + 1,
      label: partyDef.label,
      type: "party",
      gx: pgx,
      gy: pgy,
      gz: 0.16,
      tableW: 2.15,
      tableD: 0.92,
      seats: partyDef.seats,
      seatOffsets,
      aislePoint: { gx: 7.45, gy: 4.55 },
      waiterSpot: { gx: 7.8, gy: 2.65 },
    };
  }

  return tablesByIndex.filter((t): t is FloorTable => Boolean(t));
}

function buildPartyAssignments(visualParties: VisualParty[], tables: FloorTable[]): VisualAssignment[] {
  const assignments: VisualAssignment[] = [];
  const nTables = Math.max(1, tables.length);

  for (let i = 0; i < visualParties.length; i++) {
    const p = visualParties[i];
    const palette = GROUP_PALETTES[i % GROUP_PALETTES.length];
    const mappedIndices = p.tableIndices.map((ti) => ti % nTables);

    let initRem = p.initialSize;
    const allocated: AllocatedSeat[] = [];
    for (const ti of mappedIndices) {
      const cap = tables[ti].seats;
      const initialCount = Math.min(initRem, cap);
      initRem -= initialCount;
      allocated.push({
        tableIndex: ti,
        initialSeatCount: initialCount,
        seatCount: initialCount,
        tableCap: cap,
      });
    }

    let friendJoin: VisualAssignment["friendJoin"] = null;
    if (p.friendJoined && p.friendJoinTime !== null && p.friendCount > 0) {
      let fRem = p.friendCount;
      let primaryFriendTable = mappedIndices[0];
      for (const alloc of allocated) {
        const spare = (alloc.tableCap ?? 0) - (alloc.initialSeatCount ?? 0);
        if (spare > 0 && fRem > 0) {
          const add = Math.min(spare, fRem);
          alloc.seatCount += add;
          fRem -= add;
          primaryFriendTable = alloc.tableIndex;
        }
      }
      friendJoin = {
        joinTime: p.friendJoinTime,
        count: p.friendCount,
        extraWait: p.extraWait,
        tableIndex: primaryFriendTable,
      };
    }

    assignments.push({
      group: {
        id: p.id,
        arriveTime: p.arriveTime,
        serveEnd: p.serveEnd,
        consumeEnd: p.consumeEnd,
        leaveTime: p.leaveTime,
        size: p.seatedCount,
        unitExpense: p.unitExpense,
        groupExpense: p.groupExpense,
        isDiscreteTable: true,
        isPartyCorner: Boolean(p.isPartyCorner),
        isAdvanceBooking: Boolean(p.isAdvanceBooking),
      },
      palette,
      allocated,
      joinedTables: mappedIndices.length > 1 ? mappedIndices : null,
      friendJoin,
      waiterIndex: i % 4,
    });
  }
  return assignments;
}

function assignGroupsToTables(visualGroups: VisualGroup[], tables: FloorTable[]): VisualAssignment[] {
  const tableBusyUntil = tables.map(() => -1);
  const assignments: VisualAssignment[] = [];

  for (let i = 0; i < visualGroups.length; i++) {
    const g = visualGroups[i];
    const palette = GROUP_PALETTES[i % GROUP_PALETTES.length];
    let remaining = g.size;
    const allocated: AllocatedSeat[] = [];

    const freeIndices: number[] = [];
    for (let t = 0; t < tables.length; t++) {
      if (tableBusyUntil[t] <= g.arriveTime) freeIndices.push(t);
    }

    freeIndices.sort((a, b) => {
      const sa = tables[a].seats;
      const sb = tables[b].seats;
      const aFits = sa >= remaining ? 1 : 0;
      const bFits = sb >= remaining ? 1 : 0;
      if (aFits !== bFits) return bFits - aFits;
      if (aFits && bFits) return sa - sb;
      return sb - sa;
    });

    for (const ti of freeIndices) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, tables[ti].seats);
      allocated.push({ tableIndex: ti, seatCount: take });
      tableBusyUntil[ti] = g.leaveTime;
      remaining -= take;
    }

    if (allocated.length === 0 && tables.length > 0) {
      let soonest = 0;
      for (let t = 1; t < tables.length; t++) {
        if (tableBusyUntil[t] < tableBusyUntil[soonest]) soonest = t;
      }
      allocated.push({ tableIndex: soonest, seatCount: Math.min(g.size, tables[soonest].seats) });
      tableBusyUntil[soonest] = g.leaveTime;
    }

    assignments.push({
      group: g,
      palette,
      allocated,
      joinedTables: null,
      friendJoin: null,
      waiterIndex: i % 2,
    });
  }
  return assignments;
}

function samplePath(points: { gx: number; gy: number; gz?: number }[], t: number) {
  if (points.length === 0) return { gx: 0, gy: 0, gz: 0 };
  if (points.length === 1 || t <= 0) return { gx: points[0].gx, gy: points[0].gy, gz: points[0].gz || 0 };
  const last = points[points.length - 1];
  if (t >= 1) return { gx: last.gx, gy: last.gy, gz: last.gz || 0 };

  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const dx = points[i + 1].gx - points[i].gx;
    const dy = points[i + 1].gy - points[i].gy;
    const dz = (points[i + 1].gz || 0) - (points[i].gz || 0);
    const len = Math.hypot(dx, dy, dz);
    segLengths.push(len);
    totalLen += len;
  }
  if (totalLen <= 0.0001) return { gx: points[0].gx, gy: points[0].gy, gz: points[0].gz || 0 };

  let target = easeInOutCubic(clamp(t, 0, 1)) * totalLen;
  for (let i = 0; i < segLengths.length; i++) {
    if (target <= segLengths[i] || i === segLengths.length - 1) {
      const localT = segLengths[i] > 0 ? target / segLengths[i] : 0;
      const a = points[i];
      const b = points[i + 1];
      return {
        gx: a.gx + (b.gx - a.gx) * localT,
        gy: a.gy + (b.gy - a.gy) * localT,
        gz: (a.gz || 0) + ((b.gz || 0) - (a.gz || 0)) * localT,
      };
    }
    target -= segLengths[i];
  }
  return { gx: last.gx, gy: last.gy, gz: last.gz || 0 };
}

export class IsometricCafeRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onHoverTable: ((hit: TableHoverHit | null) => void) | null;
  private width = 800;
  private height = 520;
  private dpr = 1;
  private gridW = 12;
  private gridH = 11;
  private scale = 28;
  private tileW = 28;
  private tileH = 14;
  private unitZ = 19;
  private originX = 400;
  private originY = 120;

  private dayData: DayResult | null = null;
  public params: SimulationParams | null = null;
  private currency: CurrencyCode = "INR";
  public tables: FloorTable[] = buildTableLayout(60);
  private assignments: VisualAssignment[] = [];

  private simTime = 0;
  private ambientClock = 0;
  private hoveredTableId: number | null = null;
  private tableScreenBounds: Omit<TableHoverHit, "clientX" | "clientY">[] = [];

  private clouds = [
    { x: 0.14, y: 0.16, w: 92, h: 14, speed: 0.004, alpha: 0.34 },
    { x: 0.78, y: 0.12, w: 118, h: 16, speed: 0.003, alpha: 0.28 },
    { x: 0.48, y: 0.08, w: 72, h: 11, speed: 0.005, alpha: 0.24 },
    { x: 0.88, y: 0.28, w: 68, h: 10, speed: 0.0025, alpha: 0.22 },
  ];

  private _onResize: () => void;
  private _onMouseMove: (e: MouseEvent) => void;
  private _onMouseLeave: () => void;

  constructor(canvas: HTMLCanvasElement, options: { onHoverTable?: (hit: TableHoverHit | null) => void } = {}) {
    this.canvas = canvas;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas 2D context unavailable");
    this.ctx = context;
    this.onHoverTable = options.onHoverTable || null;

    this._onResize = () => this.resize();
    this._onMouseMove = (e: MouseEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let found: Omit<TableHoverHit, "clientX" | "clientY"> | null = null;
      for (const tb of this.tableScreenBounds) {
        if (Math.hypot(mx - tb.sx, my - tb.sy) <= tb.radius) {
          found = tb;
          break;
        }
      }
      this.hoveredTableId = found ? found.table.id : null;
      this.canvas.style.cursor = found ? "pointer" : "default";
      if (this.onHoverTable) {
        this.onHoverTable(found ? { ...found, clientX: e.clientX, clientY: e.clientY } : null);
      }
    };
    this._onMouseLeave = () => {
      this.hoveredTableId = null;
      this.canvas.style.cursor = "default";
      if (this.onHoverTable) this.onHoverTable(null);
    };

    window.addEventListener("resize", this._onResize);
    this.canvas.addEventListener("mousemove", this._onMouseMove);
    this.canvas.addEventListener("mouseleave", this._onMouseLeave);
    this.resize();
  }

  destroy() {
    window.removeEventListener("resize", this._onResize);
    this.canvas.removeEventListener("mousemove", this._onMouseMove);
    this.canvas.removeEventListener("mouseleave", this._onMouseLeave);
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const rect = parent.getBoundingClientRect();
    this.width = Math.max(320, rect.width);
    this.height = Math.max(320, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;

    const scaleX = this.width / 26.8;
    const scaleY = this.height / 17.6;
    this.scale = Math.min(scaleX, scaleY);
    this.tileW = this.scale * 1.0;
    this.tileH = this.scale * 0.5;
    this.unitZ = this.scale * 0.68;
    this.originX = this.width * 0.482;
    this.originY = this.height * 0.232;
  }

  setCurrency(currency: CurrencyCode) {
    this.currency = currency;
  }

  setDay(dayData: DayResult | null, params: SimulationParams) {
    this.dayData = dayData;
    this.params = params;
    if (dayData && dayData.seatingMode === "tables" && dayData.tableDefs) {
      this.tables = buildMixedTableLayout(dayData.tableDefs);
      this.assignments = buildPartyAssignments(dayData.visualParties || [], this.tables);
    } else {
      this.tables = buildTableLayout(params.MAX_SITTING_CAPACITY);
      this.assignments = assignGroupsToTables(dayData ? dayData.visualGroups : [], this.tables);
    }
  }

  setSimTime(minutes: number) {
    this.simTime = minutes;
  }

  iso(gx: number, gy: number, gz = 0) {
    return {
      x: this.originX + (gx - gy) * this.tileW,
      y: this.originY + (gx + gy) * this.tileH - gz * this.unitZ,
    };
  }

  private drawIsoBox(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    gz: number,
    w: number,
    d: number,
    h: number,
    topCol: string,
    leftCol: string,
    rightCol: string
  ) {
    const p100 = this.iso(gx + w, gy, gz);
    const p110 = this.iso(gx + w, gy + d, gz);
    const p010 = this.iso(gx, gy + d, gz);

    const p001 = this.iso(gx, gy, gz + h);
    const p101 = this.iso(gx + w, gy, gz + h);
    const p111 = this.iso(gx + w, gy + d, gz + h);
    const p011 = this.iso(gx, gy + d, gz + h);

    ctx.beginPath();
    ctx.moveTo(p011.x, p011.y);
    ctx.lineTo(p111.x, p111.y);
    ctx.lineTo(p110.x, p110.y);
    ctx.lineTo(p010.x, p010.y);
    ctx.closePath();
    ctx.fillStyle = leftCol;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(p101.x, p101.y);
    ctx.lineTo(p111.x, p111.y);
    ctx.lineTo(p110.x, p110.y);
    ctx.lineTo(p100.x, p100.y);
    ctx.closePath();
    ctx.fillStyle = rightCol;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(p001.x, p001.y);
    ctx.lineTo(p101.x, p101.y);
    ctx.lineTo(p111.x, p111.y);
    ctx.lineTo(p011.x, p011.y);
    ctx.closePath();
    ctx.fillStyle = topCol;
    ctx.fill();
  }

  private drawIsoTile(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    w: number,
    d: number,
    fill: string,
    stroke: string | null = null
  ) {
    const a = this.iso(gx, gy, 0);
    const b = this.iso(gx + w, gy, 0);
    const c = this.iso(gx + w, gy + d, 0);
    const dPt = this.iso(gx, gy + d, 0);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(dPt.x, dPt.y);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.6;
      ctx.stroke();
    }
  }

  private drawBackdrop(ctx: CanvasRenderingContext2D, dayProgress: number) {
    let topSky: string;
    let botSky: string;
    if (dayProgress < 0.35) {
      const t = dayProgress / 0.35;
      topSky = lerpColor("#CFE0E2", "#C9DEE6", t);
      botSky = lerpColor("#F5EDE4", "#F8F3EC", t);
    } else if (dayProgress < 0.75) {
      const t = (dayProgress - 0.35) / 0.4;
      topSky = lerpColor("#C9DEE6", "#E5C6BA", t);
      botSky = lerpColor("#F8F3EC", "#F6E7D8", t);
    } else {
      const t = (dayProgress - 0.75) / 0.25;
      topSky = lerpColor("#E5C6BA", "#AEB5CE", t);
      botSky = lerpColor("#F6E7D8", "#E6CFC6", t);
    }

    const grad = ctx.createLinearGradient(0, 0, 0, this.height);
    grad.addColorStop(0, topSky);
    grad.addColorStop(1, botSky);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, this.width, this.height);

    const orbX = this.width * (0.15 + dayProgress * 0.7);
    const orbY = this.height * (0.24 - Math.sin(dayProgress * Math.PI) * 0.12);
    const orbR = Math.max(16, this.scale * 0.85);
    const orbGrad = ctx.createRadialGradient(orbX, orbY, orbR * 0.1, orbX, orbY, orbR * 2.2);
    orbGrad.addColorStop(0, "rgba(255, 250, 240, 0.72)");
    orbGrad.addColorStop(0.45, "rgba(255, 244, 224, 0.22)");
    orbGrad.addColorStop(1, "rgba(255, 244, 224, 0)");
    ctx.fillStyle = orbGrad;
    ctx.beginPath();
    ctx.arc(orbX, orbY, orbR * 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.fillStyle = "rgba(110, 125, 145, 0.08)";
    const drawMonolith = (xFrac: number, wFrac: number, hFrac: number) => {
      const x = this.width * xFrac;
      const w = this.width * wFrac;
      const h = this.height * hFrac;
      ctx.beginPath();
      ctx.moveTo(x, this.height);
      ctx.lineTo(x, this.height - h);
      ctx.lineTo(x + w * 0.5, this.height - h - w * 0.45);
      ctx.lineTo(x + w, this.height - h);
      ctx.lineTo(x + w, this.height);
      ctx.closePath();
      ctx.fill();
    };
    drawMonolith(0.04, 0.045, 0.42);
    drawMonolith(0.11, 0.03, 0.28);
    drawMonolith(0.86, 0.04, 0.36);
    drawMonolith(0.92, 0.055, 0.48);

    for (const cl of this.clouds) {
      const cx = (((cl.x + this.ambientClock * cl.speed) % 1.24) - 0.12) * this.width;
      const cy = cl.y * this.height;
      ctx.fillStyle = `rgba(255, 252, 248, ${cl.alpha})`;
      ctx.beginPath();
      ctx.roundRect(cx, cy, cl.w, cl.h, cl.h / 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawIslandPlinth(ctx: CanvasRenderingContext2D, eveningWarmth: number) {
    const center = this.iso(this.gridW / 2, this.gridH / 2, -2.5);
    const shadowGrad = ctx.createRadialGradient(
      center.x,
      center.y + this.scale * 1.1,
      this.scale * 1.2,
      center.x,
      center.y + this.scale * 1.1,
      this.scale * 9.5
    );
    shadowGrad.addColorStop(0, "rgba(74, 83, 102, 0.16)");
    shadowGrad.addColorStop(1, "rgba(74, 83, 102, 0)");
    ctx.fillStyle = shadowGrad;
    ctx.beginPath();
    ctx.ellipse(center.x, center.y + this.scale * 1.1, this.scale * 9.5, this.scale * 4.2, 0, 0, Math.PI * 2);
    ctx.fill();

    this.drawIsoBox(ctx, 1.0, 9.6, -3.4, 1.0, 1.0, 2.5, "#DDD1C3", "#C5B4A3", "#9F9189");
    this.drawIsoBox(ctx, 10.2, 9.6, -3.9, 1.0, 1.0, 3.0, "#DDD1C3", "#C5B4A3", "#9F9189");
    this.drawIsoBox(ctx, 10.2, 1.0, -3.1, 1.0, 1.0, 2.2, "#DDD1C3", "#C5B4A3", "#9F9189");

    this.drawIsoBox(ctx, -0.35, -0.35, -0.95, this.gridW + 0.7, this.gridH + 0.7, 0.95, "#EAE0D3", "#D2C3B2", "#B3A69C");
    this.drawIsoBox(ctx, -0.2, -0.2, -0.22, this.gridW + 0.4, this.gridH + 0.4, 0.22, "#F3EAE0", "#D98C73", "#BA6E58");

    const lightTile = lerpColor("#F8F3EB", "#F2E6DA", eveningWarmth * 0.4);
    const warmTile = lerpColor("#EFE6D9", "#E9D9CA", eveningWarmth * 0.4);
    const aisleTile = lerpColor("#E5ECEA", "#DFDFDC", eveningWarmth * 0.35);

    for (let x = 0; x < this.gridW; x++) {
      for (let y = 0; y < this.gridH; y++) {
        const isAisle = y === 2 || y === 9 || x === 1;
        const col = isAisle ? aisleTile : (x + y) % 2 === 0 ? lightTile : warmTile;
        this.drawIsoTile(ctx, x, y, 1, 1, col, "rgba(180, 165, 148, 0.16)");
      }
    }

    for (let step = 0; step < 3; step++) {
      const yOff = this.gridH + 0.35 + step * 0.55;
      const zOff = -0.28 - step * 0.28;
      this.drawIsoBox(ctx, 1.2, yOff, zOff - 0.28, 1.7, 0.55, 0.28, "#F4ECE2", "#D5C6B5", "#B5A79C");
    }

    for (let step = 0; step < 3; step++) {
      const xOff = this.gridW + 0.35 + step * 0.55;
      const zOff = -0.28 - step * 0.28;
      this.drawIsoBox(ctx, xOff, 8.1, zOff - 0.28, 0.55, 1.7, 0.28, "#F4ECE2", "#D5C6B5", "#B5A79C");
    }
  }

  private drawBackArchitecture(ctx: CanvasRenderingContext2D, eveningWarmth: number) {
    this.drawIsoBox(ctx, -0.35, -0.35, 0, this.gridW + 0.7, 0.45, 2.8, "#F6EFE6", "#E5DACB", "#C8BBB0");
    this.drawIsoBox(ctx, -0.42, -0.42, 2.8, this.gridW + 0.84, 0.58, 0.22, "#FCF8F3", "#D98C73", "#BA6E58");

    this.drawIsoBox(ctx, -0.35, 0.1, 0, 0.45, this.gridH + 0.25, 2.2, "#F6EFE6", "#E5DACB", "#C8BBB0");
    this.drawIsoBox(ctx, -0.42, 0.05, 2.2, 0.58, this.gridH + 0.35, 0.18, "#FCF8F3", "#84A9A6", "#648986");

    const drawWallArch = (gxCenter: number) => {
      const b1 = this.iso(gxCenter - 0.55, 0.11, 0.35);
      const b2 = this.iso(gxCenter + 0.55, 0.11, 0.35);
      const t1 = this.iso(gxCenter - 0.55, 0.11, 1.65);
      const t2 = this.iso(gxCenter + 0.55, 0.11, 1.65);
      const apex = this.iso(gxCenter, 0.11, 2.15);

      ctx.beginPath();
      ctx.moveTo(b1.x, b1.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.quadraticCurveTo(apex.x, apex.y - this.scale * 0.18, t2.x, t2.y);
      ctx.lineTo(b2.x, b2.y);
      ctx.closePath();
      ctx.fillStyle = lerpColor("#5E8687", "#486874", eveningWarmth);
      ctx.fill();

      if (eveningWarmth > 0.15) {
        ctx.fillStyle = `rgba(255, 214, 152, ${eveningWarmth * 0.38})`;
        ctx.fill();
      }
    };
    drawWallArch(2.8);
    drawWallArch(5.1);
    drawWallArch(8.9);

    this.drawIsoBox(ctx, 1.6, 0.55, 0, 4.8, 0.95, 0.88, "#FBF7F1", "#7EA5A2", "#5D8482");
    this.drawIsoBox(ctx, 2.0, 0.72, 0.88, 0.85, 0.55, 0.52, "#E8A086", "#D67E63", "#B5614A");
    for (let p = 0; p < 3; p++) {
      const pt = this.iso(4.3 + p * 0.52, 1.0, 0.92);
      ctx.fillStyle = "#FFFDF9";
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, this.scale * 0.18, this.scale * 0.1, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(180, 165, 148, 0.5)";
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    for (const lx of [2.8, 4.8]) {
      const ceiling = this.iso(lx, 1.05, 2.95);
      const lamp = this.iso(lx, 1.05, 2.05);
      ctx.strokeStyle = "rgba(110, 100, 92, 0.45)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(ceiling.x, ceiling.y);
      ctx.lineTo(lamp.x, lamp.y);
      ctx.stroke();

      const glowAlpha = 0.18 + eveningWarmth * 0.35;
      const glow = ctx.createRadialGradient(lamp.x, lamp.y + 4, 2, lamp.x, lamp.y + 4, this.scale * 0.95);
      glow.addColorStop(0, `rgba(255, 224, 164, ${glowAlpha})`);
      glow.addColorStop(1, "rgba(255, 224, 164, 0)");
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lamp.x, lamp.y + 4, this.scale * 0.95, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#DDA95E";
      ctx.beginPath();
      ctx.moveTo(lamp.x, lamp.y - this.scale * 0.16);
      ctx.lineTo(lamp.x - this.scale * 0.2, lamp.y + this.scale * 0.08);
      ctx.lineTo(lamp.x + this.scale * 0.2, lamp.y + this.scale * 0.08);
      ctx.closePath();
      ctx.fill();
    }

    this.drawIsoBox(ctx, 3.6, 10.0, 0, 0.72, 0.62, 0.92, "#FAF5EE", "#D98C73", "#BA6E58");

    if (this.tables.some((t) => t.type === "party")) {
      this.drawPartyCornerTerrace(ctx);
    }
  }

  private drawPartyCornerTerrace(ctx: CanvasRenderingContext2D) {
    this.drawIsoBox(ctx, 7.45, 1.55, 0, 3.7, 2.85, 0.16, "#F4E9DC", "#DFC6AE", "#C2A58C");
    const a = this.iso(7.95, 2.05, 0.165);
    const b = this.iso(10.65, 2.05, 0.165);
    const c = this.iso(10.65, 3.85, 0.165);
    const d = this.iso(7.95, 3.85, 0.165);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fillStyle = "rgba(217, 119, 87, 0.13)";
    ctx.fill();
    ctx.strokeStyle = "rgba(217, 119, 87, 0.34)";
    ctx.lineWidth = 1;
    ctx.stroke();

    const lbl = this.iso(9.35, 4.25, 0.18);
    ctx.save();
    ctx.font = `600 ${Math.max(8, Math.round(this.scale * 0.27))}px "Outfit", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(164, 98, 76, 0.72)";
    ctx.fillText("PARTY CORNER", lbl.x, lbl.y);
    ctx.restore();
  }

  private drawCypressPlanter(ctx: CanvasRenderingContext2D, gx: number, gy: number) {
    this.drawIsoBox(ctx, gx - 0.35, gy - 0.35, 0, 0.7, 0.7, 0.46, "#EAE0D3", "#D78F76", "#B8715A");
    const base = this.iso(gx, gy, 0.45);
    const top = this.iso(gx, gy, 1.85);
    const r = this.scale * 0.28;

    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(base.x - r, base.y);
    ctx.lineTo(base.x, base.y + r * 0.35);
    ctx.closePath();
    ctx.fillStyle = "#7BA89A";
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(base.x, base.y + r * 0.35);
    ctx.lineTo(base.x + r, base.y);
    ctx.closePath();
    ctx.fillStyle = "#5B877B";
    ctx.fill();
  }

  private drawArchwayPortal(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    axis: "x" | "y",
    accentColor: string,
    label: string
  ) {
    if (axis === "x") {
      this.drawIsoBox(ctx, gx - 0.22, gy - 0.16, 0, 0.32, 0.32, 1.85, "#FAF5EE", "#E6DACB", "#C5B8AC");
      this.drawIsoBox(ctx, gx + 1.65, gy - 0.16, 0, 0.32, 0.32, 1.85, "#FAF5EE", "#E6DACB", "#C5B8AC");
      this.drawIsoBox(ctx, gx - 0.32, gy - 0.22, 1.85, 2.38, 0.44, 0.32, "#FCF8F2", accentColor, "#A85E4B");
    } else {
      this.drawIsoBox(ctx, gx - 0.16, gy - 0.22, 0, 0.32, 0.32, 1.85, "#FAF5EE", "#E6DACB", "#C5B8AC");
      this.drawIsoBox(ctx, gx - 0.16, gy + 1.65, 0, 0.32, 0.32, 1.85, "#FAF5EE", "#E6DACB", "#C5B8AC");
      this.drawIsoBox(ctx, gx - 0.22, gy - 0.32, 1.85, 0.44, 2.38, 0.32, "#FCF8F2", accentColor, "#527B79");
    }

    const p =
      axis === "x"
        ? this.iso(gx + 0.85, gy + 1.45, -0.45)
        : this.iso(gx + 1.55, gy + 0.85, -0.45);
    ctx.save();
    ctx.font = `600 ${Math.max(9, Math.round(this.scale * 0.34))}px "Outfit", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(62, 72, 86, 0.65)";
    ctx.fillText(label, p.x, p.y);
    ctx.restore();
  }

  private drawFigure(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    gz: number,
    palette: CloakPalette,
    options: {
      isLeader?: boolean;
      isWaiter?: boolean;
      bob?: number;
      carryingTray?: boolean;
      seated?: boolean;
      alpha?: number;
    } = {}
  ) {
    const { isLeader = false, isWaiter = false, bob = 0, carryingTray = false, seated = false, alpha = 1 } = options;
    const base = this.iso(gx, gy, gz + bob * 0.06);
    const s = this.scale;
    const bodyH = s * (seated ? 0.66 : 0.82);
    const bodyR = s * 0.22;
    const headR = s * 0.135;

    ctx.save();
    ctx.globalAlpha = alpha;

    if (!seated) {
      const ground = this.iso(gx, gy, gz);
      ctx.fillStyle = "rgba(62, 72, 86, 0.16)";
      ctx.beginPath();
      ctx.ellipse(ground.x, ground.y + 1, bodyR * 1.05, bodyR * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const lightCol = isWaiter ? "#FAF8F5" : palette.light;
    const darkCol = isWaiter ? "#DCE3E6" : palette.dark;

    ctx.beginPath();
    ctx.moveTo(base.x, base.y - bodyH);
    ctx.lineTo(base.x - bodyR, base.y);
    ctx.lineTo(base.x, base.y + bodyR * 0.32);
    ctx.closePath();
    ctx.fillStyle = lightCol;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(base.x, base.y - bodyH);
    ctx.lineTo(base.x, base.y + bodyR * 0.32);
    ctx.lineTo(base.x + bodyR, base.y);
    ctx.closePath();
    ctx.fillStyle = darkCol;
    ctx.fill();

    if (isWaiter) {
      ctx.strokeStyle = "#5B8A8A";
      ctx.lineWidth = Math.max(1.2, s * 0.055);
      ctx.beginPath();
      ctx.moveTo(base.x - bodyR * 0.36, base.y - bodyH * 0.72);
      ctx.lineTo(base.x + bodyR * 0.36, base.y - bodyH * 0.72);
      ctx.stroke();
    }

    const headY = base.y - bodyH - headR * 0.82;
    ctx.beginPath();
    ctx.arc(base.x, headY, headR, 0, Math.PI * 2);
    ctx.fillStyle = "#FFF8F0";
    ctx.fill();

    if (isLeader && !isWaiter) {
      ctx.beginPath();
      ctx.moveTo(base.x, headY - headR * 2.25);
      ctx.lineTo(base.x - headR * 0.85, headY - headR * 0.55);
      ctx.lineTo(base.x + headR * 0.85, headY - headR * 0.55);
      ctx.closePath();
      ctx.fillStyle = palette.cap;
      ctx.fill();
    }

    if (isWaiter && carryingTray) {
      const tx = base.x + bodyR * 1.1;
      const ty = base.y - bodyH * 0.58;
      ctx.fillStyle = "#D8A65C";
      ctx.beginPath();
      ctx.ellipse(tx, ty, s * 0.17, s * 0.085, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#F4EFEA";
      ctx.beginPath();
      ctx.arc(tx, ty - 1, s * 0.12, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
    }

    ctx.restore();
  }

  private drawTableAssembly(
    ctx: CanvasRenderingContext2D,
    table: FloorTable,
    occupancyInfo: TableOccupancyInfo | null,
    upcomingBooking: AdvanceBooking | null
  ) {
    const s = this.scale;
    const isHovered = this.hoveredTableId === table.id;
    const gz = table.gz || 0;
    const tw = table.tableW || 0.92;
    const td = table.tableD || 0.92;
    const isParty = table.type === "party";
    const center = this.iso(table.gx, table.gy, gz + 0.55);

    this.tableScreenBounds.push({
      table,
      occupancy: occupancyInfo,
      upcomingBooking,
      sx: center.x,
      sy: center.y,
      radius: s * (isParty ? 1.55 : table.type === "two" ? 0.88 : 1.05),
    });

    const ground = this.iso(table.gx, table.gy, gz);
    ctx.fillStyle = isHovered ? "rgba(217, 119, 87, 0.22)" : "rgba(62, 72, 86, 0.11)";
    ctx.beginPath();
    ctx.ellipse(ground.x, ground.y, s * (isParty ? 1.45 : tw * 0.85), s * (isParty ? 0.68 : td * 0.46), 0, 0, Math.PI * 2);
    ctx.fill();

    const backSeats: { idx: number; off: { dx: number; dy: number } }[] = [];
    const frontSeats: { idx: number; off: { dx: number; dy: number } }[] = [];
    for (let idx = 0; idx < table.seatOffsets.length; idx++) {
      const off = table.seatOffsets[idx];
      if (off.dx + off.dy < 0) backSeats.push({ idx, off });
      else frontSeats.push({ idx, off });
    }

    const visTotalStools = table.seatOffsets.length;
    const visSeatedCount = occupancyInfo
      ? isParty && table.seats > visTotalStools
        ? Math.min(visTotalStools, Math.round((occupancyInfo.seatedCount / table.seats) * visTotalStools))
        : Math.min(visTotalStools, occupancyInfo.seatedCount)
      : 0;

    const drawChairAndGuest = ({ idx, off }: { idx: number; off: { dx: number; dy: number } }) => {
      const cx = table.gx + off.dx;
      const cy = table.gy + off.dy;
      const isLockedEmptySeat = Boolean(occupancyInfo && occupancyInfo.isDiscreteTable && idx >= visSeatedCount);
      const stoolTop = isLockedEmptySeat ? "#F3E5CF" : isParty ? "#F7EDE3" : "#F2EAE0";
      const stoolLeft = isLockedEmptySeat ? "#DFC49C" : isParty ? "#E0B9A6" : "#D9CCC0";
      const stoolRight = isLockedEmptySeat ? "#C4A87E" : isParty ? "#C29986" : "#B9ACA0";
      this.drawIsoBox(ctx, cx - 0.14, cy - 0.14, gz, 0.28, 0.28, 0.28, stoolTop, stoolLeft, stoolRight);

      if (occupancyInfo && idx < visSeatedCount) {
        const sway = Math.sin(this.ambientClock * 2.1 + idx * 1.3 + table.id) * 0.35;
        this.drawFigure(ctx, cx, cy, gz + 0.24, occupancyInfo.palette, {
          isLeader: idx === 0,
          seated: true,
          bob: occupancyInfo.phase === "TTC" ? Math.abs(sway) : sway * 0.35,
        });
      }
    };

    backSeats.forEach(drawChairAndGuest);

    if (isParty) {
      this.drawIsoBox(ctx, table.gx - 0.72, table.gy - 0.14, gz, 0.28, 0.28, 0.56, "#D8CCC0", "#BDB0A4", "#9E9186");
      this.drawIsoBox(ctx, table.gx + 0.44, table.gy - 0.14, gz, 0.28, 0.28, 0.56, "#D8CCC0", "#BDB0A4", "#9E9186");
    } else {
      this.drawIsoBox(ctx, table.gx - 0.13, table.gy - 0.13, gz, 0.26, 0.26, 0.56, "#D8CCC0", "#BDB0A4", "#9E9186");
    }

    const topColor = isHovered ? "#FFFDF9" : occupancyInfo ? "#FBF6EE" : isParty ? "#FAF3EA" : "#F3ECE3";
    const leftColor = isHovered ? "#E29B83" : isParty ? "#DFA68E" : table.type === "two" ? "#C5D4D2" : "#DECFC0";
    const rightColor = isHovered ? "#C37B64" : isParty ? "#BE836C" : table.type === "two" ? "#A3B6B4" : "#C1B3A6";
    this.drawIsoBox(ctx, table.gx - tw / 2, table.gy - td / 2, gz + 0.54, tw, td, 0.12, topColor, leftColor, rightColor);

    if (isParty && !occupancyInfo && upcomingBooking) {
      const rp = this.iso(table.gx, table.gy, gz + 1.05 + Math.sin(this.ambientClock * 2.2) * 0.05);
      ctx.save();
      ctx.font = `600 ${Math.max(9, Math.round(s * 0.31))}px "Outfit", system-ui, sans-serif`;
      ctx.textAlign = "center";
      const label = `RESERVED · ${upcomingBooking.size} guests`;
      const lw = ctx.measureText(label).width + 14;
      const lh = Math.max(16, s * 0.52);
      ctx.fillStyle = "rgba(255, 250, 240, 0.94)";
      ctx.strokeStyle = "rgba(217, 164, 91, 0.72)";
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(rp.x - lw / 2, rp.y - lh * 0.65, lw, lh, lh / 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#9D6B24";
      ctx.fillText(label, rp.x, rp.y + lh * 0.06);
      ctx.restore();
    }

    if (occupancyInfo) {
      const topCenter = this.iso(table.gx, table.gy, gz + 0.67);
      const { phase, phaseProgress, palette } = occupancyInfo;
      ctx.save();
      const haloR = s * (isParty ? 0.52 : table.type === "two" ? 0.25 : 0.32);

      ctx.strokeStyle = "rgba(180, 165, 148, 0.26)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(topCenter.x, topCenter.y, haloR, haloR * 0.52, 0, 0, Math.PI * 2);
      ctx.stroke();

      const phaseCol =
        phase === "WAIT" ? "#7C9BC1" : phase === "TTS" ? "#D9A45B" : phase === "TTC" ? "#5B8A8A" : "#C97D67";
      ctx.strokeStyle = phaseCol;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.ellipse(
        topCenter.x,
        topCenter.y,
        haloR,
        haloR * 0.52,
        0,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * clamp(phaseProgress, 0, 1)
      );
      ctx.stroke();

      if (phase === "WAIT") {
        const pulse = 0.5 + 0.5 * Math.sin(this.ambientClock * 3.0 + table.id);
        ctx.strokeStyle = `rgba(124, 155, 193, ${0.3 + pulse * 0.45})`;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(
          topCenter.x,
          topCenter.y,
          haloR * (0.55 + pulse * 0.25),
          haloR * 0.52 * (0.55 + pulse * 0.25),
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }

      if ((phase === "TTS" && phaseProgress > 0.45) || phase === "TTC") {
        const dishCount = Math.min(isParty ? 6 : 4, occupancyInfo.seatedCount);
        for (let d = 0; d < dishCount; d++) {
          const a = (d / dishCount) * Math.PI * 2 + 0.5;
          const px = topCenter.x + Math.cos(a) * s * (isParty ? 0.34 : 0.18);
          const py = topCenter.y + Math.sin(a) * s * (isParty ? 0.16 : 0.095);
          ctx.fillStyle = "#FFFFFF";
          ctx.beginPath();
          ctx.ellipse(px, py, s * 0.085, s * 0.048, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = palette.light;
          ctx.beginPath();
          ctx.ellipse(px, py, s * 0.045, s * 0.026, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (phase === "TTS" && phaseProgress > 0.4) {
        ctx.strokeStyle = "rgba(255, 252, 246, 0.65)";
        ctx.lineWidth = 1.25;
        for (let w = -1; w <= 1; w += 2) {
          const phaseOffset = (this.ambientClock * 1.1 + w + table.id) % 1;
          const sx = topCenter.x + w * s * 0.1;
          const sy = topCenter.y - phaseOffset * s * 0.55;
          ctx.globalAlpha = Math.sin(phaseOffset * Math.PI) * 0.7;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.quadraticCurveTo(sx + Math.sin(this.ambientClock * 3 + w) * 3, sy - s * 0.14, sx, sy - s * 0.28);
          ctx.stroke();
        }
      }

      if (phase === "IDLE") {
        const pillY = topCenter.y - s * 0.92 + Math.sin(this.ambientClock * 2.2 + table.id) * 2.2;
        ctx.fillStyle = "rgba(255, 252, 247, 0.92)";
        ctx.strokeStyle = "rgba(201, 125, 103, 0.45)";
        ctx.lineWidth = 1;
        const pw = s * 0.64;
        const ph = s * 0.3;
        ctx.beginPath();
        ctx.roundRect(topCenter.x - pw / 2, pillY - ph / 2, pw, ph, ph / 2);
        ctx.fill();
        ctx.stroke();

        if (phaseProgress > 0.72) {
          ctx.fillStyle = "#D9A45B";
          const dr = s * 0.085;
          ctx.beginPath();
          ctx.moveTo(topCenter.x, pillY - dr);
          ctx.lineTo(topCenter.x + dr, pillY);
          ctx.lineTo(topCenter.x, pillY + dr);
          ctx.lineTo(topCenter.x - dr, pillY);
          ctx.closePath();
          ctx.fill();
        } else {
          for (let dot = -1; dot <= 1; dot++) {
            const pulse = 0.45 + 0.55 * Math.sin(this.ambientClock * 3.4 - dot * 0.8 + table.id);
            ctx.fillStyle = `rgba(140, 106, 98, ${pulse})`;
            ctx.beginPath();
            ctx.arc(topCenter.x + dot * s * 0.15, pillY, s * 0.042, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      ctx.restore();
    }

    frontSeats.forEach(drawChairAndGuest);
  }

  private drawTableBridge(ctx: CanvasRenderingContext2D, tblA: FloorTable, tblB: FloorTable, palette: CloakPalette) {
    const a = this.iso(tblA.gx, tblA.gy, 0.58);
    const b = this.iso(tblB.gx, tblB.gy, 0.58);
    ctx.save();
    ctx.strokeStyle = "#E6D7C5";
    ctx.lineWidth = Math.max(5, this.scale * 0.28);
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();

    ctx.strokeStyle = palette.light;
    ctx.lineWidth = Math.max(2, this.scale * 0.09);
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.restore();
  }

  private drawFriendJoinWhisper(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    count: number,
    extraWait: number,
    progress: number
  ) {
    const p = this.iso(gx, gy, 1.35 + easeOutCubic(progress) * 1.25);
    const alpha = progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.font = `600 ${Math.max(10, Math.round(this.scale * 0.36))}px "Outfit", system-ui, sans-serif`;
    ctx.textAlign = "center";

    const text = `+${count} ${count === 1 ? "friend" : "friends"} · +${extraWait}m`;
    const tw = ctx.measureText(text).width;
    const padX = 8;
    const ph = Math.max(17, this.scale * 0.58);
    ctx.fillStyle = "rgba(244, 248, 252, 0.92)";
    ctx.strokeStyle = "rgba(124, 155, 193, 0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(p.x - tw / 2 - padX, p.y - ph * 0.7, tw + padX * 2, ph, ph / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#48688D";
    ctx.fillText(text, p.x, p.y + ph * 0.02);
    ctx.restore();
  }

  private drawRevenueWhisper(
    ctx: CanvasRenderingContext2D,
    gx: number,
    gy: number,
    amount: number,
    progress: number
  ) {
    const p = this.iso(gx, gy, 1.35 + easeOutCubic(progress) * 1.4);
    const alpha = progress < 0.2 ? progress / 0.2 : 1 - (progress - 0.2) / 0.8;
    ctx.save();
    ctx.globalAlpha = clamp(alpha, 0, 1);
    ctx.font = `600 ${Math.max(11, Math.round(this.scale * 0.44))}px "JetBrains Mono", monospace`;
    ctx.textAlign = "center";

    const text = `+${formatAmount(amount, this.currency)}`;
    const tw = ctx.measureText(text).width;
    const padX = 8;
    const ph = Math.max(18, this.scale * 0.64);
    ctx.fillStyle = "rgba(255, 251, 245, 0.88)";
    ctx.strokeStyle = "rgba(91, 138, 138, 0.4)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(p.x - tw / 2 - padX, p.y - ph * 0.7, tw + padX * 2, ph, ph / 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#3E6B69";
    ctx.fillText(text, p.x, p.y + ph * 0.02);
    ctx.restore();
  }

  private drawRejectedRipple(ctx: CanvasRenderingContext2D, progress: number, groupSize: number) {
    const p = this.iso(2.1, 10.6, 1.9);
    const alpha = Math.sin(clamp(progress, 0, 1) * Math.PI);
    const r = this.scale * (0.28 + easeOutCubic(progress) * 0.55);

    ctx.save();
    ctx.globalAlpha = alpha * 0.85;
    ctx.strokeStyle = "#C96D56";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = `600 ${Math.max(10, Math.round(this.scale * 0.36))}px "Outfit", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = "#A9503B";
    ctx.fillText(`Full · ${groupSize} turned away`, p.x, p.y - r - 6);
    ctx.restore();
  }

  render(dtSeconds = 0.016) {
    this.ambientClock += dtSeconds;
    const ctx = this.ctx;
    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    const totalMins = this.dayData ? this.dayData.opsMinutes : 600;
    const dayProgress = clamp(this.simTime / Math.max(1, totalMins), 0, 1);
    const eveningWarmth = clamp((dayProgress - 0.58) / 0.42, 0, 1);

    this.drawBackdrop(ctx, dayProgress);
    this.drawIslandPlinth(ctx, eveningWarmth);
    this.drawBackArchitecture(ctx, eveningWarmth);

    this.tableScreenBounds = [];
    const walkDuration = 2.6;
    const tableOccupancy = new Map<number, TableOccupancyInfo>();
    const renderables: { depth: number; draw: () => void }[] = [];
    const joinedBridges: { tblA: FloorTable; tblB: FloorTable; palette: CloakPalette }[] = [];
    const friendWhispers: { gx: number; gy: number; count: number; extraWait: number; progress: number }[] = [];
    const revenueWhispers: { gx: number; gy: number; amount: number; progress: number }[] = [];
    const rejectedRipples: { progress: number; groupSize: number }[] = [];

    const staffCount = this.params && Number.isFinite(this.params.STAFF_COUNT) ? this.params.STAFF_COUNT : 8;
    const waiterCount = staffCount === 0 ? 0 : Math.max(1, Math.min(4, Math.ceil(staffCount / 4)));
    const stationXs = [2.2, 3.6, 4.9, 6.0];
    const waiterStates = Array.from({ length: waiterCount }, (_, wi) => ({
      home: { gx: stationXs[wi], gy: 1.95 },
      busy: false,
      pos: { gx: stationXs[wi], gy: 1.95 },
      carrying: false,
      bob: 0,
    }));

    for (const item of this.assignments) {
      const { group, palette, allocated, joinedTables, friendJoin, waiterIndex } = item;
      const t = this.simTime;

      if (t < group.arriveTime - walkDuration || t > group.leaveTime + walkDuration + 6) continue;

      if (t >= group.leaveTime && t <= group.leaveTime + 7.5 && group.groupExpense > 0) {
        const primaryTable = this.tables[allocated[0].tableIndex];
        if (primaryTable) {
          revenueWhispers.push({
            gx: primaryTable.gx,
            gy: primaryTable.gy,
            amount: group.groupExpense,
            progress: (t - group.leaveTime) / 7.5,
          });
        }
      }

      if (friendJoin && t >= friendJoin.joinTime && t <= friendJoin.joinTime + 6.5) {
        const ft = this.tables[friendJoin.tableIndex];
        if (ft) {
          friendWhispers.push({
            gx: ft.gx,
            gy: ft.gy,
            count: friendJoin.count,
            extraWait: friendJoin.extraWait,
            progress: (t - friendJoin.joinTime) / 6.5,
          });
        }
      }

      if (friendJoin && t >= friendJoin.joinTime - walkDuration && t < friendJoin.joinTime) {
        const fWalkT = clamp((t - (friendJoin.joinTime - walkDuration)) / walkDuration, 0, 1);
        const ft = this.tables[friendJoin.tableIndex];
        if (ft) {
          const path = [
            { gx: 2.0, gy: 12.6, gz: -0.95 },
            { gx: 2.0, gy: 11.0, gz: 0 },
            { gx: 1.45, gy: 9.8, gz: 0 },
            { gx: 1.45, gy: ft.aislePoint.gy, gz: 0 },
            { gx: ft.gx, gy: ft.aislePoint.gy, gz: 0 },
            { gx: ft.gx, gy: ft.gy, gz: ft.gz || 0 },
          ];
          for (let fIdx = 0; fIdx < friendJoin.count; fIdx++) {
            const memberT = clamp(fWalkT - fIdx * 0.06, 0, 1);
            const pos = samplePath(path, memberT);
            const stepBob = Math.abs(Math.sin(memberT * Math.PI * 10 + fIdx)) * 1.1;
            renderables.push({
              depth: pos.gx + pos.gy + 0.05,
              draw: () =>
                this.drawFigure(ctx, pos.gx, pos.gy, pos.gz, palette, {
                  isLeader: false,
                  bob: stepBob,
                  alpha: clamp(memberT * 5, 0.15, 1),
                }),
            });
          }
        }
      }

      if (t < group.arriveTime) {
        const walkT = clamp((t - (group.arriveTime - walkDuration)) / walkDuration, 0, 1);
        for (const alloc of allocated) {
          const walkCount = typeof alloc.initialSeatCount === "number" ? alloc.initialSeatCount : alloc.seatCount;
          const tbl = this.tables[alloc.tableIndex];
          if (!tbl) continue;
          const path = [
            { gx: 2.0, gy: 12.6, gz: -0.95 },
            { gx: 2.0, gy: 11.0, gz: 0 },
            { gx: 1.45, gy: 9.8, gz: 0 },
            { gx: 1.45, gy: tbl.aislePoint.gy, gz: 0 },
            { gx: tbl.gx, gy: tbl.aislePoint.gy, gz: 0 },
            { gx: tbl.gx, gy: tbl.gy, gz: tbl.gz || 0 },
          ];
          for (let gIdx = 0; gIdx < walkCount; gIdx++) {
            const memberT = clamp(walkT - gIdx * 0.055, 0, 1);
            const pos = samplePath(path, memberT);
            const stepBob = Math.abs(Math.sin(memberT * Math.PI * 10 + gIdx)) * 1.1;
            renderables.push({
              depth: pos.gx + pos.gy + 0.05,
              draw: () =>
                this.drawFigure(ctx, pos.gx, pos.gy, pos.gz, palette, {
                  isLeader: gIdx === 0,
                  bob: stepBob,
                  alpha: clamp(memberT * 5, 0.15, 1),
                }),
            });
          }
        }
        continue;
      }

      if (t >= group.arriveTime && t < group.leaveTime) {
        const friendsArrivedYet = !friendJoin || t >= friendJoin.joinTime;
        let phase: TableOccupancyInfo["phase"];
        let phaseProgress: number;
        if (!friendsArrivedYet && friendJoin) {
          phase = "WAIT";
          phaseProgress = (t - group.arriveTime) / Math.max(0.1, friendJoin.joinTime - group.arriveTime);
        } else if (t < group.serveEnd) {
          const serveStart = friendJoin ? friendJoin.joinTime : group.arriveTime;
          phase = "TTS";
          phaseProgress = (t - serveStart) / Math.max(0.1, group.serveEnd - serveStart);
        } else if (t < group.consumeEnd) {
          phase = "TTC";
          phaseProgress = (t - group.serveEnd) / Math.max(0.1, group.consumeEnd - group.serveEnd);
        } else {
          phase = "IDLE";
          phaseProgress = (t - group.consumeEnd) / Math.max(0.1, group.leaveTime - group.consumeEnd);
        }

        if (joinedTables && joinedTables.length > 1) {
          for (let j = 0; j < joinedTables.length - 1; j++) {
            const tA = this.tables[joinedTables[j]];
            const tB = this.tables[joinedTables[j + 1]];
            if (tA && tB) joinedBridges.push({ tblA: tA, tblB: tB, palette });
          }
        }

        for (const alloc of allocated) {
          const tbl = this.tables[alloc.tableIndex];
          if (!tbl) continue;
          const currentCount = friendsArrivedYet
            ? alloc.seatCount
            : typeof alloc.initialSeatCount === "number"
              ? alloc.initialSeatCount
              : alloc.seatCount;
          tableOccupancy.set(alloc.tableIndex, {
            group,
            palette,
            seatedCount: currentCount,
            lockedSeats: Math.max(0, tbl.seats - currentCount),
            isDiscreteTable: Boolean(group.isDiscreteTable),
            joinedCount: joinedTables ? joinedTables.length : 1,
            friendJoinActive: Boolean(friendJoin && friendsArrivedYet),
            friendWaiting: Boolean(friendJoin && !friendsArrivedYet),
            extraWait: friendJoin ? friendJoin.extraWait : 0,
            phase,
            phaseProgress,
            remainingMins: Math.max(0, group.leaveTime - t),
          });
        }

        const wSlot = waiterStates.length > 0 ? waiterIndex % waiterStates.length : -1;
        if (phase === "TTS" && wSlot >= 0 && !waiterStates[wSlot].busy && allocated.length > 0) {
          const w = waiterStates[wSlot];
          const tbl = this.tables[allocated[0].tableIndex];
          if (tbl) {
            const toTablePath = [
              { gx: w.home.gx, gy: w.home.gy, gz: 0 },
              { gx: tbl.aislePoint.gx, gy: 2.15, gz: 0 },
              { gx: tbl.waiterSpot.gx, gy: tbl.waiterSpot.gy, gz: 0 },
            ];
            if (phaseProgress < 0.42) {
              const wt = phaseProgress / 0.42;
              w.pos = samplePath(toTablePath, wt);
              w.carrying = true;
              w.bob = Math.abs(Math.sin(wt * Math.PI * 8)) * 0.9;
              w.busy = true;
            } else if (phaseProgress < 0.56) {
              w.pos = { gx: tbl.waiterSpot.gx, gy: tbl.waiterSpot.gy };
              w.carrying = false;
              w.bob = 0;
              w.busy = true;
            } else if (phaseProgress < 0.92) {
              const wt = (phaseProgress - 0.56) / 0.36;
              w.pos = samplePath([...toTablePath].reverse(), wt);
              w.carrying = false;
              w.bob = Math.abs(Math.sin(wt * Math.PI * 8)) * 0.9;
              w.busy = true;
            }
          }
        }
        continue;
      }

      if (t >= group.leaveTime && t <= group.leaveTime + walkDuration) {
        const walkT = clamp((t - group.leaveTime) / walkDuration, 0, 1);
        for (const alloc of allocated) {
          const tbl = this.tables[alloc.tableIndex];
          if (!tbl) continue;
          const path = [
            { gx: tbl.gx, gy: tbl.gy, gz: tbl.gz || 0 },
            { gx: tbl.gx, gy: tbl.aislePoint.gy, gz: 0 },
            { gx: 10.9, gy: tbl.aislePoint.gy, gz: 0 },
            { gx: 10.9, gy: 8.9, gz: 0 },
            { gx: 12.1, gy: 8.9, gz: 0 },
            { gx: 13.7, gy: 8.9, gz: -0.95 },
          ];
          for (let gIdx = 0; gIdx < alloc.seatCount; gIdx++) {
            const memberT = clamp(walkT - gIdx * 0.055, 0, 1);
            const pos = samplePath(path, memberT);
            const stepBob = Math.abs(Math.sin(memberT * Math.PI * 10 + gIdx)) * 1.1;
            renderables.push({
              depth: pos.gx + pos.gy + 0.05,
              draw: () =>
                this.drawFigure(ctx, pos.gx, pos.gy, pos.gz, palette, {
                  isLeader: gIdx === 0,
                  bob: stepBob,
                  alpha: clamp((1 - memberT) * 4.5, 0, 1),
                }),
            });
          }
        }
      }
    }

    if (this.dayData && this.dayData.rejectedArrivals) {
      for (let rIdx = 0; rIdx < this.dayData.rejectedArrivals.length; rIdx++) {
        const rej = this.dayData.rejectedArrivals[rIdx];
        const dtRej = this.simTime - rej.time;
        if (dtRej < -1.8 || dtRej > 3.2) continue;

        const pal = GROUP_PALETTES[(rIdx + 3) % GROUP_PALETTES.length];
        const visCount = Math.min(4, rej.groupSize);
        let pathT: number;
        if (dtRej < 0) {
          pathT = (dtRej + 1.8) / 1.8;
        } else if (dtRej < 1.1) {
          pathT = 1;
          rejectedRipples.push({ progress: dtRej / 1.1, groupSize: rej.groupSize });
        } else {
          pathT = 1 - (dtRej - 1.1) / 2.1;
        }
        const approachPath = [
          { gx: 2.05, gy: 12.7, gz: -0.95 },
          { gx: 2.05, gy: 11.2, gz: 0 },
        ];
        for (let m = 0; m < visCount; m++) {
          const mt = clamp(pathT - m * 0.08, 0, 1);
          const pos = samplePath(approachPath, mt);
          const lateral = (m - (visCount - 1) / 2) * 0.28;
          renderables.push({
            depth: pos.gx + lateral + pos.gy + 0.1,
            draw: () =>
              this.drawFigure(ctx, pos.gx + lateral, pos.gy, pos.gz, pal, {
                isLeader: m === 0,
                bob: dtRej >= 0 && dtRej < 1.1 ? 0 : Math.abs(Math.sin(mt * Math.PI * 6)) * 0.9,
                alpha: clamp(mt * 3.5, 0.15, 0.9),
              }),
          });
        }
      }
    }

    for (const w of waiterStates) {
      const idleSway = w.busy ? w.bob : Math.sin(this.ambientClock * 1.6) * 0.12;
      renderables.push({
        depth: w.pos.gx + w.pos.gy + 0.06,
        draw: () =>
          this.drawFigure(ctx, w.pos.gx, w.pos.gy, 0, GROUP_PALETTES[0], {
            isWaiter: true,
            carryingTray: w.carrying,
            bob: idleSway,
          }),
      });
    }

    for (const br of joinedBridges) {
      renderables.push({
        depth: (br.tblA.gx + br.tblA.gy + br.tblB.gx + br.tblB.gy) / 2 - 0.15,
        draw: () => this.drawTableBridge(ctx, br.tblA, br.tblB, br.palette),
      });
    }

    let upcomingPartyBooking: AdvanceBooking | null = null;
    if (this.dayData && this.dayData.advanceBookings) {
      for (const bk of this.dayData.advanceBookings) {
        if (this.simTime >= bk.reserveWindowStart && this.simTime < bk.arriveTime) {
          upcomingPartyBooking = bk;
          break;
        }
      }
    }

    for (let ti = 0; ti < this.tables.length; ti++) {
      const table = this.tables[ti];
      const occ = tableOccupancy.get(ti) || null;
      const bk = table.type === "party" ? upcomingPartyBooking : null;
      renderables.push({
        depth: table.gx + table.gy,
        draw: () => this.drawTableAssembly(ctx, table, occ, bk),
      });
    }

    const planters = [
      { gx: 0.75, gy: 1.2 },
      { gx: 11.25, gy: 1.0 },
      { gx: 0.75, gy: 10.2 },
      { gx: 11.3, gy: 10.35 },
    ];
    for (const pl of planters) {
      renderables.push({
        depth: pl.gx + pl.gy,
        draw: () => this.drawCypressPlanter(ctx, pl.gx, pl.gy),
      });
    }

    renderables.push({
      depth: 2.1 + 11.15,
      draw: () => this.drawArchwayPortal(ctx, 1.15, 11.0, "x", "#D98C73", "ENTRANCE"),
    });
    renderables.push({
      depth: 12.15 + 8.9,
      draw: () => this.drawArchwayPortal(ctx, 12.0, 8.05, "y", "#7AA4A1", "EXIT"),
    });

    renderables.sort((a, b) => a.depth - b.depth);
    for (const r of renderables) r.draw();

    for (const fw of friendWhispers) {
      this.drawFriendJoinWhisper(ctx, fw.gx, fw.gy, fw.count, fw.extraWait, fw.progress);
    }
    for (const w of revenueWhispers) {
      this.drawRevenueWhisper(ctx, w.gx, w.gy, w.amount, w.progress);
    }
    for (const r of rejectedRipples) {
      this.drawRejectedRipple(ctx, r.progress, r.groupSize);
    }

    ctx.restore();
  }
}
