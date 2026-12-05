import React, { useState } from 'react';
import {
  Crown,
  Film,
  Lock,
  ShieldCheck,
  Sparkles,
  Store,
  X,
} from 'lucide-react';
import { MascotSkinId } from '../game/types';
import { CloseCircleButton, PinkRibbon } from './Chrome';
import { ArrowMascot, CoinStackArt, GoldCoin, TreasureChestArt } from './GameArt';

export const AD_FREE_24H_COIN_COST = 1500;

export const PLAY_BILLING_SKUS = {
  vipLifetime: {
    sku: 'arrow_vip_no_ads',
    title: 'VIP Lifetime No-Ads',
    priceLabel: '$2.99',
    bonusCoins: 1000,
  },
  packs: [
    {
      sku: 'arrow_coins_500',
      title: 'Starter Pouch',
      coins: 500,
      priceLabel: '$0.99',
      stacks: 2,
      tag: '',
    },
    {
      sku: 'arrow_coins_1500',
      title: 'Treasure Chest',
      coins: 1500,
      priceLabel: '$2.49',
      stacks: 3,
      tag: 'Popular',
    },
    {
      sku: 'arrow_coins_5000',
      title: 'Royal Vault',
      coins: 5000,
      priceLabel: '$6.99',
      stacks: 4,
      tag: 'Best Value',
    },
  ],
} as const;

