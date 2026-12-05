import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  MessageCircle,
  Share2,
} from 'lucide-react';
import {
  buildShareText,
  renderScoreCard,
  ShareCardPayload,
} from '../game/shareCard';
import { CloseCircleButton, PinkRibbon } from './Chrome';

interface ShareCardModalProps {
  payload: ShareCardPayload;
  onShared: (method: string) => void;
  onClose: () => void;
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  payload,
  onShared,
  onClose,
}) => {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [cardBlob, setCardBlob] = useState<Blob | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [sharing, setSharing] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    void renderScoreCard(payload).then(({ dataUrl, blob }) => {
      if (!mounted) return;
      setPreviewUrl(dataUrl);
      setCardBlob(blob);
    });
    return () => {
      mounted = false;
    };
  }, [payload]);

  const shareText = buildShareText(payload);
  const whatsappHref = `https://api.whatsapp.com/send?text=${encodeURIComponent(
    shareText
  )}`;

  const handleNativeShare = async () => {
    if (sharing) return;
    setSharing(true);
    try {
      const nav = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };

      if (typeof nav.share === 'function') {
        if (cardBlob && typeof File !== 'undefined') {
          const file = new File([cardBlob], 'arrow-escape-score.png', {
            type: 'image/png',
          });
          if (typeof nav.canShare === 'function' && nav.canShare({ files: [file] })) {
            await nav.share({
              title: 'Arrow Escape Score',
              text: shareText,
              files: [file],
            });
            onShared('native_image');
            return;
          }
        }
        await nav.share({
          title: 'Arrow Escape Score',
          text: shareText,
        });
        onShared('native_text');
        return;
      }

      // Fallback on desktop browsers without Web Share API: download PNG + copy text
      if (previewUrl) {
        handleDownloadPng();
      }
      await handleCopyText();
    } catch {
      // User dismissed native share sheet
    } finally {
      setSharing(false);
    }
  };

  const handleDownloadPng = () => {
    if (!previewUrl) return;
    const link = document.createElement('a');
    link.href = previewUrl;
    link.download = 'arrow-escape-score.png';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    onShared('download_png');
  };

  const handleCopyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      onShared('copy_link');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard denials
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#004E9A]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Share Score Card"
    >
      <div className="animate-pop-in relative w-full max-w-sm pt-6">
        <div className="absolute left-1/2 top-0 z-20 -translate-x-1/2">
          <PinkRibbon title="Share Score" withStars compact />
        </div>
        <div className="absolute -right-2 top-4 z-30">
          <CloseCircleButton onClick={onClose} />
        </div>

        <div className="card-glossy flex flex-col items-center rounded-[32px] px-5 pb-5 pt-11 text-center">
          {/* Generated 1080×1080 Glossy Score Card Preview */}
          <div className="aspect-square w-full max-w-[260px] overflow-hidden rounded-3xl border-4 border-white bg-[#0095FF] shadow-lg">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Your Arrow Escape score card"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center font-display text-sm font-bold text-white">
                Creating score card...
              </div>
            )}
          </div>

          {/* Primary Native Share CTA */}
          <button
            type="button"
            onClick={() => void handleNativeShare()}
            disabled={!previewUrl || sharing}
            className="btn-candy-gold mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-full font-display text-lg font-extrabold disabled:opacity-60"
          >
            <Share2 className="h-5 w-5 stroke-[2.8]" />
            <span>{sharing ? 'Opening Share...' : 'Share Score Card'}</span>
          </button>

          {/* Direct WhatsApp Share Anchor (100% iframe-safe, no window.open) */}
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onShared('whatsapp')}
            className="btn-candy-green mt-2.5 flex h-11 w-full items-center justify-center gap-2 rounded-full font-display text-base font-extrabold"
          >
            <MessageCircle className="h-5 w-5 stroke-[2.6]" />
            <span>Share on WhatsApp</span>
          </a>

          {/* Secondary Utility Row: Save Image + Copy Invite */}
          <div className="mt-2.5 grid w-full grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={!previewUrl}
              className="flex h-10 items-center justify-center gap-1.5 rounded-full border-2 border-[#CBD5E1] bg-white font-display text-xs font-extrabold text-[#1E1B4B] hover:bg-slate-50 disabled:opacity-50"
            >
              <Download className="h-4 w-4 text-[#0284C7]" />
              <span>Save PNG</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopyText()}
              className="flex h-10 items-center justify-center gap-1.5 rounded-full border-2 border-[#CBD5E1] bg-white font-display text-xs font-extrabold text-[#1E1B4B] hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-[#16A34A]" />
                  <span className="text-[#16A34A]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4 text-[#7C3AED]" />
                  <span>Copy Invite</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
