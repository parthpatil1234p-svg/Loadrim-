import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { calculateEffectiveCapacity, calculateRimPercentage, getRimStatus } from '@/lib/capacity-engine';
import { getTodayDateString } from '@/lib/utils';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date') || getTodayDateString();

    let settings = await prisma.userSettings.findFirst();
    if (!settings) {
      settings = await prisma.userSettings.create({
        data: {
          availableHours: 4.0,
          focusFactor: 0.70,
          effectiveCapacityMinutes: 168,
          burnoutThrottled: false,
          burnoutThrottlePercent: 0.20,
          consecutiveOverruns: 0,
          consecutiveLateNights: 0,
        },
      });
    }

    const effectiveCapacityMinutes = calculateEffectiveCapacity({
      availableHours: settings.availableHours,
      focusFactor: settings.focusFactor,
      isThrottled: settings.burnoutThrottled,
      throttlePercent: settings.burnoutThrottlePercent,
    });

    const tasks = await prisma.task.findMany({
      where: {
        scheduledDate: date,
        status: { in: ['PENDING', 'IN_PROGRESS', 'COMPLETED'] },
      },
      select: { calibratedMinutes: true, status: true },
    });

    const committedMinutes = tasks.reduce((sum, t) => sum + t.calibratedMinutes, 0);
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
            ? 'Burnout Guard active: Daily capacity cap throttled by 20% due to repeated overruns/late hours.'
            : null,
        },
      },
    });
  } catch (error) {
    console.error('Failed to fetch capacity:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to compute daily capacity' } },
      { status: 500 }
    );
  }
}
