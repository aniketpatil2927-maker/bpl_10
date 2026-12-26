import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  Crown,
  GripVertical,
  Lock,
  Play,
  Save,
  Search,
  Square,
  User,
} from 'lucide-react';
import {
  getIconCandidates,
  getIconPlayers,
  reorderAuctionPlayers,
  saveIconPlayers,
  startIconAuction,
} from '../../services/auctionApi';
import { AuctionPlayerView, AuctionSession, IconCandidatePlayer } from '../../types/auction';

export const IconPlayerSelectionPage: React.FC = () => {
  const navigate = useNavigate();
  const [session, setSession] = useState<AuctionSession | null>(null);
  const [candidates, setCandidates] = useState<IconCandidatePlayer[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [iconQueue, setIconQueue] = useState<AuctionPlayerView[]>([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [showLockModal, setShowLockModal] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getIconCandidates();
      setSession(data.session);
      setCandidates(data.players);
      const currentIcons = data.players
        .filter((p) => p.player_type === 'ICON')
        .sort((a, b) => (a.queue_position ?? 999) - (b.queue_position ?? 999))
        .map((p) => p.id);
      setSelectedIds(currentIcons);

      if (data.session) {
        const iconRes = await getIconPlayers();
        setIconQueue(iconRes.players);
      }
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to load candidates.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidates.filter((p) => {
      if (roleFilter && p.player_role !== roleFilter) return false;
      if (!q) return true;
      return (
        p.player_name.toLowerCase().includes(q) ||
        p.registration_no.toLowerCase().includes(q) ||
        p.mobile.toLowerCase().includes(q)
      );
    });
  }, [candidates, search, roleFilter]);

  const toggleSelect = (playerId: number) => {
    if (session?.icon_locked && session.stage !== 'ICON_SELECTION' && session.stage !== 'SETUP') {
      return;
    }
    setError(null);
    setSelectedIds((prev) => {
      if (prev.includes(playerId)) return prev.filter((id) => id !== playerId);
      if (prev.length >= 10) {
        setError('Maximum 10 Icon Players can be selected.');
        return prev;
      }
      return [...prev, playerId];
    });
  };

  const handleSaveDraft = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await saveIconPlayers(selectedIds, false);
      setMessage('Icon player selection saved as draft.');
      await loadData();
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to save Icon players.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmAndLock = async () => {
    setShowLockModal(false);
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await saveIconPlayers(selectedIds, true);
      setMessage('Icon Players locked and queued for the Opening Auction Round!');
      await loadData();
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to lock Icon players.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDropReorder = (dropIdx: number) => {
    if (dragIndex === null || dragIndex === dropIdx) return;
    const next = [...iconQueue];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(dropIdx, 0, moved);
    setIconQueue(next);
    setDragIndex(null);
  };

  const handleSaveOrder = async () => {
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await reorderAuctionPlayers(iconQueue.map((p) => p.id));
      setMessage('Icon Player auction queue order saved!');
      await loadData();
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to save order.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleStartIconAuction = async () => {
    setBusy(true);
    setError(null);
    try {
      await startIconAuction();
      navigate('/admin/auction/icon-live');
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to start Icon Auction.'
      );
    } finally {
      setBusy(false);
    }
  };

  const auctionAlreadyStarted = Boolean(
    session && !['SETUP', 'ICON_SELECTION'].includes(session.stage)
  );
  const canConfirm = selectedIds.length >= 8 && selectedIds.length <= 10;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-400/30 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 text-white shadow-lg">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-amber-400">
            <Crown className="h-4 w-4" />
            STAGE 1 • OPENING ROUND
          </div>
          <h1 className="mt-1 text-2xl font-extrabold">BPL Season 10 – Icon Player Selection</h1>
          <p className="mt-1 text-sm text-slate-300">
            Select 8–10 Icon Players for the Opening Auction Round
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-amber-400/40 bg-amber-400/15 px-4 py-2 text-center">
            <div className="text-[10px] font-bold uppercase text-amber-300">
              Icon Players Selected
            </div>
            <div className="text-xl font-extrabold text-amber-400">{selectedIds.length} / 10</div>
          </div>

          {!auctionAlreadyStarted && (
            <>
              <button
                type="button"
                disabled={busy || !session}
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-40"
              >
                <Save className="h-4 w-4" />
                Save Selection
              </button>
              <button
                type="button"
                disabled={busy || !canConfirm || !session}
                onClick={() => setShowLockModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Lock className="h-4 w-4" />
                Confirm Icon Players
              </button>
            </>
          )}

          <button
            type="button"
            disabled={busy || !session?.icon_locked || selectedIds.length < 8}
            onClick={handleStartIconAuction}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Play className="h-4 w-4" />
            Start Icon Auction
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      {/* Drag & Drop Icon Queue Order */}
      {iconQueue.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Icon Player Auction Queue Order (Drag & Drop)
              </h2>
              <p className="text-xs text-slate-500">
                Drag players to configure the exact ICON PLAYER 01..10 order before starting.
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveOrder}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0f172a] px-4 py-2 text-xs font-bold text-amber-400 hover:bg-slate-800"
            >
              <Save className="h-3.5 w-3.5" />
              Save Auction Order
            </button>
          </div>

          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {iconQueue.map((item, idx) => (
              <div
                key={item.id}
                draggable={!auctionAlreadyStarted}
                onDragStart={() => setDragIndex(idx)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => handleDropReorder(idx)}
                className="flex cursor-grab items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 active:cursor-grabbing"
              >
                <div className="flex items-center gap-3">
                  <GripVertical className="h-4 w-4 text-slate-400" />
                  <span className="rounded-md bg-amber-400 px-2 py-0.5 font-mono text-xs font-extrabold text-slate-950">
                    ICON {String(idx + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <div className="text-sm font-bold text-slate-900">{item.player_name}</div>
                    <div className="text-xs text-slate-500">
                      {item.registration_no} • {item.player_role} • Status: {item.auction_status}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search & Filter */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player name, registration no, or mobile..."
            className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All Roles</option>
          <option value="batsman">Batsman</option>
          <option value="bowler">Bowler</option>
          <option value="all_rounder">All-Rounder</option>
          <option value="wk">Wicket Keeper</option>
        </select>
      </div>

      {/* Candidate Players Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading registered players...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-xs uppercase text-slate-200">
                <tr>
                  <th className="px-4 py-3">Select Icon</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Reg No</th>
                  <th className="px-4 py-3">Mobile</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Experience</th>
                  <th className="px-4 py-3">Reg Status</th>
                  <th className="px-4 py-3">Auction Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCandidates.map((p) => {
                  const checked = selectedIds.includes(p.id);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => toggleSelect(p.id)}
                      className={`cursor-pointer transition ${
                        checked ? 'bg-amber-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={auctionAlreadyStarted}
                          className="inline-flex items-center gap-1.5 font-semibold text-slate-800"
                        >
                          {checked ? (
                            <CheckSquare className="h-5 w-5 text-amber-500" />
                          ) : (
                            <Square className="h-5 w-5 text-slate-400" />
                          )}
                          <span className="text-xs">{checked ? 'ICON' : 'Select'}</span>
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {p.photo_data ? (
                            <img
                              src={p.photo_data}
                              alt={p.player_name}
                              className="h-10 w-10 rounded-full object-cover border border-slate-200"
                            />
                          ) : (
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                              <User className="h-5 w-5" />
                            </div>
                          )}
                          <div>
                            <div className="font-bold text-slate-900">{p.player_name}</div>
                            <div className="text-xs text-slate-500">
                              Jersey: {p.jersey_name || '-'} #{p.jersey_number || '-'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                        {p.registration_no}
                      </td>
                      <td className="px-4 py-3 text-slate-700">{p.mobile}</td>
                      <td className="px-4 py-3 uppercase text-xs font-semibold text-slate-700">
                        {p.player_role}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{p.bpl_experience || '-'}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          {p.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-600">
                        {p.auction_status || 'AVAILABLE'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {showLockModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h3 className="text-lg font-extrabold text-slate-900">Lock Icon Players?</h3>
            <p className="mt-2 text-sm text-slate-600">
              Are you sure you want to lock these <strong>{selectedIds.length}</strong> players as
              BPL Season 10 Icon Players? They will be removed from the normal auction pool and
              queued for the Opening Icon Auction Round.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowLockModal(false)}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAndLock}
                className="rounded-xl bg-amber-400 px-5 py-2 text-sm font-extrabold text-slate-950 hover:bg-amber-300"
              >
                Confirm & Lock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
