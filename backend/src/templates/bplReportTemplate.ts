import fs from 'fs';
import path from 'path';

export interface ReportSummaryData {
  generatedAt: string;
  totals: {
    total: number;
    today: number;
    male: number;
    female: number;
    pending: number;
    approved: number;
    rejected: number;
  };
  teamStats: Array<{
    name_marathi: string;
    name_english: string;
    count: number;
  }>;
  registrations: Array<{
    registration_no: string;
    owner_name: string;
    mobile: string;
    gender: string;
    team_name: string;
    co_owner_name: string | null;
    status: string;
    submitted_at: Date;
  }>;
}

function escapeHtml(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function loadEmbeddedFontCss(): string {
  const fontSpecs = [
    { file: 'noto-sans-devanagari-devanagari-400-normal.woff2', weight: 400 },
    { file: 'noto-sans-devanagari-devanagari-700-normal.woff2', weight: 700 },
    { file: 'noto-sans-devanagari-latin-400-normal.woff2', weight: 400 },
    { file: 'noto-sans-devanagari-latin-700-normal.woff2', weight: 700 },
  ];
  let css = '';
  for (const spec of fontSpecs) {
    const candidates = [
      path.resolve(process.cwd(), 'node_modules/@fontsource/noto-sans-devanagari/files', spec.file),
      path.resolve(__dirname, '..', '..', 'node_modules/@fontsource/noto-sans-devanagari/files', spec.file),
    ];
    const p = candidates.find((c) => fs.existsSync(c));
    if (p) {
      css += `@font-face { font-family: 'Noto Sans Devanagari'; font-weight: ${spec.weight}; src: url('data:font/woff2;base64,${fs.readFileSync(p).toString('base64')}') format('woff2'); }`;
    }
  }
  return css;
}

export function renderAdminReportHtml(data: ReportSummaryData): string {
  const fontCss = loadEmbeddedFontCss();

  const teamRows = data.teamStats
    .map(
      (t) => `
      <tr>
        <td>${escapeHtml(t.name_marathi)} (${escapeHtml(t.name_english)})</td>
        <td style="text-align:right; font-weight:700;">${t.count}</td>
      </tr>`
    )
    .join('');

  const regRows = data.registrations
    .map(
      (r, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(r.registration_no)}</strong></td>
        <td>${escapeHtml(r.owner_name)}</td>
        <td>${escapeHtml(r.mobile)}</td>
        <td>पुरुष</td>
        <td>${escapeHtml(r.team_name)}</td>
        <td>${escapeHtml(r.co_owner_name || '—')}</td>
        <td>${escapeHtml(r.status.toUpperCase())}</td>
      </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8" />
  <title>BPL Season 10 Registrations Report</title>
  <style>
    ${fontCss}
    @page { size: A4 portrait; margin: 12mm; }
    body { font-family: 'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif; color: #0F172A; font-size: 10px; }
    .banner { background: #0F274A; color: #FFF; padding: 12px 16px; border-bottom: 3px solid #D4AF37; border-radius: 6px; margin-bottom: 12px; display:flex; justify-content:space-between; align-items:center; }
    .banner h1 { margin: 0; font-size: 16px; color: #FDE047; }
    .banner p { margin: 2px 0 0; font-size: 10px; color: #E2E8F0; }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 14px; }
    .stat-card { border: 1px solid #CBD5E1; border-radius: 5px; padding: 8px 10px; background: #F8FAFC; }
    .stat-label { font-size: 9px; color: #475569; }
    .stat-val { font-size: 16px; font-weight: 700; color: #0F274A; margin-top: 2px; }
    h2 { font-size: 12px; color: #0F274A; margin: 10px 0 6px; border-left: 3px solid #D4AF37; padding-left: 7px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 12px; }
    th, td { border: 1px solid #CBD5E1; padding: 5px 6px; text-align: left; }
    th { background: #0F274A; color: #FDE047; font-size: 9.5px; }
    tr:nth-child(even) td { background: #F8FAFC; }
  </style>
</head>
<body>
  <div class="banner">
    <div>
      <h1>BPL Season 10 — संघ मालकी नोंदणी अहवाल (Official Report)</h1>
      <p>बेलवाडी प्रीमियर लीग (हंगाम १०)</p>
    </div>
    <div style="text-align:right; font-size:9px;">
      Generated: ${escapeHtml(data.generatedAt)}
    </div>
  </div>

  <div class="stats">
    <div class="stat-card"><div class="stat-label">एकूण नोंदणी (Total)</div><div class="stat-val">${data.totals.total}</div></div>
    <div class="stat-card"><div class="stat-label">आजची नोंदणी (Today)</div><div class="stat-val">${data.totals.today}</div></div>
    <div class="stat-card"><div class="stat-label">पुरुष (Male)</div><div class="stat-val">${data.totals.male}</div></div>
    <div class="stat-card"><div class="stat-label">मंजूर / प्रलंबित</div><div class="stat-val">${data.totals.approved} / ${data.totals.pending}</div></div>
  </div>

  <h2>संघनिहाय नोंदणी संख्या (Team-wise Summary)</h2>
  <table>
    <thead><tr><th>संघ (Team)</th><th style="text-align:right;">नोंदणी (Count)</th></tr></thead>
    <tbody>${teamRows}</tbody>
  </table>

  <h2>नोंदणी यादी (Registrations List)</h2>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Reg. No.</th>
        <th>मालक (Owner)</th>
        <th>मोबाईल</th>
        <th>लिंग</th>
        <th>संघ</th>
        <th>सह-मालक</th>
        <th>स्थिती</th>
      </tr>
    </thead>
    <tbody>${regRows || '<tr><td colspan="8" style="text-align:center;">No registrations found.</td></tr>'}</tbody>
  </table>
</body>
</html>`;
}
