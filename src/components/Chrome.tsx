import React from 'react';
import { ArrowLeft, Pause, Plus, Settings, X } from 'lucide-react';
import { GoldCoin } from './GameArt';

/* -------------------------------------------------------------------------- */
/* Curved Glossy Magenta Ribbon Header (Matches ALL Behance Modals & Screens) */
/* -------------------------------------------------------------------------- */

export const PinkRibbon: React.FC<{
  title: string;
  withStars?: boolean;
  withTails?: boolean;
  compact?: boolean;
  className?: string;
}> = ({ title, withStars = false, withTails = false, compact = false, className = '' }) => (
  <div className={`relative inline-flex items-center justify-center ${className}`}>
    {withTails && (
      <>
        <div
          className="absolute -left-5 bottom-0.5 h-9 w-8 rounded-l-xl bg-gradient-to-b from-[#FF3B9A] to-[#C80F6A] shadow-md"
          style={{ transform: 'rotate(-14deg)' }}
          aria-hidden="true"
        />
        <div
          className="absolute -right-5 bottom-0.5 h-9 w-8 rounded-r-xl bg-gradient-to-b from-[#FF3B9A] to-[#C80F6A] shadow-md"
          style={{ transform: 'rotate(14deg)' }}
          aria-hidden="true"
        />
      </>
    )}
    <div
      className={`relative z-10 flex items-center justify-center gap-3 rounded-full border-[3px] border-[#FF8AD0] bg-gradient-to-b from-[#FF6BC0] via-[#FF2E93] to-[#DA0D74] shadow-[inset_0_4px_3px_rgba(255,255,255,0.6),0_5px_0_#B50A60,0_10px_18px_rgba(0,68,140,0.28)] ${
        compact ? 'px-7 py-2' : 'px-10 py-2.5'
      }`}
    >
      {withStars && (
        <span className="text-lg leading-none text-[#FFE600] drop-shadow" aria-hidden="true">
          ★
        </span>
      )}
      <span
        className={`font-display font-bold tracking-wide text-white text-stroke-pink whitespace-nowrap ${
          compact ? 'text-xl sm:text-2xl' : 'text-2xl sm:text-3xl'
        }`}
      >
        {title}
      </span>
      {withStars && (
        <span className="text-lg leading-none text-[#FFE600] drop-shadow" aria-hidden="true">
          ★
        </span>
      )}
    </div>
  </div>
);

/* -------------------------------------------------------------------------- */
/* Glossy Circular Nav Buttons                                                */
/* -------------------------------------------------------------------------- */

export const BackCircleButton: React.FC<{ onClick: () => void; label?: string }> = ({
  onClick,
  label = 'Go back',
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    className="btn-circle-glossy inline-flex h-11 w-11 items-center justify-center rounded-full text-[#7C3AED] hover:scale-105"
  >
    <ArrowLeft className="h-6 w-6 stroke-[3]" />
  </button>
);

export const CloseCircleButton: React.FC<{
  onClick: () => void;
  className?: string;
}> = ({ onClick, className = '' }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Close"
    className={`btn-circle-glossy inline-flex h-11 w-11 items-center justify-center rounded-full text-[#7C3AED] hover:scale-105 ${className}`}
  >
    <X className="h-6 w-6 stroke-[3.2]" />
  </button>
);

export const PauseCircleButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Pause"
    className="btn-circle-glossy inline-flex h-11 w-11 items-center justify-center rounded-full text-[#1565C0] hover:scale-105"
  >
    <Pause className="h-5 w-5 fill-current" />
  </button>
);

export const SettingsCircleButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label="Settings"
    className="btn-circle-glossy inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#0284C7] hover:scale-105 sm:h-11 sm:w-11"
  >
    <Settings className="h-5 w-5 stroke-[2.5] sm:h-6 sm:w-6" />
  </button>
);

/* -------------------------------------------------------------------------- */
/* Coin Counter Capsule (+ Green Add Button -> Rewards Modal)                 */
/* -------------------------------------------------------------------------- */

export const CoinPill: React.FC<{ coins: number; onAddCoins: () => void }> = ({
  coins,
  onAddCoins,
}) => (
  <button
    type="button"
    onClick={onAddCoins}
    aria-label={`${coins} coins. Tap to earn bonus coins`}
    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border-2 border-white bg-gradient-to-b from-white to-[#EAF4FF] pl-1 pr-1 shadow-[0_4px_0_rgba(12,118,200,0.22),0_6px_14px_rgba(0,68,140,0.18)] transition-transform hover:scale-[1.03] active:scale-[0.98] sm:h-10 sm:gap-2 sm:pl-1.5 sm:pr-1.5"
  >
    <GoldCoin size={22} className="shrink-0 sm:h-[26px] sm:w-[26px]" />
    <span className="font-display font-mono-num min-w-[34px] text-center text-sm font-bold text-[#3B1872] sm:min-w-[44px] sm:text-base">
      {coins.toLocaleString()}
    </span>
    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#45F59A] to-[#00B85C] text-white shadow-[inset_0_2px_1px_rgba(255,255,255,0.6),0_2px_0_#008A44] sm:h-7 sm:w-7">
      <Plus className="h-3.5 w-3.5 stroke-[3.5] sm:h-4 sm:w-4" />
    </span>
  </button>
);

/* -------------------------------------------------------------------------- */
/* Glossy Green/Grey Candy Toggle Switch (Settings & Paused Modals)           */
/* -------------------------------------------------------------------------- */

export const CandyToggle: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className={`relative inline-flex h-9 w-16 shrink-0 items-center rounded-full border-2 p-1 transition-colors duration-150 ${
      checked
        ? 'border-[#009E4E] bg-gradient-to-b from-[#49F69E] to-[#00C464] shadow-[inset_0_3px_2px_rgba(255,255,255,0.5)]'
        : 'border-[#64748B] bg-gradient-to-b from-[#94A3B8] to-[#64748B] shadow-[inset_0_2px_3px_rgba(0,0,0,0.2)]'
    }`}
  >
    <span
      className={`h-6 w-6 rounded-full bg-gradient-to-b from-white to-[#E2ECFA] shadow-[0_2px_4px_rgba(0,0,0,0.25)] transition-transform duration-150 ${
        checked ? 'translate-x-7' : 'translate-x-0'
      }`}
    />
  </button>
);
