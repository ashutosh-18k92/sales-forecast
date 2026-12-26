"use client";

import { useMemo } from "react";
import type { TableHoverHit } from "@/lib/isometric-cafe";
import { type CurrencyCode, type DayResult, formatAmount, formatClock } from "@/lib/simulation";
import { useSimulationStore } from "@/store/simulationStore";
import type { ActionButtonData } from "@/components/ui/ActionButton";
import type { HoverTooltipCardData } from "@/components/ui/HoverTooltipCard";
import type { LegendListData } from "@/components/ui/LegendList";
import type { LiveTickerItem } from "@/components/ui/LiveTicker";
import type { StatusPillItem } from "@/components/ui/StatusPills";

export interface SpeedOption {
  label: string;
  value: number;
}

export const STAGE_SPEED_OPTIONS: SpeedOption[] = [
  { label: "1×", value: 3 },
  { label: "3×", value: 9 },
  { label: "8×", value: 24 },
  { label: "20×", value: 60 },
];

export const STAGE_PHASE_LEGEND: LegendListData = {
  ariaLabel: "Dining phase legend",
  items: [
    { id: "wait", label: "Waiting", dotClassName: "dot-wait" },
    { id: "tts", label: "Serving", dotClassName: "dot-tts" },
    { id: "ttc", label: "Dining", dotClassName: "dot-ttc" },
    { id: "idle", label: "Gossip & Bill", dotClassName: "dot-idle" },
  ],
};

const PHASE_NAMES: Record<string, string> = {
  WAIT: "Waiting for Friends",
  TTS: "Serving (TTS)",
  TTC: "Dining (TTC)",
  IDLE: "Gossip & Billing (Idle)",
};

export interface StageHeaderData {
  pills: StatusPillItem[];
  legend: LegendListData;
}

export interface StagePlaybackData {
  playing: boolean;
  speed: number;
  speedOptions: SpeedOption[];
  scrubberValue: number;
  opsMinutes: number;
  currentMinuteLabel: string;
  rhythmLabel: string;
  maxMinuteLabel: string;
  tourMonthButton: ActionButtonData;
}

function clampMinute(day: DayResult, minute: number): number {
  return Math.max(0, Math.min(day.opsMinutes, Math.floor(minute)));
}

/**
 * Pure mapper for Stage header pills and dining-phase legend.
 */
export function buildStageHeaderData(
  day: DayResult,
  totalDays: number,
  minute: number
): StageHeaderData {
  const minIdx = clampMinute(day, minute);
  const freeSeats = day.capacityTimeline[minIdx] ?? day.capacity;
  const occupiedSeats = Math.max(0, day.capacity - freeSeats);
  const blockedSeats = day.blockedSeatsTimeline ? day.blockedSeatsTimeline[minIdx] || 0 : 0;

  const seatsText =
    day.seatingMode === "tables" && blockedSeats > 0
      ? `${occupiedSeats} / ${day.capacity} seats · ${blockedSeats} locked`
      : `${occupiedSeats} / ${day.capacity} seats`;

  return {
    pills: [
      { id: "day", text: `Day ${day.dayNumber} / ${totalDays}`, tone: "day" },
      { id: "clock", text: formatClock(minIdx), tone: "neutral" },
      { id: "seats", text: seatsText, tone: "seats" },
    ],
    legend: STAGE_PHASE_LEGEND,
  };
}

/**
 * Pure mapper for the floating live sales / seated-vs-turned-away ticker.
 */
export function buildStageTickerData(
  day: DayResult,
  minute: number,
  currency: CurrencyCode
): LiveTickerItem[] {
  const minIdx = clampMinute(day, minute);
  const liveRev = day.revenueTimeline[minIdx] || 0;

  let seatedSoFar = 0;
  for (const r of day.rows) {
    if (r.isIngress && r.ingressSize > 0 && r.time <= minIdx) seatedSoFar++;
  }
  let rejSoFar = 0;
  for (const r of day.rejectedArrivals) {
    if (r.time <= minIdx) rejSoFar++;
  }

  return [
    { id: "live-sales", label: "Dining Sales (Live)", value: formatAmount(liveRev, currency) },
    { id: "seated-rej", label: "Seated / Turned Away", value: `${seatedSoFar} / ${rejSoFar}` },
  ];
}

/**
 * Pure mapper converting a canvas table hover hit into a domain-agnostic tooltip object.
 */
