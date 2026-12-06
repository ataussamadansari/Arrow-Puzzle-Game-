import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPluginEvents,
  BannerAdPosition,
  BannerAdSize,
  InterstitialAdPluginEvents,
  RewardAdPluginEvents,
} from '@capacitor-community/admob';

export type NativePlatform = 'android' | 'ios' | 'web';

export function isNativeApp(): boolean {
  return Capacitor.isNativePlatform();
}

export function getNativePlatform(): NativePlatform {
  const p = Capacitor.getPlatform();
  if (p === 'android') return 'android';
  if (p === 'ios') return 'ios';
  return 'web';
}

/* -------------------------------------------------------------------------- */
/* Status Bar & Hardware Back Button                                          */
/* -------------------------------------------------------------------------- */

export function initNativeMobileShell(
  onHardwareBack: () => boolean
): () => void {
  if (!isNativeApp()) {
    return () => {};
  }

  void StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
  void StatusBar.setBackgroundColor({ color: '#0086E6' }).catch(() => {});

  const listenerPromise = CapApp.addListener('backButton', () => {
    const handled = onHardwareBack();
    if (!handled) {
      void CapApp.exitApp();
    }
  });

  return () => {
    void listenerPromise.then((handle) => handle.remove()).catch(() => {});
  };
}

/* -------------------------------------------------------------------------- */
/* Native Haptics                                                             */
/* -------------------------------------------------------------------------- */

export function triggerNativeHaptic(
  kind: 'light' | 'medium' | 'success' | 'error',
  enabled: boolean
): void {
  if (!enabled) return;

  if (isNativeApp()) {
    if (kind === 'error') {
      void Haptics.notification({ type: NotificationType.Error }).catch(() => {});
    } else if (kind === 'success') {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
    } else if (kind === 'medium') {
      void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
    } else {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    }
    return;
  }

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    const pattern =
      kind === 'error' ? [25, 35, 25] : kind === 'success' ? [18, 25, 28] : 12;
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore browser vibrate blocks
    }
  }
}

/* -------------------------------------------------------------------------- */
/* Google AdMob UMP Consent (GDPR / EU / UK Compliance — Official AdMob Docs) */
/* -------------------------------------------------------------------------- */

export interface NativeConsentResult {
  handledByNativeUmp: boolean;
  canRequestAds: boolean;
  privacyOptionsRequired: boolean;
}

export async function requestNativeAdConsent(): Promise<NativeConsentResult> {
  if (!isNativeApp()) {
    return {
      handledByNativeUmp: false,
      canRequestAds: true,
      privacyOptionsRequired: false,
    };
  }

  try {
    let info = await AdMob.requestConsentInfo();
    if (
      info.isConsentFormAvailable &&
      info.status === AdmobConsentStatus.REQUIRED
    ) {
      info = await AdMob.showConsentForm();
    }
    return {
      handledByNativeUmp: true,
      canRequestAds: info.canRequestAds !== false,
      privacyOptionsRequired:
        String(info.privacyOptionsRequirementStatus) === 'REQUIRED',
    };
  } catch (err) {
    console.warn('Native AdMob UMP consent check failed:', err);
    return {
      handledByNativeUmp: false,
      canRequestAds: true,
      privacyOptionsRequired: false,
    };
  }
}

export async function openNativePrivacyOptions(): Promise<boolean> {
  if (!isNativeApp()) return false;
  try {
    await AdMob.showPrivacyOptionsForm();
    return true;
  } catch (err) {
    console.warn('Native AdMob privacy options form unavailable:', err);
    return false;
  }
}

/* -------------------------------------------------------------------------- */
/* Official Google AdMob Mobile Ads SDK Bridge (@capacitor-community/admob)   */
/* Reference: https://developers.google.com/admob & capacitor-community/admob */
/* -------------------------------------------------------------------------- */

const OFFICIAL_ADMOB_TEST_UNITS = {
  android: {
    banner: 'ca-app-pub-3940256099942544/9214589741', // Adaptive Banner Test ID
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
  },
  ios: {
    banner: 'ca-app-pub-3940256099942544/2435281174', // Adaptive Banner Test ID
    interstitial: 'ca-app-pub-3940256099942544/4411468910',
    rewarded: 'ca-app-pub-3940256099942544/1712485313',
  },
} as const;

function resolveNativeAdUnitId(
  format: 'banner' | 'interstitial' | 'rewarded',
  adId: string,
  isTesting: boolean
): string {
  if (!isTesting) return adId;
  const platform = getNativePlatform() === 'ios' ? 'ios' : 'android';
  return OFFICIAL_ADMOB_TEST_UNITS[platform][format];
}

