import type { ScanAnalysisResult } from '../../shared/types.ts';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines: number): string[] {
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

function verdictPalette(verdict: ScanAnalysisResult['verdict']): { accent: string; bg: string; text: string } {
  switch (verdict) {
    case 'Dangerous':
      return { accent: '#DC2626', bg: '#FEF2F2', text: '#991B1B' };
    case 'Likely Scam':
      return { accent: '#EA580C', bg: '#FFF7ED', text: '#9A3412' };
    case 'Suspicious':
      return { accent: '#D97706', bg: '#FFFBEB', text: '#92400E' };
    default:
      return { accent: '#16A34A', bg: '#F0FDF4', text: '#166534' };
  }
}

/**
 * Generates a crisp, shareable PNG safety report card on HTML5 Canvas and downloads it.
 */
export function downloadReportPng(result: ScanAnalysisResult): void {
  const width = 1200;
  const height = 760;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const palette = verdictPalette(result.verdict);

  // Background
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, width, height);

  // Main card surface
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(44, 44, width - 88, height - 88, 20);
  ctx.fill();

  // Header strip
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('ScamShield AI — Safety Report', 88, 108);

  ctx.fillStyle = '#64748B';
  ctx.font = '500 16px "DM Sans", sans-serif';
  const dateStr = new Date(result.timestamp).toLocaleString();
  ctx.fillText(`${dateStr}  ·  ${result.scamType}`, 88, 138);

  // Divider
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(88, 164);
  ctx.lineTo(width - 88, 164);
  ctx.stroke();

  // Score block
  ctx.fillStyle = palette.bg;
  ctx.beginPath();
  ctx.roundRect(88, 192, 230, 152, 16);
  ctx.fill();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  ctx.font = '800 64px "JetBrains Mono", monospace';
  ctx.fillText(`${result.riskScore}`, 116, 268);
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillStyle = '#64748B';
  ctx.fillText('/100', 228, 268);

  ctx.fillStyle = palette.text;
  ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(result.verdict.toUpperCase(), 116, 314);

  // Headline + Summary
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
  const headlineLines = wrapLines(ctx, result.headline, 740, 2);
  headlineLines.forEach((line, i) => {
    ctx.fillText(line, 354, 228 + i * 36);
  });

  ctx.fillStyle = '#334155';
  ctx.font = '400 18px "DM Sans", sans-serif';
  const summaryLines = wrapLines(ctx, result.summary, 740, 3);
  summaryLines.forEach((line, i) => {
    ctx.fillText(line, 354, 306 + i * 28);
  });

  // Top Red Flags
  ctx.fillStyle = '#0F172A';
  ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Key Findings', 88, 404);

  const flags = result.redFlags.slice(0, 3);
  if (flags.length === 0) {
    ctx.fillStyle = '#475569';
    ctx.font = '400 17px "DM Sans", sans-serif';
    ctx.fillText('No critical scam indicators detected. Continue to verify official senders.', 88, 438);
  } else {
    flags.forEach((flag, idx) => {
      const y = 438 + idx * 54;
      ctx.fillStyle = palette.accent;
      ctx.font = '700 17px "DM Sans", sans-serif';
      ctx.fillText(`• ${flag.title.slice(0, 72)}`, 88, y);
      ctx.fillStyle = '#475569';
      ctx.font = '400 15px "DM Sans", sans-serif';
      const detail = wrapLines(ctx, flag.explanation, 990, 1)[0] ?? '';
      ctx.fillText(detail, 104, y + 22);
    });
  }

  // Action box at bottom
  ctx.fillStyle = '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(88, 608, width - 176, 76, 12);
  ctx.fill();
  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = '#0F172A';
  ctx.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('Recommended Action:', 110, 638);
  ctx.fillStyle = '#334155';
  ctx.font = '500 16px "DM Sans", sans-serif';
  const actionLine = wrapLines(ctx, result.simpleAction || result.whatToDoNow[0] || 'Do not click or pay.', 960, 1)[0] ?? '';
  ctx.fillText(actionLine, 110, 666);

  const link = document.createElement('a');
  link.download = `scamshield-report-${result.riskScore}-${result.id.slice(-6)}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export function buildFamilyWhatsAppWarning(result: ScanAnalysisResult): string {
  const verdictLine =
    result.riskScore >= 50
      ? `⚠️ SCAM WARNING (${result.riskScore}/100 — ${result.verdict})`
      : `ℹ️ Safety Check (${result.riskScore}/100 — ${result.verdict})`;

  const lines = [
    verdictLine,
    '',
    result.simpleSummary,
    '',
    `👉 What to do: ${result.simpleAction}`,
    result.impersonatedEntity ? `🎭 Pretending to be: ${result.impersonatedEntity}` : '',
    `📞 Report fraud (${result.reportingInfo.country}): ${result.reportingInfo.primaryHotline} | ${result.reportingInfo.portalUrl}`,
    '',
    'Checked with ScamShield AI',
  ].filter(Boolean);

  return lines.join('\n');
}
