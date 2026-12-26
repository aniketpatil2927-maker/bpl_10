import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Crown, KeyRound, Radio, Search, User, X } from 'lucide-react';
import { BidPanel } from '../../components/auction/BidPanel';
import { CurrentPlayerCard } from '../../components/auction/CurrentPlayerCard';
import { OFFICIAL_ICON_TEAM_CARDS } from '../../components/auction/IconTeamCardsGrid';
import { PlayerQueue } from '../../components/auction/PlayerQueue';
import { SoldUnsoldOverlay } from '../../components/auction/SoldUnsoldOverlay';
import { TeamPursePanel } from '../../components/auction/TeamPursePanel';
import { TEAM_LOGIN_ACCOUNTS } from './TeamOwnerLoginPage';
import { TeamEmblem } from '../../utils/teamLogos';
import { useAuctionSocket } from '../../hooks/useAuctionSocket';
import {
  getAuctionPlayers,
  loadNextPlayer,
  loadPreviousPlayer,
  markCurrentPlayerUnsold,
  placeAdminBid,
  removePlayerFromQueue,
  reorderAuctionPlayers,
  sellCurrentPlayer,
} from '../../services/auctionApi';
import { AuctionPlayerView } from '../../types/auction';

interface LiveAuctionPageProps {
  mode: 'icon' | 'main';
}

