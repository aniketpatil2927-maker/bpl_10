import React, { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet, Loader2 } from 'lucide-react';
import { downloadAdminExport, fetchDashboardData } from '../../services/api';
import { DashboardData } from '../../types';

export const ReportsPage: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState<'excel' | 'pdf' | null>(null);

  useEffect(() => {
    fetchDashboardData()
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  const handleExport = async (kind: 'excel' | 'pdf') => {
    setExporting(kind);
    try {
      await downloadAdminExport(kind);
    } finally {
      setExporting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-navy-800" />
      </div>
    );
  }

  if (!data) return null;

  const total = Math.max(1, data.stats.total);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Player Reports &amp; Analytics</h1>
          <p className="text-sm text-slate-500">
            Role breakdown, kit &amp; fee collection summary, and downloadable Excel / PDF exports
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('excel')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition shadow-sm disabled:opacity-60"
          >
            {exporting === 'excel' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="w-4 h-4" />
            )}
            Export Excel (.xlsx)
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => handleExport('pdf')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-navy-800 text-white text-sm font-bold hover:bg-navy-700 transition shadow-sm disabled:opacity-60"
          >
            {exporting === 'pdf' ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileDown className="w-4 h-4 text-gold-400" />
            )}
            Export PDF Report
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-navy-900">Registration &amp; Office Summary</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-600">Total Players</span>
              <span className="font-extrabold text-navy-900">{data.stats.total}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-amber-700">Pending</span>
              <span className="font-bold text-amber-700">{data.stats.pending}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-emerald-700">Approved</span>
              <span className="font-bold text-emerald-700">{data.stats.approved}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-600">Registration Fee ₹250 Paid</span>
              <span className="font-bold text-navy-900">{data.stats.feePaidCount}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-600">Deposit ₹100 Paid</span>
              <span className="font-bold text-navy-900">{data.stats.depositPaidCount}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-600">Kits Issued</span>
              <span className="font-bold text-navy-900">{data.stats.kitIssuedCount}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-navy-900">Player Role Distribution</h2>
          <div className="space-y-3">
            {data.roleStats.map((r) => {
              const pct = data.stats.total ? Math.round((r.count / total) * 100) : 0;
              return (
                <div key={r.role}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-700 font-devanagari">
                      {r.labelMarathi} ({r.labelEnglish})
                    </span>
                    <span className="font-bold text-navy-900">
                      {r.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, backgroundColor: r.color }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-navy-900">Jersey Sizes Breakdown</h2>
          {data.jerseySizeStats.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No players registered yet.</p>
          ) : (
            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 text-sm">
              {data.jerseySizeStats.map((j) => (
                <div key={j.size} className="py-2 flex justify-between">
                  <span className="font-semibold text-slate-700">Size {j.size}</span>
                  <span className="font-bold text-navy-900">{j.count} players</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