export function buildHoverTooltipData(
  hit: TableHoverHit | null,
  currency: CurrencyCode,
  viewportWidth = 1200
): HoverTooltipCardData | null {
  if (!hit) return null;

  const left = Math.min(viewportWidth - 230, hit.clientX + 14);
  const top = Math.max(14, hit.clientY - 88);
  const baseLabel = hit.table.label || `Table #${hit.table.id}`;

  if (hit.occupancy) {
    const occ = hit.occupancy;
    const title = occ.joinedCount > 1 ? `${baseLabel} (Joined ×${occ.joinedCount})` : baseLabel;
    const titleSuffix = `${occ.group.isAdvanceBooking ? " · Advance Booking" : ""} · ${occ.seatedCount}/${hit.table.seats} seats`;
    const lines: string[] = [`Phase: ${PHASE_NAMES[occ.phase] || occ.phase}`];

    if (occ.isDiscreteTable && occ.lockedSeats > 0) {
      lines.push(`Locked spare seats: ${occ.lockedSeats} (private)`);
    }
    if (occ.friendJoinActive) {
      lines.push(`Friends joined (+${occ.extraWait}m wait)`);
    }
    lines.push(`Departs in: ${Math.ceil(occ.remainingMins)} min`);
    lines.push(
      `Group Bill: ${formatAmount(occ.group.groupExpense, currency)} (${formatAmount(
        occ.group.unitExpense,
        currency
      )}/person)`
    );

    return { title, titleSuffix, lines, left, top };
  }

  if (hit.upcomingBooking) {
    return {
      title: baseLabel,
      titleSuffix: ` · Reserved (${hit.table.seats} seats)`,
      lines: [
        `Advance party of ${hit.upcomingBooking.size} arriving at ${formatClock(
          hit.upcomingBooking.arriveTime
        )}`,
      ],
      left,
      top,
    };
  }

  return {
    title: baseLabel,
    titleSuffix: ` · Open (${hit.table.seats} seats)`,
    lines: [hit.table.type === "party" ? "for 10+ get-togethers" : "Awaiting next arriving group"],
    left,
    top,
  };
}

/**
 * Pure mapper for the playback bar scrubber, speed options, and Tour Month button.
 */
export function buildPlaybackBarData(
  day: DayResult,
  scrubberTime: number,
  playing: boolean,
  speed: number,
  tourMonth: boolean
): StagePlaybackData {
  const minIdx = clampMinute(day, scrubberTime);

  return {
    playing,
    speed,
    speedOptions: STAGE_SPEED_OPTIONS,
    scrubberValue: Math.min(day.opsMinutes, Math.max(0, scrubberTime)),
    opsMinutes: day.opsMinutes,
    currentMinuteLabel: `${minIdx}m`,
    rhythmLabel: `ingress ${day.avg_ingress}m · egress ${day.avg_egress}m`,
    maxMinuteLabel: `${day.opsMinutes}m`,
    tourMonthButton: {
      id: "tour-month",
      label: "▶ Tour Month",
      title: "Auto-cycle quickly through all operating days",
      variant: "subtle",
      active: tourMonth,
    },
  };
}

/**
 * Subscribes only to integer-minute updates so header pills update once per simulated minute.
 */
export function useStageHeaderModel(): StageHeaderData | null {
  const day = useSimulationStore((s) => {
    if (!s.simResult) return null;
    return s.simResult.days[s.selectedDayIdx] ?? s.simResult.days[0] ?? null;
  });
  const totalDays = useSimulationStore((s) => s.simResult?.days.length ?? 0);
  const minuteIdx = useSimulationStore((s) => Math.floor(s.simTime));

  return useMemo(() => {
    if (!day) return null;
    return buildStageHeaderData(day, totalDays, minuteIdx);
  }, [day, totalDays, minuteIdx]);
}

/**
 * Subscribes only to integer-minute updates so the live ticker updates cleanly without 60 FPS churn.
 */
export function useStageTickerModel(): LiveTickerItem[] {
  const day = useSimulationStore((s) => {
    if (!s.simResult) return null;
    return s.simResult.days[s.selectedDayIdx] ?? s.simResult.days[0] ?? null;
  });
  const currency = useSimulationStore((s) => s.currency);
  const minuteIdx = useSimulationStore((s) => Math.floor(s.simTime));

  return useMemo(() => {
    if (!day) return [];
    return buildStageTickerData(day, minuteIdx, currency);
  }, [day, minuteIdx, currency]);
}

/**
 * Subscribes only to table hover state & currency.
 */
export function useStageHoverTooltipModel(): HoverTooltipCardData | null {
  const hoverHit = useSimulationStore((s) => s.hoverHit);
  const currency = useSimulationStore((s) => s.currency);

  return useMemo(() => {
    const viewportW = typeof window !== "undefined" ? window.innerWidth : 1200;
    return buildHoverTooltipData(hoverHit, currency, viewportW);
  }, [hoverHit, currency]);
}

/**
 * Subscribes to quantized 0.5-min scrubber ticks (matching input step=0.5) & playback controls.
 */
export function useStagePlaybackModel() {
  const day = useSimulationStore((s) => {
    if (!s.simResult) return null;
    return s.simResult.days[s.selectedDayIdx] ?? s.simResult.days[0] ?? null;
  });
  const scrubberTime = useSimulationStore((s) => Math.round(s.simTime * 2) / 2);
  const playing = useSimulationStore((s) => s.playing);
  const speed = useSimulationStore((s) => s.speed);
  const tourMonth = useSimulationStore((s) => s.tourMonth);

  const scrub = useSimulationStore((s) => s.scrub);
  const togglePlay = useSimulationStore((s) => s.togglePlay);
  const prevDay = useSimulationStore((s) => s.prevDay);
  const nextDay = useSimulationStore((s) => s.nextDay);
  const changeSpeed = useSimulationStore((s) => s.changeSpeed);
  const toggleTourMonth = useSimulationStore((s) => s.toggleTourMonth);

  const data = useMemo(() => {
    if (!day) return null;
    return buildPlaybackBarData(day, scrubberTime, playing, speed, tourMonth);
  }, [day, scrubberTime, playing, speed, tourMonth]);

  return { data, scrub, togglePlay, prevDay, nextDay, changeSpeed, toggleTourMonth };
}
