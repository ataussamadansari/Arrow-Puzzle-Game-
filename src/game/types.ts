export interface Point {
  x: number;
  y: number;
}

export interface Direction {
  dx: number;
  dy: number;
}

export interface ArrowData {
  id: number;
  /** Ordered from tail (index 0) to head (index length - 1). Always length >= 2. */
  cells: Point[];
  /** Unit cardinal direction matching cells[len-1] - cells[len-2]. */
  dir: Direction;
  /** Graph-colored ink index (0..4). */
  colorIndex: number;
}

export type BoardShape =
  | 'square'
  | 'diamond'
  | 'frame'
  | 'pillars'
  | 'heart'
  | 'hourglass'
  | 'plus'
  | 'chevron'
  | 'fortress'
  | 'compass'
  | 'star'
  | 'crown'
  | 'butterfly'
  | 'shield'
  | 'skull'
  | 'spiral';

export type LevelDifficulty = 'normal' | 'hard' | 'extreme';

export type ChapterName =
  | 'First Vectors'
  | 'Interlock'
  | 'Labyrinth'
  | 'Masterwork';

export interface LevelConfig {
  levelNumber: number;
  name: string;
  chapter: ChapterName;
  width: number;
  height: number;
  shape: BoardShape;
  difficulty?: LevelDifficulty;
  seed: number;
  minLen: number;
  maxLen: number;
  bendChance: number;
  maxArrows?: number;
}

export interface LevelData {
  levelNumber: number;
  name: string;
  chapter: ChapterName | 'Endless' | 'Daily Challenge' | 'Hard & Shaped';
  width: number;
  height: number;
  shape?: BoardShape;
  difficulty?: LevelDifficulty;
  /** Valid playable cells for visual dot-grid rendering */
  mask: boolean[][];
  arrows: ArrowData[];
  isEndless?: boolean;
  isDaily?: boolean;
  isHardShaped?: boolean;
  shapedChallengeId?: string;
  isBoss?: boolean;
  bossTier?: 'mini' | 'super';
  endlessSize?: 'small' | 'medium' | 'large';
}

export type ScreenId =
  | 'HOME'
  | 'JOURNEY'
  | 'MODE_SELECT'
  | 'HARD_SHAPED'
  | 'PLAYING'
  | 'THEMES'
  | 'PROFILE'
  | 'LEADERBOARD'
  | 'ADMIN';

export interface LeaderboardEntry {
  uid: string;
  playerName: string;
  avatarId: AvatarId;
  highestLevel: number;
  totalStars: number;
  levelsCompleted: number;
}

export interface AppConfig {
  dailyChallengeEnabled: boolean;
  dailyRewardsEnabled: boolean;
  leaderboardEnabled: boolean;
  themesShopEnabled: boolean;
  birdModeEnabled: boolean;
  rateUsEnabled: boolean;
  infiniteLevelsEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  announcementBanner: string;
  adsEnabled: boolean;
  forceTestAds: boolean;
  bannerAdsEnabled: boolean;
  interstitialEnabled: boolean;
  interstitialEveryNLevels: number;
  rewardedAdsEnabled: boolean;
  rewardedCoinsAmount: number;
  levelWinCoins: number;
  dailyChallengeCoins: number;
  chestBonusCoins: number;
  lifeRefillCost: number;
  privacyPolicyTitle: string;
  privacyPolicyContent: string;
  termsTitle: string;
  termsContent: string;
  supportEmail: string;
}

export interface ServerAdConfig {
  mode: 'live' | 'test';
  provider: 'admob' | 'adsense' | 'custom';
  configured: {
    appId: boolean;
    banner: boolean;
    interstitial: boolean;
    rewarded: boolean;
  };
  units: {
    appId: string;
    banner: string;
    interstitial: string;
    rewarded: string;
  };
  masked: {
    appId: string;
    banner: string;
    interstitial: string;
    rewarded: string;
  };
}

export interface AdminPlayerRecord {
  uid: string;
  playerName: string;
  avatarId: AvatarId;
  highestUnlocked: number;
  totalStars: number;
  levelsCompleted: number;
  coins: number;
  endlessSolved: number;
  gameMode: GameMode;
}

export interface AdminRoleRecord {
  uid: string;
  label: string;
  grantedBy: string;
}

export type ModalId =
  | null
  | 'PAUSED'
  | 'VICTORY'
  | 'OUT_OF_LIVES'
  | 'DAILY_REWARD'
  | 'SETTINGS'
  | 'REWARDS'
  | 'RATE_US'
  | 'LEGAL'
  | 'MISSIONS';

export type GameMode = 'arrow_out' | 'bird_escape';

export type ArrowThemeId = 'behance' | 'candy' | 'sunset' | 'lagoon' | 'ink';
export type BgThemeId = 'classic' | 'berry' | 'lagoon' | 'twilight';
export type MascotSkinId =
  | 'cyan'
  | 'cool_lime'
  | 'star_purple'
  | 'rainbow'
  | 'heart_pink'
  | 'golden';

export type AvatarId =
  | 'girl_teal'
  | 'boy_headphones'
  | 'black_cat'
  | 'boy_purple'
  | 'cute_robot'
  | 'happy_fox'
  | 'snow_owl'
  | 'astronaut';

export interface HintState {
  arrowId: number;
  /** Tier 1 highlights the arrow; Tier 2 draws its unobstructed exit ray to the border. */
  tier: 1 | 2;
}

export interface LevelProgress {
  completed: boolean;
  bestStars: number; // 1..3
  bestMoves: number;
}

export interface SavedProgress {
  highestUnlocked: number;
  levels: Record<number, LevelProgress>;
  endlessSolved: number;
  coins: number;
  chestProgress: number; // 0..5
  dailyRewardDay: number; // 1..7
  lastDailyClaimDate: string | null; // YYYY-MM-DD
  lastDailyChallengeDate: string | null; // YYYY-MM-DD
  playerName: string;
  avatarId: AvatarId;
  mascotSkin: MascotSkinId;
  unlockedSkins: MascotSkinId[];
  arrowTheme: ArrowThemeId;
  bgTheme: BgThemeId;
  gameMode: GameMode;
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  adFreeUntil: number; // Epoch ms until banner & interstitial ads are paused via Rewarded Ad
  showSightline: boolean;
  hasRated: boolean;
}

export interface MoveRecord {
  arrow: ArrowData;
}
