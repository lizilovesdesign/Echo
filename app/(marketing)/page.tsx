import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  MusicNote01Icon,
  LockKeyIcon,
  HeadphonesIcon,
  SparklesIcon,
  Search01Icon,
  FavouriteIcon,
  ChartHistogramIcon,
  MusicNote02Icon,
} from 'hugeicons-react';
import { HeroCta, FooterHeart } from '@/components/marketing/MarketingInteractive';
import { HeroAnimator, FadeUpItem } from '@/components/marketing/LandingAnimations';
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
            <span className={styles.logoBadge}>
              <MusicNote01Icon size={16} />
            </span>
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
          <HeroAnimator>
            <FadeUpItem delay={0}>
              <div className={styles.eyebrow}>
                <HeadphonesIcon size={14} />
                <span>Private Music Journal</span>
                <span className={styles.eyebrowDot} aria-hidden="true" />
              </div>
            </FadeUpItem>

            <FadeUpItem delay={0.08}>
              <h1 className={styles.title}>
                Every song holds
                <br />
                <span className={styles.titleAccent}>a moment.</span>
              </h1>
            </FadeUpItem>

            <FadeUpItem delay={0.16}>
              <p className={styles.subtitle}>
                Anchor tracks to personal memories and moods in under 20 seconds.
                No feeds, no followers — just your private emotional archive.
              </p>
            </FadeUpItem>

            <FadeUpItem delay={0.24}>
              <div className={styles.ctaRow}>
                <HeroCta />
                <Link href="/login" className={styles.secondaryCta}>
                  Sign in
                </Link>
              </div>
            </FadeUpItem>

            <FadeUpItem delay={0.32}>
              <div className={styles.trustRow}>
                <span className={styles.trustItem}>
                  <MusicNote02Icon size={14} />
                  <span>Spotify Verified</span>
                </span>
                <span className={styles.trustItem}>
                  <SparklesIcon size={14} />
                  <span>9 Mood Tags</span>
                </span>
                <span className={styles.trustItem}>
                  <LockKeyIcon size={14} />
                  <span>100% Private</span>
                </span>
              </div>
            </FadeUpItem>
          </HeroAnimator>

          {/* ── Right: Layered Floating Echo Cards ─────────────────────── */}
          <div className={styles.heroRight}>
            {/* Top floating Top-5 pill */}
            <div className={`${styles.floatingChip} ${styles.floatingChipTop}`}>
              <span className={styles.chipIconWrap}>
                <ChartHistogramIcon size={14} />
              </span>
              <span>Top 5 this week · #1 Toro y Moi</span>
            </div>

            {/* Main Glass Memory Card */}
            <div className={styles.memoryGlassCard}>
              <div className={styles.memoryCardTop}>
                <div className={styles.memoryArt}>
                  <MusicNote02Icon size={24} className={styles.spinningDisc} />
                </div>
                <div className={styles.memoryTrack}>
                  <span className={styles.memorySong}>Rose Quartz</span>
                  <span className={styles.memoryArtist}>Toro y Moi</span>
                </div>
                <div className={styles.waveform} aria-hidden="true">
                  <span className={styles.waveBar} />
                  <span className={styles.waveBar} />
                  <span className={styles.waveBar} />
                  <span className={styles.waveBar} />
                </div>
              </div>

              <p className={styles.memoryNote}>
                &ldquo;Sunset drive home with the windows down. Everything felt quiet and right.&rdquo;
              </p>

              <div className={styles.memoryFooter}>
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
                <span className={styles.memoryTime}>20s</span>
              </div>
            </div>

            {/* Bottom floating Quick-Prompt pill */}
            <div className={`${styles.floatingChip} ${styles.floatingChipBottom}`}>
              <span className={styles.chipIconPink}>
                <FavouriteIcon size={14} />
              </span>
              <span>Saved to your private archive</span>
            </div>
          </div>
        </main>
      </div>

      {/* ── Minimal 3-Step Strip ───────────────────────────────────────── */}
      <section className={styles.howSection} aria-label="How Echo works">
        <div className={styles.howGrid}>
          <div className={styles.howCard}>
            <div className={styles.howHeader}>
              <span className={styles.howIconBadge}>
                <Search01Icon size={18} />
              </span>
              <span className={styles.howStep}>01</span>
            </div>
            <h2 className={styles.howTitle}>Pick a track</h2>
            <p className={styles.howDesc}>
              Search any song or album verified directly through Spotify.
            </p>
          </div>
          <div className={styles.howCard}>
            <div className={styles.howHeader}>
              <span className={styles.howIconBadge}>
                <FavouriteIcon size={18} />
              </span>
              <span className={styles.howStep}>02</span>
            </div>
            <h2 className={styles.howTitle}>Tag the feeling</h2>
            <p className={styles.howDesc}>
              Choose a mood that captures where your head is at right now.
            </p>
          </div>
          <div className={styles.howCard}>
            <div className={styles.howHeader}>
              <span className={styles.howIconBadge}>
                <LockKeyIcon size={18} />
              </span>
              <span className={styles.howStep}>03</span>
            </div>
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
