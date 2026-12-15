'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { Share08Icon, Copy01Icon, Tick02Icon, Download01Icon } from 'hugeicons-react';
import { Modal } from '../ui/Modal';
import styles from './TopItemsView.module.css';

type TabKey = 'artists' | 'tracks' | 'albums';
type TimeRange = 'short_term' | 'medium_term';

interface TopItem {
  id: string;
  name: string;
  image: string;
  artist?: string;
}

interface DisplayItem {
  id: string;
  name: string;
  subtitle: string;
  image: string;
  isCircle: boolean;
}

const TABS: { key: TabKey; label: string; emoji: string }[] = [
  { key: 'artists', label: 'Artists', emoji: '🎤' },
  { key: 'tracks', label: 'Songs', emoji: '🎵' },
  { key: 'albums', label: 'Albums', emoji: '💿' },
];

const TIME_RANGES: { key: string; label: string; apiRange: TimeRange }[] = [
  { key: 'this_week', label: 'This week', apiRange: 'short_term' },
  { key: 'last_week', label: 'Last week', apiRange: 'short_term' },
  { key: 'last_month', label: 'Last month', apiRange: 'medium_term' },
];

const TAB_HEADLINES: Record<TabKey, string> = {
  artists: 'Your Top Artists',
  tracks: 'Your Top Tracks',
  albums: 'Your Top Albums',
};

