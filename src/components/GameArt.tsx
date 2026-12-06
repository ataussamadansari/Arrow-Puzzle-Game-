import React from 'react';
import { AvatarId, MascotSkinId } from '../game/types';

/* -------------------------------------------------------------------------- */
/* Floating Translucent Arrows Sky Backdrop                                   */
/* -------------------------------------------------------------------------- */

export const FloatingArrowsBackdrop: React.FC = () => (
  <div
    className="pointer-events-none fixed inset-0 overflow-hidden"
    aria-hidden="true"
  >
    {/* Subtle glowing horizon halo */}
    <div
      className="absolute left-1/2 top-[42%] h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-45"
      style={{
        background:
          'radial-gradient(circle, rgba(255,255,255,0.52) 0%, rgba(120,235,255,0.18) 55%, transparent 72%)',
      }}
    />

    {[
      { top: '6%', left: '8%', rot: -32, size: 78, op: 0.14 },
      { top: '12%', right: '10%', rot: 28, size: 68, op: 0.13 },
      { top: '44%', left: '4%', rot: -20, size: 62, op: 0.16 },
      { top: '48%', right: '5%', rot: 22, size: 64, op: 0.15 },
      { bottom: '6%', left: '7%', rot: -28, size: 74, op: 0.16 },
      { bottom: '10%', right: '8%', rot: 34, size: 70, op: 0.14 },
    ].map((item, idx) => (
      <svg
        key={idx}
        width={item.size}
        height={item.size}
        viewBox="0 0 64 64"
        fill="none"
        style={{
          position: 'absolute',
          top: item.top,
          bottom: item.bottom,
          left: item.left,
          right: item.right,
          opacity: item.op,
          transform: `rotate(${item.rot}deg)`,
        }}
      >
        <path
          d="M32 6L56 32H42V56H22V32H8L32 6Z"
          fill="#FFFFFF"
          stroke="#FFFFFF"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </svg>
    ))}
  </div>
);

/* -------------------------------------------------------------------------- */
/* Glossy Star & Glossy Heart                                                 */
/* -------------------------------------------------------------------------- */

