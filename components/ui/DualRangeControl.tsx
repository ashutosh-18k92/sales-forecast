"use client";

import ParamInfoTooltip, { type ParamInfoTooltipProps } from "@/components/ParamInfoTooltip";
import { type StepConfig, resolveSteps, snapToCoarseStep } from "./stepMath";
import ValueStepper from "./ValueStepper";

export interface DualRangeSliderSpec extends StepConfig {
  id: string;
  min: number;
  max: number;
  value: number;
  valueText: string;
  ariaLabel: string;
  title?: string;
}

export interface DualRangeControlData {
  label: string;
  labelHint?: string;
  unitSuffix?: string;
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
  const baseSteps = resolveSteps(data.base);
  const marginSteps = resolveSteps(data.margin);

  const handleBaseSlider = (raw: number) => {
    const snapped = snapToCoarseStep(raw, data.base.min, data.base.max, baseSteps.coarseStep);
    if (snapped !== data.base.value) {
      onChangeBase(snapped);
    }
  };

  const handleMarginSlider = (raw: number) => {
    const snapped = snapToCoarseStep(raw, data.margin.min, data.margin.max, marginSteps.coarseStep);
    if (snapped !== data.margin.value) {
      onChangeMargin(snapped);
    }
  };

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

        <div className="dual-steppers">
          <ValueStepper
            compact
            value={data.base.value}
            valueText={data.base.valueText}
            min={data.base.min}
            max={data.base.max}
            fineStep={baseSteps.fineStep}
            ariaLabel={data.base.ariaLabel}
            onChange={onChangeBase}
          />
          <span className="dual-stepper-sep" aria-hidden="true">
            ±
          </span>
          <ValueStepper
            compact
            value={data.margin.value}
            valueText={data.margin.valueText}
            min={data.margin.min}
            max={data.margin.max}
            fineStep={marginSteps.fineStep}
            ariaLabel={data.margin.ariaLabel}
            onChange={onChangeMargin}
          />
          {data.unitSuffix && <span className="dual-stepper-unit">{data.unitSuffix}</span>}
        </div>
      </div>

      <div className="dual-slider">
        <input
          type="range"
          id={data.base.id}
          min={data.base.min}
          max={data.base.max}
          step={baseSteps.fineStep}
          value={data.base.value}
          aria-label={data.base.ariaLabel}
          onChange={(e) => handleBaseSlider(Number(e.target.value))}
        />
        <input
          type="range"
          id={data.margin.id}
          min={data.margin.min}
          max={data.margin.max}
          step={marginSteps.fineStep}
          value={data.margin.value}
          aria-label={data.margin.ariaLabel}
          title={data.margin.title}
          onChange={(e) => handleMarginSlider(Number(e.target.value))}
        />
      </div>
    </div>
  );
}
