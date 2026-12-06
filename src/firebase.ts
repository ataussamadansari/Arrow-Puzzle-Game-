import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  AdminPlayerRecord,
  AdminRoleRecord,
  AppConfig,
  ArrowThemeId,
  AvatarId,
  BgThemeId,
  GameMode,
  LeaderboardEntry,
  MascotSkinId,
  SavedProgress,
} from './game/types';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'sam.an.vns6@gmail.com';

const app = initializeApp(firebaseConfig);
function createFirestoreDb() {
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}
export const db = createFirestoreDb();
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const DEFAULT_APP_CONFIG: AppConfig = {
  dailyChallengeEnabled: true,
  dailyRewardsEnabled: true,
  leaderboardEnabled: true,
  themesShopEnabled: true,
  birdModeEnabled: true,
  rateUsEnabled: true,
  infiniteLevelsEnabled: true,
  maintenanceMode: false,
  maintenanceMessage:
    'We are tuning new puzzle boards right now. Please check back in a few minutes!',
  announcementBanner: '',
  adsEnabled: true,
  forceTestAds: true,
  bannerAdsEnabled: true,
  interstitialEnabled: true,
  interstitialEveryNLevels: 2,
  rewardedAdsEnabled: true,
  rewardedCoinsAmount: 200,
  levelWinCoins: 100,
  dailyChallengeCoins: 150,
  chestBonusCoins: 250,
  lifeRefillCost: 300,
  privacyPolicyTitle: 'Privacy Policy',
  privacyPolicyContent: `Last Updated: December 2026

1. Information We Collect
When you play Arrow Escape as a guest, your game progress (levels unlocked, stars, coins, themes, and preferences) is stored locally in your browser storage. When you optionally sign in with Google, we store your chosen nickname, selected avatar, and gameplay statistics in Firebase Firestore so your progress stays synced across devices and appears on the Global Leaderboard.

2. Leaderboard Visibility
Only your chosen player nickname, avatar icon, total stars, highest level, and completed level count are visible on the Global Leaderboard. Your email address is never displayed publicly or stored on leaderboard documents.

3. Advertising & Rewarded Units
Arrow Escape may display banner, interstitial, or optional rewarded ads to support free gameplay and bonus coin/life refills. Ad network identifiers are managed securely via server environment configuration.

4. Data Control & Deletion
You can sign out at any time from your Profile screen. To request deletion of your synced cloud save or leaderboard entry, contact the game administrator using the support email below.`,
  termsTitle: 'Terms of Service',
  termsContent: `1. Fair Play
Arrow Escape is designed for fair puzzle gameplay. Automated scripts, score tampering, or abusive nicknames may result in leaderboard removal by an administrator.

2. Virtual Coins & Rewards
Coins, stars, skins, and themes earned in Arrow Escape are virtual in-game items with no real-world monetary value and cannot be exchanged for cash.

3. Service Updates
Game modules, daily rewards, and puzzle availability may be updated or paused during maintenance windows to keep gameplay smooth and reliable.`,
  supportEmail: BOOTSTRAPPED_ADMIN_EMAIL,
};

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isFirestoreOfflineError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code) : '';
  const msg = error instanceof Error ? error.message : String(error);
  return (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    msg.toLowerCase().includes('client is offline') ||
    msg.toLowerCase().includes('could not reach cloud firestore backend')
  );
}

// Startup Firestore connectivity validation
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
testConnection();

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

/* -------------------------------------------------------------------------- */
/* Sanitization Helpers (Synchronized with firebase-blueprint.json & Rules)   */
/* -------------------------------------------------------------------------- */

const VALID_AVATARS: AvatarId[] = [
  'girl_teal',
  'boy_headphones',
  'black_cat',
  'boy_purple',
  'cute_robot',
  'happy_fox',
  'snow_owl',
  'astronaut',
];

const VALID_SKINS: MascotSkinId[] = [
  'cyan',
  'cool_lime',
  'star_purple',
  'rainbow',
  'heart_pink',
  'golden',
];

