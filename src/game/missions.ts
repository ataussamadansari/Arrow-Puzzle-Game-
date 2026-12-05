import { SavedProgress } from './types';

const MISSIONS_STORAGE_KEY = 'arrow_escape_missions_v1';

export interface DailyMissionState {
  date: string; // YYYY-MM-DD
  levelsWon: number;
  arrowsEscaped: number;
  perfectWins: number;
  claimedIds: string[];
  bonusChestClaimed: boolean;
}

export interface MissionsStore {
  daily: DailyMissionState;
  lifetime: {
    arrowsEscaped: number;
    perfectWins: number;
    dailyChallengesDone: number;
  };
  claimedAchievementIds: string[];
}

export interface MissionItemView {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  rewardCoins: number;
  claimed: boolean;
  canClaim: boolean;
  icon: 'levels' | 'arrows' | 'hearts' | 'stars' | 'daily' | 'endless' | 'crown';
}

export const DAILY_BONUS_CHEST_COINS = 300;

export function getMissionTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createFreshDaily(date: string): DailyMissionState {
  return {
    date,
    levelsWon: 0,
    arrowsEscaped: 0,
    perfectWins: 0,
    claimedIds: [],
    bonusChestClaimed: false,
  };
}

export function createDefaultMissionsStore(): MissionsStore {
  return {
    daily: createFreshDaily(getMissionTodayKey()),
    lifetime: {
      arrowsEscaped: 0,
      perfectWins: 0,
      dailyChallengesDone: 0,
    },
    claimedAchievementIds: [],
  };
}

export function normalizeMissionsForToday(store: MissionsStore): MissionsStore {
  const today = getMissionTodayKey();
  if (store.daily.date === today) return store;
  return {
    ...store,
    daily: createFreshDaily(today),
  };
}

export function loadMissionsStore(): MissionsStore {
  try {
    const raw = localStorage.getItem(MISSIONS_STORAGE_KEY);
    if (!raw) return createDefaultMissionsStore();
    const parsed = JSON.parse(raw) as Partial<MissionsStore>;
    const today = getMissionTodayKey();
    const dailyRaw = parsed.daily;
    const daily: DailyMissionState =
      dailyRaw && dailyRaw.date === today
        ? {
            date: today,
            levelsWon: Math.max(0, Number(dailyRaw.levelsWon) || 0),
            arrowsEscaped: Math.max(0, Number(dailyRaw.arrowsEscaped) || 0),
            perfectWins: Math.max(0, Number(dailyRaw.perfectWins) || 0),
            claimedIds: Array.isArray(dailyRaw.claimedIds)
              ? dailyRaw.claimedIds.filter((x): x is string => typeof x === 'string')
              : [],
            bonusChestClaimed: Boolean(dailyRaw.bonusChestClaimed),
          }
        : createFreshDaily(today);

    return {
      daily,
      lifetime: {
        arrowsEscaped: Math.max(0, Number(parsed.lifetime?.arrowsEscaped) || 0),
        perfectWins: Math.max(0, Number(parsed.lifetime?.perfectWins) || 0),
        dailyChallengesDone: Math.max(
          0,
          Number(parsed.lifetime?.dailyChallengesDone) || 0
        ),
      },
      claimedAchievementIds: Array.isArray(parsed.claimedAchievementIds)
        ? parsed.claimedAchievementIds.filter(
            (x): x is string => typeof x === 'string'
          )
        : [],
    };
  } catch {
    return createDefaultMissionsStore();
  }
}

