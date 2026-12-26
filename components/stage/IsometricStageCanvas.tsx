"use client";

import { memo, useEffect, useRef } from "react";
import { IsometricCafeRenderer } from "@/lib/isometric-cafe";
import { useSimulationStore } from "@/store/simulationStore";

/**
 * Imperative canvas adapter pairing IsometricCafeRenderer with the root Zustand store.
 * Subscribes transiently to simTime so 60 FPS frame updates stay strictly in Canvas 2D.
 */
const IsometricStageCanvas = memo(function IsometricStageCanvas() {
  const day = useSimulationStore((s) => {
    if (!s.simResult) return null;
    return s.simResult.days[s.selectedDayIdx] ?? s.simResult.days[0] ?? null;
  });
  const params = useSimulationStore((s) => s.params);
  const currency = useSimulationStore((s) => s.currency);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<IsometricCafeRenderer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new IsometricCafeRenderer(canvas, {
      onHoverTable: (hit) => useSimulationStore.getState().setHoverHit(hit),
    });
    rendererRef.current = renderer;

    const initial = useSimulationStore.getState();
    const initialDay = initial.simResult
      ? initial.simResult.days[initial.selectedDayIdx] ?? initial.simResult.days[0] ?? null
      : null;
    if (initialDay) {
      renderer.setDay(initialDay, initial.params);
    }
    renderer.setCurrency(initial.currency);
    renderer.setSimTime(initial.simTime);

    const unsubscribeSimTime = useSimulationStore.subscribe((state, prevState) => {
      if (state.simTime !== prevState.simTime) {
        renderer.setSimTime(state.simTime);
      }
    });

    let rafId = 0;
    let lastMs = 0;
    const loop = (nowMs: number) => {
      const dt = lastMs ? Math.min(0.05, (nowMs - lastMs) / 1000) : 0.016;
      lastMs = nowMs;
      useSimulationStore.getState().tickFrame(dt);
      renderer.render(dt);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      unsubscribeSimTime();
      renderer.destroy();
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!rendererRef.current || !day) return;
    rendererRef.current.setDay(day, params);
  }, [day, params]);

  useEffect(() => {
    rendererRef.current?.setCurrency(currency);
  }, [currency]);

  return <canvas ref={canvasRef} id="cafeCanvas" aria-label="Animated isometric restaurant floor" />;
});

export default IsometricStageCanvas;
