'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { startAuthentication } from '@simplewebauthn/browser';
import {
  ArrowLeft01Icon,
  FingerPrintIcon,
} from 'hugeicons-react';

import { EchoLogo } from '@/components/shared/EchoLogo';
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
  const [hasErrorShake, setHasErrorShake] = useState(false);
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
    setHasErrorShake(false);
  }, []);

  const triggerError = useCallback((message: string) => {
    setErrorMsg(message);
    setHasErrorShake(true);
    window.setTimeout(() => {
      setHasErrorShake(false);
      setPin('');
    }, 360);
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
        triggerError(json.error?.message ?? 'Incorrect PIN');
        return;
      }
      markUnlocked();
    } catch {
      triggerError('Unable to verify PIN.');
    } finally {
      setIsVerifying(false);
    }
  }, [isVerifying, markUnlocked, triggerError]);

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

  // Auto-verify once the user finishes entering their PIN (no OK button needed).
  // Wait briefly on 4–5 digits so users with longer PINs can keep typing; verify
  // immediately on the 6th digit.
  useEffect(() => {
    if (!isHydrated || !isLocked || !initialHasPin || isVerifying) return;
    if (pin.length < 4) return;

    const delayMs = pin.length === 6 ? 0 : 450;
    const timer = window.setTimeout(() => {
      verifyPin(pin);
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [initialHasPin, isHydrated, isLocked, isVerifying, pin, verifyPin]);

  // Allow desktop users to type their PIN directly with the keyboard
  useEffect(() => {
    if (!isHydrated || !isLocked || !initialHasPin) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key >= '0' && event.key <= '9') {
        handleDigit(event.key);
      } else if (event.key === 'Backspace') {
        handleBackspace();
      } else if (event.key === 'Enter' && pin.length >= 4) {
        verifyPin(pin);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleBackspace, handleDigit, initialHasPin, isHydrated, isLocked, pin, verifyPin]);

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
      setErrorMsg('Biometric unlock cancelled.');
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
      <div className={styles.backdrop} aria-hidden="true" />
      <div className={styles.scrim} aria-hidden="true" />

      <div className={styles.shell}>
        <div className={styles.brand}>
          <div className={styles.logoBadge}>
            <EchoLogo size={24} />
          </div>
          <h1 className={styles.title}>Echo</h1>
          <p className={styles.subtitle}>
            {initialHasPin ? 'Enter your PIN' : 'Verify to open your journal'}
          </p>
        </div>

        {initialHasPin && (
          <div className={styles.pinArea}>
            <div
              className={`${styles.dots} ${hasErrorShake ? styles.dotsShake : ''}`}
              aria-label={`PIN length ${pin.length}`}
            >
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <span
                  key={index}
                  className={`${styles.dot} ${index < pin.length ? styles.dotFilled : ''} ${hasErrorShake && index < pin.length ? styles.dotError : ''}`}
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
              {initialHasBiometrics ? (
                <button
                  type="button"
                  className={`${styles.key} ${styles.keyGhost}`}
                  onClick={handleBiometricUnlock}
                  disabled={isVerifying}
                  aria-label="Unlock with Face ID or Fingerprint"
                >
                  <FingerPrintIcon size={24} />
                </button>
              ) : (
                <span aria-hidden="true" />
              )}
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
                className={`${styles.key} ${styles.keyGhost}`}
                onClick={handleBackspace}
                disabled={isVerifying || pin.length === 0}
                aria-label="Delete last digit"
              >
                <ArrowLeft01Icon size={22} />
              </button>
            </div>
          </div>
        )}

        {!initialHasPin && errorMsg && (
          <p className={styles.error} role="alert">{errorMsg}</p>
        )}

        <div className={styles.footerActions}>
          {!initialHasPin && initialHasBiometrics && (
            <button
              type="button"
              className={styles.biometricBtn}
              onClick={handleBiometricUnlock}
              disabled={isVerifying}
            >
              <FingerPrintIcon size={18} />
              <span>{isVerifying ? 'Verifying...' : 'Use Face ID / Fingerprint'}</span>
            </button>
          )}
          <button
            type="button"
            className={styles.fallbackLink}
            onClick={handleUsePassword}
            disabled={isVerifying}
          >
            Sign in with password
          </button>
        </div>
      </div>
    </div>
  );
}