export function saveMissionsStore(store: MissionsStore): void {
  try {
    localStorage.setItem(MISSIONS_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function buildDailyMissionsView(store: MissionsStore): MissionItemView[] {
  const { daily } = normalizeMissionsForToday(store);
  const defs: Array<{
    id: string;
    title: string;
    description: string;
    current: number;
    target: number;
    rewardCoins: number;
    icon: MissionItemView['icon'];
  }> = [
    {
      id: 'daily_levels_3',
      title: 'Puzzle Sprinter',
      description: 'Clear 3 levels today',
      current: daily.levelsWon,
      target: 3,
      rewardCoins: 150,
      icon: 'levels',
    },
    {
      id: 'daily_arrows_25',
      title: 'Arrow Glider',
      description: 'Escape 25 arrows today',
      current: daily.arrowsEscaped,
      target: 25,
      rewardCoins: 100,
      icon: 'arrows',
    },
    {
      id: 'daily_perfect_1',
      title: 'Flawless Run',
      description: 'Win 1 level with all 3 hearts',
      current: daily.perfectWins,
      target: 1,
      rewardCoins: 200,
      icon: 'hearts',
    },
  ];

  return defs.map((d) => {
    const claimed = daily.claimedIds.includes(d.id);
    return {
      ...d,
      current: Math.min(d.current, d.target),
      claimed,
      canClaim: !claimed && d.current >= d.target,
    };
  });
}

export function buildAchievementsView(
  store: MissionsStore,
  progress: SavedProgress
): MissionItemView[] {
  const levelsCompleted = Object.values(progress.levels).filter(
    (l) => l.completed
  ).length;
  const totalStars = Object.values(progress.levels).reduce(
    (sum, l) => sum + (l?.completed ? l.bestStars || 0 : 0),
    0
  );
  const dailyDone = Math.max(
    store.lifetime.dailyChallengesDone,
    progress.lastDailyChallengeDate ? 1 : 0
  );
  const perfectWins = Math.max(
    store.lifetime.perfectWins,
    Object.values(progress.levels).filter(
      (l) => l.completed && (l.bestStars || 0) >= 3
    ).length
  );

  const defs: Array<{
    id: string;
    title: string;
    description: string;
    current: number;
    target: number;
    rewardCoins: number;
    icon: MissionItemView['icon'];
  }> = [
    {
      id: 'ach_first_win',
      title: 'First Escape',
      description: 'Complete your first puzzle level',
      current: levelsCompleted,
      target: 1,
      rewardCoins: 100,
      icon: 'levels',
    },
    {
      id: 'ach_stars_15',
      title: 'Star Collector',
      description: 'Earn 15 total stars in Journey',
      current: totalStars,
      target: 15,
      rewardCoins: 200,
      icon: 'stars',
    },
    {
      id: 'ach_level_10',
      title: 'Maze Explorer',
      description: 'Unlock Level 10 in Journey',
      current: progress.highestUnlocked,
      target: 10,
      rewardCoins: 250,
      icon: 'crown',
    },
    {
      id: 'ach_perfect_5',
      title: 'Perfectionist',
      description: 'Earn 3 full hearts on 5 levels',
      current: perfectWins,
      target: 5,
      rewardCoins: 300,
      icon: 'hearts',
    },
    {
      id: 'ach_arrows_100',
      title: 'Arrow Virtuoso',
      description: 'Glide 100 arrows out of grids',
      current: store.lifetime.arrowsEscaped,
      target: 100,
      rewardCoins: 250,
      icon: 'arrows',
    },
    {
      id: 'ach_daily_1',
      title: 'Daily Challenger',
      description: 'Complete a Daily Challenge',
      current: dailyDone,
      target: 1,
      rewardCoins: 200,
      icon: 'daily',
    },
    {
      id: 'ach_endless_3',
      title: 'Endless Voyager',
      description: 'Clear 3 Endless boards',
      current: progress.endlessSolved,
      target: 3,
      rewardCoins: 350,
      icon: 'endless',
    },
    {
      id: 'ach_level_25',
      title: 'Arrow Grandmaster',
      description: 'Reach Level 25 in Infinite Journey',
      current: progress.highestUnlocked,
      target: 25,
      rewardCoins: 500,
      icon: 'crown',
    },
  ];

  return defs.map((d) => {
    const claimed = store.claimedAchievementIds.includes(d.id);
    return {
      ...d,
      current: Math.min(d.current, d.target),
      claimed,
      canClaim: !claimed && d.current >= d.target,
    };
  });
}

export function getClaimableMissionsSummary(
  store: MissionsStore,
  progress: SavedProgress
): {
  dailyClaimable: number;
  dailyBonusReady: boolean;
  achievementClaimable: number;
  totalClaimable: number;
} {
  const normalized = normalizeMissionsForToday(store);
  const dailyList = buildDailyMissionsView(normalized);
  const achList = buildAchievementsView(normalized, progress);

  const dailyClaimable = dailyList.filter((m) => m.canClaim).length;
  const allDailyCompleted = dailyList.every((m) => m.current >= m.target);
  const dailyBonusReady =
    allDailyCompleted && !normalized.daily.bonusChestClaimed;
  const achievementClaimable = achList.filter((a) => a.canClaim).length;

  return {
    dailyClaimable,
    dailyBonusReady,
    achievementClaimable,
    totalClaimable:
      dailyClaimable + (dailyBonusReady ? 1 : 0) + achievementClaimable,
  };
}
