import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { calculateEffectiveCapacity } from '@/lib/capacity-engine';
import { apiError, getOrCreateSettings, parseJsonBody } from '@/lib/api-helpers';

const settingsSchema = z
  .object({
    availableHours: z.number().min(0.5).max(16),
    focusFactor: z.number().min(0.2).max(1.0),
  })
  .strict();

export async function PATCH(req: NextRequest) {
  try {
    const jsonResult = await parseJsonBody(req);
    if (!jsonResult.ok) return jsonResult.response;

    const parsed = settingsSchema.safeParse(jsonResult.data);
    if (!parsed.success) {
      return apiError(400, 'INVALID_INPUT', 'Invalid settings payload', parsed.error.format());
    }

    const { availableHours, focusFactor } = parsed.data;
    const settings = await getOrCreateSettings();

    const effectiveCapacityMinutes = calculateEffectiveCapacity({
      availableHours,
      focusFactor,
      isThrottled: settings.burnoutThrottled,
      throttlePercent: settings.burnoutThrottlePercent,
    });

    const updated = await prisma.userSettings.update({
      where: { id: settings.id },
      data: {
        availableHours,
        focusFactor,
        effectiveCapacityMinutes,
      },
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error('Failed to update capacity settings:', error);
    return apiError(500, 'INTERNAL_ERROR', 'Failed to update capacity settings');
  }
}
