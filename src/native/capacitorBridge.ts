import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import {
  AdMob,
  AdmobConsentStatus,
  BannerAdPosition,
  BannerAdSize,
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
/* Google AdMob UMP Consent (GDPR / EU / UK Compliance)                       */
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
/* Native Google AdMob SDK Bridge                                             */
/* -------------------------------------------------------------------------- */

let admobInitialized = false;
let initializedForTesting: boolean | null = null;
let bannerVisible = false;
let activeBannerAdId = '';
let activeBannerTesting: boolean | null = null;
let activeBannerNpa: boolean | null = null;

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

export async function showNativeBannerAd(
  adId: string,
  isTesting: boolean,
  npa: boolean = false
): Promise<boolean> {
  if (!isNativeApp() || !adId) return false;
  const ready = await ensureNativeAdMobReady(isTesting);
  if (!ready) return false;
  try {
    if (
      bannerVisible &&
      activeBannerAdId === adId &&
      activeBannerTesting === isTesting &&
      activeBannerNpa === npa
    ) {
      return true;
    }
    if (bannerVisible) {
      await hideNativeBannerAd();
    }
    await AdMob.showBanner({
      adId,
      adSize: BannerAdSize.ADAPTIVE_BANNER,
      position: BannerAdPosition.BOTTOM_CENTER,
      margin: 0,
      isTesting,
      npa,
    });
    bannerVisible = true;
    activeBannerAdId = adId;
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

export async function showNativeInterstitialAd(
  adId: string,
  isTesting: boolean,
  npa: boolean = false
): Promise<boolean> {
  if (!isNativeApp() || !adId) return false;
  const ready = await ensureNativeAdMobReady(isTesting);
  if (!ready) return false;
  try {
    await AdMob.prepareInterstitial({
      adId,
      isTesting,
      npa,
    });
    await AdMob.showInterstitial();
    return true;
  } catch (err) {
    console.warn('Native AdMob interstitial failed:', err);
    return false;
  }
}

export async function showNativeRewardedAd(
  adId: string,
  isTesting: boolean,
  npa: boolean = false
): Promise<{ shown: boolean; rewarded: boolean }> {
  if (!isNativeApp() || !adId) {
    return { shown: false, rewarded: false };
  }
  const ready = await ensureNativeAdMobReady(isTesting);
  if (!ready) {
    return { shown: false, rewarded: false };
  }

  let rewarded = false;
  const rewardListener = await AdMob.addListener(
    RewardAdPluginEvents.Rewarded,
    () => {
      rewarded = true;
    }
  );

  try {
    await AdMob.prepareRewardVideoAd({
      adId,
      isTesting,
      npa,
    });
    await AdMob.showRewardVideoAd();
    return { shown: true, rewarded };
  } catch (err) {
    console.warn('Native AdMob rewarded ad failed:', err);
    return { shown: false, rewarded: false };
  } finally {
    void rewardListener.remove();
  }
}
