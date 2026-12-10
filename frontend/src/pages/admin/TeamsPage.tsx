import React, { useEffect, useState } from 'react';
import { Loader2, Shield } from 'lucide-react';
import { fetchAdminTeams } from '../../services/api';
import { Team } from '../../types';
import { TeamEmblem } from '../../utils/teamLogos';

export const TeamsPage: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAdminTeams()
      .then(setTeams)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-navy-800" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">BPL Season 10 Official Teams</h1>
        <p className="text-sm text-slate-500">
          6 franchise teams available for ownership registration
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {teams.map((team) => (
          <div
            key={team.id}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col gap-4"
          >
            <div className="flex items-center gap-4">
              <TeamEmblem code={team.code} className="w-14 h-14 shrink-0" />
              <div className="min-w-0">
                <h2 className="text-lg font-extrabold text-navy-900 font-devanagari">
                  {team.name_marathi}
                </h2>
                <p className="text-xs text-slate-500">{team.name_english}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-center">
              <div className="bg-slate-50 rounded-xl p-2.5">
                <p className="text-[11px] text-slate-500 font-semibold">Total Applications</p>
                <p className="text-xl font-black text-navy-900">{team.registration_count ?? 0}</p>
              </div>
              <div className="bg-emerald-50 rounded-xl p-2.5">
                <p className="text-[11px] text-emerald-700 font-semibold">Approved</p>
                <p className="text-xl font-black text-emerald-800">{team.approved_count ?? 0}</p>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Shield className="w-3.5 h-3.5 text-navy-700" /> Code: {team.code}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                {team.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
