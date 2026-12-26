import React from 'react';
import { Gavel, ShieldAlert } from 'lucide-react';
import { TeamPurseView } from '../../types/auction';
import { TeamEmblem } from '../../utils/teamLogos';

interface TeamPursePanelProps {
  teams: TeamPurseView[];
  selectedTeamId?: number | null;
  highestBidderTeamId?: number | null;
  onSelectTeam?: (teamId: number) => void;
  onQuickBidTeam?: (teamId: number) => void;
  nextBidAmount?: number;
  disabled?: boolean;
}

export const TeamPursePanel: React.FC<TeamPursePanelProps> = ({
  teams,
  selectedTeamId,
  highestBidderTeamId,
  onSelectTeam,
  onQuickBidTeam,
  nextBidAmount = 0,
  disabled = false,
}) => {
  return (
    <div className="space-y-2.5">
      {teams.map((team) => {
        const isHighest = highestBidderTeamId === team.team_id;
        const isSelected = selectedTeamId === team.team_id;
        const canAffordNext = team.can_bid && team.max_possible_bid >= nextBidAmount;
        const blockLabel = !team.can_bid
          ? team.block_reason || 'Ineligible'
          : !canAffordNext && nextBidAmount > 0
          ? 'Insufficient Purse'
          : null;

        return (
          <div
            key={team.team_id}
            onClick={() => onSelectTeam && onSelectTeam(team.team_id)}
            className={`rounded-xl border p-3.5 transition-all ${
              onSelectTeam ? 'cursor-pointer' : ''
            } ${
              isHighest
                ? 'border-amber-400 bg-amber-500/15 shadow-lg shadow-amber-500/10'
                : isSelected
                ? 'border-indigo-400 bg-indigo-500/15'
                : 'border-slate-700/80 bg-slate-900/80 hover:border-slate-600'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <TeamEmblem code={team.team_code} className="h-10 w-10 shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h4 className="truncate font-bold text-white">{team.team_name_marathi}</h4>
                    {isHighest && (
                      <span className="rounded bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold uppercase text-slate-950">
                        LEADING
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-slate-400">{team.team_name_english}</p>
                </div>
              </div>

              {onQuickBidTeam && (
                <button
                  type="button"
                  disabled={disabled || Boolean(blockLabel)}
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickBidTeam(team.team_id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    disabled || blockLabel
                      ? 'cursor-not-allowed bg-slate-800 text-slate-500'
                      : 'bg-amber-400 text-slate-950 hover:bg-amber-300 active:scale-95'
                  }`}
                >
                  <Gavel className="h-3.5 w-3.5" />
                  BID
                </button>
              )}
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-1.5 text-xs">
              <div className="rounded-lg bg-slate-950/60 px-2 py-1.5">
                <span className="block text-[10px] text-slate-400">Total</span>
                <span className="font-bold text-slate-200">
                  {team.initial_purse.toLocaleString('en-IN')} Pts
                </span>
              </div>
              <div className="rounded-lg bg-slate-950/60 px-2 py-1.5">
                <span className="block text-[10px] text-slate-400">Spent</span>
                <span className="font-bold text-rose-300">
                  {team.spent_amount.toLocaleString('en-IN')} Pts
                </span>
              </div>
              <div className="rounded-lg bg-slate-950/60 px-2 py-1.5">
                <span className="block text-[10px] text-slate-400">Remaining</span>
                <span className="font-bold text-emerald-400">
                  {team.remaining_purse.toLocaleString('en-IN')} Pts
                </span>
              </div>
              <div className="rounded-lg bg-slate-950/60 px-2 py-1.5">
                <span className="block text-[10px] text-slate-400">Players</span>
                <span className="font-bold text-amber-300">
                  {team.players_bought} / {team.players_bought + team.players_remaining}
                </span>
              </div>
            </div>

            {blockLabel && (
              <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-rose-400">
                <ShieldAlert className="h-3.5 w-3.5" />
                {blockLabel}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
