"use client";

export type MetricCardVariant = "default" | "highlight" | "earnings" | "loss";

export interface MetricCardData {
  id: string;
  label: string;
  value: string;
  subtitle: string;
  badge?: string;
  variant?: MetricCardVariant;
}

export interface MetricCardProps {
  data: MetricCardData;
  className?: string;
}

const VARIANT_CLASSES: Record<MetricCardVariant, string> = {
  default: "kpi-card",
  highlight: "kpi-card kpi-highlight",
  earnings: "kpi-card kpi-earnings",
  loss: "kpi-card kpi-earnings is-loss",
};

export default function MetricCard({ data, className }: MetricCardProps) {
  const baseClass = VARIANT_CLASSES[data.variant ?? "default"];
  const articleClass = className ? `${baseClass} ${className}` : baseClass;

  return (
    <article className={articleClass}>
      {data.badge ? (
        <div className="kpi-head-row">
          <span className="kpi-label">{data.label}</span>
          <span className="kpi-badge">{data.badge}</span>
        </div>
      ) : (
        <span className="kpi-label">{data.label}</span>
      )}
      <strong className="kpi-value">{data.value}</strong>
      <span className="kpi-sub">{data.subtitle}</span>
    </article>
  );
}
