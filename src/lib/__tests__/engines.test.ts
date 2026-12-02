import { describe, it, expect } from 'vitest';
import {
  calculateBaseCapacity,
  calculateEffectiveCapacity,
  calculateRimPercentage,
  getRimStatus,
  isLateNightTime,
} from '@/lib/capacity-engine';
import {
  calculateNewMultiplier,
  applyCategoryCalibration,
} from '@/lib/estimation-bias';
import { generateTradeoffOptions } from '@/lib/tradeoff-resolver';
import { formatMinutesToHours, getDatePlusDays } from '@/lib/utils';
import type { TaskItem } from '@/types';

describe('capacity-engine', () => {
  it.each([
    { hours: 4.0, factor: 0.7, expected: 168 },
    { hours: 6.0, factor: 0.75, expected: 270 },
    { hours: -2, factor: 0.7, expected: 0 },
    { hours: 2.0, factor: 0.01, expected: 12 }, // clamped to 0.1 min factor
    { hours: 2.0, factor: 1.5, expected: 120 }, // clamped to 1.0 max factor
  ])(
    'computes base capacity for $hours h @ $factor -> $expected min',
    ({ hours, factor, expected }) => {
      expect(calculateBaseCapacity(hours, factor)).toBe(expected);
    }
  );

  it('reduces effective capacity by 20% when burnout throttle is active', () => {
    const normal = calculateEffectiveCapacity({
      availableHours: 4.0,
      focusFactor: 0.7,
      isThrottled: false,
    });
    const throttled = calculateEffectiveCapacity({
      availableHours: 4.0,
      focusFactor: 0.7,
      isThrottled: true,
      throttlePercent: 0.2,
    });

    expect(normal).toBe(168);
    expect(throttled).toBe(134);
  });

  it.each([
    { committed: 0, cap: 168, expectedPct: 0, expectedStatus: 'SAFE' },
    { committed: 134, cap: 168, expectedPct: 79.8, expectedStatus: 'SAFE' },
    { committed: 135, cap: 168, expectedPct: 80.4, expectedStatus: 'CAUTION' },
    { committed: 168, cap: 168, expectedPct: 100, expectedStatus: 'BREACHED' },
    { committed: 500, cap: 168, expectedPct: 200, expectedStatus: 'BREACHED' },
    { committed: 50, cap: 0, expectedPct: 100, expectedStatus: 'BREACHED' },
  ])(
    'maps $committed/$cap min to $expectedPct% ($expectedStatus)',
    ({ committed, cap, expectedPct, expectedStatus }) => {
      const pct = calculateRimPercentage(committed, cap);
      expect(pct).toBe(expectedPct);
      expect(getRimStatus(pct)).toBe(expectedStatus);
    }
  );

  it.each([
    { hour: 23, expected: true },
    { hour: 2, expected: true },
    { hour: 4, expected: true },
    { hour: 5, expected: false },
    { hour: 14, expected: false },
    { hour: 22, expected: false },
  ])('detects late-night block at hour $hour -> $expected', ({ hour, expected }) => {
    const dt = new Date(2026, 10, 28, hour, 30, 0);
    expect(isLateNightTime(dt)).toBe(expected);
  });
});

describe('estimation-bias calibration', () => {
  it('keeps multiplier at 1.0 until 5 completed samples are reached', () => {
    let multiplier = 1.0;
    let sampleCount = 0;

    for (let i = 0; i < 4; i++) {
      const next = calculateNewMultiplier(multiplier, sampleCount, 30, 60);
      multiplier = next.multiplier;
      sampleCount = next.sampleCount;
      expect(multiplier).toBe(1.0);
    }

    const fifth = calculateNewMultiplier(multiplier, sampleCount, 30, 60);
    expect(fifth.sampleCount).toBe(5);
    expect(fifth.multiplier).toBe(1.25);
    expect(applyCategoryCalibration(40, fifth.multiplier)).toBe(50);
  });

  it('never shrinks task estimates below raw user input', () => {
    expect(applyCategoryCalibration(30, 0.8)).toBe(30);
  });
});

describe('tradeoff-resolver', () => {
  const makeTask = (overrides: Partial<TaskItem>): TaskItem => ({
    id: 'task-1',
    title: 'Sample Task',
    estimatedMinutes: 30,
    calibratedMinutes: 30,
    actualMinutes: null,
    priority: 'P2',
    category: 'coding',
    scheduledDate: '2026-11-28',
    status: 'PENDING',
    isMicroSplit: false,
    createdAt: '2026-11-28T08:00:00Z',
    updatedAt: '2026-11-28T08:00:00Z',
    ...overrides,
  });

  it('targets the lowest priority pending task for DEFER and sets tomorrow date on all options', () => {
    const existing = [
      makeTask({ id: 'p1', title: 'Critical Spec', priority: 'P1', calibratedMinutes: 60 }),
      makeTask({ id: 'p3', title: 'Clean Inbox', priority: 'P3', calibratedMinutes: 30 }),
      makeTask({ id: 'done', title: 'Already Done', priority: 'P3', status: 'COMPLETED' }),
    ];

    const options = generateTradeoffOptions('Deep Work Sprint', 90, existing, '2026-11-28');

    const defer = options.find((o) => o.type === 'DEFER');
    const split = options.find((o) => o.type === 'MICRO_SPLIT');
    const push = options.find((o) => o.type === 'PUSH_DEADLINE');

    expect(defer?.targetTaskId).toBe('p3');
    expect(defer?.newDate).toBe('2026-11-29');
    expect(split?.todayMinutes).toBe(25);
    expect(split?.tomorrowMinutes).toBe(65);
    expect(split?.newDate).toBe('2026-11-29');
    expect(push?.newDate).toBe('2026-11-29');
  });

  it('omits MICRO_SPLIT when proposed task is already <= 25 minutes', () => {
    const options = generateTradeoffOptions('Quick Fix', 25, [], '2026-11-28');
    expect(options.some((o) => o.type === 'MICRO_SPLIT')).toBe(false);
    expect(options.some((o) => o.type === 'PUSH_DEADLINE')).toBe(true);
  });
});

describe('date & formatting utilities', () => {
  it('advances calendar date across month boundaries without UTC drift', () => {
    expect(getDatePlusDays('2026-11-30', 1)).toBe('2026-12-01');
    expect(getDatePlusDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it.each([
    { mins: 45, expected: '45m' },
    { mins: 60, expected: '1h' },
    { mins: 168, expected: '2h 48m' },
  ])('formats $mins minutes as $expected', ({ mins, expected }) => {
    expect(formatMinutesToHours(mins)).toBe(expected);
  });
});
