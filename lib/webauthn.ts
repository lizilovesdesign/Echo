import { NextRequest } from 'next/server';
import { env } from './env';

export const WEBAUTHN_CHALLENGE_TTL_MS = 5 * 60 * 1000;

/**
 * Derives the WebAuthn Relying Party ID and expected origin from the incoming
 * request so passkeys work cleanly on both localhost development and production.
 */
export function getWebAuthnConfig(req: NextRequest): {
  rpName: string;
  rpID: string;
  origin: string;
} {
  const hostHeader = req.headers.get('host');
  const forwardedProto = req.headers.get('x-forwarded-proto');

  if (hostHeader) {
    const hostname = hostHeader.split(':')[0] || 'localhost';
    const proto = forwardedProto ?? (hostname === 'localhost' || hostname === '127.0.0.1' ? 'http' : 'https');
    return {
      rpName: 'Echo',
      rpID: hostname,
      origin: `${proto}://${hostHeader}`,
    };
  }

  const parsed = new URL(env.NEXT_PUBLIC_APP_URL);
  return {
    rpName: 'Echo',
    rpID: parsed.hostname,
    origin: parsed.origin,
  };
}
