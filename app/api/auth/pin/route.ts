import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { verifyAuthSession } from '@/lib/auth';
import { checkCsrfOrigin } from '@/lib/csrf';
import { logger } from '@/lib/logger';
import { hashPin, isPinLockedOut, isValidPinFormat, verifyPinHash } from '@/lib/pin';

const setPinSchema = z.object({
  pin: z.string().refine(isValidPinFormat, { message: 'PIN must be 4 to 6 digits.' }),
  currentPin: z.string().optional(),
});

const removePinSchema = z.object({
  currentPin: z.string().refine(isValidPinFormat, { message: 'Current PIN is required.' }),
});

export async function GET(req: NextRequest) {
  try {
    const session = await verifyAuthSession(req);
    if (!session) {
      return NextResponse.json(
        { ok: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated.' } },
        { status: 401 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        pinHash: true,
        pinLockedUntil: true,
        _count: {
          select: { webauthnCredentials: true },
        },
      },
    });

    const hasPin = Boolean(user?.pinHash);
    const credentialCount = user?._count.webauthnCredentials ?? 0;
    const lockedOut = isPinLockedOut(user?.pinLockedUntil ?? null);

    return NextResponse.json({
      ok: true,
      data: {
        hasPin,
        hasBiometrics: credentialCount > 0,
        credentialCount,
        isLockedOut: lockedOut,
        lockedUntil: lockedOut ? user?.pinLockedUntil?.toISOString() ?? null : null,
      },
    });
  } catch (error) {
    logger.error('api.auth.pin.get.failed', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Unable to load security settings.' } },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const csrf = checkCsrfOrigin(req);
  if (!csrf.valid) {
    logger.warn('csrf.blocked', { path: '/api/auth/pin', method: 'POST' });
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
    const parsed = setPinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          ok: false,
          error: {
            code: 'INVALID_INPUT',
            message: parsed.error.issues[0]?.message ?? 'Invalid PIN format.',
          },
        },
        { status: 400 }
      );
    }

    const existing = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { pinHash: true },
    });

    if (existing?.pinHash) {
      if (!parsed.data.currentPin || !verifyPinHash(parsed.data.currentPin, existing.pinHash)) {
        return NextResponse.json(
          { ok: false, error: { code: 'INVALID_PIN', message: 'Current PIN is incorrect.' } },
          { status: 403 }
        );
      }
    }

    const nextHash = hashPin(parsed.data.pin);
    await prisma.user.upsert({
      where: { id: session.userId },
      update: {
        pinHash: nextHash,
        pinFailedAttempts: 0,
        pinLockedUntil: null,
      },
      create: {
        id: session.userId,
        email: session.email,
        pinHash: nextHash,
      },
    });

    return NextResponse.json({ ok: true, data: { hasPin: true } });
  } catch (error) {
    logger.error('api.auth.pin.post.failed', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Unable to save PIN.' } },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const csrf = checkCsrfOrigin(req);
  if (!csrf.valid) {
    logger.warn('csrf.blocked', { path: '/api/auth/pin', method: 'DELETE' });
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
    const parsed = removePinSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: { code: 'INVALID_INPUT', message: 'Current PIN is required.' } },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: { pinHash: true },
    });

    if (!user?.pinHash) {
      return NextResponse.json({ ok: true, data: { hasPin: false } });
    }

    if (!verifyPinHash(parsed.data.currentPin, user.pinHash)) {
      return NextResponse.json(
        { ok: false, error: { code: 'INVALID_PIN', message: 'Current PIN is incorrect.' } },
        { status: 403 }
      );
    }

    await prisma.user.update({
      where: { id: session.userId },
      data: {
        pinHash: null,
        pinFailedAttempts: 0,
        pinLockedUntil: null,
      },
    });

    return NextResponse.json({ ok: true, data: { hasPin: false } });
  } catch (error) {
    logger.error('api.auth.pin.delete.failed', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Unable to remove PIN.' } },
      { status: 500 }
    );
  }
}
