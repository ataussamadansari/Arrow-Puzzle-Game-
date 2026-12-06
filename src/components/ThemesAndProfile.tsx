import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  Check,
  ChevronLeft,
  Cloud,
  Crown,
  Film,
  Lock,
  LogIn,
  LogOut,
  Pencil,
  Sparkles,
  X,
} from 'lucide-react';
import {
  getPremiumThemeSpec,
  PREMIUM_THEMES,
  PremiumThemeId,
  PremiumThemeSpec,
} from '../game/premiumThemes';
import {
  ARROW_SHOP_ITEMS,
  MASCOT_SHOP_ITEMS,
  ShopArrowId,
  ShopSkyId,
  SKY_SHOP_ITEMS,
} from '../game/shopCatalog';
import {
  AvatarId,
  MascotSkinId,
  SavedProgress,
} from '../game/types';
import { BackCircleButton, CoinPill, PinkRibbon } from './Chrome';
import {
  ArrowMascot,
  AVATAR_LIST,
  GoldCoin,
  PlayerAvatarArt,
} from './GameArt';

/* -------------------------------------------------------------------------- */
/* Themes / Freemium & Premium Themes Studio                                  */
/* -------------------------------------------------------------------------- */

interface ThemesScreenProps {
  progress: SavedProgress;
  activePremiumTheme: PremiumThemeId | null;
  unlockedPremiumThemes: PremiumThemeId[];
  trialPremiumTheme: PremiumThemeId | null;
  unlockedMascots: MascotSkinId[];
  trialMascot: MascotSkinId | null;
  activeArrowId: ShopArrowId;
  unlockedArrows: ShopArrowId[];
  trialArrow: ShopArrowId | null;
  activeSkyId: ShopSkyId;
  unlockedSkies: ShopSkyId[];
  trialSky: ShopSkyId | null;
  rewardedAdsEnabled: boolean;
  onApply: (updates: {
    mascotSkin: MascotSkinId;
    arrowId: ShopArrowId;
    skyId: ShopSkyId;
    premiumTheme: PremiumThemeId | null;
  }) => void;
  onUnlockMascot: (skin: MascotSkinId, cost: number) => void;
  onTryMascotAd: (skin: MascotSkinId) => void;
  onUnlockArrow: (arrowId: ShopArrowId, cost: number) => void;
  onTryArrowAd: (arrowId: ShopArrowId) => void;
  onUnlockSky: (skyId: ShopSkyId, cost: number) => void;
  onTrySkyAd: (skyId: ShopSkyId) => void;
  onUnlockPremiumTheme: (themeId: PremiumThemeId, cost: number) => void;
  onTryPremiumThemeAd: (themeId: PremiumThemeId) => void;
  onBack: () => void;
  onOpenRewards: () => void;
}

const MiniBoardPreview: React.FC<{ theme: PremiumThemeSpec }> = ({ theme }) => {
  const [c0, c1, c2] = theme.arrowPalette;
  const glowStyle = (color: string) =>
    theme.arrowGlow ? { filter: `drop-shadow(0 0 4px ${color})` } : undefined;

  return (
    <div
      className={`relative flex h-24 w-full items-center justify-center overflow-hidden p-2.5 ${theme.bgClass}`}
    >
      {/* Badge */}
      <span className="absolute left-2 top-1.5 z-10 rounded-full bg-black/55 px-2 py-0.5 font-display text-[9px] font-extrabold tracking-wide text-white backdrop-blur-xs">
        {theme.badge}
      </span>

      {/* Mini 3D Board Card */}
      <div
        className="relative flex h-16 w-24 items-center justify-center rounded-xl border-2 shadow-md"
        style={{
          backgroundColor: theme.boardFace,
          borderColor: theme.boardBorder,
          boxShadow: `0 4px 0 ${theme.boardLip}, 0 6px 14px ${theme.boardShadow}`,
        }}
      >
        <svg
          viewBox="0 0 88 56"
          className="h-full w-full p-1.5"
          aria-hidden="true"
        >
          {/* Dot matrix */}
          {[14, 34, 54, 74].map((x) =>
            [14, 28, 42].map((y) => (
              <circle
                key={`${x}-${y}`}
                cx={x}
                cy={y}
                r="1.7"
                fill={theme.dotColor}
              />
            ))
          )}
          {/* Mini Arrow 1: Horizontal right */}
          <g style={glowStyle(c0)}>
            <path
              d="M14 14 H52"
              stroke={c0}
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <polygon points="62,14 50,8 53,14 50,20" fill={c0} />
          </g>
          {/* Mini Arrow 2: L-bend up */}
          <g style={glowStyle(c1)}>
            <path
              d="M16 42 H38 V28"
              fill="none"
              stroke={c1}
              strokeWidth="5.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <polygon points="38,19 32,30 38,27 44,30" fill={c1} />
          </g>
          {/* Mini Arrow 3: Vertical down */}
          <g style={glowStyle(c2)}>
            <path
              d="M72 15 V38"
              stroke={c2}
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <polygon points="72,47 66,36 72,39 78,36" fill={c2} />
          </g>
        </svg>
      </div>
    </div>
  );
};

