import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { calculateEffectiveCapacity } from '@/lib/capacity-engine';
import { applyCategoryCalibration } from '@/lib/estimation-bias';
import { generateTradeoffOptions } from '@/lib/tradeoff-resolver';
import { apiError, dateStringSchema, getOrCreateSettings, parseJsonBody } from '@/lib/api-helpers';
import { getTodayDateString } from '@/lib/utils';
import { TaskItem } from '@/types';

const createTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    estimatedMinutes: z.number().int().min(5).max(720),
    category: z.string().trim().min(1).max(40).default('general'),
    priority: z.enum(['P1', 'P2', 'P3']).default('P2'),
    scheduledDate: dateStringSchema.optional(),
  })
  .strict();

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const rawDate = searchParams.get('date');
    const date = rawDate || getTodayDateString();

    if (rawDate && !dateStringSchema.safeParse(rawDate).success) {
      return apiError(400, 'INVALID_DATE', 'Query param "date" must be YYYY-MM-DD');
    }

    const tasks = await prisma.task.findMany({
      where: { scheduledDate: date },
      orderBy: [{ status: 'asc' }, { priority: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ data: tasks });
  } catch (error) {
    console.error('Failed to list tasks:', error);
    return apiError(500, 'INTERNAL_ERROR', 'Failed to retrieve tasks');
  }
}

export async function POST(req: NextRequest) {
  try {
    const jsonResult = await parseJsonBody(req);
    if (!jsonResult.ok) return jsonResult.response;

    const parsed = createTaskSchema.safeParse(jsonResult.data);
    if (!parsed.success) {
      return apiError(400, 'INVALID_INPUT', 'Invalid task input', parsed.error.format());
    }

    const { title, estimatedMinutes, category, priority } = parsed.data;
    const scheduledDate = parsed.data.scheduledDate ?? getTodayDateString();

    // Enforce the Hard Capacity Gate atomically on the server
    const outcome = await prisma.$transaction(async (tx) => {
      const [multiplierRecord, settings, existingTasks] = await Promise.all([
        tx.categoryMultiplier.findUnique({ where: { category } }),
        getOrCreateSettings(tx),
        tx.task.findMany({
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

      const currentCommitted = existingTasks.reduce((sum, t) => sum + t.calibratedMinutes, 0);
      const newCommitted = currentCommitted + calibratedMinutes;

      if (newCommitted > effectiveCapacityMinutes) {
        const overflowMinutes = newCommitted - effectiveCapacityMinutes;
        const tradeoffOptions = generateTradeoffOptions(
          title,
          calibratedMinutes,
          existingTasks as unknown as TaskItem[],
          scheduledDate
        );

        return {
          breached: true as const,
          overflowMinutes,
          calibratedMinutes,
          effectiveCapacityMinutes,
          currentCommitted,
          tradeoffOptions,
        };
      }

      const task = await tx.task.create({
        data: {
          title,
          estimatedMinutes,
          calibratedMinutes,
          category,
          priority,
          scheduledDate,
          status: 'PENDING',
        },
      });

      await tx.dailyLog.upsert({
        where: { date: scheduledDate },
        create: {
          date: scheduledDate,
          effectiveCapacityMinutes,
          committedMinutes: newCommitted,
          wasThrottled: settings.burnoutThrottled,
        },
        update: {
          effectiveCapacityMinutes,
          committedMinutes: newCommitted,
          wasThrottled: settings.burnoutThrottled,
        },
      });

      return { breached: false as const, task };
    });

    if (outcome.breached) {
      return NextResponse.json(
        {
          error: {
            code: 'RIM_CAPACITY_BREACHED',
            message: `Task exceeds ${scheduledDate} effective rim capacity by ${outcome.overflowMinutes} minutes.`,
            details: {
              effectiveCapacityMinutes: outcome.effectiveCapacityMinutes,
              currentCommittedMinutes: outcome.currentCommitted,
              calibratedMinutes: outcome.calibratedMinutes,
              overflowMinutes: outcome.overflowMinutes,
            },
          },
          data: {
            willBreach: true,
            calibratedMinutes: outcome.calibratedMinutes,
            overflowMinutes: outcome.overflowMinutes,
            tradeoffOptions: outcome.tradeoffOptions,
          },
        },
        { status: 409 }
      );
    }

    return NextResponse.json({ data: outcome.task }, { status: 201 });
  } catch (error) {
    console.error('Failed to create task:', error);
    return apiError(500, 'INTERNAL_ERROR', 'Could not create task');
  }
}
