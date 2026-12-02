import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { calculateEffectiveCapacity } from '@/lib/capacity-engine';
import { apiError, getOrCreateSettings } from '@/lib/api-helpers';

export async function POST() {
  try {
    const settings = await getOrCreateSettings();
    const effectiveCapacityMinutes = calculateEffectiveCapacity({
      availableHours: settings.availableHours,
      focusFactor: settings.focusFactor,
      isThrottled: false,
      throttlePercent: settings.burnoutThrottlePercent,
    });

    const updated = await prisma.userSettings.update({
      where: { id: settings.id },
      data: {
        burnoutThrottled: false,
        consecutiveOverruns: 0,
        consecutiveLateNights: 0,
        effectiveCapacityMinutes,
      },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error('Failed to reset burnout guard:', error);
    return apiError(500, 'INTERNAL_ERROR', 'Failed to reset burnout guard');
  }
}
