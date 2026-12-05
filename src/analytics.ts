import firebaseConfig from '../firebase-applet-config.json';

export interface AnalyticsEventLog {
  name: string;
  time: string;
  sentToGa: boolean;
  summary: string;
}

export interface AnalyticsStatus {
  enabled: boolean;
  measurementId: string;
  maskedId: string;
  eventsTracked: number;
  recentEvents: AnalyticsEventLog[];
}

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const GA4_PATTERN = /^G-[A-Z0-9]{6,20}$/;
const DEFAULT_GA4_ID = 'G-08KMMN1MVJ';

let activeMeasurementId = DEFAULT_GA4_ID;
let activeMaskedId = `${DEFAULT_GA4_ID.slice(0, 4)}••••${DEFAULT_GA4_ID.slice(-3)}`;
let configuredMeasurementId = DEFAULT_GA4_ID;
let initialized = false;
let eventsTracked = 0;
const recentEvents: AnalyticsEventLog[] = [];
const pendingQueue: Array<{
  name: string;
  params: Record<string, string | number | boolean>;
}> = [];
const listeners = new Set<(status: AnalyticsStatus) => void>();

function notifyListeners() {
  const snapshot = getAnalyticsStatus();
  listeners.forEach((fn) => fn(snapshot));
}

export function subscribeAnalyticsStatus(
  listener: (status: AnalyticsStatus) => void
): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function maskGaId(id: string): string {
  if (!GA4_PATTERN.test(id)) return 'Not configured';
  return `${id.slice(0, 4)}••••${id.slice(-3)}`;
}

function formatNowTime(): string {
  const d = new Date();
  return d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function summarizeParams(
  params?: Record<string, string | number | boolean>
): string {
  if (!params) return '';
  return Object.entries(params)
    .slice(0, 3)
    .map(([k, v]) => `${k}=${v}`)
    .join(' · ');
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

  if (configuredMeasurementId === measurementId) return;
  configuredMeasurementId = measurementId;

  window.gtag('js', new Date());
  window.gtag('config', measurementId, {
    send_page_view: true,
    anonymize_ip: true,
  });
}

export async function initAnalytics(forceRefresh = false): Promise<AnalyticsStatus> {
  if (initialized && !forceRefresh) {
    return getAnalyticsStatus();
  }

  let candidateId = '';
  const apiBase = (
    (import.meta.env.VITE_API_BASE_URL as string | undefined) || ''
  ).replace(/\/+$/, '');

  // 1. Prefer server secret env GA_MEASUREMENT_ID
  try {
    const res = await fetch(`${apiBase}/api/analytics-config`, {
      cache: 'no-store',
    });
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

  // 2. Fallback to Firebase measurementId or built-in public GA4 tag
  if (!candidateId && typeof firebaseConfig.measurementId === 'string') {
    const fbId = firebaseConfig.measurementId.trim().toUpperCase();
    if (GA4_PATTERN.test(fbId)) {
      candidateId = fbId;
    }
  }
  if (!candidateId) {
    candidateId = DEFAULT_GA4_ID;
  }

  if (GA4_PATTERN.test(candidateId)) {
    activeMeasurementId = candidateId;
    activeMaskedId = maskGaId(candidateId);
    injectGtagScript(candidateId);

    // Flush any early events queued before GA4 config finished loading
    while (pendingQueue.length > 0) {
      const item = pendingQueue.shift();
      if (item && typeof window.gtag === 'function') {
        window.gtag('event', item.name, item.params);
      }
    }
    for (const entry of recentEvents) {
      entry.sentToGa = true;
    }
  } else {
    activeMeasurementId = '';
    activeMaskedId = 'Not configured';
    pendingQueue.length = 0;
  }

  initialized = true;
  notifyListeners();
  return getAnalyticsStatus();
}

export function getAnalyticsStatus(): AnalyticsStatus {
  return {
    enabled: Boolean(activeMeasurementId),
    measurementId: activeMeasurementId,
    maskedId: activeMaskedId,
    eventsTracked,
    recentEvents: [...recentEvents],
  };
}

function recordEvent(
  eventName: string,
  params: Record<string, string | number | boolean>
) {
  eventsTracked += 1;
  const sentNow = Boolean(activeMeasurementId && typeof window.gtag === 'function');

  if (sentNow) {
    window.gtag?.('event', eventName, params);
  } else if (!initialized) {
    pendingQueue.push({ name: eventName, params });
  }

  recentEvents.unshift({
    name: eventName,
    time: formatNowTime(),
    sentToGa: sentNow,
    summary: summarizeParams(params),
  });
  if (recentEvents.length > 15) {
    recentEvents.length = 15;
  }
  notifyListeners();
}

export function trackScreenView(screenName: string, platform: string = 'web') {
  recordEvent('screen_view', {
    screen_name: screenName,
    app_name: 'Arrow Escape',
    platform,
  });
}

export function trackEvent(
  eventName: string,
  params?: Record<string, string | number | boolean>
) {
  recordEvent(eventName, params ?? {});
}

export function applyAnalyticsConsent(personalized: boolean) {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  window.gtag('consent', 'update', {
    ad_storage: personalized ? 'granted' : 'denied',
    ad_user_data: personalized ? 'granted' : 'denied',
    ad_personalization: personalized ? 'granted' : 'denied',
    analytics_storage: 'granted',
  });
}
