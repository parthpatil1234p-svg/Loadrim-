import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { calculateEffectiveCapacity, isLateNightTime } from '@/lib/capacity-engine';
import { calculateNewMultiplier } from '@/lib/estimation-bias';
import { apiError, getOrCreateSettings, parseJsonBody } from '@/lib/api-helpers';

const completeSchema = z
  .object({
    actualMinutes: z.number().int().min(1).max(1440),
  })
  .strict();

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const jsonResult = await parseJsonBody(req);
    if (!jsonResult.ok) return jsonResult.response;

    const parsed = completeSchema.safeParse(jsonResult.data);
    if (!parsed.success) {
      return apiError(400, 'INVALID_INPUT', 'Invalid actual minutes', parsed.error.format());
    }

    const { actualMinutes } = parsed.data;
    const task = await prisma.task.findUnique({ where: { id } });

    if (!task) {
      return apiError(404, 'NOT_FOUND', 'Task not found');
    }

    if (task.status === 'COMPLETED') {
      return apiError(409, 'ALREADY_COMPLETED', 'Task has already been marked completed');
    }

    const isOverrun = actualMinutes > task.calibratedMinutes;
    const isLateNight = isLateNightTime(new Date());

    const result = await prisma.$transaction(async (tx) => {
      const completedTask = await tx.task.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          actualMinutes,
          completedAt: new Date(),
        },
      });

      const cat = await tx.categoryMultiplier.findUnique({
        where: { category: task.category },
      });

      const { multiplier: newMultiplier, sampleCount } = calculateNewMultiplier(
        cat?.multiplier ?? 1.0,
        cat?.sampleCount ?? 0,
        task.estimatedMinutes,
        actualMinutes
      );

      await tx.categoryMultiplier.upsert({
        where: { category: task.category },
        create: {
          category: task.category,
          multiplier: newMultiplier,
          sampleCount,
        },
        update: {
          multiplier: newMultiplier,
          sampleCount,
        },
      });

      const settings = await getOrCreateSettings(tx);
      const effectiveCapacityMinutes = calculateEffectiveCapacity({
        availableHours: settings.availableHours,
        focusFactor: settings.focusFactor,
        isThrottled: settings.burnoutThrottled,
        throttlePercent: settings.burnoutThrottlePercent,
      });

      const existingDailyLog = await tx.dailyLog.findUnique({
        where: { date: task.scheduledDate },
      });

      let consecutiveOverruns = settings.consecutiveOverruns;
      let consecutiveLateNights = settings.consecutiveLateNights;

      consecutiveOverruns = isOverrun ? consecutiveOverruns + 1 : 0;

      // Only increment late-night streak once per calendar day
      if (isLateNight && !existingDailyLog?.lateNightLogged) {
        consecutiveLateNights += 1;
      } else if (!isLateNight && !existingDailyLog?.lateNightLogged) {
        consecutiveLateNights = 0;
      }

      const shouldThrottleBurnout = consecutiveOverruns >= 3 || consecutiveLateNights >= 2;
      const burnoutActive = shouldThrottleBurnout ? true : settings.burnoutThrottled;

      await tx.userSettings.update({
        where: { id: settings.id },
        data: {
          consecutiveOverruns,
          consecutiveLateNights,
          burnoutThrottled: burnoutActive,
        },
      });

      await tx.dailyLog.upsert({
        where: { date: task.scheduledDate },
        create: {
          date: task.scheduledDate,
          effectiveCapacityMinutes,
          completedMinutes: actualMinutes,
          wasThrottled: burnoutActive,
          lateNightLogged: isLateNight,
        },
        update: {
          completedMinutes: { increment: actualMinutes },
          wasThrottled: burnoutActive,
          ...(isLateNight ? { lateNightLogged: true } : {}),
        },
      });

      return {
        completedTask,
        telemetry: {
          category: task.category,
          newMultiplier,
          sampleCount,
          isOverrun,
          consecutiveOverruns,
          consecutiveLateNights,
          burnoutTriggered: shouldThrottleBurnout,
        },
      };
    });

    return NextResponse.json({ data: result });
  } catch (error) {
    console.error('Failed to complete task:', error);
    return apiError(500, 'INTERNAL_ERROR', 'Could not mark task completed');
  }
}
