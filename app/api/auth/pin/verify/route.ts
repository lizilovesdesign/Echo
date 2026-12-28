import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyAuthSession } from '@/lib/auth';
import { checkCsrfOrigin } from '@/lib/csrf';
import { logger } from '@/lib/logger';
import {
  isPinLockedOut,
  isValidPinFormat,
  MAX_PIN_ATTEMPTS,
  PIN_LOCKOUT_MS,
  verifyPinHash,
} from '@/lib/pin';

const verifySchema = z.object({
  pin: z.string().refine(isValidPinFormat, { message: 'PIN must be 4 to 6 digits.' }),
});

export async function POST(req: NextRequest) {
  const csrf = checkCsrfOrigin(req);
  if (!csrf.valid) {
    logger.warn('csrf.blocked', { path: '/api/auth/pin/verify', method: 'POST' });
    return csrf.response;
  }

  try {
    const session = await verifyAuthSession(req);
    if (!session) {
      return NextResponse.json(
        { ok: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated.' } },
        { status: 401 }
      );
    }

    const body: unknown = await req.json().catch(() => null);
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: { code: 'INVALID_INPUT', message: 'Enter your 4 to 6 digit PIN.' } },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        pinHash: true,
        pinFailedAttempts: true,
        pinLockedUntil: true,
      },
    });

    if (!user?.pinHash) {
      return NextResponse.json({ ok: true, data: { unlocked: true } });
    }

    if (isPinLockedOut(user.pinLockedUntil)) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'LOCKED_OUT',
            message: 'Too many incorrect attempts. Try again in a few minutes or sign in with password.',
          },
        },
        { status: 429 }
      );
    }

    if (!verifyPinHash(parsed.data.pin, user.pinHash)) {
      const nextAttempts = user.pinFailedAttempts + 1;
      const shouldLock = nextAttempts >= MAX_PIN_ATTEMPTS;

      await prisma.user.update({
        where: { id: session.userId },
        data: {
          pinFailedAttempts: shouldLock ? 0 : nextAttempts,
          pinLockedUntil: shouldLock ? new Date(Date.now() + PIN_LOCKOUT_MS) : null,
        },
      });

      return NextResponse.json(
        {
          ok: false,
          error: {
            code: shouldLock ? 'LOCKED_OUT' : 'INVALID_PIN',
            message: shouldLock
              ? 'Too many incorrect attempts. Locked for 5 minutes.'
              : `Incorrect PIN. ${MAX_PIN_ATTEMPTS - nextAttempts} attempt(s) remaining.`,
          },
        },
        { status: shouldLock ? 429 : 403 }
      );
    }

    await prisma.user.update({
      where: { id: session.userId },
      data: {
        pinFailedAttempts: 0,
        pinLockedUntil: null,
      },
    });

    return NextResponse.json({ ok: true, data: { unlocked: true } });
  } catch (error) {
    logger.error('api.auth.pin.verify.failed', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Unable to verify PIN.' } },
      { status: 500 }
    );
  }
}
