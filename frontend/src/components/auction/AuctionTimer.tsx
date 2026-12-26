import React from 'react';
import { Clock, AlertTriangle } from 'lucide-react';

interface AuctionTimerProps {
  seconds: number;
  running: boolean;
  large?: boolean;
}

export const AuctionTimer: React.FC<AuctionTimerProps> = ({ seconds, running, large = false }) => {
  const isTimeUp = seconds <= 0;
  const isUrgent = seconds > 0 && seconds <= 5;
  const formatted = `00:${String(Math.max(0, seconds)).padStart(2, '0')}`;

  return (
    <div
      className={`inline-flex items-center gap-2.5 rounded-xl border px-4 py-2 font-mono font-bold transition-all ${
        isTimeUp
          ? 'border-red-500/60 bg-red-500/20 text-red-300 animate-pulse'
          : isUrgent
          ? 'border-amber-400/70 bg-amber-500/20 text-amber-300 animate-pulse'
          : running
          ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
          : 'border-slate-600 bg-slate-800/80 text-slate-300'
      }`}
    >
      {isTimeUp ? (
        <>
          <AlertTriangle className={large ? 'h-7 w-7' : 'h-5 w-5'} />
          <span className={large ? 'text-3xl tracking-wider' : 'text-lg tracking-wider'}>
            TIME UP
          </span>
        </>
      ) : (
        <>
          <Clock className={large ? 'h-7 w-7' : 'h-5 w-5'} />
          <span className={large ? 'text-4xl tracking-widest' : 'text-2xl tracking-widest'}>
            {formatted}
          </span>
        </>
      )}
    </div>
  );
};
