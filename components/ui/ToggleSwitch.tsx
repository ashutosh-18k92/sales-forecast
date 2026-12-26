"use client";

import ParamInfoTooltip, { type ParamInfoTooltipProps } from "@/components/ParamInfoTooltip";

export interface ToggleSwitchData {
  id: string;
  label: string;
  subtitle?: string;
  checked: boolean;
  info?: ParamInfoTooltipProps;
}

export interface ToggleSwitchProps {
  data: ToggleSwitchData;
  onChange: (checked: boolean) => void;
}

export default function ToggleSwitch({ data, onChange }: ToggleSwitchProps) {
  return (
    <div className="toggle-row">
      <span>
        <span className="control-label-title">
          <label htmlFor={data.id}>
            <strong>{data.label}</strong>
          </label>
          {data.info && <ParamInfoTooltip {...data.info} />}
        </span>
        {data.subtitle && <small>{data.subtitle}</small>}
      </span>
      <label className="toggle-switch" htmlFor={data.id}>
        <input
          type="checkbox"
          id={data.id}
          checked={data.checked}
          onChange={(e) => onChange(e.target.checked)}
        />
        <span className="toggle-track" aria-hidden="true" />
      </label>
    </div>
  );
}
