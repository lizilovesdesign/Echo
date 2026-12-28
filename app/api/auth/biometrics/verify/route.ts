import { NextRequest, NextResponse } from 'next/server';
import {
  generateAuthenticationOptions,
  verifyAuthenticationResponse,
  type AuthenticationResponseJSON,
  type AuthenticatorTransport,
} from '@simplewebauthn/server';
import { prisma } from '@/lib/prisma';
import { verifyAuthSession } from '@/lib/auth';
import { checkCsrfOrigin } from '@/lib/csrf';
import { logger } from '@/lib/logger';
import { getWebAuthnConfig, WEBAUTHN_CHALLENGE_TTL_MS } from '@/lib/webauthn';

export async function GET(req: NextRequest) {
  try {
    const session = await verifyAuthSession(req);
    if (!session) {
      return NextResponse.json(
        { ok: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated.' } },
        { status: 401 }
      );
    }

    const credentials = await prisma.webAuthnCredential.findMany({
      where: { userId: session.userId },
      select: { credentialId: true, transports: true },
    });

    if (credentials.length === 0) {
      return NextResponse.json(
        { ok: false, error: { code: 'NO_CREDENTIALS', message: 'No biometric device registered.' } },
        { status: 404 }
      );
    }

    const { rpID } = getWebAuthnConfig(req);
    const options = await generateAuthenticationOptions({
      rpID,
      userVerification: 'required',
      allowCredentials: credentials.map((cred) => ({
        id: cred.credentialId,
        transports: cred.transports as AuthenticatorTransport[],
      })),
    });

    await prisma.webAuthnChallenge.deleteMany({
      where: { userId: session.userId, type: 'authentication' },
    });

    await prisma.webAuthnChallenge.create({
      data: {
        userId: session.userId,
        challenge: options.challenge,
        type: 'authentication',
        expiresAt: new Date(Date.now() + WEBAUTHN_CHALLENGE_TTL_MS),
      },
    });

    return NextResponse.json({ ok: true, data: options });
  } catch (error) {
    logger.error('api.auth.biometrics.verify.get.failed', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Unable to start biometric unlock.' } },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const csrf = checkCsrfOrigin(req);
  if (!csrf.valid) {
    logger.warn('csrf.blocked', { path: '/api/auth/biometrics/verify', method: 'POST' });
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

    const body = (await req.json().catch(() => null)) as AuthenticationResponseJSON | null;
    if (!body || typeof body !== 'object' || !body.id) {
      return NextResponse.json(
        { ok: false, error: { code: 'INVALID_INPUT', message: 'Invalid biometric payload.' } },
        { status: 400 }
      );
    }

    const challengeRecord = await prisma.webAuthnChallenge.findFirst({
      where: {
        userId: session.userId,
        type: 'authentication',
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!challengeRecord) {
      return NextResponse.json(
        { ok: false, error: { code: 'CHALLENGE_EXPIRED', message: 'Unlock challenge expired. Please try again.' } },
        { status: 400 }
      );
    }

    const storedCredential = await prisma.webAuthnCredential.findFirst({
      where: {
        userId: session.userId,
        credentialId: body.id,
      },
    });

    if (!storedCredential) {
      return NextResponse.json(
        { ok: false, error: { code: 'CREDENTIAL_NOT_FOUND', message: 'Device not recognized.' } },
        { status: 403 }
      );
    }

    const { rpID, origin } = getWebAuthnConfig(req);
    const verification = await verifyAuthenticationResponse({
      response: body,
      expectedChallenge: challengeRecord.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      credential: {
        id: storedCredential.credentialId,
        publicKey: new Uint8Array(storedCredential.publicKey),
        counter: Number(storedCredential.counter),
        transports: storedCredential.transports as AuthenticatorTransport[],
      },
      requireUserVerification: true,
    });

    if (!verification.verified) {
      return NextResponse.json(
        { ok: false, error: { code: 'VERIFICATION_FAILED', message: 'Biometric verification failed.' } },
        { status: 403 }
      );
    }

    await prisma.webAuthnCredential.update({
      where: { id: storedCredential.id },
      data: {
        counter: BigInt(verification.authenticationInfo.newCounter),
      },
    });

    await prisma.user.update({
      where: { id: session.userId },
      data: {
        pinFailedAttempts: 0,
        pinLockedUntil: null,
      },
    });

    await prisma.webAuthnChallenge.deleteMany({
      where: { userId: session.userId, type: 'authentication' },
    });

    return NextResponse.json({ ok: true, data: { unlocked: true } });
  } catch (error) {
    logger.error('api.auth.biometrics.verify.post.failed', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Unable to verify biometric unlock.' } },
      { status: 500 }
    );
  }
}
