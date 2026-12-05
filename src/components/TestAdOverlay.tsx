import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Film,
  Play,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  X,
} from 'lucide-react';
import { ServerAdConfig } from '../game/types';
import { ArrowMascot, GlossyHeart, GoldCoin } from './GameArt';

export type TestAdConfig =
  | {
      type: 'rewarded';
      rewardType: 'coins' | 'lives' | 'ad_free';
      rewardLabel: string;
      onRewardEarned: () => void;
    }
  | {
      type: 'interstitial';
      onComplete: () => void;
    };

export const FALLBACK_SERVER_AD_CONFIG: ServerAdConfig = {
  mode: 'test',
  provider: 'admob',
  configured: {
    appId: false,
    banner: false,
    interstitial: false,
    rewarded: false,
  },
  units: {
    appId: 'ca-app-pub-3940256099942544~3347511713',
    banner: 'ca-app-pub-3940256099942544/6300978111',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
  },
  masked: {
    appId: 'Not configured (using Test ID)',
    banner: 'Not configured (using Test ID)',
    interstitial: 'Not configured (using Test ID)',
    rewarded: 'Not configured (using Test ID)',
  },
};

function ensureAdSenseScript(clientId: string) {
  if (!clientId || !/^ca-pub-[0-9]{10,20}$/.test(clientId)) return;
  const existing = document.querySelector<HTMLScriptElement>(
    'script[data-arrow-adsense="true"]'
  );
  if (existing) return;
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.dataset.arrowAdsense = 'true';
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
    clientId
  )}`;
  document.head.appendChild(script);
}

interface TestAdOverlayProps {
  ad: TestAdConfig;
  serverAdConfig: ServerAdConfig;
  forceTestMode: boolean;
  onClose: () => void;
}

export const TestAdOverlay: React.FC<TestAdOverlayProps> = ({
  ad,
  serverAdConfig,
  forceTestMode,
  onClose,
}) => {
  const duration = ad.type === 'rewarded' ? 5 : 3;
  const [secondsLeft, setSecondsLeft] = useState(duration);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);

  const unitConfigured =
    ad.type === 'rewarded'
      ? serverAdConfig.configured.rewarded
      : serverAdConfig.configured.interstitial;

  const isLiveAd =
    !forceTestMode && serverAdConfig.mode === 'live' && unitConfigured;

  const activeUnitDisplay = isLiveAd
    ? ad.type === 'rewarded'
      ? serverAdConfig.masked.rewarded
      : serverAdConfig.masked.interstitial
    : ad.type === 'rewarded'
    ? FALLBACK_SERVER_AD_CONFIG.units.rewarded
    : FALLBACK_SERVER_AD_CONFIG.units.interstitial;

  const providerLabel =
    serverAdConfig.provider === 'adsense'
      ? 'Google AdSense'
      : serverAdConfig.provider === 'custom'
      ? 'Ad Network'
      : 'Google AdMob';

  const isComplete = secondsLeft <= 0;
  const progressPct = Math.min(
    100,
    ((duration - secondsLeft) / duration) * 100
  );

  useEffect(() => {
    if (isLiveAd && serverAdConfig.provider === 'adsense') {
      ensureAdSenseScript(serverAdConfig.units.appId);
    }
  }, [isLiveAd, serverAdConfig.provider, serverAdConfig.units.appId]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const id = window.setInterval(() => {
      setSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [secondsLeft]);

  const handleCloseClick = () => {
    if (ad.type === 'rewarded') {
      if (isComplete) {
        ad.onRewardEarned();
        onClose();
      } else {
        setShowCancelConfirm(true);
      }
    } else {
      if (isComplete) {
        ad.onComplete();
        onClose();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0B1220] text-white"
      role="dialog"
      aria-modal="true"
      aria-label={ad.type === 'rewarded' ? 'Rewarded Ad' : 'Interstitial Ad'}
    >
      {/* Top Ad Bar */}
      <div className="flex items-center justify-between bg-black/55 px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            className={`rounded px-2 py-0.5 font-display text-xs font-extrabold tracking-wide ${
              isLiveAd
                ? 'bg-[#22C55E] text-[#052E16]'
                : 'bg-[#FACC15] text-[#1E1B4B]'
            }`}
          >
            {isLiveAd ? 'AD' : 'TEST AD'}
          </span>
          <span className="text-xs font-semibold text-slate-300">
            {ad.type === 'rewarded' ? 'Rewarded Video' : 'Interstitial'} ·{' '}
            {providerLabel}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {!isComplete ? (
            <span className="font-display font-mono-num rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-white">
              {ad.type === 'rewarded'
                ? `Reward in ${secondsLeft}s`
                : `Skip in ${secondsLeft}s`}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#16A34A] px-3 py-1 font-display text-xs font-bold text-white">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {ad.type === 'rewarded' ? 'Reward Granted' : 'Ready to Close'}
            </span>
          )}

          <button
            type="button"
            onClick={handleCloseClick}
            disabled={ad.type === 'interstitial' && !isComplete}
            aria-label="Close ad"
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 transition-colors ${
              isComplete
                ? 'bg-white text-[#0F172A] hover:bg-slate-200'
                : ad.type === 'rewarded'
                ? 'bg-white/10 text-white/75 hover:bg-white/20'
                : 'cursor-not-allowed bg-white/5 text-white/30'
            }`}
          >
            <X className="h-5 w-5 stroke-[2.8]" />
          </button>
        </div>
      </div>

      {/* Center Ad Creative */}
      <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-6 text-center">
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, #38BDF8 0%, #6366F1 45%, transparent 72%)',
          }}
          aria-hidden="true"
        />

        <div className="relative z-10 flex max-w-sm flex-col items-center rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold text-sky-300">
            <Film className="h-4 w-4" />
            <span>
              {isLiveAd
                ? `${providerLabel} · Live Unit Connected`
                : `${providerLabel} · Test Mode Active`}
            </span>
          </div>

          <ArrowMascot
            skin={ad.type === 'rewarded' ? 'golden' : 'cyan'}
            pose={ad.type === 'rewarded' ? 'coins' : 'celebrating'}
            size={132}
            className="animate-float-gentle my-1"
          />

          <h2 className="font-display mt-2 text-2xl font-extrabold text-white">
            {isLiveAd
              ? ad.type === 'rewarded'
                ? 'Sponsored Reward'
                : 'Sponsored Break'
              : ad.type === 'rewarded'
              ? 'Test Rewarded Ad'
              : 'Test Interstitial Ad'}
          </h2>
          <p className="mt-1.5 text-sm text-slate-200">
            {ad.type === 'rewarded'
              ? `Complete this ${duration}-second view to claim: ${ad.rewardLabel}`
              : 'Short break between completed puzzle levels.'}
          </p>

          {ad.type === 'rewarded' && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 font-display text-sm font-bold text-[#FFE600]">
              {ad.rewardType === 'coins' ? (
                <GoldCoin size={20} />
              ) : ad.rewardType === 'ad_free' ? (
                <ShieldCheck className="h-5 w-5 text-[#4ADE80]" />
              ) : (
                <GlossyHeart filled size={20} />
              )}
              <span>{ad.rewardLabel}</span>
            </div>
          )}

          {isComplete && (
            <button
              type="button"
              onClick={handleCloseClick}
              className="btn-candy-green mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-full font-display text-lg font-extrabold"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>
                {ad.type === 'rewarded'
                  ? `Claim ${ad.rewardLabel}`
                  : 'Continue to Game'}
              </span>
            </button>
          )}
        </div>

        {/* Early Close Warning for Rewarded Ad */}
        {showCancelConfirm && !isComplete && ad.type === 'rewarded' && (
          <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/75 p-4">
            <div className="w-full max-w-xs rounded-2xl border border-white/20 bg-[#1E293B] p-5 text-center shadow-xl">
              <div className="mx-auto mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-amber-500/20 text-amber-400">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <h3 className="font-display text-lg font-bold text-white">
                Close Ad Early?
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                Wait {secondsLeft}s more to receive your reward. Closing now will
                forfeit {ad.rewardLabel}.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowCancelConfirm(false)}
                  className="rounded-xl bg-[#22C55E] py-2.5 font-display text-sm font-bold text-[#052E16]"
                >
                  Resume Ad
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-white/15 py-2.5 font-display text-sm font-bold text-white"
                >
                  Close Anyway
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Timeline Bar */}
      <div className="bg-black/60 px-4 py-3">
        <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-300">
          <span className="inline-flex items-center gap-1.5 truncate">
            <Volume2 className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {isLiveAd ? 'Ad Unit:' : 'Test Unit:'} {activeUnitDisplay}
            </span>
          </span>
          <span className="font-mono-num shrink-0">
            {duration - secondsLeft}s / {duration}s
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#22C55E] transition-all duration-500"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* Compact Banner Ad Strip (320×50 standard mobile banner)                    */
/* -------------------------------------------------------------------------- */

