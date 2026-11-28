import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { calculateEffectiveCapacity } from '@/lib/capacity-engine';

const settingsSchema = z.object({
  availableHours: z.number().min(0.5).max(24),
  focusFactor: z.number().min(0.2).max(1.0),
});

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = settingsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Invalid settings payload', details: parsed.error.format() } },
        { status: 400 }
      );
    }

    const { availableHours, focusFactor } = parsed.data;

    let settings = await prisma.userSettings.findFirst();
    const effectiveCapacityMinutes = calculateEffectiveCapacity({
      availableHours,
      focusFactor,
      isThrottled: settings?.burnoutThrottled ?? false,
      throttlePercent: settings?.burnoutThrottlePercent ?? 0.20,
    });

    if (settings) {
      settings = await prisma.userSettings.update({
        where: { id: settings.id },
        data: {
          availableHours,
          focusFactor,
          effectiveCapacityMinutes,
        },
      });
    } else {
      settings = await prisma.userSettings.create({
        data: {
          availableHours,
          focusFactor,
          effectiveCapacityMinutes,
        },
      });
    }

    return NextResponse.json({ data: settings });
  } catch (error) {
    console.error('Failed to update capacity settings:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to update capacity settings' } },
      { status: 500 }
    );
  }
}
