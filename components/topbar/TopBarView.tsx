"use client";

import { memo } from "react";
import ActionButton from "@/components/ui/ActionButton";
import ChipGroup from "@/components/ui/ChipGroup";
import PopoverSelect from "@/components/ui/PopoverSelect";
import BrandMark from "./BrandMark";
import { useTopBarModel } from "./useTopBarModel";

/**
 * Pure declarative TopBar layout composed from reusable UI primitives.
 * Memoized with zero props so 60 FPS simTime updates in SalesForecastApp
 * never re-render the header controls.
 */
const TopBarView = memo(function TopBarView() {
  const {
    model,
    currencyMenuOpen,
    toggleCurrencyMenu,
    closeCurrencyMenu,
    selectPreset,
    selectCurrency,
    resimulate,
    exportCsv,
    openSettings,
  } = useTopBarModel();

  return (
    <header className="topbar">
      <BrandMark data={model.brand} />

      <div className="topbar-actions">
        <ChipGroup data={model.presets} onSelect={selectPreset} />

        <PopoverSelect
          data={model.currencyPicker}
          open={currencyMenuOpen}
          onToggle={toggleCurrencyMenu}
          onClose={closeCurrencyMenu}
          onSelect={selectCurrency}
        />

        <ActionButton data={model.actions.resimulate} onClick={resimulate} />
        <ActionButton data={model.actions.exportCsv} onClick={exportCsv} />

        <button
          type="button"
          className="btn-settings"
          title="Master parameter configuration (bounds & step sizes)"
          aria-label="Open master parameter settings"
          onClick={openSettings}
        >
          <svg width="15" height="15" viewBox="0 0 20 20" fill="none" aria-hidden="true">
            <path
              d="M8.32 2.75a1.75 1.75 0 0 1 3.36 0l.26.94a1.25 1.25 0 0 0 1.78.74l.86-.47a1.75 1.75 0 0 1 2.38 2.38l-.47.86a1.25 1.25 0 0 0 .74 1.78l.94.26a1.75 1.75 0 0 1 0 3.36l-.94.26a1.25 1.25 0 0 0-.74 1.78l.47.86a1.75 1.75 0 0 1-2.38 2.38l-.86-.47a1.25 1.25 0 0 0-1.78.74l-.26.94a1.75 1.75 0 0 1-3.36 0l-.26-.94a1.25 1.25 0 0 0-1.78-.74l-.86.47a1.75 1.75 0 0 1-2.38-2.38l.47-.86a1.25 1.25 0 0 0-.74-1.78l-.94-.26a1.75 1.75 0 0 1 0-3.36l.94-.26a1.25 1.25 0 0 0 .74-1.78l-.47-.86a1.75 1.75 0 0 1 2.38-2.38l.86.47a1.25 1.25 0 0 0 1.78-.74l.26-.94Z"
              stroke="currentColor"
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            <circle cx="10" cy="10" r="2.6" stroke="currentColor" strokeWidth="1.45" />
          </svg>
        </button>
      </div>
    </header>
  );
});

export default TopBarView;
