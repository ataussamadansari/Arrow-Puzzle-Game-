import React, { useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck } from 'lucide-react';

export type AdConsentChoice = 'personalized' | 'non_personalized';

/* -------------------------------------------------------------------------- */
/* 1. Play Store Glossy Splash Screen Overlay                                 */
/* -------------------------------------------------------------------------- */

interface SplashScreenOverlayProps {
  onFinished: () => void;
}

export const SplashScreenOverlay: React.FC<SplashScreenOverlayProps> = ({
  onFinished,
}) => {
  const [progress, setProgress] = useState(14);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    const step1 = window.setTimeout(() => setProgress(58), 220);
    const step2 = window.setTimeout(() => setProgress(100), 760);
    const fade = window.setTimeout(() => setFading(true), 1080);
    const done = window.setTimeout(() => onFinished(), 1420);

    return () => {
      window.clearTimeout(step1);
      window.clearTimeout(step2);
      window.clearTimeout(fade);
      window.clearTimeout(done);
    };
  }, [onFinished]);

  return (
    <div
      onClick={onFinished}
      className={`fixed inset-0 z-[60] flex flex-col items-center justify-between overflow-hidden bg-[#0086E6] transition-opacity duration-300 ${
        fading ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      aria-label="Loading Arrow Escape"
    >
      {/* Full-bleed vertical Play Store splash artwork */}
      <img
        src="/src/assets/images/splash_screen_1796460587911.jpg"
        alt="Arrow Escape splash artwork"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center"
      />

      {/* Subtle top & bottom gradient vignettes for crisp typography legibility */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#005BB5]/55 via-transparent to-[#004A99]/80"
        aria-hidden="true"
      />

      {/* Top Title Brand Lockup */}
      <div className="relative z-10 mt-10 flex flex-col items-center px-6 text-center sm:mt-14">
        <div className="mb-3 h-16 w-16 overflow-hidden rounded-2xl border-[3px] border-white shadow-[0_8px_22px_rgba(0,45,105,0.45)]">
          <img
            src="/src/assets/images/app_icon_1796460587882.jpg"
            alt="Arrow Escape icon"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
        <h1 className="font-display text-4xl font-extrabold tracking-wide text-white drop-shadow-[0_4px_12px_rgba(0,48,110,0.65)]">
          Arrow Escape
        </h1>
        <p className="mt-1 font-display text-sm font-bold text-[#E0F2FE] drop-shadow">
          Untangle · Glide · Escape
        </p>
      </div>

      {/* Bottom Glossy Loading Bar */}
      <div className="relative z-10 mb-12 flex w-full max-w-xs flex-col items-center px-6">
        <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-white/85 bg-[#0A3B73]/70 p-0.5 shadow-lg">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#55FF9E] via-[#FFE64A] to-[#FF78C8] transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="mt-2 font-display text-xs font-bold tracking-wide text-white/90 drop-shadow">
          Loading puzzles...
        </span>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Google AdMob UMP / GDPR Ad Privacy Consent Dialog                       */
/* -------------------------------------------------------------------------- */

interface AdConsentModalProps {
  currentChoice: AdConsentChoice | null;
  onSelectChoice: (choice: AdConsentChoice) => void;
  onOpenPrivacyPolicy: () => void;
}

export const AdConsentModal: React.FC<AdConsentModalProps> = ({
  currentChoice,
  onSelectChoice,
  onOpenPrivacyPolicy,
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#003570]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Ad Privacy and Consent"
    >
      <div className="animate-pop-in card-glossy w-full max-w-sm overflow-hidden rounded-[32px]">
        {/* Header */}
        <div className="flex items-center justify-center gap-2 bg-gradient-to-b from-[#38BDF8] to-[#0284C7] px-5 py-4 text-white">
          <ShieldCheck className="h-6 w-6" />
          <h2 className="font-display text-xl font-extrabold">
            Your Ad Privacy Choices
          </h2>
        </div>

        <div className="space-y-4 p-5 text-left">
          <div className="flex items-center gap-3 rounded-2xl bg-[#F0F9FF] p-3">
            <img
              src="/src/assets/images/app_icon_1796460587882.jpg"
              alt="Arrow Escape"
              referrerPolicy="no-referrer"
              className="h-12 w-12 shrink-0 rounded-xl border-2 border-white shadow"
            />
            <p className="text-xs font-semibold leading-relaxed text-slate-700">
              Arrow Escape stays free with Google AdMob ads and Google Analytics.
              Choose how ads are shown to you. You can change this anytime in{' '}
              <span className="font-bold text-[#0369A1]">Settings</span>.
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onSelectChoice('personalized')}
              className="btn-candy-green flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3.5 font-display text-base font-extrabold"
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>Accept Personalized Ads</span>
              {currentChoice === 'personalized' && (
                <span className="ml-1 rounded-full bg-white/30 px-2 py-0.5 text-[10px]">
                  Active
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => onSelectChoice('non_personalized')}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-slate-300 bg-slate-100 px-4 py-3 font-display text-sm font-extrabold text-slate-800 transition-colors hover:bg-slate-200"
            >
              <span>Use Non-Personalized Ads</span>
              {currentChoice === 'non_personalized' && (
                <span className="ml-1 rounded-full bg-slate-300 px-2 py-0.5 text-[10px]">
                  Active
                </span>
              )}
            </button>
          </div>

          <div className="text-center">
            <button
              type="button"
              onClick={onOpenPrivacyPolicy}
              className="text-xs font-bold text-[#0284C7] underline underline-offset-2 hover:text-[#0369A1]"
            >
              Read Privacy Policy &amp; Terms
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
