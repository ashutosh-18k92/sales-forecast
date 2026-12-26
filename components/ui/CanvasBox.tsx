"use client";

import { useEffect, useRef } from "react";

export interface CanvasController {
  render: () => void;
  destroy: () => void;
}

export interface CanvasBoxProps {
  onMount: (canvas: HTMLCanvasElement) => CanvasController;
  className?: string;
  ariaLabel?: string;
}

export default function CanvasBox({ onMount, className, ariaLabel }: CanvasBoxProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onMountRef = useRef(onMount);
  onMountRef.current = onMount;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const controller = onMountRef.current(canvas);

    const handleResize = () => {
      controller.render();
    };

    window.addEventListener("resize", handleResize);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && wrapRef.current) {
      observer = new ResizeObserver(handleResize);
      observer.observe(wrapRef.current);
    }

    return () => {
      window.removeEventListener("resize", handleResize);
      observer?.disconnect();
      controller.destroy();
    };
  }, []);

  return (
    <div ref={wrapRef} className={className ? `chart-canvas-wrap ${className}` : "chart-canvas-wrap"}>
      <canvas ref={canvasRef} aria-label={ariaLabel} />
    </div>
  );
}
