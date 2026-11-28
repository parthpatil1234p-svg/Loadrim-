import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { applyCategoryCalibration } from '@/lib/estimation-bias';

const resolveSchema = z.object({
  action: z.enum(['DEFER', 'MICRO_SPLIT', 'PUSH_DEADLINE']),
  originalTask: z.object({
    title: z.string(),
    estimatedMinutes: z.number(),
    category: z.string(),
    priority: z.enum(['P1', 'P2', 'P3']),
    scheduledDate: z.string(),
  }),
  targetTaskId: z.string().optional(),
  todayMinutes: z.number().optional(),
  deferredDate: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = resolveSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Invalid trade-off resolution payload' } },
        { status: 400 }
      );
    }

    const { action, originalTask, targetTaskId, todayMinutes, deferredDate } = parsed.data;

    let multiplierRecord = await prisma.categoryMultiplier.findUnique({
      where: { category: originalTask.category },
    });
    const multiplier = multiplierRecord?.multiplier ?? 1.0;
    const calibratedMinutes = applyCategoryCalibration(originalTask.estimatedMinutes, multiplier);

    const result = await prisma.$transaction(async (tx) => {
      if (action === 'DEFER') {
        if (!targetTaskId) {
          throw new Error('targetTaskId is required for DEFER action');
        }

        // 1. Defer the target low-priority task to tomorrow
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowStr = tomorrow.toISOString().split('T')[0];

        await tx.task.update({
          where: { id: targetTaskId },
          data: {
            scheduledDate: tomorrowStr,
            status: 'DEFERRED',
          },
        });

        // 2. Insert the new proposed task
        const newTask = await tx.task.create({
          data: {
            title: originalTask.title,
            estimatedMinutes: originalTask.estimatedMinutes,
            calibratedMinutes,
            category: originalTask.category,
            priority: originalTask.priority,
            scheduledDate: originalTask.scheduledDate,
            status: 'PENDING',
          },
        });

        return { action, resolved: true, newTask };
      }

      if (action === 'MICRO_SPLIT') {
        const splitChunkMinutes = todayMinutes ?? 25;
        const remainingMinutes = Math.max(5, calibratedMinutes - splitChunkMinutes);
        const deferredTargetDate = deferredDate ?? originalTask.scheduledDate;

        // 1. Create today's 25m micro-step
        const todayChunk = await tx.task.create({
          data: {
            title: `[Part 1 - ${splitChunkMinutes}m] ${originalTask.title}`,
            estimatedMinutes: splitChunkMinutes,
            calibratedMinutes: splitChunkMinutes,
            category: originalTask.category,
            priority: originalTask.priority,
            scheduledDate: originalTask.scheduledDate,
            status: 'PENDING',
            isMicroSplit: true,
          },
        });

        // 2. Create deferred remainder task
        const remainderChunk = await tx.task.create({
          data: {
            title: `[Remainder - ${remainingMinutes}m] ${originalTask.title}`,
            estimatedMinutes: remainingMinutes,
            calibratedMinutes: remainingMinutes,
            category: originalTask.category,
            priority: originalTask.priority,
            scheduledDate: deferredTargetDate,
            status: 'PENDING',
            isMicroSplit: true,
            parentTaskId: todayChunk.id,
          },
        });

        return { action, resolved: true, todayChunk, remainderChunk };
      }

      if (action === 'PUSH_DEADLINE') {
        const targetDate = deferredDate ?? originalTask.scheduledDate;
        const pushedTask = await tx.task.create({
          data: {
            title: originalTask.title,
            estimatedMinutes: originalTask.estimatedMinutes,
            calibratedMinutes,
            category: originalTask.category,
            priority: originalTask.priority,
            scheduledDate: targetDate,
            status: 'PENDING',
          },
        });

        return { action, resolved: true, pushedTask };
      }

      throw new Error(`Unsupported action ${action}`);
    });

    return NextResponse.json({ data: result }, { status: 200 });
  } catch (error) {
    console.error('Failed to resolve trade-off:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Could not execute trade-off resolution' } },
      { status: 500 }
    );
  }
}
