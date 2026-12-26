"use client";

export interface PillBadgeProps {
  text: string;
  className?: string;
}

export default function PillBadge({ text, className }: PillBadgeProps) {
  return <span className={className ? `chart-pill ${className}` : "chart-pill"}>{text}</span>;
}