const VALID_ARROW_THEMES: ArrowThemeId[] = [
  'behance',
  'candy',
  'sunset',
  'lagoon',
  'ink',
];

const VALID_BG_THEMES: BgThemeId[] = [
  'classic',
  'berry',
  'lagoon',
  'twilight',
];

function sanitizeName(raw: string): string {
  const trimmed = (raw || 'Player').trim().slice(0, 20);
  return trimmed.length >= 1 ? trimmed : 'Player';
}

function clampInt(val: number, min: number, max: number): number {
  const n = Math.floor(Number.isFinite(val) ? val : min);
  return Math.max(min, Math.min(max, n));
}

function sanitizeText(raw: string, maxLen: number, fallback = ''): string {
  const trimmed = (typeof raw === 'string' ? raw : fallback).trim().slice(0, maxLen);
  return trimmed.length > 0 ? trimmed : fallback.slice(0, maxLen);
}

export function computeStatsFromProgress(progress: SavedProgress): {
  totalStars: number;
  levelsCompleted: number;
} {
  let totalStars = 0;
  let levelsCompleted = 0;
  for (const rec of Object.values(progress.levels)) {
    if (rec?.completed) {
      levelsCompleted++;
      totalStars += clampInt(rec.bestStars || 0, 0, 3);
    }
  }
  return { totalStars, levelsCompleted };
}

/* -------------------------------------------------------------------------- */
/* Global App Config (/config/app)                                            */
/* -------------------------------------------------------------------------- */

