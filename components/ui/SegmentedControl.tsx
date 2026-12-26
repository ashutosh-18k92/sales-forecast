"use client";

export interface SegmentedOption {
  id: string;
  label: string;
}

export interface SegmentedControlData {
  ariaLabel: string;
  activeId: string;
  options: SegmentedOption[];
  caption?: string;
}

export interface SegmentedControlProps {
  data: SegmentedControlData;
  onSelect: (id: string) => void;
}

export default function SegmentedControl({ data, onSelect }: SegmentedControlProps) {
  return (
    <>
      <div className="segmented-toggle" role="group" aria-label={data.ariaLabel}>
        {data.options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            className={`seg-btn${data.activeId === opt.id ? " active" : ""}`}
            onClick={() => onSelect(opt.id)}
          >
            {opt.label}
          </button>
        ))}
      </div>
      {data.caption && <p className="mode-caption">{data.caption}</p>}
    </>
  );
}
