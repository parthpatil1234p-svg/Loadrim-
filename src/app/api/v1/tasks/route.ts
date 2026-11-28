import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { applyCategoryCalibration } from '@/lib/estimation-bias';
import { getTodayDateString } from '@/lib/utils';

const createTaskSchema = z.object({
  title: z.string().min(1),
  estimatedMinutes: z.number().min(5).max(720),
  category: z.string().default('general'),
  priority: z.enum(['P1', 'P2', 'P3']).default('P2'),
  scheduledDate: z.string().default(getTodayDateString()),
});

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const date = searchParams.get('date') || getTodayDateString();

    const tasks = await prisma.task.findMany({
      where: { scheduledDate: date },
      orderBy: [{ status: 'asc' }, { priority: 'asc' }, { createdAt: 'desc' }],
    });

    return NextResponse.json({ data: tasks });
  } catch (error) {
    console.error('Failed to list tasks:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Failed to retrieve tasks' } },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = createTaskSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Invalid task input', details: parsed.error.format() } },
        { status: 400 }
      );
    }

    const { title, estimatedMinutes, category, priority, scheduledDate } = parsed.data;

    let multiplierRecord = await prisma.categoryMultiplier.findUnique({
      where: { category },
    });
    const multiplier = multiplierRecord?.multiplier ?? 1.0;
    const calibratedMinutes = applyCategoryCalibration(estimatedMinutes, multiplier);

    const task = await prisma.task.create({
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

    return NextResponse.json({ data: task }, { status: 201 });
  } catch (error) {
    console.error('Failed to create task:', error);
    return NextResponse.json(
      { error: { code: 'INTERNAL_ERROR', message: 'Could not create task' } },
      { status: 500 }
    );
  }
}
