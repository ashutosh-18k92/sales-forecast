"use client";

import { useEffect, useRef } from "react";
import { DailySalesChart, OccupancyChart } from "@/lib/charts";
import { CurrencyCode, DayResult, formatAmount, formatClock } from "@/lib/simulation";

interface AnalyticsSectionProps {
  days: DayResult[];
  selectedDayIdx: number;
  simTime: number;
  currency: CurrencyCode;
  onScrub: (minutes: number) => void;
  onSelectDay: (dayIdx: number) => void;
}

export default function AnalyticsSection({
  days,
  selectedDayIdx,
  simTime,
  currency,
  onScrub,
  onSelectDay,
}: AnalyticsSectionProps) {
  const occCanvasRef = useRef<HTMLCanvasElement>(null);
  const salesCanvasRef = useRef<HTMLCanvasElement>(null);
  const occChartRef = useRef<OccupancyChart | null>(null);
  const salesChartRef = useRef<DailySalesChart | null>(null);

  const scrubRef = useRef(onScrub);
  scrubRef.current = onScrub;
  const selectDayRef = useRef(onSelectDay);
  selectDayRef.current = onSelectDay;

  const day = days[selectedDayIdx] || days[0];

  useEffect(() => {
    if (!occCanvasRef.current || !salesCanvasRef.current) return;
    const occChart = new OccupancyChart(occCanvasRef.current, (m) => scrubRef.current(m));
    const salesChart = new DailySalesChart(salesCanvasRef.current, (idx) => selectDayRef.current(idx));
    occChartRef.current = occChart;
    salesChartRef.current = salesChart;

    const handleResize = () => {
      occChart.render();
      salesChart.render();
    };
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("resize", handleResize);
      occChart.destroy();
      salesChart.destroy();
    };
  }, []);

  useEffect(() => {
    occChartRef.current?.setDay(day);
  }, [day]);

  useEffect(() => {
    occChartRef.current?.setSimTime(simTime);
  }, [simTime]);

  useEffect(() => {
    salesChartRef.current?.setData(days, selectedDayIdx, currency);
  }, [days, selectedDayIdx, currency]);

  if (!day) return null;

  return (
    <>
      <section className="charts-grid" aria-label="Simulation analytics charts">
        <article className="chart-card">
          <div className="chart-header">
            <div>
              <h2>Seat Occupancy Timeline</h2>
              <p>Teal = seated guests · Ochre band = locked spare seats · Click/drag to scrub</p>
            </div>
            <span className="chart-pill">
              Day {day.dayNumber} · {day.capacity} seats
            </span>
          </div>
          <div className="chart-canvas-wrap">
            <canvas ref={occCanvasRef} />
          </div>
        </article>

        <article className="chart-card">
          <div className="chart-header">
            <div>
              <h2>Daily Projected Sales</h2>
              <p>Click any day column to inspect and animate that day on the floor</p>
            </div>
            <span className="chart-pill">{days.length} Operating Days</span>
          </div>
          <div className="chart-canvas-wrap">
            <canvas ref={salesCanvasRef} />
          </div>
        </article>
      </section>

      <section className="ledger-card">
        <details>
          <summary className="ledger-summary">
            <div>
              <h2>
                Simulation Event Ledger (Verbatim <code>index.js</code> Output)
              </h2>
              <p>
                Day {day.dayNumber}: {day.rows.length} recorded capacity events · ops={day.opsMinutes}m · ingress=
                {day.avg_ingress}m · egress={day.avg_egress}m
              </p>
            </div>
            <span className="ledger-toggle-hint">Expand Table ▾</span>
          </summary>

          <div className="ledger-table-wrap">
            <table className="ledger-table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Clock</th>
                  <th>Group (gs)</th>
                  <th>Ingress</th>
                  <th>Egress</th>
                  <th>Free Seats</th>
                  <th>Unit Exp.</th>
                  <th>Group Exp.</th>
                  <th>Table Event</th>
                </tr>
              </thead>
              <tbody>
                {day.rows.map((r) => (
                  <tr key={r.time}>
                    <td>{r.time}m</td>
                    <td>{formatClock(r.time)}</td>
                    <td>{r.gs}</td>
                    <td className={r.isIngress ? "tag-in" : ""}>{r.isIngress ? `+${r.ingressSize}` : "0"}</td>
                    <td className={r.isEgress ? "tag-out" : ""}>{r.isEgress ? r.egressSize : "0"}</td>
                    <td>{r.capacity}</td>
                    <td>{formatAmount(r.unit_expense, currency)}</td>
                    <td>{r.group_expense > 0 ? formatAmount(r.group_expense, currency) : "—"}</td>
                    <td>{r.note || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
    </>
  );
}
