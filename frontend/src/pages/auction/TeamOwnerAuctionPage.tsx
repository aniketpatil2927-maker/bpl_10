import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Crown, Gavel, LogOut, Radio, Shield, User } from 'lucide-react';
import { OFFICIAL_ICON_TEAM_CARDS } from '../../components/auction/IconTeamCardsGrid';
import { SoldUnsoldOverlay } from '../../components/auction/SoldUnsoldOverlay';
import { useAuctionSocket } from '../../hooks/useAuctionSocket';
import { clearAdminSession, getStoredAdminToken, getStoredAdminUser } from '../../services/api';
import { getTeamSquads, placeTeamOwnerBid } from '../../services/auctionApi';
import { TeamSquadItem } from '../../types/auction';
import { TeamEmblem } from '../../utils/teamLogos';

export const TeamOwnerAuctionPage: React.FC = () => {
  const navigate = useNavigate();
  const token = getStoredAdminToken();
  const user = getStoredAdminUser();
  const { snapshot, loading, connected, lastBidAlert, outcomeBanner, clearOutcomeBanner, refresh } =
    useAuctionSocket();

  const [mySquad, setMySquad] = useState<TeamSquadItem | null>(null);
  const [customBid, setCustomBid] = useState('');
  const [busy, setBusy] = useState(false);
  const [bidError, setBidError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'SQUAD' | 'TEAMS'>('SQUAD');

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
      <div className="flex min-h-screen items-center justify-center bg-[#070b19] text-sm text-slate-400">
        Connecting to Live Auction...
      </div>
    );
  }

  const session = snapshot?.session;
  const myTeam = snapshot?.teamPurses.find((t) => t.team_id === user?.teamId);
  const iconCard = myTeam
    ? OFFICIAL_ICON_TEAM_CARDS.find((c) => c.teamCode === myTeam.team_code)
    : undefined;

  const currentPlayer = snapshot?.currentPlayer ?? null;
  const currentBid = currentPlayer?.current_bid ?? 0;
  const nextBid = currentPlayer
    ? currentBid > 0
      ? currentBid + (session?.bid_increment ?? 50)
      : currentPlayer.base_price
    : 0;

  const isHighest = currentPlayer?.highest_bidder_team_id === myTeam?.team_id;
  const canPlaceBid =
    Boolean(session && session.status === 'LIVE') &&
    Boolean(currentPlayer && currentPlayer.auction_status === 'LIVE') &&
    Boolean(myTeam && myTeam.can_bid) &&
    !isHighest &&
    !busy;

  const submitBid = async (payload: { bidAmount?: number; incrementAmount?: number }) => {
    if (!myTeam) return;
    setBusy(true);
    setBidError(null);
    try {
      await placeTeamOwnerBid({ teamId: myTeam.team_id, ...payload });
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

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(customBid);
    if (!Number.isFinite(val) || val <= 0) return;
    await submitBid({ bidAmount: val });
    setCustomBid('');
  };

  return (
    <div className="min-h-screen bg-[#070b19] text-white pb-8">
      {/* Mobile-Only Centered Container (max-w-md) */}
      <div className="mx-auto max-w-md space-y-4 px-3.5 pt-3">
        {/* Compact Mobile Top Bar */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-amber-400/30 bg-gradient-to-r from-[#0f172a] via-[#1c1649] to-[#0f172a] px-3.5 py-3 shadow-lg">
          <div className="flex items-center gap-2.5 min-w-0">
            {myTeam && <TeamEmblem code={myTeam.team_code} className="h-10 w-10 shrink-0" />}
            <div className="min-w-0">
              <div className="truncate text-sm font-extrabold text-amber-300">
                {myTeam ? myTeam.team_name_marathi : user?.name}
              </div>
              {iconCard && (
                <div className="truncate text-[11px] text-slate-300">
                  {iconCard.iconPlayerName} • {iconCard.ownerName}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-extrabold ${
                connected
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-amber-500/20 text-amber-300'
              }`}
            >
              <Radio className="h-3 w-3 animate-pulse" />
              {session?.status || 'OFF'}
            </span>
            <button
              type="button"
              onClick={() => {
                clearAdminSession();
                navigate('/team/login', { replace: true });
              }}
              aria-label="Logout"
              className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* My Purse Strip */}
        {myTeam && (
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 px-2">
              <div className="text-[10px] text-slate-400">Remaining</div>
              <div className="text-sm font-extrabold text-emerald-400">
                {myTeam.remaining_purse.toLocaleString('en-IN')} Pts
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 px-2">
              <div className="text-[10px] text-slate-400">Max Bid</div>
              <div className="text-sm font-extrabold text-amber-300">
                {myTeam.max_possible_bid.toLocaleString('en-IN')} Pts
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 py-2.5 px-2">
              <div className="text-[10px] text-slate-400">Squad</div>
              <div className="text-sm font-extrabold text-white">
                {myTeam.players_bought} / {myTeam.players_bought + myTeam.players_remaining}
              </div>
            </div>
          </div>
        )}

        {lastBidAlert && (
          <div className="rounded-xl border border-amber-400/50 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200">
            LIVE: {lastBidAlert.team_name} bid{' '}
            {lastBidAlert.bid_amount.toLocaleString('en-IN')} Pts!
          </div>
        )}

        {bidError && (
          <div className="rounded-xl border border-rose-500/50 bg-rose-500/20 px-3 py-2 text-xs font-semibold text-rose-200">
            {bidError}
          </div>
        )}

        <SoldUnsoldOverlay banner={outcomeBanner} onDismiss={clearOutcomeBanner} />

        {/* Mobile Live Player Card */}
        {!currentPlayer ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-8 text-center">
            <Crown className="mx-auto mb-2 h-10 w-10 text-amber-400/70" />
            <h2 className="text-base font-bold text-white">Waiting for Next Player</h2>
            <p className="mt-1 text-xs text-slate-400">
              Admin will bring the next player onto the live stage shortly.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-amber-400/35 bg-gradient-to-b from-[#131b3a] to-[#0c1226] p-4 shadow-xl">
            <div className="flex items-center gap-3.5">
              <div className="h-24 w-20 shrink-0 overflow-hidden rounded-xl border-2 border-amber-400/60 bg-slate-800">
                {currentPlayer.photo_data ? (
                  <img
                    src={currentPlayer.photo_data}
                    alt={currentPlayer.player_name}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-slate-500">
                    <User className="h-10 w-10" />
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <span className="inline-block rounded bg-indigo-500/20 px-2 py-0.5 text-[10px] font-bold uppercase text-indigo-300">
                  {currentPlayer.player_role} • {currentPlayer.registration_no}
                </span>
                <h2 className="mt-1 truncate text-xl font-extrabold text-white">
                  {currentPlayer.player_name}
                </h2>
                <div className="mt-2 flex items-baseline justify-between rounded-xl bg-slate-950/70 px-3 py-2">
                  <span className="text-[11px] text-slate-400">Current Bid</span>
                  <span className="text-lg font-extrabold text-amber-400">
                    {currentBid > 0
                      ? `${currentBid.toLocaleString('en-IN')} पॉईंट्स`
                      : 'No Bids'}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs">
              <span className="text-slate-400">Highest Bidder:</span>
              {currentPlayer.highest_bidder_team_name ? (
                <span className="inline-flex items-center gap-1 font-extrabold text-amber-300">
                  <Award className="h-3.5 w-3.5" />
                  {currentPlayer.highest_bidder_team_name}
                </span>
              ) : (
                <span className="text-slate-500">None yet</span>
              )}
            </div>
          </div>
        )}

        {/* Thumb-Friendly Mobile Bidding Controls */}
        <div className="space-y-3 rounded-2xl border border-amber-400/30 bg-slate-900/95 p-4 shadow-xl">
          <button
            type="button"
            disabled={!canPlaceBid || (myTeam ? myTeam.max_possible_bid < nextBid : true)}
            onClick={() => submitBid({ bidAmount: nextBid })}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-400 py-4 text-base font-extrabold text-slate-950 shadow-lg active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
          >
            <Gavel className="h-5 w-5" />
            {isHighest
              ? 'YOU ARE HIGHEST BIDDER'
              : `BID ${nextBid.toLocaleString('en-IN')} पॉईंट्स`}
          </button>

          <div className="grid grid-cols-4 gap-2">
            {[50, 100, 200, 500].map((inc) => (
              <button
                key={inc}
                type="button"
                disabled={!canPlaceBid}
                onClick={() => submitBid({ incrementAmount: inc })}
                className="rounded-xl border border-amber-400/40 bg-amber-400/15 py-2.5 text-xs font-extrabold text-amber-300 active:scale-95 disabled:opacity-40"
              >
                +{inc}
              </button>
            ))}
          </div>

          <form onSubmit={handleCustomSubmit} className="flex gap-2">
            <input
              type="number"
              min={1}
              step={1}
              value={customBid}
              onChange={(e) => setCustomBid(e.target.value)}
              placeholder="Custom Points"
              disabled={!canPlaceBid}
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none disabled:opacity-40"
            />
            <button
              type="submit"
              disabled={!canPlaceBid || !customBid}
              className="rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white active:scale-95 disabled:opacity-40"
            >
              Set Bid
            </button>
          </form>
        </div>

        {/* Mobile Tabs: My Squad | All Teams */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-3.5">
          <div className="mb-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('SQUAD')}
              className={`rounded-xl py-2 text-xs font-extrabold ${
                activeTab === 'SQUAD'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              My Squad ({mySquad?.squad.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('TEAMS')}
              className={`rounded-xl py-2 text-xs font-extrabold ${
                activeTab === 'TEAMS'
                  ? 'bg-amber-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300'
              }`}
            >
              All Teams Purse
            </button>
          </div>

          {activeTab === 'SQUAD' ? (
            !mySquad || mySquad.squad.length === 0 ? (
              <p className="py-3 text-center text-xs text-slate-500">No players bought yet.</p>
            ) : (
              <div className="space-y-2">
                {mySquad.squad.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{p.player_name}</div>
                      <div className="text-[10px] uppercase text-slate-400">{p.player_role}</div>
                    </div>
                    <span className="font-mono font-bold text-emerald-400">
                      {(p.sold_price || 0).toLocaleString('en-IN')} Pts
                    </span>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-2">
              {(snapshot?.teamPurses ?? []).map((t) => (
                <div
                  key={t.team_id}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Shield className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                    <span className="truncate font-bold text-white">{t.team_name_marathi}</span>
                  </div>
                  <span className="shrink-0 font-mono font-bold text-emerald-400">
                    {t.remaining_purse.toLocaleString('en-IN')} Pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
