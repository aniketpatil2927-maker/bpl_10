import React from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { AuctionOutcomeBanner } from '../../hooks/useAuctionSocket';

interface SoldUnsoldOverlayProps {
  banner: AuctionOutcomeBanner | null;
  onDismiss?: () => void;
}

export const SoldUnsoldOverlay: React.FC<SoldUnsoldOverlayProps> = ({ banner, onDismiss }) => {
  if (!banner) return null;

  const isSold = banner.type === 'SOLD';

  return (
    <div
      onClick={onDismiss}
      className={`mb-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 px-6 py-4 shadow-2xl transition-all ${
        isSold
          ? 'border-emerald-400 bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-950 text-white'
          : 'border-rose-400 bg-gradient-to-r from-rose-950 via-rose-900 to-slate-900 text-white'
      }`}
    >
      <div className="flex items-center gap-4">
        {isSold ? (
          <CheckCircle2 className="h-10 w-10 shrink-0 text-emerald-300" />
        ) : (
          <XCircle className="h-10 w-10 shrink-0 text-rose-300" />
        )}
        <div>
          <div className="text-xs font-extrabold uppercase tracking-widest text-amber-300">
            {isSold ? 'HAMMER DOWN — SOLD!' : 'HAMMER DOWN — UNSOLD'}
          </div>
          <div className="text-2xl font-extrabold">{banner.player.player_name}</div>
          {isSold && (
            <div className="text-sm text-emerald-200">
              Sold to <strong>{banner.player.sold_team_name}</strong> for{' '}
              <strong className="text-amber-300">
                ₹{(banner.player.sold_price || 0).toLocaleString('en-IN')}
              </strong>
            </div>
          )}
        </div>
      </div>

      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-lg border border-white/20 px-3 py-1 text-xs font-semibold hover:bg-white/10"
        >
          Dismiss
        </button>
      )}
    </div>
  );
};
