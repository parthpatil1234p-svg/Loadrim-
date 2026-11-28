import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { calculateNewMultiplier } from '@/lib/estimation-bias';
import { isLateNightTime } from '@/lib/capacity-engine';

const completeSchema = z.object({
  actualMinutes: z.number().min(1).max(1440),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = completeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Invalid actual minutes' } },
        { status: 400 }
      );
    }

    const { actualMinutes } = parsed.data;
    const task = await prisma.task.findUnique({ where: { id } });

    if (!task) {
      return NextResponse.json(
        { error: { code: 'NOT_FOUND', message: 'Task not found' } },
        { status: 404 }
      );
    }

    const isOverrun = actualMinutes > task.calibratedMinutes;
    const isLateNight = isLateNightTime(new Date());

    // Atomic update of task, calibration multiplier, and burnout counters
    const result = await prisma.$transaction(async (tx) => {
      const completedTask = await tx.task.update({
        where: { id },
        data: {
          status: 'COMPLETED',
          actualMinutes,
          completedAt: new Date(),
        },
      });

      // Update Category Multiplier
      let cat = await tx.categoryMultiplier.findUnique({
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

      // Check Burnout Guard Trigger (3 consecutive overruns OR 2 consecutive late nights)
      let settings = await tx.userSettings.findFirst();
      let consecutiveOverruns = settings?.consecutiveOverruns ?? 0;
      let consecutiveLateNights = settings?.consecutiveLateNights ?? 0;

      if (isOverrun) {
        consecutiveOverruns += 1;
      } else {
        consecutiveOverruns = 0; // reset on clean completion
      }

      if (isLateNight) {
        consecutiveLateNights += 1;
      } else {
        consecutiveLateNights = 0;
      }

      const shouldThrottleBurnout = consecutiveOverruns >= 3 || consecutiveLateNights >= 2;

      if (settings) {
        await tx.userSettings.update({
          where: { id: settings.id },
          data: {
            consecutiveOverruns,
            consecutiveLateNights,
            burnoutThrottled: shouldThrottleBurnout ? true : settings.burnoutThrottled,
          },
        });
      }

      return {
        completedTask,
        telemetry: {
          category: task.category,
          newMultiplier,
          sampleCount,
          isOverrun,
          consecutiveOverruns,
          burnoutTriggered: shouldThrottleBurnout,
        },
      };
    });

    return NextResponse.json({ data: result });
  } catch (error) {
    console.error('Failed to complete task:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Could not mark task completed' } },
      { status: 500 }
    );
  }
}
