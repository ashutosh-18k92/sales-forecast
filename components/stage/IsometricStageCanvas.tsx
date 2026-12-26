"use client";

import { memo, useEffect, useRef } from "react";
import { IsometricCafeRenderer } from "@/lib/isometric-cafe";
import { useStageStore } from "@/store/stageStore";

/**
 * Imperative canvas adapter pairing IsometricCafeRenderer with Zustand.
 * Subscribes transiently to simTime so 60 FPS frame updates stay strictly in Canvas 2D.
 */
const IsometricStageCanvas = memo(function IsometricStageCanvas() {
  const day = useStageStore((s) => s.day);
  const params = useStageStore((s) => s.params);
  const currency = useStageStore((s) => s.currency);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<IsometricCafeRenderer | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new IsometricCafeRenderer(canvas, {
      onHoverTable: (hit) => useStageStore.getState().setHoverHit(hit),
    });
    rendererRef.current = renderer;

    const initial = useStageStore.getState();
    if (initial.day && initial.params) {
      renderer.setDay(initial.day, initial.params);
    }
    renderer.setCurrency(initial.currency);
    renderer.setSimTime(initial.simTime);

    const unsubscribeSimTime = useStageStore.subscribe((state, prevState) => {
      if (state.simTime !== prevState.simTime) {
        renderer.setSimTime(state.simTime);
      }
    });

    let rafId = 0;
    let lastMs = 0;
    const loop = (nowMs: number) => {
      const dt = lastMs ? Math.min(0.05, (nowMs - lastMs) / 1000) : 0.016;
      lastMs = nowMs;
      useStageStore.getState().tickFrame(dt);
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
    if (!rendererRef.current || !day || !params) return;
    rendererRef.current.setDay(day, params);
  }, [day, params]);

  useEffect(() => {
    rendererRef.current?.setCurrency(currency);
  }, [currency]);

  return <canvas ref={canvasRef} id="cafeCanvas" aria-label="Animated isometric restaurant floor" />;
});

export default IsometricStageCanvas;
