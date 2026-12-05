import React from 'react';
import { GameMode } from '../game/types';
import { BackCircleButton, CoinPill, PauseCircleButton, PinkRibbon } from './Chrome';
import { ArrowOutPreviewArt, BirdEscapePreviewArt } from './GameArt';

interface ModeSelectScreenProps {
  coins: number;
  currentMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  onBack: () => void;
  onOpenRewards: () => void;
  onOpenSettings: () => void;
}

export const ModeSelectScreen: React.FC<ModeSelectScreenProps> = ({
  coins,
  currentMode,
  onSelectMode,
  onBack,
  onOpenRewards,
  onOpenSettings,
}) => {
  return (
    <div className="relative z-10 flex h-full w-full flex-col items-center overflow-y-auto no-scrollbar px-4 pb-8 pt-4">
      {/* Top Bar matching Screenshot 8 */}
      <div className="mb-3 flex w-full max-w-md items-center justify-between">
        <BackCircleButton onClick={onBack} label="Back to Home" />
        <div className="flex items-center gap-2">
          <CoinPill coins={coins} onAddCoins={onOpenRewards} />
          <PauseCircleButton onClick={onOpenSettings} />
        </div>
      </div>

      {/* Curved Magenta Ribbon: Select Mode */}
      <div className="mb-5">
        <PinkRibbon title="Select Mode" compact />
      </div>

      {/* Two Large Glossy Mode Cards (Screenshot 8) */}
      <div className="flex w-full max-w-md flex-col gap-4 sm:max-w-2xl sm:grid sm:grid-cols-2">
        {/* Card 1: Arrow Out */}
        <div
          className={`card-glossy flex flex-col items-center rounded-[30px] p-5 text-center transition-transform hover:scale-[1.01] ${
            currentMode === 'arrow_out' ? 'ring-4 ring-[#FFE600]' : ''
          }`}
        >
          <h2 className="font-display mb-2 text-2xl font-bold text-[#4A1C88]">
            Arrow Out
          </h2>
          <p className="mb-3 text-xs font-semibold text-[#64748B]">
            Classic tangled vectors · Untangle every path
          </p>
          <div className="my-1 flex h-[138px] items-center justify-center">
            <ArrowOutPreviewArt />
          </div>
          <button
            type="button"
            onClick={() => onSelectMode('arrow_out')}
            className="btn-candy-gold mt-4 h-11 w-40 rounded-full font-display text-lg font-extrabold whitespace-nowrap"
          >
            Select
          </button>
        </div>

        {/* Card 2: Bird Escape */}
        <div
          className={`card-glossy flex flex-col items-center rounded-[30px] p-5 text-center transition-transform hover:scale-[1.01] ${
            currentMode === 'bird_escape' ? 'ring-4 ring-[#FFE600]' : ''
          }`}
        >
          <h2 className="font-display mb-2 text-2xl font-bold text-[#4A1C88]">
            Bird Escape
          </h2>
          <p className="mb-3 text-xs font-semibold text-[#64748B]">
            Free every trapped bird into the open sky
          </p>
          <div className="my-1 flex h-[138px] items-center justify-center">
            <BirdEscapePreviewArt />
          </div>
          <button
            type="button"
            onClick={() => onSelectMode('bird_escape')}
            className="btn-candy-gold mt-4 h-11 w-40 rounded-full font-display text-lg font-extrabold whitespace-nowrap"
          >
            Select
          </button>
        </div>
      </div>
    </div>
  );
};
