import React, { useEffect, useState } from 'react';
import { BarChart3, FileDown, FileSpreadsheet } from 'lucide-react';
import { getAuctionExportUrl, getAuctionReports } from '../../services/auctionApi';
import { AuctionReportsSummary } from '../../types/auction';

export const AuctionReportsPage: React.FC = () => {
  const [report, setReport] = useState<AuctionReportsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const data = await getAuctionReports();
        setReport(data);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading || !report) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading auction reports...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-900">
            <BarChart3 className="h-6 w-6 text-indigo-600" />
            BPL Season 10 – Auction Reports & Exports
          </h1>
          <p className="text-sm text-slate-600">
            Export complete Excel, CSV, and PDF reports directly from MySQL auction records.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={getAuctionExportUrl('excel')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-500"
          >
            <FileSpreadsheet className="h-4 w-4" />
            Export Excel (.xlsx)
          </a>
          <a
            href={getAuctionExportUrl('csv', 'type=players')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <FileDown className="h-4 w-4" />
            Export CSV
          </a>
          <a
            href={getAuctionExportUrl('pdf')}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-[#0f172a] px-4 py-2.5 text-sm font-bold text-amber-400 hover:bg-slate-800"
          >
            <FileDown className="h-4 w-4" />
            Complete Auction PDF
          </a>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-500">Sold / Total</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900">
            {report.progress.overallSold} / {report.progress.overallTotal}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-500">Total Spent</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-700">
            ₹{report.progress.totalSpent.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-500">Average Sold Price</div>
          <div className="mt-1 text-2xl font-extrabold text-indigo-700">
            ₹{report.avgSoldPrice.toLocaleString('en-IN')}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="text-xs font-semibold uppercase text-slate-500">Highest Sold Player</div>
          <div className="mt-1 text-base font-extrabold text-amber-600">
            {report.highestSoldPlayer
              ? `${report.highestSoldPlayer.player_name} (₹${(
                  report.highestSoldPlayer.sold_price || 0
                ).toLocaleString('en-IN')})`
              : '-'}
          </div>
        </div>
      </div>

      {/* Top Sales */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-3">
          <h2 className="text-base font-bold text-slate-900">Top 10 Highest Sold Players</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Rank</th>
                <th className="px-4 py-2.5">Player</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5">Role</th>
                <th className="px-4 py-2.5">Team</th>
                <th className="px-4 py-2.5 text-right">Sold Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {report.topSales.map((p, idx) => (
                <tr key={p.id}>
                  <td className="px-4 py-2.5 font-bold text-slate-500">#{idx + 1}</td>
                  <td className="px-4 py-2.5 font-bold text-slate-900">{p.player_name}</td>
                  <td className="px-4 py-2.5 text-xs font-semibold">{p.player_type}</td>
                  <td className="px-4 py-2.5 uppercase text-xs text-slate-600">{p.player_role}</td>
                  <td className="px-4 py-2.5 font-semibold text-slate-800">{p.sold_team_name}</td>
                  <td className="px-4 py-2.5 text-right font-extrabold text-emerald-700">
                    ₹{(p.sold_price || 0).toLocaleString('en-IN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
