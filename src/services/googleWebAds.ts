import { ServerAdConfig } from '../game/types';

/**
 * Official Google AdSense & Google H5 Games Ads (Ad Placement API) Web Service.
 * Reference:
 * - https://developers.google.com/ad-placement/docs/api
 * - https://developers.google.com/admob (Native AdMob SDK runs inside Android/iOS via @capacitor-community/admob)
 *
 * NOTE: Per Google AdMob official documentation, AdMob Mobile Ads SDK (`ca-app-pub-.../unit`)
 * serves native ads inside Android/iOS apps. On web browsers (Firebase Hosting / PWA),
 * Google's official counterpart is Google AdSense / H5 Games Ads (`adsbygoogle.js` + `adConfig`/`adBreak`)
 * linked to the same Google Publisher ID (`ca-pub-...`).
 */

// Publisher ID declared in /public/app-ads.txt
const DEFAULT_PUBLISHER_CLIENT_ID = 'ca-pub-9986451157566353';

interface AdBreakPlacementInfo {
  breakType?: string;
  breakName?: string;
  breakFormat?: 'interstitial' | 'reward';
  breakStatus?:
    | 'notReady'
    | 'timeout'
    | 'invalid'
    | 'error'
    | 'noAdPreloaded'
    | 'frequencyCapped'
    | 'ignored'
    | 'other'
    | 'dismissed'
    | 'viewed';
}

interface AdBreakOptions {
  type: 'preroll' | 'start' | 'pause' | 'next' | 'browse' | 'reward';
  name: string;
  beforeAd?: () => void;
  afterAd?: () => void;
  beforeReward?: (showAdFn: () => void) => void;
  adDismissed?: () => void;
  adViewed?: () => void;
  adBreakDone?: (placementInfo: AdBreakPlacementInfo) => void;
}

interface AdConfigOptions {
  preloadAdBreaks?: 'on' | 'auto';
  sound?: 'on' | 'off';
  onReady?: () => void;
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, unknown> | AdBreakOptions | AdConfigOptions>;
    adBreak?: (o: AdBreakOptions) => void;
    adConfig?: (o: AdConfigOptions) => void;
  }
}

let scriptLoadedForClient = '';
let h5ApiReady = false;
let currentSoundState: 'on' | 'off' = 'on';

/**
 * Extracts a valid `ca-pub-...` Google Publisher Client ID from serverAdConfig
 * (converting AdMob App ID `ca-app-pub-XXXX~YYYY` -> `ca-pub-XXXX` automatically).
 */
export function resolveGoogleWebClientId(serverAdConfig: ServerAdConfig): string {
  const raw = (serverAdConfig.units.appId || '').trim();
  if (/^ca-pub-[0-9]{10,20}$/.test(raw)) {
    return raw;
  }
  const admobMatch = raw.match(/^ca-app-pub-([0-9]{10,20})~/);
  if (admobMatch && admobMatch[1] !== '3940256099942544') {
    return `ca-pub-${admobMatch[1]}`;
  }
  return DEFAULT_PUBLISHER_CLIENT_ID;
}

/**
 * Extracts the numeric ad slot ID if a real Google ad unit (`ca-app-pub-.../SLOT` or numeric slot)
 * is configured on the server. Returns empty string for Google's sample test unit IDs.
 */
export function resolveGoogleWebBannerSlot(serverAdConfig: ServerAdConfig): string {
  if (!serverAdConfig.configured.banner) return '';
  const raw = (serverAdConfig.units.banner || '').trim();
  if (/^[0-9]{6,20}$/.test(raw)) return raw;
  const slashMatch = raw.match(/\/([0-9]{6,20})$/);
  if (slashMatch && slashMatch[1] !== '6300978111') {
    return slashMatch[1];
  }
  return '';
}

/**
 * Loads Google's official `adsbygoogle.js` for H5 Games Ads & AdSense Banner units.
 * Passes `data-adbreak-test="on"` ONLY when `isTestMode` is true (per Google H5 Games Ads docs).
 */
