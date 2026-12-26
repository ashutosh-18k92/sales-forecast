"use client";

import { memo, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import TabBar from "@/components/ui/TabBar";
import { type ParamConfigField, useSettingsModel } from "./useSettingsModel";

const FIELDS: { field: ParamConfigField; label: string; ariaSuffix: string }[] = [
  { field: "min", label: "Min", ariaSuffix: "minimum" },
  { field: "max", label: "Max", ariaSuffix: "maximum" },
  { field: "stepSizeUnit", label: "Unit", ariaSuffix: "step unit" },
  { field: "stepSizeCoarse", label: "Slider ×", ariaSuffix: "coarse slider multiplier" },
  { field: "stepSizeFine", label: "± ×", ariaSuffix: "fine button multiplier" },
];

/**
 * Slide-over Master Parameter Configuration drawer rendered over the live simulation.
 * Edits live in an isolated draft and only persist & clamp active params on Save Changes.
 */
const SettingsDrawer = memo(function SettingsDrawer() {
  const [mounted, setMounted] = useState(false);
  const {
    open,
    tabs,
    activeGroup,
    selectGroup,
    rows,
    totalErrorCount,
    isDirty,
    isAlreadyDefault,
    updateField,
    resetGroupToDefaults,
    resetAllToDefaults,
    cancel,
    save,
  } = useSettingsModel();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        cancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, cancel]);

  if (!mounted || !open) return null;

  return createPortal(
    <div className="settings-backdrop" role="presentation" onClick={cancel}>
      <div
        className="settings-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settingsDrawerTitle"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="settings-header">
          <div>
            <h2 id="settingsDrawerTitle" className="settings-title">
              Master Parameter Configuration
            </h2>
            <p className="settings-subtitle">
              Set slider bounds and step multipliers (<code>Slider = Coarse × Unit</code> ·{" "}
              <code>± = Fine × Unit</code>). Changes apply when saved.
            </p>
          </div>
          <button
            type="button"
            className="settings-close-btn"
            aria-label="Close settings"
            onClick={cancel}
          >
            ✕
          </button>
        </header>

        <div className="settings-tabs-bar">
          <TabBar tabs={tabs} activeId={activeGroup} onSelect={selectGroup} />
        </div>

        <div className="settings-body">
          <div className="settings-col-head" aria-hidden="true">
            <span>Parameter</span>
            {FIELDS.map((f) => (
              <span key={f.field}>{f.label}</span>
            ))}
          </div>

          <div className="settings-rows">
            {rows.map((row) => (
              <div
                key={row.key}
                className={`settings-row${row.error ? " has-error" : ""}`}
              >
                <div className="settings-row-grid">
                  <div className="settings-param-meta">
                    <span className="settings-param-name">
                      {row.label}
                      {row.unitHint && <span className="settings-param-unit">{row.unitHint}</span>}
                    </span>
                    <span className="settings-param-sub">
                      {row.effectiveStepText} · rail {row.hardRangeText}
                    </span>
                    {row.dynamicMaxNote && (
                      <span className="settings-param-note">{row.dynamicMaxNote}</span>
                    )}
                  </div>

                  {FIELDS.map((f) => (
                    <input
                      key={f.field}
                      type="number"
                      className="settings-num-input"
                      inputMode={row.allowDecimal ? "decimal" : "numeric"}
                      step={
                        f.field === "stepSizeCoarse" || f.field === "stepSizeFine"
                          ? 1
                          : row.allowDecimal
                            ? "any"
                            : 1
                      }
                      value={row.values[f.field]}
                      aria-label={`${row.label} ${f.ariaSuffix}`}
                      onChange={(e) => updateField(row.key, f.field, e.target.value)}
                    />
                  ))}
                </div>
                {row.error && <div className="settings-row-error">{row.error}</div>}
              </div>
            ))}
          </div>
        </div>

        <footer className="settings-footer">
          <div className="settings-footer-left">
            <button type="button" className="btn-tiny" onClick={resetGroupToDefaults}>
              Reset Tab
            </button>
            <button
              type="button"
              className="btn-tiny"
              disabled={isAlreadyDefault}
              onClick={resetAllToDefaults}
            >
              Reset All Defaults
            </button>
          </div>

          <div className="settings-footer-right">
            {totalErrorCount > 0 && (
              <span className="settings-error-pill">
                {totalErrorCount} {totalErrorCount === 1 ? "issue" : "issues"}
              </span>
            )}
            <button type="button" className="btn btn-secondary" onClick={cancel}>
              Cancel
            </button>
            <button
              type="button"
              className="btn btn-primary"
              disabled={!isDirty || totalErrorCount > 0}
              onClick={save}
            >
              Save Changes
            </button>
          </div>
        </footer>
      </div>
    </div>,
    document.body
  );
});

export default SettingsDrawer;
