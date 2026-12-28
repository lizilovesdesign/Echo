import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyAuthSession } from '@/lib/auth';
import { checkCsrfOrigin } from '@/lib/csrf';
import { logger } from '@/lib/logger';

export async function DELETE(req: NextRequest) {
  const csrf = checkCsrfOrigin(req);
  if (!csrf.valid) {
    logger.warn('csrf.blocked', { path: '/api/auth/biometrics', method: 'DELETE' });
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

    await prisma.webAuthnCredential.deleteMany({
      where: { userId: session.userId },
    });

    return NextResponse.json({ ok: true, data: { hasBiometrics: false } });
  } catch (error) {
    logger.error('api.auth.biometrics.delete.failed', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Unable to remove biometric unlock.' } },
      { status: 500 }
    );
  }
}
