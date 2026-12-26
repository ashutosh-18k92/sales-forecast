"use client";

import { Fragment } from "react";

export interface LiveTickerItem {
  id: string;
  label: string;
  value: string;
}

export interface LiveTickerProps {
  items: LiveTickerItem[];
  className?: string;
}

export default function LiveTicker({ items, className }: LiveTickerProps) {
  return (
    <div className={className ? `stage-live-ticker ${className}` : "stage-live-ticker"}>
      {items.map((item, idx) => (
        <Fragment key={item.id}>
          {idx > 0 && <div className="ticker-divider" />}
          <div className="ticker-item">
            <span className="ticker-label">{item.label}</span>
            <strong className="ticker-value">{item.value}</strong>
          </div>
        </Fragment>
      ))}
    </div>
  );
}
