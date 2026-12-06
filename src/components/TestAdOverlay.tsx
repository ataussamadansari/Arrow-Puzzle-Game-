import React, { useEffect, useRef } from 'react';
import { ServerAdConfig } from '../game/types';
import {
  resolveGoogleWebBannerSlot,
  resolveGoogleWebClientId,
} from '../services/googleWebAds';

/**
 * Official Google AdMob Sample Test Ad Unit IDs
 * Reference: https://developers.google.com/admob/android/test-ads#demo_ad_units
 */
export const FALLBACK_SERVER_AD_CONFIG: ServerAdConfig = {
  mode: 'test',
  provider: 'admob',
  configured: {
    appId: false,
    banner: false,
    interstitial: false,
    rewarded: false,
  },
  units: {
    appId: 'ca-app-pub-3940256099942544~3347511713',
    banner: 'ca-app-pub-3940256099942544/9214589741',
    interstitial: 'ca-app-pub-3940256099942544/1033173712',
    rewarded: 'ca-app-pub-3940256099942544/5224354917',
  },
  masked: {
    appId: 'AdMob Test (ca-app-pub-3940256099942544~3347511713)',
    banner: 'AdMob Test (ca-app-pub-3940256099942544/9214589741)',
    interstitial: 'AdMob Test (ca-app-pub-3940256099942544/1033173712)',
    rewarded: 'AdMob Test (ca-app-pub-3940256099942544/5224354917)',
  },
};

/* -------------------------------------------------------------------------- */
/* Official Google AdSense / Web Display Banner Slot                          */
/* Native Android/iOS renders real Google AdMob Adaptive Banner via Capacitor */
/* -------------------------------------------------------------------------- */

export const GoogleWebBannerAd: React.FC<{
  serverAdConfig: ServerAdConfig;
  forceTestMode: boolean;
}> = ({ serverAdConfig, forceTestMode }) => {
  const insRef = useRef<HTMLModElement | null>(null);
  const pushedRef = useRef(false);

  const clientId = resolveGoogleWebClientId(serverAdConfig);
  const isTestMode = forceTestMode || serverAdConfig.mode === 'test';
  const slotId = resolveGoogleWebBannerSlot(serverAdConfig);

  useEffect(() => {
    if (!clientId || !slotId || pushedRef.current || !insRef.current) return;
    pushedRef.current = true;
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ignore AdSense push errors in sandboxed/ad-blocked environments
    }
  }, [clientId, slotId]);

  if (!clientId || !slotId) {
    return null;
  }

  return (
    <div
      className="relative z-20 flex w-full shrink-0 items-center justify-center overflow-hidden bg-transparent"
      aria-label="Advertisement"
    >
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'inline-block', width: '320px', height: '50px' }}
        data-ad-client={clientId}
        data-ad-slot={slotId}
        data-adtest={isTestMode ? 'on' : undefined}
      />
    </div>
  );
};
