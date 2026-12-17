import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { MusicNote01Icon, LockKeyIcon } from 'hugeicons-react';
import { HeroCta, FooterHeart } from '@/components/marketing/MarketingInteractive';
import styles from './page.module.css';

const SAMPLE_MOODS = [
  { emoji: '🌊', label: 'Calm' },
  { emoji: '🍂', label: 'Nostalgic' },
  { emoji: '💭', label: 'Dreamy' },
];

export default function LandingPage() {
  const currentYear = new Date().getFullYear();

  return (
    <div className={styles.container}>
      {/* ── 100vh Sunlit Meadow Hero ───────────────────────────────────── */}
      <div className={styles.heroViewport}>
        <Image
          src="/hero-meadow.jpg"
          alt="Sunlit sky and green rolling meadow"
          fill
          priority
          sizes="100vw"
          className={styles.heroBgImage}
        />
        <div className={styles.heroScrim} aria-hidden="true" />

        {/* ── Top Nav ──────────────────────────────────────────────────── */}
        <header className={styles.header}>
          <div className={styles.logo}>
            <MusicNote01Icon size={18} className={styles.logoIcon} />
            <span>Echo</span>
          </div>
          <div className={styles.actions}>
            <Link href="/login" className={styles.loginLink}>
              Log in
            </Link>
          </div>
        </header>

        {/* ── Asymmetric Editorial Hero ────────────────────────────────── */}
        <main className={styles.heroMain}>
          <div className={styles.heroLeft}>
            <div className={styles.eyebrow}>
              <LockKeyIcon size={14} />
              <span>Private Music Journal</span>
            </div>

            <h1 className={styles.title}>
              Every song holds
              <br />
              a moment.
            </h1>

            <p className={styles.subtitle}>
              Anchor tracks to personal memories and moods in under 20 seconds.
              No feeds, no followers — just your private emotional archive.
            </p>

            <div className={styles.ctaRow}>
              <HeroCta />
              <Link href="/login" className={styles.secondaryCta}>
                Sign in
              </Link>
            </div>
          </div>

          {/* ── Right: Floating Echo Memory Card ───────────────────────── */}
          <div className={styles.heroRight}>
            <div className={styles.memoryGlassCard}>
              <div className={styles.memoryCardTop}>
                <div className={styles.memoryArt}>
                  <MusicNote01Icon size={22} />
                </div>
                <div className={styles.memoryTrack}>
                  <span className={styles.memorySong}>Rose Quartz</span>
                  <span className={styles.memoryArtist}>Toro y Moi</span>
                </div>
                <span className={styles.memoryTime}>Just now</span>
              </div>

              <p className={styles.memoryNote}>
                &ldquo;Sunset drive home with the windows down. Everything felt quiet and right.&rdquo;
              </p>

              <div className={styles.memoryMoods}>
                {SAMPLE_MOODS.map((m, idx) => (
                  <span
                    key={m.label}
                    className={`${styles.moodTag} ${idx === 0 ? styles.moodTagActive : ''}`}
                  >
                    <span>{m.emoji}</span>
                    <span>{m.label}</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ── Minimal 3-Step Strip ───────────────────────────────────────── */}
      <section className={styles.howSection} aria-label="How Echo works">
        <div className={styles.howGrid}>
          <div className={styles.howCard}>
            <span className={styles.howStep}>01</span>
            <h2 className={styles.howTitle}>Pick a track</h2>
            <p className={styles.howDesc}>
              Search any song or album verified directly through Spotify.
            </p>
          </div>
          <div className={styles.howCard}>
            <span className={styles.howStep}>02</span>
            <h2 className={styles.howTitle}>Tag the feeling</h2>
            <p className={styles.howDesc}>
              Choose a mood that captures where your head is at right now.
            </p>
          </div>
          <div className={styles.howCard}>
            <span className={styles.howStep}>03</span>
            <h2 className={styles.howTitle}>Keep it private</h2>
            <p className={styles.howDesc}>
              Jot a quick note in under 20 seconds. Your archive stays yours.
            </p>
          </div>
        </div>
      </section>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <p className={styles.footerCopyright}>
            &copy; {currentYear} Echo. Made with <FooterHeart /> for music lovers.
          </p>
        </div>
      </footer>
    </div>
  );
}
