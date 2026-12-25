"use client";

import { useEffect, useRef, useState } from "react";
import { CURRENCIES, CurrencyCode, PRESETS, PresetConfig } from "@/lib/simulation";

interface TopBarProps {
  activePreset: PresetConfig["id"] | null;
  currency: CurrencyCode;
  onSelectPreset: (presetId: PresetConfig["id"]) => void;
  onChangeCurrency: (code: CurrencyCode) => void;
  onResimulate: () => void;
  onExportCsv: () => void;
}

export default function TopBar({
  activePreset,
  currency,
  onSelectPreset,
  onChangeCurrency,
  onResimulate,
  onExportCsv,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const activeCur = CURRENCIES[currency] || CURRENCIES.INR;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("click", handleOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("click", handleOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-emblem" aria-hidden="true">
          <svg viewBox="0 0 36 36" fill="none">
            <polygon points="18,3 33,11 18,19 3,11" fill="#E8A086" />
            <polygon points="3,11 18,19 18,33 3,25" fill="#7EA5A2" />
            <polygon points="33,11 18,19 18,33 33,25" fill="#5D8482" />
            <polygon points="18,9 22,17 14,17" fill="#FAF7F3" />
          </svg>
        </div>
        <div>
          <h1 className="brand-title">Sales Forecast</h1>
          <p className="brand-subtitle">Interactive Restaurant Simulator · Client-Side</p>
        </div>
      </div>

      <div className="topbar-actions">
        <div className="preset-group" role="group" aria-label="Built-in simulation presets">
          {(Object.values(PRESETS) as PresetConfig[]).map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={`btn-chip${activePreset === preset.id ? " active" : ""}`}
              title={preset.description}
              onClick={() => onSelectPreset(preset.id)}
            >
              {preset.shortName}
            </button>
          ))}
        </div>

        <div className="currency-picker" ref={pickerRef}>
          <button
            type="button"
            className="currency-trigger"
            aria-haspopup="listbox"
            aria-expanded={menuOpen}
            aria-label="Select display currency"
            title="Display currency"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen((prev) => !prev);
            }}
          >
            <span className="currency-symbol-badge">{activeCur.badgeSymbol}</span>
            <span className="currency-code-label">{activeCur.code}</span>
            <svg className="currency-chevron" width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path
                d="M2.5 4.5L6 8L9.5 4.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {menuOpen && (
            <div className="currency-menu" role="listbox" aria-label="Currency options">
              {Object.values(CURRENCIES).map((cur) => {
                const isSelected = cur.code === currency;
                return (
                  <button
                    key={cur.code}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={`currency-option${isSelected ? " active" : ""}`}
                    onClick={() => {
                      onChangeCurrency(cur.code);
                      setMenuOpen(false);
                    }}
                  >
                    <span className="opt-sym">{cur.badgeSymbol}</span>
                    <span className="opt-code">{cur.code}</span>
                    <span className="opt-name">{cur.name}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary"
          title="Run a fresh randomized simulation with current parameters"
          onClick={onResimulate}
        >
          <span className="btn-icon">↻</span> Re-Simulate
        </button>
        <button
          type="button"
          className="btn btn-secondary"
          title="Download current day's event ledger as CSV"
          onClick={onExportCsv}
        >
          Export CSV
        </button>
      </div>
    </header>
  );
}
