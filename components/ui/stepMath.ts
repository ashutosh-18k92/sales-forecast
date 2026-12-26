export interface StepConfig {
  stepSizeUnit?: number;
  stepSizeCoarse?: number;
  stepSizeFine?: number;
}

export interface ResolvedSteps {
  coarseStep: number;
  fineStep: number;
}

export function roundToPrecision(value: number, step: number): number {
  const stepStr = String(step);
  const decIdx = stepStr.indexOf(".");
  const decimals = decIdx >= 0 ? stepStr.length - decIdx - 1 : 0;
  if (decimals === 0) return Math.round(value);
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

/**
 * Resolves coarse (slider) and fine (−/+ button) increments from unit & multipliers:
 *   coarseStep = stepSizeCoarse * stepSizeUnit  (default: 5 * 1)
 *   fineStep   = stepSizeFine   * stepSizeUnit  (default: 1 * 1)
 */
export function resolveSteps(config: StepConfig): ResolvedSteps {
  const unit = config.stepSizeUnit && config.stepSizeUnit > 0 ? config.stepSizeUnit : 1;
  const coarseMult =
    config.stepSizeCoarse && config.stepSizeCoarse > 0 ? config.stepSizeCoarse : 5;
  const fineMult = config.stepSizeFine && config.stepSizeFine > 0 ? config.stepSizeFine : 1;

  return {
    coarseStep: roundToPrecision(coarseMult * unit, unit),
    fineStep: roundToPrecision(fineMult * unit, unit),
  };
}

/**
 * Snaps a coarse slider drag value to multiples of coarseStep while always
 * allowing the exact min and max endpoints to be reached cleanly.
 */
export function snapToCoarseStep(
  raw: number,
  min: number,
  max: number,
  coarseStep: number
): number {
  if (max <= min) return min;
  if (raw <= min) return min;
  if (raw >= max) return max;
  const snapped = roundToPrecision(Math.round(raw / coarseStep) * coarseStep, coarseStep);
  return Math.max(min, Math.min(max, snapped));
}

/**
 * Steps a value by ±fineStep, clamped cleanly to [min, max] with decimal precision safety.
 */
export function stepByFine(
  current: number,
  direction: -1 | 1,
  min: number,
  max: number,
  fineStep: number
): number {
  if (max <= min) return min;
  const next = roundToPrecision(current + direction * fineStep, fineStep);
  return Math.max(min, Math.min(max, next));
}
