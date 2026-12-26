"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  CURRENCIES,
  CurrencyCode,
  DEFAULT_PARAMS,
  PRESETS,
  PresetConfig,
  SavedScenario,
  SimulationParams,
  SimulationResult,
  computeFinancialSummary,
  dayToCsvString,
  sanitizeParams,
  simulate,
} from "@/lib/simulation";
import AnalyticsSection from "./AnalyticsSection";
import CafeStage from "./CafeStage";
import KpiGrid from "./KpiGrid";
import ParameterStudio, { StudioTab } from "./ParameterStudio";
import TopBar from "./TopBar";

const STORAGE_SCENARIOS_KEY = "sales_forecast_scenarios_v1";
const STORAGE_LAST_PARAMS_KEY = "sales_forecast_last_params_v1";
const STORAGE_CURRENCY_KEY = "sales_forecast_currency_v1";

const OPEX_ONLY_KEYS = new Set<keyof SimulationParams>([
  "STAFF_COUNT",
  "AVG_STAFF_SALARY",
  "MONTHLY_RENT",
  "ELECTRICITY_BILL",
  "GAS_BILL",
  "TAX_RATE",
  "PROFIT_MARGIN",
]);

function detectMatchingPreset(params: SimulationParams): PresetConfig["id"] | null {
  const keys = Object.keys(DEFAULT_PARAMS) as (keyof SimulationParams)[];
  for (const preset of Object.values(PRESETS)) {
    if (keys.every((k) => preset.params[k] === params[k])) {
      return preset.id;
    }
  }
  return null;
}

