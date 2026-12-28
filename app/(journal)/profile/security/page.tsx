'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { startRegistration } from '@simplewebauthn/browser';
import {
  ArrowLeft01Icon,
  FingerPrintIcon,
  LockIcon,
} from 'hugeicons-react';

import styles from './page.module.css';

interface SecurityStatus {
  hasPin: boolean;
  hasBiometrics: boolean;
  credentialCount: number;
}

export default function SecuritySettingsPage() {
  const router = useRouter();
  const [status, setStatus] = useState<SecurityStatus>({
    hasPin: false,
    hasBiometrics: false,
    credentialCount: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/pin');
      const json = await res.json();
      if (res.ok && json.ok) {
        setStatus(json.data);
      }
    } catch {
      setErrorMsg('Unable to load security settings.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStatus();
  }, [loadStatus]);

  const handleSavePin = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!/^\d{4,6}$/.test(newPin)) {
      setErrorMsg('PIN must be 4 to 6 digits.');
      return;
    }

    if (newPin !== confirmPin) {
      setErrorMsg('PINs do not match.');
      return;
    }

    if (status.hasPin && !/^\d{4,6}$/.test(currentPin)) {
      setErrorMsg('Enter your current PIN to change it.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch('/api/auth/pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pin: newPin,
          currentPin: status.hasPin ? currentPin : undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error?.message ?? 'Unable to save PIN.');
        return;
      }

      window.sessionStorage.setItem('echo_unlocked', '1');
      setCurrentPin('');
      setNewPin('');
      setConfirmPin('');
      setSuccessMsg(status.hasPin ? 'PIN updated.' : 'PIN enabled.');
      await loadStatus();
      router.refresh();
    } catch {
      setErrorMsg('Unable to save PIN.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRemovePin = async () => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!/^\d{4,6}$/.test(currentPin)) {
      setErrorMsg('Enter your current PIN to remove it.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch('/api/auth/pin', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPin }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error?.message ?? 'Unable to remove PIN.');
        return;
      }

      setCurrentPin('');
      setSuccessMsg('PIN removed.');
      await loadStatus();
      router.refresh();
    } catch {
      setErrorMsg('Unable to remove PIN.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleEnableBiometrics = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setIsSaving(true);

    try {
      const optRes = await fetch('/api/auth/biometrics/register');
      const optJson = await optRes.json();
      if (!optRes.ok || !optJson.ok) {
        setErrorMsg(optJson.error?.message ?? 'Unable to start biometric setup.');
        return;
      }

      const attestation = await startRegistration({ optionsJSON: optJson.data });
      const verifyRes = await fetch('/api/auth/biometrics/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(attestation),
      });
      const verifyJson = await verifyRes.json();
      if (!verifyRes.ok || !verifyJson.ok) {
        setErrorMsg(verifyJson.error?.message ?? 'Biometric setup failed.');
        return;
      }

      window.sessionStorage.setItem('echo_unlocked', '1');
      setSuccessMsg('Face ID / Fingerprint unlock enabled.');
      await loadStatus();
      router.refresh();
    } catch {
      setErrorMsg('Biometric setup was cancelled or is not supported on this device.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDisableBiometrics = async () => {
    setErrorMsg('');
    setSuccessMsg('');
    setIsSaving(true);

    try {
      const res = await fetch('/api/auth/biometrics', { method: 'DELETE' });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error?.message ?? 'Unable to remove biometric unlock.');
        return;
      }

      setSuccessMsg('Biometric unlock removed.');
      await loadStatus();
      router.refresh();
    } catch {
      setErrorMsg('Unable to remove biometric unlock.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleLockNow = () => {
    window.sessionStorage.removeItem('echo_unlocked');
    window.location.reload();
  };

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <button
          type="button"
          onClick={() => router.push('/profile')}
          className={styles.backBtn}
          aria-label="Go back"
        >
          <ArrowLeft01Icon size={22} />
        </button>
        <h1 className={styles.title}>PIN &amp; Biometrics</h1>
      </header>

      {isLoading ? (
        <p className={styles.description}>Loading security settings...</p>
      ) : (
        <>
          <section className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>
                <LockIcon size={18} />
                <span>App PIN</span>
              </h2>
              <span className={`${styles.statusBadge} ${status.hasPin ? styles.statusBadgeActive : ''}`}>
                {status.hasPin ? 'Enabled' : 'Off'}
              </span>
            </div>
            <p className={styles.description}>
              Use a 4 to 6 digit PIN to quickly unlock Echo whenever you reopen the app.
            </p>

            {status.hasPin && (
              <div className={styles.field}>
                <label className={styles.label} htmlFor="current-pin">Current PIN</label>
                <input
                  id="current-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  className={styles.input}
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="••••"
                  disabled={isSaving}
                />
              </div>
            )}

            <div className={styles.field}>
              <label className={styles.label} htmlFor="new-pin">
                {status.hasPin ? 'New PIN' : 'Choose PIN (4–6 digits)'}
              </label>
              <input
                id="new-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                className={styles.input}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                disabled={isSaving}
              />
            </div>

            <div className={styles.field}>
              <label className={styles.label} htmlFor="confirm-pin">Confirm PIN</label>
              <input
                id="confirm-pin"
                type="password"
                inputMode="numeric"
                maxLength={6}
                className={styles.input}
                value={confirmPin}
                onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                disabled={isSaving}
              />
            </div>

            <div className={styles.buttonRow}>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={handleSavePin}
                disabled={isSaving}
              >
                {status.hasPin ? 'Update PIN' : 'Enable PIN'}
              </button>
              {status.hasPin && (
                <button
                  type="button"
                  className={styles.dangerBtn}
                  onClick={handleRemovePin}
                  disabled={isSaving}
                >
                  Remove PIN
                </button>
              )}
            </div>
          </section>

          <section className={styles.sectionCard}>
            <div className={styles.sectionHeader}>
              <h2 className={styles.sectionTitle}>
                <FingerPrintIcon size={18} />
                <span>Face ID / Fingerprint</span>
              </h2>
              <span className={`${styles.statusBadge} ${status.hasBiometrics ? styles.statusBadgeActive : ''}`}>
                {status.hasBiometrics ? `${status.credentialCount} active` : 'Off'}
              </span>
            </div>
            <p className={styles.description}>
              Unlock Echo on this device using Face ID, Touch ID, Windows Hello, or your fingerprint sensor.
            </p>
            <div className={styles.buttonRow}>
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={handleEnableBiometrics}
                disabled={isSaving}
              >
                <FingerPrintIcon size={18} />
                <span>{status.hasBiometrics ? 'Add another device' : 'Enable biometrics'}</span>
              </button>
              {status.hasBiometrics && (
                <button
                  type="button"
                  className={styles.dangerBtn}
                  onClick={handleDisableBiometrics}
                  disabled={isSaving}
                >
                  Turn off
                </button>
              )}
            </div>
          </section>

          {(status.hasPin || status.hasBiometrics) && (
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={handleLockNow}
              disabled={isSaving}
            >
              Lock Echo now
            </button>
          )}

          {errorMsg && <p className={styles.error} role="alert">{errorMsg}</p>}
          {successMsg && <p className={styles.success}>{successMsg}</p>}
        </>
      )}

      <div className={styles.navSpacer} aria-hidden="true" />
    </div>
  );
}
