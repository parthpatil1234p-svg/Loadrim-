import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { calculateEffectiveCapacity, calculateRimPercentage, getRimStatus } from '@/lib/capacity-engine';
import { apiError, dateStringSchema, getOrCreateSettings } from '@/lib/api-helpers';
import { getTodayDateString } from '@/lib/utils';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawDate = searchParams.get('date');
    const date = rawDate || getTodayDateString();

    if (rawDate && !dateStringSchema.safeParse(rawDate).success) {
      return apiError(400, 'INVALID_DATE', 'Query param "date" must be YYYY-MM-DD');
    }

    const [settings, taskSum, calibrations] = await Promise.all([
      getOrCreateSettings(),
      prisma.task.aggregate({
        where: {
          scheduledDate: date,
          status: { in: ['PENDING', 'IN_PROGRESS', 'COMPLETED'] },
        },
        _sum: { calibratedMinutes: true },
      }),
      prisma.categoryMultiplier.findMany({
        where: { multiplier: { gt: 1.0 } },
        select: { category: true, multiplier: true, sampleCount: true },
        orderBy: { category: 'asc' },
      }),
    ]);

    const effectiveCapacityMinutes = calculateEffectiveCapacity({
      availableHours: settings.availableHours,
      focusFactor: settings.focusFactor,
      isThrottled: settings.burnoutThrottled,
      throttlePercent: settings.burnoutThrottlePercent,
    });

    const committedMinutes = taskSum._sum.calibratedMinutes ?? 0;
    const remainingMinutes = Math.max(0, effectiveCapacityMinutes - committedMinutes);
    const rimPercentage = calculateRimPercentage(committedMinutes, effectiveCapacityMinutes);
    const status = getRimStatus(rimPercentage);

    return NextResponse.json({
      data: {
        date,
        availableHours: settings.availableHours,
        focusFactor: settings.focusFactor,
        baseCapacityMinutes: Math.round(settings.availableHours * settings.focusFactor * 60),
        effectiveCapacityMinutes,
        committedMinutes,
        remainingMinutes,
        rimPercentage,
        status,
        burnoutGuard: {
          isThrottled: settings.burnoutThrottled,
          consecutiveOverruns: settings.consecutiveOverruns,
          consecutiveLateNights: settings.consecutiveLateNights,
          warning: settings.burnoutThrottled
            ? 'Burnout Guard active: Daily capacity cap throttled by 20% due to repeated overruns or late-night blocks.'
            : null,
        },
        calibrations,
      },
    });
  } catch (error) {
    console.error('Failed to fetch capacity:', error);
    return apiError(500, 'INTERNAL_ERROR', 'Failed to compute daily capacity');
  }
}
