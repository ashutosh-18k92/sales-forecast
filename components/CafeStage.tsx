"use client";

import { useEffect, useRef, useState } from "react";
import { IsometricCafeRenderer, TableHoverHit } from "@/lib/isometric-cafe";
import { CurrencyCode, DayResult, SimulationParams, formatAmount, formatClock } from "@/lib/simulation";

interface CafeStageProps {
  day: DayResult;
  totalDays: number;
  params: SimulationParams;
  currency: CurrencyCode;
  simTime: number;
  playing: boolean;
  speed: number;
  tourMonth: boolean;
  onScrub: (minutes: number) => void;
  onTogglePlay: () => void;
  onPrevDay: () => void;
  onNextDay: () => void;
  onChangeSpeed: (speed: number) => void;
  onToggleTourMonth: () => void;
  onTickFrame: (dtSeconds: number) => void;
}

const SPEED_OPTIONS = [
  { label: "1×", value: 3 },
  { label: "3×", value: 9 },
  { label: "8×", value: 24 },
  { label: "20×", value: 60 },
];

export default function CafeStage({
  day,
  totalDays,
  params,
  currency,
  simTime,
  playing,
  speed,
  tourMonth,
  onScrub,
  onTogglePlay,
  onPrevDay,
  onNextDay,
  onChangeSpeed,
  onToggleTourMonth,
  onTickFrame,
}: CafeStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<IsometricCafeRenderer | null>(null);
  const tickRef = useRef(onTickFrame);
  tickRef.current = onTickFrame;

  const [hoverHit, setHoverHit] = useState<TableHoverHit | null>(null);

  // Initialize Monument Valley canvas renderer once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new IsometricCafeRenderer(canvas, {
      onHoverTable: (hit) => setHoverHit(hit),
    });
    rendererRef.current = renderer;

    let rafId = 0;
    let lastMs = 0;
    const loop = (nowMs: number) => {
      const dt = lastMs ? Math.min(0.05, (nowMs - lastMs) / 1000) : 0.016;
      lastMs = nowMs;
      tickRef.current(dt);
      renderer.render(dt);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      renderer.destroy();
      rendererRef.current = null;
    };
  }, []);

  // Sync day & params into renderer
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    renderer.setDay(day, params);
  }, [day, params]);

  // Sync currency
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    renderer.setCurrency(currency);
  }, [currency]);

  // Sync simTime
  useEffect(() => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    renderer.setSimTime(simTime);
  }, [simTime]);

  const minIdx = Math.max(0, Math.min(day.opsMinutes, Math.floor(simTime)));
  const freeSeats = day.capacityTimeline[minIdx] ?? day.capacity;
  const occupiedSeats = Math.max(0, day.capacity - freeSeats);
  const blockedSeats = day.blockedSeatsTimeline ? day.blockedSeatsTimeline[minIdx] || 0 : 0;
  const liveRev = day.revenueTimeline[minIdx] || 0;

  let seatedSoFar = 0;
  for (const r of day.rows) {
    if (r.isIngress && r.ingressSize > 0 && r.time <= simTime) seatedSoFar++;
  }
  let rejSoFar = 0;
  for (const r of day.rejectedArrivals) {
    if (r.time <= simTime) rejSoFar++;
  }

  const phaseNames: Record<string, string> = {
    WAIT: "Waiting for Friends",
    TTS: "Serving (TTS)",
    TTC: "Dining (TTC)",
    IDLE: "Gossip & Billing (Idle)",
  };

  return (
    <section className="stage-card" aria-label="Isometric restaurant simulation">
      <div className="stage-header">
        <div className="stage-status-pills">
          <span className="status-pill pill-day">
            Day {day.dayNumber} / {totalDays}
          </span>
          <span className="status-pill pill-clock">{formatClock(simTime)}</span>
          <span className="status-pill pill-seats">
            {day.seatingMode === "tables" && blockedSeats > 0
              ? `${occupiedSeats} / ${day.capacity} seats · ${blockedSeats} locked`
              : `${occupiedSeats} / ${day.capacity} seats`}
          </span>
        </div>
        <div className="phase-legend" aria-label="Dining phase legend">
          <span className="legend-item">
            <i className="dot dot-wait" /> Waiting
          </span>
          <span className="legend-item">
            <i className="dot dot-tts" /> Serving
          </span>
          <span className="legend-item">
            <i className="dot dot-ttc" /> Dining
          </span>
          <span className="legend-item">
            <i className="dot dot-idle" /> Gossip &amp; Bill
          </span>
        </div>
      </div>

      <div className="canvas-viewport">
        <canvas ref={canvasRef} id="cafeCanvas" aria-label="Animated isometric restaurant floor" />

        <div className="stage-live-ticker">
          <div className="ticker-item">
            <span className="ticker-label">Dining Sales (Live)</span>
            <strong className="ticker-value">{formatAmount(liveRev, currency)}</strong>
          </div>
          <div className="ticker-divider" />
          <div className="ticker-item">
            <span className="ticker-label">Seated / Turned Away</span>
            <strong className="ticker-value">
              {seatedSoFar} / {rejSoFar}
            </strong>
          </div>
        </div>

        {hoverHit && (
          <div
            className="table-tooltip"
            role="status"
            style={{
              left: `${Math.min((typeof window !== "undefined" ? window.innerWidth : 1200) - 230, hoverHit.clientX + 14)}px`,
              top: `${Math.max(14, hoverHit.clientY - 88)}px`,
            }}
          >
            {hoverHit.occupancy ? (
              <>
                <div>
                  <strong>
                    {hoverHit.table.label || `Table #${hoverHit.table.id}`}
                    {hoverHit.occupancy.joinedCount > 1 ? ` (Joined ×${hoverHit.occupancy.joinedCount})` : ""}
                  </strong>
                  {hoverHit.occupancy.group.isAdvanceBooking ? " · Advance Booking" : ""} ·{" "}
                  {hoverHit.occupancy.seatedCount}/{hoverHit.table.seats} seats
                </div>
                <div>Phase: {phaseNames[hoverHit.occupancy.phase] || hoverHit.occupancy.phase}</div>
                {hoverHit.occupancy.isDiscreteTable && hoverHit.occupancy.lockedSeats > 0 && (
                  <div>Locked spare seats: {hoverHit.occupancy.lockedSeats} (private)</div>
                )}
                {hoverHit.occupancy.friendJoinActive && (
                  <div>Friends joined (+{hoverHit.occupancy.extraWait}m wait)</div>
                )}
                <div>Departs in: {Math.ceil(hoverHit.occupancy.remainingMins)} min</div>
                <div>
                  Group Bill: {formatAmount(hoverHit.occupancy.group.groupExpense, currency)} (
                  {formatAmount(hoverHit.occupancy.group.unitExpense, currency)}/person)
                </div>
              </>
            ) : hoverHit.upcomingBooking ? (
              <>
                <div>
                  <strong>{hoverHit.table.label || `Table #${hoverHit.table.id}`}</strong> · Reserved (
                  {hoverHit.table.seats} seats)
                </div>
                <div>
                  Advance party of {hoverHit.upcomingBooking.size} arriving at{" "}
                  {formatClock(hoverHit.upcomingBooking.arriveTime)}
                </div>
              </>
            ) : (
              <>
                <div>
                  <strong>{hoverHit.table.label || `Table #${hoverHit.table.id}`}</strong> · Open (
                  {hoverHit.table.seats} seats)
                </div>
                <div>
                  {hoverHit.table.type === "party" ? "for 10+ get-togethers" : "Awaiting next arriving group"}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <div className="playback-bar">
        <div className="playback-buttons">
          <button type="button" className="icon-btn" title="Previous day" aria-label="Previous day" onClick={onPrevDay}>
            ‹
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-play"
            title="Play or pause simulation"
            aria-label="Play or pause"
            onClick={onTogglePlay}
          >
            {playing ? "❚❚" : "▶"}
          </button>
          <button type="button" className="icon-btn" title="Next day" aria-label="Next day" onClick={onNextDay}>
            ›
          </button>
        </div>

        <div className="scrubber-wrap">
          <input
            type="range"
            className="scrubber"
            min={0}
            max={day.opsMinutes}
            step={0.5}
            value={Math.min(day.opsMinutes, simTime)}
            aria-label="Simulation timeline scrubber"
            onChange={(e) => onScrub(Number(e.target.value))}
          />
          <div className="scrubber-meta">
            <span>{minIdx}m</span>
            <span>
              ingress {day.avg_ingress}m · egress {day.avg_egress}m
            </span>
            <span>{day.opsMinutes}m</span>
          </div>
        </div>

        <div className="speed-controls" role="group" aria-label="Simulation playback speed">
          {SPEED_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`speed-btn${speed === opt.value ? " active" : ""}`}
              onClick={() => onChangeSpeed(opt.value)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`btn btn-subtle${tourMonth ? " active" : ""}`}
          title="Auto-cycle quickly through all operating days"
          onClick={onToggleTourMonth}
        >
          ▶ Tour Month
        </button>
      </div>
    </section>
  );
}
