import { NextRequest, NextResponse } from 'next/server';
import {
  generateRegistrationOptions,
  verifyRegistrationResponse,
  type AuthenticatorTransport,
  type RegistrationResponseJSON,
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

    const { rpName, rpID } = getWebAuthnConfig(req);
    const existingCredentials = await prisma.webAuthnCredential.findMany({
      where: { userId: session.userId },
      select: { credentialId: true, transports: true },
    });

    const options = await generateRegistrationOptions({
      rpName,
      rpID,
      userName: session.email,
      userID: new TextEncoder().encode(session.userId),
      attestationType: 'none',
      excludeCredentials: existingCredentials.map((cred) => ({
        id: cred.credentialId,
        transports: cred.transports as AuthenticatorTransport[],
      })),
      authenticatorSelection: {
        residentKey: 'preferred',
        userVerification: 'required',
        authenticatorAttachment: 'platform',
      },
    });

    await prisma.webAuthnChallenge.deleteMany({
      where: { userId: session.userId, type: 'registration' },
    });

    await prisma.webAuthnChallenge.create({
      data: {
        userId: session.userId,
        challenge: options.challenge,
        type: 'registration',
        expiresAt: new Date(Date.now() + WEBAUTHN_CHALLENGE_TTL_MS),
      },
    });

    return NextResponse.json({ ok: true, data: options });
  } catch (error) {
    logger.error('api.auth.biometrics.register.get.failed', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Unable to start biometric setup.' } },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const csrf = checkCsrfOrigin(req);
  if (!csrf.valid) {
    logger.warn('csrf.blocked', { path: '/api/auth/biometrics/register', method: 'POST' });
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

    const body = (await req.json().catch(() => null)) as RegistrationResponseJSON | null;
    if (!body || typeof body !== 'object' || !body.id) {
      return NextResponse.json(
        { ok: false, error: { code: 'INVALID_INPUT', message: 'Invalid biometric registration payload.' } },
        { status: 400 }
      );
    }

    const challengeRecord = await prisma.webAuthnChallenge.findFirst({
      where: {
        userId: session.userId,
        type: 'registration',
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!challengeRecord) {
      return NextResponse.json(
        { ok: false, error: { code: 'CHALLENGE_EXPIRED', message: 'Setup session expired. Please try again.' } },
        { status: 400 }
      );
    }

    const { rpID, origin } = getWebAuthnConfig(req);
    const verification = await verifyRegistrationResponse({
      response: body,
      expectedChallenge: challengeRecord.challenge,
      expectedOrigin: origin,
      expectedRPID: rpID,
      requireUserVerification: true,
    });

    if (!verification.verified || !verification.registrationInfo) {
      return NextResponse.json(
        { ok: false, error: { code: 'VERIFICATION_FAILED', message: 'Biometric verification failed.' } },
        { status: 400 }
      );
    }

    const { credential } = verification.registrationInfo;

    await prisma.user.upsert({
      where: { id: session.userId },
      update: {},
      create: {
        id: session.userId,
        email: session.email,
      },
    });

    await prisma.webAuthnCredential.create({
      data: {
        userId: session.userId,
        credentialId: credential.id,
        publicKey: Buffer.from(credential.publicKey),
        counter: BigInt(credential.counter),
        transports: credential.transports ?? [],
      },
    });

    await prisma.webAuthnChallenge.deleteMany({
      where: { userId: session.userId, type: 'registration' },
    });

    return NextResponse.json({ ok: true, data: { registered: true } });
  } catch (error) {
    logger.error('api.auth.biometrics.register.post.failed', { error });
    return NextResponse.json(
      { ok: false, error: { code: 'SERVER_ERROR', message: 'Unable to save biometric credential.' } },
      { status: 500 }
    );
  }
}