export const ThemesScreen: React.FC<ThemesScreenProps> = ({
  progress,
  activePremiumTheme,
  unlockedPremiumThemes,
  trialPremiumTheme,
  unlockedMascots,
  trialMascot,
  activeArrowId,
  unlockedArrows,
  trialArrow,
  activeSkyId,
  unlockedSkies,
  trialSky,
  rewardedAdsEnabled,
  onApply,
  onUnlockMascot,
  onTryMascotAd,
  onUnlockArrow,
  onTryArrowAd,
  onUnlockSky,
  onTrySkyAd,
  onUnlockPremiumTheme,
  onTryPremiumThemeAd,
  onBack,
  onOpenRewards,
}) => {
  const [tab, setTab] = useState<'premium' | 'mascot' | 'arrows' | 'background'>(
    'premium'
  );
  const [selectedSkin, setSelectedSkin] = useState<MascotSkinId>(
    trialMascot ?? progress.mascotSkin
  );
  const [selectedArrowId, setSelectedArrowId] = useState<ShopArrowId>(
    trialArrow ?? activeArrowId
  );
  const [selectedSkyId, setSelectedSkyId] = useState<ShopSkyId>(
    trialSky ?? activeSkyId
  );
  const [selectedPremium, setSelectedPremium] = useState<PremiumThemeId | null>(
    activePremiumTheme
  );
  const [pendingBuy, setPendingBuy] = useState<{
    category: 'Premium Theme' | 'Mascot' | 'Arrows' | 'Sky';
    name: string;
    subtitle?: string;
    cost: number;
    onConfirm: () => void;
    onTryAd?: () => void;
  } | null>(null);

  useEffect(() => {
    if (trialPremiumTheme) setSelectedPremium(trialPremiumTheme);
  }, [trialPremiumTheme]);

  useEffect(() => {
    if (trialMascot) setSelectedSkin(trialMascot);
  }, [trialMascot]);

  useEffect(() => {
    if (trialArrow) {
      setSelectedPremium(null);
      setSelectedArrowId(trialArrow);
    }
  }, [trialArrow]);

  useEffect(() => {
    if (trialSky) {
      setSelectedPremium(null);
      setSelectedSkyId(trialSky);
    }
  }, [trialSky]);

  const isMascotAvailable = (id: MascotSkinId) =>
    unlockedMascots.includes(id) || trialMascot === id;
  const isArrowAvailable = (id: ShopArrowId) =>
    unlockedArrows.includes(id) || trialArrow === id;
  const isSkyAvailable = (id: ShopSkyId) =>
    unlockedSkies.includes(id) || trialSky === id;
  const isPremiumAvailable = (id: PremiumThemeId) =>
    unlockedPremiumThemes.includes(id) || trialPremiumTheme === id;

  const activeSpec = getPremiumThemeSpec(selectedPremium);

  return (
    <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col items-center overflow-hidden px-3 pb-3 pt-3 sm:px-4 sm:pb-4">
      {/* Top Bar */}
      <div className="flex w-full max-w-md shrink-0 items-center justify-between">
        <BackCircleButton onClick={onBack} label="Back" />
        <CoinPill coins={progress.coins} onAddCoins={onOpenRewards} />
      </div>

      {/* Cute Mascot Perched Directly Above Pink Header */}
      <div className="-mb-6 z-20 shrink-0">
        <ArrowMascot skin={selectedSkin} pose="standing" size={96} />
      </div>

      {/* Main Glossy White Flex Panel (Header + Tabs fixed, Shop Grid scrolls, Apply sticky!) */}
      <div className="card-glossy relative flex min-h-0 w-full max-w-md flex-1 flex-col overflow-hidden rounded-[30px]">
        {/* Pink Curved Top Header */}
        <div className="flex shrink-0 items-center justify-between bg-gradient-to-b from-[#FF6CC0] via-[#FF3497] to-[#E01479] px-4 pb-2.5 pt-3.5 shadow-[inset_0_3px_2px_rgba(255,255,255,0.5)]">
          <button
            type="button"
            onClick={onBack}
            aria-label="Previous"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#E01479] shadow"
          >
            <ChevronLeft className="h-5 w-5 stroke-[3]" />
          </button>
          <h2 className="flex items-center gap-1.5 font-display text-xl font-bold text-white text-stroke-pink sm:text-2xl">
            <Sparkles className="h-5 w-5 text-[#FFE600]" />
            <span>Themes Studio</span>
          </h2>
          <button
            type="button"
            onClick={onBack}
            aria-label="Close"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#E01479] shadow"
          >
            <X className="h-5 w-5 stroke-[3]" />
          </button>
        </div>

        {/* 4 Segmented Shop Tabs (Fixed) */}
        <div className="shrink-0 px-3.5 pb-2.5 pt-3 sm:px-5">
          <div className="grid grid-cols-4 gap-1.5">
            {(
              [
                { id: 'premium', label: 'Premium' },
                { id: 'mascot', label: 'Mascot' },
                { id: 'arrows', label: 'Arrows' },
                { id: 'background', label: 'Sky' },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex h-9 items-center justify-center gap-1 rounded-full font-display text-xs font-bold transition-transform whitespace-nowrap sm:text-sm ${
                    active
                      ? 'btn-candy-gold !border-2 !shadow-[0_3px_0_#D97706]'
                      : item.id === 'premium'
                      ? 'border-2 border-[#FDE047] bg-gradient-to-b from-[#FFFBEB] to-[#FEF3C7] text-[#92400E]'
                      : 'border-2 border-[#D4C4F8] bg-gradient-to-b from-[#F5F0FF] to-[#E5DBFF] text-[#4A1C88]'
                  }`}
                >
                  {item.id === 'premium' && (
                    <Crown className="h-3.5 w-3.5 shrink-0 fill-[#F59E0B] text-[#B45309]" />
                  )}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Shop Content Area */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 pb-4 pt-1 sm:px-5">
          {/* Tab 0: Premium Themes Mode */}
          {tab === 'premium' && (
            <div>
              <div className="mb-3 flex items-center justify-between gap-2 rounded-2xl border border-[#FDE68A] bg-gradient-to-r from-[#FFFBEB] to-[#FEF3C7] px-3 py-2">
                <div className="min-w-0">
                  <p className="font-display text-xs font-extrabold text-[#92400E]">
                    {activeSpec
                      ? `Premium Active: ${activeSpec.name}`
                      : 'Standard Classic Mode'}
                  </p>
                  <p className="truncate text-[11px] font-semibold text-[#B45309]">
                    Custom board surface, neon glow &amp; luxury sky
                  </p>
                </div>
                {selectedPremium !== null && (
                  <button
                    type="button"
                    onClick={() => setSelectedPremium(null)}
                    className="shrink-0 rounded-full border border-[#F59E0B]/40 bg-white px-2.5 py-1 font-display text-[11px] font-extrabold text-[#92400E] shadow-xs hover:bg-[#FEF3C7]"
                  >
                    Use Classic
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {PREMIUM_THEMES.map((theme) => {
                  const unlocked = unlockedPremiumThemes.includes(theme.id);
                  const isTrial = trialPremiumTheme === theme.id && !unlocked;
                  const available = isPremiumAvailable(theme.id);
                  const selected = selectedPremium === theme.id;

                  return (
                    <div
                      key={theme.id}
                      className={`relative flex flex-col overflow-hidden rounded-2xl border-[3px] bg-white transition-transform ${
                        selected
                          ? 'border-[#FFD000] shadow-[0_0_0_2px_#FF9900,0_8px_16px_rgba(245,158,11,0.22)]'
                          : 'border-[#E6EBF5]'
                      }`}
                    >
                      {selected && (
                        <span className="absolute right-2 top-2 z-20 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF9900] text-white shadow">
                          <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (available) {
                            setSelectedPremium(theme.id);
                          } else {
                            setPendingBuy({
                              category: 'Premium Theme',
                              name: theme.name,
                              subtitle: theme.tagline,
                              cost: theme.cost,
                              onConfirm: () => {
                                onUnlockPremiumTheme(theme.id, theme.cost);
                                setSelectedPremium(theme.id);
                              },
                              onTryAd: rewardedAdsEnabled
                                ? () => onTryPremiumThemeAd(theme.id)
                                : undefined,
                            });
                          }
                        }}
                        className="flex flex-1 flex-col text-left"
                      >
                        <MiniBoardPreview theme={theme} />
                        <div className="px-2.5 pb-1.5 pt-2">
                          <p className="font-display text-sm font-extrabold leading-tight text-[#1E1B4B]">
                            {theme.name}
                          </p>
                          <p className="truncate text-[10px] font-bold text-[#64748B]">
                            {theme.tagline}
                          </p>
                        </div>
                      </button>

                      <div className="mt-auto flex items-center gap-1 px-2 pb-2 pt-0.5">
                        {available ? (
                          <button
                            type="button"
                            onClick={() => setSelectedPremium(theme.id)}
                            className={`flex h-7 w-full items-center justify-center gap-1 rounded-full font-display text-[11px] font-extrabold ${
                              selected
                                ? 'bg-[#FFE033] text-[#5C2800]'
                                : 'bg-[#EEF2FF] text-[#4A1C88] hover:bg-[#E0E7FF]'
                            }`}
                          >
                            <span>
                              {selected
                                ? isTrial
                                  ? 'Trial Active ✓'
                                  : 'Equipped ✓'
                                : isTrial
                                ? 'Use Trial'
                                : 'Equip Theme'}
                            </span>
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingBuy({
                                  category: 'Premium Theme',
                                  name: theme.name,
                                  subtitle: theme.tagline,
                                  cost: theme.cost,
                                  onConfirm: () => {
                                    onUnlockPremiumTheme(theme.id, theme.cost);
                                    setSelectedPremium(theme.id);
                                  },
                                  onTryAd: rewardedAdsEnabled
                                    ? () => onTryPremiumThemeAd(theme.id)
                                    : undefined,
                                })
                              }
                              className="flex h-7 flex-1 items-center justify-center gap-1 rounded-full bg-[#FEF3C7] px-2 font-display text-[11px] font-extrabold text-[#92400E] hover:bg-[#FDE68A]"
                            >
                              <Lock className="h-3 w-3 shrink-0" />
                              <GoldCoin size={13} />
                              <span>{theme.cost}</span>
                            </button>
                            {rewardedAdsEnabled && (
                              <button
                                type="button"
                                onClick={() => onTryPremiumThemeAd(theme.id)}
                                className="flex h-7 shrink-0 items-center justify-center gap-0.5 rounded-full bg-[#DCFCE7] px-2 font-display text-[10px] font-extrabold text-[#166534] hover:bg-[#BBF7D0]"
                              >
                                <Film className="h-3 w-3" />
                                <span>Try</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 1: Mascot Freemium Shop */}
          {tab === 'mascot' && (
            <div>
              <div className="mb-2.5 flex items-center justify-between rounded-2xl bg-[#F5F0FF] px-3 py-1.5">
                <span className="font-display text-xs font-extrabold text-[#4A1C88]">
                  Mascot Shop · 2 Free + 4 Freemium
                </span>
                <span className="font-mono-num text-[11px] font-bold text-[#7C3AED]">
                  {unlockedMascots.length}/{MASCOT_SHOP_ITEMS.length} owned
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {MASCOT_SHOP_ITEMS.map((item) => {
                  const unlocked = unlockedMascots.includes(item.id);
                  const isTrial = trialMascot === item.id && !unlocked;
                  const available = isMascotAvailable(item.id);
                  const selected = selectedSkin === item.id;

                  return (
                    <div
                      key={item.id}
                      className={`relative flex flex-col overflow-hidden rounded-2xl border-[3px] bg-white pt-2 transition-transform ${
                        selected
                          ? 'border-[#FFD000] shadow-[0_0_0_2px_#FF9900]'
                          : 'border-[#E6EBF5]'
                      }`}
                    >
                      <span
                        className={`absolute left-2 top-2 z-10 rounded-full px-1.5 py-0.5 font-display text-[9px] font-extrabold uppercase ${
                          item.cost === 0
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.cost === 0 ? 'FREE' : item.badge || 'SHOP'}
                      </span>
                      {selected && (
                        <span className="absolute right-2 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF9900] text-white shadow">
                          <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (available) {
                            setSelectedSkin(item.id);
                          } else {
                            setPendingBuy({
                              category: 'Mascot',
                              name: item.label,
                              subtitle: 'Permanent Mascot Unlock',
                              cost: item.cost,
                              onConfirm: () => {
                                onUnlockMascot(item.id, item.cost);
                                setSelectedSkin(item.id);
                              },
                              onTryAd: rewardedAdsEnabled
                                ? () => onTryMascotAd(item.id)
                                : undefined,
                            });
                          }
                        }}
                        className="flex flex-col items-center px-2 pb-1.5 pt-2"
                      >
                        <ArrowMascot
                          skin={item.id}
                          pose="standing"
                          size={72}
                          locked={!available}
                        />
                        <span className="mt-1 font-display text-sm font-extrabold text-[#3B1872]">
                          {item.label}
                        </span>
                      </button>

                      <div className="mt-auto flex items-center gap-1 px-2 pb-2">
                        {available ? (
                          <button
                            type="button"
                            onClick={() => setSelectedSkin(item.id)}
                            className={`flex h-7 w-full items-center justify-center rounded-full font-display text-[11px] font-extrabold ${
                              selected
                                ? 'bg-[#FFE033] text-[#5C2800]'
                                : 'bg-[#FBEFF4] text-[#4A1C88] hover:bg-[#F5E0EB]'
                            }`}
                          >
                            {selected
                              ? isTrial
                                ? 'Trial Active ✓'
                                : 'Equipped ✓'
                              : isTrial
                              ? 'Use Trial'
                              : 'Equip'}
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingBuy({
                                  category: 'Mascot',
                                  name: item.label,
                                  subtitle: 'Permanent Mascot Unlock',
                                  cost: item.cost,
                                  onConfirm: () => {
                                    onUnlockMascot(item.id, item.cost);
                                    setSelectedSkin(item.id);
                                  },
                                  onTryAd: rewardedAdsEnabled
                                    ? () => onTryMascotAd(item.id)
                                    : undefined,
                                })
                              }
                              className="flex h-7 flex-1 items-center justify-center gap-1 rounded-full bg-[#FEF3C7] px-2 font-display text-[11px] font-extrabold text-[#92400E] hover:bg-[#FDE68A]"
                            >
                              <Lock className="h-3 w-3 shrink-0" />
                              <GoldCoin size={13} />
                              <span>{item.cost}</span>
                            </button>
                            {rewardedAdsEnabled && (
                              <button
                                type="button"
                                onClick={() => onTryMascotAd(item.id)}
                                className="flex h-7 shrink-0 items-center justify-center gap-0.5 rounded-full bg-[#DCFCE7] px-2 font-display text-[10px] font-extrabold text-[#166534] hover:bg-[#BBF7D0]"
                              >
                                <Film className="h-3 w-3" />
                                <span>Try</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 2: Arrows Freemium Shop */}
          {tab === 'arrows' && (
            <div>
              <div className="mb-2.5 flex items-center justify-between rounded-2xl bg-[#F5F0FF] px-3 py-1.5">
                <span className="font-display text-xs font-extrabold text-[#4A1C88]">
                  Arrows Shop · 2 Free + 6 Palettes
                </span>
                <span className="font-mono-num text-[11px] font-bold text-[#7C3AED]">
                  {unlockedArrows.length}/{ARROW_SHOP_ITEMS.length} owned
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {ARROW_SHOP_ITEMS.map((style) => {
                  const unlocked = unlockedArrows.includes(style.id);
                  const isTrial = trialArrow === style.id && !unlocked;
                  const available = isArrowAvailable(style.id);
                  const selected =
                    selectedPremium === null && selectedArrowId === style.id;

                  return (
                    <div
                      key={style.id}
                      className={`relative flex flex-col overflow-hidden rounded-2xl border-[3px] bg-white transition-transform ${
                        selected
                          ? 'border-[#FFD000] bg-[#FFFDF0] shadow-[0_0_0_2px_#FF9900]'
                          : 'border-[#E6EBF5]'
                      }`}
                    >
                      <span
                        className={`absolute left-2 top-2 z-10 rounded-full px-1.5 py-0.5 font-display text-[9px] font-extrabold uppercase ${
                          style.cost === 0
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-purple-100 text-purple-800'
                        }`}
                      >
                        {style.cost === 0 ? 'FREE' : style.badge || 'SHOP'}
                      </span>
                      {selected && (
                        <span className="absolute right-2 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF9900] text-white shadow">
                          <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (available) {
                            setSelectedPremium(null);
                            setSelectedArrowId(style.id);
                          } else {
                            setPendingBuy({
                              category: 'Arrows',
                              name: `${style.label} Arrows`,
                              subtitle: 'Permanent Arrow Palette Unlock',
                              cost: style.cost,
                              onConfirm: () => {
                                onUnlockArrow(style.id, style.cost);
                                setSelectedPremium(null);
                                setSelectedArrowId(style.id);
                              },
                              onTryAd: rewardedAdsEnabled
                                ? () => onTryArrowAd(style.id)
                                : undefined,
                            });
                          }
                        }}
                        className="flex flex-col items-center px-2.5 pb-2 pt-7"
                      >
                        <div className="mb-2 flex items-center gap-1.5">
                          {style.colors.slice(0, 4).map((hex, i) => (
                            <span
                              key={i}
                              className="h-6 w-6 rounded-full border-2 border-white shadow-sm"
                              style={{ backgroundColor: hex }}
                            />
                          ))}
                        </div>
                        <span className="font-display text-sm font-extrabold text-[#4A1C88]">
                          {style.label}
                        </span>
                      </button>

                      <div className="mt-auto flex items-center gap-1 px-2 pb-2">
                        {available ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPremium(null);
                              setSelectedArrowId(style.id);
                            }}
                            className={`flex h-7 w-full items-center justify-center rounded-full font-display text-[11px] font-extrabold ${
                              selected
                                ? 'bg-[#FFE033] text-[#5C2800]'
                                : 'bg-[#EEF2FF] text-[#4A1C88] hover:bg-[#E0E7FF]'
                            }`}
                          >
                            {selected
                              ? isTrial
                                ? 'Trial Active ✓'
                                : 'Equipped ✓'
                              : isTrial
                              ? 'Use Trial'
                              : 'Equip'}
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingBuy({
                                  category: 'Arrows',
                                  name: `${style.label} Arrows`,
                                  subtitle: 'Permanent Arrow Palette Unlock',
                                  cost: style.cost,
                                  onConfirm: () => {
                                    onUnlockArrow(style.id, style.cost);
                                    setSelectedPremium(null);
                                    setSelectedArrowId(style.id);
                                  },
                                  onTryAd: rewardedAdsEnabled
                                    ? () => onTryArrowAd(style.id)
                                    : undefined,
                                })
                              }
                              className="flex h-7 flex-1 items-center justify-center gap-1 rounded-full bg-[#FEF3C7] px-2 font-display text-[11px] font-extrabold text-[#92400E] hover:bg-[#FDE68A]"
                            >
                              <Lock className="h-3 w-3 shrink-0" />
                              <GoldCoin size={13} />
                              <span>{style.cost}</span>
                            </button>
                            {rewardedAdsEnabled && (
                              <button
                                type="button"
                                onClick={() => onTryArrowAd(style.id)}
                                className="flex h-7 shrink-0 items-center justify-center gap-0.5 rounded-full bg-[#DCFCE7] px-2 font-display text-[10px] font-extrabold text-[#166534] hover:bg-[#BBF7D0]"
                              >
                                <Film className="h-3 w-3" />
                                <span>Try</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Tab 3: Sky Freemium Shop */}
          {tab === 'background' && (
            <div>
              <div className="mb-2.5 flex items-center justify-between rounded-2xl bg-[#F5F0FF] px-3 py-1.5">
                <span className="font-display text-xs font-extrabold text-[#4A1C88]">
                  Sky Shop · 2 Free + 6 Backdrops
                </span>
                <span className="font-mono-num text-[11px] font-bold text-[#7C3AED]">
                  {unlockedSkies.length}/{SKY_SHOP_ITEMS.length} owned
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {SKY_SHOP_ITEMS.map((bg) => {
                  const unlocked = unlockedSkies.includes(bg.id);
                  const isTrial = trialSky === bg.id && !unlocked;
                  const available = isSkyAvailable(bg.id);
                  const selected =
                    selectedPremium === null && selectedSkyId === bg.id;

                  return (
                    <div
                      key={bg.id}
                      className={`relative flex flex-col overflow-hidden rounded-2xl border-[3px] bg-white transition-transform ${
                        selected
                          ? 'border-[#FFD000] shadow-[0_0_0_2px_#FF9900]'
                          : 'border-[#E6EBF5]'
                      }`}
                    >
                      <span
                        className={`absolute left-2 top-2 z-10 rounded-full px-1.5 py-0.5 font-display text-[9px] font-extrabold uppercase shadow-xs ${
                          bg.cost === 0
                            ? 'bg-emerald-500 text-white'
                            : 'bg-black/55 text-white backdrop-blur-xs'
                        }`}
                      >
                        {bg.cost === 0 ? 'FREE' : bg.badge || 'SHOP'}
                      </span>
                      {selected && (
                        <span className="absolute right-2 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF9900] text-white shadow">
                          <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (available) {
                            setSelectedPremium(null);
                            setSelectedSkyId(bg.id);
                          } else {
                            setPendingBuy({
                              category: 'Sky',
                              name: `${bg.label} Sky`,
                              subtitle: 'Permanent Sky Backdrop Unlock',
                              cost: bg.cost,
                              onConfirm: () => {
                                onUnlockSky(bg.id, bg.cost);
                                setSelectedPremium(null);
                                setSelectedSkyId(bg.id);
                              },
                              onTryAd: rewardedAdsEnabled
                                ? () => onTrySkyAd(bg.id)
                                : undefined,
                            });
                          }
                        }}
                        className="flex flex-col items-center text-center"
                      >
                        <div className={`h-16 w-full ${bg.cssClass}`} />
                        <span className="py-1.5 font-display text-sm font-extrabold text-[#4A1C88]">
                          {bg.label}
                        </span>
                      </button>

                      <div className="mt-auto flex items-center gap-1 px-2 pb-2">
                        {available ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedPremium(null);
                              setSelectedSkyId(bg.id);
                            }}
                            className={`flex h-7 w-full items-center justify-center rounded-full font-display text-[11px] font-extrabold ${
                              selected
                                ? 'bg-[#FFE033] text-[#5C2800]'
                                : 'bg-[#EEF2FF] text-[#4A1C88] hover:bg-[#E0E7FF]'
                            }`}
                          >
                            {selected
                              ? isTrial
                                ? 'Trial Active ✓'
                                : 'Equipped ✓'
                              : isTrial
                              ? 'Use Trial'
                              : 'Equip'}
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setPendingBuy({
                                  category: 'Sky',
                                  name: `${bg.label} Sky`,
                                  subtitle: 'Permanent Sky Backdrop Unlock',
                                  cost: bg.cost,
                                  onConfirm: () => {
                                    onUnlockSky(bg.id, bg.cost);
                                    setSelectedPremium(null);
                                    setSelectedSkyId(bg.id);
                                  },
                                  onTryAd: rewardedAdsEnabled
                                    ? () => onTrySkyAd(bg.id)
                                    : undefined,
                                })
                              }
                              className="flex h-7 flex-1 items-center justify-center gap-1 rounded-full bg-[#FEF3C7] px-2 font-display text-[11px] font-extrabold text-[#92400E] hover:bg-[#FDE68A]"
                            >
                              <Lock className="h-3 w-3 shrink-0" />
                              <GoldCoin size={13} />
                              <span>{bg.cost}</span>
                            </button>
                            {rewardedAdsEnabled && (
                              <button
                                type="button"
                                onClick={() => onTrySkyAd(bg.id)}
                                className="flex h-7 shrink-0 items-center justify-center gap-0.5 rounded-full bg-[#DCFCE7] px-2 font-display text-[10px] font-extrabold text-[#166534] hover:bg-[#BBF7D0]"
                              >
                                <Film className="h-3 w-3" />
                                <span>Try</span>
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Sticky Always-Visible Apply Footer */}
        <div className="flex shrink-0 justify-center border-t border-[#ECE4FA] bg-white/95 px-4 py-3 backdrop-blur-xs">
          <button
            type="button"
            onClick={() =>
              onApply({
                mascotSkin: selectedSkin,
                arrowId: selectedArrowId,
                skyId: selectedSkyId,
                premiumTheme: selectedPremium,
              })
            }
            className="btn-candy-gold h-11 w-full max-w-[240px] rounded-full font-display text-lg font-extrabold sm:h-12 sm:text-xl"
          >
            {activeSpec ? `Apply ${activeSpec.name}` : 'Apply Theme'}
          </button>
        </div>
      </div>

      {/* Purchase Confirmation Modal */}
      {pendingBuy && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#003472]/55 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Purchase"
          onClick={() => setPendingBuy(null)}
        >
          <div
            className="card-glossy animate-pop-in w-full max-w-xs overflow-hidden rounded-[28px] bg-white text-center shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-gradient-to-b from-[#FF6CC0] via-[#FF3497] to-[#E01479] px-4 py-3">
              <span className="font-display text-base font-extrabold text-white">
                Confirm Purchase
              </span>
              <button
                type="button"
                onClick={() => setPendingBuy(null)}
                aria-label="Cancel purchase"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#E01479] shadow"
              >
                <X className="h-4 w-4 stroke-[3]" />
              </button>
            </div>

            <div className="space-y-3 p-4">
              <div>
                <span className="inline-block rounded-full bg-[#F5F0FF] px-2.5 py-0.5 font-display text-[10px] font-extrabold uppercase tracking-wide text-[#6D28D9]">
                  {pendingBuy.category}
                </span>
                <h3 className="mt-1 font-display text-xl font-extrabold text-[#1E1B4B]">
                  {pendingBuy.name}
                </h3>
                {pendingBuy.subtitle && (
                  <p className="text-xs font-semibold text-[#64748B]">
                    {pendingBuy.subtitle}
                  </p>
                )}
              </div>

              {/* Price & Balance Summary */}
              <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3 text-left">
                <div className="flex items-center justify-between text-xs font-bold text-[#92400E]">
                  <span>Item Price</span>
                  <span className="inline-flex items-center gap-1 font-display font-mono-num text-sm font-extrabold text-[#78350F]">
                    <GoldCoin size={16} />
                    {pendingBuy.cost.toLocaleString()}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between border-t border-[#FDE68A]/70 pt-1.5 text-xs font-bold text-[#92400E]">
                  <span>
                    {progress.coins >= pendingBuy.cost
                      ? 'Balance After Buy'
                      : 'Your Balance'}
                  </span>
                  <span
                    className={`font-display font-mono-num text-sm font-extrabold ${
                      progress.coins >= pendingBuy.cost
                        ? 'text-emerald-700'
                        : 'text-rose-600'
                    }`}
                  >
                    {progress.coins >= pendingBuy.cost
                      ? (progress.coins - pendingBuy.cost).toLocaleString()
                      : progress.coins.toLocaleString()}
                  </span>
                </div>
              </div>

              {progress.coins < pendingBuy.cost && (
                <p className="text-xs font-bold text-rose-600">
                  You need{' '}
                  {(pendingBuy.cost - progress.coins).toLocaleString()} more
                  coins to buy this item.
                </p>
              )}

              {/* Primary Buttons: Cancel vs Confirm Buy / Get Coins */}
              <div className="grid grid-cols-2 gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setPendingBuy(null)}
                  className="flex h-11 items-center justify-center rounded-full border-2 border-[#E2E8F0] bg-[#F8FAFC] font-display text-sm font-extrabold text-[#475569] hover:bg-[#F1F5F9]"
                >
                  Cancel
                </button>
                {progress.coins >= pendingBuy.cost ? (
                  <button
                    type="button"
                    onClick={() => {
                      const action = pendingBuy.onConfirm;
                      setPendingBuy(null);
                      action();
                    }}
                    className="btn-candy-gold flex h-11 items-center justify-center gap-1.5 rounded-full font-display text-sm font-extrabold"
                  >
                    <GoldCoin size={16} />
                    <span>Confirm Buy</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setPendingBuy(null);
                      onOpenRewards();
                    }}
                    className="btn-candy-green flex h-11 items-center justify-center rounded-full font-display text-sm font-extrabold"
                  >
                    Get Coins
                  </button>
                )}
              </div>

              {/* Optional Try Free via Ad */}
              {pendingBuy.onTryAd && (
                <button
                  type="button"
                  onClick={() => {
                    const tryAd = pendingBuy.onTryAd;
                    setPendingBuy(null);
                    tryAd?.();
                  }}
                  className="flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-[#86EFAC] bg-[#F0FDF4] font-display text-xs font-extrabold text-[#166534] hover:bg-[#DCFCE7]"
                >
                  <Film className="h-3.5 w-3.5" />
                  <span>Or Try Free (Watch Ad)</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* My Profile & Pick Your Avatar Screen (Screenshot 12)                       */
/* -------------------------------------------------------------------------- */

interface ProfileScreenProps {
  user: User | null;
  progress: SavedProgress;
  onSaveProfile: (name: string, avatarId: AvatarId) => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBack: () => void;
  onOpenRewards: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  user,
  progress,
  onSaveProfile,
  onSignIn,
  onSignOut,
  onBack,
  onOpenRewards,
}) => {
  const [name, setName] = useState(progress.playerName);
  const [avatarId, setAvatarId] = useState<AvatarId>(progress.avatarId);
  const [editingName, setEditingName] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  React.useEffect(() => {
    setName(progress.playerName);
    setAvatarId(progress.avatarId);
    setEditingName(false);
  }, [user?.uid, progress.playerName, progress.avatarId]);

  return (
    <div className="relative z-10 flex h-full w-full flex-col items-center overflow-y-auto no-scrollbar px-4 pb-6 pt-4">
      {/* Top Bar */}
      <div className="mb-2 flex w-full max-w-md items-center justify-between">
        <BackCircleButton onClick={onBack} label="Back to Home" />
        <h1 className="font-display text-2xl font-extrabold text-[#4A1C88] text-stroke-purple">
          My Profile
        </h1>
        <CoinPill coins={progress.coins} onAddCoins={onOpenRewards} />
      </div>

      {/* Large Glowing Cyan Avatar Frame with Flanking 3D Arrows (Screenshot 12) */}
      <div className="relative my-3 flex items-center justify-center">
        {/* Left purple 3D arrow */}
        <svg
          width="44"
          height="44"
          viewBox="0 0 48 48"
          className="-mr-3 -rotate-24 drop-shadow-md"
          aria-hidden="true"
        >
          <path
            d="M24 6L42 25H31V42H17V25H6L24 6Z"
            fill="#A855F7"
            stroke="#7E22CE"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>

        <div className="relative flex h-36 w-36 items-center justify-center rounded-full border-[6px] border-white bg-gradient-to-b from-[#7BFFF8] to-[#00C8FF] p-2 shadow-[0_12px_28px_rgba(0,72,150,0.28)]">
          <div className="h-full w-full overflow-hidden rounded-full border-[3px] border-white bg-white">
            <PlayerAvatarArt avatarId={avatarId} size={118} />
          </div>
          <button
            type="button"
            onClick={() => setEditingName(true)}
            aria-label="Edit profile name"
            className="absolute bottom-1 right-1 flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-white bg-gradient-to-b from-[#FF5EB0] to-[#E1127A] text-white shadow-md"
          >
            <Pencil className="h-4 w-4 stroke-[2.8]" />
          </button>
        </div>

        {/* Right aqua 3D arrow */}
        <svg
          width="44"
          height="44"
          viewBox="0 0 48 48"
          className="-ml-3 translate-y-4 rotate-28 drop-shadow-md"
          aria-hidden="true"
        >
          <path
            d="M24 6L42 25H31V42H17V25H6L24 6Z"
            fill="#38E8FF"
            stroke="#0284C7"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      {/* Editable Player Name Pill */}
      <div className="mb-5 flex h-12 w-full max-w-[260px] items-center justify-between rounded-full border-[3px] border-white bg-gradient-to-b from-white to-[#EDF6FF] pl-5 pr-2 shadow-[0_6px_14px_rgba(0,68,140,0.2)]">
        {editingName ? (
          <input
            type="text"
            value={name}
            maxLength={14}
            autoFocus
            onChange={(e) => setName(e.target.value)}
            onBlur={() => setEditingName(false)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setEditingName(false);
            }}
            className="w-full bg-transparent font-display text-xl font-bold text-[#4A1C88] outline-none"
          />
        ) : (
          <span className="truncate font-display text-xl font-bold text-[#4A1C88]">
            {name.trim() || 'Player'}
          </span>
        )}
        <button
          type="button"
          onClick={() => setEditingName((e) => !e)}
          aria-label="Toggle name edit"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#9B5CFF] to-[#6D28D9] text-white shadow"
        >
          <Pencil className="h-4 w-4" />
        </button>
      </div>

      {/* Pick Your Avatar Ribbon + 8-Avatar Card */}
      <div className="relative w-full max-w-md pt-5">
        <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2">
          <PinkRibbon title="Pick Your Avatar" compact />
        </div>

        <div className="card-glossy rounded-[32px] px-4 pb-5 pt-10">
          <div className="grid grid-cols-4 gap-3">
            {AVATAR_LIST.map((item) => {
              const selected = avatarId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAvatarId(item.id)}
                  className={`relative aspect-square rounded-full p-1 transition-transform hover:scale-105 ${
                    selected
                      ? 'bg-gradient-to-b from-[#FFE600] to-[#FF9900] shadow-md'
                      : 'bg-white shadow-sm'
                  }`}
                  aria-label={`Select ${item.label} avatar`}
                >
                  <div className="h-full w-full overflow-hidden rounded-full border-2 border-white">
                    <PlayerAvatarArt avatarId={item.id} size={76} className="h-full w-full" />
                  </div>
                  {selected && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#16C65B] text-white shadow">
                      <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-center gap-3 text-xs font-bold text-[#7C3AED]">
            <span className="h-0.5 w-14 rounded-full bg-[#D8C7FF]" />
            <span>Make it yours</span>
            <span className="h-0.5 w-14 rounded-full bg-[#D8C7FF]" />
          </div>
        </div>
      </div>

      {/* Save Profile Gold Button */}
      <button
        type="button"
        onClick={() => onSaveProfile(name.trim() || 'Player', avatarId)}
        className="btn-candy-gold mt-4 h-13 w-full max-w-[280px] rounded-full font-display text-xl font-extrabold"
      >
        Save Profile
      </button>

      {/* Cloud Account Authentication Card */}
      <div className="card-glossy mt-4 flex w-full max-w-md items-center justify-between gap-3 rounded-3xl px-4 py-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EFF6FF] text-[#0284C7]">
            <Cloud className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold text-[#1E1B4B]">
              {user ? 'Google Cloud Sync Active' : 'Guest Mode (Local Save)'}
            </p>
            <p className="truncate text-xs font-semibold text-[#64748B]">
              {user
                ? user.email || 'Signed in'
                : 'Sign in to sync levels & join Leaderboard'}
            </p>
          </div>
        </div>

        {user ? (
          <button
            type="button"
            disabled={authBusy}
            onClick={async () => {
              setAuthBusy(true);
              try {
                await onSignOut();
              } finally {
                setAuthBusy(false);
              }
            }}
            className="btn-candy-sky inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 font-display text-xs font-extrabold whitespace-nowrap"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign Out</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={authBusy}
            onClick={async () => {
              setAuthBusy(true);
              try {
                await onSignIn();
              } finally {
                setAuthBusy(false);
              }
            }}
            className="btn-candy-green inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 font-display text-xs font-extrabold whitespace-nowrap"
          >
            <LogIn className="h-4 w-4" />
            <span>{authBusy ? '...' : 'Google Login'}</span>
          </button>
        )}
      </div>
    </div>
  );
};