export async function loadAppConfig(): Promise<AppConfig> {
  const path = 'config/app';
  try {
    const snap = await getDoc(doc(db, 'config', 'app'));
    if (!snap.exists()) return DEFAULT_APP_CONFIG;
    const d = snap.data();
    return {
      dailyChallengeEnabled:
        typeof d.dailyChallengeEnabled === 'boolean'
          ? d.dailyChallengeEnabled
          : DEFAULT_APP_CONFIG.dailyChallengeEnabled,
      dailyRewardsEnabled:
        typeof d.dailyRewardsEnabled === 'boolean'
          ? d.dailyRewardsEnabled
          : DEFAULT_APP_CONFIG.dailyRewardsEnabled,
      leaderboardEnabled:
        typeof d.leaderboardEnabled === 'boolean'
          ? d.leaderboardEnabled
          : DEFAULT_APP_CONFIG.leaderboardEnabled,
      themesShopEnabled:
        typeof d.themesShopEnabled === 'boolean'
          ? d.themesShopEnabled
          : DEFAULT_APP_CONFIG.themesShopEnabled,
      birdModeEnabled:
        typeof d.birdModeEnabled === 'boolean'
          ? d.birdModeEnabled
          : DEFAULT_APP_CONFIG.birdModeEnabled,
      rateUsEnabled:
        typeof d.rateUsEnabled === 'boolean'
          ? d.rateUsEnabled
          : DEFAULT_APP_CONFIG.rateUsEnabled,
      infiniteLevelsEnabled:
        typeof d.infiniteLevelsEnabled === 'boolean'
          ? d.infiniteLevelsEnabled
          : DEFAULT_APP_CONFIG.infiniteLevelsEnabled,
      maintenanceMode:
        typeof d.maintenanceMode === 'boolean'
          ? d.maintenanceMode
          : DEFAULT_APP_CONFIG.maintenanceMode,
      maintenanceMessage:
        typeof d.maintenanceMessage === 'string'
          ? d.maintenanceMessage.slice(0, 300)
          : DEFAULT_APP_CONFIG.maintenanceMessage,
      announcementBanner:
        typeof d.announcementBanner === 'string'
          ? d.announcementBanner.slice(0, 240)
          : DEFAULT_APP_CONFIG.announcementBanner,
      adsEnabled:
        typeof d.adsEnabled === 'boolean'
          ? d.adsEnabled
          : DEFAULT_APP_CONFIG.adsEnabled,
      forceTestAds:
        typeof d.forceTestAds === 'boolean'
          ? d.forceTestAds
          : DEFAULT_APP_CONFIG.forceTestAds,
      bannerAdsEnabled:
        typeof d.bannerAdsEnabled === 'boolean'
          ? d.bannerAdsEnabled
          : DEFAULT_APP_CONFIG.bannerAdsEnabled,
      interstitialEnabled:
        typeof d.interstitialEnabled === 'boolean'
          ? d.interstitialEnabled
          : DEFAULT_APP_CONFIG.interstitialEnabled,
      interstitialEveryNLevels:
        typeof d.interstitialEveryNLevels === 'number'
          ? clampInt(d.interstitialEveryNLevels, 1, 10)
          : DEFAULT_APP_CONFIG.interstitialEveryNLevels,
      rewardedAdsEnabled:
        typeof d.rewardedAdsEnabled === 'boolean'
          ? d.rewardedAdsEnabled
          : DEFAULT_APP_CONFIG.rewardedAdsEnabled,
      rewardedCoinsAmount:
        typeof d.rewardedCoinsAmount === 'number'
          ? clampInt(d.rewardedCoinsAmount, 10, 5000)
          : DEFAULT_APP_CONFIG.rewardedCoinsAmount,
      levelWinCoins:
        typeof d.levelWinCoins === 'number'
          ? clampInt(d.levelWinCoins, 10, 2000)
          : DEFAULT_APP_CONFIG.levelWinCoins,
      dailyChallengeCoins:
        typeof d.dailyChallengeCoins === 'number'
          ? clampInt(d.dailyChallengeCoins, 10, 5000)
          : DEFAULT_APP_CONFIG.dailyChallengeCoins,
      chestBonusCoins:
        typeof d.chestBonusCoins === 'number'
          ? clampInt(d.chestBonusCoins, 50, 10000)
          : DEFAULT_APP_CONFIG.chestBonusCoins,
      lifeRefillCost:
        typeof d.lifeRefillCost === 'number'
          ? clampInt(d.lifeRefillCost, 50, 5000)
          : DEFAULT_APP_CONFIG.lifeRefillCost,
      privacyPolicyTitle:
        typeof d.privacyPolicyTitle === 'string' && d.privacyPolicyTitle.trim()
          ? d.privacyPolicyTitle.slice(0, 100)
          : DEFAULT_APP_CONFIG.privacyPolicyTitle,
      privacyPolicyContent:
        typeof d.privacyPolicyContent === 'string' && d.privacyPolicyContent.trim()
          ? d.privacyPolicyContent.slice(0, 10000)
          : DEFAULT_APP_CONFIG.privacyPolicyContent,
      termsTitle:
        typeof d.termsTitle === 'string' && d.termsTitle.trim()
          ? d.termsTitle.slice(0, 100)
          : DEFAULT_APP_CONFIG.termsTitle,
      termsContent:
        typeof d.termsContent === 'string' && d.termsContent.trim()
          ? d.termsContent.slice(0, 10000)
          : DEFAULT_APP_CONFIG.termsContent,
      supportEmail:
        typeof d.supportEmail === 'string'
          ? d.supportEmail.slice(0, 120)
          : DEFAULT_APP_CONFIG.supportEmail,
    };
  } catch (error) {
    console.warn(`Unable to load ${path}, using defaults:`, error);
    return DEFAULT_APP_CONFIG;
  }
}

