import fs from 'fs';
import path from 'path';

/**
 * High-precision inline emblems for BPL Season 10 and the 6 official teams.
 * Embedded inline so PDF/PNG rendering never breaks due to missing external images.
 */

export function getBplLogoSvg(): string {
  return `
  <svg viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg" width="70" height="70">
    <defs>
      <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FDE047"/>
        <stop offset="50%" stop-color="#D4AF37"/>
        <stop offset="100%" stop-color="#9A7209"/>
      </linearGradient>
      <linearGradient id="navyGrad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#1E3A8A"/>
        <stop offset="100%" stop-color="#091731"/>
      </linearGradient>
    </defs>
    <path d="M48 4 L86 18 V48 C86 71 67 86 48 92 C29 86 10 71 10 48 V18 Z" fill="url(#navyGrad)" stroke="url(#goldGrad)" stroke-width="3.5"/>
    <path d="M48 11 L79 22 V47 C79 66 64 79 48 84 C32 79 17 66 17 47 V22 Z" fill="none" stroke="#D4AF37" stroke-width="1" stroke-opacity="0.6"/>
    <path d="M31 27 L39 19 L48 26 L57 19 L65 27 L62 34 H34 Z" fill="url(#goldGrad)"/>
    <text x="48" y="54" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="18" fill="#FFFFFF" letter-spacing="1">BPL</text>
    <rect x="19" y="59" width="58" height="15" rx="7.5" fill="url(#goldGrad)"/>
    <text x="48" y="69.5" text-anchor="middle" font-family="Arial, sans-serif" font-weight="900" font-size="8.5" fill="#0A1B33">SEASON 10</text>
  </svg>`;
}

const KNOWN_CODES = new Set([
  'rajgad-rajrani',
  'sinhgad-rakshak',
  'raigad-ranveer',
  'pratapgad-shiledar',
  'shivneri-yoddha',
  'pratapgad-hillrose',
]);

export function getTeamLogoSvg(code: string, size = 34): string {
  const safeCode = KNOWN_CODES.has(code) ? code : 'rajgad-rajrani';
  const candidatePaths = [
    path.resolve(process.cwd(), 'assets', 'teams', `${safeCode}.png`),
    path.resolve(__dirname, '..', '..', 'assets', 'teams', `${safeCode}.png`),
  ];
  const imgPath = candidatePaths.find((p) => fs.existsSync(p));

  if (imgPath) {
    const b64 = fs.readFileSync(imgPath).toString('base64');
    return `<img src="data:image/png;base64,${b64}" width="${size}" height="${size}" style="width:${size}px;height:${size}px;border-radius:9999px;object-fit:cover;display:block;" alt="${safeCode}" />`;
  }

  return `<svg viewBox="0 0 64 64" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <circle cx="32" cy="32" r="29" fill="#0F274A" stroke="#D4AF37" stroke-width="3"/>
    <text x="32" y="38" text-anchor="middle" font-family="Arial, sans-serif" font-weight="800" font-size="16" fill="#FDE047">BPL</text>
  </svg>`;
}
