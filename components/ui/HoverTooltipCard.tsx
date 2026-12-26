"use client";

export interface HoverTooltipCardData {
  title: string;
  titleSuffix?: string;
  lines: string[];
  left: number;
  top: number;
}

export interface HoverTooltipCardProps {
  data: HoverTooltipCardData;
  className?: string;
}

export default function HoverTooltipCard({ data, className }: HoverTooltipCardProps) {
  return (
    <div
      className={className ? `table-tooltip ${className}` : "table-tooltip"}
      role="status"
      style={{ left: `${data.left}px`, top: `${data.top}px` }}
    >
      <div>
        <strong>{data.title}</strong>
        {data.titleSuffix}
      </div>
      {data.lines.map((line, idx) => (
        <div key={idx}>{line}</div>
      ))}
    </div>
  );
}