export async function saveAppConfig(
  user: User,
  nextConfig: AppConfig
): Promise<AppConfig> {
  const path = 'config/app';
  const ref = doc(db, 'config', 'app');
  let op: OperationType = OperationType.GET;

  const sanitized: AppConfig = {
    dailyChallengeEnabled: Boolean(nextConfig.dailyChallengeEnabled),
    dailyRewardsEnabled: Boolean(nextConfig.dailyRewardsEnabled),
    leaderboardEnabled: Boolean(nextConfig.leaderboardEnabled),
    themesShopEnabled: Boolean(nextConfig.themesShopEnabled),
    birdModeEnabled: Boolean(nextConfig.birdModeEnabled),
    rateUsEnabled: Boolean(nextConfig.rateUsEnabled),
    infiniteLevelsEnabled: Boolean(nextConfig.infiniteLevelsEnabled),
    maintenanceMode: Boolean(nextConfig.maintenanceMode),
    maintenanceMessage: (nextConfig.maintenanceMessage || '').trim().slice(0, 300),
    announcementBanner: (nextConfig.announcementBanner || '').trim().slice(0, 240),
    adsEnabled: Boolean(nextConfig.adsEnabled),
    forceTestAds: Boolean(nextConfig.forceTestAds),
    bannerAdsEnabled: Boolean(nextConfig.bannerAdsEnabled),
    interstitialEnabled: Boolean(nextConfig.interstitialEnabled),
    interstitialEveryNLevels: clampInt(nextConfig.interstitialEveryNLevels, 1, 10),
    rewardedAdsEnabled: Boolean(nextConfig.rewardedAdsEnabled),
    rewardedCoinsAmount: clampInt(nextConfig.rewardedCoinsAmount, 10, 5000),
    levelWinCoins: clampInt(nextConfig.levelWinCoins, 10, 2000),
    dailyChallengeCoins: clampInt(nextConfig.dailyChallengeCoins, 10, 5000),
    chestBonusCoins: clampInt(nextConfig.chestBonusCoins, 50, 10000),
    lifeRefillCost: clampInt(nextConfig.lifeRefillCost, 50, 5000),
    privacyPolicyTitle: sanitizeText(
      nextConfig.privacyPolicyTitle,
      100,
      DEFAULT_APP_CONFIG.privacyPolicyTitle
    ),
    privacyPolicyContent: sanitizeText(
      nextConfig.privacyPolicyContent,
      10000,
      DEFAULT_APP_CONFIG.privacyPolicyContent
    ),
    termsTitle: sanitizeText(
      nextConfig.termsTitle,
      100,
      DEFAULT_APP_CONFIG.termsTitle
    ),
    termsContent: sanitizeText(
      nextConfig.termsContent,
      10000,
      DEFAULT_APP_CONFIG.termsContent
    ),
    supportEmail: (nextConfig.supportEmail || '').trim().slice(0, 120),
  };

  try {
    const existingSnap = await getDoc(ref);
    const payload = {
      ...sanitized,
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    };
    if (existingSnap.exists()) {
      op = OperationType.UPDATE;
      await updateDoc(ref, payload);
    } else {
      op = OperationType.CREATE;
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return sanitized;
  } catch (error) {
    handleFirestoreError(error, op, path);
  }
}

/* -------------------------------------------------------------------------- */
/* Admin Role Verification & Management                                       */
/* -------------------------------------------------------------------------- */

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function fetchAdminRoles(): Promise<AdminRoleRecord[]> {
  const path = 'admins';
  try {
    const q = query(
      collection(db, 'admins'),
      where('uid', '>=', ''),
      limit(50)
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: typeof data.uid === 'string' ? data.uid : d.id,
        label: typeof data.label === 'string' ? data.label : 'Admin',
        grantedBy: typeof data.grantedBy === 'string' ? data.grantedBy : '',
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminGrantRole(
  adminUser: User,
  targetUid: string,
  label: string
): Promise<void> {
  const cleanUid = targetUid.trim();
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(cleanUid)) {
    throw new Error('Invalid UID format.');
  }
  const path = `admins/${cleanUid}`;
  try {
    await setDoc(doc(db, 'admins', cleanUid), {
      uid: cleanUid,
      label: sanitizeText(label, 60, 'Co-Admin'),
      grantedBy: adminUser.uid,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminRevokeRole(targetUid: string): Promise<void> {
  const cleanUid = targetUid.trim();
  const path = `admins/${cleanUid}`;
  try {
    await deleteDoc(doc(db, 'admins', cleanUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* -------------------------------------------------------------------------- */
/* Admin Data & Player Moderation                                             */
/* -------------------------------------------------------------------------- */

export async function fetchAdminPlayers(
  maxEntries: number = 100
): Promise<AdminPlayerRecord[]> {
  const path = 'users';
  try {
    const q = query(
      collection(db, 'users'),
      where('uid', '>=', ''),
      limit(Math.min(100, maxEntries))
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: typeof data.uid === 'string' ? data.uid : d.id,
          playerName:
            typeof data.playerName === 'string' ? data.playerName : 'Player',
          avatarId: VALID_AVATARS.includes(data.avatarId)
            ? (data.avatarId as AvatarId)
            : 'girl_teal',
          highestUnlocked:
            typeof data.highestUnlocked === 'number' ? data.highestUnlocked : 1,
          totalStars:
            typeof data.totalStars === 'number' ? data.totalStars : 0,
          levelsCompleted:
            typeof data.levelsCompleted === 'number' ? data.levelsCompleted : 0,
          coins: typeof data.coins === 'number' ? data.coins : 0,
          endlessSolved:
            typeof data.endlessSolved === 'number' ? data.endlessSolved : 0,
          gameMode:
            data.gameMode === 'bird_escape'
              ? ('bird_escape' as GameMode)
              : ('arrow_out' as GameMode),
        };
      })
      .sort((a, b) => b.totalStars - a.totalStars || b.highestUnlocked - a.highestUnlocked);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdatePlayer(
  targetUid: string,
  updates: {
    playerName?: string;
    coins?: number;
    highestUnlocked?: number;
  }
): Promise<void> {
  const userPath = `users/${targetUid}`;
  const lbPath = `leaderboard/${targetUid}`;

  const userPayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  const lbPayload: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (typeof updates.playerName === 'string') {
    const cleanName = sanitizeName(updates.playerName);
    userPayload.playerName = cleanName;
    lbPayload.playerName = cleanName;
  }
  if (typeof updates.coins === 'number') {
    userPayload.coins = clampInt(updates.coins, 0, 10000000);
  }
  if (typeof updates.highestUnlocked === 'number') {
    const cleanLvl = clampInt(updates.highestUnlocked, 1, 100000);
    userPayload.highestUnlocked = cleanLvl;
    lbPayload.highestLevel = cleanLvl;
  }

  try {
    await updateDoc(doc(db, 'users', targetUid), userPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }

  if (Object.keys(lbPayload).length > 1) {
    try {
      const lbSnap = await getDoc(doc(db, 'leaderboard', targetUid));
      if (lbSnap.exists()) {
        await updateDoc(doc(db, 'leaderboard', targetUid), lbPayload);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, lbPath);
    }
  }
}

export async function adminDeletePlayer(targetUid: string): Promise<void> {
  const userPath = `users/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'users', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
  try {
    await deleteDoc(doc(db, 'leaderboard', targetUid));
  } catch {
    // Ignore if no leaderboard entry exists
  }
}

export async function adminDeleteLeaderboardEntry(
  targetUid: string
): Promise<void> {
  const path = `leaderboard/${targetUid}`;
  try {
    await deleteDoc(doc(db, 'leaderboard', targetUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/* -------------------------------------------------------------------------- */
/* Player Cloud Save & Global Leaderboard Operations                          */
/* -------------------------------------------------------------------------- */

export async function loadCloudProgress(
  uid: string
): Promise<Partial<SavedProgress> | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();

    const levels: SavedProgress['levels'] = {};
    if (data.levelStars && typeof data.levelStars === 'object') {
      for (const [k, v] of Object.entries(
        data.levelStars as Record<string, unknown>
      )) {
        const lvlNum = Number(k);
        const stars = Number(v);
        if (Number.isInteger(lvlNum) && lvlNum >= 1 && stars >= 1 && stars <= 3) {
          levels[lvlNum] = {
            completed: true,
            bestStars: Math.floor(stars),
            bestMoves: 0,
          };
        }
      }
    }

    return {
      playerName:
        typeof data.playerName === 'string'
          ? sanitizeName(data.playerName)
          : undefined,
      avatarId: VALID_AVATARS.includes(data.avatarId)
        ? (data.avatarId as AvatarId)
        : undefined,
      mascotSkin: VALID_SKINS.includes(data.mascotSkin)
        ? (data.mascotSkin as MascotSkinId)
        : undefined,
      unlockedSkins: Array.isArray(data.unlockedSkins)
        ? (data.unlockedSkins.filter((s: unknown) =>
            VALID_SKINS.includes(s as MascotSkinId)
          ) as MascotSkinId[])
        : undefined,
      arrowTheme: VALID_ARROW_THEMES.includes(data.arrowTheme)
        ? (data.arrowTheme as ArrowThemeId)
        : undefined,
      bgTheme: VALID_BG_THEMES.includes(data.bgTheme)
        ? (data.bgTheme as BgThemeId)
        : undefined,
      gameMode:
        data.gameMode === 'bird_escape' || data.gameMode === 'arrow_out'
          ? (data.gameMode as GameMode)
          : undefined,
      highestUnlocked:
        typeof data.highestUnlocked === 'number'
          ? Math.max(1, Math.floor(data.highestUnlocked))
          : undefined,
      coins:
        typeof data.coins === 'number'
          ? Math.max(0, Math.floor(data.coins))
          : undefined,
      chestProgress:
        typeof data.chestProgress === 'number'
          ? clampInt(data.chestProgress, 0, 5)
          : undefined,
      dailyRewardDay:
        typeof data.dailyRewardDay === 'number'
          ? clampInt(data.dailyRewardDay, 1, 7)
          : undefined,
      lastDailyClaimDate:
        typeof data.lastDailyClaimDate === 'string' &&
        data.lastDailyClaimDate.length > 0
          ? data.lastDailyClaimDate
          : null,
      lastDailyChallengeDate:
        typeof data.lastDailyChallengeDate === 'string' &&
        data.lastDailyChallengeDate.length > 0
          ? data.lastDailyChallengeDate
          : null,
      endlessSolved:
        typeof data.endlessSolved === 'number'
          ? Math.max(0, Math.floor(data.endlessSolved))
          : undefined,
      hasRated: typeof data.hasRated === 'boolean' ? data.hasRated : undefined,
      levels,
    };
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Firestore offline during cloud load; using local save.');
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncCloudProgressAndLeaderboard(
  user: User,
  progress: SavedProgress
): Promise<void> {
  if (!user.emailVerified) return;
  const uid = user.uid;
  const { totalStars, levelsCompleted } = computeStatsFromProgress(progress);

  // Build bounded levelStars map (up to 2000 entries matching firestore.rules)
  const levelStars: Record<string, number> = {};
  const sortedEntries = Object.entries(progress.levels)
    .filter(([, rec]) => rec?.completed)
    .sort((a, b) => Number(b[0]) - Number(a[0]))
    .slice(0, 2000);
  for (const [k, rec] of sortedEntries) {
    levelStars[k] = clampInt(rec.bestStars || 1, 1, 3);
  }

  const safeUnlockedSkins = progress.unlockedSkins.filter((s) =>
    VALID_SKINS.includes(s)
  );
  if (safeUnlockedSkins.length === 0) safeUnlockedSkins.push('cyan');

  const safeName = sanitizeName(progress.playerName);
  const safeAvatar: AvatarId = VALID_AVATARS.includes(progress.avatarId)
    ? progress.avatarId
    : 'girl_teal';

  // 1. Sync Private User Document (/users/{uid})
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  let userOp: OperationType = OperationType.GET;
  try {
    const existingSnap = await getDoc(userRef);
    const mutableFields = {
      playerName: safeName,
      avatarId: safeAvatar,
      mascotSkin: VALID_SKINS.includes(progress.mascotSkin)
        ? progress.mascotSkin
        : 'cyan',
      unlockedSkins: safeUnlockedSkins.slice(0, 6),
      arrowTheme: VALID_ARROW_THEMES.includes(progress.arrowTheme)
        ? progress.arrowTheme
        : 'behance',
      bgTheme: VALID_BG_THEMES.includes(progress.bgTheme)
        ? progress.bgTheme
        : 'classic',
      gameMode:
        progress.gameMode === 'bird_escape' ? 'bird_escape' : 'arrow_out',
      highestUnlocked: clampInt(progress.highestUnlocked, 1, 100000),
      totalStars: clampInt(totalStars, 0, 300000),
      levelsCompleted: clampInt(levelsCompleted, 0, 100000),
      coins: clampInt(progress.coins, 0, 10000000),
      chestProgress: clampInt(progress.chestProgress, 0, 5),
      dailyRewardDay: clampInt(progress.dailyRewardDay, 1, 7),
      lastDailyClaimDate: (progress.lastDailyClaimDate || '').slice(0, 16),
      lastDailyChallengeDate: (progress.lastDailyChallengeDate || '').slice(
        0,
        16
      ),
      endlessSolved: clampInt(progress.endlessSolved, 0, 100000),
      hasRated: Boolean(progress.hasRated),
      levelStars,
      updatedAt: serverTimestamp(),
    };

    if (existingSnap.exists()) {
      userOp = OperationType.UPDATE;
      await updateDoc(userRef, mutableFields);
    } else {
      userOp = OperationType.CREATE;
      await setDoc(userRef, {
        uid,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Firestore offline during user sync; will retry when online.');
      return;
    }
    handleFirestoreError(error, userOp, userPath);
  }

  // 2. Sync Public PII-Free Leaderboard Entry (/leaderboard/{uid})
  const lbPath = `leaderboard/${uid}`;
  const lbRef = doc(db, 'leaderboard', uid);
  let lbOp: OperationType = OperationType.GET;
  try {
    const existingLb = await getDoc(lbRef);
    const lbMutable = {
      playerName: safeName,
      avatarId: safeAvatar,
      highestLevel: clampInt(progress.highestUnlocked, 1, 100000),
      totalStars: clampInt(totalStars, 0, 300000),
      levelsCompleted: clampInt(levelsCompleted, 0, 100000),
      updatedAt: serverTimestamp(),
    };

    if (existingLb.exists()) {
      lbOp = OperationType.UPDATE;
      await updateDoc(lbRef, lbMutable);
    } else {
      lbOp = OperationType.CREATE;
      await setDoc(lbRef, {
        uid,
        ...lbMutable,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Firestore offline during leaderboard sync; will retry when online.');
      return;
    }
    handleFirestoreError(error, lbOp, lbPath);
  }
}

export async function fetchTopLeaderboard(
  maxEntries: number = 50
): Promise<LeaderboardEntry[]> {
  if (!auth.currentUser) return [];
  const path = 'leaderboard';
  try {
    const q = query(
      collection(db, 'leaderboard'),
      where('totalStars', '>=', 0),
      orderBy('totalStars', 'desc'),
      limit(Math.min(50, maxEntries))
    );
    const snap = await getDocs(q);
    const entries: LeaderboardEntry[] = snap.docs.map((d) => {
      const data = d.data() as {
        uid: string;
        playerName: string;
        avatarId: AvatarId;
        highestLevel: number;
        totalStars: number;
        levelsCompleted: number;
        updatedAt?: Timestamp;
      };
      return {
        uid: data.uid || d.id,
        playerName: data.playerName || 'Player',
        avatarId: VALID_AVATARS.includes(data.avatarId)
          ? data.avatarId
          : 'girl_teal',
        highestLevel:
          typeof data.highestLevel === 'number' ? data.highestLevel : 1,
        totalStars: typeof data.totalStars === 'number' ? data.totalStars : 0,
        levelsCompleted:
          typeof data.levelsCompleted === 'number' ? data.levelsCompleted : 0,
      };
    });

    entries.sort((a, b) => {
      if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
      return b.highestLevel - a.highestLevel;
    });

    return entries;
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Firestore offline while fetching leaderboard.');
      return [];
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}