export function TopItemsView() {
  const [activeTab, setActiveTab] = useState<TabKey>('artists');
  const [timeRangeKey, setTimeRangeKey] = useState<string>('this_week');
  const [items, setItems] = useState<TopItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [isConnected, setIsConnected] = useState(true);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [activeCardIndex, setActiveCardIndex] = useState<number | null>(null);

  const switchTab = (tab: TabKey) => {
    // Clear stale data immediately so no stale items/state are processed under the new tab
    setItems([]);
    setHasError(false);
    setNeedsReauth(false);
    setActiveTab(tab);
  };

  const fetchTopItems = useCallback(async (tab: TabKey, range: TimeRange) => {
    try {
      setIsLoading(true);
      setHasError(false);

      const response = await fetch(`/api/music/top-items?type=${tab}&time_range=${range}&limit=5`, {
        cache: 'no-store',
      });

      if (response.status === 401) {
        setIsConnected(false);
        setItems([]);
        return;
      }

      if (response.status === 403) {
        setNeedsReauth(true);
        setItems([]);
        return;
      }

      const json = await response.json();
      if (!json.ok) {
        throw new Error(json.error?.message || 'Failed to load top items');
      }

      setItems(json.data.items);
    } catch (err) {
      setHasError(true);
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const range = TIME_RANGES.find((r) => r.key === timeRangeKey) || TIME_RANGES[0];
    fetchTopItems(activeTab, range.apiRange);
  }, [activeTab, timeRangeKey, fetchTopItems]);

  if (!isConnected) {
    return (
      <div className={styles.connectCard}>
        <h2 className={styles.connectTitle}>Connect your Spotify</h2>
        <p className={styles.connectText}>Link your account to see your top artists, songs, and albums.</p>
        <button
          onClick={() => (window.location.href = '/api/auth/spotify')}
          className={styles.connectBtn}
        >
          Connect Spotify
        </button>
      </div>
    );
  }

  if (needsReauth) {
    return (
      <div className={styles.connectCard}>
        <h2 className={styles.connectTitle}>Session Expired</h2>
        <p className={styles.connectText}>
          For your security, please sign out and sign back in to refresh your session.
        </p>
        <button onClick={() => (window.location.href = '/signout')} className={styles.connectBtn}>
          Sign Out
        </button>
      </div>
    );
  }

  const isArtist = activeTab === 'artists';

  const toDisplayItem = (item: TopItem): DisplayItem => ({
    id: item.id,
    name: item.name,
    subtitle: isArtist ? '' : item.artist ?? '',
    image: item.image ?? '',
    isCircle: isArtist,
  });

  const displayItems = items.slice(0, 5).map(toDisplayItem);
  const heroItem = displayItems.length > 0 ? displayItems[0] : null;
  const activeTabConfig = TABS.find((tab) => tab.key === activeTab) ?? TABS[0];
  const activeRangeLabel = TIME_RANGES.find((range) => range.key === timeRangeKey)?.label ?? '';
  const itemNoun = activeTab === 'artists' ? 'artists' : activeTab === 'tracks' ? 'songs' : 'albums';

  const shareText = [
    `${TAB_HEADLINES[activeTab]} (${activeRangeLabel})`,
    '',
    ...displayItems.map((item, idx) =>
      `${idx + 1}. ${item.name}${item.subtitle ? ` — ${item.subtitle}` : ''}`
    ),
  ].join('\n');

  const handleCopyShare = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: TAB_HEADLINES[activeTab],
          text: shareText,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to copy
      }
    }
    await handleCopyShare();
  };

  const handleSaveImage = async () => {
    if (isDownloading || displayItems.length === 0) return;
    setIsDownloading(true);
    try {
      // Resolve the actual computed font family from next/font/local (--font-satoshi)
      const fontFamily =
        (typeof window !== 'undefined' && getComputedStyle(document.body).fontFamily) ||
        'Satoshi, sans-serif';

      // Ensure Echo's Satoshi font weights (400, 500, 700) are loaded before drawing onto canvas
      if (typeof document !== 'undefined' && document.fonts) {
        await document.fonts.ready;
        await Promise.allSettled([
          document.fonts.load(`700 72px ${fontFamily}`),
          document.fonts.load(`500 30px ${fontFamily}`),
          document.fonts.load(`400 24px ${fontFamily}`),
        ]);
      }

      const canvas = document.createElement('canvas');
      const width = 1080;
      const height = 1920;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Deep matte dark-mode background (9:16 full-screen story)
      ctx.fillStyle = '#0D0D0D';
      ctx.fillRect(0, 0, width, height);

      // Subtle ambient glow behind the fanned hero
      const glow = ctx.createRadialGradient(width / 2, 650, 60, width / 2, 650, 520);
      glow.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
      glow.addColorStop(1, 'rgba(13, 13, 13, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Centered Header
      ctx.textAlign = 'center';
      ctx.fillStyle = '#A09D96';
      ctx.font = `500 30px ${fontFamily}`;
      ctx.fillText(activeRangeLabel, width / 2, 240);

      ctx.fillStyle = '#FAF9F6';
      ctx.font = `700 72px ${fontFamily}`;
      const shortHeadline =
        activeTab === 'artists' ? 'Top Artists' : activeTab === 'tracks' ? 'Top Songs' : 'Top Albums';
      ctx.fillText(shortHeadline, width / 2, 324);

      // Load thumbnails with graceful CORS fallback
      const loadImg = (src: string) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          if (!src) return resolve(null);
          const img = new window.Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null);
          img.src = src;
        });

      const loadedImages = await Promise.all(displayItems.map((item) => loadImg(item.image)));

      // ─── Fanned Podium Artwork (draw back-to-front: 5, 4, 3, 2, 1) ───
      const centerX = width / 2;
      const centerY = 640;
      const fanLayout = [
        { idx: 4, dx: 360, size: 190 },
        { idx: 3, dx: -360, size: 190 },
        { idx: 2, dx: 215, size: 280 },
        { idx: 1, dx: -215, size: 280 },
        { idx: 0, dx: 0, size: 390 },
      ];

      fanLayout.forEach(({ idx, dx, size }) => {
        const item = displayItems[idx];
        if (!item) return;
        const img = loadedImages[idx];
        const x = centerX + dx - size / 2;
        const y = centerY - size / 2;
        const radius = item.isCircle ? size / 2 : 28;

        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 32;
        ctx.shadowOffsetY = 12;

        ctx.beginPath();
        if (item.isCircle) {
          ctx.arc(centerX + dx, centerY, size / 2, 0, Math.PI * 2);
        } else {
          ctx.roundRect(x, y, size, size, radius);
        }
        ctx.fillStyle = '#1C1C1E';
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        if (item.isCircle) {
          ctx.arc(centerX + dx, centerY, size / 2, 0, Math.PI * 2);
        } else {
          ctx.roundRect(x, y, size, size, radius);
        }
        ctx.clip();
        if (img) {
          ctx.drawImage(img, x, y, size, size);
        } else {
          ctx.fillStyle = '#262629';
          ctx.fillRect(x, y, size, size);
        }
        ctx.restore();

        // Subtle dark rim to separate overlapping layers cleanly
        ctx.save();
        ctx.beginPath();
        if (item.isCircle) {
          ctx.arc(centerX + dx, centerY, size / 2, 0, Math.PI * 2);
        } else {
          ctx.roundRect(x, y, size, size, radius);
        }
        ctx.strokeStyle = '#0D0D0D';
        ctx.lineWidth = idx === 0 ? 7 : 5;
        ctx.stroke();
        ctx.restore();
      });

      // ─── Ranked List (1–5) ───
      ctx.textAlign = 'left';
      const listX = 140;
      const listStartY = 980;
      const rowGap = 126;

      displayItems.forEach((item, idx) => {
        const y = listStartY + idx * rowGap;
        const badgeSize = 60;

        // Crisp white rounded-square rank badge
        ctx.fillStyle = '#FAF9F6';
        ctx.beginPath();
        ctx.roundRect(listX, y, badgeSize, badgeSize, 14);
        ctx.fill();

        ctx.fillStyle = '#0D0D0D';
        ctx.font = `700 30px ${fontFamily}`;
        ctx.textAlign = 'center';
        ctx.fillText(`${idx + 1}`, listX + badgeSize / 2, y + 40);

        // Item name (+ subtitle for songs/albums)
        ctx.textAlign = 'left';
        ctx.fillStyle = '#FAF9F6';
        ctx.font = `700 38px ${fontFamily}`;
        const textX = listX + badgeSize + 32;
        const maxName = item.name.length > 24 ? `${item.name.slice(0, 23)}…` : item.name;
        ctx.fillText(maxName, textX, y + (item.subtitle ? 30 : 42));

        if (item.subtitle) {
          ctx.fillStyle = '#8E8B84';
          ctx.font = `400 24px ${fontFamily}`;
          const maxSub = item.subtitle.length > 32 ? `${item.subtitle.slice(0, 31)}…` : item.subtitle;
          ctx.fillText(maxSub, textX, y + 62);
        }
      });

      // Subtle divider after 5th item
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(listX, height - 180);
      ctx.lineTo(width - listX, height - 180);
      ctx.stroke();

      // Minimal Echo Footer
      ctx.textAlign = 'center';
      ctx.fillStyle = '#A09D96';
      ctx.font = `500 26px ${fontFamily}`;
      ctx.fillText('Try Echo — music journal built for music lovers 💖', width / 2, height - 116);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return;

      const fileName = `echo-top-5-${activeTab}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });

      // Prefer native mobile share sheet so users can tap "Save Image" directly to their gallery
      if (
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: [file] }) &&
        navigator.share
      ) {
        try {
          await navigator.share({ files: [file], title: TAB_HEADLINES[activeTab] });
          return;
        } catch {
          // User cancelled or share failed; fall back to direct download
        }
      }

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className={styles.wrapper}>
      {/* Tabs */}
      <div className={styles.tabs} role="tablist" aria-label="Item categories">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            role="tab"
            aria-selected={activeTab === tab.key}
            className={`${styles.tab} ${activeTab === tab.key ? styles.tabActive : ''}`}
            onClick={() => switchTab(tab.key)}
          >
            <span className={styles.tabEmoji}>{tab.emoji}</span>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Time Range Tabs */}
      <div className={styles.timeRangeRow} aria-label="Time ranges">
        {TIME_RANGES.map((range) => (
          <button
            key={range.key}
            aria-pressed={timeRangeKey === range.key}
            className={`${styles.timeRangeBtn} ${timeRangeKey === range.key ? styles.timeRangeActive : ''}`}
            onClick={() => setTimeRangeKey(range.key)}
          >
            {range.label}
          </button>
        ))}
      </div>

      {/* Recap */}
      {isLoading ? (
        <div className={styles.skeleton}>
          <div className={styles.skelHero}></div>
          <div className={styles.skelRow}>
            <div className={styles.skelNumber}></div>
            <div className={styles.skelArt}></div>
            <div className={styles.skelTextGroup}>
              <div className={styles.skelLine}></div>
              <div className={`${styles.skelLine} ${styles.skelLineShort}`}></div>
            </div>
          </div>
          <div className={styles.skelRow}>
            <div className={styles.skelNumber}></div>
            <div className={styles.skelArt}></div>
            <div className={styles.skelTextGroup}>
              <div className={styles.skelLine}></div>
              <div className={`${styles.skelLine} ${styles.skelLineShort}`}></div>
            </div>
          </div>
        </div>
      ) : hasError ? (
        <div className={styles.error}>Couldn&apos;t load your top items.</div>
      ) : displayItems.length === 0 ? (
        <div className={styles.empty}>
          <p>Nothing here yet. Go make some noise! 🎧</p>
        </div>
      ) : (
        <div className={styles.recapContainer}>
          {/* Minimal header */}
          <div className={styles.recapHeader}>
            <div className={styles.recapHeaderText}>
              <h2 className={styles.recapHeadline}>{TAB_HEADLINES[activeTab]}</h2>
              <p className={styles.recapSubtitle}>
                {activeRangeLabel} · Top {displayItems.length} {itemNoun}
              </p>
            </div>
            <button
              type="button"
              className={styles.shareTrigger}
              onClick={() => setIsShareOpen(true)}
              aria-label="Share top items"
              title="Share"
            >
              <Share08Icon size={18} />
              <span>Share</span>
            </button>
          </div>

          {/* Minimal Hero */}
          {heroItem && (
            <div className={styles.heroSection}>
              <div className={`${styles.heroImageWrap} ${heroItem.isCircle ? styles.heroCircle : styles.heroSquare}`}>
                {heroItem.image && (
                  <Image
                    src={heroItem.image}
                    alt={heroItem.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 400px"
                    className={styles.heroImage}
                    priority
                    unoptimized
                  />
                )}
              </div>
              <div className={styles.heroMeta}>
                <span className={styles.heroRank}>No. 1</span>
                <span className={styles.heroName}>{heroItem.name}</span>
                {heroItem.subtitle && <span className={styles.heroSubtitle}>{heroItem.subtitle}</span>}
              </div>
            </div>
          )}

          {/* Top 5 Ranked List */}
          <ol className={styles.rankList} aria-label="Your top items">
            {displayItems.map((item, index) => (
              <li key={item.id} className={styles.rankItem}>
                <div className={styles.rankNumber}>{index + 1}</div>
                <div className={styles.rankContent}>
                  <div
                    className={`${styles.rankImageWrap} ${item.isCircle ? styles.circleImage : styles.squareImage}`}
                  >
                    {item.image && (
                      <Image
                        src={item.image}
                        alt=""
                        fill
                        sizes="44px"
                        className={styles.rankImage}
                        unoptimized
                      />
                    )}
                  </div>
                  <div className={styles.rankInfo}>
                    <div className={styles.rankName}>{item.name}</div>
                    {item.subtitle && <div className={styles.rankSubtitle}>{item.subtitle}</div>}
                  </div>
                </div>
              </li>
            ))}
          </ol>

          {/* Scattered Cards */}
          {displayItems.some((item) => item.image) && (
            <div className={styles.scatterSection} aria-label="Scattered cards">
              <div className={styles.scatterDeck}>
                {displayItems.map((item, idx) => {
                  if (!item.image) return null;
                  const isActive = activeCardIndex === idx;
                  return (
                    <button
                      key={`scatter-${item.id}`}
                      type="button"
                      className={`${styles.scatterCard} ${styles[`scatterPos${idx}`] ?? ''} ${
                        isActive ? styles.scatterCardActive : ''
                      }`}
                      onClick={() => setActiveCardIndex(isActive ? null : idx)}
                      aria-label={`${idx + 1}. ${item.name}`}
                    >
                      <Image
                        src={item.image}
                        alt={item.name}
                        width={96}
                        height={96}
                        className={`${styles.scatterImage} ${item.isCircle ? styles.circleImage : styles.squareImage}`}
                        unoptimized
                      />
                    </button>
                  );
                })}
              </div>
              {activeCardIndex !== null && displayItems[activeCardIndex] && (
                <p className={styles.scatterCaption}>
                  #{activeCardIndex + 1} · {displayItems[activeCardIndex].name}
                </p>
              )}
            </div>
          )}

          <Modal
            isOpen={isShareOpen}
            onClose={() => setIsShareOpen(false)}
            title="Share Top 5"
          >
            <div className={styles.shareModalBody}>
              <div className={styles.shareCard}>
                <div className={styles.shareCardHeader}>
                  <span className={styles.shareCardRange}>{activeRangeLabel}</span>
                  <span className={styles.shareCardTitle}>
                    {activeTab === 'artists' ? 'Top Artists' : activeTab === 'tracks' ? 'Top Songs' : 'Top Albums'}
                  </span>
                </div>

                <div className={styles.shareFan} aria-hidden="true">
                  {[4, 3, 2, 1, 0].map((idx) => {
                    const item = displayItems[idx];
                    if (!item) return null;
                    return (
                      <div
                        key={`fan-${item.id}`}
                        className={`${styles.shareFanItem} ${styles[`shareFanPos${idx}`] ?? ''} ${
                          item.isCircle ? styles.circleImage : styles.squareImage
                        }`}
                      >
                        {item.image && (
                          <Image
                            src={item.image}
                            alt=""
                            fill
                            sizes="96px"
                            className={styles.rankImage}
                            unoptimized
                          />
                        )}
                      </div>
                    );
                  })}
                </div>

                <ol className={styles.shareList}>
                  {displayItems.map((item, idx) => (
                    <li key={item.id} className={styles.shareRow}>
                      <span className={styles.shareRank}>{idx + 1}</span>
                      <div className={styles.shareItemText}>
                        <span className={styles.shareItemName}>{item.name}</span>
                        {item.subtitle && <span className={styles.shareItemSub}>{item.subtitle}</span>}
                      </div>
                    </li>
                  ))}
                </ol>
                <div className={styles.shareCardFooter}>
                  <span>Try Echo — music journal built for music lovers 💖</span>
                </div>
              </div>

              <div className={styles.shareActions}>
                <button
                  type="button"
                  className={styles.sharePrimaryBtn}
                  onClick={handleNativeShare}
                >
                  <Share08Icon size={16} />
                  <span>Share</span>
                </button>
                <button
                  type="button"
                  className={styles.shareSecondaryBtn}
                  onClick={handleSaveImage}
                  disabled={isDownloading}
                >
                  <Download01Icon size={16} />
                  <span>{isDownloading ? 'Saving...' : 'Save'}</span>
                </button>
                <button
                  type="button"
                  className={styles.shareSecondaryBtn}
                  onClick={handleCopyShare}
                >
                  {copied ? <Tick02Icon size={16} /> : <Copy01Icon size={16} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>
          </Modal>
        </div>
      )}
    </div>
  );
}
