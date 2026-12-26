"use client";

import { create, type StateCreator } from "zustand";
import type { TableHoverHit } from "@/lib/isometric-cafe";
import type { CurrencyCode, DayResult, SimulationParams } from "@/lib/simulation";

export interface StageSimulationPayload {
  day: DayResult;
  totalDays: number;
  params: SimulationParams;
  currency: CurrencyCode;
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

export interface StageSlice {
  day: DayResult | null;
  totalDays: number;
  params: SimulationParams | null;
  currency: CurrencyCode;
  simTime: number;
  playing: boolean;
  speed: number;
  tourMonth: boolean;
  hoverHit: TableHoverHit | null;
  onScrub: (minutes: number) => void;
  onTogglePlay: () => void;
  onPrevDay: () => void;
  onNextDay: () => void;
  onChangeSpeed: (speed: number) => void;
  onToggleTourMonth: () => void;
  onTickFrame: (dtSeconds: number) => void;
  syncStage: (payload: StageSimulationPayload) => void;
  syncSimTime: (simTime: number) => void;
  setHoverHit: (hit: TableHoverHit | null) => void;
  scrub: (minutes: number) => void;
  togglePlay: () => void;
  prevDay: () => void;
  nextDay: () => void;
  changeSpeed: (speed: number) => void;
  toggleTourMonth: () => void;
  tickFrame: (dtSeconds: number) => void;
}

const noop = () => {};

/**
 * Slice-ready creator so isometric stage state & live hover state can merge
 * into the unified root simulation store in Phase 2.
 */
export const createStageSlice: StateCreator<StageSlice, [], [], StageSlice> = (set, get) => ({
  day: null,
  totalDays: 0,
  params: null,
  currency: "INR",
  simTime: 0,
  playing: true,
  speed: 9,
  tourMonth: false,
  hoverHit: null,
  onScrub: noop,
  onTogglePlay: noop,
  onPrevDay: noop,
  onNextDay: noop,
  onChangeSpeed: noop,
  onToggleTourMonth: noop,
  onTickFrame: noop,

  syncStage: (payload) => {
    const cur = get();
    if (
      cur.day === payload.day &&
      cur.totalDays === payload.totalDays &&
      cur.params === payload.params &&
      cur.currency === payload.currency &&
      cur.playing === payload.playing &&
      cur.speed === payload.speed &&
      cur.tourMonth === payload.tourMonth &&
      cur.onScrub === payload.onScrub &&
      cur.onTogglePlay === payload.onTogglePlay &&
      cur.onPrevDay === payload.onPrevDay &&
      cur.onNextDay === payload.onNextDay &&
      cur.onChangeSpeed === payload.onChangeSpeed &&
      cur.onToggleTourMonth === payload.onToggleTourMonth &&
      cur.onTickFrame === payload.onTickFrame
    ) {
      return;
    }
    set({
      day: payload.day,
      totalDays: payload.totalDays,
      params: payload.params,
      currency: payload.currency,
      playing: payload.playing,
      speed: payload.speed,
      tourMonth: payload.tourMonth,
      onScrub: payload.onScrub,
      onTogglePlay: payload.onTogglePlay,
      onPrevDay: payload.onPrevDay,
      onNextDay: payload.onNextDay,
      onChangeSpeed: payload.onChangeSpeed,
      onToggleTourMonth: payload.onToggleTourMonth,
      onTickFrame: payload.onTickFrame,
    });
  },

  syncSimTime: (simTime) => {
    if (get().simTime === simTime) return;
    set({ simTime });
  },

  setHoverHit: (hoverHit) => set({ hoverHit }),

  scrub: (minutes) => {
    get().onScrub(minutes);
  },

  togglePlay: () => {
    get().onTogglePlay();
  },

  prevDay: () => {
    get().onPrevDay();
  },

  nextDay: () => {
    get().onNextDay();
  },

  changeSpeed: (speed) => {
    get().onChangeSpeed(speed);
  },

  toggleTourMonth: () => {
    get().onToggleTourMonth();
  },

  tickFrame: (dtSeconds) => {
    get().onTickFrame(dtSeconds);
  },
});

export const useStageStore = create<StageSlice>()(createStageSlice);
