"use client";

export interface LegendItem {
  id: string;
  label: string;
  dotClassName: string;
}

export interface LegendListData {
  ariaLabel: string;
  items: LegendItem[];
}

export interface LegendListProps {
  data: LegendListData;
  className?: string;
}

export default function LegendList({ data, className }: LegendListProps) {
  return (
    <div
      className={className ? `phase-legend ${className}` : "phase-legend"}
      aria-label={data.ariaLabel}
    >
      {data.items.map((item) => (
        <span key={item.id} className="legend-item">
          <i className={`dot ${item.dotClassName}`} /> {item.label}
        </span>
      ))}
    </div>
  );
}
