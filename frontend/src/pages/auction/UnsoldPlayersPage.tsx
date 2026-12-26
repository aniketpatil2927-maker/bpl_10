import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckSquare, Play, Square, XCircle } from 'lucide-react';
import { getAuctionPlayers, startUnsoldRound } from '../../services/auctionApi';
import { AuctionPlayerView } from '../../types/auction';

export const UnsoldPlayersPage: React.FC = () => {
  const navigate = useNavigate();
  const [players, setPlayers] = useState<AuctionPlayerView[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const list = await getAuctionPlayers({ status: 'UNSOLD' });
        setPlayers(list);
        setSelectedIds(list.map((p) => p.id));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const toggle = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleStartUnsoldRound = async () => {
    if (selectedIds.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      await startUnsoldRound(selectedIds);
      navigate('/admin/auction/icon-live');
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to start Unsold Round.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <XCircle className="h-6 w-6 text-rose-600" />
            Unsold Players ({players.length})
          </h1>
          <p className="text-sm text-slate-600">
            Select unsold players below to bring them back into the Unsold Round.
          </p>
        </div>

        <button
          type="button"
          disabled={busy || selectedIds.length === 0}
          onClick={handleStartUnsoldRound}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-extrabold text-slate-950 hover:bg-amber-300 disabled:opacity-40"
        >
          <Play className="h-4 w-4" />
          Start Unsold Round ({selectedIds.length})
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading unsold players...</div>
        ) : players.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No unsold players found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-xs uppercase text-slate-200">
                <tr>
                  <th className="px-4 py-3">Include</th>
                  <th className="px-4 py-3">Reg No</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {players.map((p) => {
                  const checked = selectedIds.includes(p.id);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => toggle(p.id)}
                      className="cursor-pointer hover:bg-slate-50"
                    >
                      <td className="px-4 py-3">
                        {checked ? (
                          <CheckSquare className="h-5 w-5 text-amber-500" />
                        ) : (
                          <Square className="h-5 w-5 text-slate-400" />
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                        {p.registration_no}
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900">{p.player_name}</td>
                      <td className="px-4 py-3 uppercase text-xs text-slate-600">{p.player_role}</td>
                      <td className="px-4 py-3 text-xs font-semibold">{p.player_type}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
