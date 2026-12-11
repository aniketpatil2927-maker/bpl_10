import fs from 'fs';
import path from 'path';
import { PlayerAvailability, PlayerRole, Registration } from '../models/types';

export interface ReportSummaryData {
  generatedAt: string;
  totals: {
    total: number;
    today: number;
    batsman: number;
    bowler: number;
    allRounder: number;
    wicketKeeper: number;
    pending: number;
    approved: number;
    rejected: number;
  };
  roleStats: Array<{
    role: PlayerRole;
    labelMarathi: string;
    labelEnglish: string;
    count: number;
  }>;
  registrations: Registration[];
}

function escapeHtml(value: string | null | undefined): string {
  if (!value) return '';
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatRole(role: PlayerRole): string {
  switch (role) {
    case 'batsman':
      return 'फलंदाज (Batsman)';
    case 'bowler':
      return 'गोलंदाज (Bowler)';
    case 'all_rounder':
      return 'अष्टपैलू (All-Rounder)';
    case 'wk':
      return 'यष्टीरक्षक (WK)';
    default:
      return role;
  }
}

function formatAvail(avail: PlayerAvailability): string {
  switch (avail) {
    case 'feb_28':
      return '२८ फेब्रु २०२७';
    case 'mar_1':
      return '१ मार्च २०२७';
    case 'both':
      return 'दोन्ही दिवस';
    default:
      return avail;
  }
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

  const roleRows = data.roleStats
    .map(
      (r) => `
      <tr>
        <td>${escapeHtml(r.labelMarathi)} (${escapeHtml(r.labelEnglish)})</td>
        <td style="text-align:right; font-weight:700;">${r.count}</td>
      </tr>`
    )
    .join('');

  const regRows = data.registrations
    .map((r, idx) => {
      const jerseyDisplay =
        r.jersey_size === 'other' && r.jersey_size_other
          ? `Other (${r.jersey_size_other})`
          : r.jersey_size;
      return `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(r.registration_no)}</strong></td>
        <td>${escapeHtml(r.player_name)}</td>
        <td>${escapeHtml(r.mobile)}</td>
        <td>${escapeHtml(formatRole(r.player_role))}</td>
        <td>${escapeHtml(r.jersey_name)} (#${escapeHtml(r.jersey_number)})</td>
        <td>${escapeHtml(jerseyDisplay)} / ${escapeHtml(r.track_pant_size)}</td>
        <td>${escapeHtml(formatAvail(r.availability))}</td>
        <td>${escapeHtml(r.status.toUpperCase())}</td>
      </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8" />
  <title>BPL Season 10 Player Registrations Report</title>
  <style>
    ${fontCss}
    @page { size: A4 portrait; margin: 10mm; }
    body { font-family: 'Noto Sans Devanagari', 'Nirmala UI', Arial, sans-serif; color: #0F172A; font-size: 9.5px; }
    .banner { background: #0F274A; color: #FFF; padding: 11px 14px; border-bottom: 3px solid #D4AF37; border-radius: 6px; margin-bottom: 10px; display:flex; justify-content:space-between; align-items:center; }
    .banner h1 { margin: 0; font-size: 15px; color: #FDE047; }
    .banner p { margin: 2px 0 0; font-size: 9.5px; color: #E2E8F0; }
    .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
    .stat-card { border: 1px solid #CBD5E1; border-radius: 5px; padding: 7px 9px; background: #F8FAFC; }
    .stat-label { font-size: 8.5px; color: #475569; }
    .stat-val { font-size: 15px; font-weight: 700; color: #0F274A; margin-top: 2px; }
    h2 { font-size: 11.5px; color: #0F274A; margin: 9px 0 5px; border-left: 3px solid #D4AF37; padding-left: 7px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
    th, td { border: 1px solid #CBD5E1; padding: 4px 5px; text-align: left; }
    th { background: #0F274A; color: #FDE047; font-size: 8.8px; }
    tr:nth-child(even) td { background: #F8FAFC; }
  </style>
</head>
<body>
  <div class="banner">
    <div>
      <h1>BPL Season 10 — खेळाडू नोंदणी अहवाल (Player Registrations Report)</h1>
      <p>बेलवाडी प्रीमियर लीग (हंगाम १०)</p>
    </div>
    <div style="text-align:right; font-size:8.5px;">
      Generated: ${escapeHtml(data.generatedAt)}
    </div>
  </div>

  <div class="stats">
    <div class="stat-card"><div class="stat-label">एकूण खेळाडू (Total)</div><div class="stat-val">${data.totals.total}</div></div>
    <div class="stat-card"><div class="stat-label">आजची नोंदणी (Today)</div><div class="stat-val">${data.totals.today}</div></div>
    <div class="stat-card"><div class="stat-label">मंजूर (Approved)</div><div class="stat-val">${data.totals.approved}</div></div>
    <div class="stat-card"><div class="stat-label">प्रलंबित (Pending)</div><div class="stat-val">${data.totals.pending}</div></div>
  </div>

  <h2>भूमिकानिहाय खेळाडू संख्या (Role-wise Summary)</h2>
  <table>
    <thead><tr><th>भूमिका (Role)</th><th style="text-align:right;">खेळाडू (Count)</th></tr></thead>
    <tbody>${roleRows}</tbody>
  </table>

  <h2>नोंदणीकृत खेळाडूंची यादी (Registered Players List)</h2>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Reg. No.</th>
        <th>खेळाडूचे नाव (Player)</th>
        <th>मोबाईल</th>
        <th>भूमिका (Role)</th>
        <th>जर्सी नाव / क्र.</th>
        <th>जर्सी / पँट</th>
        <th>उपलब्धता</th>
        <th>स्थिती</th>
      </tr>
    </thead>
    <tbody>${regRows || '<tr><td colspan="9" style="text-align:center;">No player registrations found.</td></tr>'}</tbody>
  </table>
</body>
</html>`;
}
