"use client";

import ParamInfoTooltip, { type ParamInfoTooltipProps } from "@/components/ParamInfoTooltip";
import { type StepConfig, resolveSteps, snapToCoarseStep } from "./stepMath";
import ValueStepper from "./ValueStepper";

export interface RangeControlData extends StepConfig {
  id: string;
  label: string;
  valueText: string;
  min: number;
  max: number;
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
  const { coarseStep, fineStep } = resolveSteps(data);

  const handleSliderChange = (raw: number) => {
    const snapped = snapToCoarseStep(raw, data.min, data.max, coarseStep);
    if (snapped !== data.value) {
      onChange(snapped);
    }
  };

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
        <ValueStepper
          value={data.value}
          valueText={data.valueText}
          min={data.min}
          max={data.max}
          fineStep={fineStep}
          disabled={data.disabled || data.isDerived}
          ariaLabel={data.label}
          onChange={onChange}
        />
      </div>
      <input
        type="range"
        id={data.id}
        min={data.min}
        max={data.max}
        step={fineStep}
        disabled={data.disabled}
        value={data.value}
        onChange={(e) => handleSliderChange(Number(e.target.value))}
      />
    </div>
  );
}
