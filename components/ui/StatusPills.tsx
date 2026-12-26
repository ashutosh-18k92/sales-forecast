"use client";

export type StatusPillTone = "neutral" | "day" | "seats";

export interface StatusPillItem {
  id: string;
  text: string;
  tone?: StatusPillTone;
}

export interface StatusPillsProps {
  items: StatusPillItem[];
  className?: string;
}

const TONE_CLASS: Record<StatusPillTone, string> = {
  neutral: "status-pill pill-clock",
  day: "status-pill pill-day",
  seats: "status-pill pill-seats",
};

export default function StatusPills({ items, className }: StatusPillsProps) {
  return (
    <div className={className ? `stage-status-pills ${className}` : "stage-status-pills"}>
      {items.map((item) => (
        <span key={item.id} className={TONE_CLASS[item.tone ?? "neutral"]}>
          {item.text}
        </span>
      ))}
    </div>
  );
}