export default function SalesForecastApp() {
  const [params, setParams] = useState<SimulationParams>(DEFAULT_PARAMS);
  const [currency, setCurrency] = useState<CurrencyCode>("INR");
  const [simResult, setSimResult] = useState<SimulationResult | null>(null);
  const [selectedDayIdx, setSelectedDayIdx] = useState(0);
  const [simTime, setSimTime] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(9);
  const [tourMonth, setTourMonth] = useState(false);
  const [activeTab, setActiveTab] = useState<StudioTab>("schedule");
  const [activePreset, setActivePreset] = useState<PresetConfig["id"] | null>("default");
  const [savedScenarios, setSavedScenarios] = useState<SavedScenario[]>([]);

  const reSimTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const simTimeRef = useRef(0);
  const stateRef = useRef({ playing, speed, tourMonth, selectedDayIdx, simResult });
  stateRef.current = { playing, speed, tourMonth, selectedDayIdx, simResult };

  // Hydrate browser-only localStorage & run initial simulation on mount (avoids SSR mismatch)
  useEffect(() => {
    let initialParams = DEFAULT_PARAMS;
    try {
      const rawCur = (localStorage.getItem(STORAGE_CURRENCY_KEY) ||
        localStorage.getItem("courtyard_bistro_currency_v1")) as CurrencyCode | null;
      if (rawCur && CURRENCIES[rawCur]) setCurrency(rawCur);

      const rawParams =
        localStorage.getItem(STORAGE_LAST_PARAMS_KEY) || localStorage.getItem("courtyard_bistro_last_params_v1");
      if (rawParams) {
        initialParams = sanitizeParams(JSON.parse(rawParams));
        setParams(initialParams);
        setActivePreset(detectMatchingPreset(initialParams));
      }

      const rawSc =
        localStorage.getItem(STORAGE_SCENARIOS_KEY) || localStorage.getItem("courtyard_bistro_scenarios_v1");
      if (rawSc) {
        const parsed = JSON.parse(rawSc);
        if (Array.isArray(parsed)) setSavedScenarios(parsed);
      }
    } catch {
      // Ignore storage read errors in restricted browsing modes
    }

    setSimResult(simulate(initialParams));
  }, []);

  const persistParams = (next: SimulationParams) => {
    try {
      localStorage.setItem(STORAGE_LAST_PARAMS_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  };

  const handleUpdateParam = useCallback(
    <K extends keyof SimulationParams>(key: K, value: SimulationParams[K]) => {
      setActivePreset(null);
      setParams((prev) => {
        const next = sanitizeParams({ ...prev, [key]: value });
        persistParams(next);

        if (OPEX_ONLY_KEYS.has(key)) {
          // Recalculate earnings & break-even immediately without re-rolling arrivals
          setSimResult((cur) => {
            if (!cur) return cur;
            const financials = computeFinancialSummary(
              cur.summary.monthlyGrossSales,
              cur.days.length,
              next
            );
            return {
              ...cur,
              params: next,
              summary: { ...cur.summary, ...financials },
            };
          });
        } else {
          if (reSimTimerRef.current) clearTimeout(reSimTimerRef.current);
          reSimTimerRef.current = setTimeout(() => {
            const fresh = simulate(next);
            setSimResult(fresh);
            setSelectedDayIdx((idx) => (idx >= fresh.days.length ? 0 : idx));
          }, 70);
        }

        return next;
      });
    },
    []
  );

  const handleSelectPreset = useCallback((presetId: PresetConfig["id"]) => {
    const preset = PRESETS[presetId];
    if (!preset) return;
    if (reSimTimerRef.current) clearTimeout(reSimTimerRef.current);
    const next = { ...preset.params };
    setParams(next);
    setActivePreset(presetId);
    persistParams(next);
    setSimResult(simulate(next));
    setSelectedDayIdx(0);
    simTimeRef.current = 0;
    setSimTime(0);
  }, []);

  const handleChangeCurrency = useCallback((code: CurrencyCode) => {
    setCurrency(code);
    try {
      localStorage.setItem(STORAGE_CURRENCY_KEY, code);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleResimulate = useCallback(() => {
    if (reSimTimerRef.current) clearTimeout(reSimTimerRef.current);
    const fresh = simulate(params);
    setSimResult(fresh);
    setSelectedDayIdx((idx) => (idx >= fresh.days.length ? 0 : idx));
    simTimeRef.current = 0;
    setSimTime(0);
  }, [params]);

  const handleExportCsv = useCallback(() => {
    if (!simResult) return;
    const day = simResult.days[selectedDayIdx];
    const csvText = dayToCsvString(day);
    const blob = new Blob([csvText], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `day-${day.dayNumber}-sales-forecast.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [simResult, selectedDayIdx]);

  const handleScrub = useCallback((minutes: number) => {
    simTimeRef.current = minutes;
    setSimTime(minutes);
  }, []);

  const handleSelectDay = useCallback((idx: number) => {
    setTourMonth(false);
    setSelectedDayIdx(idx);
    simTimeRef.current = 0;
    setSimTime(0);
  }, []);

  const handlePrevDay = useCallback(() => {
    if (!simResult) return;
    setSelectedDayIdx((idx) => (idx - 1 + simResult.days.length) % simResult.days.length);
    simTimeRef.current = 0;
    setSimTime(0);
  }, [simResult]);

  const handleNextDay = useCallback(() => {
    if (!simResult) return;
    setSelectedDayIdx((idx) => (idx + 1) % simResult.days.length);
    simTimeRef.current = 0;
    setSimTime(0);
  }, [simResult]);

  const handleToggleTourMonth = useCallback(() => {
    setTourMonth((prev) => {
      const next = !prev;
      if (next) setPlaying(true);
      return next;
    });
  }, []);

  const handleSaveScenario = useCallback(
    (name: string) => {
      if (!simResult) return;
      const entry: SavedScenario = {
        name,
        savedAt: Date.now(),
        currency,
        params: { ...params },
        monthlySales: simResult.summary.monthlyGrossSales,
        monthlyEarnings: simResult.summary.estimatedMonthlyEarnings,
      };
      setSavedScenarios((prev) => {
        const next = [entry, ...prev].slice(0, 20);
        try {
          localStorage.setItem(STORAGE_SCENARIOS_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
    },
    [simResult, currency, params]
  );

  const handleLoadScenario = useCallback(
    (idx: number) => {
      const item = savedScenarios[idx];
      if (!item) return;
      if (item.currency && CURRENCIES[item.currency]) {
        handleChangeCurrency(item.currency);
      }
      const next = sanitizeParams(item.params);
      setParams(next);
      setActivePreset(detectMatchingPreset(next));
      persistParams(next);
      setSimResult(simulate(next));
      setSelectedDayIdx(0);
      simTimeRef.current = 0;
      setSimTime(0);
    },
    [savedScenarios, handleChangeCurrency]
  );

  const handleDeleteScenario = useCallback((idx: number) => {
    setSavedScenarios((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      try {
        localStorage.setItem(STORAGE_SCENARIOS_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  }, []);

  // Advance simulation clock smoothly on each animation frame
  const handleTickFrame = useCallback((dt: number) => {
    const s = stateRef.current;
    if (!s.simResult || !s.playing) return;
    const day = s.simResult.days[s.selectedDayIdx];
    if (!day) return;

    const effectiveSpeed = s.tourMonth ? Math.max(110, s.speed * 10) : s.speed;
    let nextTime = simTimeRef.current + dt * effectiveSpeed;

    if (nextTime > day.opsMinutes + 6) {
      if (s.tourMonth) {
        const nextDayIdx = (s.selectedDayIdx + 1) % s.simResult.days.length;
        setSelectedDayIdx(nextDayIdx);
      }
      nextTime = 0;
    }

    simTimeRef.current = nextTime;
    setSimTime(nextTime);
  }, []);

  if (!simResult) {
    return (
      <div className="app-shell">
        <div className="topbar">
          <div className="brand">
            <h1 className="brand-title">Sales Forecast</h1>
          </div>
          <span className="brand-subtitle">Preparing restaurant simulation...</span>
        </div>
      </div>
    );
  }

  const activeDay = simResult.days[selectedDayIdx] || simResult.days[0];

  return (
    <div className="app-shell">
      <TopBar
        activePreset={activePreset}
        currency={currency}
        onSelectPreset={handleSelectPreset}
        onChangeCurrency={handleChangeCurrency}
        onResimulate={handleResimulate}
        onExportCsv={handleExportCsv}
      />

      <main className="workspace">
        <CafeStage
          day={activeDay}
          totalDays={simResult.days.length}
          params={params}
          currency={currency}
          simTime={simTime}
          playing={playing}
          speed={speed}
          tourMonth={tourMonth}
          onScrub={handleScrub}
          onTogglePlay={() => setPlaying((p) => !p)}
          onPrevDay={handlePrevDay}
          onNextDay={handleNextDay}
          onChangeSpeed={setSpeed}
          onToggleTourMonth={handleToggleTourMonth}
          onTickFrame={handleTickFrame}
        />

        <ParameterStudio
          params={params}
          summary={simResult.summary}
          currency={currency}
          activeTab={activeTab}
          savedScenarios={savedScenarios}
          onChangeTab={setActiveTab}
          onUpdateParam={handleUpdateParam}
          onSaveScenario={handleSaveScenario}
          onLoadScenario={handleLoadScenario}
          onDeleteScenario={handleDeleteScenario}
        />
      </main>

      <KpiGrid summary={simResult.summary} day={activeDay} params={params} currency={currency} />

      <AnalyticsSection
        days={simResult.days}
        selectedDayIdx={selectedDayIdx}
        simTime={simTime}
        currency={currency}
        onScrub={handleScrub}
        onSelectDay={handleSelectDay}
      />
    </div>
  );
}
