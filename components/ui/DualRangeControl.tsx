"use client";

import ParamInfoTooltip, { type ParamInfoTooltipProps } from "@/components/ParamInfoTooltip";

export interface DualRangeSliderSpec {
  id: string;
  min: number;
  max: number;
  step: number;
  value: number;
  ariaLabel: string;
  title?: string;
}

export interface DualRangeControlData {
  label: string;
  labelHint?: string;
  valueText: string;
  base: DualRangeSliderSpec;
  margin: DualRangeSliderSpec;
  info?: ParamInfoTooltipProps;
}

export interface DualRangeControlProps {
  data: DualRangeControlData;
  onChangeBase: (value: number) => void;
  onChangeMargin: (value: number) => void;
}

export default function DualRangeControl({
  data,
  onChangeBase,
  onChangeMargin,
}: DualRangeControlProps) {
  return (
    <div className="control-row">
      <div className="control-label">
        <span className="control-label-title">
          <label htmlFor={data.base.id}>
            {data.label}
            {data.labelHint && (
              <>
                {" "}
                <span className="label-hint">{data.labelHint}</span>
              </>
            )}
          </label>
          {data.info && <ParamInfoTooltip {...data.info} />}
        </span>
        <output>{data.valueText}</output>
      </div>
      <div className="dual-slider">
        <input
          type="range"
          id={data.base.id}
          min={data.base.min}
          max={data.base.max}
          step={data.base.step}
          value={data.base.value}
          aria-label={data.base.ariaLabel}
          onChange={(e) => onChangeBase(Number(e.target.value))}
        />
        <input
          type="range"
          id={data.margin.id}
          min={data.margin.min}
          max={data.margin.max}
          step={data.margin.step}
          value={data.margin.value}
          aria-label={data.margin.ariaLabel}
          title={data.margin.title}
          onChange={(e) => onChangeMargin(Number(e.target.value))}
        />
      </div>
    </div>
  );
}
