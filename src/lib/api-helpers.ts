import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from './prisma';

export const dateStringSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be in YYYY-MM-DD format');

export function apiError(
  status: number,
  code: string,
  message: string,
  details?: unknown
): NextResponse {
  return NextResponse.json(
    { error: { code, message, ...(details !== undefined ? { details } : {}) } },
    { status }
  );
}

export async function parseJsonBody(
  req: NextRequest
): Promise<{ ok: true; data: unknown } | { ok: false; response: NextResponse }> {
  try {
    const data = await req.json();
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: apiError(400, 'INVALID_JSON', 'Request body must be valid JSON'),
    };
  }
}

export async function getOrCreateSettings(
  client: Prisma.TransactionClient | typeof prisma = prisma
) {
  const existing = await client.userSettings.findFirst();
  if (existing) return existing;

  return client.userSettings.create({
    data: {
      availableHours: 4.0,
      focusFactor: 0.70,
      effectiveCapacityMinutes: 168,
      burnoutThrottled: false,
      burnoutThrottlePercent: 0.20,
      consecutiveOverruns: 0,
      consecutiveLateNights: 0,
    },
  });
}

export function isPrismaNotFoundError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: string }).code === 'P2025'
  );
}
