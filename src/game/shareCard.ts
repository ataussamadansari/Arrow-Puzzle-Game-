export interface ShareCardPayload {
  kind: 'victory' | 'rank';
  playerName: string;
  headline: string; // e.g., "LEVEL 14 CLEARED!" or "GLOBAL RANK #3"
  subline: string; // e.g., "Daily Challenge · Bird Escape"
  stars: number; // 1..3 for victory, or 0 to hide star row
  totalStars: number;
  highestLevel: number;
  coinsEarned?: number;
  rank?: number | null;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  filled: boolean
) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? outerR : innerR;
    const px = cx + Math.cos(angle) * r;
    const py = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  if (filled) {
    const g = ctx.createLinearGradient(cx, cy - outerR, cx, cy + outerR);
    g.addColorStop(0, '#FFF78C');
    g.addColorStop(0.55, '#FFD000');
    g.addColorStop(1, '#F59E0B');
    ctx.fillStyle = g;
    ctx.shadowColor = 'rgba(245, 158, 11, 0.45)';
    ctx.shadowBlur = 18;
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#B45309';
    ctx.stroke();
  } else {
    ctx.fillStyle = '#E2E8F0';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#CBD5E1';
    ctx.stroke();
  }
  ctx.restore();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export async function renderScoreCard(
  payload: ShareCardPayload
): Promise<{ dataUrl: string; blob: Blob | null }> {
  const size = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: '', blob: null };
  }

  // 1. Vibrant Azure Sky Backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, size);
  bg.addColorStop(0, '#0086E6');
  bg.addColorStop(0.5, '#00B4FF');
  bg.addColorStop(1, '#38BDF8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Subtle decorative sky circles / sparkles
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  [
    [130, 140, 95],
    [950, 180, 120],
    [110, 910, 115],
    [960, 880, 90],
  ].forEach(([x, y, r]) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();

  // 2. Center Glossy White Card
  ctx.save();
  ctx.shadowColor = 'rgba(0, 56, 122, 0.35)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 18;
  drawRoundedRect(ctx, 84, 130, 912, 820, 64);
  const cardGrad = ctx.createLinearGradient(0, 130, 0, 950);
  cardGrad.addColorStop(0, '#FFFFFF');
  cardGrad.addColorStop(1, '#F1F7FF');
  ctx.fillStyle = cardGrad;
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();
  ctx.restore();

  // 3. Top Glossy Pink Ribbon Badge
  ctx.save();
  ctx.shadowColor = 'rgba(224, 20, 121, 0.38)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 8;
  drawRoundedRect(ctx, 270, 74, 540, 108, 54);
  const ribbonGrad = ctx.createLinearGradient(0, 74, 0, 182);
  ribbonGrad.addColorStop(0, '#FF70C2');
  ribbonGrad.addColorStop(0.55, '#FF2E93');
  ribbonGrad.addColorStop(1, '#D80F72');
  ctx.fillStyle = ribbonGrad;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 46px "Fredoka", "Nunito", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARROW ESCAPE', size / 2, 130);

  // 4. App Icon Centerpiece
  const iconImg = await loadImage('/icon-512.jpg');
  const iconSize = 188;
  const iconX = (size - iconSize) / 2;
  const iconY = 216;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 78, 154, 0.25)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 10;
  drawRoundedRect(ctx, iconX, iconY, iconSize, iconSize, 42);
  ctx.fillStyle = '#0095FF';
  ctx.fill();
  ctx.clip();
  if (iconImg) {
    ctx.drawImage(iconImg, iconX, iconY, iconSize, iconSize);
  }
  ctx.restore();
  ctx.save();
  drawRoundedRect(ctx, iconX, iconY, iconSize, iconSize, 42);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#FFFFFF';
  ctx.stroke();
  ctx.restore();

  // 5. Stars (Victory) or Rank Pill (Leaderboard)
  if (payload.kind === 'victory' && payload.stars > 0) {
    drawStar(ctx, size / 2 - 120, 474, 44, 20, payload.stars >= 1);
    drawStar(ctx, size / 2, 456, 54, 24, payload.stars >= 2);
    drawStar(ctx, size / 2 + 120, 474, 44, 20, payload.stars >= 3);
  } else {
    drawRoundedRect(ctx, 355, 434, 370, 68, 34);
    ctx.fillStyle = '#FEF3C7';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#F59E0B';
    ctx.stroke();
    ctx.fillStyle = '#92400E';
    ctx.font = '800 32px "Fredoka", "Nunito", system-ui, sans-serif';
    ctx.fillText(
      payload.rank ? `GLOBAL RANK #${payload.rank}` : 'TOP PUZZLE PLAYER',
      size / 2,
      469
    );
  }

  // 6. Main Headline & Subtitle
  ctx.fillStyle = '#3B1872';
  ctx.font = '800 62px "Fredoka", "Nunito", system-ui, sans-serif';
  ctx.fillText(payload.headline, size / 2, 576);

  ctx.fillStyle = '#0284C7';
  ctx.font = '700 30px "Nunito", system-ui, sans-serif';
  ctx.fillText(payload.subline, size / 2, 628);

  // 7. 3 Stat Tiles
  const stats = [
    { label: 'PLAYER', value: payload.playerName.slice(0, 14) },
    { label: 'TOTAL STARS', value: `${payload.totalStars} ★` },
    payload.kind === 'victory' && payload.coinsEarned
      ? { label: 'REWARD', value: `+${payload.coinsEarned}` }
      : { label: 'BEST LEVEL', value: `Lv.${payload.highestLevel}` },
  ];

  const tileW = 248;
  const tileH = 128;
  const gap = 24;
  const startX = (size - (tileW * 3 + gap * 2)) / 2;
  const tileY = 678;

  stats.forEach((st, idx) => {
    const x = startX + idx * (tileW + gap);
    drawRoundedRect(ctx, x, tileY, tileW, tileH, 28);
    ctx.fillStyle = '#EEF5FF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#D2E6FF';
    ctx.stroke();

    ctx.fillStyle = '#64748B';
    ctx.font = '800 21px "Nunito", system-ui, sans-serif';
    ctx.fillText(st.label, x + tileW / 2, tileY + 42);

    ctx.fillStyle = '#1E1B4B';
    ctx.font = '800 36px "Fredoka", "Nunito", system-ui, sans-serif';
    ctx.fillText(st.value, x + tileW / 2, tileY + 88);
  });

  // 8. Bottom Challenge CTA Bar
  drawRoundedRect(ctx, 164, 842, 752, 74, 37);
  const ctaGrad = ctx.createLinearGradient(164, 842, 916, 842);
  ctaGrad.addColorStop(0, '#16A34A');
  ctaGrad.addColorStop(1, '#22C55E');
  ctx.fillStyle = ctaGrad;
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 30px "Fredoka", "Nunito", system-ui, sans-serif';
  ctx.fillText('Can you beat my score? Play Arrow Escape!', size / 2, 880);

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png')
  );

  return { dataUrl, blob };
}

export function getPublicAppUrl(): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}${window.location.pathname}`;
}

export function buildShareText(payload: ShareCardPayload): string {
  const url = getPublicAppUrl();
  if (payload.kind === 'victory') {
    const starText = '★'.repeat(Math.max(1, Math.min(3, payload.stars)));
    return `${payload.playerName} just cleared ${payload.headline} (${starText}) in Arrow Escape! Total Stars: ${payload.totalStars}. Can you beat my score? ${url}`;
  }
  const rankPart = payload.rank ? `Rank #${payload.rank} ` : '';
  return `${payload.playerName} reached ${rankPart}Level ${payload.highestLevel} (${payload.totalStars} ★) in Arrow Escape! Try beating my score: ${url}`;
}
