import React from 'react';
import { ArrowDown, ArrowUp, Play, Trash2, User } from 'lucide-react';
import { AuctionPlayerView } from '../../types/auction';

interface PlayerQueueProps {
  upNext: AuctionPlayerView[];
  onMoveUp?: (index: number) => void;
  onMoveDown?: (index: number) => void;
  onBringNow?: (auctionPlayerId: number) => void;
  onRemove?: (auctionPlayerId: number) => void;
  readonly?: boolean;
}

export const PlayerQueue: React.FC<PlayerQueueProps> = ({
  upNext,
  onMoveUp,
  onMoveDown,
  onBringNow,
  onRemove,
  readonly = false,
}) => {
  return (
    <div className="rounded-2xl border border-slate-700/80 bg-slate-900/85 p-4 shadow-xl">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-bold uppercase tracking-wider text-amber-400">Up Next Queue</h3>
        <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-semibold text-slate-300">
          {upNext.length} queued
        </span>
      </div>

      {upNext.length === 0 ? (
        <p className="py-4 text-center text-xs text-slate-500">No more players queued in this round.</p>
      ) : (
        <div className="space-y-2">
          {upNext.map((p, idx) => (
            <div
              key={p.id}
              className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {p.photo_data ? (
                  <img
                    src={p.photo_data}
                    alt={p.player_name}
                    className="h-9 w-9 shrink-0 rounded-full object-cover object-top border border-slate-700"
                  />
                ) : (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-800 text-slate-400">
                    <User className="h-4 w-4" />
                  </div>
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">#{idx + 1}</span>
                    <span className="truncate text-sm font-semibold text-white">{p.player_name}</span>
                    {p.player_type === 'ICON' && (
                      <span className="rounded bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        ICON
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {p.registration_no} • {p.player_role}
                  </div>
                </div>
              </div>

              {!readonly && (
                <div className="flex shrink-0 items-center gap-1">
                  {onMoveUp && (
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveUp(idx)}
                      title="Move Up"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {onMoveDown && (
                    <button
                      type="button"
                      disabled={idx === upNext.length - 1}
                      onClick={() => onMoveDown(idx)}
                      title="Move Down"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-30"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {onBringNow && (
                    <button
                      type="button"
                      onClick={() => onBringNow(p.id)}
                      title="Load Player Now"
                      className="rounded-lg p-1.5 text-emerald-400 hover:bg-emerald-500/20"
                    >
                      <Play className="h-3.5 w-3.5" />
                    </button>
                  )}
                  {onRemove && (
                    <button
                      type="button"
                      onClick={() => onRemove(p.id)}
                      title="Remove from Queue"
                      className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
