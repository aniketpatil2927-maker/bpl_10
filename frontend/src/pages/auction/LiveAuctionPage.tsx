import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Crown, Flag, Play, Radio, Search, User } from 'lucide-react';
import { BidPanel } from '../../components/auction/BidPanel';
import { CurrentPlayerCard } from '../../components/auction/CurrentPlayerCard';
import { PlayerQueue } from '../../components/auction/PlayerQueue';
import { SoldUnsoldOverlay } from '../../components/auction/SoldUnsoldOverlay';
import { TeamPursePanel } from '../../components/auction/TeamPursePanel';
import { useAuctionSocket } from '../../hooks/useAuctionSocket';
import {
  completeAuction,
  getAuctionPlayers,
  loadNextPlayer,
  loadPreviousPlayer,
  markCurrentPlayerUnsold,
  pauseAuction,
  placeAdminBid,
  removePlayerFromQueue,
  reorderAuctionPlayers,
  resetAuctionTimer,
  resumeAuction,
  sellCurrentPlayer,
  startIconAuction,
  startMainAuction,
} from '../../services/auctionApi';
import { AuctionPlayerView } from '../../types/auction';

interface LiveAuctionPageProps {
  mode: 'icon' | 'main';
}

export const LiveAuctionPage: React.FC<LiveAuctionPageProps> = ({ mode }) => {
  const { snapshot, loading, connected, outcomeBanner, clearOutcomeBanner, refresh } =
    useAuctionSocket();
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [allPlayers, setAllPlayers] = useState<AuctionPlayerView[]>([]);
  const [playerSearch, setPlayerSearch] = useState('');
  const [playerTab, setPlayerTab] = useState<'ALL' | 'REMAINING' | 'SOLD' | 'UNSOLD'>('ALL');

  useEffect(() => {
    if (!selectedTeamId && snapshot?.teamPurses && snapshot.teamPurses.length > 0) {
      setSelectedTeamId(snapshot.teamPurses[0].team_id);
    }
  }, [snapshot, selectedTeamId]);

  useEffect(() => {
    (async () => {
      try {
        const list = await getAuctionPlayers();
        setAllPlayers(list);
      } catch {
        // Ignore if session not ready
      }
    })();
  }, [snapshot?.currentPlayer?.id, snapshot?.progress.overallSold, snapshot?.progress.overallUnsold]);

  const runAction = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setActionError(null);
    try {
      await fn();
      await refresh();
    } catch (err: unknown) {
      setActionError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Action failed.'
      );
    } finally {
      setBusy(false);
    }
  };

  if (loading && !snapshot) {
    return (
      <div className="flex min-h-[300px] items-center justify-center text-slate-500">
        Connecting to Live Auction...
      </div>
    );
  }

  const session = snapshot?.session;
  if (!session) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h2 className="text-xl font-bold text-slate-900">No Auction Session Found</h2>
        <Link
          to="/admin/auction/setup"
          className="mt-4 inline-flex rounded-xl bg-slate-900 px-4 py-2 text-sm font-bold text-amber-400"
        >
          Configure Auction Setup
        </Link>
      </div>
    );
  }

  const progress = snapshot.progress;
  const iconCompleted =
    progress.iconTotal > 0 && progress.iconRemaining === 0 && session.stage === 'ICON_AUCTION';

  const currentBid = snapshot.currentPlayer?.current_bid ?? 0;
  const nextBidAmount = snapshot.currentPlayer
    ? currentBid > 0
      ? currentBid + session.bid_increment
      : snapshot.currentPlayer.base_price
    : 0;

  const moveQueueItem = async (idx: number, delta: -1 | 1) => {
    const queue = [...snapshot.upNext];
    const target = idx + delta;
    if (target < 0 || target >= queue.length) return;
    [queue[idx], queue[target]] = [queue[target], queue[idx]];
    await runAction(() => reorderAuctionPlayers(queue.map((q) => q.id)));
  };

  return (
    <div className="space-y-5 rounded-3xl bg-[#070b19] p-5 text-white shadow-2xl">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/25 bg-gradient-to-r from-[#0f172a] via-[#1b1447] to-[#0f172a] px-6 py-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-400">
            <Crown className="h-4 w-4" />
            BPL SEASON 10 • बेलवाडी प्रीमियर लीग
          </div>
          <h1 className="mt-1 text-2xl font-extrabold">
            {mode === 'icon' ? 'ICON PLAYER AUCTION' : 'MAIN PLAYER AUCTION'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-sm">
          <div className="rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2">
            <span className="block text-[10px] uppercase text-slate-400">Round</span>
            <span className="font-bold text-amber-300">
              {snapshot.currentRound?.round_name || session.stage.replace('_', ' ')}
            </span>
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-900/80 px-3.5 py-2">
            <span className="block text-[10px] uppercase text-slate-400">Progress</span>
            <span className="font-bold text-white">
              {mode === 'icon'
                ? `${progress.iconSold + progress.iconUnsold} / ${progress.iconTotal}`
                : `${progress.overallSold + progress.overallUnsold} / ${progress.overallTotal}`}
            </span>
          </div>

          <div
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 font-extrabold ${
              session.status === 'LIVE'
                ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-300'
                : 'border-amber-400/50 bg-amber-500/20 text-amber-300'
            }`}
          >
            <Radio className={`h-4 w-4 ${connected ? 'animate-pulse' : ''}`} />
            {session.status}
          </div>

          {session.stage === 'ICON_SELECTION' && mode === 'icon' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction(() => startIconAuction())}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <Play className="h-4 w-4" />
              Start Icon Round
            </button>
          )}

          {session.stage === 'ICON_AUCTION' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction(() => startMainAuction(true))}
              className="rounded-xl border border-amber-400/40 bg-amber-400/15 px-3.5 py-2 text-xs font-bold text-amber-300 hover:bg-amber-400/25"
            >
              Skip / Move to Main Auction
            </button>
          )}

          {['MAIN_AUCTION', 'UNSOLD_ROUND'].includes(session.stage) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction(() => completeAuction())}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25"
            >
              <Flag className="h-3.5 w-3.5" />
              Complete Auction
            </button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-500/50 bg-rose-500/20 px-4 py-3 text-sm font-semibold text-rose-200">
          {actionError}
        </div>
      )}

      <SoldUnsoldOverlay banner={outcomeBanner} onDismiss={clearOutcomeBanner} />

      {/* Icon Auction Completed Banner */}
      {iconCompleted && (
        <div className="rounded-2xl border-2 border-emerald-400/60 bg-gradient-to-r from-emerald-950 via-slate-900 to-indigo-950 p-6 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                ROUND 1 COMPLETE
              </div>
              <h2 className="mt-1 text-2xl font-extrabold text-white">ICON AUCTION COMPLETED</h2>
              <p className="mt-1 text-sm text-slate-300">
                Icon Players: <strong>{progress.iconTotal}</strong> • Sold:{' '}
                <strong className="text-emerald-300">{progress.iconSold}</strong> • Unsold:{' '}
                <strong className="text-rose-300">{progress.iconUnsold}</strong> • Total Spent:{' '}
                <strong className="text-amber-300">
                  ₹{progress.totalSpent.toLocaleString('en-IN')}
                </strong>
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => runAction(() => startMainAuction(false))}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-6 py-3 text-sm font-extrabold text-slate-950 shadow-lg hover:bg-amber-300"
            >
              <Play className="h-4 w-4" />
              CONTINUE TO MAIN AUCTION
            </button>
          </div>
        </div>
      )}

      {/* Main Layout: Center Player + Controls (8 cols) | Right Teams (4 cols) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <CurrentPlayerCard
            player={snapshot.currentPlayer}
            bidIncrement={session.bid_increment}
            timerRemaining={snapshot.timerRemaining}
            timerRunning={snapshot.timerRunning}
          />

          <BidPanel
            session={session}
            currentPlayer={snapshot.currentPlayer}
            teams={snapshot.teamPurses}
            selectedTeamId={selectedTeamId}
            onSelectTeam={setSelectedTeamId}
            onPlaceBid={(payload) => runAction(() => placeAdminBid(payload))}
            onSell={() => runAction(() => sellCurrentPlayer())}
            onMarkUnsold={() => runAction(() => markCurrentPlayerUnsold())}
            onNextPlayer={() => runAction(() => loadNextPlayer())}
            onPrevPlayer={() => runAction(() => loadPreviousPlayer())}
            onPause={() => runAction(() => pauseAuction())}
            onResume={() => runAction(() => resumeAuction())}
            onResetTimer={() => runAction(() => resetAuctionTimer())}
            busy={busy}
          />

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <PlayerQueue
              upNext={snapshot.upNext}
              onMoveUp={(idx) => moveQueueItem(idx, -1)}
              onMoveDown={(idx) => moveQueueItem(idx, 1)}
              onBringNow={(id) => runAction(() => loadNextPlayer(id))}
              onRemove={(id) => runAction(() => removePlayerFromQueue(id))}
            />

            {/* Recent Bids */}
            <div className="rounded-2xl border border-slate-700/80 bg-slate-900/85 p-4 shadow-xl">
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-amber-400">
                Live Bid Feed
              </h3>
              {snapshot.recentBids.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">No bids placed yet.</p>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
                  {snapshot.recentBids.slice(0, 12).map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-bold text-white">{b.team_name}</span>
                        <span className="ml-2 text-slate-400">on {b.player_name}</span>
                      </div>
                      <span className="font-mono font-extrabold text-amber-400">
                        ₹{b.bid_amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: Teams & Purses */}
        <div className="space-y-3 xl:col-span-4">
          <div className="rounded-2xl border border-slate-700/80 bg-slate-900/85 p-4 shadow-xl">
            <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-amber-400">
              Teams & Remaining Purse
            </h3>
            <TeamPursePanel
              teams={snapshot.teamPurses}
              selectedTeamId={selectedTeamId}
              highestBidderTeamId={snapshot.currentPlayer?.highest_bidder_team_id}
              onSelectTeam={setSelectedTeamId}
              onQuickBidTeam={(teamId) => {
                setSelectedTeamId(teamId);
                runAction(() => placeAdminBid({ teamId, bidAmount: nextBidAmount }));
              }}
              nextBidAmount={nextBidAmount}
              disabled={busy || session.status !== 'LIVE' || !snapshot.currentPlayer}
            />
          </div>
        </div>
      </div>

      {/* All Players Panel on Live Screen */}
      <div className="rounded-2xl border border-slate-700/80 bg-slate-900/85 p-5 shadow-xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-amber-400">
              All Auction Players ({allPlayers.length})
            </h3>
            <p className="text-xs text-slate-400">
              View all players and click &quot;Bring to Block&quot; on any remaining player.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'REMAINING', 'SOLD', 'UNSOLD'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setPlayerTab(tab)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  playerTab === tab
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {tab}
              </button>
            ))}
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={playerSearch}
                onChange={(e) => setPlayerSearch(e.target.value)}
                placeholder="Search player..."
                className="w-48 rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 max-h-[420px] overflow-y-auto pr-1">
          {allPlayers
            .filter((p) => {
              if (
                playerTab === 'REMAINING' &&
                !['QUEUED', 'PENDING', 'LIVE', 'SKIPPED'].includes(p.auction_status)
              )
                return false;
              if (playerTab === 'SOLD' && p.auction_status !== 'SOLD') return false;
              if (playerTab === 'UNSOLD' && p.auction_status !== 'UNSOLD') return false;
              const q = playerSearch.trim().toLowerCase();
              if (!q) return true;
              return (
                p.player_name.toLowerCase().includes(q) ||
                p.registration_no.toLowerCase().includes(q)
              );
            })
            .map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/70 p-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {p.photo_data ? (
                    <img
                      src={p.photo_data}
                      alt={p.player_name}
                      className="h-10 w-10 shrink-0 rounded-full object-cover object-top border border-slate-700"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-800 text-slate-400">
                      <User className="h-4 w-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-white">{p.player_name}</div>
                    <div className="text-[10px] text-slate-400">
                      {p.registration_no} • {p.player_role}
                    </div>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold ${
                          p.auction_status === 'SOLD'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : p.auction_status === 'LIVE'
                            ? 'bg-amber-400/20 text-amber-300'
                            : p.auction_status === 'UNSOLD'
                            ? 'bg-rose-500/20 text-rose-300'
                            : 'bg-slate-800 text-slate-300'
                        }`}
                      >
                        {p.auction_status}
                      </span>
                      {p.auction_status === 'SOLD' && p.sold_price && (
                        <span className="text-[10px] font-bold text-amber-300">
                          {p.sold_price.toLocaleString('en-IN')} Pts
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {['QUEUED', 'PENDING', 'SKIPPED'].includes(p.auction_status) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => runAction(() => loadNextPlayer(p.id))}
                    className="shrink-0 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[10px] font-bold text-white hover:bg-indigo-500 disabled:opacity-40"
                  >
                    Live
                  </button>
                )}
              </div>
            ))}
        </div>
      </div>
    </div>
  );
};
