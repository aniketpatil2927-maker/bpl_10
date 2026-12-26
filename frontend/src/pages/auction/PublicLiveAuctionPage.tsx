import React, { useEffect, useState } from 'react';
import { Crown, Radio } from 'lucide-react';
import { CurrentPlayerCard } from '../../components/auction/CurrentPlayerCard';
import { IconTeamCardsGrid } from '../../components/auction/IconTeamCardsGrid';
import { SoldUnsoldOverlay } from '../../components/auction/SoldUnsoldOverlay';
import { TeamPursePanel } from '../../components/auction/TeamPursePanel';
import { useAuctionSocket } from '../../hooks/useAuctionSocket';
import { getTeamSquads } from '../../services/auctionApi';
import { TeamSquadItem } from '../../types/auction';
import { BplCrestLogo } from '../../utils/teamLogos';

export const PublicLiveAuctionPage: React.FC = () => {
  const { snapshot, loading, connected, outcomeBanner, clearOutcomeBanner } = useAuctionSocket();
  const [squads, setSquads] = useState<TeamSquadItem[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const res = await getTeamSquads();
        setSquads(res.teams);
      } catch {
        // Ignore if session not initialized yet
      }
    })();
  }, [snapshot?.progress.overallSold]);

  if (loading && !snapshot) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#040814] text-xl font-bold text-amber-300">
        Loading BPL Season 10 Live Auction Broadcast...
      </div>
    );
  }

  const session = snapshot?.session;
  const progress = snapshot?.progress;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#040814] via-[#0d1230] to-[#050918] p-4 text-white md:p-6">
      <div className="mx-auto max-w-[1600px] space-y-6">
        {/* Broadcast Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/35 bg-gradient-to-r from-[#09132e] via-[#1b174a] to-[#09132e] px-6 py-4 shadow-2xl">
          <div className="flex items-center gap-4">
            <BplCrestLogo className="h-16 w-16" />
            <div>
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-widest text-amber-400">
                <Crown className="h-4 w-4" />
                BPL SEASON 10 • बेलवाडी प्रीमियर लीग
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl">
                {session?.auction_name || 'LIVE PLAYER AUCTION'}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {snapshot?.currentRound && (
              <div className="rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-2 text-center">
                <span className="block text-[10px] uppercase text-slate-400">Current Round</span>
                <span className="text-sm font-extrabold text-amber-300">
                  {snapshot.currentRound.round_name}
                </span>
              </div>
            )}

            {progress && (
              <div className="rounded-xl border border-slate-700 bg-slate-900/90 px-4 py-2 text-center">
                <span className="block text-[10px] uppercase text-slate-400">Auction Progress</span>
                <span className="text-sm font-extrabold text-white">
                  SOLD {progress.overallSold} / {progress.overallTotal}
                </span>
              </div>
            )}

            <div className="inline-flex items-center gap-2 rounded-xl border border-rose-500/60 bg-rose-600/20 px-4 py-2 text-sm font-extrabold text-rose-200">
              <Radio className={`h-4 w-4 ${connected ? 'animate-pulse text-rose-400' : ''}`} />
              {session?.status || 'LIVE'}
            </div>
          </div>
        </div>

        <SoldUnsoldOverlay banner={outcomeBanner} onDismiss={clearOutcomeBanner} />

        {/* Icon Players & Teams Showcase Cards with Images & Coins */}
        <div className="rounded-2xl border border-amber-400/25 bg-slate-900/60 p-5 shadow-2xl">
          <IconTeamCardsGrid teamSquads={squads} teamPurses={snapshot?.teamPurses} dark />
        </div>

        {/* Main Broadcast Grid */}
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          <div className="space-y-5 xl:col-span-8">
            <CurrentPlayerCard
              player={snapshot?.currentPlayer ?? null}
              bidIncrement={session?.bid_increment ?? 1000}
              timerRemaining={snapshot?.timerRemaining ?? 0}
              timerRunning={snapshot?.timerRunning ?? false}
              large
            />

            {/* Recent Bid History Ticker */}
            <div className="rounded-2xl border border-slate-700/80 bg-slate-900/85 p-5 shadow-xl">
              <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-amber-400">
                Recent Bid History
              </h3>
              {!snapshot || snapshot.recentBids.length === 0 ? (
                <p className="text-sm text-slate-500">Waiting for opening bids...</p>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {snapshot.recentBids.slice(0, 6).map((b) => (
                    <div
                      key={b.id}
                      className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/75 px-4 py-2.5"
                    >
                      <div>
                        <div className="font-bold text-white">{b.team_name}</div>
                        <div className="text-xs text-slate-400">{b.player_name}</div>
                      </div>
                      <div className="font-mono text-lg font-extrabold text-amber-400">
                        {b.bid_amount.toLocaleString('en-IN')} पॉईंट्स
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Team Purse Summary */}
          <div className="xl:col-span-4">
            <div className="rounded-2xl border border-slate-700/80 bg-slate-900/85 p-5 shadow-xl">
              <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wider text-amber-400">
                Team Purse Summary
              </h3>
              <TeamPursePanel
                teams={snapshot?.teamPurses ?? []}
                highestBidderTeamId={snapshot?.currentPlayer?.highest_bidder_team_id}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
