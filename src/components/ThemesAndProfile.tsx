import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Check, ChevronLeft, Cloud, LogIn, LogOut, Pencil, X } from 'lucide-react';
import { ARROW_THEME_PALETTES } from '../game/renderer';
import {
  ArrowThemeId,
  AvatarId,
  BgThemeId,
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
/* Themes / Arrow Style Screen (Screenshot 7)                                 */
/* -------------------------------------------------------------------------- */

interface ThemesScreenProps {
  progress: SavedProgress;
  onApply: (updates: {
    mascotSkin: MascotSkinId;
    arrowTheme: ArrowThemeId;
    bgTheme: BgThemeId;
  }) => void;
  onUnlockSkin: (skin: MascotSkinId, cost: number) => void;
  onBack: () => void;
  onOpenRewards: () => void;
}

const MASCOT_SKINS: { id: MascotSkinId; label: string; cost: number }[] = [
  { id: 'cyan', label: 'Aqua', cost: 0 },
  { id: 'cool_lime', label: 'Shades', cost: 0 },
  { id: 'star_purple', label: 'Starry', cost: 0 },
  { id: 'rainbow', label: 'Rainbow', cost: 0 },
  { id: 'heart_pink', label: 'Lovely', cost: 0 },
  { id: 'golden', label: 'Golden', cost: 500 },
];

const ARROW_STYLES: { id: ArrowThemeId; label: string }[] = [
  { id: 'behance', label: 'Violet Sky' },
  { id: 'candy', label: 'Candy Pop' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'lagoon', label: 'Lagoon' },
  { id: 'ink', label: 'Studio Ink' },
];

const BG_THEMES: { id: BgThemeId; label: string; cssClass: string }[] = [
  { id: 'classic', label: 'Classic Sky', cssClass: 'sky-bg-classic' },
  { id: 'berry', label: 'Berry Pop', cssClass: 'sky-bg-berry' },
  { id: 'lagoon', label: 'Mint Lagoon', cssClass: 'sky-bg-lagoon' },
  { id: 'twilight', label: 'Twilight', cssClass: 'sky-bg-twilight' },
];

export const ThemesScreen: React.FC<ThemesScreenProps> = ({
  progress,
  onApply,
  onUnlockSkin,
  onBack,
  onOpenRewards,
}) => {
  const [tab, setTab] = useState<'mascot' | 'arrows' | 'background'>('mascot');
  const [selectedSkin, setSelectedSkin] = useState<MascotSkinId>(progress.mascotSkin);
  const [selectedArrowTheme, setSelectedArrowTheme] = useState<ArrowThemeId>(
    progress.arrowTheme
  );
  const [selectedBg, setSelectedBg] = useState<BgThemeId>(progress.bgTheme);

  const isSkinUnlocked = (id: MascotSkinId) =>
    progress.unlockedSkins.includes(id);

  return (
    <div className="relative z-10 flex h-full w-full flex-col items-center overflow-y-auto no-scrollbar px-4 pb-6 pt-4">
      {/* Top Bar */}
      <div className="flex w-full max-w-md items-center justify-between">
        <BackCircleButton onClick={onBack} label="Back" />
        <CoinPill coins={progress.coins} onAddCoins={onOpenRewards} />
      </div>

      {/* Cute Mascot Perched Directly Above Pink Header (Screenshot 7) */}
      <div className="-mb-7 z-20">
        <ArrowMascot skin={selectedSkin} pose="standing" size={126} />
      </div>

      {/* Main Glossy White Modal Panel */}
      <div className="card-glossy relative w-full max-w-md overflow-hidden rounded-[32px]">
        {/* Pink Curved Top Header */}
        <div className="flex items-center justify-between bg-gradient-to-b from-[#FF6CC0] via-[#FF3497] to-[#E01479] px-4 pb-3 pt-4 shadow-[inset_0_3px_2px_rgba(255,255,255,0.5)]">
          <button
            type="button"
            onClick={onBack}
            aria-label="Previous"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#E01479] shadow"
          >
            <ChevronLeft className="h-5 w-5 stroke-[3]" />
          </button>
          <h2 className="font-display text-2xl font-bold text-white text-stroke-pink">
            Arrow Style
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

        <div className="p-4 sm:p-5">
          {/* 3 Segmented Pill Tabs matching Screenshot 7 */}
          <div className="mb-4 grid grid-cols-3 gap-2">
            {(
              [
                { id: 'mascot', label: 'Mascot' },
                { id: 'arrows', label: 'Arrows' },
                { id: 'background', label: 'Background' },
              ] as const
            ).map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`h-9 rounded-full font-display text-sm font-bold transition-transform whitespace-nowrap ${
                    active
                      ? 'btn-candy-gold !border-2 !shadow-[0_3px_0_#D97706]'
                      : 'border-2 border-[#D4C4F8] bg-gradient-to-b from-[#F5F0FF] to-[#E5DBFF] text-[#4A1C88]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Tab 1: Mascot Skins (6 cards matching Screenshot 7!) */}
          {tab === 'mascot' && (
            <div className="grid grid-cols-3 gap-2.5">
              {MASCOT_SKINS.map((item) => {
                const unlocked = isSkinUnlocked(item.id);
                const selected = selectedSkin === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (unlocked) {
                        setSelectedSkin(item.id);
                      } else if (progress.coins >= item.cost) {
                        onUnlockSkin(item.id, item.cost);
                        setSelectedSkin(item.id);
                      } else {
                        onOpenRewards();
                      }
                    }}
                    className={`relative flex flex-col items-center overflow-hidden rounded-2xl border-[3px] bg-white pt-2 transition-transform hover:scale-[1.03] ${
                      selected
                        ? 'border-[#FFD000] shadow-[0_0_0_2px_#FF9900]'
                        : 'border-[#E6EBF5]'
                    }`}
                  >
                    {selected && (
                      <span className="absolute right-1.5 top-1.5 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF9900] text-white shadow">
                        <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                      </span>
                    )}
                    <ArrowMascot
                      skin={item.id}
                      pose="standing"
                      size={74}
                      locked={!unlocked}
                    />
                    <div
                      className={`mt-1 flex w-full items-center justify-center gap-1 py-1.5 font-display text-xs font-bold ${
                        selected
                          ? 'bg-[#FFE033] text-[#5C2800]'
                          : 'bg-[#FBEFF4] text-[#4A1C88]'
                      }`}
                    >
                      {unlocked ? (
                        <span>{item.label}</span>
                      ) : (
                        <>
                          <GoldCoin size={14} />
                          <span>{item.cost}</span>
                        </>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          {/* Tab 2: Arrow Palette Styles */}
          {tab === 'arrows' && (
            <div className="grid grid-cols-2 gap-2.5">
              {ARROW_STYLES.map((style) => {
                const selected = selectedArrowTheme === style.id;
                const colors = ARROW_THEME_PALETTES[style.id];
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => setSelectedArrowTheme(style.id)}
                    className={`relative flex flex-col items-center rounded-2xl border-[3px] bg-white p-3 transition-transform hover:scale-[1.02] ${
                      selected
                        ? 'border-[#FFD000] bg-[#FFFDF0]'
                        : 'border-[#E6EBF5]'
                    }`}
                  >
                    {selected && (
                      <span className="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF9900] text-white">
                        <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                      </span>
                    )}
                    <div className="mb-2 flex items-center gap-1.5">
                      {colors.slice(0, 4).map((hex, i) => (
                        <span
                          key={i}
                          className="h-6 w-6 rounded-full border-2 border-white shadow-sm"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                    <span className="font-display text-sm font-bold text-[#4A1C88]">
                      {style.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Tab 3: Sky Background Themes */}
          {tab === 'background' && (
            <div className="grid grid-cols-2 gap-2.5">
              {BG_THEMES.map((bg) => {
                const selected = selectedBg === bg.id;
                return (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => setSelectedBg(bg.id)}
                    className={`relative flex flex-col items-center overflow-hidden rounded-2xl border-[3px] bg-white transition-transform hover:scale-[1.02] ${
                      selected ? 'border-[#FFD000]' : 'border-[#E6EBF5]'
                    }`}
                  >
                    {selected && (
                      <span className="absolute right-2 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[#FF9900] text-white shadow">
                        <Check className="h-3.5 w-3.5 stroke-[3.5]" />
                      </span>
                    )}
                    <div className={`h-16 w-full ${bg.cssClass}`} />
                    <span className="py-2 font-display text-sm font-bold text-[#4A1C88]">
                      {bg.label}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Apply Glossy Gold Button */}
          <div className="mt-5 flex justify-center">
            <button
              type="button"
              onClick={() =>
                onApply({
                  mascotSkin: selectedSkin,
                  arrowTheme: selectedArrowTheme,
                  bgTheme: selectedBg,
                })
              }
              className="btn-candy-gold h-12 w-56 rounded-full font-display text-xl font-extrabold"
            >
              Apply
            </button>
          </div>
        </div>
      </div>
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
