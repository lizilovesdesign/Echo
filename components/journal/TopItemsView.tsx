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
      const width = 800;
      const height = 960;
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Minimalist light card background
      ctx.fillStyle = '#FAF9F6';
      ctx.fillRect(0, 0, width, height);

      // Subtle border
      ctx.strokeStyle = '#E5E2DC';
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, width - 48, height - 48);

      // Header
      ctx.fillStyle = '#1A1A1A';
      ctx.font = '600 34px system-ui, -apple-system, sans-serif';
      ctx.fillText(TAB_HEADLINES[activeTab], 64, 108);

      ctx.fillStyle = '#6B6860';
      ctx.font = '400 20px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${activeRangeLabel} · Top ${displayItems.length}`, 64, 144);

      // Divider
      ctx.strokeStyle = '#E5E2DC';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(64, 176);
      ctx.lineTo(width - 64, 176);
      ctx.stroke();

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

      // Draw Top 5 rows
      displayItems.forEach((item, idx) => {
        const y = 230 + idx * 124;

        // Rank number
        ctx.fillStyle = '#6B6860';
        ctx.font = '600 24px system-ui, -apple-system, sans-serif';
        ctx.fillText(`${idx + 1}`, 64, y + 48);

        // Thumbnail
        const thumbX = 112;
        const thumbY = y;
        const thumbSize = 76;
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

        // Name & subtitle
        ctx.fillStyle = '#1A1A1A';
        ctx.font = '600 24px system-ui, -apple-system, sans-serif';
        const maxName = item.name.length > 28 ? `${item.name.slice(0, 27)}…` : item.name;
        ctx.fillText(maxName, 212, y + (item.subtitle ? 34 : 46));

        if (item.subtitle) {
          ctx.fillStyle = '#6B6860';
          ctx.font = '400 18px system-ui, -apple-system, sans-serif';
          const maxSub = item.subtitle.length > 34 ? `${item.subtitle.slice(0, 33)}…` : item.subtitle;
          ctx.fillText(maxSub, 212, y + 62);
        }
      });

      // Footer
      ctx.fillStyle = '#6B6860';
      ctx.font = '500 18px system-ui, -apple-system, sans-serif';
      ctx.fillText(`${activeTabConfig.emoji} Echo`, 64, height - 64);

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
