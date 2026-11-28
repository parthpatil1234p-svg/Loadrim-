/**
 * Underestimation Bias & Multiplier Calibration Engine
 */

export const MIN_SAMPLES_FOR_CALIBRATION = 5;
export const MAX_CALIBRATION_MULTIPLIER = 2.5;
export const MIN_CALIBRATION_MULTIPLIER = 0.8;

export function calculateNewMultiplier(
  currentMultiplier: number,
  sampleCount: number,
  estimated: number,
  actual: number
): { multiplier: number; sampleCount: number } {
  if (estimated <= 0 || actual <= 0) {
    return { multiplier: currentMultiplier, sampleCount };
  }

  const ratio = actual / estimated;
  const newSampleCount = sampleCount + 1;

  if (newSampleCount < MIN_SAMPLES_FOR_CALIBRATION) {
    return { multiplier: 1.0, sampleCount: newSampleCount };
  }

  // Exponential moving average for smooth calibration
  const alpha = 0.25;
  const rawUpdated = currentMultiplier * (1 - alpha) + ratio * alpha;
  const clamped = Math.min(Math.max(rawUpdated, MIN_CALIBRATION_MULTIPLIER), MAX_CALIBRATION_MULTIPLIER);

  return {
    multiplier: Math.round(clamped * 100) / 100,
    sampleCount: newSampleCount,
  };
}

export function applyCategoryCalibration(rawMinutes: number, multiplier: number): number {
  return Math.round(rawMinutes * Math.max(multiplier, 1.0));
}
