import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';

const updateTaskSchema = z.object({
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED', 'DEFERRED']).optional(),
  scheduledDate: z.string().optional(),
  priority: z.enum(['P1', 'P2', 'P3']).optional(),
});

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const parsed = updateTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Invalid update payload' } },
        { status: 400 }
      );
    }

    const updateData: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.status === 'IN_PROGRESS') {
      updateData.startedAt = new Date();
    }

    const updatedTask = await prisma.task.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ data: updatedTask });
  } catch (error) {
    console.error('Failed to update task:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Could not update task' } },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await prisma.task.delete({ where: { id } });
    return NextResponse.json({ data: { success: true } });
  } catch (error) {
    console.error('Failed to delete task:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Could not delete task' } },
      { status: 500 }
    );
  }
}