export function initGoogleWebAds(
  serverAdConfig: ServerAdConfig,
  options: {
    isTestMode: boolean;
    soundEnabled: boolean;
    nonPersonalizedAds: boolean;
  }
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const clientId = resolveGoogleWebClientId(serverAdConfig);
  if (!clientId) return;

  window.adsbygoogle = window.adsbygoogle || [];
  if (typeof window.adBreak !== 'function') {
    window.adBreak = (o: AdBreakOptions) => {
      window.adsbygoogle?.push(o);
    };
  }
  if (typeof window.adConfig !== 'function') {
    window.adConfig = (o: AdConfigOptions) => {
      window.adsbygoogle?.push(o);
    };
  }

  // Respect GDPR / non-personalized ad choice per Google AdSense docs
  (window.adsbygoogle as unknown as { requestNonPersonalizedAds?: number }).requestNonPersonalizedAds =
    options.nonPersonalizedAds ? 1 : 0;

  const nextSound: 'on' | 'off' = options.soundEnabled ? 'on' : 'off';

  if (scriptLoadedForClient !== clientId) {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[data-arrow-google-ads="true"]'
    );
    if (!existing) {
      const script = document.createElement('script');
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.dataset.arrowGoogleAds = 'true';
      script.dataset.adFrequencyHint = '30s';
      if (options.isTestMode) {
        script.dataset.adbreakTest = 'on';
      }
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
        clientId
      )}`;
      document.head.appendChild(script);
    }
    scriptLoadedForClient = clientId;

    window.adConfig({
      preloadAdBreaks: 'on',
      sound: nextSound,
      onReady: () => {
        h5ApiReady = true;
      },
    });
    currentSoundState = nextSound;
  } else if (currentSoundState !== nextSound) {
    currentSoundState = nextSound;
    window.adConfig({ sound: nextSound });
  }
}

export function isGoogleWebAdsReady(): boolean {
  return h5ApiReady;
}

/**
 * Requests an official Google H5 Games Ads Interstitial (`adBreak({ type: 'next' })`).
 * Resolves with whether an ad was shown (`viewed` / `dismissed`). Never blocks game flow
 * if Google chooses not to fill or if running in an ad-blocked environment.
 */
export function showGoogleWebInterstitial(
  placementName: string,
  callbacks?: { beforeAd?: () => void; afterAd?: () => void }
): Promise<{ shown: boolean; status: string }> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof window.adBreak !== 'function') {
      resolve({ shown: false, status: 'unavailable' });
      return;
    }

    let settled = false;
    const finish = (shown: boolean, status: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve({ shown, status });
    };

    // Fast timeout so players never wait if Google H5 script is blocked/unfilled
    const timeoutId = window.setTimeout(() => finish(false, 'timeout'), 2200);

    try {
      window.adBreak({
        type: 'next',
        name: placementName,
        beforeAd: () => {
          window.clearTimeout(timeoutId);
          callbacks?.beforeAd?.();
        },
        afterAd: () => {
          callbacks?.afterAd?.();
        },
        adBreakDone: (info) => {
          const status = info?.breakStatus ?? 'other';
          const shown = status === 'viewed' || status === 'dismissed';
          finish(shown, status);
        },
      });
    } catch {
      finish(false, 'error');
    }
  });
}

/**
 * Requests an official Google H5 Games Ads Rewarded Video (`adBreak({ type: 'reward' })`).
 * Grants reward strictly when Google's `adViewed` callback fires (per H5 Games Ads docs).
 */
export function showGoogleWebRewardedAd(
  placementName: string,
  callbacks?: { beforeAd?: () => void; afterAd?: () => void }
): Promise<{ shown: boolean; rewarded: boolean; status: string }> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || typeof window.adBreak !== 'function') {
      resolve({ shown: false, rewarded: false, status: 'unavailable' });
      return;
    }

    let settled = false;
    let rewarded = false;
    let didShow = false;

    const finish = (shown: boolean, gotReward: boolean, status: string) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timeoutId);
      resolve({ shown, rewarded: gotReward, status });
    };

    const timeoutId = window.setTimeout(
      () => finish(didShow, rewarded, 'timeout'),
      3500
    );

    try {
      window.adBreak({
        type: 'reward',
        name: placementName,
        beforeAd: () => {
          window.clearTimeout(timeoutId);
          didShow = true;
          callbacks?.beforeAd?.();
        },
        afterAd: () => {
          callbacks?.afterAd?.();
        },
        beforeReward: (showAdFn) => {
          window.clearTimeout(timeoutId);
          showAdFn();
        },
        adDismissed: () => {
          didShow = true;
        },
        adViewed: () => {
          didShow = true;
          rewarded = true;
        },
        adBreakDone: (info) => {
          const status = info?.breakStatus ?? 'other';
          finish(didShow || status === 'viewed', rewarded || status === 'viewed', status);
        },
      });
    } catch {
      finish(false, false, 'error');
    }
  });
}
