import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Gavel, LogOut, Radio, Shield } from 'lucide-react';
import { CurrentPlayerCard } from '../../components/auction/CurrentPlayerCard';
import { SoldUnsoldOverlay } from '../../components/auction/SoldUnsoldOverlay';
import { useAuctionSocket } from '../../hooks/useAuctionSocket';
import { clearAdminSession, getStoredAdminToken, getStoredAdminUser } from '../../services/api';
import { getTeamSquads, placeTeamOwnerBid } from '../../services/auctionApi';
import { TeamSquadItem } from '../../types/auction';

export const TeamOwnerAuctionPage: React.FC = () => {
  const navigate = useNavigate();
  const token = getStoredAdminToken();
  const user = getStoredAdminUser();
  const { snapshot, loading, connected, lastBidAlert, outcomeBanner, clearOutcomeBanner, refresh } =
    useAuctionSocket();

  const [mySquad, setMySquad] = useState<TeamSquadItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [bidError, setBidError] = useState<string | null>(null);

  useEffect(() => {
    if (!token || !user) {
      navigate('/team/login', { replace: true });
    }
  }, [token, user, navigate]);

  useEffect(() => {
    (async () => {
      if (!user?.teamId) return;
      try {
        const res = await getTeamSquads();
        const found = res.teams.find((t) => t.team_id === user.teamId) || null;
        setMySquad(found);
      } catch {
        // Ignore
      }
    })();
  }, [user?.teamId, snapshot?.progress.overallSold]);

  if (loading && !snapshot) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#070b19] text-slate-400">
        Connecting to BPL Season 10 Live Auction...
      </div>
    );
  }

  const session = snapshot?.session;
  const myTeam = snapshot?.teamPurses.find((t) => t.team_id === user?.teamId);
  const currentPlayer = snapshot?.currentPlayer ?? null;
  const currentBid = currentPlayer?.current_bid ?? 0;
  const nextBid = currentPlayer
    ? currentBid > 0
      ? currentBid + (session?.bid_increment ?? 1000)
      : currentPlayer.base_price
    : 0;

  const isHighest = currentPlayer?.highest_bidder_team_id === myTeam?.team_id;
  const canPlaceBid =
    Boolean(session && session.status === 'LIVE') &&
    Boolean(currentPlayer && currentPlayer.auction_status === 'LIVE') &&
    Boolean(myTeam && myTeam.can_bid && myTeam.max_possible_bid >= nextBid) &&
    !isHighest &&
    !busy;

  const handlePlaceBid = async () => {
    if (!myTeam) return;
    setBusy(true);
    setBidError(null);
    try {
      await placeTeamOwnerBid({ teamId: myTeam.team_id, bidAmount: nextBid });
      await refresh();
    } catch (err: unknown) {
      setBidError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Bid failed.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b19] p-4 text-white md:p-6">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/25 bg-gradient-to-r from-[#0f172a] via-[#1c1649] to-[#0f172a] px-6 py-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-400">
              <Crown className="h-4 w-4" />
              BPL SEASON 10 • बेलवाडी प्रीमियर लीग
            </div>
            <h1 className="mt-1 text-xl font-extrabold md:text-2xl">
              {myTeam ? myTeam.team_name_marathi : user?.name} — Team Bidding Console
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                connected
                  ? 'border-emerald-400/40 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-400/40 bg-amber-500/15 text-amber-300'
              }`}
            >
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              {session?.status || 'OFFLINE'}
            </span>
            <button
              type="button"
              onClick={() => {
                clearAdminSession();
                navigate('/team/login', { replace: true });
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Logout
            </button>
          </div>
        </div>

        {lastBidAlert && (
          <div className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-4 py-2.5 text-sm font-bold text-amber-200">
            LIVE BID: {lastBidAlert.team_name} placed ₹
            {lastBidAlert.bid_amount.toLocaleString('en-IN')} on {lastBidAlert.player_name}
          </div>
        )}

        {bidError && (
          <div className="rounded-xl border border-rose-500/50 bg-rose-500/20 px-4 py-2.5 text-sm font-semibold text-rose-200">
            {bidError}
          </div>
        )}

        <SoldUnsoldOverlay banner={outcomeBanner} onDismiss={clearOutcomeBanner} />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-8">
            <CurrentPlayerCard
              player={currentPlayer}
              bidIncrement={session?.bid_increment ?? 1000}
              timerRemaining={snapshot?.timerRemaining ?? 0}
              timerRunning={snapshot?.timerRunning ?? false}
            />

            {/* Team Bid Action Box */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/30 bg-slate-900/90 p-5">
              <div>
                <div className="text-xs font-bold uppercase text-slate-400">Your Team Action</div>
                <div className="mt-1 text-lg font-extrabold text-white">
                  {isHighest
                    ? 'You hold the Highest Bid!'
                    : currentPlayer
                    ? `Next Valid Bid: ${nextBid.toLocaleString('en-IN')} पॉईंट्स`
                    : 'Waiting for next player'}
                </div>
                {myTeam && !myTeam.can_bid && (
                  <p className="mt-1 text-xs font-semibold text-rose-400">{myTeam.block_reason}</p>
                )}
              </div>

              <button
                type="button"
                disabled={!canPlaceBid}
                onClick={handlePlaceBid}
                className="inline-flex items-center gap-2 rounded-2xl bg-amber-400 px-8 py-4 text-lg font-extrabold text-slate-950 shadow-xl transition hover:bg-amber-300 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
              >
                <Gavel className="h-5 w-5" />
                {isHighest ? 'LEADING BID' : `BID ${nextBid.toLocaleString('en-IN')} Pts`}
              </button>
            </div>
          </div>

          {/* Right: My Team Purse & Squad */}
          <div className="space-y-4 lg:col-span-4">
            {myTeam && (
              <div className="rounded-2xl border border-slate-700 bg-slate-900/90 p-5">
                <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wider text-amber-400">
                  <Shield className="h-4 w-4" />
                  Your Purse & Squad
                </h3>
                <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
                  <div className="rounded-xl bg-slate-950/70 p-3">
                    <span className="block text-xs text-slate-400">Remaining Points</span>
                    <span className="text-lg font-extrabold text-emerald-400">
                      {myTeam.remaining_purse.toLocaleString('en-IN')} Pts
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 p-3">
                    <span className="block text-xs text-slate-400">Max Possible Bid</span>
                    <span className="text-lg font-extrabold text-amber-300">
                      {myTeam.max_possible_bid.toLocaleString('en-IN')} Pts
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 p-3">
                    <span className="block text-xs text-slate-400">Players Bought</span>
                    <span className="text-lg font-bold text-white">{myTeam.players_bought}</span>
                  </div>
                  <div className="rounded-xl bg-slate-950/70 p-3">
                    <span className="block text-xs text-slate-400">Slots Left</span>
                    <span className="text-lg font-bold text-slate-200">
                      {myTeam.players_remaining}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-slate-700 bg-slate-900/90 p-5">
              <h3 className="mb-3 text-sm font-bold uppercase tracking-wider text-amber-400">
                Your Bought Squad ({mySquad?.squad.length ?? 0})
              </h3>
              {!mySquad || mySquad.squad.length === 0 ? (
                <p className="text-xs text-slate-500">No players bought yet.</p>
              ) : (
                <div className="max-h-72 space-y-2 overflow-y-auto">
                  {mySquad.squad.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs"
                    >
                      <div>
                        <div className="font-bold text-white">{p.player_name}</div>
                        <div className="text-slate-400 uppercase">{p.player_role}</div>
                      </div>
                      <span className="font-mono font-bold text-emerald-400">
                        {(p.sold_price || 0).toLocaleString('en-IN')} Pts
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
