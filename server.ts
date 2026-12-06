import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Official Google AdMob Demo/Test Ad Unit IDs
// Reference: https://developers.google.com/admob/android/test-ads#demo_ad_units
const TEST_AD_UNITS = {
  appId: 'ca-app-pub-3940256099942544~3347511713',
  banner: 'ca-app-pub-3940256099942544/9214589741',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  rewarded: 'ca-app-pub-3940256099942544/5224354917',
};

function cleanEnvValue(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (
    !trimmed ||
    trimmed.startsWith('MY_') ||
    trimmed === 'YOUR_AD_ID' ||
    trimmed === 'placeholder'
  ) {
    return '';
  }
  return trimmed.slice(0, 128);
}

function maskAdId(val: string): string {
  if (!val) return 'Using Official AdMob Test ID';
  if (val.length <= 12) return `${val.slice(0, 3)}••••${val.slice(-2)}`;
  return `${val.slice(0, 11)}••••${val.slice(-4)}`;
}

function resolveProvider(raw: string | undefined): 'admob' | 'adsense' | 'custom' {
  const val = (raw ?? 'admob').trim().toLowerCase();
  if (val === 'adsense') return 'adsense';
  if (val === 'custom') return 'custom';
  return 'admob';
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Server-side Ad Configuration Endpoint backed by secret environment variables
  app.get('/api/ads-config', (_req, res) => {
    const provider = resolveProvider(process.env.AD_PROVIDER);
    // Default to official Google AdMob Test Ads unless explicitly switched off via AD_USE_TEST_ADS=false
    const useAdMobTestAds =
      (process.env.AD_USE_TEST_ADS ?? 'true').trim().toLowerCase() !== 'false';

    const liveAppId = useAdMobTestAds ? '' : cleanEnvValue(process.env.AD_APP_ID);
    const liveBanner = useAdMobTestAds
      ? ''
      : cleanEnvValue(process.env.AD_BANNER_UNIT_ID);
    const liveInterstitial = useAdMobTestAds
      ? ''
      : cleanEnvValue(process.env.AD_INTERSTITIAL_UNIT_ID);
    const liveRewarded = useAdMobTestAds
      ? ''
      : cleanEnvValue(process.env.AD_REWARDED_UNIT_ID);

    const hasAnyLiveUnit = Boolean(
      !useAdMobTestAds &&
        (liveAppId || liveBanner || liveInterstitial || liveRewarded)
    );

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      mode: hasAnyLiveUnit ? 'live' : 'test',
      provider,
      configured: {
        appId: Boolean(liveAppId),
        banner: Boolean(liveBanner),
        interstitial: Boolean(liveInterstitial),
        rewarded: Boolean(liveRewarded),
      },
      units: {
        appId: liveAppId || TEST_AD_UNITS.appId,
        banner: liveBanner || TEST_AD_UNITS.banner,
        interstitial: liveInterstitial || TEST_AD_UNITS.interstitial,
        rewarded: liveRewarded || TEST_AD_UNITS.rewarded,
      },
      masked: {
        appId: useAdMobTestAds
          ? `AdMob Test (${TEST_AD_UNITS.appId})`
          : maskAdId(liveAppId),
        banner: useAdMobTestAds
          ? `AdMob Test (${TEST_AD_UNITS.banner})`
          : maskAdId(liveBanner),
        interstitial: useAdMobTestAds
          ? `AdMob Test (${TEST_AD_UNITS.interstitial})`
          : maskAdId(liveInterstitial),
        rewarded: useAdMobTestAds
          ? `AdMob Test (${TEST_AD_UNITS.rewarded})`
          : maskAdId(liveRewarded),
      },
    });
  });

  // Server-side Google Analytics 4 configuration backed by secret env
  app.get('/api/analytics-config', (_req, res) => {
    const rawId = cleanEnvValue(process.env.GA_MEASUREMENT_ID).toUpperCase();
    const isValidGa4 = /^G-[A-Z0-9]{6,20}$/.test(rawId);
    const maskedId = isValidGa4
      ? `${rawId.slice(0, 4)}••••${rawId.slice(-3)}`
      : 'Not configured';

    res.setHeader('Cache-Control', 'no-store');
    res.json({
      enabled: isValidGa4,
      measurementId: isValidGa4 ? rawId : '',
      maskedId,
    });
  });

  // Serve app-ads.txt explicitly as text/plain for Google AdMob verification
  app.get('/app-ads.txt', (_req, res) => {
    const appAdsPath = path.resolve(__dirname, 'public', 'app-ads.txt');
    if (fs.existsSync(appAdsPath)) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.sendFile(appAdsPath);
    } else {
      res.status(404).type('text/plain').send('Not found');
    }
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('App build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Arrow Escape server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
