import React, { useEffect, useState } from 'react';
import { CheckCircle2, Search, User } from 'lucide-react';
import { getAuctionPlayers } from '../../services/auctionApi';
import { AuctionPlayerView } from '../../types/auction';

export const SoldPlayersPage: React.FC = () => {
  const [players, setPlayers] = useState<AuctionPlayerView[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const list = await getAuctionPlayers({
          status: 'SOLD',
          search: search || undefined,
        });
        setPlayers(list);
      } finally {
        setLoading(false);
      }
    })();
  }, [search]);

  const totalSpent = players.reduce((acc, p) => acc + (p.sold_price || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <CheckCircle2 className="h-6 w-6 text-emerald-600" />
            Sold Players ({players.length})
          </h1>
          <p className="text-sm text-slate-600">
            Total Auction Value Sold: <strong>₹{totalSpent.toLocaleString('en-IN')}</strong>
          </p>
        </div>

        <div className="relative w-72">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sold player..."
            className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm"
          />
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading sold players...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-xs uppercase text-slate-200">
                <tr>
                  <th className="px-4 py-3">Reg No</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Sold To Team</th>
                  <th className="px-4 py-3">Sold Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {players.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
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
                    <td className="px-4 py-3 uppercase text-xs text-slate-600">{p.player_role}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          p.player_type === 'ICON'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {p.player_type}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {p.sold_team_name || '-'}
                    </td>
                    <td className="px-4 py-3 font-extrabold text-emerald-700">
                      {(p.sold_price || 0).toLocaleString('en-IN')} Pts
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
