import React from 'react';
import { redirect } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { prisma } from '@/lib/prisma';
import { BottomNav } from '@/components/shared/BottomNav';
import { AppLockGate } from '@/components/shared/AppLockGate';
import styles from './layout.module.css';

export default async function JournalLayout({ children }: { children: React.ReactNode }) {
  const supabase = createServerSupabaseClient();
  let userId = '';
  
  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error || !session) {
      redirect('/login');
    }
    userId = session.user.id;
  } catch {
    redirect('/login');
  }

  let hasPin = false;
  let hasBiometrics = false;

  try {
    const securityUser = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        pinHash: true,
        _count: {
          select: { webauthnCredentials: true },
        },
      },
    });
    hasPin = Boolean(securityUser?.pinHash);
    hasBiometrics = (securityUser?._count.webauthnCredentials ?? 0) > 0;
  } catch {
    // Allow journal access if security columns are not yet migrated
  }

  return (
    <AppLockGate initialHasPin={hasPin} initialHasBiometrics={hasBiometrics}>
      <div className={styles.container}>
        <div className={styles.backdrop} aria-hidden="true" />
        <main className={styles.main}>{children}</main>
        <BottomNav />
      </div>
    </AppLockGate>
  );
}
