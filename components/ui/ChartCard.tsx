"use client";

import { ReactNode } from "react";
import PillBadge from "./PillBadge";

export interface ChartCardData {
  title: string;
  subtitle: string;
  badgeText: string;
}

export interface ChartCardProps {
  data: ChartCardData;
  children: ReactNode;
  className?: string;
}

export default function ChartCard({ data, children, className }: ChartCardProps) {
  return (
    <article className={className ? `chart-card ${className}` : "chart-card"}>
      <div className="chart-header">
        <div>
          <h2>{data.title}</h2>
          <p>{data.subtitle}</p>
        </div>
        <PillBadge text={data.badgeText} />
      </div>
      {children}
    </article>
  );
}
