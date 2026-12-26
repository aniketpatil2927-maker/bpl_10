import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  CheckCircle2,
  Coins,
  Crown,
  Gavel,
  Layers,
  Play,
  Settings,
  Users,
  XCircle,
} from 'lucide-react';
import { useAuctionSocket } from '../../hooks/useAuctionSocket';
import { IconTeamCardsGrid } from '../../components/auction/IconTeamCardsGrid';
import { TeamPursePanel } from '../../components/auction/TeamPursePanel';

export const AuctionDashboardPage: React.FC = () => {
  const { snapshot, loading, connected, error } = useAuctionSocket();

  if (loading && !snapshot) {
    return (
      <div className="flex min-h-[300px] items-center justify-center text-slate-500">
        Loading BPL Season 10 Auction Dashboard...
      </div>
    );
  }

  const session = snapshot?.session;
  const progress = snapshot?.progress;
  const iconPct =
    progress && progress.iconTotal > 0
      ? Math.round(((progress.iconSold + progress.iconUnsold) / progress.iconTotal) * 100)
      : 0;
  const mainPct =
    progress && progress.mainTotal > 0
      ? Math.round(((progress.mainSold + progress.mainUnsold) / progress.mainTotal) * 100)
      : 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-r from-[#0f172a] via-[#1e1b4b] to-[#0f172a] p-6 text-white shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
              <Crown className="h-4 w-4" />
              BPL SEASON 10 • बेलवाडी प्रीमियर लीग
            </div>
            <h1 className="mt-1 text-2xl font-extrabold md:text-3xl">
              {session ? session.auction_name : 'Player Auction Control Center'}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              Real-time MySQL & Socket.IO Auction Platform •{' '}
              <span className={connected ? 'text-emerald-400' : 'text-amber-300'}>
                {connected ? '● Live Sync Connected' : '○ Connecting...'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/admin/auction/setup"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
            >
              <Settings className="h-4 w-4 text-amber-400" />
              Auction Setup
            </Link>
            <Link
              to="/admin/auction/icon-players"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
            >
              <Award className="h-4 w-4" />
              Icon Selection
            </Link>
            <Link
              to="/admin/auction/icon-live"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <Play className="h-4 w-4" />
              Live Console
            </Link>
            <a
              href="/auction/live"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/50 bg-indigo-500/20 px-4 py-2.5 text-sm font-bold text-indigo-200 hover:bg-indigo-500/30"
            >
              TV Display
            </a>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {error}
        </div>
      )}

      {/* BPL Season 10 Icon Players & Teams Showcase */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <IconTeamCardsGrid teamPurses={snapshot?.teamPurses} dark={false} />
      </div>

      {!session ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <Gavel className="mx-auto h-12 w-12 text-amber-500" />
          <h2 className="mt-3 text-xl font-bold text-slate-900">Auction Not Configured Yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            Configure initial team purse, squad limits, icon player count (8–10), and bidding timer
            in Auction Setup to begin.
          </p>
          <Link
            to="/admin/auction/setup"
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0f172a] px-5 py-2.5 text-sm font-bold text-amber-400 hover:bg-slate-800"
          >
            <Settings className="h-4 w-4" />
            Go to Auction Setup
          </Link>
        </div>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                Total Players <Users className="h-4 w-4 text-indigo-600" />
              </div>
              <div className="mt-2 text-3xl font-extrabold text-slate-900">
                {progress?.overallTotal ?? 0}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                Icon Players <Crown className="h-4 w-4 text-amber-500" />
              </div>
              <div className="mt-2 text-3xl font-extrabold text-amber-600">
                {progress?.iconTotal ?? 0} / {session.icon_player_count}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                Sold <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-3xl font-extrabold text-emerald-600">
                {progress?.overallSold ?? 0}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                Unsold <XCircle className="h-4 w-4 text-rose-600" />
              </div>
              <div className="mt-2 text-3xl font-extrabold text-rose-600">
                {progress?.overallUnsold ?? 0}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                Available Pool <Layers className="h-4 w-4 text-sky-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">
                {(progress?.iconRemaining ?? 0) + (progress?.mainRemaining ?? 0)}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                Total Spent <Coins className="h-4 w-4 text-amber-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">
                {(progress?.totalSpent ?? 0).toLocaleString('en-IN')} Pts
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                Remaining Purse <Coins className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-emerald-700">
                {(progress?.totalRemainingPurse ?? 0).toLocaleString('en-IN')} Pts
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                Current Stage <Activity className="h-4 w-4 text-indigo-600" />
              </div>
              <div className="mt-2 text-lg font-extrabold text-indigo-700">
                {session.stage.replace('_', ' ')}
              </div>
              <div className="text-xs font-medium text-slate-500">Status: {session.status}</div>
            </div>
          </div>

          {/* Progress Bars + Team Purse Summary */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
              <h2 className="text-lg font-bold text-slate-900">Auction Stage Progress</h2>

              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-slate-700">
                  <span>ICON ROUND</span>
                  <span>
                    {progress?.iconSold ?? 0} sold / {progress?.iconTotal ?? 0} total ({iconPct}%)
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all"
                    style={{ width: `${iconPct}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="mb-1 flex justify-between text-xs font-bold text-slate-700">
                  <span>MAIN AUCTION</span>
                  <span>
                    {progress?.mainSold ?? 0} sold / {progress?.mainTotal ?? 0} total ({mainPct}%)
                  </span>
                </div>
                <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all"
                    style={{ width: `${mainPct}%` }}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm">
                <div className="font-bold text-slate-800">Active Round</div>
                <div className="mt-1 text-indigo-700 font-semibold">
                  {snapshot?.currentRound ? snapshot.currentRound.round_name : 'Not Started'}
                </div>
                <div className="mt-2 text-xs text-slate-500">
                  Overall SOLD: <strong>{progress?.overallSold ?? 0}</strong> /{' '}
                  {progress?.overallTotal ?? 0}
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 text-white shadow-lg lg:col-span-7">
              <h2 className="mb-3 text-base font-bold text-amber-400">Live Team Purses</h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <TeamPursePanel
                  teams={snapshot?.teamPurses ?? []}
                  highestBidderTeamId={snapshot?.currentPlayer?.highest_bidder_team_id}
                />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
