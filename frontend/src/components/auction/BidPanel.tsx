import React, { useState } from 'react';
import { CheckCircle2, Gavel, SkipBack, SkipForward, XCircle } from 'lucide-react';
import { AuctionPlayerView, AuctionSession, TeamPurseView } from '../../types/auction';
import { TeamEmblem } from '../../utils/teamLogos';

interface BidPanelProps {
  session: AuctionSession;
  currentPlayer: AuctionPlayerView | null;
  teams: TeamPurseView[];
  selectedTeamId: number | null;
  onSelectTeam: (teamId: number) => void;
  onPlaceBid: (payload: { teamId: number; bidAmount?: number; incrementAmount?: number }) => Promise<void>;
  onSell: () => Promise<void>;
  onMarkUnsold: () => Promise<void>;
  onNextPlayer: () => Promise<void>;
  onPrevPlayer?: () => Promise<void>;
  busy: boolean;
}

export const BidPanel: React.FC<BidPanelProps> = ({
  session,
  currentPlayer,
  teams,
  selectedTeamId,
  onSelectTeam,
  onPlaceBid,
  onSell,
  onMarkUnsold,
  onNextPlayer,
  onPrevPlayer,
  busy,
}) => {
  const [customAmount, setCustomAmount] = useState('');
  const [confirmMode, setConfirmMode] = useState<'SOLD' | 'UNSOLD' | null>(null);

  const isPaused = session.status === 'PAUSED';
  const isLivePlayer = Boolean(currentPlayer && currentPlayer.auction_status === 'LIVE');
  const canBid = session.status === 'LIVE' && isLivePlayer && Boolean(selectedTeamId) && !busy;

  const handleCustomBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId || !customAmount) return;
    const val = Number(customAmount);
    if (!Number.isFinite(val) || val <= 0) return;
    await onPlaceBid({ teamId: selectedTeamId, bidAmount: val });
    setCustomAmount('');
  };

  return (
    <div className="space-y-5 rounded-2xl border border-slate-700/80 bg-slate-900/95 p-5 shadow-xl">
      {/* Step 1: Select Team */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400">
            Step 1: Select Bidding Team
          </span>
          <span className="text-xs text-slate-400">Tap a team, then tap a bid button</span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {teams.map((t) => {
            const selected = selectedTeamId === t.team_id;
            return (
              <button
                key={t.team_id}
                type="button"
                disabled={!t.can_bid}
                onClick={() => onSelectTeam(t.team_id)}
                className={`flex items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                  selected
                    ? 'border-amber-400 bg-amber-400/20 shadow-md'
                    : 'border-slate-700/80 bg-slate-950/70 hover:border-slate-500'
                } disabled:cursor-not-allowed disabled:opacity-40`}
              >
                <TeamEmblem code={t.team_code} className="h-8 w-8 shrink-0" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-white">{t.team_name_marathi}</div>
                  <div className="text-[11px] font-semibold text-emerald-400">
                    {t.remaining_purse.toLocaleString('en-IN')} Pts
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Step 2: Place Bid */}
      <div className="border-t border-slate-800 pt-4">
        <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-amber-400">
          Step 2: Add Bid Points
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {[50, 100, 200, 500].map((inc) => (
            <button
              key={inc}
              type="button"
              disabled={!canBid}
              onClick={() =>
                selectedTeamId && onPlaceBid({ teamId: selectedTeamId, incrementAmount: inc })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
            >
              <Gavel className="h-4 w-4" />+{inc} Pts
            </button>
          ))}

          <form onSubmit={handleCustomBid} className="flex items-center gap-2 ml-auto">
            <input
              type="number"
              min={1}
              step={1}
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              placeholder="Custom Pts"
              disabled={!canBid}
              className="w-32 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!canBid || !customAmount}
              className="rounded-xl border border-amber-400/50 bg-amber-400/15 px-3.5 py-2.5 text-xs font-bold text-amber-300 hover:bg-amber-400/25 disabled:opacity-40"
            >
              Set Bid
            </button>
          </form>
        </div>
      </div>

      {/* Step 3: Finalize or Switch Player */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4">
        <div className="flex items-center gap-2">
          {onPrevPlayer && (
            <button
              type="button"
              disabled={busy || isPaused}
              onClick={onPrevPlayer}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-100 hover:bg-slate-700 disabled:opacity-40"
            >
              <SkipBack className="h-4 w-4" />
              Previous
            </button>
          )}
          <button
            type="button"
            disabled={busy || isPaused}
            onClick={onNextPlayer}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-40"
          >
            Next
            <SkipForward className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={busy || !isLivePlayer || !currentPlayer?.highest_bidder_team_id}
            onClick={() => setConfirmMode('SOLD')}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CheckCircle2 className="h-4 w-4" />
            SOLD
          </button>

          <button
            type="button"
            disabled={busy || !isLivePlayer}
            onClick={() => setConfirmMode('UNSOLD')}
            className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-extrabold text-white shadow-lg shadow-rose-600/20 hover:bg-rose-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <XCircle className="h-4 w-4" />
            UNSOLD
          </button>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmMode && currentPlayer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 text-white shadow-2xl">
            <h4 className="text-xl font-extrabold text-amber-400">
              {confirmMode === 'SOLD' ? 'Confirm Player Sale' : 'Mark Player Unsold'}
            </h4>

            {confirmMode === 'SOLD' ? (
              <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Player:</span>
                  <span className="font-bold text-white">{currentPlayer.player_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Team:</span>
                  <span className="font-bold text-amber-300">
                    {currentPlayer.highest_bidder_team_name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Final Points:</span>
                  <span className="text-lg font-extrabold text-emerald-400">
                    {(currentPlayer.current_bid || 0).toLocaleString('en-IN')} पॉईंट्स
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-300">
                Mark <strong>{currentPlayer.player_name}</strong> as{' '}
                <span className="font-bold text-rose-400">UNSOLD</span>? No points will be deducted.
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmMode(null)}
                className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-300 hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  const mode = confirmMode;
                  setConfirmMode(null);
                  if (mode === 'SOLD') await onSell();
                  else await onMarkUnsold();
                }}
                className={`rounded-xl px-5 py-2 text-sm font-extrabold ${
                  confirmMode === 'SOLD'
                    ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                    : 'bg-rose-600 text-white hover:bg-rose-500'
                }`}
              >
                {confirmMode === 'SOLD' ? 'CONFIRM SOLD' : 'CONFIRM UNSOLD'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
