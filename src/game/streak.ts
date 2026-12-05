export type BossTier = 'mini' | 'super';

export interface WinStreakState {
  current: number;
  best: number;
}

export interface StreakBonusInfo {
  multiplier: number;
  label: string;
  bonusPct: number;
}

const STREAK_STORAGE_KEY = 'arrow_escape_streak_v1';

export function getBossTierForLevel(levelNumber: number): BossTier | null {
  if (levelNumber < 5 || levelNumber % 5 !== 0) return null;
  return levelNumber % 10 === 0 ? 'super' : 'mini';
}

export function getBossBonusCoins(tier: BossTier | null | undefined): number {
  if (tier === 'super') return 300;
  if (tier === 'mini') return 150;
  return 0;
}

export function getStreakBonusInfo(streak: number): StreakBonusInfo {
  if (streak >= 5) {
    return { multiplier: 2.0, label: '2× ON FIRE', bonusPct: 100 };
  }
  if (streak >= 3) {
    return { multiplier: 1.5, label: '1.5× HOT', bonusPct: 50 };
  }
  if (streak >= 2) {
    return { multiplier: 1.2, label: '1.2× STREAK', bonusPct: 20 };
  }
  return { multiplier: 1.0, label: '1×', bonusPct: 0 };
}

export function loadWinStreak(): WinStreakState {
  try {
    const raw = localStorage.getItem(STREAK_STORAGE_KEY);
    if (!raw) return { current: 0, best: 0 };
    const parsed = JSON.parse(raw) as Partial<WinStreakState>;
    const current =
      typeof parsed.current === 'number' && Number.isFinite(parsed.current)
        ? Math.max(0, Math.floor(parsed.current))
        : 0;
    const best =
      typeof parsed.best === 'number' && Number.isFinite(parsed.best)
        ? Math.max(current, Math.floor(parsed.best))
        : current;
    return { current, best };
  } catch {
    return { current: 0, best: 0 };
  }
}

export function saveWinStreak(state: WinStreakState): void {
  try {
    localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors
  }
}