export const LiveAuctionPage: React.FC<LiveAuctionPageProps> = () => {
  const { snapshot, loading, connected, outcomeBanner, clearOutcomeBanner, refresh } =
    useAuctionSocket();
  const [selectedTeamId, setSelectedTeamId] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [allPlayers, setAllPlayers] = useState<AuctionPlayerView[]>([]);
  const [bottomTab, setBottomTab] = useState<'UP_NEXT' | 'ALL_PLAYERS' | 'BIDS'>('ALL_PLAYERS');
  const [playerSearch, setPlayerSearch] = useState('');
  const [playerFilter, setPlayerFilter] = useState<'REMAINING' | 'ALL' | 'SOLD' | 'UNSOLD'>('REMAINING');
  const [showLoginsModal, setShowLoginsModal] = useState(false);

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

  const filteredPlayers = allPlayers.filter((p) => {
    if (playerFilter === 'REMAINING' && !['QUEUED', 'PENDING', 'LIVE', 'SKIPPED'].includes(p.auction_status))
      return false;
    if (playerFilter === 'SOLD' && p.auction_status !== 'SOLD') return false;
    if (playerFilter === 'UNSOLD' && p.auction_status !== 'UNSOLD') return false;
    const q = playerSearch.trim().toLowerCase();
    if (!q) return true;
    return p.player_name.toLowerCase().includes(q) || p.registration_no.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5 rounded-3xl bg-[#070b19] p-4 text-white shadow-2xl md:p-6">
      {/* Simple Clean Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/25 bg-gradient-to-r from-[#0f172a] via-[#1b1447] to-[#0f172a] px-5 py-3.5">
        <div className="flex items-center gap-3">
          <Crown className="h-6 w-6 text-amber-400" />
          <div>
            <h1 className="text-lg font-extrabold md:text-xl">
              BPL SEASON 10 • बेलवाडी प्रीमियर लीग (Live Auction)
            </h1>
            <p className="text-xs text-slate-300">
              Sold: <strong className="text-emerald-400">{progress.overallSold}</strong> /{' '}
              {progress.overallTotal} • Remaining:{' '}
              <strong className="text-amber-300">
                {progress.overallTotal - progress.overallSold - progress.overallUnsold}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowLoginsModal(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 px-3.5 py-1.5 text-xs font-extrabold text-amber-300 hover:bg-amber-400/25"
          >
            <KeyRound className="h-3.5 w-3.5" />
            6 Team &amp; Icon Logins
          </button>

          <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-extrabold text-emerald-300">
            <Radio className={`h-3.5 w-3.5 ${connected ? 'animate-pulse' : ''}`} />
            {session.status}
          </div>
        </div>
      </div>

      {actionError && (
        <div className="rounded-xl border border-rose-500/50 bg-rose-500/20 px-4 py-3 text-sm font-semibold text-rose-200">
          {actionError}
        </div>
      )}

      <SoldUnsoldOverlay banner={outcomeBanner} onDismiss={clearOutcomeBanner} />

      {/* Main 2-Column Stage: Left (Player + 3-Step Bid Controls) | Right (Team Purses) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-5 xl:col-span-8">
          <CurrentPlayerCard
            player={snapshot.currentPlayer}
            bidIncrement={session.bid_increment}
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
            busy={busy}
          />
        </div>

        <div className="xl:col-span-4">
          <div className="rounded-2xl border border-slate-700/80 bg-slate-900/90 p-4 shadow-xl">
            <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-amber-400">
              Teams &amp; Remaining Points (Quick Bid)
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

      {/* Clean Tabbed Bottom Section */}
      <div className="rounded-2xl border border-slate-700/80 bg-slate-900/90 p-5 shadow-xl">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setBottomTab('ALL_PLAYERS')}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                bottomTab === 'ALL_PLAYERS'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Players List ({allPlayers.length})
            </button>
            <button
              type="button"
              onClick={() => setBottomTab('UP_NEXT')}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                bottomTab === 'UP_NEXT'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Up Next Queue ({snapshot.upNext.length})
            </button>
            <button
              type="button"
              onClick={() => setBottomTab('BIDS')}
              className={`rounded-xl px-4 py-2 text-xs font-extrabold transition ${
                bottomTab === 'BIDS'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              Recent Bids ({snapshot.recentBids.length})
            </button>
          </div>

          {bottomTab === 'ALL_PLAYERS' && (
            <div className="flex flex-wrap items-center gap-2">
              {(['REMAINING', 'ALL', 'SOLD', 'UNSOLD'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPlayerFilter(tab)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    playerFilter === tab
                      ? 'bg-indigo-600 text-white'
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
                  className="w-44 rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>
          )}
        </div>

        {bottomTab === 'ALL_PLAYERS' && (
          <div className="grid max-h-[380px] grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredPlayers.map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/75 p-2.5"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  {p.photo_data ? (
                    <img
                      src={p.photo_data}
                      alt={p.player_name}
                      className="h-10 w-10 shrink-0 rounded-full border border-slate-700 object-cover object-top"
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
                    Bid Now
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {bottomTab === 'UP_NEXT' && (
          <PlayerQueue
            upNext={snapshot.upNext}
            onMoveUp={(idx) => moveQueueItem(idx, -1)}
            onMoveDown={(idx) => moveQueueItem(idx, 1)}
            onBringNow={(id) => runAction(() => loadNextPlayer(id))}
            onRemove={(id) => runAction(() => removePlayerFromQueue(id))}
          />
        )}

        {bottomTab === 'BIDS' && (
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3">
            {snapshot.recentBids.length === 0 ? (
              <p className="text-xs text-slate-500">No bids placed yet.</p>
            ) : (
              snapshot.recentBids.slice(0, 15).map((b) => (
                <div
                  key={b.id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-bold text-white">{b.team_name}</span>
                    <span className="ml-2 text-slate-400">on {b.player_name}</span>
                  </div>
                  <span className="font-mono font-extrabold text-amber-400">
                    {b.bid_amount.toLocaleString('en-IN')} Pts
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* 6 Team & Icon Player Logins Modal */}
      {showLoginsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-3xl rounded-2xl border border-amber-400/30 bg-slate-900 p-6 text-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-lg font-extrabold text-amber-400">
                  6 Icon Players &amp; Team Owner Logins
                </h3>
                <p className="text-xs text-slate-400">
                  Login URL: <span className="font-mono text-emerald-300">/team/login</span> •
                  Password for all: <span className="font-mono font-bold text-amber-300">Team@BPL10</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowLoginsModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {OFFICIAL_ICON_TEAM_CARDS.map((card) => {
                const acct = TEAM_LOGIN_ACCOUNTS.find((a) => a.teamCode === card.teamCode);
                return (
                  <div
                    key={card.teamCode}
                    className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950/75 p-3"
                  >
                    <img
                      src={card.photoUrl}
                      alt={card.iconPlayerName}
                      className="h-12 w-12 shrink-0 rounded-lg border border-amber-400/50 object-cover object-top"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <TeamEmblem code={card.teamCode} className="h-4 w-4 shrink-0" />
                        <span className="truncate text-xs font-extrabold text-amber-300">
                          {card.teamName}
                        </span>
                      </div>
                      <div className="truncate text-xs text-white">
                        Icon: <strong>{card.iconPlayerName}</strong> ({card.ownerName})
                      </div>
                      <div className="mt-0.5 font-mono text-[11px] text-emerald-300">
                        {acct?.email}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
