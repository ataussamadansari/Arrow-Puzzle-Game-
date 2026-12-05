import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Shield, Wrench } from 'lucide-react';
import { AdminPanelScreen } from './components/AdminPanelScreen';
import { FloatingArrowsBackdrop } from './components/GameArt';
import { GameHUD } from './components/GameHUD';
import {
  DailyRewardModal,
  LegalModal,
  OutOfLivesModal,
  PausedModal,
  RateUsModal,
  RewardsModal,
  SettingsModal,
  VictoryModal,
} from './components/GameModals';
import { HomeScreen } from './components/HomeScreen';
import { JourneyScreen } from './components/JourneyScreen';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { ModeSelectScreen } from './components/ModeSelectScreen';
import {
  FALLBACK_SERVER_AD_CONFIG,
  TestAdConfig,
  TestAdOverlay,
  TestBannerAd,
} from './components/TestAdOverlay';
import { ProfileScreen, ThemesScreen } from './components/ThemesAndProfile';
import {
  AnalyticsStatus,
  getAnalyticsStatus,
  initAnalytics,
  trackEvent,
  trackScreenView,
} from './analytics';
import {
  auth,
  checkIsAdmin,
  DEFAULT_APP_CONFIG,
  loadAppConfig,
  loadCloudProgress,
  signInWithGoogle,
  signOutUser,
  syncCloudProgressAndLeaderboard,
} from './firebase';
import {
  getNativePlatform,
  hideNativeBannerAd,
  initNativeMobileShell,
  isNativeApp,
  showNativeBannerAd,
  showNativeInterstitialAd,
  showNativeRewardedAd,
  triggerNativeHaptic,
} from './native/capacitorBridge';
import { soundEngine } from './game/audio';
import {
  findBlocker,
  generateDailyChallengeLevel,
  generateEndlessLevel,
  getCampaignLevel,
  pickBestHintArrow,
} from './game/generator';
import { ArrowBoardEngine } from './game/renderer';
import {
  AppConfig,
  ArrowData,
  ArrowThemeId,
  AvatarId,
  BgThemeId,
  GameMode,
  HintState,
  LevelData,
  MascotSkinId,
  ModalId,
  MoveRecord,
  SavedProgress,
  ScreenId,
  ServerAdConfig,
} from './game/types';

const STORAGE_KEY = 'arrow_escape_arcade_v2';
const MAX_HEARTS = 3;
const AD_FREE_DURATION_MS = 60 * 60 * 1000; // 1 hour ad-free per Rewarded Ad

