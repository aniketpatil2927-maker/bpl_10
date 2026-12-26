import React from 'react';
import { Award, Crown, Shield, User } from 'lucide-react';
import { AuctionPlayerView } from '../../types/auction';

interface CurrentPlayerCardProps {
  player: AuctionPlayerView | null;
  bidIncrement: number;
  timerRemaining?: number;
  timerRunning?: boolean;
  large?: boolean;
}

const ROLE_LABELS: Record<string, string> = {
  batsman: 'फलंदाज (Batsman)',
  bowler: 'गोलंदाज (Bowler)',
  all_rounder: 'अष्टपैलू (All-Rounder)',
  wk: 'यष्टीरक्षक (Wicket Keeper)',
};

export const CurrentPlayerCard: React.FC<CurrentPlayerCardProps> = ({
  player,
  bidIncrement,
  large = false,
}) => {
  if (!player) {
    return (
      <div className="flex min-h-[340px] flex-col items-center justify-center rounded-2xl border border-slate-700/80 bg-gradient-to-br from-slate-900 via-indigo-950/70 to-slate-900 p-8 text-center shadow-2xl">
        <Crown className="mb-3 h-14 w-14 text-amber-400/70" />
        <h3 className="text-2xl font-bold text-white">No Player Currently On Block</h3>
        <p className="mt-2 max-w-md text-sm text-slate-400">
          Use the auction controls to start the round or load the next queued player onto the block.
        </p>
      </div>
    );
  }

  const currentBid = player.current_bid ?? 0;
  const nextBid = currentBid > 0 ? currentBid + bidIncrement : player.base_price;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-amber-400/30 bg-gradient-to-br from-[#0b132b] via-[#171d42] to-[#0f172a] p-6 text-white shadow-2xl">
      <div className="pointer-events-none absolute -right-20 -top-20 h-56 w-56 rounded-full bg-amber-400/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-indigo-500/15 blur-3xl" />

      <div className="relative flex flex-col gap-6 md:flex-row md:items-center">
        {/* Player Photo */}
        <div className="flex shrink-0 flex-col items-center">
          <div
            className={`relative overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-slate-800 shadow-xl ${
              large ? 'h-56 w-48' : 'h-44 w-40'
            }`}
          >
            {player.photo_data ? (
              <img
                src={player.photo_data}
                alt={player.player_name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-slate-800 text-slate-500">
                <User className="h-20 w-20" />
              </div>
            )}
            {player.player_type === 'ICON' && (
              <div className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-wider text-slate-950 shadow">
                <Crown className="h-3.5 w-3.5" />
                ICON
              </div>
            )}
          </div>
          <span className="mt-2 rounded-full bg-slate-800/90 px-3 py-1 font-mono text-xs font-semibold text-amber-300 border border-slate-700">
            {player.registration_no}
          </span>
        </div>

        {/* Player Info & Bid Status */}
        <div className="flex-1 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-indigo-500/20 px-2.5 py-1 text-xs font-semibold uppercase tracking-wider text-indigo-300 border border-indigo-400/30">
                  {ROLE_LABELS[player.player_role] || player.player_role}
                </span>
                {player.bpl_experience && (
                  <span className="rounded-md bg-slate-800 px-2.5 py-1 text-xs text-slate-300 border border-slate-700">
                    Exp: {player.bpl_experience}
                  </span>
                )}
              </div>
              <h2
                className={`mt-2 font-extrabold tracking-tight text-white ${
                  large ? 'text-4xl md:text-5xl' : 'text-3xl'
                }`}
              >
                {player.player_name}
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Jersey: <span className="font-semibold text-slate-200">{player.jersey_name || '-'}</span>{' '}
                #{player.jersey_number || '-'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3.5">
              <div className="text-xs font-medium uppercase tracking-wider text-amber-300">
                Current Bid
              </div>
              <div className={`mt-1 font-extrabold text-amber-400 ${large ? 'text-3xl' : 'text-2xl'}`}>
                {currentBid > 0 ? `${currentBid.toLocaleString('en-IN')} पॉईंट्स` : 'No Bids Yet'}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3.5">
              <div className="text-xs font-medium uppercase tracking-wider text-emerald-300">
                Next Bid
              </div>
              <div className="mt-1 text-xl font-bold text-emerald-300">
                {nextBid.toLocaleString('en-IN')} पॉईंट्स
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-700/80 bg-slate-900/80 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <Shield className="h-5 w-5 text-amber-400" />
              <span className="text-sm text-slate-400">Highest Bidder:</span>
              {player.highest_bidder_team_name ? (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400/15 px-3 py-1 text-base font-bold text-amber-300 border border-amber-400/40">
                  <Award className="h-4 w-4" />
                  {player.highest_bidder_team_name}
                </span>
              ) : (
                <span className="text-sm font-medium text-slate-500">Awaiting opening bid</span>
              )}
            </div>
            <div className="text-xs font-medium text-slate-400">
              Increment: <span className="text-slate-200">+{bidIncrement.toLocaleString('en-IN')} Pts</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
