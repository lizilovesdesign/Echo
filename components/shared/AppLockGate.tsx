'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { startAuthentication } from '@simplewebauthn/browser';
import {
  ArrowLeft01Icon,
  FingerPrintIcon,
  LockIcon,
} from 'hugeicons-react';

import { createBrowserSupabaseClient } from '@/lib/supabase-client';

import styles from './AppLockGate.module.css';

interface AppLockGateProps {
  initialHasPin: boolean;
  initialHasBiometrics: boolean;
  children: React.ReactNode;
}

const UNLOCK_STORAGE_KEY = 'echo_unlocked';
const KEYPAD_DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];

export function AppLockGate({
  initialHasPin,
  initialHasBiometrics,
  children,
}: AppLockGateProps) {
  const router = useRouter();
  const supabase = createBrowserSupabaseClient();
  const hasLockEnabled = initialHasPin || initialHasBiometrics;

  const [isLocked, setIsLocked] = useState(hasLockEnabled);
  const [isHydrated, setIsHydrated] = useState(false);
  const [pin, setPin] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!hasLockEnabled) {
      setIsLocked(false);
      setIsHydrated(true);
      return;
    }

    const isUnlockedInSession = window.sessionStorage.getItem(UNLOCK_STORAGE_KEY) === '1';
    setIsLocked(!isUnlockedInSession);
    setIsHydrated(true);
  }, [hasLockEnabled]);

  const markUnlocked = useCallback(() => {
    window.sessionStorage.setItem(UNLOCK_STORAGE_KEY, '1');
    setIsLocked(false);
    setPin('');
    setErrorMsg('');
  }, []);

  const verifyPin = useCallback(async (candidatePin: string) => {
    if (candidatePin.length < 4 || isVerifying) return;
    setIsVerifying(true);
    setErrorMsg('');

    try {
      const res = await fetch('/api/auth/pin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: candidatePin }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error?.message ?? 'Incorrect PIN.');
        setPin('');
        return;
      }
      markUnlocked();
    } catch {
      setErrorMsg('Unable to verify PIN. Please try again.');
      setPin('');
    } finally {
      setIsVerifying(false);
    }
  }, [isVerifying, markUnlocked]);

  const handleDigit = useCallback((digit: string) => {
    if (isVerifying) return;
    setErrorMsg('');
    setPin((prev) => {
      if (prev.length >= 6) return prev;
      return prev + digit;
    });
  }, [isVerifying]);

  const handleBackspace = useCallback(() => {
    if (isVerifying) return;
    setErrorMsg('');
    setPin((prev) => prev.slice(0, -1));
  }, [isVerifying]);

  const handleBiometricUnlock = useCallback(async () => {
    if (isVerifying) return;
    setIsVerifying(true);
    setErrorMsg('');

    try {
      const optRes = await fetch('/api/auth/biometrics/verify');
      const optJson = await optRes.json();
      if (!optRes.ok || !optJson.ok) {
        setErrorMsg(optJson.error?.message ?? 'Biometric unlock is unavailable.');
        return;
      }

      const assertion = await startAuthentication({ optionsJSON: optJson.data });
      const verifyRes = await fetch('/api/auth/biometrics/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(assertion),
      });
      const verifyJson = await verifyRes.json();
      if (!verifyRes.ok || !verifyJson.ok) {
        setErrorMsg(verifyJson.error?.message ?? 'Biometric verification failed.');
        return;
      }

      markUnlocked();
    } catch {
      setErrorMsg('Biometric unlock cancelled or unavailable.');
    } finally {
      setIsVerifying(false);
    }
  }, [isVerifying, markUnlocked]);

  const handleUsePassword = useCallback(async () => {
    window.sessionStorage.removeItem(UNLOCK_STORAGE_KEY);
    try {
      await supabase.auth.signOut();
    } catch {
      // Redirect to login even if signOut fails
    }
    router.refresh();
    router.push('/login');
  }, [router, supabase]);

  if (!hasLockEnabled || (isHydrated && !isLocked)) {
    return <>{children}</>;
  }

  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Unlock Echo">
      <div className={styles.card}>
        <div className={styles.brand}>
          <div className={styles.iconBadge}>
            <LockIcon size={24} />
          </div>
          <h1 className={styles.title}>Unlock Echo</h1>
          <p className={styles.subtitle}>
            {initialHasPin
              ? 'Enter your PIN to access your private archive.'
              : 'Use Face ID or fingerprint to continue.'}
          </p>
        </div>

        {initialHasPin && (
          <>
            <div className={styles.dots} aria-label={`PIN length ${pin.length}`}>
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <span
                  key={index}
                  className={`${styles.dot} ${index < pin.length ? styles.dotFilled : ''}`}
                />
              ))}
            </div>

            <p className={styles.error} role="alert">{errorMsg}</p>

            <div className={styles.keypad}>
              {KEYPAD_DIGITS.map((digit) => (
                <button
                  key={digit}
                  type="button"
                  className={styles.key}
                  onClick={() => handleDigit(digit)}
                  disabled={isVerifying}
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                className={`${styles.key} ${styles.keyGhost}`}
                onClick={handleBackspace}
                disabled={isVerifying || pin.length === 0}
                aria-label="Delete last digit"
              >
                <ArrowLeft01Icon size={22} />
              </button>
              <button
                type="button"
                className={styles.key}
                onClick={() => handleDigit('0')}
                disabled={isVerifying}
              >
                0
              </button>
              <button
                type="button"
                className={`${styles.key} ${styles.keyPrimary}`}
                onClick={() => verifyPin(pin)}
                disabled={isVerifying || pin.length < 4}
                aria-label="Unlock with PIN"
              >
                OK
              </button>
            </div>
          </>
        )}

        {!initialHasPin && errorMsg && (
          <p className={styles.error} role="alert">{errorMsg}</p>
        )}

        <div className={styles.actions}>
          {initialHasBiometrics && (
            <button
              type="button"
              className={styles.biometricBtn}
              onClick={handleBiometricUnlock}
              disabled={isVerifying}
            >
              <FingerPrintIcon size={20} />
              <span>{isVerifying ? 'Verifying...' : 'Unlock with Face ID / Fingerprint'}</span>
            </button>
          )}
          <button
            type="button"
            className={styles.fallbackLink}
            onClick={handleUsePassword}
            disabled={isVerifying}
          >
            Forgot PIN? Sign in with password
          </button>
        </div>
      </div>
    </div>
  );
}