function getTodayKey(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const DEFAULT_PROGRESS: SavedProgress = {
  highestUnlocked: 1,
  levels: {},
  endlessSolved: 0,
  coins: 1250,
  chestProgress: 0,
  dailyRewardDay: 1,
  lastDailyClaimDate: null,
  lastDailyChallengeDate: null,
  playerName: 'Player',
  avatarId: 'girl_teal',
  mascotSkin: 'cyan',
  unlockedSkins: ['cyan', 'cool_lime', 'star_purple', 'rainbow', 'heart_pink'],
  arrowTheme: 'behance',
  bgTheme: 'classic',
  gameMode: 'arrow_out',
  soundEnabled: true,
  musicEnabled: false,
  vibrationEnabled: true,
  adFreeUntil: 0,
  showSightline: false,
  hasRated: false,
};

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    return {
      ...DEFAULT_PROGRESS,
      ...parsed,
      adFreeUntil:
        typeof parsed.adFreeUntil === 'number' && Number.isFinite(parsed.adFreeUntil)
          ? parsed.adFreeUntil
          : 0,
      levels:
        parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      unlockedSkins: Array.isArray(parsed.unlockedSkins)
        ? (parsed.unlockedSkins as MascotSkinId[])
        : DEFAULT_PROGRESS.unlockedSkins,
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function mergeLocalAndCloudProgress(
  local: SavedProgress,
  cloud: Partial<SavedProgress>,
  fallbackDisplayName?: string | null
): SavedProgress {
  const mergedLevels: SavedProgress['levels'] = { ...local.levels };
  if (cloud.levels) {
    for (const [key, cloudRec] of Object.entries(cloud.levels)) {
      const num = Number(key);
      const localRec = mergedLevels[num];
      if (!localRec) {
        mergedLevels[num] = cloudRec;
      } else {
        mergedLevels[num] = {
          completed: localRec.completed || cloudRec.completed,
          bestStars: Math.max(localRec.bestStars || 0, cloudRec.bestStars || 0),
          bestMoves: localRec.bestMoves || cloudRec.bestMoves || 0,
        };
      }
    }
  }

  const skinSet = new Set<MascotSkinId>([
    ...local.unlockedSkins,
    ...(cloud.unlockedSkins ?? []),
  ]);

  const chosenName =
    cloud.playerName && cloud.playerName !== 'Player'
      ? cloud.playerName
      : local.playerName !== 'Player'
      ? local.playerName
      : (fallbackDisplayName?.split(' ')[0] || 'Player').slice(0, 20);

  return {
    ...local,
    ...cloud,
    playerName: chosenName,
    levels: mergedLevels,
    highestUnlocked: Math.max(local.highestUnlocked, cloud.highestUnlocked ?? 1),
    coins: Math.max(local.coins, cloud.coins ?? 0),
    endlessSolved: Math.max(local.endlessSolved, cloud.endlessSolved ?? 0),
    unlockedSkins: Array.from(skinSet),
    // Keep local device preferences
    soundEnabled: local.soundEnabled,
    musicEnabled: local.musicEnabled,
    vibrationEnabled: local.vibrationEnabled,
    adFreeUntil: local.adFreeUntil,
    showSightline: local.showSightline,
  };
}

export default function App() {
  const [progress, setProgress] = useState<SavedProgress>(() => {
    const loaded = loadProgress();
    soundEngine.configure({
      soundEnabled: loaded.soundEnabled,
      musicEnabled: loaded.musicEnabled,
      vibrationEnabled: loaded.vibrationEnabled,
    });
    return loaded;
  });

  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [isAdmin, setIsAdmin] = useState<boolean>(false);
  const [appConfig, setAppConfig] = useState<AppConfig>(DEFAULT_APP_CONFIG);
  const [serverAdConfig, setServerAdConfig] = useState<ServerAdConfig>(
    FALLBACK_SERVER_AD_CONFIG
  );
  const [serverAdConfigLoaded, setServerAdConfigLoaded] =
    useState<boolean>(false);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [analyticsStatus, setAnalyticsStatus] = useState<AnalyticsStatus>(() =>
    getAnalyticsStatus()
  );

  const [screen, setScreen] = useState<ScreenId>('HOME');
  const [modal, setModal] = useState<ModalId>(null);
  const [activeTestAd, setActiveTestAd] = useState<TestAdConfig | null>(null);
  const [themesReturnScreen, setThemesReturnScreen] = useState<ScreenId>('HOME');
  const [leaderboardReturnScreen, setLeaderboardReturnScreen] =
    useState<ScreenId>('HOME');
  const [toast, setToast] = useState<string | null>(null);

  const [level, setLevel] = useState<LevelData>(() => getCampaignLevel(1));
  const [activeArrows, setActiveArrows] = useState<ArrowData[]>([]);
  const [hearts, setHearts] = useState<number>(MAX_HEARTS);
  const [hint, setHint] = useState<HintState | null>(null);
  const [undoStack, setUndoStack] = useState<MoveRecord[]>([]);
  const [zoom, setZoom] = useState<number>(1);
  const [lastVictoryCoins, setLastVictoryCoins] = useState<number>(100);
  const [lastChestBonus, setLastChestBonus] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArrowBoardEngine | null>(null);
  const activeArrowsRef = useRef<ArrowData[]>(activeArrows);
  const levelRef = useRef<LevelData>(level);
  const heartsRef = useRef<number>(hearts);
  const screenRef = useRef<ScreenId>(screen);
  const modalRef = useRef<ModalId>(modal);
  const activeTestAdRef = useRef<TestAdConfig | null>(activeTestAd);
  const gameModeRef = useRef<GameMode>(progress.gameMode);
  const progressRef = useRef<SavedProgress>(progress);
  const userRef = useRef<User | null>(user);
  const appConfigRef = useRef<AppConfig>(appConfig);
  const victoryTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cloudSyncTimerRef = useRef<number | null>(null);
  const clearsSinceAdRef = useRef<number>(0);
  const cloudReadyRef = useRef<boolean>(false);

  activeArrowsRef.current = activeArrows;
  levelRef.current = level;
  heartsRef.current = hearts;
  screenRef.current = screen;
  modalRef.current = modal;
  activeTestAdRef.current = activeTestAd;
  gameModeRef.current = progress.gameMode;
  progressRef.current = progress;
  userRef.current = user;
  appConfigRef.current = appConfig;

  const todayKey = getTodayKey();
  const canClaimDaily = progress.lastDailyClaimDate !== todayKey;
  const dailyChallengePending = progress.lastDailyChallengeDate !== todayKey;

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  // Debounced Cloud Sync (saves quota & keeps Firestore + Leaderboard always fresh)
  const scheduleCloudSync = useCallback((nextProgress: SavedProgress) => {
    const activeUser = userRef.current;
    if (!activeUser || !cloudReadyRef.current) return;
    if (cloudSyncTimerRef.current !== null) {
      window.clearTimeout(cloudSyncTimerRef.current);
    }
    cloudSyncTimerRef.current = window.setTimeout(() => {
      syncCloudProgressAndLeaderboard(activeUser, nextProgress).catch((err) => {
        console.error('Cloud sync failed:', err);
      });
    }, 1200);
  }, []);

  const refreshServerAdConfig = useCallback(async () => {
    const apiBase = (
      (import.meta.env.VITE_API_BASE_URL as string | undefined) || ''
    ).replace(/\/+$/, '');
    try {
      const res = await fetch(`${apiBase}/api/ads-config`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = (await res.json()) as ServerAdConfig;
        if (data && data.units) {
          setServerAdConfig(data);
        }
      }
    } catch {
      // Fallback to test ad IDs if API unavailable
    } finally {
      setServerAdConfigLoaded(true);
    }
  }, []);

  // Load global admin AppConfig, server secret Ad IDs, and Google Analytics 4 on startup
  useEffect(() => {
    void loadAppConfig().then((cfg) => setAppConfig(cfg));
    void refreshServerAdConfig();
    void initAnalytics().then((status) => setAnalyticsStatus(status));
  }, [refreshServerAdConfig]);

  // Track GA4 screen_view whenever screen changes
  useEffect(() => {
    trackScreenView(screen, getNativePlatform());
    setAnalyticsStatus(getAnalyticsStatus());
  }, [screen]);

  // Capacitor native mobile shell (StatusBar + Android hardware back button)
  useEffect(() => {
    return initNativeMobileShell(() => {
      if (activeTestAdRef.current !== null) return true;
      if (modalRef.current !== null) {
        if (modalRef.current !== 'OUT_OF_LIVES') {
          setModal(null);
        }
        return true;
      }
      if (screenRef.current === 'PLAYING') {
        setModal('PAUSED');
        return true;
      }
      if (screenRef.current !== 'HOME') {
        setScreen('HOME');
        return true;
      }
      return false;
    });
  }, []);

  // Firebase Auth listener + Admin RBAC check + initial Cloud Merge
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);

      if (!firebaseUser) {
        setIsAdmin(false);
        cloudReadyRef.current = false;
        return;
      }

      const adminStatus = await checkIsAdmin(firebaseUser);
      setIsAdmin(adminStatus);

      try {
        const cloud = await loadCloudProgress(firebaseUser.uid);
        let merged = progressRef.current;
        if (cloud) {
          merged = mergeLocalAndCloudProgress(
            progressRef.current,
            cloud,
            firebaseUser.displayName
          );
        } else if (
          progressRef.current.playerName === 'Player' &&
          firebaseUser.displayName
        ) {
          merged = {
            ...progressRef.current,
            playerName: firebaseUser.displayName.split(' ')[0].slice(0, 20),
          };
        }
        setProgress(merged);
        cloudReadyRef.current = true;
        await syncCloudProgressAndLeaderboard(firebaseUser, merged);
      } catch (err) {
        console.error('Failed initial cloud sync:', err);
        cloudReadyRef.current = true;
      }
    });

    return () => {
      unsubscribe();
      if (cloudSyncTimerRef.current !== null) {
        window.clearTimeout(cloudSyncTimerRef.current);
      }
    };
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    soundEngine.playClick();
    try {
      const signedInUser = await signInWithGoogle();
      trackEvent('login', { method: 'google', platform: getNativePlatform() });
      showToast(
        `Welcome, ${signedInUser.displayName?.split(' ')[0] || 'Player'}!`
      );
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user') {
        showToast('Sign-in was cancelled or blocked.');
      }
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    soundEngine.playClick();
    await signOutUser();
    showToast('Signed out. Local progress kept.');
  }, [showToast]);

  const handleSwitchGoogleAccount = useCallback(async () => {
    soundEngine.playClick();
    try {
      if (auth.currentUser) {
        await signOutUser();
      }
      const signedInUser = await signInWithGoogle();
      trackEvent('login', { method: 'google', platform: getNativePlatform() });
      const adminStatus = await checkIsAdmin(signedInUser);
      setIsAdmin(adminStatus);
      if (adminStatus) {
        setScreen('ADMIN');
        showToast('Signed in as Admin!');
      } else {
        showToast(
          `Signed in as ${signedInUser.email || 'player'} (not an admin).`
        );
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code !== 'auth/popup-closed-by-user') {
        showToast('Account switch was cancelled or blocked.');
      }
    }
  }, [showToast]);

  useEffect(() => {
    soundEngine.configure({
      soundEnabled: progress.soundEnabled,
      musicEnabled: progress.musicEnabled,
      vibrationEnabled: progress.vibrationEnabled,
    });
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota issues
    }
    if (userRef.current && cloudReadyRef.current) {
      scheduleCloudSync(progress);
    }
  }, [progress, scheduleCloudSync]);

  const clearVictoryTimer = () => {
    if (victoryTimerRef.current !== null) {
      window.clearTimeout(victoryTimerRef.current);
      victoryTimerRef.current = null;
    }
  };

  const launchBoard = useCallback((nextLevel: LevelData) => {
    clearVictoryTimer();
    setLevel(nextLevel);
    setActiveArrows(nextLevel.arrows);
    setHearts(MAX_HEARTS);
    setHint(null);
    setUndoStack([]);
    setModal(null);
    setScreen('PLAYING');
    trackEvent('level_start', {
      level_number: nextLevel.levelNumber,
      mode: gameModeRef.current,
      is_daily: Boolean(nextLevel.isDaily),
      is_endless: Boolean(nextLevel.isEndless),
    });
    window.requestAnimationFrame(() => {
      engineRef.current?.setLevel(nextLevel, nextLevel.arrows, true);
    });
  }, []);

  const startCampaignLevel = useCallback(
    (levelNumber: number) => {
      // Strict single-level frontier lock: never launch above highestUnlocked
      const safeLevel = Math.min(
        progress.highestUnlocked,
        Math.max(1, levelNumber)
      );
      soundEngine.playClick();
      launchBoard(getCampaignLevel(safeLevel));
    },
    [launchBoard, progress.highestUnlocked]
  );

  const startDailyChallenge = useCallback(() => {
    soundEngine.playClick();
    launchBoard(generateDailyChallengeLevel(getTodayKey()));
  }, [launchBoard]);

  const startEndlessBoard = useCallback(
    (size: 'small' | 'medium' | 'large' = 'medium') => {
      soundEngine.playClick();
      launchBoard(generateEndlessLevel(size, Date.now()));
    },
    [launchBoard]
  );

  // Live 1-second tick only while 1-hour rewarded Ad-Free pass is active
  useEffect(() => {
    if (progress.adFreeUntil <= Date.now()) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => {
      const t = Date.now();
      setNowMs(t);
      if (t >= progress.adFreeUntil) {
        window.clearInterval(id);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [progress.adFreeUntil]);

  const adFreeRemainingMs = Math.max(0, progress.adFreeUntil - nowMs);
  const isAdFreeActive = adFreeRemainingMs > 0;
  // Banner & Interstitial ads pause during the 1-hour rewarded Ad-Free window
  const passiveAdsActive = appConfig.adsEnabled && !isAdFreeActive;
  // Voluntary Rewarded Ads remain available for coins, lives, and ad removal
  const rewardedAdsAvailable =
    appConfig.adsEnabled && appConfig.rewardedAdsEnabled;
  const shouldUseTestAdIds =
    appConfig.forceTestAds || serverAdConfig.mode !== 'live';

  // Native Capacitor AdMob bottom banner lifecycle (wait until live server config loads)
  useEffect(() => {
    if (!isNativeApp() || !serverAdConfigLoaded) return;
    const showBanner =
      passiveAdsActive &&
      appConfig.bannerAdsEnabled &&
      screen !== 'PLAYING' &&
      screen !== 'ADMIN';

    if (showBanner) {
      void showNativeBannerAd(serverAdConfig.units.banner, shouldUseTestAdIds);
    } else {
      void hideNativeBannerAd();
    }
    return () => {
      void hideNativeBannerAd();
    };
  }, [
    serverAdConfigLoaded,
    passiveAdsActive,
    appConfig.bannerAdsEnabled,
    screen,
    serverAdConfig.units.banner,
    shouldUseTestAdIds,
  ]);

  const triggerRemoveAdsRewardAd = useCallback(() => {
    soundEngine.playClick();
    setModal(null);

    const grantAdFree1Hr = () => {
      const expiresAt = Date.now() + AD_FREE_DURATION_MS;
      soundEngine.playCoin();
      triggerNativeHaptic('success', progressRef.current.vibrationEnabled);
      setNowMs(Date.now());
      setProgress((p) => ({
        ...p,
        adFreeUntil: expiresAt,
      }));
      void hideNativeBannerAd();
      trackEvent('ad_reward_claimed', {
        reward_type: 'ad_free_1hr',
        duration_minutes: 60,
        platform: getNativePlatform(),
      });
      showToast('Ad-Free Activated for 1 Hour!');
    };

    if (rewardedAdsAvailable) {
      trackEvent('ad_impression', {
        ad_type: 'rewarded',
        reward_goal: 'ad_free_1hr',
        ad_mode: shouldUseTestAdIds ? 'test' : 'live',
        platform: getNativePlatform(),
      });
      if (isNativeApp()) {
        void showNativeRewardedAd(
          serverAdConfig.units.rewarded,
          shouldUseTestAdIds
        ).then(({ shown, rewarded }) => {
          if (shown) {
            if (rewarded) grantAdFree1Hr();
          } else {
            setActiveTestAd({
              type: 'rewarded',
              rewardType: 'ad_free',
              rewardLabel: '1 Hour Ad-Free',
              onRewardEarned: grantAdFree1Hr,
            });
          }
        });
        return;
      }

      setActiveTestAd({
        type: 'rewarded',
        rewardType: 'ad_free',
        rewardLabel: '1 Hour Ad-Free',
        onRewardEarned: grantAdFree1Hr,
      });
    } else {
      grantAdFree1Hr();
    }
  }, [
    rewardedAdsAvailable,
    serverAdConfig.units.rewarded,
    shouldUseTestAdIds,
    showToast,
  ]);

  const triggerCoinRewardAd = useCallback(() => {
    soundEngine.playClick();
    setModal(null);
    const rewardCoins = appConfig.rewardedCoinsAmount;
    const grantCoins = () => {
      soundEngine.playCoin();
      triggerNativeHaptic('success', progressRef.current.vibrationEnabled);
      setProgress((p) => ({ ...p, coins: p.coins + rewardCoins }));
      trackEvent('ad_reward_claimed', {
        reward_type: 'coins',
        reward_amount: rewardCoins,
        platform: getNativePlatform(),
      });
      showToast(`+${rewardCoins} Coins Collected!`);
    };

    if (rewardedAdsAvailable) {
      trackEvent('ad_impression', {
        ad_type: 'rewarded',
        ad_mode: shouldUseTestAdIds ? 'test' : 'live',
        platform: getNativePlatform(),
      });
      if (isNativeApp()) {
        void showNativeRewardedAd(
          serverAdConfig.units.rewarded,
          shouldUseTestAdIds
        ).then(({ shown, rewarded }) => {
          if (shown) {
            if (rewarded) grantCoins();
          } else {
            setActiveTestAd({
              type: 'rewarded',
              rewardType: 'coins',
              rewardLabel: `+${rewardCoins} Coins`,
              onRewardEarned: grantCoins,
            });
          }
        });
        return;
      }

      setActiveTestAd({
        type: 'rewarded',
        rewardType: 'coins',
        rewardLabel: `+${rewardCoins} Coins`,
        onRewardEarned: grantCoins,
      });
    } else {
      grantCoins();
    }
  }, [
    rewardedAdsAvailable,
    appConfig.rewardedCoinsAmount,
    serverAdConfig.units.rewarded,
    shouldUseTestAdIds,
    showToast,
  ]);

  const triggerLivesRewardAd = useCallback(() => {
    soundEngine.playClick();
    const grantLives = () => {
      soundEngine.playCoin();
      triggerNativeHaptic('success', progressRef.current.vibrationEnabled);
      setHearts(MAX_HEARTS);
      setModal(null);
      trackEvent('ad_reward_claimed', {
        reward_type: 'lives',
        reward_amount: MAX_HEARTS,
        platform: getNativePlatform(),
      });
      showToast('Lives Refilled! Keep going!');
    };

    if (rewardedAdsAvailable) {
      trackEvent('ad_impression', {
        ad_type: 'rewarded',
        ad_mode: shouldUseTestAdIds ? 'test' : 'live',
        platform: getNativePlatform(),
      });
      if (isNativeApp()) {
        void showNativeRewardedAd(
          serverAdConfig.units.rewarded,
          shouldUseTestAdIds
        ).then(({ shown, rewarded }) => {
          if (shown) {
            if (rewarded) grantLives();
          } else {
            setActiveTestAd({
              type: 'rewarded',
              rewardType: 'lives',
              rewardLabel: 'Full Lives Refill',
              onRewardEarned: grantLives,
            });
          }
        });
        return;
      }

      setActiveTestAd({
        type: 'rewarded',
        rewardType: 'lives',
        rewardLabel: 'Full Lives Refill',
        onRewardEarned: grantLives,
      });
    } else {
      grantLives();
    }
  }, [
    rewardedAdsAvailable,
    serverAdConfig.units.rewarded,
    shouldUseTestAdIds,
    showToast,
  ]);

  const handleArrowTap = useCallback((arrowId: number) => {
    if (
      screenRef.current !== 'PLAYING' ||
      modalRef.current !== null ||
      activeTestAdRef.current !== null
    ) {
      return;
    }
    const engine = engineRef.current;
    if (!engine || engine.isArrowRecoiling(arrowId)) return;

    const currentArrows = activeArrowsRef.current;
    const currentLevel = levelRef.current;
    const arrow = currentArrows.find((a) => a.id === arrowId);
    if (!arrow) return;

    const blocker = findBlocker(
      arrow,
      currentArrows,
      currentLevel.width,
      currentLevel.height
    );

    if (!blocker) {
      soundEngine.playEscape(gameModeRef.current === 'bird_escape');
      triggerNativeHaptic('light', progressRef.current.vibrationEnabled);
      const remaining = currentArrows.filter((a) => a.id !== arrowId);
      setActiveArrows(remaining);
      setUndoStack((prev) => [...prev, { arrow }]);
      setHint((prev) => (prev && prev.arrowId === arrowId ? null : prev));

      engine.syncActiveArrows(remaining);
      engine.triggerEscapeAnimation(arrow);

      if (remaining.length === 0) {
        const finalHearts = heartsRef.current;
        const earnedStars = Math.max(1, Math.min(3, finalHearts));
        const cfg = appConfigRef.current;
        const baseCoins = currentLevel.isDaily
          ? cfg.dailyChallengeCoins
          : cfg.levelWinCoins;

        clearVictoryTimer();
        victoryTimerRef.current = window.setTimeout(() => {
          soundEngine.playVictory();
          triggerNativeHaptic('success', progressRef.current.vibrationEnabled);
          trackEvent('level_complete', {
            level_number: currentLevel.levelNumber,
            stars: earnedStars,
            coins_earned: baseCoins,
            mode: gameModeRef.current,
          });
          clearsSinceAdRef.current += 1;
          setProgress((prev) => {
            const nextChestRaw = prev.chestProgress + 1;
            const chestHit = nextChestRaw >= 5;
            const bonus = chestHit ? cfg.chestBonusCoins : 0;
            setLastVictoryCoins(baseCoins + bonus);
            setLastChestBonus(chestHit);

            const baseUpdate: SavedProgress = {
              ...prev,
              coins: prev.coins + baseCoins + bonus,
              chestProgress: chestHit ? 0 : nextChestRaw,
            };

            if (currentLevel.isDaily) {
              return {
                ...baseUpdate,
                lastDailyChallengeDate: getTodayKey(),
              };
            }
            if (currentLevel.isEndless) {
              return {
                ...baseUpdate,
                endlessSolved: prev.endlessSolved + 1,
              };
            }

            const existing = prev.levels[currentLevel.levelNumber];
            const bestStars = Math.max(existing?.bestStars ?? 0, earnedStars);
            const rawNext = currentLevel.levelNumber + 1;
            const boundedNext = cfg.infiniteLevelsEnabled
              ? rawNext
              : Math.min(24, rawNext);
            const nextUnlocked = Math.max(prev.highestUnlocked, boundedNext);

            return {
              ...baseUpdate,
              highestUnlocked: nextUnlocked,
              levels: {
                ...prev.levels,
                [currentLevel.levelNumber]: {
                  completed: true,
                  bestStars,
                  bestMoves: existing
                    ? Math.min(existing.bestMoves, currentLevel.arrows.length)
                    : currentLevel.arrows.length,
                },
              },
            };
          });
          setModal('VICTORY');
        }, 420);
      }
    } else {
      soundEngine.playBlocked();
      triggerNativeHaptic('error', progressRef.current.vibrationEnabled);
      engine.triggerBlockedAnimation(arrow, blocker.cell, blocker.emptySteps);
      const nextHearts = Math.max(0, heartsRef.current - 1);
      setHearts(nextHearts);

      if (nextHearts === 0) {
        clearVictoryTimer();
        victoryTimerRef.current = window.setTimeout(() => {
          soundEngine.playGameOver();
          trackEvent('level_fail', {
            level_number: currentLevel.levelNumber,
            mode: gameModeRef.current,
          });
          setModal('OUT_OF_LIVES');
        }, 360);
      }
    }
  }, []);

  useEffect(() => {
    if (screen !== 'PLAYING') {
      engineRef.current?.destroy();
      engineRef.current = null;
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const engine = new ArrowBoardEngine(canvas, {
      onArrowTap: handleArrowTap,
      onZoomChange: (z) => setZoom(z),
    });
    engineRef.current = engine;
    engine.setLevel(levelRef.current, activeArrowsRef.current, true);
    engine.setVisualOptions({
      arrowTheme: progress.arrowTheme,
      gameMode: progress.gameMode,
      showSightline: progress.showSightline,
      hint,
      interactive: modalRef.current === null && activeTestAdRef.current === null,
    });

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, handleArrowTap]);

  useEffect(() => {
    engineRef.current?.setVisualOptions({
      arrowTheme: progress.arrowTheme,
      gameMode: progress.gameMode,
      showSightline: progress.showSightline,
      hint,
      interactive:
        screen === 'PLAYING' && modal === null && activeTestAd === null,
    });
  }, [
    progress.arrowTheme,
    progress.gameMode,
    progress.showSightline,
    hint,
    screen,
    modal,
    activeTestAd,
  ]);

  const handleHint = useCallback(() => {
    if (
      screen !== 'PLAYING' ||
      modal !== null ||
      activeTestAd !== null ||
      activeArrows.length === 0
    ) {
      return;
    }

    if (
      hint &&
      hint.tier === 1 &&
      activeArrows.some((a) => a.id === hint.arrowId)
    ) {
      soundEngine.playHint();
      setHint({ arrowId: hint.arrowId, tier: 2 });
      return;
    }

    const best = pickBestHintArrow(activeArrows, level.width, level.height);
    if (!best) return;
    soundEngine.playHint();
    setHint({ arrowId: best.id, tier: 1 });
  }, [screen, modal, activeTestAd, activeArrows, hint, level.width, level.height]);

  const handleUndo = useCallback(() => {
    if (
      screen !== 'PLAYING' ||
      modal !== null ||
      activeTestAd !== null ||
      undoStack.length === 0
    ) {
      return;
    }
    soundEngine.playUndo();
    const last = undoStack[undoStack.length - 1];
    const nextStack = undoStack.slice(0, -1);
    const restored = [...activeArrows, last.arrow];
    setUndoStack(nextStack);
    setActiveArrows(restored);
    setHint(null);
    engineRef.current?.syncActiveArrows(restored);
  }, [screen, modal, activeTestAd, undoStack, activeArrows]);

  const handleRestart = useCallback(() => {
    soundEngine.playClick();
    if (level.isDaily) {
      launchBoard(generateDailyChallengeLevel(getTodayKey()));
    } else if (level.isEndless) {
      launchBoard({
        ...level,
        arrows: level.arrows.map((a) => ({
          ...a,
          cells: a.cells.map((c) => ({ ...c })),
          dir: { ...a.dir },
        })),
      });
    } else {
      launchBoard(getCampaignLevel(level.levelNumber));
    }
  }, [level, launchBoard]);

  const proceedToNextAfterVictory = useCallback(() => {
    if (level.isDaily) {
      setModal(null);
      setScreen('HOME');
    } else if (level.isEndless) {
      startEndlessBoard(level.endlessSize ?? 'medium');
    } else if (
      !appConfig.infiniteLevelsEnabled &&
      level.levelNumber >= 24
    ) {
      startEndlessBoard('medium');
    } else {
      launchBoard(getCampaignLevel(level.levelNumber + 1));
    }
  }, [level, appConfig.infiniteLevelsEnabled, launchBoard, startEndlessBoard]);

  const handleNextAfterVictory = useCallback(() => {
    soundEngine.playClick();
    if (
      passiveAdsActive &&
      appConfig.interstitialEnabled &&
      clearsSinceAdRef.current >= appConfig.interstitialEveryNLevels
    ) {
      clearsSinceAdRef.current = 0;
      setModal(null);
      trackEvent('ad_impression', {
        ad_type: 'interstitial',
        ad_mode: shouldUseTestAdIds ? 'test' : 'live',
        platform: getNativePlatform(),
      });
      if (isNativeApp()) {
        void showNativeInterstitialAd(
          serverAdConfig.units.interstitial,
          shouldUseTestAdIds
        ).then((shown) => {
          if (shown) {
            proceedToNextAfterVictory();
          } else {
            setActiveTestAd({
              type: 'interstitial',
              onComplete: () => proceedToNextAfterVictory(),
            });
          }
        });
        return;
      }

      setActiveTestAd({
        type: 'interstitial',
        onComplete: () => {
          proceedToNextAfterVictory();
        },
      });
      return;
    }
    proceedToNextAfterVictory();
  }, [
    passiveAdsActive,
    appConfig.interstitialEnabled,
    appConfig.interstitialEveryNLevels,
    serverAdConfig.units.interstitial,
    shouldUseTestAdIds,
    proceedToNextAfterVictory,
  ]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (activeTestAd !== null) return;
      if (
        document.activeElement &&
        ['INPUT', 'TEXTAREA'].includes(document.activeElement.tagName)
      ) {
        return;
      }

      const key = e.key.toLowerCase();

      if (modal !== null) {
        if (key === 'escape') {
          e.preventDefault();
          if (modal === 'OUT_OF_LIVES') {
            handleRestart();
          } else {
            setModal(null);
          }
        } else if (modal === 'VICTORY' && (key === 'enter' || key === ' ')) {
          e.preventDefault();
          handleNextAfterVictory();
        }
        return;
      }

      if (screen === 'HOME') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          startCampaignLevel(Math.max(1, progress.highestUnlocked));
        }
        return;
      }

      if (screen === 'PLAYING') {
        if (key === 'escape') {
          e.preventDefault();
          setModal('PAUSED');
        } else if (key === 'h') {
          e.preventDefault();
          handleHint();
        } else if (key === 'z') {
          e.preventDefault();
          handleUndo();
        } else if (key === 'r') {
          e.preventDefault();
          handleRestart();
        } else if (key === 'g') {
          e.preventDefault();
          setProgress((p) => ({ ...p, showSightline: !p.showSightline }));
        } else if (key === '+' || key === '=') {
          e.preventDefault();
          engineRef.current?.setZoom(zoom + 0.18);
        } else if (key === '-') {
          e.preventDefault();
          engineRef.current?.setZoom(zoom - 0.18);
        } else if (key === '0') {
          e.preventDefault();
          engineRef.current?.resetCamera();
        }
      } else if (key === 'escape') {
        e.preventDefault();
        setScreen('HOME');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    modal,
    activeTestAd,
    progress.highestUnlocked,
    zoom,
    startCampaignLevel,
    handleHint,
    handleUndo,
    handleRestart,
    handleNextAfterVictory,
  ]);

  const bgClass =
    progress.bgTheme === 'berry'
      ? 'sky-bg-berry'
      : progress.bgTheme === 'lagoon'
      ? 'sky-bg-lagoon'
      : progress.bgTheme === 'twilight'
      ? 'sky-bg-twilight'
      : 'sky-bg-classic';

  return (
    <main
      className={`relative flex h-dvh w-screen flex-col overflow-hidden ${bgClass}`}
    >
      <FloatingArrowsBackdrop />

      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-4 z-50 -translate-x-1/2">
          <div className="animate-pop-in rounded-full border-2 border-white bg-[#4A1C88] px-5 py-2 font-display text-sm font-bold text-white shadow-lg">
            {toast}
          </div>
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* Maintenance Mode Gate for non-admin players */}
        {appConfig.maintenanceMode && !isAdmin && screen !== 'ADMIN' ? (
          <div className="relative z-20 flex flex-1 flex-col items-center justify-center p-6 text-center">
            <div className="card-glossy flex w-full max-w-sm flex-col items-center rounded-[34px] px-6 py-8">
              <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 text-amber-600 shadow-inner">
                <Wrench className="h-8 w-8" />
              </div>
              <h1 className="font-display text-2xl font-extrabold text-[#3B1872]">
                Under Maintenance
              </h1>
              <p className="mt-2 text-sm font-semibold text-slate-600">
                {appConfig.maintenanceMessage ||
                  'We are updating the game right now. Please check back soon!'}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (user && !isAdmin) {
                    void handleSwitchGoogleAccount();
                  } else {
                    setScreen('ADMIN');
                  }
                }}
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#0F172A] px-5 py-3 font-display text-sm font-extrabold text-[#38BDF8] shadow-md hover:brightness-110"
              >
                <Shield className="h-4 w-4" />
                {user && !isAdmin
                  ? 'Switch to Admin Google Account'
                  : 'Admin Login (Google)'}
              </button>
              {user && !isAdmin && (
                <p className="mt-2 text-[11px] font-semibold text-slate-500">
                  Signed in as {user.email}
                </p>
              )}
              <button
                type="button"
                onClick={() => setScreen('ADMIN')}
                className="mt-2 text-xs font-bold text-[#0284C7] underline underline-offset-2"
              >
                Open Admin Panel
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* 1. HOME SCREEN */}
            {screen === 'HOME' && (
              <HomeScreen
                user={user}
                isAdmin={isAdmin}
                progress={progress}
                appConfig={appConfig}
                canClaimDaily={canClaimDaily}
                dailyChallengePending={dailyChallengePending}
                adFreeRemainingMs={adFreeRemainingMs}
                onPlayCurrent={() =>
                  startCampaignLevel(Math.max(1, progress.highestUnlocked))
                }
                onOpenJourney={() => {
                  soundEngine.playClick();
                  setScreen('JOURNEY');
                }}
                onOpenLeaderboard={() => {
                  soundEngine.playClick();
                  setLeaderboardReturnScreen('HOME');
                  setScreen('LEADERBOARD');
                }}
                onStartDailyChallenge={startDailyChallenge}
                onOpenModeSelect={() => {
                  soundEngine.playClick();
                  setScreen('MODE_SELECT');
                }}
                onOpenDailyReward={() => {
                  soundEngine.playClick();
                  setModal('DAILY_REWARD');
                }}
                onOpenThemes={() => {
                  soundEngine.playClick();
                  setThemesReturnScreen('HOME');
                  setScreen('THEMES');
                }}
                onOpenProfile={() => {
                  soundEngine.playClick();
                  setScreen('PROFILE');
                }}
                onOpenAdmin={() => {
                  soundEngine.playClick();
                  setScreen('ADMIN');
                }}
                onOpenLegal={() => {
                  soundEngine.playClick();
                  setModal('LEGAL');
                }}
                onSignIn={handleGoogleSignIn}
                onOpenSettings={() => {
                  soundEngine.playClick();
                  setModal('SETTINGS');
                }}
                onOpenRewards={() => {
                  soundEngine.playClick();
                  setModal('REWARDS');
                }}
              />
            )}

        {/* 2. INFINITE JOURNEY MAP */}
        {screen === 'JOURNEY' && (
          <JourneyScreen
            progress={progress}
            onSelectLevel={(num) => startCampaignLevel(num)}
            onOpenLeaderboard={() => {
              soundEngine.playClick();
              setLeaderboardReturnScreen('JOURNEY');
              setScreen('LEADERBOARD');
            }}
            onBack={() => {
              soundEngine.playClick();
              setScreen('HOME');
            }}
          />
        )}

        {/* 3. GLOBAL LEADERBOARD */}
        {screen === 'LEADERBOARD' && (
          <LeaderboardScreen
            user={user}
            authLoading={authLoading}
            progress={progress}
            onSignIn={handleGoogleSignIn}
            onBack={() => {
              soundEngine.playClick();
              setScreen(leaderboardReturnScreen);
            }}
          />
        )}

        {/* 4. SELECT MODE (Arrow Out & Bird Escape) */}
        {screen === 'MODE_SELECT' && (
          <ModeSelectScreen
            coins={progress.coins}
            currentMode={progress.gameMode}
            onSelectMode={(mode: GameMode) => {
              soundEngine.playClick();
              setProgress((p) => ({ ...p, gameMode: mode }));
              const lvl = Math.max(1, progress.highestUnlocked);
              launchBoard(getCampaignLevel(lvl));
              showToast(
                mode === 'bird_escape'
                  ? 'Bird Escape Mode Activated!'
                  : 'Arrow Out Mode Activated!'
              );
            }}
            onBack={() => {
              soundEngine.playClick();
              setScreen('HOME');
            }}
            onOpenRewards={() => {
              soundEngine.playClick();
              setModal('REWARDS');
            }}
            onOpenSettings={() => {
              soundEngine.playClick();
              setModal('SETTINGS');
            }}
          />
        )}

        {/* 5. THEMES / ARROW STYLE */}
        {screen === 'THEMES' && (
          <ThemesScreen
            progress={progress}
            onApply={(updates: {
              mascotSkin: MascotSkinId;
              arrowTheme: ArrowThemeId;
              bgTheme: BgThemeId;
            }) => {
              soundEngine.playCoin();
              setProgress((p) => ({ ...p, ...updates }));
              showToast('Theme Applied!');
              setScreen(themesReturnScreen);
            }}
            onUnlockSkin={(skin, cost) => {
              soundEngine.playCoin();
              setProgress((p) => ({
                ...p,
                coins: Math.max(0, p.coins - cost),
                unlockedSkins: [...p.unlockedSkins, skin],
              }));
              showToast('Golden Mascot Unlocked!');
            }}
            onBack={() => {
              soundEngine.playClick();
              setScreen(themesReturnScreen);
            }}
            onOpenRewards={() => {
              soundEngine.playClick();
              setModal('REWARDS');
            }}
          />
        )}

        {/* 6. MY PROFILE + GOOGLE AUTH */}
        {screen === 'PROFILE' && (
          <ProfileScreen
            user={user}
            progress={progress}
            onSaveProfile={(playerName: string, avatarId: AvatarId) => {
              soundEngine.playCoin();
              setProgress((p) => ({ ...p, playerName, avatarId }));
              showToast('Profile Saved!');
              setScreen('HOME');
            }}
            onSignIn={handleGoogleSignIn}
            onSignOut={handleSignOut}
            onBack={() => {
              soundEngine.playClick();
              setScreen('HOME');
            }}
            onOpenRewards={() => {
              soundEngine.playClick();
              setModal('REWARDS');
            }}
          />
        )}

        {/* 7. ACTIVE GAMEPLAY CANVAS + HUD */}
        {screen === 'PLAYING' && (
          <>
            <div className="absolute inset-0 z-10 pb-18 pt-18 sm:pb-20 sm:pt-20">
              <canvas
                ref={canvasRef}
                className="block h-full w-full"
                aria-label="Arrow Escape puzzle board"
              />
            </div>

            <GameHUD
              level={level}
              gameMode={progress.gameMode}
              remainingCount={activeArrows.length}
              totalCount={level.arrows.length}
              hearts={hearts}
              maxHearts={MAX_HEARTS}
              coins={progress.coins}
              canUndo={undoStack.length > 0}
              hint={hint}
              showSightline={progress.showSightline}
              zoom={zoom}
              onBack={() => {
                soundEngine.playClick();
                clearVictoryTimer();
                setModal(null);
                setScreen('JOURNEY');
              }}
              onPause={() => {
                soundEngine.playClick();
                setModal('PAUSED');
              }}
              onOpenRewards={() => {
                soundEngine.playClick();
                setModal('REWARDS');
              }}
              onHint={handleHint}
              onUndo={handleUndo}
              onRestart={handleRestart}
              onToggleSightline={() => {
                soundEngine.playClick();
                setProgress((p) => ({ ...p, showSightline: !p.showSightline }));
              }}
              onZoomIn={() => engineRef.current?.setZoom(zoom + 0.18)}
              onZoomOut={() => engineRef.current?.setZoom(zoom - 0.18)}
              onResetZoom={() => engineRef.current?.resetCamera()}
            />
          </>
        )}
            {/* 8. ADMIN PANEL */}
            {screen === 'ADMIN' && (
              <AdminPanelScreen
                user={user}
                authLoading={authLoading}
                isAdmin={isAdmin}
                appConfig={appConfig}
                serverAdConfig={serverAdConfig}
                analyticsStatus={analyticsStatus}
                onConfigSaved={(next) => setAppConfig(next)}
                onRefreshServerAdConfig={refreshServerAdConfig}
                onSignIn={handleGoogleSignIn}
                onSwitchAccount={handleSwitchGoogleAccount}
                onSignOut={handleSignOut}
                onOpenLegalPreview={() => setModal('LEGAL')}
                onAdminAccessLost={() => {
                  setIsAdmin(false);
                  setScreen('HOME');
                  showToast('Admin access is no longer active for this account.');
                }}
                onBack={() => {
                  soundEngine.playClick();
                  setScreen('HOME');
                }}
                onToast={showToast}
              />
            )}
          </>
        )}
      </div>

      {/* Bottom Banner Ad on web menu screens (native Capacitor renders real AdMob banner) */}
      {!isNativeApp() &&
        serverAdConfigLoaded &&
        passiveAdsActive &&
        appConfig.bannerAdsEnabled &&
        screen !== 'PLAYING' &&
        screen !== 'ADMIN' && (
          <TestBannerAd
            serverAdConfig={serverAdConfig}
            forceTestMode={appConfig.forceTestAds}
            rewardCoinsAmount={appConfig.rewardedCoinsAmount}
            onClickWatchAd={
              appConfig.rewardedAdsEnabled ? triggerCoinRewardAd : undefined
            }
            onRemoveAds1Hr={
              appConfig.rewardedAdsEnabled ? triggerRemoveAdsRewardAd : undefined
            }
          />
        )}

      {/* MODALS */}
      {modal === 'DAILY_REWARD' && (
        <DailyRewardModal
          currentDay={progress.dailyRewardDay}
          canClaim={canClaimDaily}
          onClaim={(amount) => {
            soundEngine.playCoin();
            trackEvent('daily_reward_claimed', {
              day: progress.dailyRewardDay,
              coins: amount,
            });
            setProgress((p) => ({
              ...p,
              coins: p.coins + amount,
              dailyRewardDay: p.dailyRewardDay >= 7 ? 1 : p.dailyRewardDay + 1,
              lastDailyClaimDate: getTodayKey(),
            }));
            showToast(`+${amount} Coins Claimed!`);
            setModal(null);
          }}
          onClose={() => {
            soundEngine.playClick();
            setModal(null);
          }}
        />
      )}

      {modal === 'VICTORY' && (
        <VictoryModal
          level={level}
          mascotSkin={progress.mascotSkin}
          heartsRemaining={hearts}
          coinsEarned={lastVictoryCoins}
          chestProgress={progress.chestProgress}
          chestBonusAwarded={lastChestBonus}
          hasNextLevel={
            !level.isEndless &&
            !level.isDaily &&
            (appConfig.infiniteLevelsEnabled || level.levelNumber < 24)
          }
          onNextLevel={handleNextAfterVictory}
          onReplay={handleRestart}
        />
      )}

      {modal === 'OUT_OF_LIVES' && (
        <OutOfLivesModal
          coins={progress.coins}
          refillCost={appConfig.lifeRefillCost}
          rewardedAdsEnabled={appConfig.rewardedAdsEnabled}
          onRefillFree={triggerLivesRewardAd}
          onRefillWithCoins={() => {
            soundEngine.playCoin();
            setProgress((p) => ({
              ...p,
              coins: Math.max(0, p.coins - appConfig.lifeRefillCost),
            }));
            setHearts(MAX_HEARTS);
            setModal(null);
            showToast('Full Hearts Restored!');
          }}
          onRetryFresh={handleRestart}
        />
      )}

      {modal === 'PAUSED' && (
        <PausedModal
          soundEnabled={progress.soundEnabled}
          musicEnabled={progress.musicEnabled}
          onResume={() => {
            soundEngine.playClick();
            setModal(null);
          }}
          onRestart={handleRestart}
          onHome={() => {
            soundEngine.playClick();
            clearVictoryTimer();
            setModal(null);
            setScreen('HOME');
          }}
          onToggleSound={() =>
            setProgress((p) => ({ ...p, soundEnabled: !p.soundEnabled }))
          }
          onToggleMusic={() => {
            soundEngine.unlockAudio();
            setProgress((p) => ({ ...p, musicEnabled: !p.musicEnabled }));
          }}
        />
      )}

      {modal === 'SETTINGS' && (
        <SettingsModal
          progress={progress}
          appConfig={appConfig}
          isAdmin={isAdmin}
          adFreeRemainingMs={adFreeRemainingMs}
          onToggleSound={() =>
            setProgress((p) => ({ ...p, soundEnabled: !p.soundEnabled }))
          }
          onToggleMusic={() => {
            soundEngine.unlockAudio();
            setProgress((p) => ({ ...p, musicEnabled: !p.musicEnabled }));
          }}
          onToggleVibration={() =>
            setProgress((p) => ({
              ...p,
              vibrationEnabled: !p.vibrationEnabled,
            }))
          }
          onWatchRemoveAds1Hr={triggerRemoveAdsRewardAd}
          onOpenThemes={() => {
            soundEngine.playClick();
            setModal(null);
            setThemesReturnScreen(screen);
            setScreen('THEMES');
          }}
          onOpenRateUs={() => {
            soundEngine.playClick();
            setModal('RATE_US');
          }}
          onOpenLegal={() => {
            soundEngine.playClick();
            setModal('LEGAL');
          }}
          onOpenAdmin={() => {
            soundEngine.playClick();
            setModal(null);
            setScreen('ADMIN');
          }}
          onClose={() => {
            soundEngine.playClick();
            setModal(null);
          }}
        />
      )}

      {modal === 'REWARDS' && (
        <RewardsModal
          mascotSkin={progress.mascotSkin}
          rewardCoinsAmount={appConfig.rewardedCoinsAmount}
          adsActive={rewardedAdsAvailable}
          adFreeRemainingMs={adFreeRemainingMs}
          onWatchRewardAd={triggerCoinRewardAd}
          onWatchRemoveAds1Hr={triggerRemoveAdsRewardAd}
          onClose={() => {
            soundEngine.playClick();
            setModal(null);
          }}
        />
      )}

      {modal === 'RATE_US' && (
        <RateUsModal
          mascotSkin={progress.mascotSkin}
          onSubmitRating={(stars) => {
            soundEngine.playCoin();
            const bonus = progress.hasRated ? 0 : 100;
            setProgress((p) => ({
              ...p,
              hasRated: true,
              coins: p.coins + bonus,
            }));
            showToast(
              bonus > 0
                ? `Thanks for ${stars}★! +100 Bonus Coins!`
                : `Thanks for rating ${stars}★!`
            );
            setModal(null);
          }}
          onClose={() => {
            soundEngine.playClick();
            setModal(null);
          }}
        />
      )}

      {modal === 'LEGAL' && (
        <LegalModal
          appConfig={appConfig}
          onClose={() => {
            soundEngine.playClick();
            setModal(null);
          }}
        />
      )}

      {/* Full-Screen Interactive Live / Test Ad Player */}
      {activeTestAd && (
        <TestAdOverlay
          ad={activeTestAd}
          serverAdConfig={serverAdConfig}
          forceTestMode={appConfig.forceTestAds}
          onClose={() => setActiveTestAd(null)}
        />
      )}
    </main>
  );
}
