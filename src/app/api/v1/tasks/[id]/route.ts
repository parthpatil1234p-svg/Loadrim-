import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { apiError, dateStringSchema, isPrismaNotFoundError, parseJsonBody } from '@/lib/api-helpers';

const updateTaskSchema = z
  .object({
    status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'DEFERRED']).optional(),
    scheduledDate: dateStringSchema.optional(),
    priority: z.enum(['P1', 'P2', 'P3']).optional(),
  })
  .strict();

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const jsonResult = await parseJsonBody(req);
    if (!jsonResult.ok) return jsonResult.response;

    const parsed = updateTaskSchema.safeParse(jsonResult.data);
    if (!parsed.success) {
      return apiError(400, 'INVALID_INPUT', 'Invalid update payload', parsed.error.format());
    }

    const updatedTask = await prisma.$transaction(async (tx) => {
      const existing = await tx.task.findUnique({ where: { id } });
      if (!existing) {
        return null;
      }

      if (parsed.data.status === 'IN_PROGRESS') {
        // Keep focus mode single-threaded per day
        await tx.task.updateMany({
          where: {
            scheduledDate: existing.scheduledDate,
            status: 'IN_PROGRESS',
            id: { not: id },
          },
          data: { status: 'PENDING' },
        });
      }

      const updateData: Record<string, unknown> = { ...parsed.data };
      if (parsed.data.status === 'IN_PROGRESS' && !existing.startedAt) {
        updateData.startedAt = new Date();
      }

      return tx.task.update({
        where: { id },
        data: updateData,
      });
    });

    if (!updatedTask) {
      return apiError(404, 'NOT_FOUND', 'Task not found');
    }

    return NextResponse.json({ data: updatedTask });
  } catch (error) {
    if (isPrismaNotFoundError(error)) {
      return apiError(404, 'NOT_FOUND', 'Task not found');
    }
    console.error('Failed to update task:', error);
    return apiError(500, 'INTERNAL_ERROR', 'Could not update task');
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.task.delete({ where: { id } });
    return NextResponse.json({ data: { success: true } });
  } catch (error) {
    if (isPrismaNotFoundError(error)) {
      return apiError(404, 'NOT_FOUND', 'Task not found');
    }
    console.error('Failed to delete task:', error);
    return apiError(500, 'INTERNAL_ERROR', 'Could not delete task');
  }
}
