import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit,
  Eye,
  FileSpreadsheet,
  FileText,
  Loader2,
  Phone,
  Search,
  Trash2,
} from 'lucide-react';
import { TeamEmblem } from '../../utils/teamLogos';
import { StatusBadge } from '../../components/StatusBadge';
import {
  deleteAdminRegistration,
  downloadAdminExport,
  fetchAdminRegistrations,
  fetchAdminTeams,
  getAdminDocumentUrl,
} from '../../services/api';
import { AdminRegistration, Team } from '../../types';
import { formatDateTime } from '../../utils/formatters';

export const RegistrationsPage: React.FC = () => {
  const [items, setItems] = useState<AdminRegistration[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  // Filters
  const [search, setSearch] = useState('');
  const [teamId, setTeamId] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const loadRegistrations = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchAdminRegistrations({
        page,
        limit: 12,
        search: search || undefined,
        teamId: teamId || undefined,
        status: status || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setItems(data.items);
      setTotal(data.pagination.total);
      setTotalPages(data.pagination.totalPages);
    } finally {
      setLoading(false);
    }
  }, [page, search, teamId, status, dateFrom, dateTo]);

  useEffect(() => {
    fetchAdminTeams().then(setTeams);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRegistrations();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadRegistrations]);

  const handleDelete = async (reg: AdminRegistration) => {
    if (
      !window.confirm(
        `Delete registration ${reg.registration_no} (${reg.owner_name})? This cannot be undone.`
      )
    ) {
      return;
    }
    await deleteAdminRegistration(reg.id);
    loadRegistrations();
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      await downloadAdminExport('excel', {
        search: search || undefined,
        teamId: teamId || undefined,
        status: status || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
    } finally {
      setExporting(false);
    }
  };

  const clearFilters = () => {
    setSearch('');
    setTeamId('');
    setStatus('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Registrations</h1>
          <p className="text-sm text-slate-500">
            Manage, verify, edit, and export all BPL Season 10 team ownership applications ({total}{' '}
            records)
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportExcel}
          disabled={exporting}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 transition shadow-sm disabled:opacity-60"
        >
          {exporting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <FileSpreadsheet className="w-4 h-4" />
          )}
          Export Excel
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search Reg. No., name, mobile, co-owner..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-navy-700"
            />
          </div>

          <select
            value={teamId}
            onChange={(e) => {
              setTeamId(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">All Teams</option>
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name_marathi}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>

          <button
            type="button"
            onClick={clearFilters}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            Reset Filters
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <span className="font-semibold">From Date:</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="font-semibold">To Date:</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#0F274A] text-white text-xs">
              <tr>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">नोंदणी क्रमांक</div>
                  <div className="text-[10px] font-medium text-slate-300">Registration No.</div>
                </th>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">संघ मालकाचे नाव</div>
                  <div className="text-[10px] font-medium text-slate-300">Owner Name</div>
                </th>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">मोबाईल</div>
                  <div className="text-[10px] font-medium text-slate-300">Mobile</div>
                </th>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">लिंग</div>
                  <div className="text-[10px] font-medium text-slate-300">Gender</div>
                </th>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">संघ</div>
                  <div className="text-[10px] font-medium text-slate-300">Team</div>
                </th>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">सह-मालक</div>
                  <div className="text-[10px] font-medium text-slate-300">Co-owner</div>
                </th>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">नोंदणी दिनांक</div>
                  <div className="text-[10px] font-medium text-slate-300">Submitted Date</div>
                </th>
                <th className="px-4 py-3 text-center">
                  <div className="font-bold font-devanagari">स्थिती</div>
                  <div className="text-[10px] font-medium text-slate-300">Status</div>
                </th>
                <th className="px-4 py-3 text-center">
                  <div className="font-bold font-devanagari">कारवाई</div>
                  <div className="text-[10px] font-medium text-slate-300">Actions</div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-navy-800 mx-auto" />
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-slate-400">
                    No registrations match the current filters.
                  </td>
                </tr>
              ) : (
                items.map((reg) => {
                  const matchedTeam = teams.find((t) => t.id === reg.team_id);
                  return (
                  <tr key={reg.id} className="hover:bg-blue-50/35">
                    <td className="px-4 py-3 font-extrabold text-blue-700 whitespace-nowrap">
                      <Link to={`/admin/registrations/${reg.id}`} className="hover:underline">
                        {reg.registration_no}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900 font-devanagari">
                      {reg.owner_name}
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 inline-flex items-center justify-center">
                          <Phone className="w-3 h-3" />
                        </span>
                        {reg.mobile}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap font-devanagari">
                      <span className="inline-flex items-center gap-1 font-semibold text-blue-700">
                        <span>♂</span> पुरुष
                      </span>
                    </td>
                    <td className="px-4 py-3 font-devanagari font-bold text-slate-800 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <TeamEmblem
                          code={matchedTeam?.code || 'rajgad-rajrani'}
                          className="w-6 h-6 shrink-0"
                        />
                        {reg.team_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{reg.co_owner_name || '—'}</td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {formatDateTime(reg.submitted_at)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <StatusBadge status={reg.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          to={`/admin/registrations/${reg.id}`}
                          title="View Details"
                          className="p-1.5 rounded-lg bg-navy-50 text-navy-800 hover:bg-navy-100"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <Link
                          to={`/admin/registrations/${reg.id}?edit=1`}
                          title="Edit"
                          className="p-1.5 rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <Link
                          to={`/admin/documents/${reg.id}`}
                          title="Document Preview"
                          className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100"
                        >
                          <FileText className="w-4 h-4" />
                        </Link>
                        <a
                          href={getAdminDocumentUrl(reg.id, 'pdf', true)}
                          title="Download PDF"
                          className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                        >
                          <Download className="w-4 h-4" />
                        </a>
                        <button
                          type="button"
                          onClick={() => handleDelete(reg)}
                          title="Delete"
                          className="p-1.5 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between bg-slate-50 text-xs text-slate-600">
          <span>
            Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({total} total)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold disabled:opacity-40"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