let admobInitialized = false;
let initializedForTesting: boolean | null = null;

// Banner state & height listener so UI reserves exact bottom safe area
let bannerVisible = false;
let activeBannerAdId = '';
let activeBannerTesting: boolean | null = null;
let activeBannerNpa: boolean | null = null;

// Preloaded ad state (per AdMob docs: preload before natural break)
let preparedInterstitialId = '';
let preparedRewardedId = '';

export async function ensureNativeAdMobReady(
  isTesting: boolean
): Promise<boolean> {
  if (!isNativeApp()) return false;
  if (admobInitialized && initializedForTesting === isTesting) return true;
  try {
    await AdMob.initialize({
      initializeForTesting: isTesting,
    });
    admobInitialized = true;
    initializedForTesting = isTesting;
    return true;
  } catch (err) {
    console.warn('Native AdMob init failed:', err);
    return false;
  }
}

/**
 * Subscribe to official AdMob BannerAdPluginEvents.SizeChanged so the app layout
 * dynamically adds bottom padding matching the rendered Adaptive Banner height.
 */
export function subscribeNativeBannerHeight(
  onHeightChange: (heightPx: number) => void
): () => void {
  if (!isNativeApp()) {
    onHeightChange(0);
    return () => {};
  }

  let active = true;
  const listenerPromise = AdMob.addListener(
    BannerAdPluginEvents.SizeChanged,
    (size) => {
      if (!active) return;
      const h = typeof size?.height === 'number' ? Math.max(0, size.height) : 0;
      onHeightChange(h);
    }
  );

  return () => {
    active = false;
    void listenerPromise.then((handle) => handle.remove()).catch(() => {});
  };
}

export async function showNativeBannerAd(
  adId: string,
  isTesting: boolean,
  npa: boolean = false
): Promise<boolean> {
  const effectiveAdId = resolveNativeAdUnitId('banner', adId, isTesting);
  if (!isNativeApp() || !effectiveAdId) return false;
  const ready = await ensureNativeAdMobReady(isTesting);
  if (!ready) return false;
  try {
    if (
      bannerVisible &&
      activeBannerAdId === effectiveAdId &&
      activeBannerTesting === isTesting &&
      activeBannerNpa === npa
    ) {
      return true;
    }
    if (bannerVisible) {
      await hideNativeBannerAd();
    }
    await AdMob.showBanner({
      adId: effectiveAdId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting,
      npa,
    });
    bannerVisible = true;
    activeBannerAdId = effectiveAdId;
    activeBannerTesting = isTesting;
    activeBannerNpa = npa;
    return true;
  } catch (err) {
    console.warn('Native AdMob showBanner failed:', err);
    return false;
  }
}

export async function hideNativeBannerAd(): Promise<void> {
  if (!isNativeApp() || !bannerVisible) return;
  try {
    await AdMob.removeBanner();
  } catch {
    // Ignore cleanup errors
  } finally {
    bannerVisible = false;
    activeBannerAdId = '';
    activeBannerTesting = null;
    activeBannerNpa = null;
  }
}

/** Preload an Interstitial Ad ahead of level completion per Google AdMob docs. */
export async function preloadNativeInterstitialAd(
  adId: string,
  isTesting: boolean,
  npa: boolean = false
): Promise<boolean> {
  const effectiveAdId = resolveNativeAdUnitId('interstitial', adId, isTesting);
  if (!isNativeApp() || !effectiveAdId) return false;
  const ready = await ensureNativeAdMobReady(isTesting);
  if (!ready) return false;
  if (preparedInterstitialId === effectiveAdId) return true;
  try {
    await AdMob.prepareInterstitial({
      adId: effectiveAdId,
      isTesting,
      npa,
    });
    preparedInterstitialId = effectiveAdId;
    return true;
  } catch (err) {
    preparedInterstitialId = '';
    console.warn('Native AdMob prepareInterstitial failed:', err);
    return false;
  }
}

/**
 * Show an AdMob Interstitial Ad and wait for official InterstitialAdPluginEvents.Dismissed
 * (or FailedToShow) before returning control to the game loop.
 */
