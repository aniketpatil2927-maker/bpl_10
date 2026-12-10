import React from 'react';

export const BplCrestLogo: React.FC<{ className?: string }> = ({ className = 'w-16 h-16' }) => (
  <svg viewBox="0 0 110 110" className={className} xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="bplGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="45%" stopColor="#F59E0B" />
        <stop offset="100%" stopColor="#B45309" />
      </linearGradient>
      <linearGradient id="bplNavy" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#1E3A8A" />
        <stop offset="100%" stopColor="#07142C" />
      </linearGradient>
    </defs>
    {/* Crossed Cricket Bats behind shield */}
    <g opacity="0.95">
      <rect
        x="49"
        y="4"
        width="10"
        height="92"
        rx="3"
        transform="rotate(-34 55 55)"
        fill="url(#bplGold)"
        stroke="#78350F"
        strokeWidth="1.2"
      />
      <rect
        x="49"
        y="4"
        width="10"
        height="92"
        rx="3"
        transform="rotate(34 55 55)"
        fill="url(#bplGold)"
        stroke="#78350F"
        strokeWidth="1.2"
      />
    </g>
    {/* Outer Shield */}
    <path
      d="M55 12 L90 25 V54 C90 77 72 93 55 99 C38 93 20 77 20 54 V25 Z"
      fill="url(#bplNavy)"
      stroke="url(#bplGold)"
      strokeWidth="3.5"
    />
    <path
      d="M55 18 L83 29 V53 C83 72 69 86 55 91 C41 86 27 72 27 53 V29 Z"
      fill="none"
      stroke="#FCD34D"
      strokeWidth="1"
      strokeOpacity="0.55"
    />
    {/* Top Crown / BPL */}
    <text
      x="55"
      y="43"
      textAnchor="middle"
      fontFamily="Arial, sans-serif"
      fontWeight="900"
      fontSize="16"
      fill="#FDE047"
      letterSpacing="1"
    >
      BPL
    </text>
    {/* Big 10 */}
    <text
      x="55"
      y="68"
      textAnchor="middle"
      fontFamily="Arial, sans-serif"
      fontWeight="900"
      fontSize="26"
      fill="#FFFFFF"
    >
      10
    </text>
    {/* Bottom Banner */}
    <rect x="26" y="72" width="58" height="14" rx="7" fill="url(#bplGold)" />
    <text
      x="55"
      y="82"
      textAnchor="middle"
      fontFamily="Arial, sans-serif"
      fontWeight="900"
      fontSize="8.2"
      fill="#07142C"
      letterSpacing="0.4"
    >
      SEASON 10
    </text>
  </svg>
);

export const BatsmanSilhouette: React.FC<{ className?: string }> = ({
  className = 'w-10 h-10',
}) => (
  <svg viewBox="0 0 64 64" className={className} xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="batGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#FEF08A" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
    </defs>
    {/* Batsman swinging */}
    <circle cx="33" cy="14" r="5" fill="url(#batGold)" />
    <path
      d="M27 21 L38 22 L43 32 L36 37 L42 54 L36 55 L30 40 L23 54 L17 52 L25 34 Z"
      fill="url(#batGold)"
    />
    {/* Bat */}
    <path
      d="M37 24 L53 8 L56 11 L40 27 Z"
      fill="url(#batGold)"
    />
  </svg>
);

const KNOWN_TEAM_CODES = new Set([
  'rajgad-rajrani',
  'sinhgad-rakshak',
  'raigad-ranveer',
  'pratapgad-shiledar',
  'shivneri-yoddha',
  'pratapgad-hillrose',
]);

export const TeamEmblem: React.FC<{ code: string; className?: string }> = ({
  code,
  className = 'w-11 h-11',
}) => {
  const safeCode = KNOWN_TEAM_CODES.has(code) ? code : 'rajgad-rajrani';
  return (
    <img
      src={`/images/teams/${safeCode}.png`}
      alt={safeCode}
      className={`${className} rounded-full object-cover shadow-xs ring-1 ring-amber-400/50`}
    />
  );
};
