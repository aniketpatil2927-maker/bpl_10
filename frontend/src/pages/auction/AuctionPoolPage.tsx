import React, { useEffect, useState } from 'react';
import { Play, Search, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  getAuctionPlayers,
  getAuctionSnapshot,
  startMainAuction,
} from '../../services/auctionApi';
import { AuctionPlayerView, AuctionSession } from '../../types/auction';

export const AuctionPoolPage: React.FC = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState<AuctionSession | null>(null);
  const [players, setPlayers] = useState<AuctionPlayerView[]>([]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [snap, list] = await Promise.all([
        getAuctionSnapshot(),
        getAuctionPlayers({ search: search || undefined }),
      ]);
      setSession(snap.session);
      setPlayers(list);
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to load auction pool.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search]);

  const filtered = players.filter((p) => {
    if (typeFilter && p.player_type !== typeFilter) return false;
    if (roleFilter && p.player_role !== roleFilter) return false;
    if (statusFilter && p.auction_status !== statusFilter) return false;
    return true;
  });

  const handleStartMain = async (skipIconCheck: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await startMainAuction(skipIconCheck);
      navigate('/admin/auction/icon-live');
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Unable to start Main Auction.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Auction Pool – All Players ({filtered.length} / {players.length})
          </h1>
          <p className="text-sm text-slate-600">
            All BPL Season 10 registered players in the auction pool (Icon + Main Pool).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy || !session}
            onClick={() => handleStartMain(false)}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-500 disabled:opacity-40"
          >
            <Play className="h-4 w-4" />
            Go to Main Auction
          </button>
          <button
            type="button"
            disabled={busy || !session}
            onClick={() => handleStartMain(true)}
            className="rounded-xl border border-amber-400 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-800 hover:bg-amber-100 disabled:opacity-40"
          >
            Restart / Skip to Main
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      <div className="flex flex-wrap gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player name, registration no, or mobile..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Types</option>
          <option value="REGULAR">Regular Pool</option>
          <option value="ICON">Icon Players</option>
          <option value="UNSOLD">Unsold Pool</option>
        </select>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Roles</option>
          <option value="batsman">Batsman</option>
          <option value="all_rounder">All-Rounder</option>
          <option value="bowler">Bowler</option>
          <option value="wk">Wicket Keeper</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="QUEUED">QUEUED</option>
          <option value="LIVE">LIVE</option>
          <option value="SOLD">SOLD</option>
          <option value="UNSOLD">UNSOLD</option>
          <option value="PENDING">PENDING</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading all players...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-xs uppercase text-slate-200">
                <tr>
                  <th className="px-4 py-3">#</th>
                  <th className="px-4 py-3">Reg No</th>
                  <th className="px-4 py-3">Player Name</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Sold Points</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">{idx + 1}</td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                      {p.registration_no}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {p.photo_data ? (
                          <img
                            src={p.photo_data}
                            alt={p.player_name}
                            className="h-9 w-9 shrink-0 rounded-full object-cover object-top border border-slate-200"
                          />
                        ) : (
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                            <User className="h-4 w-4" />
                          </div>
                        )}
                        <span className="font-bold text-slate-900">{p.player_name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{p.mobile}</td>
                    <td className="px-4 py-3 uppercase text-xs text-slate-600">{p.player_role}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          p.player_type === 'ICON'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.player_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold">
                      {p.auction_status === 'SOLD' && p.sold_price
                        ? `${p.sold_price.toLocaleString('en-IN')} Pts`
                        : '-'}
                    </td>
                    <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                      {p.sold_team_name || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          p.auction_status === 'SOLD'
                            ? 'bg-emerald-100 text-emerald-700'
                            : p.auction_status === 'LIVE'
                            ? 'bg-amber-100 text-amber-800'
                            : p.auction_status === 'UNSOLD'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.auction_status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
