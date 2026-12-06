import type { ScanAnalysisResult } from '../types/index.ts';

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, maxLines);
}

function verdictPalette(verdict: ScanAnalysisResult['verdict']): {
  accent: string;
  bg: string;
  text: string;
} {
  switch (verdict) {
    case 'Dangerous':
      return { accent: '#B91C1C', bg: '#FEF2F2', text: '#7F1D1D' };
    case 'Likely Scam':
      return { accent: '#C2410C', bg: '#FFF7ED', text: '#7C2D12' };
    case 'Suspicious':
      return { accent: '#B45309', bg: '#FFFBEB', text: '#78350F' };
    default:
      return { accent: '#15803D', bg: '#F0FDF4', text: '#14532D' };
  }
}

/** Renders a downloadable PNG case-file summary card on HTML5 Canvas for easy offline sharing. */
export function downloadReportPng(result: ScanAnalysisResult): void {
  const width = 1200;
  const height = 760;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const palette = verdictPalette(result.verdict);
  ctx.fillStyle = '#0D1117';
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = '#FAF9F6';
  ctx.beginPath();
  ctx.roundRect(44, 44, width - 88, height - 88, 16);
  ctx.fill();

  ctx.fillStyle = '#111827';
  ctx.font = '700 24px "Fraunces", Georgia, serif';
  ctx.fillText('ScamShield AI — Investigation Note', 88, 108);

  ctx.fillStyle = '#4B5563';
  ctx.font = '500 16px "DM Sans", sans-serif';
  ctx.fillText(`${new Date(result.timestamp).toLocaleString()}  ·  ${result.scamType}`, 88, 138);

  ctx.strokeStyle = '#E5E2DC';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(88, 164);
  ctx.lineTo(width - 88, 164);
  ctx.stroke();

  ctx.fillStyle = palette.bg;
  ctx.beginPath();
  ctx.roundRect(88, 192, 230, 152, 12);
  ctx.fill();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  ctx.font = '700 62px "JetBrains Mono", monospace';
  ctx.fillText(`${result.riskScore}`, 114, 268);
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#4B5563';
  ctx.fillText('/100', 226, 268);

  ctx.fillStyle = palette.text;
  ctx.font = '700 20px "DM Sans", sans-serif';
  ctx.fillText(result.verdict.toUpperCase(), 114, 314);

  ctx.fillStyle = '#111827';
  ctx.font = '700 26px "Fraunces", Georgia, serif';
  wrapLines(ctx, result.headline, 740, 2).forEach((line, i) => {
    ctx.fillText(line, 354, 228 + i * 36);
  });

  ctx.fillStyle = '#374151';
  ctx.font = '400 18px "DM Sans", sans-serif';
  wrapLines(ctx, result.summary, 740, 3).forEach((line, i) => {
    ctx.fillText(line, 354, 306 + i * 28);
  });

  ctx.fillStyle = '#111827';
  ctx.font = '700 20px "Fraunces", Georgia, serif';
  ctx.fillText('Key Findings', 88, 404);

  const flags = result.redFlags.slice(0, 3);
  if (flags.length === 0) {
    ctx.fillStyle = '#4B5563';
    ctx.font = '400 17px "DM Sans", sans-serif';
    ctx.fillText('No critical scam indicators detected. Continue verifying official senders.', 88, 438);
  } else {
    flags.forEach((flag, idx) => {
      const y = 438 + idx * 54;
      ctx.fillStyle = palette.accent;
      ctx.font = '700 17px "DM Sans", sans-serif';
      ctx.fillText(`• ${flag.title.slice(0, 72)}`, 88, y);
      ctx.fillStyle = '#4B5563';
      ctx.font = '400 15px "DM Sans", sans-serif';
      const detail = wrapLines(ctx, flag.explanation, 990, 1)[0] ?? '';
      ctx.fillText(detail, 104, y + 22);
    });
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(88, 608, width - 176, 76, 10);
  ctx.fill();
  ctx.strokeStyle = '#D6D3CD';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#111827';
  ctx.font = '700 16px "DM Sans", sans-serif';
  ctx.fillText('Next step:', 110, 638);
  ctx.fillStyle = '#374151';
  ctx.font = '500 16px "DM Sans", sans-serif';
  const actionLine =
    wrapLines(ctx, result.simpleAction || result.whatToDoNow[0] || 'Do not click or pay.', 960, 1)[0] ?? '';
  ctx.fillText(actionLine, 110, 666);

  const link = document.createElement('a');
  link.download = `scamshield-report-${result.riskScore}-${result.id.slice(-6)}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

/** Builds a concise, plain-language warning ready to paste into WhatsApp family groups. */
export function buildFamilyWhatsAppWarning(result: ScanAnalysisResult): string {
  const verdictLine =
    result.riskScore >= 50
      ? `SCAM WARNING (${result.riskScore}/100 — ${result.verdict})`
      : `Safety Check (${result.riskScore}/100 — ${result.verdict})`;

  return [
    verdictLine,
    '',
    result.simpleSummary,
    '',
    `What to do: ${result.simpleAction}`,
    result.impersonatedEntity ? `Pretending to be: ${result.impersonatedEntity}` : '',
    `Report (${result.reportingInfo.country}): ${result.reportingInfo.primaryHotline} | ${result.reportingInfo.portalUrl}`,
    '',
    'Checked with ScamShield AI',
  ]
    .filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))
    .join('\n');
}
