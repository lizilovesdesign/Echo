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

  const handleDownloadImage = async () => {
    if (isDownloading || displayItems.length === 0) return;
    setIsDownloading(true);
    try {
      const canvas = document.createElement('canvas');
      const width = 1080;
      const height = 1350;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Soft paper background matching Echo's minimal aesthetic
      ctx.fillStyle = '#FAF9F6';
      ctx.fillRect(0, 0, width, height);

      // Subtle warm ambient glow at top
      const glow = ctx.createRadialGradient(width * 0.5, 120, 40, width * 0.5, 120, 560);
      glow.addColorStop(0, 'rgba(230, 92, 0, 0.06)');
      glow.addColorStop(1, 'rgba(250, 249, 246, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      const padX = 72;

      // Header
      ctx.fillStyle = '#1A1A1A';
      ctx.font = '600 44px Satoshi, system-ui, -apple-system, sans-serif';
      ctx.fillText(TAB_HEADLINES[activeTab], padX, 118);

      ctx.fillStyle = '#6B6860';
      ctx.font = '400 24px Satoshi, system-ui, -apple-system, sans-serif';
      ctx.fillText(`${activeRangeLabel} · Top ${displayItems.length} ${itemNoun}`, padX, 158);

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

      // ─── No. 1 Hero Card (matches .heroSection) ───
      const hero = displayItems[0];
      if (hero) {
        const heroY = 204;
        const heroH = 152;
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.06)';
        ctx.shadowBlur = 24;
        ctx.shadowOffsetY = 6;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(padX, heroY, width - padX * 2, heroH, 20);
        ctx.fill();
        ctx.restore();

        const artSize = 104;
        const artX = padX + 24;
        const artY = heroY + 24;
        const heroImg = loadedImages[0];
        ctx.save();
        ctx.beginPath();
        if (hero.isCircle) {
          ctx.arc(artX + artSize / 2, artY + artSize / 2, artSize / 2, 0, Math.PI * 2);
        } else {
          ctx.roundRect(artX, artY, artSize, artSize, 14);
        }
        ctx.clip();
        if (heroImg) {
          ctx.drawImage(heroImg, artX, artY, artSize, artSize);
        } else {
          ctx.fillStyle = '#EAE7E1';
          ctx.fillRect(artX, artY, artSize, artSize);
        }
        ctx.restore();

        const textX = artX + artSize + 24;
        ctx.fillStyle = '#D95D24';
        ctx.font = '700 18px Satoshi, system-ui, -apple-system, sans-serif';
        ctx.fillText('NO. 1', textX, heroY + 56);

        ctx.fillStyle = '#1A1A1A';
        ctx.font = '600 32px Satoshi, system-ui, -apple-system, sans-serif';
        const heroName = hero.name.length > 24 ? `${hero.name.slice(0, 23)}…` : hero.name;
        ctx.fillText(heroName, textX, heroY + 96);

        if (hero.subtitle) {
          ctx.fillStyle = '#6B6860';
          ctx.font = '400 22px Satoshi, system-ui, -apple-system, sans-serif';
          const heroSub = hero.subtitle.length > 30 ? `${hero.subtitle.slice(0, 29)}…` : hero.subtitle;
          ctx.fillText(heroSub, textX, heroY + 128);
        }
      }

      // ─── Top 5 Ranked List (matches .rankList) ───
      const listStartY = 400;
      const rowH = 112;
      displayItems.forEach((item, idx) => {
        const y = listStartY + idx * rowH;

        ctx.fillStyle = '#6B6860';
        ctx.font = '600 24px Satoshi, system-ui, -apple-system, sans-serif';
        ctx.fillText(`${idx + 1}`, padX + 8, y + 48);

        const thumbX = padX + 56;
        const thumbY = y + 8;
        const thumbSize = 68;
        const img = loadedImages[idx];
        ctx.save();
        ctx.beginPath();
        if (item.isCircle) {
          ctx.arc(thumbX + thumbSize / 2, thumbY + thumbSize / 2, thumbSize / 2, 0, Math.PI * 2);
        } else {
          ctx.roundRect(thumbX, thumbY, thumbSize, thumbSize, 10);
        }
        ctx.clip();
        if (img) {
          ctx.drawImage(img, thumbX, thumbY, thumbSize, thumbSize);
        } else {
          ctx.fillStyle = '#EAE7E1';
          ctx.fillRect(thumbX, thumbY, thumbSize, thumbSize);
        }
        ctx.restore();

        const infoX = thumbX + thumbSize + 22;
        ctx.fillStyle = '#1A1A1A';
        ctx.font = '500 26px Satoshi, system-ui, -apple-system, sans-serif';
        const maxName = item.name.length > 28 ? `${item.name.slice(0, 27)}…` : item.name;
        ctx.fillText(maxName, infoX, y + (item.subtitle ? 38 : 50));

        if (item.subtitle) {
          ctx.fillStyle = '#6B6860';
          ctx.font = '400 20px Satoshi, system-ui, -apple-system, sans-serif';
          const maxSub = item.subtitle.length > 34 ? `${item.subtitle.slice(0, 33)}…` : item.subtitle;
          ctx.fillText(maxSub, infoX, y + 68);
        }

        if (idx < displayItems.length - 1) {
          ctx.strokeStyle = 'rgba(26, 26, 26, 0.08)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(padX, y + rowH - 8);
          ctx.lineTo(width - padX, y + rowH - 8);
          ctx.stroke();
        }
      });

      // ─── Scattered Cards Deck (matches .scatterDeck) ───
      const scatterTilts = [-7, 5, -3, 6, -5];
      const scatterOffsets = [6, -6, 3, -3, 7];
      const cardSize = 108;
      const overlap = 22;
      const totalDeckW = displayItems.length * cardSize - (displayItems.length - 1) * overlap;
      const deckStartX = (width - totalDeckW) / 2;
      const deckY = 1040;

      displayItems.forEach((item, idx) => {
        const img = loadedImages[idx];
        const cx = deckStartX + idx * (cardSize - overlap) + cardSize / 2;
        const cy = deckY + cardSize / 2 + (scatterOffsets[idx] ?? 0);
        const angle = ((scatterTilts[idx] ?? 0) * Math.PI) / 180;

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(angle);

        ctx.shadowColor = 'rgba(0, 0, 0, 0.12)';
        ctx.shadowBlur = 18;
        ctx.shadowOffsetY = 6;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(-cardSize / 2, -cardSize / 2, cardSize, cardSize, 18);
        ctx.fill();

        const inner = cardSize - 12;
        ctx.shadowColor = 'transparent';
        ctx.beginPath();
        if (item.isCircle) {
          ctx.arc(0, 0, inner / 2, 0, Math.PI * 2);
        } else {
          ctx.roundRect(-inner / 2, -inner / 2, inner, inner, 12);
        }
        ctx.clip();
        if (img) {
          ctx.drawImage(img, -inner / 2, -inner / 2, inner, inner);
        } else {
          ctx.fillStyle = '#EAE7E1';
          ctx.fillRect(-inner / 2, -inner / 2, inner, inner);
        }
        ctx.restore();
      });

      // Footer
      ctx.fillStyle = '#6B6860';
      ctx.font = '500 22px Satoshi, system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${activeTabConfig.emoji} Echo`, width / 2, height - 64);

      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `echo-top-5-${activeTab}.png`;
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
                  <span className={styles.shareCardTitle}>{TAB_HEADLINES[activeTab]}</span>
                  <span className={styles.shareCardRange}>{activeRangeLabel}</span>
                </div>
                <ol className={styles.shareList}>
                  {displayItems.map((item, idx) => (
                    <li key={item.id} className={styles.shareRow}>
                      <span className={styles.shareRank}>{idx + 1}</span>
                      {item.image && (
                        <Image
                          src={item.image}
                          alt=""
                          width={32}
                          height={32}
                          className={`${styles.shareThumb} ${item.isCircle ? styles.circleImage : styles.squareImage}`}
                          unoptimized
                        />
                      )}
                      <div className={styles.shareItemText}>
                        <span className={styles.shareItemName}>{item.name}</span>
                        {item.subtitle && <span className={styles.shareItemSub}>{item.subtitle}</span>}
                      </div>
                    </li>
                  ))}
                </ol>
                <div className={styles.shareCardFooter}>
                  <span>{activeTabConfig.emoji} Echo</span>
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
                  onClick={handleDownloadImage}
                  disabled={isDownloading}
                >
                  <Download01Icon size={16} />
                  <span>{isDownloading ? 'Saving...' : 'Download'}</span>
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
