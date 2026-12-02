import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { applyCategoryCalibration } from '@/lib/estimation-bias';
import { apiError, dateStringSchema, isPrismaNotFoundError, parseJsonBody } from '@/lib/api-helpers';
import { getDatePlusDays } from '@/lib/utils';

const resolveSchema = z
  .object({
    action: z.enum(['DEFER', 'MICRO_SPLIT', 'PUSH_DEADLINE']),
    originalTask: z
      .object({
        title: z.string().trim().min(1).max(200),
        estimatedMinutes: z.number().int().min(5).max(720),
        category: z.string().trim().min(1).max(40),
        priority: z.enum(['P1', 'P2', 'P3']),
        scheduledDate: dateStringSchema,
      })
      .strict(),
    targetTaskId: z.string().min(1).optional(),
    todayMinutes: z.number().int().min(5).max(120).optional(),
    deferredDate: dateStringSchema.optional(),
  })
  .strict();

export async function POST(req: NextRequest) {
  try {
    const jsonResult = await parseJsonBody(req);
    if (!jsonResult.ok) return jsonResult.response;

    const parsed = resolveSchema.safeParse(jsonResult.data);
    if (!parsed.success) {
      return apiError(400, 'INVALID_INPUT', 'Invalid trade-off resolution payload', parsed.error.format());
    }

    const { action, originalTask, targetTaskId, todayMinutes, deferredDate } = parsed.data;
    const nextDayDate = deferredDate ?? getDatePlusDays(originalTask.scheduledDate, 1);

    if (action === 'DEFER' && !targetTaskId) {
      return apiError(400, 'MISSING_TARGET_TASK', 'targetTaskId is required for DEFER action');
    }

    const multiplierRecord = await prisma.categoryMultiplier.findUnique({
      where: { category: originalTask.category },
    });
    const multiplier = multiplierRecord?.multiplier ?? 1.0;
    const calibratedMinutes = applyCategoryCalibration(originalTask.estimatedMinutes, multiplier);

    const result = await prisma.$transaction(async (tx) => {
      if (action === 'DEFER') {
        await tx.task.update({
          where: { id: targetTaskId! },
          data: {
            scheduledDate: nextDayDate,
            status: 'DEFERRED',
          },
        });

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

        const remainderChunk = await tx.task.create({
          data: {
            title: `[Remainder - ${remainingMinutes}m] ${originalTask.title}`,
            estimatedMinutes: remainingMinutes,
            calibratedMinutes: remainingMinutes,
            category: originalTask.category,
            priority: originalTask.priority,
            scheduledDate: nextDayDate,
            status: 'PENDING',
            isMicroSplit: true,
            parentTaskId: todayChunk.id,
          },
        });

        return { action, resolved: true, todayChunk, remainderChunk };
      }

      const pushedTask = await tx.task.create({
        data: {
          title: originalTask.title,
          estimatedMinutes: originalTask.estimatedMinutes,
          calibratedMinutes,
          category: originalTask.category,
          priority: originalTask.priority,
          scheduledDate: nextDayDate,
          status: 'PENDING',
        },
      });

      return { action, resolved: true, pushedTask };
    });

    return NextResponse.json({ data: result }, { status: 200 });
  } catch (error) {
    if (isPrismaNotFoundError(error)) {
      return apiError(404, 'TARGET_TASK_NOT_FOUND', 'Target task to defer was not found');
    }
    console.error('Failed to resolve trade-off:', error);
    return apiError(500, 'INTERNAL_ERROR', 'Could not execute trade-off resolution');
  }
}
