import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  MusicNote01Icon,
  SparklesIcon,
  LockKeyIcon,
  BookOpen01Icon,
  FavouriteIcon,
  ChartHistogramIcon,
  Add01Icon,
} from 'hugeicons-react';
import { HeroCta, FooterHeart } from '@/components/marketing/MarketingInteractive';
import styles from './page.module.css';

export default function LandingPage() {
  const currentYear = new Date().getFullYear();

  return (
    <div className={styles.container}>
      {/* ── 100vh Dreamy Meadow Hero ───────────────────────────────────── */}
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
          <div className={styles.headerSpacer} aria-hidden="true" />
          <div className={styles.logo}>
            <span>ECHO</span>
          </div>
          <div className={styles.actions}>
            <Link href="/login" className={styles.loginLink}>
              Log in
            </Link>
          </div>
        </header>

        {/* ── Top-Left Translucent Glass Card (Desktop) ────────────────── */}
        <aside className={styles.glassBioCard} aria-label="About Echo">
          <div className={styles.glassBioStatus}>
            <span className={styles.statusDot} aria-hidden="true" />
            <span>Private &amp; distraction-free</span>
          </div>
          <p className={styles.glassBioTitle}>ECHO — MUSIC JOURNAL</p>
          <p className={styles.glassBioDesc}>
            Anchor specific songs to personal memories and moods in under 20 seconds.
          </p>
          <p className={styles.glassBioMeta}>Spotify Verified · Mood Tags · Private Archive</p>
        </aside>

        {/* ── Centerpiece Stacked Headline + Floating Stickers ─────────── */}
        <main className={styles.heroCenter}>
          <div className={styles.headlineWrap}>
            <h1 className={styles.title}>
              SONGS THAT
              <br />
              MAKE MOMENTS
              <br />
              FEEL ALIVE
            </h1>

            <span className={`${styles.stickerPill} ${styles.stickerBlue}`}>
              <span className={`${styles.stickerIcon} ${styles.stickerIconBlue}`}>
                <MusicNote01Icon size={14} />
              </span>
              <span>Song Memories</span>
            </span>

            <span className={`${styles.stickerPill} ${styles.stickerPink}`}>
              <span className={`${styles.stickerIcon} ${styles.stickerIconPink}`}>
                <SparklesIcon size={14} />
              </span>
              <span>Mood Tags</span>
            </span>

            <span className={`${styles.stickerPill} ${styles.stickerViolet}`}>
              <span className={`${styles.stickerIcon} ${styles.stickerIconViolet}`}>
                <LockKeyIcon size={14} />
              </span>
              <span>Private Diary</span>
            </span>
          </div>

          <div className={styles.ctaGroup}>
            <HeroCta />
          </div>
        </main>

        {/* ── Playful Doodle Accents (Desktop) ─────────────────────────── */}
        <svg className={`${styles.doodle} ${styles.doodleSpiral}`} viewBox="0 0 64 48" fill="none" aria-hidden="true">
          <path
            d="M6 34C14 14 26 8 30 22C33 32 22 38 19 28C16 18 32 10 42 22C49 30 40 40 36 31C33 23 48 16 58 24"
            stroke="#F5DF4D"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </svg>

        <svg className={`${styles.doodle} ${styles.doodleHalfCircles}`} viewBox="0 0 56 64" fill="none" aria-hidden="true">
          <path d="M8 26C8 14 48 14 48 26H8Z" stroke="#C6F041" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M8 52C8 40 48 40 48 52H8Z" stroke="#C6F041" strokeWidth="3.5" strokeLinejoin="round" />
        </svg>

        <svg className={`${styles.doodle} ${styles.doodleConfetti}`} viewBox="0 0 64 56" fill="none" aria-hidden="true">
          <rect x="6" y="10" width="12" height="12" rx="2" transform="rotate(-14 6 10)" fill="#5FE3A1" />
          <path d="M26 28L35 19L41 31L52 22" stroke="#F8A8B8" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="30" y="38" width="10" height="10" rx="2" transform="rotate(24 30 38)" fill="#6CB8FF" />
        </svg>

        {/* ── Bottom Row: Quote + Glass Dock + Stacked Memory Card ─────── */}
        <div className={styles.bottomBar}>
          <p className={styles.bottomQuote}>
            — Not just a playlist.
            <br />A home for the feelings
            <br />behind every track.
          </p>

          <nav className={styles.glassDock} aria-label="Quick preview dock">
            <Link href="/login?mode=signup" className={styles.dockItem} aria-label="Journal">
              <span className={`${styles.dockApp} ${styles.dockAppCream}`}>
                <BookOpen01Icon size={20} />
              </span>
            </Link>
            <Link href="/login?mode=signup" className={styles.dockItem} aria-label="Moods">
              <span className={`${styles.dockApp} ${styles.dockAppPink}`}>
                <FavouriteIcon size={20} />
              </span>
            </Link>
            <Link href="/login?mode=signup" className={styles.dockItem} aria-label="Top Items">
              <span className={`${styles.dockApp} ${styles.dockAppBlue}`}>
                <ChartHistogramIcon size={20} />
              </span>
            </Link>
            <Link href="/login?mode=signup" className={styles.dockItem} aria-label="New Echo">
              <span className={`${styles.dockApp} ${styles.dockAppSky}`}>
                <Add01Icon size={20} />
              </span>
            </Link>
          </nav>

          <Link href="/login?mode=signup" className={styles.stackedPreviewWrap}>
            <div className={`${styles.stackedGhost} ${styles.stackedGhostBack}`} aria-hidden="true" />
            <div className={`${styles.stackedGhost} ${styles.stackedGhostMid}`} aria-hidden="true" />
            <div className={styles.stackedFrontCard}>
              <div className={styles.previewThumb} aria-hidden="true">
                <MusicNote01Icon size={18} />
              </div>
              <div className={styles.previewMeta}>
                <span className={styles.previewLabel}>CALM · MEMORY</span>
                <span className={styles.previewTitle}>ROSE QUARTZ — TORO Y MOI</span>
                <span className={styles.previewLink}>Open Journal &rsaquo;</span>
              </div>
            </div>
          </Link>
        </div>
      </div>

      {/* ── Retro CRT Meadow Showcase (inspired by Image 2) ────────────── */}
      <section className={styles.crtSection} aria-label="Echo memory preview">
        <div className={styles.crtMonitor}>
          <div className={styles.crtBezelHeader}>
            <span className={styles.crtBrand}>Echo</span>
            <span className={styles.crtLed} aria-hidden="true" />
          </div>
          <div className={styles.crtScreen}>
            <Image
              src="/hero-meadow.jpg"
              alt="Memory framed inside retro monitor"
              fill
              sizes="(max-width: 768px) 92vw, 560px"
              className={styles.crtScreenImg}
            />
            <div className={styles.crtScreenOverlay}>
              <span className={styles.crtMoodPill}>🌱 Nostalgic</span>
              <p className={styles.crtQuote}>
                &ldquo;Sunset drive home. Windows down. Everything felt okay.&rdquo;
              </p>
              <span className={styles.crtTrack}>Fast Car — Tracy Chapman</span>
            </div>
          </div>
          <div className={styles.crtBezelFooter}>
            <span className={styles.crtBadge}>20s Quick-Capture</span>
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
