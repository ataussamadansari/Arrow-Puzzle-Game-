import firebaseConfig from '../firebase-applet-config.json';

export interface AnalyticsStatus {
  enabled: boolean;
  measurementId: string;
  maskedId: string;
  eventsTracked: number;
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA4_PATTERN = /^G-[A-Z0-9]{6,20}$/;

let activeMeasurementId = '';
let activeMaskedId = 'Not configured';
let initialized = false;
let eventsTracked = 0;

function maskGaId(id: string): string {
  if (!GA4_PATTERN.test(id)) return 'Not configured';
  return `${id.slice(0, 4)}••••${id.slice(-3)}`;
}

function injectGtagScript(measurementId: string) {
  if (!GA4_PATTERN.test(measurementId)) return;

  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }

  const existing = document.querySelector<HTMLScriptElement>(
    'script[data-arrow-ga4="true"]'
  );
  if (!existing) {
    const script = document.createElement('script');
    script.async = true;
    script.dataset.arrowGa4 = 'true';
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(
      measurementId
    )}`;
    document.head.appendChild(script);
  }

  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    send_page_view: false,
    anonymize_ip: true,
  });
}

export async function initAnalytics(): Promise<AnalyticsStatus> {
  if (initialized) {
    return getAnalyticsStatus();
  }

  let candidateId = '';

  // 1. Prefer server secret env GA_MEASUREMENT_ID
  try {
    const res = await fetch('/api/analytics-config', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as {
        enabled?: boolean;
        measurementId?: string;
        maskedId?: string;
      };
      if (data.enabled && typeof data.measurementId === 'string') {
        candidateId = data.measurementId.trim().toUpperCase();
      }
    }
  } catch {
    // Fallback below if running as offline Capacitor bundle
  }

  // 2. Fallback to Firebase measurementId if configured
  if (!candidateId && typeof firebaseConfig.measurementId === 'string') {
    const fbId = firebaseConfig.measurementId.trim().toUpperCase();
    if (GA4_PATTERN.test(fbId)) {
      candidateId = fbId;
    }
  }

  if (GA4_PATTERN.test(candidateId)) {
    activeMeasurementId = candidateId;
    activeMaskedId = maskGaId(candidateId);
    injectGtagScript(candidateId);
  } else {
    activeMeasurementId = '';
    activeMaskedId = 'Not configured';
  }

  initialized = true;
  return getAnalyticsStatus();
}

export function getAnalyticsStatus(): AnalyticsStatus {
  return {
    enabled: Boolean(activeMeasurementId),
    measurementId: activeMeasurementId,
    maskedId: activeMaskedId,
    eventsTracked,
  };
}

export function trackScreenView(screenName: string, platform: string = 'web') {
  eventsTracked += 1;
  if (!activeMeasurementId || typeof window.gtag !== 'function') return;
  window.gtag('event', 'screen_view', {
    screen_name: screenName,
    app_name: 'Arrow Escape',
    platform,
  });
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
) {
  eventsTracked += 1;
  if (!activeMeasurementId || typeof window.gtag !== 'function') return;
  window.gtag('event', eventName, params ?? {});
}
