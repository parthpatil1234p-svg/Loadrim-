/**
 * Core mathematical engine for Loadrim daily capacity and rim thresholds.
 */

export interface CapacityCalculationInput {
  availableHours: number;
  focusFactor: number;
  isThrottled: boolean;
  throttlePercent?: number;
}

export function calculateBaseCapacity(availableHours: number, focusFactor: number): number {
  const boundedHours = Math.max(0, availableHours);
  const boundedFactor = Math.min(Math.max(focusFactor, 0.1), 1.0);
  return Math.round(boundedHours * boundedFactor * 60);
}

export function calculateEffectiveCapacity(input: CapacityCalculationInput): number {
  const base = calculateBaseCapacity(input.availableHours, input.focusFactor);
  if (!input.isThrottled) return base;
  const reduction = input.throttlePercent ?? 0.20;
  return Math.round(base * (1.0 - reduction));
}

export function calculateRimPercentage(committedMinutes: number, effectiveCapacityMinutes: number): number {
  if (effectiveCapacityMinutes <= 0) return 100;
  return Math.min(Math.round((committedMinutes / effectiveCapacityMinutes) * 1000) / 10, 200);
}

export function getRimStatus(rimPercentage: number): 'SAFE' | 'CAUTION' | 'BREACHED' {
  if (rimPercentage >= 100) return 'BREACHED';
  if (rimPercentage >= 80) return 'CAUTION';
  return 'SAFE';
}

export function isLateNightTime(date: Date = new Date()): boolean {
  const hours = date.getHours();
  return hours >= 23 || hours < 5;
}
