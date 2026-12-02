import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { calculateEffectiveCapacity } from '@/lib/capacity-engine';
import { applyCategoryCalibration } from '@/lib/estimation-bias';
import { generateTradeoffOptions } from '@/lib/tradeoff-resolver';
import { apiError, dateStringSchema, getOrCreateSettings, parseJsonBody } from '@/lib/api-helpers';
import { getTodayDateString } from '@/lib/utils';
import { TaskItem } from '@/types';

const checkTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    estimatedMinutes: z.number().int().min(5).max(720),
    category: z.string().trim().min(1).max(40).default('general'),
    priority: z.enum(['P1', 'P2', 'P3']).default('P2'),
    scheduledDate: dateStringSchema.optional(),
  })
  .strict();

export async function POST(req: NextRequest) {
  try {
    const jsonResult = await parseJsonBody(req);
    if (!jsonResult.ok) return jsonResult.response;

    const parsed = checkTaskSchema.safeParse(jsonResult.data);
    if (!parsed.success) {
      return apiError(400, 'INVALID_INPUT', 'Invalid task check request', parsed.error.format());
    }

    const { title, estimatedMinutes, category } = parsed.data;
    const scheduledDate = parsed.data.scheduledDate ?? getTodayDateString();

    const [multiplierRecord, settings, existingTasks] = await Promise.all([
      prisma.categoryMultiplier.findUnique({ where: { category } }),
      getOrCreateSettings(),
      prisma.task.findMany({
        where: {
          scheduledDate,
          status: { in: ['PENDING', 'IN_PROGRESS', 'COMPLETED'] },
        },
      }),
    ]);

    const multiplier = multiplierRecord?.multiplier ?? 1.0;
    const calibratedMinutes = applyCategoryCalibration(estimatedMinutes, multiplier);

    const effectiveCapacityMinutes = calculateEffectiveCapacity({
      availableHours: settings.availableHours,
      focusFactor: settings.focusFactor,
      isThrottled: settings.burnoutThrottled,
      throttlePercent: settings.burnoutThrottlePercent,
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
        existingTasks as unknown as TaskItem[],
        scheduledDate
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
    return apiError(500, 'INTERNAL_ERROR', 'Could not perform task capacity check');
  }
}
