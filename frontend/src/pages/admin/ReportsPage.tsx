import React, { useEffect, useState } from 'react';
import { FileDown, FileSpreadsheet, Loader2 } from 'lucide-react';
import { downloadAdminExport, fetchDashboardData } from '../../services/api';
import { DashboardData } from '../../types';
import { TeamEmblem } from '../../utils/teamLogos';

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
  const malePct = Math.round((data.stats.male / total) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Reports & Analytics</h1>
          <p className="text-sm text-slate-500">
            Comprehensive breakdown and downloadable Excel / PDF reports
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

      {/* Summary & Gender Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-navy-900">Registration Status Summary</h2>
          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-600">Total Registrations</span>
              <span className="font-extrabold text-navy-900">{data.stats.total}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-slate-600">Today's Registrations</span>
              <span className="font-extrabold text-navy-900">{data.stats.today}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-amber-700">Pending</span>
              <span className="font-bold text-amber-700">{data.stats.pending}</span>
            </div>
            <div className="flex justify-between py-1.5 border-b border-slate-100">
              <span className="text-emerald-700">Approved</span>
              <span className="font-bold text-emerald-700">{data.stats.approved}</span>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-rose-700">Rejected</span>
              <span className="font-bold text-rose-700">{data.stats.rejected}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-navy-900">Gender Distribution</h2>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="font-semibold text-slate-700">पुरुष (Male)</span>
                <span className="font-bold text-navy-900">
                  {data.stats.male} ({data.stats.total ? malePct : 0}%)
                </span>
              </div>
              <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-navy-700 rounded-full"
                  style={{ width: `${data.stats.total ? malePct : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3">
          <h2 className="text-base font-bold text-navy-900">Daily Registration Count</h2>
          {data.dailyCounts.length === 0 ? (
            <p className="text-sm text-slate-400 py-6 text-center">No recent daily activity.</p>
          ) : (
            <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 text-sm">
              {data.dailyCounts.map((d) => (
                <div key={d.date} className="py-2 flex justify-between">
                  <span className="text-slate-600">{d.date}</span>
                  <span className="font-bold text-navy-900">{d.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Team-wise table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-navy-900">Team-wise Registration Breakdown</h2>
        </div>
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs uppercase text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-5 py-3">Team</th>
              <th className="px-5 py-3">English Name</th>
              <th className="px-5 py-3 text-right">Total Registrations</th>
              <th className="px-5 py-3 text-right">Approved</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {data.teamStats.map((t) => (
              <tr key={t.id}>
                <td className="px-5 py-3 flex items-center gap-2.5 font-bold text-navy-900 font-devanagari">
                  <TeamEmblem code={t.code} className="w-7 h-7" />
                  {t.name_marathi}
                </td>
                <td className="px-5 py-3 text-slate-600">{t.name_english}</td>
                <td className="px-5 py-3 text-right font-extrabold text-navy-900">{t.count}</td>
                <td className="px-5 py-3 text-right font-bold text-emerald-700">
                  {t.approvedCount}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
