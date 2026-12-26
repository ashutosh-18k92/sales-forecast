"use client";

import { type KeyboardEvent, type PointerEvent, useCallback, useEffect, useRef } from "react";
import { stepByFine } from "./stepMath";

export interface ValueStepperProps {
  value: number;
  valueText: string;
  min: number;
  max: number;
  fineStep: number;
  disabled?: boolean;
  compact?: boolean;
  ariaLabel: string;
  onChange: (nextValue: number) => void;
}

const HOLD_DELAY_MS = 350;
const HOLD_INTERVAL_MS = 75;

/**
 * Monument Valley rounded-rect [− | value | +] fine stepper control.
 * Read-only formatted readout (no direct text input), single-click + press-and-hold
 * auto-repeat, keyboard Arrow support, and disabled boundary states.
 */
export default function ValueStepper({
  value,
  valueText,
  min,
  max,
  fineStep,
  disabled = false,
  compact = false,
  ariaLabel,
  onChange,
}: ValueStepperProps) {
  const valueRef = useRef(value);
  valueRef.current = value;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const boundsRef = useRef({ min, max, fineStep, disabled });
  boundsRef.current = { min, max, fineStep, disabled };

  const delayTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const stopHold = useCallback(() => {
    if (delayTimerRef.current !== null) {
      clearTimeout(delayTimerRef.current);
      delayTimerRef.current = null;
    }
    if (repeatTimerRef.current !== null) {
      clearInterval(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
  }, []);

  useEffect(() => stopHold, [stopHold]);

  const applyStep = useCallback((direction: -1 | 1): boolean => {
    const { min: lo, max: hi, fineStep: step, disabled: isOff } = boundsRef.current;
    if (isOff) return false;
    const cur = valueRef.current;
    const next = stepByFine(cur, direction, lo, hi, step);
    if (next === cur) return false;
    valueRef.current = next;
    onChangeRef.current(next);
    return true;
  }, []);

  const handlePointerDown = (direction: -1 | 1) => (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0) return;
    stopHold();
    const moved = applyStep(direction);
    if (!moved) return;

    const handleGlobalUp = () => {
      stopHold();
      window.removeEventListener("pointerup", handleGlobalUp);
      window.removeEventListener("pointercancel", handleGlobalUp);
    };
    window.addEventListener("pointerup", handleGlobalUp);
    window.addEventListener("pointercancel", handleGlobalUp);

    delayTimerRef.current = setTimeout(() => {
      delayTimerRef.current = null;
      repeatTimerRef.current = setInterval(() => {
        if (!applyStep(direction)) {
          stopHold();
        }
      }, HOLD_INTERVAL_MS);
    }, HOLD_DELAY_MS);
  };

  const handleButtonKeyDown = (direction: -1 | 1) => (e: KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      applyStep(direction);
    } else if (e.key === "ArrowUp" || e.key === "ArrowRight") {
      e.preventDefault();
      applyStep(1);
    } else if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
      e.preventDefault();
      applyStep(-1);
    }
  };

  const decDisabled = disabled || value <= min;
  const incDisabled = disabled || value >= max;

  return (
    <div
      className={`value-stepper${compact ? " is-compact" : ""}${disabled ? " is-disabled" : ""}`}
      role="group"
      aria-label={ariaLabel}
    >
      <button
        type="button"
        className="value-stepper-btn"
        aria-label={`Decrease ${ariaLabel} by ${fineStep}`}
        disabled={decDisabled}
        onPointerDown={handlePointerDown(-1)}
        onPointerLeave={stopHold}
        onBlur={stopHold}
        onKeyDown={handleButtonKeyDown(-1)}
      >
        −
      </button>
      <output className="value-stepper-readout">{valueText}</output>
      <button
        type="button"
        className="value-stepper-btn"
        aria-label={`Increase ${ariaLabel} by ${fineStep}`}
        disabled={incDisabled}
        onPointerDown={handlePointerDown(1)}
        onPointerLeave={stopHold}
        onBlur={stopHold}
        onKeyDown={handleButtonKeyDown(1)}
      >
        +
      </button>
    </div>
  );
}
