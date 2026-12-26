import React, { useState } from 'react';
import {
  CheckCircle2,
  Gavel,
  SkipBack,
  SkipForward,
  XCircle,
} from 'lucide-react';
import { AuctionPlayerView, AuctionSession, TeamPurseView } from '../../types/auction';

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
  onPause?: () => Promise<void>;
  onResume?: () => Promise<void>;
  onResetTimer?: () => Promise<void>;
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

  const selectedTeam = teams.find((t) => t.team_id === selectedTeamId);

  const handleCustomBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTeamId || !customAmount) return;
    const val = Number(customAmount);
    if (!Number.isFinite(val) || val <= 0) return;
    await onPlaceBid({ teamId: selectedTeamId, bidAmount: val });
    setCustomAmount('');
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-700/80 bg-slate-900/90 p-5 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-white">Auction Control Console</h3>
          <p className="text-xs text-slate-400">
            Select a team on the right (or dropdown) and place a verified MySQL bid.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onPrevPlayer && (
            <button
              type="button"
              disabled={busy || isPaused}
              onClick={onPrevPlayer}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-xs font-bold text-slate-100 hover:bg-slate-700 disabled:opacity-40"
            >
              <SkipBack className="h-4 w-4" />
              PREVIOUS PLAYER
            </button>
          )}
          <button
            type="button"
            disabled={busy || isPaused}
            onClick={onNextPlayer}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-40"
          >
            <SkipForward className="h-4 w-4" />
            NEXT PLAYER
          </button>
        </div>
      </div>

      {/* Team selector + Increment buttons */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-4">
          <label className="mb-1 block text-xs font-semibold text-slate-400">Bidding Team</label>
          <select
            value={selectedTeamId ?? ''}
            onChange={(e) => onSelectTeam(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm font-semibold text-white focus:border-amber-400 focus:outline-none"
          >
            <option value="">-- Select Team --</option>
            {teams.map((t) => (
              <option key={t.team_id} value={t.team_id} disabled={!t.can_bid}>
                {t.team_name_marathi} ({t.remaining_purse.toLocaleString('en-IN')} Pts)
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-8">
          <label className="mb-1 block text-xs font-semibold text-slate-400">
            Quick Bid Increments {selectedTeam ? `for ${selectedTeam.team_name_marathi}` : ''}
          </label>
          <div className="flex flex-wrap gap-2">
            {[50, 100, 200, 500].map((inc) => (
              <button
                key={inc}
                type="button"
                disabled={!canBid}
                onClick={() =>
                  selectedTeamId && onPlaceBid({ teamId: selectedTeamId, incrementAmount: inc })
                }
                className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3.5 py-2.5 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
              >
                <Gavel className="h-3.5 w-3.5" />
                +{inc.toLocaleString('en-IN')} Pts
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Custom bid + SOLD / UNSOLD */}
      <div className="flex flex-col gap-3 border-t border-slate-800 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <form onSubmit={handleCustomBid} className="flex items-center gap-2">
          <input
            type="number"
            min={1}
            step={10}
            value={customAmount}
            onChange={(e) => setCustomAmount(e.target.value)}
            placeholder="Custom Bid (Pts)"
            disabled={!canBid}
            className="w-40 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!canBid || !customAmount}
            className="rounded-xl border border-amber-400/50 bg-amber-400/15 px-4 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/25 disabled:opacity-40"
          >
            Place Custom Bid
          </button>
        </form>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={busy || !isLivePlayer || !currentPlayer?.highest_bidder_team_id}
            onClick={() => setConfirmMode('SOLD')}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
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
              {confirmMode === 'SOLD' ? 'SELL PLAYER CONFIRMATION' : 'MARK PLAYER UNSOLD'}
            </h4>

            {confirmMode === 'SOLD' ? (
              <div className="mt-4 space-y-2 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Player:</span>
                  <span className="font-bold text-white">{currentPlayer.player_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Winning Team:</span>
                  <span className="font-bold text-amber-300">
                    {currentPlayer.highest_bidder_team_name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Final Bid:</span>
                  <span className="text-lg font-extrabold text-emerald-400">
                    {(currentPlayer.current_bid || 0).toLocaleString('en-IN')} पॉईंट्स
                  </span>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-300">
                Mark <strong>{currentPlayer.player_name}</strong> ({currentPlayer.registration_no}) as{' '}
                <span className="font-bold text-rose-400">UNSOLD</span>? No purse will be deducted
                and the player can be re-auctioned in the Unsold Round.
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
