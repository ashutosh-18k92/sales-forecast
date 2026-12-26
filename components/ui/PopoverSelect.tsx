"use client";

import { useEffect, useRef } from "react";

export interface PopoverSelectOption {
  id: string;
  badge: string;
  label: string;
  sublabel?: string;
}

export interface PopoverSelectData {
  ariaLabel: string;
  menuAriaLabel: string;
  triggerTitle?: string;
  selectedId: string;
  options: PopoverSelectOption[];
}

export interface PopoverSelectProps {
  data: PopoverSelectData;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onSelect: (id: string) => void;
  className?: string;
}

export default function PopoverSelect({
  data,
  open,
  onToggle,
  onClose,
  onSelect,
  className,
}: PopoverSelectProps) {
  const pickerRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        onCloseRef.current();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseRef.current();
    };

    document.addEventListener("click", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("click", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  const activeOpt = data.options.find((o) => o.id === data.selectedId) ?? data.options[0];
  if (!activeOpt) return null;

  return (
    <div className={className ? `currency-picker ${className}` : "currency-picker"} ref={pickerRef}>
      <button
        type="button"
        className="currency-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={data.ariaLabel}
        title={data.triggerTitle}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
      >
        <span className="currency-symbol-badge">{activeOpt.badge}</span>
        <span className="currency-code-label">{activeOpt.label}</span>
        <svg
          className="currency-chevron"
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2.5 4.5L6 8L9.5 4.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <div className="currency-menu" role="listbox" aria-label={data.menuAriaLabel}>
          {data.options.map((opt) => {
            const isSelected = opt.id === data.selectedId;
            return (
              <button
                key={opt.id}
                type="button"
                role="option"
                aria-selected={isSelected}
                className={`currency-option${isSelected ? " active" : ""}`}
                onClick={() => onSelect(opt.id)}
              >
                <span className="opt-sym">{opt.badge}</span>
                <span className="opt-code">{opt.label}</span>
                {opt.sublabel && <span className="opt-name">{opt.sublabel}</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
