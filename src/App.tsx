import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Hand, Wrench, X } from 'lucide-react';
import { AdminPanelScreen } from './components/AdminPanelScreen';
import { FloatingArrowsBackdrop } from './components/GameArt';
import {
  AUTO_CLEAR_COST,
  GameHUD,
  SHIELD_BOOSTER_COST,
} from './components/GameHUD';
import {
  DailyRewardModal,
  LegalModal,
  OutOfLivesModal,
  PausedModal,
  RateUsModal,
  SettingsModal,
  VictoryModal,
} from './components/GameModals';
import { HomeScreen } from './components/HomeScreen';
import { JourneyScreen } from './components/JourneyScreen';
import {
  AdConsentChoice,
  AdConsentModal,
  SplashScreenOverlay,
} from './components/LaunchOverlays';
import { LeaderboardScreen } from './components/LeaderboardScreen';
import { MissionsModal } from './components/MissionsModal';
import { ModeSelectScreen } from './components/ModeSelectScreen';
import { ShareCardModal } from './components/ShareCardModal';
import { AD_FREE_24H_COIN_COST, StoreModal } from './components/StoreModal';
import {
  FALLBACK_SERVER_AD_CONFIG,
  TestAdConfig,
  TestAdOverlay,
  TestBannerAd,
} from './components/TestAdOverlay';
import { ProfileScreen, ThemesScreen } from './components/ThemesAndProfile';
import {
  AnalyticsStatus,
  applyAnalyticsConsent,
  getAnalyticsStatus,
  initAnalytics,
  subscribeAnalyticsStatus,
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
  openNativePrivacyOptions,
  requestNativeAdConsent,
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
import {
  getClaimableMissionsSummary,
  loadMissionsStore,
  MissionsStore,
  normalizeMissionsForToday,
  saveMissionsStore,
} from './game/missions';
import {
  getPremiumThemeSpec,
  loadPremiumThemesStore,
  PremiumThemeId,
  PremiumThemesStore,
  savePremiumThemesStore,
} from './game/premiumThemes';
import { ArrowBoardEngine } from './game/renderer';
import { ShareCardPayload } from './game/shareCard';
import {
  getArrowShopItem,
  getSkyShopItem,
  loadShopStore,
  MASCOT_SHOP_ITEMS,
  saveShopStore,
  ShopArrowId,
  ShopSkyId,
  ShopStore,
  toFirestoreArrowTheme,
  toFirestoreBgTheme,
} from './game/shopCatalog';
import {
  getBossBonusCoins,
  getStreakBonusInfo,
  loadWinStreak,
  saveWinStreak,
  WinStreakState,
} from './game/streak';
import {
  AppConfig,
  ArrowData,
  AvatarId,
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
const AD_CONSENT_STORAGE_KEY = 'arrow_escape_ad_consent_v1';
const TUTORIAL_STORAGE_KEY = 'arrow_escape_tutorial_v1';
const MAX_HEARTS = 3;
const AD_FREE_DURATION_MS = 60 * 60 * 1000; // 1 hour ad-free per Rewarded Ad
const AD_FREE_24H_DURATION_MS = 24 * 60 * 60 * 1000; // 24 hours ad-free via coins

function loadTutorialDone(savedProgress: SavedProgress): boolean {
  if (savedProgress.levels[1]?.completed || savedProgress.highestUnlocked > 1) {
    return true;
  }
  try {
    return localStorage.getItem(TUTORIAL_STORAGE_KEY) === 'done';
  } catch {
    return false;
  }
}

function loadSavedAdConsent(): AdConsentChoice | null {
  try {
    const val = localStorage.getItem(AD_CONSENT_STORAGE_KEY);
    if (val === 'personalized' || val === 'non_personalized') {
      return val;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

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
  const [missions, setMissions] = useState<MissionsStore>(() =>
    loadMissionsStore()
  );
  const [winStreak, setWinStreak] = useState<WinStreakState>(() =>
    loadWinStreak()
  );
  const [premiumThemes, setPremiumThemes] = useState<PremiumThemesStore>(() =>
    loadPremiumThemesStore()
  );
  const [trialPremiumTheme, setTrialPremiumTheme] =
    useState<PremiumThemeId | null>(null);
  const [shopStore, setShopStore] = useState<ShopStore>(() =>
    loadShopStore(
      progress.arrowTheme,
      progress.bgTheme,
      progress.unlockedSkins.includes('golden')
    )
  );
  const [trialMascot, setTrialMascot] = useState<MascotSkinId | null>(null);
  const [trialArrow, setTrialArrow] = useState<ShopArrowId | null>(null);
  const [trialSky, setTrialSky] = useState<ShopSkyId | null>(null);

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

  const [screen, setScreen] = useState<ScreenId>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('admin') === '1' || window.location.hash === '#admin') {
        return 'ADMIN';
      }
    }
    return 'HOME';
  });
  const [maintenanceSecretTaps, setMaintenanceSecretTaps] = useState<number>(0);
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [adConsent, setAdConsent] = useState<AdConsentChoice | null>(() =>
    loadSavedAdConsent()
  );
  const [nativeUmpHandled, setNativeUmpHandled] = useState<boolean>(false);
  const [showConsentModal, setShowConsentModal] = useState<boolean>(false);
  const [modal, setModal] = useState<ModalId>(null);
  const [sharePayload, setSharePayload] = useState<ShareCardPayload | null>(
    null
  );
  const [activeTestAd, setActiveTestAd] = useState<TestAdConfig | null>(null);
  const [themesReturnScreen, setThemesReturnScreen] = useState<ScreenId>('HOME');
  const [leaderboardReturnScreen, setLeaderboardReturnScreen] =
    useState<ScreenId>('HOME');
  const [toast, setToast] = useState<string | null>(null);

  const [level, setLevel] = useState<LevelData>(() => getCampaignLevel(1));
  const [activeArrows, setActiveArrows] = useState<ArrowData[]>([]);
  const [hearts, setHearts] = useState<number>(MAX_HEARTS);
  const [shieldActive, setShieldActive] = useState<boolean>(false);
  const [hint, setHint] = useState<HintState | null>(null);
  const [tutorialDone, setTutorialDone] = useState<boolean>(() =>
    loadTutorialDone(progress)
  );
  const [tutorialClears, setTutorialClears] = useState<number>(0);
  const [undoStack, setUndoStack] = useState<MoveRecord[]>([]);
  const [zoom, setZoom] = useState<number>(1);
  const [lastVictoryCoins, setLastVictoryCoins] = useState<number>(100);
  const [lastBossBonus, setLastBossBonus] = useState<number>(0);
  const [lastChestBonus, setLastChestBonus] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<ArrowBoardEngine | null>(null);
  const activeArrowsRef = useRef<ArrowData[]>(activeArrows);
  const levelRef = useRef<LevelData>(level);
  const heartsRef = useRef<number>(hearts);
  const shieldActiveRef = useRef<boolean>(shieldActive);
  const tutorialDoneRef = useRef<boolean>(tutorialDone);
  const tutorialClearsRef = useRef<number>(tutorialClears);
  const winStreakRef = useRef<WinStreakState>(winStreak);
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
  shieldActiveRef.current = shieldActive;
  tutorialDoneRef.current = tutorialDone;
  tutorialClearsRef.current = tutorialClears;
  winStreakRef.current = winStreak;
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
  const missionsSummary = getClaimableMissionsSummary(missions, progress);

  useEffect(() => {
    saveMissionsStore(missions);
  }, [missions]);

  useEffect(() => {
    saveWinStreak(winStreak);
  }, [winStreak]);

  useEffect(() => {
    savePremiumThemesStore(premiumThemes);
  }, [premiumThemes]);

  useEffect(() => {
    saveShopStore(shopStore);
  }, [shopStore]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  const completeTutorial = useCallback((skipped: boolean = false) => {
    if (tutorialDoneRef.current) return;
    tutorialDoneRef.current = true;
    setTutorialDone(true);
    try {
      localStorage.setItem(TUTORIAL_STORAGE_KEY, 'done');
    } catch {
      // Ignore storage errors
    }
    trackEvent('tutorial_complete', {
      skipped,
      level_number: 1,
      platform: getNativePlatform(),
    });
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

  // Load global admin AppConfig, server secret Ad IDs, Google Analytics 4, and AdMob UMP Consent on startup
  useEffect(() => {
    void loadAppConfig().then((cfg) => setAppConfig(cfg));
    void refreshServerAdConfig();
    const unsubAnalytics = subscribeAnalyticsStatus((status) =>
      setAnalyticsStatus(status)
    );
    void initAnalytics().then((status) => {
      setAnalyticsStatus(status);
      const saved = loadSavedAdConsent();
      if (saved) {
        applyAnalyticsConsent(saved === 'personalized');
      }
    });

    if (isNativeApp()) {
      void requestNativeAdConsent().then((res) => {
        if (res.handledByNativeUmp) {
          setNativeUmpHandled(true);
        } else if (!loadSavedAdConsent()) {
          setShowConsentModal(true);
        }
      });
    } else if (!loadSavedAdConsent()) {
      setShowConsentModal(true);
    }

    return () => {
      unsubAnalytics();
    };
  }, [refreshServerAdConfig]);

  const handleSelectAdConsent = useCallback(
    (choice: AdConsentChoice) => {
      soundEngine.playClick();
      setAdConsent(choice);
      setShowConsentModal(false);
      try {
        localStorage.setItem(AD_CONSENT_STORAGE_KEY, choice);
      } catch {
        // Ignore storage errors
      }
      applyAnalyticsConsent(choice === 'personalized');
      trackEvent('ad_consent_updated', {
        choice,
        platform: getNativePlatform(),
      });
      showToast(
        choice === 'personalized'
          ? 'Personalized ads enabled.'
          : 'Non-personalized ads enabled.'
      );
    },
    [showToast]
  );

  const handleOpenAdPrivacy = useCallback(async () => {
    soundEngine.playClick();
    setModal(null);
    if (isNativeApp()) {
      const opened = await openNativePrivacyOptions();
      if (opened) return;
    }
    setShowConsentModal(true);
  }, []);

  // Track GA4 screen_view whenever screen changes
  useEffect(() => {
    trackScreenView(screen, getNativePlatform());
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
        if (merged.levels[1]?.completed || merged.highestUnlocked > 1) {
          tutorialDoneRef.current = true;
          setTutorialDone(true);
          try {
            localStorage.setItem(TUTORIAL_STORAGE_KEY, 'done');
          } catch {
            // Ignore storage errors
          }
        }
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
    setShieldActive(false);
    setHint(null);
    setTutorialClears(0);
    setUndoStack([]);
    setModal(null);
    setScreen('PLAYING');
    trackEvent('level_start', {
      level_number: nextLevel.levelNumber,
      mode: gameModeRef.current,
      is_daily: Boolean(nextLevel.isDaily),
      is_endless: Boolean(nextLevel.isEndless),
      is_boss: Boolean(nextLevel.isBoss),
    });
    if (nextLevel.isBoss) {
      showToast(
        nextLevel.bossTier === 'super'
          ? 'SUPER BOSS STAGE! +300 Bonus Coins!'
          : 'BOSS STAGE! +150 Bonus Coins!'
      );
    }
    window.requestAnimationFrame(() => {
      engineRef.current?.setLevel(nextLevel, nextLevel.arrows, true);
    });
  }, [showToast]);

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
  const consentResolved =
    !appConfig.adsEnabled || adConsent !== null || nativeUmpHandled;
  const nonPersonalizedAds = adConsent === 'non_personalized';
  // Banner & Interstitial ads pause during the 1-hour rewarded Ad-Free window or before UMP/GDPR consent
  const passiveAdsActive =
    appConfig.adsEnabled && !isAdFreeActive && consentResolved && !showSplash;
  // Voluntary Rewarded Ads remain available for coins, lives, and ad removal
  const rewardedAdsAvailable =
    appConfig.adsEnabled && appConfig.rewardedAdsEnabled;
  const shouldUseTestAdIds =
    appConfig.forceTestAds || serverAdConfig.mode !== 'live';

  // Native Capacitor AdMob bottom banner lifecycle (wait until live server config + consent resolve)
  useEffect(() => {
    if (!isNativeApp() || !serverAdConfigLoaded) return;
    const showBanner =
      passiveAdsActive &&
      appConfig.bannerAdsEnabled &&
      screen !== 'PLAYING' &&
      screen !== 'ADMIN';

    if (showBanner) {
      void showNativeBannerAd(
        serverAdConfig.units.banner,
        shouldUseTestAdIds,
        nonPersonalizedAds
      );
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
    nonPersonalizedAds,
  ]);

  const triggerRemoveAdsRewardAd = useCallback(() => {
    soundEngine.playClick();
    setModal(null);

    const grantAdFree1Hr = () => {
      const now = Date.now();
      soundEngine.playCoin();
      triggerNativeHaptic('success', progressRef.current.vibrationEnabled);
      setNowMs(now);
      setProgress((p) => ({
        ...p,
        adFreeUntil: Math.max(now, p.adFreeUntil) + AD_FREE_DURATION_MS,
      }));
      void hideNativeBannerAd();
      trackEvent('ad_reward_claimed', {
        reward_type: 'ad_free_1hr',
        duration_minutes: 60,
        platform: getNativePlatform(),
      });
      showToast('Ad-Free Extended by 1 Hour!');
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
          shouldUseTestAdIds,
          nonPersonalizedAds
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
    nonPersonalizedAds,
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
          shouldUseTestAdIds,
          nonPersonalizedAds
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
    nonPersonalizedAds,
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
          shouldUseTestAdIds,
          nonPersonalizedAds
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
    nonPersonalizedAds,
    showToast,
  ]);

  const triggerShopTrialAd = useCallback(
    (
      rewardGoal: string,
      itemId: string,
      itemLabel: string,
      onGrant: () => void
    ) => {
      soundEngine.playClick();
      const applyGrant = () => {
        soundEngine.playCoin();
        triggerNativeHaptic('success', progressRef.current.vibrationEnabled);
        onGrant();
        trackEvent('ad_reward_claimed', {
          reward_type: rewardGoal,
          item_id: itemId,
          platform: getNativePlatform(),
        });
        showToast(`${itemLabel} Trial Activated!`);
      };

      if (rewardedAdsAvailable) {
        trackEvent('ad_impression', {
          ad_type: 'rewarded',
          reward_goal: rewardGoal,
          item_id: itemId,
          ad_mode: shouldUseTestAdIds ? 'test' : 'live',
          platform: getNativePlatform(),
        });
        if (isNativeApp()) {
          void showNativeRewardedAd(
            serverAdConfig.units.rewarded,
            shouldUseTestAdIds,
            nonPersonalizedAds
          ).then(({ shown, rewarded }) => {
            if (shown) {
              if (rewarded) applyGrant();
            } else {
              setActiveTestAd({
                type: 'rewarded',
                rewardType: 'coins',
                rewardLabel: `Try ${itemLabel} Free`,
                onRewardEarned: applyGrant,
              });
            }
          });
          return;
        }
        setActiveTestAd({
          type: 'rewarded',
          rewardType: 'coins',
          rewardLabel: `Try ${itemLabel} Free`,
          onRewardEarned: applyGrant,
        });
      } else {
        applyGrant();
      }
    },
    [
      rewardedAdsAvailable,
      serverAdConfig.units.rewarded,
      shouldUseTestAdIds,
      nonPersonalizedAds,
      showToast,
    ]
  );

  const triggerTryPremiumThemeAd = useCallback(
    (themeId: PremiumThemeId) => {
      const spec = getPremiumThemeSpec(themeId);
      if (!spec) return;
      triggerShopTrialAd('premium_theme_trial', themeId, spec.name, () => {
        setTrialPremiumTheme(themeId);
      });
    },
    [triggerShopTrialAd]
  );

  const triggerTryMascotAd = useCallback(
    (skin: MascotSkinId) => {
      const item = MASCOT_SHOP_ITEMS.find((m) => m.id === skin);
      triggerShopTrialAd('mascot_trial', skin, item?.label || 'Mascot', () => {
        setTrialMascot(skin);
      });
    },
    [triggerShopTrialAd]
  );

  const triggerTryArrowAd = useCallback(
    (arrowId: ShopArrowId) => {
      const item = getArrowShopItem(arrowId);
      triggerShopTrialAd('arrow_theme_trial', arrowId, item.label, () => {
        setTrialArrow(arrowId);
      });
    },
    [triggerShopTrialAd]
  );

  const triggerTrySkyAd = useCallback(
    (skyId: ShopSkyId) => {
      const item = getSkyShopItem(skyId);
      triggerShopTrialAd('sky_theme_trial', skyId, item.label, () => {
        setTrialSky(skyId);
      });
    },
    [triggerShopTrialAd]
  );

  const effectivePremiumTheme: PremiumThemeId | null =
    trialPremiumTheme ?? premiumThemes.activeId;
  const effectiveArrowId: ShopArrowId = trialArrow ?? shopStore.activeArrowId;
  const effectiveSkyId: ShopSkyId = trialSky ?? shopStore.activeSkyId;
  const effectiveArrowColors = getArrowShopItem(effectiveArrowId).colors;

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

      if (
        !tutorialDoneRef.current &&
        !currentLevel.isDaily &&
        !currentLevel.isEndless &&
        currentLevel.levelNumber === 1
      ) {
        const nextClears = tutorialClearsRef.current + 1;
        tutorialClearsRef.current = nextClears;
        setTutorialClears(nextClears);
        if (nextClears >= 2 || remaining.length === 0) {
          completeTutorial(false);
          if (remaining.length > 0) {
            showToast('Awesome! Clear the rest to win!');
          }
        }
      }

      setMissions((prev) => {
        const norm = normalizeMissionsForToday(prev);
        return {
          ...norm,
          daily: {
            ...norm.daily,
            arrowsEscaped: norm.daily.arrowsEscaped + 1,
          },
          lifetime: {
            ...norm.lifetime,
            arrowsEscaped: norm.lifetime.arrowsEscaped + 1,
          },
        };
      });

      if (remaining.length === 0) {
        const finalHearts = heartsRef.current;
        const earnedStars = Math.max(1, Math.min(3, finalHearts));
        const cfg = appConfigRef.current;
        const baseCoins = currentLevel.isDaily
          ? cfg.dailyChallengeCoins
          : cfg.levelWinCoins;

        clearVictoryTimer();
        victoryTimerRef.current = window.setTimeout(() => {
          const nextStreakCount = winStreakRef.current.current + 1;
          const nextStreakState: WinStreakState = {
            current: nextStreakCount,
            best: Math.max(winStreakRef.current.best, nextStreakCount),
          };
          winStreakRef.current = nextStreakState;
          setWinStreak(nextStreakState);

          const streakInfo = getStreakBonusInfo(nextStreakCount);
          const bossBonus = getBossBonusCoins(currentLevel.bossTier);
          const multipliedBaseCoins = Math.round(baseCoins * streakInfo.multiplier);
          const winTotalBeforeChest = multipliedBaseCoins + bossBonus;

          soundEngine.playVictory();
          triggerNativeHaptic('success', progressRef.current.vibrationEnabled);
          trackEvent('level_complete', {
            level_number: currentLevel.levelNumber,
            stars: earnedStars,
            coins_earned: winTotalBeforeChest,
            mode: gameModeRef.current,
            is_boss: Boolean(currentLevel.isBoss),
            boss_tier: currentLevel.bossTier || 'none',
            win_streak: nextStreakCount,
            streak_multiplier: streakInfo.multiplier,
          });
          clearsSinceAdRef.current += 1;
          setMissions((prev) => {
            const norm = normalizeMissionsForToday(prev);
            const isPerfect = earnedStars >= 3;
            return {
              ...norm,
              daily: {
                ...norm.daily,
                levelsWon: norm.daily.levelsWon + 1,
                perfectWins: norm.daily.perfectWins + (isPerfect ? 1 : 0),
              },
              lifetime: {
                ...norm.lifetime,
                perfectWins: norm.lifetime.perfectWins + (isPerfect ? 1 : 0),
                dailyChallengesDone:
                  norm.lifetime.dailyChallengesDone +
                  (currentLevel.isDaily ? 1 : 0),
              },
            };
          });
          setLastBossBonus(bossBonus);
          setProgress((prev) => {
            const nextChestRaw = prev.chestProgress + 1;
            const chestHit = nextChestRaw >= 5;
            const bonus = chestHit ? cfg.chestBonusCoins : 0;
            const totalAwarded = winTotalBeforeChest + bonus;
            setLastVictoryCoins(totalAwarded);
            setLastChestBonus(chestHit);

            const baseUpdate: SavedProgress = {
              ...prev,
              coins: prev.coins + totalAwarded,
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

      if (
        !tutorialDoneRef.current &&
        !currentLevel.isDaily &&
        !currentLevel.isEndless &&
        currentLevel.levelNumber === 1
      ) {
        showToast('Blocked! Tap the arrow the hand points to.');
      }

      if (shieldActiveRef.current) {
        setShieldActive(false);
        showToast('Shield saved your heart!');
        return;
      }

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
  }, [completeTutorial, showToast]);

  const isTutorialActive =
    screen === 'PLAYING' &&
    !level.isDaily &&
    !level.isEndless &&
    level.levelNumber === 1 &&
    !tutorialDone &&
    modal === null &&
    activeTestAd === null &&
    !showSplash &&
    !showConsentModal &&
    activeArrows.length > 0;

  const tutorialTargetArrowId = useMemo(() => {
    if (!isTutorialActive) return null;
    const target = pickBestHintArrow(activeArrows, level.width, level.height);
    return target ? target.id : null;
  }, [isTutorialActive, activeArrows, level.width, level.height]);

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
      customArrowPalette: effectiveArrowColors,
      premiumTheme: effectivePremiumTheme,
      gameMode: progress.gameMode,
      showSightline: progress.showSightline,
      hint,
      tutorialArrowId: tutorialTargetArrowId,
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
      customArrowPalette: effectiveArrowColors,
      premiumTheme: effectivePremiumTheme,
      gameMode: progress.gameMode,
      showSightline: progress.showSightline,
      hint,
      tutorialArrowId: tutorialTargetArrowId,
      interactive:
        screen === 'PLAYING' && modal === null && activeTestAd === null,
    });
  }, [
    progress.arrowTheme,
    effectiveArrowColors,
    effectivePremiumTheme,
    progress.gameMode,
    progress.showSightline,
    hint,
    tutorialTargetArrowId,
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

  const handleAutoClearBooster = useCallback(() => {
    if (
      screen !== 'PLAYING' ||
      modal !== null ||
      activeTestAd !== null ||
      activeArrows.length === 0
    ) {
      return;
    }
    if (progress.coins < AUTO_CLEAR_COST) {
      soundEngine.playBlocked();
      showToast(`Need ${AUTO_CLEAR_COST} Coins — grab free bonus coins!`);
      setModal('REWARDS');
      return;
    }
    const best = pickBestHintArrow(activeArrows, level.width, level.height);
    if (!best) return;
    setProgress((p) => ({
      ...p,
      coins: Math.max(0, p.coins - AUTO_CLEAR_COST),
    }));
    trackEvent('booster_used', {
      booster_type: 'auto_clear',
      cost: AUTO_CLEAR_COST,
      level_number: level.levelNumber,
    });
    handleArrowTap(best.id);
    showToast('Arrow Zapped! ⚡');
  }, [
    screen,
    modal,
    activeTestAd,
    activeArrows,
    progress.coins,
    level.width,
    level.height,
    level.levelNumber,
    handleArrowTap,
    showToast,
  ]);

  const handleActivateShieldBooster = useCallback(() => {
    if (
      screen !== 'PLAYING' ||
      modal !== null ||
      activeTestAd !== null ||
      shieldActive
    ) {
      return;
    }
    if (progress.coins < SHIELD_BOOSTER_COST) {
      soundEngine.playBlocked();
      showToast(`Need ${SHIELD_BOOSTER_COST} Coins — grab free bonus coins!`);
      setModal('REWARDS');
      return;
    }
    soundEngine.playCoin();
    triggerNativeHaptic('medium', progress.vibrationEnabled);
    setProgress((p) => ({
      ...p,
      coins: Math.max(0, p.coins - SHIELD_BOOSTER_COST),
    }));
    setShieldActive(true);
    trackEvent('booster_used', {
      booster_type: 'shield',
      cost: SHIELD_BOOSTER_COST,
      level_number: level.levelNumber,
    });
    showToast('Mistake Shield Active! 🛡️');
  }, [
    screen,
    modal,
    activeTestAd,
    shieldActive,
    progress.coins,
    progress.vibrationEnabled,
    level.levelNumber,
    showToast,
  ]);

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
          shouldUseTestAdIds,
          nonPersonalizedAds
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
    nonPersonalizedAds,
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

  const activePremiumSpec = getPremiumThemeSpec(effectivePremiumTheme);
  const bgClass = activePremiumSpec
    ? activePremiumSpec.bgClass
    : getSkyShopItem(effectiveSkyId).cssClass;

  return (
    <main
      className={`relative flex h-dvh w-screen flex-col overflow-hidden ${bgClass}`}
    >
      <FloatingArrowsBackdrop />

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-3 z-[70] flex justify-center px-3">
          <button
            type="button"
            onClick={() => setToast(null)}
            className="pointer-events-auto animate-pop-in w-fit max-w-[340px] rounded-2xl border-2 border-white/95 bg-gradient-to-b from-[#5B21B6] to-[#3B0F7A] px-4 py-2.5 text-center font-display text-xs font-bold leading-snug text-white shadow-[0_10px_24px_rgba(30,10,70,0.42)] sm:max-w-sm sm:text-sm"
          >
            {toast}
          </button>
        </div>
      )}

      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* Maintenance Mode Gate for non-admin players */}
        {appConfig.maintenanceMode && !isAdmin && screen !== 'ADMIN' ? (
          <div className="relative z-20 flex flex-1 flex-col items-center justify-center p-6 text-center">
            <div className="card-glossy flex w-full max-w-sm flex-col items-center rounded-[34px] px-6 py-8">
              <div
                onClick={() => {
                  const next = maintenanceSecretTaps + 1;
                  if (next >= 5) {
                    setMaintenanceSecretTaps(0);
                    if (user && !isAdmin) {
                      void handleSwitchGoogleAccount();
                    } else {
                      setScreen('ADMIN');
                    }
                  } else {
                    setMaintenanceSecretTaps(next);
                  }
                }}
                className="mb-3 flex h-16 w-16 select-none items-center justify-center rounded-full bg-amber-100 text-amber-600 shadow-inner"
              >
                <Wrench className="h-8 w-8" />
              </div>
              <h1 className="font-display text-2xl font-extrabold text-[#3B1872]">
                Under Maintenance
              </h1>
              <p className="mt-2 text-sm font-semibold text-slate-600">
                {appConfig.maintenanceMessage ||
                  'We are updating the game right now. Please check back soon!'}
              </p>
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
                claimableMissionsCount={missionsSummary.totalClaimable}
                winStreak={winStreak.current}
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
                onOpenMissions={() => {
                  soundEngine.playClick();
                  setMissions((m) => normalizeMissionsForToday(m));
                  setModal('MISSIONS');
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
            onShareRank={(rank, totalStars) => {
              soundEngine.playClick();
              setSharePayload({
                kind: 'rank',
                playerName: progress.playerName,
                headline: rank ? `RANK #${rank} GLOBAL` : `LEVEL ${progress.highestUnlocked}`,
                subline: `${Object.values(progress.levels).filter((l) => l.completed).length} Levels Cleared · Arrow Escape`,
                stars: 0,
                totalStars,
                highestLevel: progress.highestUnlocked,
                rank,
              });
            }}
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

        {/* 5. THEMES / PREMIUM THEMES STUDIO */}
        {screen === 'THEMES' && (
          <ThemesScreen
            progress={progress}
            activePremiumTheme={effectivePremiumTheme}
            unlockedPremiumThemes={premiumThemes.unlockedIds}
            trialPremiumTheme={trialPremiumTheme}
            unlockedMascots={shopStore.unlockedMascots}
            trialMascot={trialMascot}
            activeArrowId={effectiveArrowId}
            unlockedArrows={shopStore.unlockedArrows}
            trialArrow={trialArrow}
            activeSkyId={effectiveSkyId}
            unlockedSkies={shopStore.unlockedSkies}
            trialSky={trialSky}
            rewardedAdsEnabled={appConfig.rewardedAdsEnabled}
            onApply={(updates: {
              mascotSkin: MascotSkinId;
              arrowId: ShopArrowId;
              skyId: ShopSkyId;
              premiumTheme: PremiumThemeId | null;
            }) => {
              soundEngine.playCoin();
              setProgress((p) => ({
                ...p,
                mascotSkin: updates.mascotSkin,
                arrowTheme: toFirestoreArrowTheme(updates.arrowId),
                bgTheme: toFirestoreBgTheme(updates.skyId),
              }));
              setShopStore((prev) => ({
                ...prev,
                activeArrowId: prev.unlockedArrows.includes(updates.arrowId)
                  ? updates.arrowId
                  : prev.activeArrowId,
                activeSkyId: prev.unlockedSkies.includes(updates.skyId)
                  ? updates.skyId
                  : prev.activeSkyId,
              }));
              if (updates.premiumTheme === null) {
                setTrialPremiumTheme(null);
                setPremiumThemes((prev) => ({ ...prev, activeId: null }));
                showToast('Theme Applied!');
              } else if (
                premiumThemes.unlockedIds.includes(updates.premiumTheme)
              ) {
                setTrialPremiumTheme(null);
                setPremiumThemes((prev) => ({
                  ...prev,
                  activeId: updates.premiumTheme,
                }));
                const spec = getPremiumThemeSpec(updates.premiumTheme);
                showToast(`${spec?.name || 'Premium'} Theme Applied!`);
              } else if (trialPremiumTheme === updates.premiumTheme) {
                const spec = getPremiumThemeSpec(updates.premiumTheme);
                showToast(`${spec?.name || 'Premium'} Trial Active!`);
              }
              setScreen(themesReturnScreen);
            }}
            onUnlockMascot={(skin, cost) => {
              const item = MASCOT_SHOP_ITEMS.find((m) => m.id === skin);
              soundEngine.playCoin();
              triggerNativeHaptic('success', progress.vibrationEnabled);
              setProgress((p) => ({
                ...p,
                coins: Math.max(0, p.coins - cost),
                mascotSkin: skin,
                unlockedSkins: p.unlockedSkins.includes(skin)
                  ? p.unlockedSkins
                  : [...p.unlockedSkins, skin],
              }));
              setTrialMascot(null);
              setShopStore((prev) => ({
                ...prev,
                unlockedMascots: prev.unlockedMascots.includes(skin)
                  ? prev.unlockedMascots
                  : [...prev.unlockedMascots, skin],
              }));
              trackEvent('shop_item_unlocked', {
                category: 'mascot',
                item_id: skin,
                cost,
              });
              showToast(`${item?.label || 'Mascot'} Unlocked!`);
            }}
            onTryMascotAd={triggerTryMascotAd}
            onUnlockArrow={(arrowId, cost) => {
              const item = getArrowShopItem(arrowId);
              soundEngine.playCoin();
              triggerNativeHaptic('success', progress.vibrationEnabled);
              setProgress((p) => ({
                ...p,
                coins: Math.max(0, p.coins - cost),
                arrowTheme: toFirestoreArrowTheme(arrowId),
              }));
              setTrialArrow(null);
              setTrialPremiumTheme(null);
              setPremiumThemes((prev) => ({ ...prev, activeId: null }));
              setShopStore((prev) => ({
                ...prev,
                activeArrowId: arrowId,
                unlockedArrows: prev.unlockedArrows.includes(arrowId)
                  ? prev.unlockedArrows
                  : [...prev.unlockedArrows, arrowId],
              }));
              trackEvent('shop_item_unlocked', {
                category: 'arrows',
                item_id: arrowId,
                cost,
              });
              showToast(`${item.label} Arrows Unlocked!`);
            }}
            onTryArrowAd={triggerTryArrowAd}
            onUnlockSky={(skyId, cost) => {
              const item = getSkyShopItem(skyId);
              soundEngine.playCoin();
              triggerNativeHaptic('success', progress.vibrationEnabled);
              setProgress((p) => ({
                ...p,
                coins: Math.max(0, p.coins - cost),
                bgTheme: toFirestoreBgTheme(skyId),
              }));
              setTrialSky(null);
              setTrialPremiumTheme(null);
              setPremiumThemes((prev) => ({ ...prev, activeId: null }));
              setShopStore((prev) => ({
                ...prev,
                activeSkyId: skyId,
                unlockedSkies: prev.unlockedSkies.includes(skyId)
                  ? prev.unlockedSkies
                  : [...prev.unlockedSkies, skyId],
              }));
              trackEvent('shop_item_unlocked', {
                category: 'sky',
                item_id: skyId,
                cost,
              });
              showToast(`${item.label} Sky Unlocked!`);
            }}
            onTrySkyAd={triggerTrySkyAd}
            onUnlockPremiumTheme={(themeId, cost) => {
              const spec = getPremiumThemeSpec(themeId);
              soundEngine.playCoin();
              triggerNativeHaptic('success', progress.vibrationEnabled);
              setProgress((p) => ({
                ...p,
                coins: Math.max(0, p.coins - cost),
              }));
              setTrialPremiumTheme(null);
              setPremiumThemes((prev) => ({
                activeId: themeId,
                unlockedIds: prev.unlockedIds.includes(themeId)
                  ? prev.unlockedIds
                  : [...prev.unlockedIds, themeId],
              }));
              trackEvent('premium_theme_unlocked', {
                theme_id: themeId,
                cost,
                platform: getNativePlatform(),
              });
              showToast(`${spec?.name || 'Premium'} Theme Unlocked!`);
            }}
            onTryPremiumThemeAd={triggerTryPremiumThemeAd}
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
              shieldActive={shieldActive}
              winStreak={winStreak.current}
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
              onAutoClear={handleAutoClearBooster}
              onActivateShield={handleActivateShieldBooster}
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

            {isTutorialActive && (
              <div className="pointer-events-none fixed inset-x-0 top-[4.65rem] z-30 flex justify-center px-3 sm:top-[5.15rem]">
                <div className="flex max-w-md items-center gap-2 rounded-full border-2 border-emerald-300 bg-white/95 py-1.5 pl-2.5 pr-1.5 shadow-[0_6px_0_rgba(16,185,129,0.28),0_12px_24px_rgba(15,23,42,0.18)] backdrop-blur-sm">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-inner">
                    <Hand className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-xs font-extrabold tracking-tight text-slate-800 sm:text-sm">
                    {tutorialClears === 0
                      ? 'Tap the highlighted arrow to glide it out!'
                      : 'Nice! Tap 1 more free arrow!'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      soundEngine.playClick();
                      completeTutorial(true);
                    }}
                    className="pointer-events-auto ml-1 flex items-center gap-0.5 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-500 transition hover:bg-slate-200 hover:text-slate-700 active:scale-95"
                    aria-label="Skip tutorial"
                  >
                    <span>Skip</span>
                    <X className="h-3 w-3" />
                  </button>
                </div>
              </div>
            )}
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
          bossBonusCoins={lastBossBonus}
          winStreak={winStreak.current}
          chestProgress={progress.chestProgress}
          chestBonusAwarded={lastChestBonus}
          hasNextLevel={
            !level.isEndless &&
            !level.isDaily &&
            (appConfig.infiniteLevelsEnabled || level.levelNumber < 24)
          }
          onNextLevel={handleNextAfterVictory}
          onReplay={handleRestart}
          onShare={() => {
            soundEngine.playClick();
            const totalStars = Object.values(progress.levels).reduce(
              (sum, l) => sum + (l?.completed ? l.bestStars || 0 : 0),
              0
            );
            setSharePayload({
              kind: 'victory',
              playerName: progress.playerName,
              headline: level.isDaily
                ? 'DAILY CHALLENGE!'
                : level.isEndless
                ? 'ENDLESS BOARD!'
                : level.bossTier === 'super'
                ? `SUPER BOSS ${level.levelNumber} CLEARED!`
                : level.isBoss
                ? `BOSS LEVEL ${level.levelNumber} CLEARED!`
                : `LEVEL ${level.levelNumber} CLEARED!`,
              subline:
                winStreak.current >= 2
                  ? `${winStreak.current} Win Streak · Arrow Escape`
                  : progress.gameMode === 'bird_escape'
                  ? 'Bird Escape Mode · Arrow Escape'
                  : 'Arrow Out Mode · Arrow Escape',
              stars: Math.max(1, Math.min(3, hearts)),
              totalStars,
              highestLevel: progress.highestUnlocked,
              coinsEarned: lastVictoryCoins,
            });
          }}
        />
      )}

      {modal === 'OUT_OF_LIVES' && (
        <OutOfLivesModal
          coins={progress.coins}
          refillCost={appConfig.lifeRefillCost}
          winStreak={winStreak.current}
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
          onRetryFresh={() => {
            if (winStreakRef.current.current > 0) {
              const reset: WinStreakState = {
                current: 0,
                best: winStreakRef.current.best,
              };
              winStreakRef.current = reset;
              setWinStreak(reset);
            }
            handleRestart();
          }}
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
          onOpenAdPrivacy={() => {
            void handleOpenAdPrivacy();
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
        <StoreModal
          mascotSkin={progress.mascotSkin}
          coins={progress.coins}
          rewardCoinsAmount={appConfig.rewardedCoinsAmount}
          adsActive={rewardedAdsAvailable}
          adFreeRemainingMs={adFreeRemainingMs}
          onWatchRewardAd={triggerCoinRewardAd}
          onWatchRemoveAds1Hr={triggerRemoveAdsRewardAd}
          onBuyAdFree24HrWithCoins={() => {
            if (progress.coins < AD_FREE_24H_COIN_COST) {
              soundEngine.playBlocked();
              showToast(
                `Need ${AD_FREE_24H_COIN_COST.toLocaleString()} Coins — watch a Rewarded Ad to earn more!`
              );
              return;
            }
            const now = Date.now();
            soundEngine.playCoin();
            triggerNativeHaptic('success', progress.vibrationEnabled);
            setNowMs(now);
            setProgress((p) => ({
              ...p,
              coins: Math.max(0, p.coins - AD_FREE_24H_COIN_COST),
              adFreeUntil:
                Math.max(now, p.adFreeUntil) + AD_FREE_24H_DURATION_MS,
            }));
            void hideNativeBannerAd();
            trackEvent('ad_free_coin_unlock', {
              duration_hours: 24,
              cost_coins: AD_FREE_24H_COIN_COST,
              platform: getNativePlatform(),
            });
            showToast('24-Hour Ad-Free Pass Activated!');
            setModal(null);
          }}
          onTapComingSoonProduct={(sku, label) => {
            soundEngine.playClick();
            trackEvent('vip_interest_click', {
              sku,
              label,
              platform: getNativePlatform(),
            });
            showToast(
              `${label} is launching soon! Use Free Ads or Coins for now.`
            );
          }}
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

      {modal === 'MISSIONS' && (
        <MissionsModal
          missions={missions}
          progress={progress}
          onClaimDailyMission={(missionId, rewardCoins) => {
            soundEngine.playCoin();
            triggerNativeHaptic('success', progress.vibrationEnabled);
            setMissions((prev) => {
              const norm = normalizeMissionsForToday(prev);
              if (norm.daily.claimedIds.includes(missionId)) return norm;
              return {
                ...norm,
                daily: {
                  ...norm.daily,
                  claimedIds: [...norm.daily.claimedIds, missionId],
                },
              };
            });
            setProgress((p) => ({ ...p, coins: p.coins + rewardCoins }));
            trackEvent('mission_claimed', {
              mission_id: missionId,
              coins: rewardCoins,
            });
            showToast(`+${rewardCoins} Coins Claimed!`);
          }}
          onClaimDailyBonusChest={(rewardCoins) => {
            soundEngine.playCoin();
            triggerNativeHaptic('success', progress.vibrationEnabled);
            setMissions((prev) => {
              const norm = normalizeMissionsForToday(prev);
              if (norm.daily.bonusChestClaimed) return norm;
              return {
                ...norm,
                daily: {
                  ...norm.daily,
                  bonusChestClaimed: true,
                },
              };
            });
            setProgress((p) => ({ ...p, coins: p.coins + rewardCoins }));
            trackEvent('mission_claimed', {
              mission_id: 'daily_bonus_chest',
              coins: rewardCoins,
            });
            showToast(`Bonus Chest Opened! +${rewardCoins} Coins!`);
          }}
          onClaimAchievement={(achievementId, rewardCoins) => {
            soundEngine.playCoin();
            triggerNativeHaptic('success', progress.vibrationEnabled);
            setMissions((prev) => {
              if (prev.claimedAchievementIds.includes(achievementId)) {
                return prev;
              }
              return {
                ...prev,
                claimedAchievementIds: [
                  ...prev.claimedAchievementIds,
                  achievementId,
                ],
              };
            });
            setProgress((p) => ({ ...p, coins: p.coins + rewardCoins }));
            trackEvent('achievement_claimed', {
              achievement_id: achievementId,
              coins: rewardCoins,
            });
            showToast(`Badge Claimed! +${rewardCoins} Coins!`);
          }}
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

      {/* GDPR / AdMob UMP Ad Privacy Consent Dialog (shown after splash until chosen) */}
      {!showSplash &&
        showConsentModal &&
        appConfig.adsEnabled &&
        modal !== 'LEGAL' &&
        screen !== 'ADMIN' && (
          <AdConsentModal
            currentChoice={adConsent}
            onSelectChoice={handleSelectAdConsent}
            onOpenPrivacyPolicy={() => {
              soundEngine.playClick();
              setModal('LEGAL');
            }}
          />
        )}

      {/* Visual Social / WhatsApp Score Card Share Modal */}
      {sharePayload && (
        <ShareCardModal
          payload={sharePayload}
          onShared={(method) => {
            trackEvent('share', {
              method,
              content_type: sharePayload.kind,
              platform: getNativePlatform(),
            });
            showToast(
              method === 'download_png'
                ? 'Score Card PNG saved!'
                : method === 'copy_link'
                ? 'Challenge link copied!'
                : 'Thanks for sharing Arrow Escape!'
            );
          }}
          onClose={() => {
            soundEngine.playClick();
            setSharePayload(null);
          }}
        />
      )}

      {/* Play Store Glossy Launch Splash Screen */}
      {showSplash && (
        <SplashScreenOverlay onFinished={() => setShowSplash(false)} />
      )}
    </main>
  );
}
