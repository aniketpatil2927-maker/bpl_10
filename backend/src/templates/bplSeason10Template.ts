import fs from 'fs';
import path from 'path';
import { BplSettings, Registration, Team } from '../models/types';
import { getBplLogoSvg } from './svgEmblems';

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

function formatDateDdMmYyyy(dateVal: Date | string): string {
  const dt = new Date(dateVal);
  const dd = String(dt.getDate()).padStart(2, '0');
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const yyyy = dt.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function formatBulletWithBoldPrefix(text: string): string {
  const colonIdx = text.indexOf(':');
  if (colonIdx > 0 && colonIdx < 65) {
    const prefix = escapeHtml(text.slice(0, colonIdx + 1));
    const rest = escapeHtml(text.slice(colonIdx + 1));
    return `<strong>${prefix}</strong>${rest}`;
  }
  return escapeHtml(text);
}

function formatPhoneParts(mobile: string | null | undefined): string {
  if (!mobile) return '';
  return mobile.replace(/^\+91\s*/, '').trim();
}

export function renderBplSeason10DocumentHtml(params: {
  registration: Registration;
  teams: Team[];
  settings: BplSettings;
}): string {
  const { registration, settings } = params;
  const fontCss = loadEmbeddedFontCss();
  const formattedDate = formatDateDdMmYyyy(registration.submitted_at);

  const jerseySizes = ['34', '36', '38', '40', '42', '44'];
  const pantSizes = ['28', '30', '32', '34', '36', '38', '40'];

  const jerseySizesHtml = jerseySizes
    .map(
      (sz) =>
        `<span class="size-pill ${registration.jersey_size === sz ? 'size-pill-selected' : ''}">${sz}</span>`
    )
    .join('');

  const pantSizesHtml = pantSizes
    .map(
      (sz) =>
        `<span class="size-pill ${registration.track_pant_size === sz ? 'size-pill-selected' : ''}">${sz}</span>`
    )
    .join('');

  const roles = [
    { key: 'batsman', label: 'फलंदाज (Batsman)' },
    { key: 'bowler', label: 'गोलंदाज (Bowler)' },
    { key: 'all_rounder', label: 'अष्टपैलू (All-Rounder)' },
    { key: 'wk', label: 'यष्टीरक्षक (WK)' },
  ];

  const rolesHtml = roles
    .map((r) => {
      const checked = registration.player_role === r.key;
      return `
        <span class="chk-item ${checked ? 'chk-item-active' : ''}">
          <span class="chk-box ${checked ? 'chk-checked' : ''}">${checked ? '✓' : ''}</span>
          <span>${r.label}</span>
        </span>
      `;
    })
    .join('');

  const availabilities = [
    { key: 'feb_28', label: '२८ फेब्रुवारी २०२७' },
    { key: 'mar_1', label: '१ मार्च २०२७' },
    { key: 'both', label: 'दोन्ही दिवस उपलब्ध' },
  ];

  const availabilityHtml = availabilities
    .map((a) => {
      const checked = registration.availability === a.key;
      return `
        <span class="chk-item ${checked ? 'chk-item-active' : ''}">
          <span class="chk-box ${checked ? 'chk-checked' : ''}">${checked ? '✓' : ''}</span>
          <span>${a.label}</span>
        </span>
      `;
    })
    .join('');

  const rulesHtml = settings.rules_items
    .map((rule) => `<li>${formatBulletWithBoldPrefix(rule)}</li>`)
    .join('');

  const instructionsHtml = settings.instructions_items
    .map((inst) => `<li>${formatBulletWithBoldPrefix(inst)}</li>`)
    .join('');

  const photoHtml = registration.photo_data
    ? `<img src="${escapeHtml(registration.photo_data)}" alt="Player Photo" class="photo-img" />`
    : `<div class="photo-placeholder">खेळाडूचा<br/>पासपोर्ट साईज<br/>फोटो चिटकवा</div>`;

  const otherSizeDisplay =
    registration.jersey_size === 'other' && registration.jersey_size_other
      ? escapeHtml(registration.jersey_size_other)
      : '____';

  return `<!DOCTYPE html>
<html lang="mr">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(registration.registration_no)} - BPL Season 10 Player Form</title>
  <style>
    ${fontCss}

    @page {
      size: A4 portrait;
      margin: 7mm;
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
      font-size: 9.5px;
      line-height: 1.35;
    }

    .page-sheet {
      width: 196mm;
      min-height: 282mm;
      margin: 0 auto;
      background: #FFFFFF;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    /* HEADER */
    .header-banner {
      background: linear-gradient(135deg, #091830 0%, #0F274A 60%, #173C70 100%);
      color: #FFFFFF;
      border-radius: 6px;
      border-bottom: 3px solid #D4AF37;
      padding: 8px 12px;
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

    .anniv-pill {
      display: inline-block;
      background: linear-gradient(90deg, #F59E0B, #FDE047);
      color: #091830;
      font-size: 8px;
      font-weight: 800;
      padding: 1.5px 10px;
      border-radius: 999px;
      margin-bottom: 3px;
    }

    .header-title {
      font-size: 16.5px;
      font-weight: 700;
      color: #FFFFFF;
      line-height: 1.22;
    }

    .header-subtitle {
      font-size: 11px;
      font-weight: 700;
      color: #FDE047;
      margin-top: 1px;
    }

    .header-event {
      font-size: 8.8px;
      color: #E2E8F0;
      margin-top: 2px;
    }

    .photo-box {
      flex: 0 0 auto;
      width: 68px;
      height: 80px;
      background: #FFFFFF;
      border: 1.5px solid #D4AF37;
      border-radius: 4px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
      text-align: center;
    }

    .photo-placeholder {
      font-size: 7.5px;
      font-weight: 700;
      color: #475569;
      line-height: 1.25;
      padding: 4px;
    }

    .photo-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    /* INFO STRIP */
    .info-strip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #F8FAFC;
      border: 1px solid #CBD5E1;
      border-radius: 4px;
      padding: 4px 9px;
      font-size: 8.6px;
      font-weight: 700;
      color: #0F274A;
      gap: 8px;
    }

    .reg-no-tag {
      background: #0F274A;
      color: #FDE047;
      padding: 1.5px 7px;
      border-radius: 3px;
      font-size: 9px;
    }

    /* SECTION 1 TABLE */
    .details-box {
      border: 1.2px solid #0F274A;
      border-radius: 5px;
      overflow: hidden;
    }

    .sec-head-navy {
      background: #0F274A;
      color: #FFFFFF;
      padding: 4.5px 10px;
      font-size: 10.2px;
      font-weight: 700;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 2px solid #D4AF37;
    }

    .details-table {
      width: 100%;
      border-collapse: collapse;
    }

    .details-table td {
      border-bottom: 1px solid #CBD5E1;
      padding: 4.5px 8px;
      vertical-align: middle;
    }

    .details-table tr:last-child td {
      border-bottom: none;
    }

    .td-label {
      width: 28%;
      background: #F8FAFC;
      font-weight: 700;
      color: #0F274A;
      border-right: 1px solid #CBD5E1;
      font-size: 9.2px;
    }

    .td-value {
      font-weight: 600;
      color: #0F172A;
      font-size: 9.8px;
    }

    .split-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }

    .split-left {
      flex: 1.1;
    }

    .split-right {
      flex: 1;
      display: flex;
      align-items: center;
      gap: 8px;
      border-left: 1px solid #CBD5E1;
      padding-left: 8px;
    }

    .sub-label {
      font-weight: 700;
      color: #0F274A;
      font-size: 9px;
      white-space: nowrap;
    }

    .chk-group {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 14px;
    }

    .chk-item {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 9px;
      color: #334155;
    }

    .chk-item-active {
      font-weight: 700;
      color: #0F274A;
    }

    .chk-box {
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

    .chk-checked {
      background: #0F274A;
      color: #FDE047;
    }

    .sizes-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 5px;
    }

    .size-pill {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 21px;
      height: 16px;
      padding: 0 4px;
      border: 1px solid #94A3B8;
      border-radius: 3px;
      font-size: 8.5px;
      font-weight: 700;
      color: #334155;
      background: #FFFFFF;
    }

    .size-pill-selected {
      background: #0F274A;
      color: #FDE047;
      border: 1.8px solid #D4AF37;
      border-radius: 999px;
      box-shadow: 0 0 0 1px #0F274A;
    }

    .size-hint {
      font-size: 8.2px;
      color: #475569;
      margin-left: 4px;
    }

    /* KIT HIGHLIGHT BANNER */
    .kit-banner {
      background: #ECFDF5;
      border: 1.2px solid #22C55E;
      border-left: 4px solid #16A34A;
      border-radius: 4px;
      padding: 4.5px 9px;
      font-size: 8.8px;
      font-weight: 700;
      color: #14532D;
    }

    /* RULES BOX */
    .rules-box {
      background: #FFFBEB;
      border: 1.2px solid #F59E0B;
      border-left: 4px solid #D97706;
      border-radius: 5px;
      padding: 6px 10px;
    }

    .rules-title {
      font-size: 9.8px;
      font-weight: 700;
      color: #9A3412;
      margin-bottom: 3px;
    }

    .bullet-list {
      padding-left: 15px;
      margin: 0;
      font-size: 8.1px;
      color: #1E293B;
      line-height: 1.32;
    }

    .bullet-list li {
      margin-bottom: 2px;
    }

    .bullet-list li:last-child {
      margin-bottom: 0;
    }

    /* INSTRUCTIONS BOX */
    .inst-box {
      background: #EFF6FF;
      border: 1.2px solid #3B82F6;
      border-left: 4px solid #1D4ED8;
      border-radius: 5px;
      padding: 6px 10px;
    }

    .inst-title {
      font-size: 9.8px;
      font-weight: 700;
      color: #1E3A8A;
      margin-bottom: 3px;
    }

    /* DECLARATION & SIGNATURES */
    .declaration-line {
      text-align: center;
      font-size: 8.8px;
      font-weight: 700;
      color: #0F172A;
      padding-top: 2px;
    }

    .signatures-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 28px;
      padding: 18px 20px 2px;
    }

    .sig-col {
      text-align: center;
    }

    .sig-line {
      border-top: 1px dashed #64748B;
      padding-top: 3px;
      font-size: 8.8px;
      font-weight: 700;
      color: #0F274A;
    }

    /* OFFICE USE */
    .office-box {
      border: 1.2px solid #64748B;
      background: #F8FAFC;
      border-radius: 4px;
      padding: 5px 10px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 8.5px;
      color: #0F172A;
      white-space: nowrap;
    }

    .office-item {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
  </style>
</head>
<body>
  <div class="page-sheet">
    <!-- HEADER -->
    <div class="header-banner">
      <div class="header-logo">
        ${getBplLogoSvg()}
      </div>
      <div class="header-center">
        <div class="anniv-pill">१० वे भव्य पर्व • 10th ANNIVERSARY EDITION</div>
        <div class="header-title">${escapeHtml(settings.season_title)}</div>
        <div class="header-subtitle">${escapeHtml(settings.form_subtitle)}</div>
        <div class="header-event">${escapeHtml(settings.event_info)}</div>
      </div>
      <div class="photo-box">
        ${photoHtml}
      </div>
    </div>

    <!-- INFO STRIP -->
    <div class="info-strip">
      <span>${escapeHtml(settings.registration_window)}</span>
      <span class="reg-no-tag">नोंदणी क्र.: ${escapeHtml(registration.registration_no)}</span>
      <span>दिनांक: ${escapeHtml(formattedDate)}</span>
      <span>${escapeHtml(settings.fee_summary)}</span>
    </div>

    <!-- SECTION 1: PLAYER & KIT DETAILS -->
    <div class="details-box">
      <div class="sec-head-navy">
        <span>१. खेळाडूचा वैयक्तिक व किट तपशील (Player &amp; Kit Details)</span>
        <span style="font-size:8.5px; color:#FDE047;">स्थिती: ${
          registration.status === 'approved'
            ? 'मंजूर (Approved)'
            : registration.status === 'rejected'
            ? 'नाकारले (Rejected)'
            : 'प्रलंबित (Pending)'
        }</span>
      </div>
      <table class="details-table">
        <tr>
          <td class="td-label">खेळाडूचे पूर्ण नाव (Player Name):</td>
          <td class="td-value">${escapeHtml(registration.player_name)}</td>
        </tr>
        <tr>
          <td class="td-label">मोबाईल क्रमांक (Mobile / WhatsApp):</td>
          <td class="td-value">
            <div class="split-row">
              <div class="split-left">+91 ${escapeHtml(formatPhoneParts(registration.mobile))}</div>
              <div class="split-right">
                <span class="sub-label">पर्यायी मोबाईल क्र.:</span>
                <span>${
                  registration.alternate_mobile
                    ? `+91 ${escapeHtml(formatPhoneParts(registration.alternate_mobile))}`
                    : '+91 —'
                }</span>
              </div>
            </div>
          </td>
        </tr>
        <tr>
          <td class="td-label">खेळाडूची भूमिका (Player Role):</td>
          <td class="td-value">
            <div class="chk-group">
              ${rolesHtml}
            </div>
          </td>
        </tr>
        <tr>
          <td class="td-label">जर्सीवरील नाव (Jersey Name):</td>
          <td class="td-value">
            <div class="split-row">
              <div class="split-left">${escapeHtml(registration.jersey_name)}</div>
              <div class="split-right">
                <span class="sub-label">पसंतीचा जर्सी क्रमांक:</span>
                <strong>${escapeHtml(registration.jersey_number)}</strong>
              </div>
            </div>
          </td>
        </tr>
        <tr>
          <td class="td-label">जर्सीची साईज (Jersey Size - अंकामध्ये):</td>
          <td class="td-value">
            <div class="sizes-row">
              ${jerseySizesHtml}
              <span class="size-hint">(योग्य क्रमांकावर गोल करा / इतर माप: <strong>${otherSizeDisplay}</strong>)</span>
            </div>
          </td>
        </tr>
        <tr>
          <td class="td-label">ट्रॅक पँट साईज (Track Pant Size - कंबर माप):</td>
          <td class="td-value">
            <div class="sizes-row">
              ${pantSizesHtml}
              <span class="size-hint">(योग्य क्रमांकावर गोल करा)</span>
            </div>
          </td>
        </tr>
        <tr>
          <td class="td-label">BPL चा अनुभव (होय/नाही, असल्यास हंगाम):</td>
          <td class="td-value">${escapeHtml(registration.bpl_experience)}</td>
        </tr>
        <tr>
          <td class="td-label">स्पर्धेसाठी उपलब्धता (चौकटीत खूण करा):</td>
          <td class="td-value">
            <div class="chk-group">
              ${availabilityHtml}
            </div>
          </td>
        </tr>
      </table>
    </div>

    <!-- KIT HIGHLIGHT BANNER -->
    <div class="kit-banner">
      ${escapeHtml(settings.kit_banner)}
    </div>

    <!-- SECTION 2: RULES AND REGULATIONS -->
    <div class="rules-box">
      <div class="rules-title">२. नियम आणि अटी (RULES AND REGULATIONS):</div>
      <ul class="bullet-list">
        ${rulesHtml}
      </ul>
    </div>

    <!-- SECTION 3: PLAYER INSTRUCTIONS -->
    <div class="inst-box">
      <div class="inst-title">३. खेळाडूंसाठी महत्त्वाच्या सूचना (PLAYER INSTRUCTIONS):</div>
      <ul class="bullet-list">
        ${instructionsHtml}
      </ul>
    </div>

    <!-- DECLARATION -->
    <div class="declaration-line">
      ☑ ${escapeHtml(settings.declaration_text)}
    </div>

    <!-- SIGNATURES -->
    <div class="signatures-row">
      <div class="sig-col">
        <div class="sig-line">खेळाडूची स्वाक्षरी (Player Signature)</div>
      </div>
      <div class="sig-col">
        <div class="sig-line">BPL कमिटी / मॅनेजमेंट स्वाक्षरी</div>
      </div>
    </div>

    <!-- OFFICE USE ONLY -->
    <div class="office-box">
      <strong>कार्यालयीन वापरासाठी (For Office Use Only):</strong>
      <span class="office-item">
        फी ₹ २५०: <span class="chk-box ${registration.fee_paid ? 'chk-checked' : ''}">${registration.fee_paid ? '✓' : ''}</span> जमा
      </span>
      <span>|</span>
      <span class="office-item">
        डिपॉझिट ₹ १००: <span class="chk-box ${registration.deposit_paid ? 'chk-checked' : ''}">${registration.deposit_paid ? '✓' : ''}</span> जमा
      </span>
      <span>|</span>
      <span class="office-item">
        निवडलेला संघ: <strong>${registration.assigned_team_name ? escapeHtml(registration.assigned_team_name) : '____________'}</strong>
      </span>
      <span>|</span>
      <span class="office-item">
        किट: <span class="chk-box ${registration.kit_issued ? 'chk-checked' : ''}">${registration.kit_issued ? '✓' : ''}</span> दिले
      </span>
    </div>
  </div>
</body>
</html>`;
}
