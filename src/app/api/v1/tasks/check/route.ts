import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { calculateEffectiveCapacity } from '@/lib/capacity-engine';
import { applyCategoryCalibration } from '@/lib/estimation-bias';
import { generateTradeoffOptions } from '@/lib/tradeoff-resolver';
import { getTodayDateString } from '@/lib/utils';
import { TaskItem } from '@/types';

const checkTaskSchema = z.object({
  title: z.string().min(1),
  estimatedMinutes: z.number().min(5).max(720),
  category: z.string().default('general'),
  priority: z.enum(['P1', 'P2', 'P3']).default('P2'),
  scheduledDate: z.string().default(getTodayDateString()),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = checkTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Invalid task check request', details: parsed.error.format() } },
        { status: 400 }
      );
    }

    const { title, estimatedMinutes, category, scheduledDate } = parsed.data;

    let multiplierRecord = await prisma.categoryMultiplier.findUnique({
      where: { category },
    });
    const multiplier = multiplierRecord?.multiplier ?? 1.0;
    const calibratedMinutes = applyCategoryCalibration(estimatedMinutes, multiplier);

    let settings = await prisma.userSettings.findFirst();
    const effectiveCapacityMinutes = calculateEffectiveCapacity({
      availableHours: settings?.availableHours ?? 4.0,
      focusFactor: settings?.focusFactor ?? 0.70,
      isThrottled: settings?.burnoutThrottled ?? false,
      throttlePercent: settings?.burnoutThrottlePercent ?? 0.20,
    });

    const existingTasks = await prisma.task.findMany({
      where: {
        scheduledDate,
        status: { in: ['PENDING', 'IN_PROGRESS', 'COMPLETED'] },
      },
    });

    const currentCommitted = existingTasks.reduce((acc, t) => acc + t.calibratedMinutes, 0);
    const newCommittedMinutes = currentCommitted + calibratedMinutes;
    const willBreach = newCommittedMinutes > effectiveCapacityMinutes;
    const safeRemainingMinutes = Math.max(0, effectiveCapacityMinutes - currentCommitted);

    if (willBreach) {
      const overflowMinutes = newCommittedMinutes - effectiveCapacityMinutes;
      const tradeoffOptions = generateTradeoffOptions(
        title,
        calibratedMinutes,
        overflowMinutes,
        existingTasks as unknown as TaskItem[]
      );

      return NextResponse.json({
        data: {
          willBreach: true,
          calibratedMinutes,
          newCommittedMinutes,
          effectiveCapacityMinutes,
          safeRemainingMinutes,
          overflowMinutes,
          tradeoffOptions,
        },
      });
    }

    return NextResponse.json({
      data: {
        willBreach: false,
        calibratedMinutes,
        newCommittedMinutes,
        effectiveCapacityMinutes,
        safeRemainingMinutes,
      },
    });
  } catch (error) {
    console.error('Task check failed:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Could not perform task capacity check' } },
      { status: 500 }
    );
  }
}
