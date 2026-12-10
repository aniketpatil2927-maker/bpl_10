import fs from 'fs';
import path from 'path';
import { BplSettings, Registration, Team } from '../models/types';
import { getBplLogoSvg, getTeamLogoSvg } from './svgEmblems';

function escapeHtml(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveFontFile(filename: string): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'node_modules/@fontsource/noto-sans-devanagari/files', filename),
    path.resolve(__dirname, '..', '..', 'node_modules/@fontsource/noto-sans-devanagari/files', filename),
  ];
  return candidates.find((p) => fs.existsSync(p)) || null;
}

function loadEmbeddedFontCss(): string {
  const fontSpecs = [
    { file: 'noto-sans-devanagari-devanagari-400-normal.woff2', weight: 400 },
    { file: 'noto-sans-devanagari-devanagari-600-normal.woff2', weight: 600 },
    { file: 'noto-sans-devanagari-devanagari-700-normal.woff2', weight: 700 },
    { file: 'noto-sans-devanagari-latin-400-normal.woff2', weight: 400 },
    { file: 'noto-sans-devanagari-latin-700-normal.woff2', weight: 700 },
  ];

  let css = '';
  for (const spec of fontSpecs) {
    const fontPath = resolveFontFile(spec.file);
    if (fontPath) {
      const b64 = fs.readFileSync(fontPath).toString('base64');
      css += `
        @font-face {
          font-family: 'Noto Sans Devanagari';
          font-style: normal;
          font-weight: ${spec.weight};
          src: url('data:font/woff2;base64,${b64}') format('woff2');
        }
      `;
    }
  }
  return css;
}