export const GlossyStar: React.FC<{
  filled?: boolean;
  size?: number;
  className?: string;
}> = ({ filled = true, size = 28, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 40 40"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="starGoldGrad" x1="20" y1="3" x2="20" y2="37" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF56B" />
        <stop offset="55%" stopColor="#FFC700" />
        <stop offset="100%" stopColor="#F58700" />
      </linearGradient>
      <linearGradient id="starGreyGrad" x1="20" y1="3" x2="20" y2="37" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#E6EDF5" />
        <stop offset="100%" stopColor="#B8C5D6" />
      </linearGradient>
    </defs>
    <path
      d="M20 3.8L24.8 13.5L35.5 15.1L27.7 22.6L29.6 33.2L20 28.2L10.4 33.2L12.3 22.6L4.5 15.1L15.2 13.5L20 3.8Z"
      fill={filled ? 'url(#starGoldGrad)' : 'url(#starGreyGrad)'}
      stroke={filled ? '#E57A00' : '#9AA9BE'}
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
    {filled && (
      <path
        d="M20 7.4L23.2 13.8L16.8 14.8L20 7.4Z"
        fill="#FFFFFF"
        opacity="0.55"
      />
    )}
  </svg>
);

export const GlossyHeart: React.FC<{
  filled?: boolean;
  size?: number;
  className?: string;
}> = ({ filled = true, size = 30, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 44"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="heartPinkGrad" x1="24" y1="4" x2="24" y2="41" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FF88CA" />
        <stop offset="45%" stopColor="#FF2E8C" />
        <stop offset="100%" stopColor="#D60B68" />
      </linearGradient>
      <linearGradient id="heartEmptyGrad" x1="24" y1="4" x2="24" y2="41" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#E5E9F0" />
      </linearGradient>
    </defs>
    <path
      d="M24 39.5C24 39.5 6 28.2 6 15.4C6 9.3 10.6 4.5 16.4 4.5C19.8 4.5 22.6 6.2 24 8.8C25.4 6.2 28.2 4.5 31.6 4.5C37.4 4.5 42 9.3 42 15.4C42 28.2 24 39.5 24 39.5Z"
      fill={filled ? 'url(#heartPinkGrad)' : 'url(#heartEmptyGrad)'}
      stroke="#FF2E8C"
      strokeWidth="3.2"
      strokeLinejoin="round"
    />
    <ellipse
      cx="16"
      cy="13"
      rx="4.2"
      ry="2.5"
      transform="rotate(-25 16 13)"
      fill="#FFFFFF"
      opacity={filled ? '0.62' : '0.85'}
    />
  </svg>
);

/* -------------------------------------------------------------------------- */
/* Gold Coin, Coin Stacks, Treasure Chest, Gift Box                           */
/* -------------------------------------------------------------------------- */

export const GoldCoin: React.FC<{ size?: number; className?: string }> = ({
  size = 26,
  className = '',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 36 36"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="coinGrad" x1="18" y1="2" x2="18" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#FFF56B" />
        <stop offset="55%" stopColor="#FFC400" />
        <stop offset="100%" stopColor="#E67E00" />
      </linearGradient>
    </defs>
    <circle cx="18" cy="18" r="15.5" fill="url(#coinGrad)" stroke="#D97200" strokeWidth="2.2" />
    <circle cx="18" cy="18" r="11.2" fill="none" stroke="#FFF28A" strokeWidth="1.6" />
    <path
      d="M18 9.2L20.4 14.3L26 15.1L22 19L23 24.5L18 21.8L13 24.5L14 19L10 15.1L15.6 14.3L18 9.2Z"
      fill="#FFF59D"
      stroke="#D97200"
      strokeWidth="1.2"
      strokeLinejoin="round"
    />
  </svg>
);

export const CoinStackArt: React.FC<{ count: number; size?: number }> = ({
  count,
  size = 56,
}) => {
  if (count <= 1) {
    return <GoldCoin size={size * 0.85} />;
  }
  const stacks = Math.min(4, Math.max(2, count));
  return (
    <svg width={size} height={size * 0.82} viewBox="0 0 76 62" fill="none" aria-hidden="true">
      {/* Back stack */}
      {stacks >= 3 && (
        <g transform="translate(22, 2)">
          <ellipse cx="18" cy="36" rx="14" ry="7" fill="#E68200" />
          <ellipse cx="18" cy="32" rx="14" ry="7" fill="#FFC700" stroke="#D97200" strokeWidth="1.5" />
          <ellipse cx="18" cy="24" rx="14" ry="7" fill="#FFC700" stroke="#D97200" strokeWidth="1.5" />
          <ellipse cx="18" cy="16" rx="14" ry="7" fill="#FFE64D" stroke="#D97200" strokeWidth="1.5" />
        </g>
      )}
      {/* Right stack */}
      <g transform="translate(34, 14)">
        <ellipse cx="18" cy="34" rx="14" ry="7" fill="#E68200" />
        <ellipse cx="18" cy="30" rx="14" ry="7" fill="#FFC700" stroke="#D97200" strokeWidth="1.5" />
        <ellipse cx="18" cy="22" rx="14" ry="7" fill="#FFE64D" stroke="#D97200" strokeWidth="1.5" />
      </g>
      {/* Front tilted coin */}
      <g transform="translate(8, 22) rotate(-14 16 16)">
        <circle cx="16" cy="16" r="13.5" fill="#FFD400" stroke="#D97200" strokeWidth="2" />
        <circle cx="16" cy="16" r="9.5" fill="none" stroke="#FFF69C" strokeWidth="1.4" />
        <path
          d="M16 9L18 13.2L22.6 13.8L19.2 17L20 21.5L16 19.3L12 21.5L12.8 17L9.4 13.8L14 13.2L16 9Z"
          fill="#FFF8B0"
        />
      </g>
      {stacks >= 4 && (
        <g transform="translate(34, 34)">
          <circle cx="12" cy="12" r="10.5" fill="#FFD92E" stroke="#D97200" strokeWidth="1.8" />
        </g>
      )}
    </svg>
  );
};

export const TreasureChestArt: React.FC<{ size?: number }> = ({ size = 60 }) => (
  <svg width={size} height={size * 0.85} viewBox="0 0 84 72" fill="none" aria-hidden="true">
    {/* Shadow */}
    <ellipse cx="42" cy="64" rx="34" ry="6" fill="rgba(180, 90, 0, 0.22)" />
    {/* Lower box */}
    <rect x="12" y="30" width="60" height="32" rx="7" fill="#FF2E8C" stroke="#D97200" strokeWidth="3.5" />
    {/* Rounded lid */}
    <path
      d="M10 31C10 17 20 10 42 10C64 10 74 17 74 31H10Z"
      fill="#FF52A8"
      stroke="#D97200"
      strokeWidth="3.5"
    />
    {/* Gold trims */}
    <rect x="10" y="28" width="64" height="7" rx="3" fill="#FFD400" stroke="#D97200" strokeWidth="2.2" />
    <rect x="20" y="11" width="8" height="51" rx="2" fill="#FFD400" stroke="#D97200" strokeWidth="2" />
    <rect x="56" y="11" width="8" height="51" rx="2" fill="#FFD400" stroke="#D97200" strokeWidth="2" />
    {/* Center star clasp */}
    <path
      d="M42 21L45.4 28L53 29.1L47.5 34.4L48.8 42L42 38.4L35.2 42L36.5 34.4L31 29.1L38.6 28L42 21Z"
      fill="#FFF24A"
      stroke="#C96400"
      strokeWidth="2.2"
      strokeLinejoin="round"
    />
  </svg>
);

export const GiftBoxArt: React.FC<{ size?: number }> = ({ size = 34 }) => (
  <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
    <rect x="6" y="16" width="32" height="23" rx="5" fill="#FF3B9A" stroke="#D10E70" strokeWidth="2" />
    <rect x="4" y="11" width="36" height="8" rx="3.5" fill="#FF66B3" stroke="#D10E70" strokeWidth="2" />
    <rect x="19" y="11" width="6" height="28" fill="#FFE033" />
    <path d="M22 11C18 4 10 5 12 10C13.5 13 20 12 22 11Z" fill="#FFE033" stroke="#D97706" strokeWidth="1.5" />
    <path d="M22 11C26 4 34 5 32 10C30.5 13 24 12 22 11Z" fill="#FFE033" stroke="#D97706" strokeWidth="1.5" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/* Cute Glossy Arrow Mascot (All 6 Skins + Poses)                             */
/* -------------------------------------------------------------------------- */

const SKIN_COLORS: Record<
  MascotSkinId,
  { top: string; mid: string; bot: string; stroke: string; shoe: string }
> = {
  cyan: {
    top: '#7BFFF8',
    mid: '#15EAE0',
    bot: '#00B8D4',
    stroke: '#0097B2',
    shoe: '#FF389C',
  },
  cool_lime: {
    top: '#B5FF7D',
    mid: '#4FE35E',
    bot: '#18B34A',
    stroke: '#0E8F38',
    shoe: '#22C55E',
  },
  star_purple: {
    top: '#DFB6FF',
    mid: '#AD6BFF',
    bot: '#7C3AED',
    stroke: '#5B21B6',
    shoe: '#FF3E9D',
  },
  rainbow: {
    top: '#FFE94A',
    mid: '#38E8C6',
    bot: '#9C5CFF',
    stroke: '#6D28D9',
    shoe: '#D946EF',
  },
  heart_pink: {
    top: '#FFB3DC',
    mid: '#FF6BB8',
    bot: '#EC2A8B',
    stroke: '#BE185D',
    shoe: '#FF4F9E',
  },
  golden: {
    top: '#FFF78A',
    mid: '#FFD000',
    bot: '#E68A00',
    stroke: '#B45309',
    shoe: '#D97706',
  },
};

export const ArrowMascot: React.FC<{
  skin?: MascotSkinId;
  pose?: 'standing' | 'leaping' | 'celebrating' | 'coins' | 'star';
  size?: number;
  locked?: boolean;
  className?: string;
}> = ({
  skin = 'cyan',
  pose = 'standing',
  size = 136,
  locked = false,
  className = '',
}) => {
  const c = SKIN_COLORS[skin] ?? SKIN_COLORS.cyan;
  const gradId = `mascotGrad_${skin}_${pose}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 180"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="90" y1="22" x2="90" y2="146" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.top} />
          <stop offset="52%" stopColor={c.mid} />
          <stop offset="100%" stopColor={c.bot} />
        </linearGradient>
      </defs>

      {/* Soft floor shadow */}
      <ellipse cx="90" cy="164" rx="46" ry="8" fill="rgba(0, 74, 150, 0.16)" />

      {/* Arms */}
      {pose === 'celebrating' ? (
        <>
          <path d="M52 94C36 86 28 72 30 62" stroke={c.bot} strokeWidth="14" strokeLinecap="round" />
          <circle cx="29" cy="59" r="12" fill="#FFFFFF" stroke="#D1E4F8" strokeWidth="2.5" />
          <path d="M128 94C144 86 152 72 150 62" stroke={c.bot} strokeWidth="14" strokeLinecap="round" />
          <circle cx="151" cy="59" r="12" fill="#FFFFFF" stroke="#D1E4F8" strokeWidth="2.5" />
        </>
      ) : pose === 'star' ? (
        <>
          <path d="M52 102C34 108 26 102 22 96" stroke={c.bot} strokeWidth="13" strokeLinecap="round" />
          <circle cx="22" cy="96" r="11" fill="#FFFFFF" stroke="#D1E4F8" strokeWidth="2.5" />
          <path d="M128 98C144 90 150 78 150 68" stroke={c.bot} strokeWidth="13" strokeLinecap="round" />
          <circle cx="150" cy="68" r="11" fill="#FFFFFF" stroke="#D1E4F8" strokeWidth="2.5" />
        </>
      ) : (
        <>
          <path d="M50 102C36 106 30 100 28 92" stroke={c.bot} strokeWidth="13" strokeLinecap="round" />
          <circle cx="27" cy="90" r="10.5" fill="#FFFFFF" stroke="#D1E4F8" strokeWidth="2.5" />
          <path d="M130 102C144 106 150 100 152 92" stroke={c.bot} strokeWidth="13" strokeLinecap="round" />
          <circle cx="153" cy="90" r="10.5" fill="#FFFFFF" stroke="#D1E4F8" strokeWidth="2.5" />
        </>
      )}

      {/* Legs & Sneakers */}
      {pose === 'celebrating' ? (
        <>
          <path d="M74 128L64 146" stroke={c.bot} strokeWidth="13" strokeLinecap="round" />
          <ellipse cx="58" cy="150" rx="16" ry="11" transform="rotate(-18 58 150)" fill={c.shoe} stroke="#FFFFFF" strokeWidth="3" />
          <path d="M108 128L120 148" stroke={c.bot} strokeWidth="13" strokeLinecap="round" />
          <ellipse cx="126" cy="152" rx="16" ry="10" transform="rotate(15 126 152)" fill={c.shoe} stroke="#FFFFFF" strokeWidth="3" />
        </>
      ) : (
        <>
          <path d="M74 128V150" stroke={c.bot} strokeWidth="13" strokeLinecap="round" />
          <ellipse cx="70" cy="155" rx="16" ry="9.5" fill={c.shoe} stroke="#FFFFFF" strokeWidth="3" />
          <path d="M106 128V150" stroke={c.bot} strokeWidth="13" strokeLinecap="round" />
          <ellipse cx="110" cy="155" rx="16" ry="9.5" fill={c.shoe} stroke="#FFFFFF" strokeWidth="3" />
        </>
      )}

      {/* Plump Glossy Arrow Body */}
      <g transform={pose === 'leaping' ? 'rotate(18 90 90)' : undefined}>
        <path
          d="M90 20C96 20 101 23 105 29L144 82C149 89 145 99 136 100L118 102V124C118 134 109 141 99 137L90 132L81 137C71 141 62 134 62 124V102L44 100C35 99 31 89 36 82L75 29C79 23 84 20 90 20Z"
          fill={`url(#${gradId})`}
          stroke={c.stroke}
          strokeWidth="4"
          strokeLinejoin="round"
        />

        {/* Specular candy shine */}
        <path
          d="M84 32L53 76C50 80 54 84 58 81L88 41C91 37 87 29 84 32Z"
          fill="#FFFFFF"
          opacity="0.45"
        />

        {/* Face */}
        {locked ? (
          <g transform="translate(72, 68)">
            <rect x="4" y="16" width="28" height="24" rx="6" fill="#4A2A00" />
            <path d="M10 16V10C10 5.5 13.5 2 18 2C22.5 2 26 5.5 26 10V16" stroke="#4A2A00" strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="18" cy="27" r="3.5" fill="#FFE64D" />
          </g>
        ) : (
          <>
            {/* Eyes */}
            {skin === 'cool_lime' ? (
              <g>
                <rect x="61" y="69" width="24" height="17" rx="7" fill="#18202C" />
                <rect x="95" y="69" width="24" height="17" rx="7" fill="#18202C" />
                <line x1="85" y1="75" x2="95" y2="75" stroke="#18202C" strokeWidth="4" />
                <line x1="66" y1="74" x2="73" y2="74" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
                <line x1="100" y1="74" x2="107" y2="74" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" opacity="0.6" />
              </g>
            ) : skin === 'heart_pink' ? (
              <g>
                <path d="M74 87C74 87 63 80 63 73C63 69 66 67 69 67C71.5 67 73 68.5 74 70C75 68.5 76.5 67 79 67C82 67 85 69 85 73C85 80 74 87 74 87Z" fill="#E11D48" />
                <path d="M106 87C106 87 95 80 95 73C95 69 98 67 101 67C103.5 67 105 68.5 106 70C107 68.5 108.5 67 111 67C114 67 117 69 117 73C117 80 106 87 106 87Z" fill="#E11D48" />
              </g>
            ) : pose === 'celebrating' || pose === 'coins' || skin === 'rainbow' ? (
              <g>
                <path d="M66 80C68 72 78 72 80 80" stroke="#18183A" strokeWidth="5" strokeLinecap="round" />
                <path d="M100 80C102 72 112 72 114 80" stroke="#18183A" strokeWidth="5" strokeLinecap="round" />
              </g>
            ) : (
              <g>
                <ellipse cx="74" cy="79" rx="8.5" ry="10.5" fill="#18183A" />
                <circle cx="77" cy="75" r="3.4" fill="#FFFFFF" />
                <circle cx="71" cy="83" r="1.6" fill="#FFFFFF" />
                <ellipse cx="106" cy="79" rx="8.5" ry="10.5" fill="#18183A" />
                <circle cx="109" cy="75" r="3.4" fill="#FFFFFF" />
                <circle cx="103" cy="83" r="1.6" fill="#FFFFFF" />
                {skin === 'star_purple' && (
                  <path
                    d="M66 66L69 72L75 73L70.5 77L71.8 83L66 80L60.2 83L61.5 77L57 73L63 72L66 66Z"
                    fill="#FFE600"
                    stroke="#D97706"
                    strokeWidth="1.5"
                  />
                )}
              </g>
            )}

            {/* Rosy Cheeks */}
            <ellipse cx="60" cy="91" rx="7" ry="4" fill="#FF6BA9" opacity="0.65" />
            <ellipse cx="120" cy="91" rx="7" ry="4" fill="#FF6BA9" opacity="0.65" />

            {/* Happy Open Smile */}
            <path d="M79 92C81 107 99 107 101 92H79Z" fill="#4A0A2A" />
            <path d="M84 100C87 96 93 96 96 100C93 103 87 103 84 100Z" fill="#FF4B7D" />
          </>
        )}
      </g>

      {/* Extra prop for Star Pose (Rate Us!) */}
      {pose === 'star' && (
        <g transform="translate(130, 32)">
          <path
            d="M22 2L27.5 13.5L40 15.2L31 24L33.2 36.5L22 30.5L10.8 36.5L13 24L4 15.2L16.5 13.5L22 2Z"
            fill="#FFD400"
            stroke="#E57A00"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Extra prop for Coins Pose (Rewards!) */}
      {pose === 'coins' && (
        <g transform="translate(88, 92)">
          <ellipse cx="32" cy="48" rx="22" ry="10" fill="#E68200" />
          <ellipse cx="32" cy="42" rx="22" ry="10" fill="#FFC700" stroke="#D97200" strokeWidth="2" />
          <ellipse cx="32" cy="32" rx="22" ry="10" fill="#FFD400" stroke="#D97200" strokeWidth="2" />
          <ellipse cx="32" cy="22" rx="22" ry="10" fill="#FFE95C" stroke="#D97200" strokeWidth="2" />
        </g>
      )}
    </svg>
  );
};

/* -------------------------------------------------------------------------- */
/* Home Hero Isometric Tiles Under Leaping Mascot (Screenshot 6)              */
/* -------------------------------------------------------------------------- */

export const HomeHeroCenterpiece: React.FC<{ skin: MascotSkinId }> = ({ skin }) => (
  <div className="relative flex h-[168px] w-[220px] shrink-0 items-center justify-center sm:h-[206px] sm:w-[258px]">
    {/* Isometric 4-tile white puzzle platform */}
    <svg
      width="210"
      height="108"
      viewBox="0 0 240 128"
      fill="none"
      className="absolute bottom-0 sm:h-[120px] sm:w-[230px]"
      aria-hidden="true"
    >
      {/* Shadow */}
      <ellipse cx="120" cy="96" rx="98" ry="28" fill="rgba(0, 74, 153, 0.22)" />

      {/* Top tile */}
      <g transform="translate(72, 14)">
        <path d="M48 6L92 26L48 46L4 26L48 6Z" fill="#FFFFFF" stroke="#D7E6F5" strokeWidth="2" />
        <path d="M4 26V36L48 56V46L4 26Z" fill="#D9E7F4" />
        <path d="M92 26V36L48 56V46L92 26Z" fill="#C4D8EC" />
      </g>
      {/* Left tile */}
      <g transform="translate(24, 38)">
        <path d="M48 6L92 26L48 46L4 26L48 6Z" fill="#FFFFFF" stroke="#D7E6F5" strokeWidth="2" />
        <path d="M4 26V38L48 58V46L4 26Z" fill="#D9E7F4" />
        <path d="M92 26V38L48 58V46L92 26Z" fill="#C4D8EC" />
        <path d="M40 31L58 22M58 22L47 21M58 22L56 30" stroke="#2CA6FF" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* Right tile */}
      <g transform="translate(120, 38)">
        <path d="M48 6L92 26L48 46L4 26L48 6Z" fill="#FFFFFF" stroke="#D7E6F5" strokeWidth="2" />
        <path d="M4 26V38L48 58V46L4 26Z" fill="#D9E7F4" />
        <path d="M92 26V38L48 58V46L92 26Z" fill="#C4D8EC" />
        <path d="M36 28L56 20M56 20L45 19M56 20L53 28" stroke="#2CA6FF" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      {/* Front bottom tile */}
      <g transform="translate(72, 62)">
        <path d="M48 6L92 26L48 46L4 26L48 6Z" fill="#FFFFFF" stroke="#D7E6F5" strokeWidth="2" />
        <path d="M4 26V38L48 58V46L4 26Z" fill="#DCEAF6" />
        <path d="M92 26V38L48 58V46L92 26Z" fill="#C0D6EB" />
        <path d="M38 22L58 31M58 31L54 22M58 31L46 32" stroke="#2CA6FF" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>

    {/* Leaping Arrow Mascot perched dynamically above tiles */}
    <ArrowMascot
      skin={skin}
      pose="leaping"
      size={156}
      className="animate-float-gentle relative -top-6 drop-shadow-[0_12px_16px_rgba(0,78,160,0.28)]"
    />
  </div>
);

/* -------------------------------------------------------------------------- */
/* Select Mode Previews (Screenshot 8: Arrow Out & Bird Escape)               */
/* -------------------------------------------------------------------------- */

export const ArrowOutPreviewArt: React.FC = () => (
  <svg width="168" height="132" viewBox="0 0 180 144" fill="none" aria-hidden="true">
    <rect x="6" y="4" width="168" height="136" rx="18" fill="#FFFFFF" stroke="#E5EEFC" strokeWidth="2.5" />
    {/* Dotted grid */}
    {Array.from({ length: 6 }).map((_, r) =>
      Array.from({ length: 8 }).map((__, c) => (
        <circle key={`${r}-${c}`} cx={24 + c * 18.8} cy={22 + r * 20} r="2.6" fill="#DCE7FB" />
      ))
    )}
    {/* Bent purple & cyan arrows matching Screenshot 8 */}
    <path d="M42 42H74" stroke="#6B3DF5" strokeWidth="6" strokeLinecap="round" />
    <path d="M77 42L68 35V49L77 42Z" fill="#6B3DF5" />

    <path d="M78 22H116V78" stroke="#6B3DF5" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M74 22L83 15V29L74 22Z" fill="#6B3DF5" />
    <path d="M116 82L109 73H123L116 82Z" fill="#6B3DF5" />

    <path d="M98 62H80V88" stroke="#00CCF5" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M80 94L73 84H87L80 94Z" fill="#00CCF5" />

    <path d="M56 76H30V116" stroke="#6B3DF5" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M30 122L23 112H37L30 122Z" fill="#6B3DF5" />

    <path d="M134 94H152V56H134" stroke="#6B3DF5" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    <path d="M128 56L138 49V63L128 56Z" fill="#6B3DF5" />

    <path d="M70 120H136" stroke="#6B3DF5" strokeWidth="6" strokeLinecap="round" />
    <path d="M142 120L132 113V127L142 120Z" fill="#6B3DF5" />
  </svg>
);

export const BirdEscapePreviewArt: React.FC = () => (
  <svg width="210" height="122" viewBox="0 0 220 128" fill="none" aria-hidden="true">
    {/* Open Golden Birdcage on left */}
    <g transform="translate(14, 10)">
      <circle cx="42" cy="10" r="6" stroke="#FFB800" strokeWidth="4" />
      <path d="M14 48C14 26 26 16 42 16C58 16 70 26 70 48V94H14V48Z" stroke="#FFB800" strokeWidth="5" fill="#FFFBEB" fillOpacity="0.4" />
      <line x1="28" y1="20" x2="28" y2="94" stroke="#FFB800" strokeWidth="3.5" />
      <line x1="42" y1="16" x2="42" y2="94" stroke="#FFB800" strokeWidth="3.5" />
      <line x1="56" y1="20" x2="56" y2="94" stroke="#FFB800" strokeWidth="3.5" />
      <rect x="8" y="92" width="68" height="11" rx="5.5" fill="#FFC700" stroke="#E58900" strokeWidth="2.5" />
      {/* Swung open little cage door */}
      <rect x="68" y="48" width="18" height="34" rx="4" stroke="#FFB800" strokeWidth="4" fill="#FFFDF2" />
    </g>

    {/* Motion swooshes */}
    <path d="M100 92C112 92 120 88 128 82" stroke="#8BD8FF" strokeWidth="3" strokeLinecap="round" />
    <path d="M104 102C115 102 123 99 130 94" stroke="#B7E7FF" strokeWidth="2.5" strokeLinecap="round" />

    {/* Happy Flying Cyan Bird on right */}
    <g transform="translate(114, 16)">
      {/* Wings */}
      <ellipse cx="18" cy="44" rx="18" ry="11" transform="rotate(-32 18 44)" fill="#14DFD7" stroke="#00A6B8" strokeWidth="2.5" />
      <ellipse cx="78" cy="40" rx="18" ry="11" transform="rotate(25 78 40)" fill="#14DFD7" stroke="#00A6B8" strokeWidth="2.5" />
      {/* Feet */}
      <ellipse cx="40" cy="84" rx="6" ry="4" fill="#FF9800" />
      <ellipse cx="56" cy="84" rx="6" ry="4" fill="#FF9800" />
      {/* Plump body */}
      <circle cx="48" cy="52" r="31" fill="#21EFE6" stroke="#00A6B8" strokeWidth="3" />
      {/* Cream belly */}
      <ellipse cx="48" cy="68" rx="20" ry="12" fill="#FFF2DC" />
      {/* Top tuft */}
      <path d="M44 21C42 12 52 12 52 21" stroke="#00B8C9" strokeWidth="5" strokeLinecap="round" />
      {/* Cute eyes */}
      <circle cx="37" cy="44" r="6.5" fill="#18183A" />
      <circle cx="39" cy="41.5" r="2.4" fill="#FFFFFF" />
      <circle cx="60" cy="44" r="6.5" fill="#18183A" />
      <circle cx="62" cy="41.5" r="2.4" fill="#FFFFFF" />
      {/* Rosy cheeks */}
      <ellipse cx="28" cy="53" rx="5" ry="3" fill="#FF6BA9" opacity="0.7" />
      <ellipse cx="69" cy="53" rx="5" ry="3" fill="#FF6BA9" opacity="0.7" />
      {/* Happy open beak */}
      <path d="M43 52L54 52L48.5 62Z" fill="#FF6D24" stroke="#D94E00" strokeWidth="1.5" strokeLinejoin="round" />
    </g>
  </svg>
);

/* -------------------------------------------------------------------------- */
/* 8 Character Avatars Matching My Profile (Screenshot 12)                    */
/* -------------------------------------------------------------------------- */

export const AVATAR_LIST: { id: AvatarId; label: string; bg: string }[] = [
  { id: 'girl_teal', label: 'Maya', bg: '#7C3AED' },
  { id: 'boy_headphones', label: 'Leo', bg: '#0EA5E9' },
  { id: 'black_cat', label: 'Luna', bg: '#06B6D4' },
  { id: 'boy_purple', label: 'Kai', bg: '#FACC15' },
  { id: 'cute_robot', label: 'Volt', bg: '#22C55E' },
  { id: 'happy_fox', label: 'Foxy', bg: '#38BDF8' },
  { id: 'snow_owl', label: 'Ollie', bg: '#EC4899' },
  { id: 'astronaut', label: 'Nova', bg: '#8B5CF6' },
];

export const PlayerAvatarArt: React.FC<{
  avatarId: AvatarId;
  size?: number;
  className?: string;
}> = ({ avatarId, size = 56, className = '' }) => {
  const meta = AVATAR_LIST.find((a) => a.id === avatarId) ?? AVATAR_LIST[0];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      className={className}
      aria-label={meta.label}
    >
      <circle cx="40" cy="40" r="39" fill={meta.bg} />
      <circle cx="40" cy="40" r="36" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="2" />

      {avatarId === 'girl_teal' && (
        <g>
          <path d="M18 76C20 60 30 56 40 56C50 56 60 60 62 76" fill="#06B6D4" />
          <circle cx="40" cy="37" r="19" fill="#522B1B" />
          <circle cx="24" cy="42" r="9" fill="#522B1B" />
          <circle cx="56" cy="42" r="9" fill="#522B1B" />
          <circle cx="40" cy="40" r="15" fill="#F8C8A0" />
          <path d="M25 35C28 24 46 21 55 34C48 29 34 30 25 35Z" fill="#462214" />
          <circle cx="34" cy="40" r="2.7" fill="#2A160C" />
          <circle cx="46" cy="40" r="2.7" fill="#2A160C" />
          <path d="M35 48C38 51.5 42 51.5 45 48" stroke="#D94862" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {avatarId === 'boy_headphones' && (
        <g>
          <path d="M20 76C22 61 31 57 40 57C49 57 58 61 60 76" fill="#EF4444" />
          <path d="M21 40C21 25 29 18 40 18C51 18 59 25 59 40" stroke="#1E3A8A" strokeWidth="5" strokeLinecap="round" />
          <rect x="17" y="34" width="8" height="15" rx="4" fill="#2563EB" />
          <rect x="55" y="34" width="8" height="15" rx="4" fill="#2563EB" />
          <circle cx="40" cy="41" r="14.5" fill="#FBD1A8" />
          <path d="M26 36C27 25 41 21 53 31C48 31 35 28 26 36Z" fill="#7C3A1D" />
          <circle cx="35" cy="41" r="2.6" fill="#1E293B" />
          <circle cx="45" cy="41" r="2.6" fill="#1E293B" />
          <path d="M35 48C38 51 42 51 45 48" stroke="#C2410C" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {avatarId === 'black_cat' && (
        <g>
          <path d="M22 36L20 17L35 28Z" fill="#181824" />
          <path d="M58 36L60 17L45 28Z" fill="#181824" />
          <path d="M23 32L22 22L31 28Z" fill="#F472B6" />
          <path d="M57 32L58 22L49 28Z" fill="#F472B6" />
          <ellipse cx="40" cy="46" rx="20" ry="18" fill="#1E1E2E" />
          <circle cx="32" cy="43" r="5" fill="#84CC16" />
          <circle cx="48" cy="43" r="5" fill="#84CC16" />
          <circle cx="32" cy="43" r="2.8" fill="#0F172A" />
          <circle cx="48" cy="43" r="2.8" fill="#0F172A" />
          <circle cx="33.5" cy="41.5" r="1.2" fill="#FFFFFF" />
          <circle cx="49.5" cy="41.5" r="1.2" fill="#FFFFFF" />
          <path d="M37 50H43L40 53Z" fill="#F472B6" />
          <circle cx="40" cy="65" r="4.5" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
        </g>
      )}

      {avatarId === 'boy_purple' && (
        <g>
          <path d="M18 76C21 60 31 56 40 56C49 56 59 60 62 76" fill="#7C3AED" />
          <circle cx="40" cy="40" r="15" fill="#F7C59F" />
          <path d="M24 37C24 23 38 19 54 28C57 33 56 38 53 38C47 31 35 30 24 37Z" fill="#3B1D14" />
          <circle cx="34.5" cy="41" r="2.6" fill="#2A160C" />
          <circle cx="45.5" cy="41" r="2.6" fill="#2A160C" />
          <path d="M35 49C38 52 42 52 45 49" stroke="#C2410C" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {avatarId === 'cute_robot' && (
        <g>
          <line x1="40" y1="14" x2="40" y2="24" stroke="#F97316" strokeWidth="4" strokeLinecap="round" />
          <circle cx="40" cy="13" r="4.5" fill="#FACC15" />
          <rect x="20" y="24" width="40" height="32" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
          <rect x="25" y="30" width="30" height="18" rx="8" fill="#0F172A" />
          <circle cx="34" cy="39" r="4.5" fill="#38BDF8" />
          <circle cx="46" cy="39" r="4.5" fill="#38BDF8" />
          <rect x="26" y="57" width="28" height="18" rx="8" fill="#F97316" />
        </g>
      )}

      {avatarId === 'happy_fox' && (
        <g>
          <path d="M20 38L18 16L36 28Z" fill="#EA580C" />
          <path d="M60 38L62 16L44 28Z" fill="#EA580C" />
          <ellipse cx="40" cy="46" rx="21" ry="18" fill="#F97316" />
          <path d="M21 48C26 42 36 47 40 58C44 47 54 42 59 48C56 59 49 64 40 64C31 64 24 59 21 48Z" fill="#FFF7ED" />
          <circle cx="32" cy="41" r="3.2" fill="#1E293B" />
          <circle cx="48" cy="41" r="3.2" fill="#1E293B" />
          <circle cx="40" cy="50" r="3.5" fill="#1E293B" />
        </g>
      )}

      {avatarId === 'snow_owl' && (
        <g>
          <ellipse cx="40" cy="46" rx="22" ry="23" fill="#F8FAFC" />
          <circle cx="31" cy="40" r="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <circle cx="49" cy="40" r="8" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="2" />
          <circle cx="31" cy="40" r="4.5" fill="#F59E0B" />
          <circle cx="49" cy="40" r="4.5" fill="#F59E0B" />
          <circle cx="31" cy="40" r="2.4" fill="#0F172A" />
          <circle cx="49" cy="40" r="2.4" fill="#0F172A" />
          <path d="M36 47H44L40 54Z" fill="#F97316" />
        </g>
      )}

      {avatarId === 'astronaut' && (
        <g>
          <circle cx="40" cy="42" r="23" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="3" />
          <circle cx="40" cy="42" r="16" fill="#38BDF8" opacity="0.28" />
          <circle cx="40" cy="44" r="13" fill="#FBD1A8" />
          <path d="M28 40C30 31 44 29 52 38C45 35 35 35 28 40Z" fill="#7C3A1D" />
          <circle cx="35" cy="44" r="2.4" fill="#1E293B" />
          <circle cx="45" cy="44" r="2.4" fill="#1E293B" />
          <path d="M36 50C38 52.5 42 52.5 44 50" stroke="#C2410C" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="22" y="61" width="36" height="16" rx="8" fill="#FFFFFF" />
        </g>
      )}
    </svg>
  );
};
