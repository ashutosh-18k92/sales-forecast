"use client";

import { ReactNode, useId } from "react";

export interface CollapsibleCardData {
  title: string;
  titleCode?: string;
  titleSuffix?: string;
  subtitle: string;
  expandLabel: string;
  collapseLabel: string;
  expanded: boolean;
}

export interface CollapsibleCardProps {
  data: CollapsibleCardData;
  onToggle: () => void;
  children: ReactNode;
  className?: string;
}

export default function CollapsibleCard({ data, onToggle, children, className }: CollapsibleCardProps) {
  const panelId = useId();

  return (
    <section className={className ? `ledger-card ${className}` : "ledger-card"}>
      <button
        type="button"
        className="ledger-summary"
        aria-expanded={data.expanded}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <div>
          <h2>
            {data.title}
            {data.titleCode && (
              <>
                {" "}
                <code>{data.titleCode}</code>
              </>
            )}
            {data.titleSuffix ? ` ${data.titleSuffix}` : null}
          </h2>
          <p>{data.subtitle}</p>
        </div>
        <span className="ledger-toggle-hint">
          {data.expanded ? data.collapseLabel : data.expandLabel}
        </span>
      </button>

      {data.expanded && <div id={panelId}>{children}</div>}
    </section>
  );
}
