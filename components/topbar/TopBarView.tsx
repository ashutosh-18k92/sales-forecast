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
      </div>
    </header>
  );
});

export default TopBarView;