export async function showNativeInterstitialAd(
  adId: string,
  isTesting: boolean,
  npa: boolean = false
): Promise<boolean> {
  const effectiveAdId = resolveNativeAdUnitId('interstitial', adId, isTesting);
  if (!isNativeApp() || !effectiveAdId) return false;
  const ready = await ensureNativeAdMobReady(isTesting);
  if (!ready) return false;

  try {
    if (preparedInterstitialId !== effectiveAdId) {
      await AdMob.prepareInterstitial({
        adId: effectiveAdId,
        isTesting,
        npa,
      });
    }
    preparedInterstitialId = '';

    await new Promise<void>((resolve) => {
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        window.clearTimeout(fallbackTimer);
        void dismissHandle?.remove();
        void failHandle?.remove();
        resolve();
      };

      let dismissHandle: { remove: () => Promise<void> } | null = null;
      let failHandle: { remove: () => Promise<void> } | null = null;

      // Safety timeout so game never deadlocks if an OEM WebView misses an event
      const fallbackTimer = window.setTimeout(done, 45_000);

      void (async () => {
        try {
          dismissHandle = await AdMob.addListener(
            InterstitialAdPluginEvents.Dismissed,
            done
          );
          failHandle = await AdMob.addListener(
            InterstitialAdPluginEvents.FailedToShow,
            done
          );
          await AdMob.showInterstitial();
        } catch {
          done();
        }
      })();
    });

    // Immediately warm up next interstitial in background
    void preloadNativeInterstitialAd(effectiveAdId, isTesting, npa);
    return true;
  } catch (err) {
    preparedInterstitialId = '';
    console.warn('Native AdMob interstitial failed:', err);
    return false;
  }
}

/** Preload a Rewarded Video Ad ahead of player opt-in per Google AdMob docs. */
export async function preloadNativeRewardedAd(
  adId: string,
  isTesting: boolean,
  npa: boolean = false
): Promise<boolean> {
  const effectiveAdId = resolveNativeAdUnitId('rewarded', adId, isTesting);
  if (!isNativeApp() || !effectiveAdId) return false;
  const ready = await ensureNativeAdMobReady(isTesting);
  if (!ready) return false;
  if (preparedRewardedId === effectiveAdId) return true;
  try {
    await AdMob.prepareRewardVideoAd({
      adId: effectiveAdId,
      isTesting,
      npa,
    });
    preparedRewardedId = effectiveAdId;
    return true;
  } catch (err) {
    preparedRewardedId = '';
    console.warn('Native AdMob prepareRewardVideoAd failed:', err);
    return false;
  }
}

/**
 * Show an AdMob Rewarded Video Ad and await BOTH RewardAdPluginEvents.Rewarded
 * AND RewardAdPluginEvents.Dismissed per official AdMob docs.
 */
export async function showNativeRewardedAd(
  adId: string,
  isTesting: boolean,
  npa: boolean = false
): Promise<{ shown: boolean; rewarded: boolean }> {
  const effectiveAdId = resolveNativeAdUnitId('rewarded', adId, isTesting);
  if (!isNativeApp() || !effectiveAdId) {
    return { shown: false, rewarded: false };
  }
  const ready = await ensureNativeAdMobReady(isTesting);
  if (!ready) {
    return { shown: false, rewarded: false };
  }

  let rewarded = false;
  try {
    if (preparedRewardedId !== effectiveAdId) {
      await AdMob.prepareRewardVideoAd({
        adId: effectiveAdId,
        isTesting,
        npa,
      });
    }
    preparedRewardedId = '';

    const shown = await new Promise<boolean>((resolve) => {
      let settled = false;
      const finish = (didShow: boolean) => {
        if (settled) return;
        settled = true;
        window.clearTimeout(fallbackTimer);
        void rewardHandle?.remove();
        void dismissHandle?.remove();
        void failHandle?.remove();
        resolve(didShow);
      };

      let rewardHandle: { remove: () => Promise<void> } | null = null;
      let dismissHandle: { remove: () => Promise<void> } | null = null;
      let failHandle: { remove: () => Promise<void> } | null = null;

      const fallbackTimer = window.setTimeout(() => finish(rewarded), 90_000);

      void (async () => {
        try {
          rewardHandle = await AdMob.addListener(
            RewardAdPluginEvents.Rewarded,
            () => {
              rewarded = true;
            }
          );
          dismissHandle = await AdMob.addListener(
            RewardAdPluginEvents.Dismissed,
            () => finish(true)
          );
          failHandle = await AdMob.addListener(
            RewardAdPluginEvents.FailedToShow,
            () => finish(false)
          );
          const rewardResult = await AdMob.showRewardVideoAd();
          if (rewardResult && typeof rewardResult.amount === 'number' && rewardResult.amount > 0) {
            rewarded = true;
          }
        } catch {
          finish(false);
        }
      })();
    });

    // Immediately warm up next rewarded ad in background
    void preloadNativeRewardedAd(adId, isTesting, npa);
    return { shown, rewarded };
  } catch (err) {
    preparedRewardedId = '';
    console.warn('Native AdMob rewarded ad failed:', err);
    return { shown: false, rewarded: false };
  }
}
