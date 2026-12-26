"use client";

import { useEffect, useLayoutEffect } from "react";
import type { CurrencyCode, DayResult, SimulationParams } from "@/lib/simulation";
import { useStageStore } from "@/store/stageStore";
import StageView from "./stage/StageView";

export interface CafeStageProps {
  day: DayResult;
  totalDays: number;
  params: SimulationParams;
  currency: CurrencyCode;
  simTime: number;
  playing: boolean;
  speed: number;
  tourMonth: boolean;
  onScrub: (minutes: number) => void;
  onTogglePlay: () => void;
  onPrevDay: () => void;
  onNextDay: () => void;
  onChangeSpeed: (speed: number) => void;
  onToggleTourMonth: () => void;
  onTickFrame: (dtSeconds: number) => void;
}

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/**
 * Thin prop-to-Zustand bridge preserving the existing CafeStage API
 * while isolating 60 FPS canvas frames and minute-level overlays inside StageView.
 */
export default function CafeStage({
  day,
  totalDays,
  params,
  currency,
  simTime,
  playing,
  speed,
  tourMonth,
  onScrub,
  onTogglePlay,
  onPrevDay,
  onNextDay,
  onChangeSpeed,
  onToggleTourMonth,
  onTickFrame,
}: CafeStageProps) {
  useIsomorphicLayoutEffect(() => {
    useStageStore.getState().syncStage({
      day,
      totalDays,
      params,
      currency,
      playing,
      speed,
      tourMonth,
      onScrub,
      onTogglePlay,
      onPrevDay,
      onNextDay,
      onChangeSpeed,
      onToggleTourMonth,
      onTickFrame,
    });
  }, [
    day,
    totalDays,
    params,
    currency,
    playing,
    speed,
    tourMonth,
    onScrub,
    onTogglePlay,
    onPrevDay,
    onNextDay,
    onChangeSpeed,
    onToggleTourMonth,
    onTickFrame,
  ]);

  useIsomorphicLayoutEffect(() => {
    useStageStore.getState().syncSimTime(simTime);
  }, [simTime]);

  return <StageView />;
}
