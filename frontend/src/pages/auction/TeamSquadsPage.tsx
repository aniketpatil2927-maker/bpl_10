import React, { useEffect, useState } from 'react';
import { FileDown, Shield, User } from 'lucide-react';
import { getAuctionExportUrl, getTeamSquads } from '../../services/auctionApi';
import { TeamSquadItem } from '../../types/auction';
import { TeamEmblem } from '../../utils/teamLogos';

export const TeamSquadsPage: React.FC = () => {
  const [teams, setTeams] = useState<TeamSquadItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const res = await getTeamSquads();
        setTeams(res.teams);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading team squads...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
          <Shield className="h-6 w-6 text-amber-500" />
          BPL Season 10 – Team Squads & Purses
        </h1>
        <p className="text-sm text-slate-600">
          Real-time squad rosters, remaining purse, and downloadable team PDFs.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {teams.map((team) => (
          <div
            key={team.team_id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0f172a] px-5 py-4 text-white">
              <div className="flex items-center gap-3">
                <TeamEmblem code={team.team_code} className="h-11 w-11 shrink-0" />
                <div>
                  <h2 className="text-lg font-extrabold text-amber-400">{team.team_name_marathi}</h2>
                  <p className="text-xs text-slate-300">{team.team_name_english}</p>
                </div>
              </div>
              <a
                href={getAuctionExportUrl('pdf', `teamId=${team.team_id}`)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
              >
                <FileDown className="h-3.5 w-3.5" />
                Squad PDF
              </a>
            </div>

            <div className="grid grid-cols-4 gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs">
              <div>
                <span className="block text-slate-500">Total Purse</span>
                <span className="font-bold text-slate-700">
                  {team.initial_purse.toLocaleString('en-IN')} Pts
                </span>
              </div>
              <div>
                <span className="block text-slate-500">Spent</span>
                <span className="font-bold text-rose-600">
                  {team.spent_amount.toLocaleString('en-IN')} Pts
                </span>
              </div>
              <div>
                <span className="block text-slate-500">Remaining</span>
                <span className="font-extrabold text-emerald-700">
                  {team.remaining_purse.toLocaleString('en-IN')} Pts
                </span>
              </div>
              <div>
                <span className="block text-slate-500">Squad</span>
                <span className="font-bold text-slate-900">
                  {team.players_bought} / {team.players_bought + team.players_remaining}
                </span>
              </div>
            </div>

            {team.squad.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">No players bought yet.</div>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-white uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-2">#</th>
                    <th className="px-4 py-2">Player</th>
                    <th className="px-4 py-2">Role</th>
                    <th className="px-4 py-2">Type</th>
                    <th className="px-4 py-2 text-right">Sold Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {team.squad.map((p, idx) => (
                    <tr key={p.id}>
                      <td className="px-4 py-2 text-slate-500">{idx + 1}</td>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          {p.photo_data ? (
                            <img
                              src={p.photo_data}
                              alt={p.player_name}
                              className="h-7 w-7 shrink-0 rounded-full object-cover object-top border border-slate-200"
                            />
                          ) : (
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                              <User className="h-3.5 w-3.5" />
                            </div>
                          )}
                          <div className="font-bold text-slate-900">
                            {p.player_name}
                            <span className="ml-1.5 font-mono text-[10px] text-slate-400">
                              ({p.registration_no})
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2 uppercase text-slate-600">{p.player_role}</td>
                      <td className="px-4 py-2 font-semibold">{p.player_type}</td>
                      <td className="px-4 py-2 text-right font-extrabold text-emerald-700">
                        {(p.sold_price || 0).toLocaleString('en-IN')} Pts
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
