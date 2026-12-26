"use client";

import ParamInfoTooltip, { type ParamInfoTooltipProps } from "@/components/ParamInfoTooltip";

export interface RangeControlData {
  id: string;
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  disabled?: boolean;
  isDerived?: boolean;
  rowId?: string;
  info?: ParamInfoTooltipProps;
  inlineAction?: {
    label: string;
    title: string;
  };
}

export interface RangeControlProps {
  data: RangeControlData;
  onChange: (value: number) => void;
  onInlineAction?: () => void;
}

export default function RangeControl({ data, onChange, onInlineAction }: RangeControlProps) {
  return (
    <div className={`control-row${data.isDerived ? " is-derived" : ""}`} id={data.rowId}>
      <div className="control-label">
        <span className="control-label-title">
          <label htmlFor={data.id}>{data.label}</label>
          {data.info && <ParamInfoTooltip {...data.info} />}
          {data.inlineAction && onInlineAction && (
            <button
              type="button"
              className="inline-jump"
              title={data.inlineAction.title}
              onClick={onInlineAction}
            >
              {data.inlineAction.label}
            </button>
          )}
        </span>
        <output>{data.valueText}</output>
      </div>
      <input
        type="range"
        id={data.id}
        min={data.min}
        max={data.max}
        step={data.step}
        disabled={data.disabled}
        value={data.value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}