export function formatRemainingAdFree(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}m`;
  }
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

interface StoreModalProps {
  mascotSkin: MascotSkinId;
  coins: number;
  rewardCoinsAmount: number;
  adsActive: boolean;
  adFreeRemainingMs: number;
  onWatchRewardAd: () => void;
  onWatchRemoveAds1Hr?: () => void;
  onBuyAdFree24HrWithCoins: () => void;
  onTapComingSoonProduct: (sku: string, label: string) => void;
  onClose: () => void;
}

export const StoreModal: React.FC<StoreModalProps> = ({
  mascotSkin,
  coins,
  rewardCoinsAmount,
  adsActive,
  adFreeRemainingMs,
  onWatchRewardAd,
  onWatchRemoveAds1Hr,
  onBuyAdFree24HrWithCoins,
  onTapComingSoonProduct,
  onClose,
}) => {
  const [tab, setTab] = useState<'vip' | 'coins'>('vip');
  const [confirming24h, setConfirming24h] = useState(false);
  const isAdFreeActive = adFreeRemainingMs > 0;
  const canAfford24h = coins >= AD_FREE_24H_COIN_COST;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#004E9A]/50 px-3.5 pb-16 pt-4 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="VIP and Coin Store"
    >
      <div className="animate-pop-in relative flex max-h-[calc(100dvh-96px)] w-full max-w-md flex-col pt-6 sm:max-h-[86dvh]">
        <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2">
          <PinkRibbon title="VIP Store" withStars compact />
        </div>
        <div className="absolute -right-2 top-4 z-30">
          <CloseCircleButton onClick={onClose} />
        </div>

        <div className="card-glossy flex min-h-0 flex-1 flex-col overflow-hidden rounded-[32px] pt-10">
          {/* Balance Strip + Tabs */}
          <div className="shrink-0 space-y-2.5 px-4 pb-3">
            <div className="flex items-center justify-between rounded-2xl border border-[#FFE0A3] bg-gradient-to-r from-[#FFFDF2] to-[#FFF2CC] px-3.5 py-2">
              <span className="font-display text-xs font-extrabold text-[#78350F]">
                Your Balance
              </span>
              <div className="flex items-center gap-1.5">
                <GoldCoin size={20} />
                <span className="font-display font-mono-num text-base font-extrabold text-[#6B2D00]">
                  {coins.toLocaleString()}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTab('vip')}
                className={`flex items-center justify-center gap-1.5 rounded-2xl py-2.5 font-display text-sm font-extrabold transition-colors ${
                  tab === 'vip'
                    ? 'bg-gradient-to-b from-[#FFCE2E] to-[#F59E0B] text-[#5C2800] shadow-sm'
                    : 'bg-[#EFE9F5] text-[#4A1C88] hover:bg-[#E4DAEE]'
                }`}
              >
                <Crown className="h-4 w-4" />
                <span>No-Ads &amp; VIP</span>
              </button>

              <button
                type="button"
                onClick={() => setTab('coins')}
                className={`flex items-center justify-center gap-1.5 rounded-2xl py-2.5 font-display text-sm font-extrabold transition-colors ${
                  tab === 'coins'
                    ? 'bg-gradient-to-b from-[#38BDF8] to-[#0284C7] text-white shadow-sm'
                    : 'bg-[#EFE9F5] text-[#4A1C88] hover:bg-[#E4DAEE]'
                }`}
              >
                <Store className="h-4 w-4" />
                <span>Coin Packs</span>
              </button>
            </div>
          </div>

          {/* Scrollable Store Body */}
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-5 no-scrollbar">
            {tab === 'vip' ? (
              <>
                {/* Active Ad-Free Status Card */}
                {isAdFreeActive && (
                  <div className="flex items-center justify-between rounded-2xl border-2 border-[#4ADE80] bg-[#ECFDF5] px-4 py-3">
                    <div className="flex items-center gap-2.5 text-left">
                      <ShieldCheck className="h-6 w-6 shrink-0 text-[#16A34A]" />
                      <div>
                        <p className="font-display text-sm font-extrabold text-[#14532D]">
                          Ad-Free Pass Active
                        </p>
                        <p className="text-[11px] font-semibold text-[#15803D]">
                          Banner &amp; Interstitial ads paused
                        </p>
                      </div>
                    </div>
                    <span className="font-display font-mono-num rounded-full bg-[#16A34A] px-3 py-1 text-xs font-extrabold text-white">
                      {formatRemainingAdFree(adFreeRemainingMs)}
                    </span>
                  </div>
                )}

                {/* 1. Free 1-Hour Ad-Free via Rewarded Ad (Available Now) */}
                {adsActive && onWatchRemoveAds1Hr && (
                  <div className="rounded-2xl border-2 border-[#38BDF8] bg-gradient-to-br from-[#F0F9FF] to-[#E0F2FE] p-3.5 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#0284C7] text-white shadow-xs">
                          <Film className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-display text-base font-extrabold text-[#0F172A]">
                            1-Hour Ad-Free Pass
                          </p>
                          <p className="text-[11px] font-semibold text-[#0369A1]">
                            Watch 1 Rewarded Ad · Instant 60 min Ad-Free
                          </p>
                        </div>
                      </div>
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 font-display text-[10px] font-extrabold text-emerald-700">
                        FREE
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={onWatchRemoveAds1Hr}
                      className="btn-candy-green mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full font-display text-sm font-extrabold"
                    >
                      <Film className="h-4 w-4 stroke-[2.6]" />
                      <span>
                        {isAdFreeActive
                          ? 'Extend +1 Hour · Watch Ad'
                          : 'Remove Ads (1 Hr) · Watch Ad'}
                      </span>
                    </button>
                  </div>
                )}

                {/* 2. 24-Hour Ad-Free Pass via In-Game Coins (Available Now) */}
                <div className="rounded-2xl border-2 border-[#C084FC] bg-gradient-to-br from-[#FAF5FF] to-[#F3E8FF] p-3.5 text-left">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#7C3AED] text-white shadow-xs">
                        <Sparkles className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="font-display text-base font-extrabold text-[#3B0764]">
                          24-Hour Ad-Free Pass
                        </p>
                        <p className="text-[11px] font-semibold text-[#6B21A8]">
                          Unlock full day ad-free with earned coins
                        </p>
                      </div>
                    </div>
                    <div className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 font-display font-mono-num text-xs font-extrabold text-[#6B2D00] shadow-xs">
                      <GoldCoin size={15} />
                      <span>{AD_FREE_24H_COIN_COST.toLocaleString()}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (canAfford24h) {
                        setConfirming24h(true);
                      } else {
                        setTab('coins');
                      }
                    }}
                    className={`mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full font-display text-sm font-extrabold ${
                      canAfford24h ? 'btn-candy-purple' : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    <GoldCoin size={18} />
                    <span>
                      {canAfford24h
                        ? 'Unlock 24h Ad-Free'
                        : `Need ${(AD_FREE_24H_COIN_COST - coins).toLocaleString()} more coins`}
                    </span>
                  </button>
                </div>

                {/* 3. VIP Lifetime No-Ads (Play Store Billing — Coming Soon) */}
                <div className="relative overflow-hidden rounded-2xl border-[3px] border-[#F59E0B] bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7] to-[#FDE68A] p-3.5 text-left shadow-sm">
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-b from-[#FBBF24] to-[#D97706] text-white shadow">
                      <Crown className="h-6 w-6" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <p className="font-display text-base font-extrabold leading-tight text-[#78350F]">
                          {PLAY_BILLING_SKUS.vipLifetime.title}
                        </p>
                        <span className="shrink-0 rounded-full bg-[#78350F] px-2 py-0.5 font-display text-[9px] font-extrabold tracking-wide text-[#FDE68A]">
                          COMING SOON
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-bold leading-snug text-[#92400E]">
                        No Banner/Interstitial Ads Forever +{' '}
                        {PLAY_BILLING_SKUS.vipLifetime.bonusCoins.toLocaleString()}{' '}
                        Bonus Coins
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onTapComingSoonProduct(
                        PLAY_BILLING_SKUS.vipLifetime.sku,
                        PLAY_BILLING_SKUS.vipLifetime.title
                      )
                    }
                    className="mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full border-2 border-[#D97706]/40 bg-white/85 font-display text-sm font-extrabold text-[#78350F] transition-colors hover:bg-white"
                  >
                    <Lock className="h-4 w-4 text-[#D97706]" />
                    <span>
                      Google Play Billing · {PLAY_BILLING_SKUS.vipLifetime.priceLabel} (Soon)
                    </span>
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Free Coins via Rewarded Ad (Top Highlight) */}
                <div className="flex flex-col items-center rounded-2xl border-2 border-[#4ADE80] bg-gradient-to-b from-[#F0FDF4] to-[#DCFCE7] p-4 text-center">
                  <ArrowMascot skin={mascotSkin} pose="coins" size={108} />
                  <h3 className="font-display -mt-1 text-2xl font-extrabold text-[#14532D]">
                    +{rewardCoinsAmount} Free Coins
                  </h3>
                  <p className="mt-0.5 text-xs font-semibold text-[#15803D]">
                    {adsActive
                      ? 'Watch 1 short Rewarded Ad to claim instantly!'
                      : 'Claim a quick bonus coin bundle!'}
                  </p>
                  <button
                    type="button"
                    onClick={onWatchRewardAd}
                    className="btn-candy-green mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-full font-display text-base font-extrabold"
                  >
                    <Film className="h-5 w-5 stroke-[2.6]" />
                    <span>Watch &amp; Claim +{rewardCoinsAmount}</span>
                  </button>
                </div>

                {/* Play Store Coin Packs (Coming Soon — Play Billing Ready) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between px-1">
                    <span className="font-display text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Play Store Coin Packs
                    </span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                      Launching Soon
                    </span>
                  </div>

                  {PLAY_BILLING_SKUS.packs.map((pack) => (
                    <div
                      key={pack.sku}
                      className="flex items-center justify-between gap-2 rounded-2xl border-2 border-[#E2E8F0] bg-white px-3.5 py-2.5"
                    >
                      <div className="flex items-center gap-3 text-left">
                        {pack.stacks >= 4 ? (
                          <TreasureChestArt size={46} />
                        ) : (
                          <CoinStackArt count={pack.stacks} size={46} />
                        )}
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="font-display text-sm font-extrabold text-[#1E1B4B]">
                              {pack.coins.toLocaleString()} Coins
                            </p>
                            {pack.tag && (
                              <span className="rounded-full bg-[#FF1F8F]/15 px-2 py-0.5 text-[10px] font-extrabold text-[#D80F72]">
                                {pack.tag}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] font-semibold text-slate-500">
                            {pack.title}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onTapComingSoonProduct(pack.sku, pack.title)
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-slate-300 bg-slate-100 px-3 py-1.5 font-display text-xs font-extrabold text-slate-700 hover:bg-slate-200"
                      >
                        <Lock className="h-3 w-3 text-slate-500" />
                        <span>{pack.priceLabel}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Confirm 24-Hour Ad-Free Purchase Modal */}
      {confirming24h && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#00285A]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm 24-Hour Ad-Free Purchase"
          onClick={() => setConfirming24h(false)}
        >
          <div
            className="card-glossy animate-pop-in w-full max-w-xs overflow-hidden rounded-[28px] bg-white text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-gradient-to-b from-[#A855F7] to-[#7C3AED] px-4 py-3">
              <span className="font-display text-base font-extrabold text-white">
                Confirm Purchase
              </span>
              <button
                type="button"
                onClick={() => setConfirming24h(false)}
                aria-label="Cancel purchase"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#7C3AED] shadow"
              >
                <X className="h-4 w-4 stroke-[3]" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <div>
                <span className="inline-block rounded-full bg-[#F3E8FF] px-2.5 py-0.5 font-display text-[10px] font-extrabold uppercase tracking-wide text-[#7C3AED]">
                  VIP Pass
                </span>
                <h3 className="mt-1 font-display text-xl font-extrabold text-[#1E1B4B]">
                  24-Hour Ad-Free Pass
                </h3>
                <p className="text-xs font-semibold text-[#64748B]">
                  Pauses Banner &amp; Interstitial ads for 24 hours
                </p>
              </div>

              <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3 text-left">
                <div className="flex items-center justify-between text-xs font-bold text-[#92400E]">
                  <span>Pass Price</span>
                  <span className="inline-flex items-center gap-1 font-display font-mono-num text-sm font-extrabold text-[#78350F]">
                    <GoldCoin size={16} />
                    {AD_FREE_24H_COIN_COST.toLocaleString()}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between border-t border-[#FDE68A]/70 pt-1.5 text-xs font-bold text-[#92400E]">
                  <span>Balance After Buy</span>
                  <span className="font-display font-mono-num text-sm font-extrabold text-emerald-700">
                    {Math.max(0, coins - AD_FREE_24H_COIN_COST).toLocaleString()}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setConfirming24h(false)}
                  className="flex h-11 items-center justify-center rounded-full border-2 border-[#E2E8F0] bg-[#F8FAFC] font-display text-sm font-extrabold text-[#475569] hover:bg-[#F1F5F9]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setConfirming24h(false);
                    onBuyAdFree24HrWithCoins();
                  }}
                  className="btn-candy-purple flex h-11 items-center justify-center gap-1.5 rounded-full font-display text-sm font-extrabold"
                >
                  <GoldCoin size={16} />
                  <span>Confirm Buy</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