function formatDateInMarathiStyle(dateVal: Date | string): string {
  const dt = new Date(dateVal);
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = dt.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function renderBplSeason10DocumentHtml(params: {
  registration: Registration;
  teams: Team[];
  settings: BplSettings;
}): string {
  const { registration, teams, settings } = params;
  const fontCss = loadEmbeddedFontCss();
  const formattedDate = formatDateInMarathiStyle(registration.submitted_at);
  const isMale = true;

  const teamShowcaseHtml = teams
    .map((team) => {
      const isSelected = team.id === registration.team_id;
      return `
        <div class="team-card ${isSelected ? 'team-card-selected' : ''}">
          <div class="team-logo-wrap">
            ${getTeamLogoSvg(team.code, 30)}
          </div>
          <div class="team-name-row">
            <span class="chk-box ${isSelected ? 'chk-checked' : ''}">${isSelected ? '✓' : ''}</span>
            <span class="team-label">${escapeHtml(team.name_marathi)}</span>
          </div>
        </div>
      `;
    })
    .join('');

  const teamCheckboxesInlineHtml = teams
    .map((team) => {
      const isSelected = team.id === registration.team_id;
      return `
        <span class="inline-team-choice ${isSelected ? 'inline-team-selected' : ''}">
          <span class="chk-box-sm ${isSelected ? 'chk-checked' : ''}">${isSelected ? '✓' : ''}</span>
          <span>${escapeHtml(team.name_marathi)}</span>
        </span>
      `;
    })
    .join('');

  const rulesHtml = settings.rules_items
    .map((rule) => `<li>${escapeHtml(rule)}</li>`)
    .join('');

  const prizeRowsHtml = settings.prize_items
    .map(
      (item, idx) => `
      <tr class="${idx % 2 === 1 ? 'prize-alt-row' : ''}">
        <td class="prize-rank">${escapeHtml(item.rank)}</td>
        <td class="prize-amount">${escapeHtml(item.prize)}</td>
        <td class="prize-desc">${escapeHtml(item.description)}</td>
      </tr>
    `
    )
    .join('');

  const bidDisplay =
    registration.final_bid_amount !== null && registration.final_bid_amount !== undefined
      ? `₹ ${Number(registration.final_bid_amount).toLocaleString('en-IN')}/-`
      : '₹ ________________';

  return `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(registration.registration_no)} - BPL Season 10</title>
  <style>
    ${fontCss}

    @page {
      size: A4 portrait;
      margin: 8mm;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    body {
      font-family: 'Noto Sans Devanagari', 'Nirmala UI', 'Mangal', Arial, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
      font-size: 10.5px;
      line-height: 1.42;
    }

    .page-sheet {
      width: 194mm;
      min-height: 281mm;
      margin: 0 auto;
      border: 2.5px solid #0F274A;
      padding: 3px;
      background: #FFFFFF;
      display: flex;
      flex-direction: column;
    }

    .page-inner {
      border: 1.2px solid #D4AF37;
      padding: 9px 11px;
      flex: 1;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      gap: 7px;
    }

    /* HEADER */
    .header-banner {
      background: linear-gradient(135deg, #091830 0%, #0F274A 58%, #163A6D 100%);
      color: #FFFFFF;
      border-radius: 4px;
      border-bottom: 3.5px solid #D4AF37;
      padding: 9px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .header-logo {
      flex: 0 0 auto;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .header-center {
      flex: 1;
      text-align: center;
    }

    .header-title {
      font-size: 17px;
      font-weight: 700;
      color: #FDE047;
      letter-spacing: 0.2px;
      line-height: 1.25;
    }

    .header-subtitle {
      font-size: 12px;
      font-weight: 600;
      color: #FFFFFF;
      margin-top: 2px;
    }

    .header-meta {
      margin-top: 4px;
      display: inline-block;
      background: rgba(212, 175, 55, 0.16);
      border: 1px solid rgba(253, 224, 71, 0.45);
      color: #FEF9C3;
      font-size: 9px;
      padding: 2px 10px;
      border-radius: 999px;
    }

    .reg-meta-box {
      flex: 0 0 auto;
      background: #FFFFFF;
      color: #0F274A;
      border: 1.5px solid #D4AF37;
      border-radius: 4px;
      padding: 5px 8px;
      text-align: right;
      min-width: 124px;
    }

    .reg-meta-label {
      font-size: 8px;
      font-weight: 700;
      color: #475569;
      text-transform: uppercase;
    }

    .reg-meta-no {
      font-size: 12px;
      font-weight: 700;
      color: #0F274A;
      margin-top: 1px;
    }

    .reg-meta-date {
      font-size: 8.5px;
      color: #334155;
      margin-top: 2px;
      border-top: 1px solid #E2E8F0;
      padding-top: 2px;
    }

    /* TEAM SHOWCASE */
    .teams-showcase {
      display: grid;
      grid-template-columns: repeat(6, 1fr);
      gap: 5px;
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-radius: 4px;
      padding: 5px 6px;
    }

    .team-card {
      background: #FFFFFF;
      border: 1px solid #CBD5E1;
      border-radius: 3px;
      padding: 4px 3px;
      text-align: center;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 3px;
    }

    .team-card-selected {
      border: 1.8px solid #0F274A;
      background: #FEF9C3;
      box-shadow: inset 0 0 0 1px #D4AF37;
    }

    .team-logo-wrap {
      display: flex;
      align-items: center;
      justify-content: center;
      height: 30px;
    }

    .team-name-row {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 3px;
      font-size: 8px;
      font-weight: 700;
      color: #0F274A;
      line-height: 1.15;
    }

    .chk-box, .chk-box-sm {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 11px;
      height: 11px;
      border: 1.3px solid #0F274A;
      border-radius: 2px;
      font-size: 8.5px;
      font-weight: 700;
      line-height: 1;
      background: #FFFFFF;
      flex-shrink: 0;
    }

    .chk-box-sm {
      width: 10px;
      height: 10px;
      font-size: 8px;
    }

    .chk-checked {
      background: #0F274A;
      color: #FDE047;
      border-color: #0F274A;
    }

    /* SECTION HEADINGS */
    .sec-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 4px 8px;
      font-size: 11px;
      font-weight: 700;
      border-radius: 3px 3px 0 0;
    }

    .sec-head-navy {
      background: #0F274A;
      color: #FDE047;
      border-bottom: 2px solid #D4AF37;
    }

    .sec-head-gold {
      background: #92400E;
      color: #FEF3C7;
      border-bottom: 2px solid #F59E0B;
    }

    .sec-head-green {
      background: #14532D;
      color: #DCFCE7;
      border-bottom: 2px solid #22C55E;
    }

    /* OWNERSHIP TABLE */
    .details-box {
      border: 1.2px solid #0F274A;
      border-radius: 4px;
      overflow: hidden;
    }

    .details-table {
      width: 100%;
      border-collapse: collapse;
    }

    .details-table td {
      border-bottom: 1px solid #CBD5E1;
      padding: 5px 8px;
      vertical-align: middle;
    }

    .details-table tr:last-child td {
      border-bottom: none;
    }

    .td-label {
      width: 34%;
      background: #F1F5F9;
      font-weight: 700;
      color: #0F274A;
      border-right: 1px solid #CBD5E1;
      font-size: 10px;
    }

    .td-value {
      width: 66%;
      font-weight: 600;
      color: #0F172A;
      font-size: 10.5px;
    }

    .gender-options {
      display: flex;
      align-items: center;
      gap: 18px;
    }

    .gender-item {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-weight: 600;
    }

    .inline-teams-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 4px 6px;
    }

    .inline-team-choice {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 9.2px;
      color: #334155;
    }

    .inline-team-selected {
      font-weight: 700;
      color: #0F274A;
    }

    /* RULES SECTION */
    .rules-box {
      border: 1.2px solid #D97706;
      background: #FFFBEB;
      border-radius: 4px;
      overflow: hidden;
    }

    .rules-list {
      padding: 6px 12px 6px 24px;
      margin: 0;
      font-size: 9.4px;
      color: #1E293B;
      line-height: 1.42;
    }

    .rules-list li {
      margin-bottom: 2.5px;
    }

    .rules-list li:last-child {
      margin-bottom: 0;
    }

    /* PRIZE SECTION */
    .prize-box {
      border: 1.2px solid #15803D;
      background: #F0FDF4;
      border-radius: 4px;
      overflow: hidden;
    }

    .prize-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 9.5px;
    }

    .prize-table th {
      background: #DCFCE7;
      color: #14532D;
      font-weight: 700;
      text-align: left;
      padding: 4px 8px;
      border-bottom: 1px solid #86EFAC;
    }

    .prize-table td {
      padding: 3.5px 8px;
      border-bottom: 1px solid #BBF7D0;
      color: #0F172A;
    }

    .prize-table tr:last-child td {
      border-bottom: none;
    }

    .prize-alt-row {
      background: #ECFDF5;
    }

    .prize-rank {
      font-weight: 700;
      color: #14532D;
      width: 34%;
    }

    .prize-amount {
      font-weight: 700;
      color: #0F274A;
      width: 30%;
    }

    .prize-desc {
      color: #334155;
      width: 36%;
    }

    /* DECLARATION & SIGNATURES */
    .declaration-box {
      border: 1px solid #94A3B8;
      background: #F8FAFC;
      border-radius: 4px;
      padding: 6px 9px;
    }

    .declaration-title {
      font-size: 9.5px;
      font-weight: 700;
      color: #0F274A;
      margin-bottom: 2px;
    }

    .declaration-text {
      font-size: 9.3px;
      color: #1E293B;
      line-height: 1.38;
    }

    .declaration-check {
      margin-top: 4px;
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 9.5px;
      font-weight: 700;
      color: #0F274A;
    }

    .signatures-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
      padding-top: 4px;
    }

    .sig-box {
      border: 1px solid #CBD5E1;
      border-radius: 4px;
      padding: 6px 10px;
      height: 52px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      background: #FFFFFF;
    }

    .sig-space {
      flex: 1;
    }

    .sig-label {
      border-top: 1px dashed #64748B;
      padding-top: 3px;
      text-align: center;
      font-size: 9px;
      font-weight: 700;
      color: #0F274A;
    }

    /* OFFICE USE */
    .office-box {
      border: 1.5px solid #0F274A;
      border-radius: 4px;
      background: #F8FAFC;
      padding: 6px 10px;
    }

    .office-header {
      font-size: 9.5px;
      font-weight: 700;
      color: #0F274A;
      border-bottom: 1px solid #CBD5E1;
      padding-bottom: 3px;
      margin-bottom: 5px;
      display: flex;
      justify-content: space-between;
    }

    .office-grid {
      display: grid;
      grid-template-columns: 1.4fr 1.4fr 0.75fr 0.75fr;
      gap: 6px;
      font-size: 9px;
      color: #1E293B;
      align-items: center;
      white-space: nowrap;
    }

    .office-field strong {
      color: #0F274A;
    }
  </style>
</head>
<body>
  <div class="page-sheet">
    <div class="page-inner">
      <!-- HEADER -->
      <div class="header-banner">
        <div class="header-logo">
          ${getBplLogoSvg()}
        </div>
        <div class="header-center">
          <div class="header-title">${escapeHtml(settings.season_title)}</div>
          <div class="header-subtitle">${escapeHtml(settings.form_subtitle)}</div>
          <div class="header-meta">${escapeHtml(settings.event_info)}</div>
        </div>
        <div class="reg-meta-box">
          <div class="reg-meta-label">नोंदणी क्रमांक / Reg. No.</div>
          <div class="reg-meta-no">${escapeHtml(registration.registration_no)}</div>
          <div class="reg-meta-date">दिनांक: ${escapeHtml(formattedDate)}</div>
        </div>
      </div>

      <!-- 6 TEAMS SHOWCASE -->
      <div class="teams-showcase">
        ${teamShowcaseHtml}
      </div>

      <!-- SECTION 1: TEAM OWNERSHIP DETAILS -->
      <div class="details-box">
        <div class="sec-head sec-head-navy">
          <span>१. संघ मालकीची माहिती (Team Ownership Details)</span>
          <span style="font-size:9px; font-weight:600; color:#FEF9C3;">स्थिती: ${
            registration.status === 'approved'
              ? 'मंजूर (Approved)'
              : registration.status === 'rejected'
              ? 'नाकारले (Rejected)'
              : 'प्रलंबित (Pending)'
          }</span>
        </div>
        <table class="details-table">
          <tr>
            <td class="td-label">संघ मालकाचे पूर्ण नाव</td>
            <td class="td-value">${escapeHtml(registration.owner_name)}</td>
          </tr>
          <tr>
            <td class="td-label">मोबाईल क्रमांक (Mobile / WhatsApp)</td>
            <td class="td-value">${escapeHtml(registration.mobile)}</td>
          </tr>
          <tr>
            <td class="td-label">लिंग (Gender)</td>
            <td class="td-value">
              <div class="gender-options">
                <span class="gender-item">
                  <span class="chk-box ${isMale ? 'chk-checked' : ''}">${isMale ? '✓' : ''}</span>
                  <span>पुरुष (Male)</span>
                </span>
              </div>
            </td>
          </tr>
          <tr>
            <td class="td-label">पसंतीचा संघ (Preferred Team)</td>
            <td class="td-value">
              <div class="inline-teams-grid">
                ${teamCheckboxesInlineHtml}
              </div>
            </td>
          </tr>
          <tr>
            <td class="td-label">सह-मालक / अधिकृत खेळाडूचे नाव</td>
            <td class="td-value">${escapeHtml(registration.co_owner_name) || '—'}</td>
          </tr>
          <tr>
            <td class="td-label">मालकाच्या सूचना / अभिप्राय</td>
            <td class="td-value">${escapeHtml(registration.feedback) || '—'}</td>
          </tr>
        </table>
      </div>

      <!-- SECTION 2: RULES & STRUCTURE -->
      <div class="rules-box">
        <div class="sec-head sec-head-gold">
          <span>२. संघ मालकीचे नियम आणि रचना (RULES &amp; STRUCTURE)</span>
        </div>
        <ul class="rules-list">
          ${rulesHtml}
        </ul>
      </div>

      <!-- SECTION 3: PRIZE DISTRIBUTION -->
      <div class="prize-box">
        <div class="sec-head sec-head-green">
          <span>३. बक्षीस वितरण व रचना (PRIZE DISTRIBUTION - BPL SEASON 10)</span>
        </div>
        <table class="prize-table">
          <thead>
            <tr>
              <th>क्रमांक / श्रेणी</th>
              <th>बक्षीस रक्कम / पारितोषिक</th>
              <th>तपशील</th>
            </tr>
          </thead>
          <tbody>
            ${prizeRowsHtml}
          </tbody>
        </table>
      </div>

      <!-- DECLARATION -->
      <div class="declaration-box">
        <div class="declaration-title">हमीपत्र / घोषणा (Declaration):</div>
        <div class="declaration-text">${escapeHtml(settings.declaration_text)}</div>
        <div class="declaration-check">
          <span class="chk-box chk-checked">✓</span>
          <span>मी वरील माहिती व नियम मान्य करतो. (Accepted digitally on ${escapeHtml(formattedDate)})</span>
        </div>
      </div>

      <!-- SIGNATURES -->
      <div class="signatures-row">
        <div class="sig-box">
          <div class="sig-space"></div>
          <div class="sig-label">संघ मालकाची स्वाक्षरी व दिनांक</div>
        </div>
        <div class="sig-box">
          <div class="sig-space"></div>
          <div class="sig-label">BPL कमिटी / व्यवस्थापन स्वाक्षरी</div>
        </div>
      </div>

      <!-- OFFICE USE ONLY -->
      <div class="office-box">
        <div class="office-header">
          <span>कार्यालयीन वापरासाठी (For Office Use Only)</span>
          <span style="font-weight:500; color:#475569;">BPL Season 10 Committee</span>
        </div>
        <div class="office-grid">
          <div class="office-field">
            <strong>निवडलेला संघ:</strong> ${
              registration.status === 'approved'
                ? escapeHtml(registration.team_name)
                : '______________'
            }
          </div>
          <div class="office-field">
            <strong>अंतिम बोली रक्कम:</strong> ${escapeHtml(bidDisplay)}
          </div>
          <div class="office-field" style="display:flex; align-items:center; gap:5px;">
            <strong>रक्कम जमा:</strong>
            <span class="chk-box ${registration.payment_received ? 'chk-checked' : ''}">${
    registration.payment_received ? '✓' : ''
  }</span>
            <span>होय</span>
          </div>
          <div class="office-field">
            <strong>दिनांक:</strong> __/__/2027
          </div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}
