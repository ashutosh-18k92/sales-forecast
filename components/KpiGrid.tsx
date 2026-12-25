"use client";

import {
  CurrencyCode,
  DayResult,
  SimulationParams,
  SimulationSummary,
  formatAmount,
  formatCompactAmount,
} from "@/lib/simulation";

interface KpiGridProps {
  summary: SimulationSummary;
  day: DayResult;
  params: SimulationParams;
  currency: CurrencyCode;
}

export default function KpiGrid({ summary, day, params, currency }: KpiGridProps) {
  const isLoss = summary.estimatedMonthlyEarnings < 0;
  const fmtSigned = (v: number) => `${v < 0 ? "−" : "+"}${formatAmount(Math.abs(v), currency)}`;
  const netPct = summary.netMarginPct.toFixed(1);
  const beText =
    summary.breakEvenSales !== null
      ? ` · Break-even ${formatCompactAmount(summary.breakEvenSales, currency)}/mo`
      : " · Margin ≤ Tax";

  return (
    <section className="kpi-grid" aria-label="Sales forecast metrics">
      <article className="kpi-card kpi-highlight">
        <span className="kpi-label">Monthly Gross Sales</span>
        <strong className="kpi-value">{formatAmount(summary.monthlyGrossSales, currency)}</strong>
        <span className="kpi-sub">
          Across {params.OP_DAYS} days · {summary.totalGuestsServed.toLocaleString("en-IN")} guests served
        </span>
      </article>

      <article className={`kpi-card kpi-earnings${isLoss ? " is-loss" : ""}`}>
        <div className="kpi-head-row">
          <span className="kpi-label">Est. Monthly Earnings</span>
          <span className="kpi-badge">
            {isLoss ? "" : "+"}
            {netPct}% net
          </span>
        </div>
        <strong className="kpi-value">{fmtSigned(summary.estimatedMonthlyEarnings)}</strong>
        <span className="kpi-sub">
          Gross {formatCompactAmount(summary.grossProfit, currency)} ({params.PROFIT_MARGIN}%) − OpEx{" "}
          {formatCompactAmount(summary.fixedOpEx, currency)} − Tax{" "}
          {formatCompactAmount(summary.monthlyTaxes, currency)}
        </span>
      </article>

      <article className="kpi-card">
        <span className="kpi-label">Selected Day Projected Sales</span>
        <strong className="kpi-value">{formatAmount(day.projected_sales, currency)}</strong>
        <span className="kpi-sub">
          Dining {formatAmount(day.sales, currency)} + {formatAmount(day.additional_orders, currency)} −{" "}
          {formatAmount(day.misc, currency)} misc
        </span>
      </article>

      <article className="kpi-card">
        <span className="kpi-label">Avg Ticket / Person</span>
        <strong className="kpi-value">{formatAmount(day.avgTicketPerPerson, currency)}</strong>
        <span className="kpi-sub">
          Monthly avg {formatAmount(summary.avgTicketPerPerson, currency)}/person · Table avg{" "}
          {formatAmount(day.avgTicketPerGroup, currency)}
        </span>
      </article>

      <article className="kpi-card">
        <span className="kpi-label">Seat Utilization (Selected Day)</span>
        <strong className="kpi-value">{Math.round(day.avgOccupancyPct)}%</strong>
        <span className="kpi-sub">
          Peak {Math.round(day.peakOccupancyPct)}% · {day.groupsSeated} groups seated · {day.groupsRejected} turned
          away
        </span>
      </article>

      <article className="kpi-card">
        <span className="kpi-label">Daily Avg &amp; Spread</span>
        <strong className="kpi-value">{formatAmount(summary.avgDailySales, currency)}</strong>
        <span className="kpi-sub">
          {summary.bestDay && summary.worstDay
            ? `Best D${summary.bestDay.dayNumber} (${formatCompactAmount(
                summary.bestDay.projected_sales,
                currency
              )}) · Low D${summary.worstDay.dayNumber} (${formatCompactAmount(
                summary.worstDay.projected_sales,
                currency
              )})${beText}`
            : "—"}
        </span>
      </article>
    </section>
  );
}
