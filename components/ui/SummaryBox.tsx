"use client";

import { Fragment } from "react";

export type SummaryBoxTone = "cost" | "loss" | "table";

export interface SummaryBoxRow {
  id: string;
  label: string;
  value: string;
  emphasized?: boolean;
  dividerBefore?: boolean;
}

export interface SummaryBoxData {
  tone: SummaryBoxTone;
  rows: SummaryBoxRow[];
}

export interface SummaryBoxProps {
  data: SummaryBoxData;
}

const BOX_CLASS: Record<SummaryBoxTone, string> = {
  cost: "cost-summary-box",
  loss: "cost-summary-box is-loss",
  table: "table-summary-box",
};

export default function SummaryBox({ data }: SummaryBoxProps) {
  return (
    <div className={BOX_CLASS[data.tone]}>
      {data.rows.map((row) => (
        <Fragment key={row.id}>
          {row.dividerBefore && <div className="cost-summary-divider" />}
          <div className={`cost-summary-row${row.emphasized ? " cost-summary-net" : ""}`}>
            <span>{row.label}</span>
            <strong>{row.value}</strong>
          </div>
        </Fragment>
      ))}
    </div>
  );
}
