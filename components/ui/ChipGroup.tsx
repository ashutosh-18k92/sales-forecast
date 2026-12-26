"use client";

export interface ChipOption {
  id: string;
  label: string;
  title?: string;
}

export interface ChipGroupData {
  ariaLabel: string;
  options: ChipOption[];
  activeId: string | null;
}

export interface ChipGroupProps {
  data: ChipGroupData;
  onSelect: (id: string) => void;
  className?: string;
}

export default function ChipGroup({ data, onSelect, className }: ChipGroupProps) {
  return (
    <div
      className={className ? `preset-group ${className}` : "preset-group"}
      role="group"
      aria-label={data.ariaLabel}
    >
      {data.options.map((opt) => (
        <button
          key={opt.id}
          type="button"
          className={`btn-chip${data.activeId === opt.id ? " active" : ""}`}
          title={opt.title}
          onClick={() => onSelect(opt.id)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
