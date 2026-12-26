import React, { useEffect, useState } from 'react';
import { History, RefreshCw } from 'lucide-react';
import { getAuctionBids } from '../../services/auctionApi';
import { AuctionBidView } from '../../types/auction';

export const BidHistoryPage: React.FC = () => {
  const [bids, setBids] = useState<AuctionBidView[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const data = await getAuctionBids(300);
      setBids(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <History className="h-6 w-6 text-indigo-600" />
            Auction Bid History ({bids.length})
          </h1>
          <p className="text-sm text-slate-600">
            Complete timestamped audit trail of every bid persisted in MySQL.
          </p>
        </div>

        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading bid history...</div>
        ) : bids.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No bids recorded yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-900 text-xs uppercase text-slate-200">
                <tr>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Reg No</th>
                  <th className="px-4 py-3">Player</th>
                  <th className="px-4 py-3">Round</th>
                  <th className="px-4 py-3">Team</th>
                  <th className="px-4 py-3">Bid Amount</th>
                  <th className="px-4 py-3">Bidder</th>
                  <th className="px-4 py-3">Winning</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bids.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(b.bid_time).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                      {b.registration_no}
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">{b.player_name}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{b.round_name}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{b.team_name}</td>
                    <td className="px-4 py-3 font-mono font-extrabold text-emerald-700">
                      ₹{b.bid_amount.toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{b.bidder_label || 'Admin'}</td>
                    <td className="px-4 py-3">
                      {b.is_winning_bid ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                          WINNING
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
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
