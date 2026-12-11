import React from 'react';
import { BplCrestLogo } from '../utils/teamLogos';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-slate-100 via-slate-50 to-white">
      <header className="bg-navy-800 text-white border-b-4 border-gold-500 shadow-lg">
        <div className="max-w-4xl mx-auto px-4 py-4 sm:py-5 flex items-center gap-4">
          <BplCrestLogo className="w-14 h-14 sm:w-16 sm:h-16 shrink-0 drop-shadow-md" />
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-gold-500/20 border border-gold-400/40 text-gold-300 text-xs font-bold tracking-wide mb-1">
              १० वे भव्य पर्व • 10th ANNIVERSARY EDITION
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white font-devanagari">
              बेलवाडी प्रीमियर लीग (BPL - Season 10)
            </h1>
            <p className="text-sm sm:text-base font-semibold text-gold-300 font-devanagari">
              खेळाडू नोंदणी अर्ज (Player Registration Form)
            </p>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-6 sm:py-8">{children}</main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} बेलवाडी प्रीमियर लीग (BPL - Season 10). सर्व हक्क राखीव.
      </footer>
    </div>
  );
};