export const TestBannerAd: React.FC<{
  serverAdConfig: ServerAdConfig;
  forceTestMode: boolean;
  rewardCoinsAmount: number;
  onClickWatchAd?: () => void;
  onRemoveAds1Hr?: () => void;
}> = ({
  serverAdConfig,
  forceTestMode,
  rewardCoinsAmount,
  onClickWatchAd,
  onRemoveAds1Hr,
}) => {
  const isLiveBanner =
    !forceTestMode &&
    serverAdConfig.mode === 'live' &&
    serverAdConfig.configured.banner;

  useEffect(() => {
    if (isLiveBanner && serverAdConfig.provider === 'adsense') {
      ensureAdSenseScript(serverAdConfig.units.appId);
    }
  }, [isLiveBanner, serverAdConfig.provider, serverAdConfig.units.appId]);

  return (
    <div className="relative z-20 flex w-full shrink-0 items-center justify-center border-t border-white/30 bg-[#0B172A]/90 px-3 py-1.5">
      <div className="flex w-full max-w-md items-center justify-between gap-2 rounded-lg border border-white/15 bg-white/10 px-3 py-1.5 text-white">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 font-display text-[10px] font-extrabold ${
              isLiveBanner
                ? 'bg-[#22C55E] text-[#052E16]'
                : 'bg-[#FACC15] text-[#1E1B4B]'
            }`}
          >
            {isLiveBanner ? 'AD' : 'TEST AD'}
          </span>
          <span className="truncate text-xs font-semibold text-slate-100">
            {isLiveBanner
              ? `Live Banner · ${serverAdConfig.masked.banner}`
              : 'Banner Ad · 320×50'}
          </span>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onRemoveAds1Hr && (
            <button
              type="button"
              onClick={onRemoveAds1Hr}
              className="inline-flex items-center gap-1 rounded-full bg-[#38BDF8] px-2.5 py-1 font-display text-[11px] font-extrabold text-[#082F49] hover:brightness-105"
              title="Watch 1 Rewarded Ad to remove ads for 1 hour"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>No Ads 1h</span>
            </button>
          )}
          {onClickWatchAd && (
            <button
              type="button"
              onClick={onClickWatchAd}
              className="rounded-full bg-[#22C55E] px-2.5 py-1 font-display text-[11px] font-extrabold text-[#052E16] hover:brightness-105"
            >
              +{rewardCoinsAmount}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
