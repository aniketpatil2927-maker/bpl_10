import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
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
  Shirt,
  Trash2,
} from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge';
import {
  deleteAdminRegistration,
  downloadAdminExport,
  fetchAdminRegistrations,
  getAdminDocumentUrl,
} from '../../services/api';
import { AdminRegistration } from '../../types';
import {
  formatAvailabilityMarathi,
  formatDateTime,
  formatPlayerRoleShort,
} from '../../utils/formatters';

export const RegistrationsPage: React.FC = () => {
  const [items, setItems] = useState<AdminRegistration[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState('');
  const [playerRole, setPlayerRole] = useState('');
  const [availability, setAvailability] = useState('');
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
        playerRole: playerRole || undefined,
        availability: availability || undefined,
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
  }, [page, search, playerRole, availability, status, dateFrom, dateTo]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadRegistrations();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadRegistrations]);

  const handleDelete = async (reg: AdminRegistration) => {
    if (
      !window.confirm(
        `Delete player registration ${reg.registration_no} (${reg.player_name})? This cannot be undone.`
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
        playerRole: playerRole || undefined,
        availability: availability || undefined,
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
    setPlayerRole('');
    setAvailability('');
    setStatus('');
    setDateFrom('');
    setDateTo('');
    setPage(1);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-navy-900">Player Registrations</h1>
          <p className="text-sm text-slate-500">
            Manage, verify, edit, and export all BPL Season 10 player applications ({total} records)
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

      <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="sm:col-span-2 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search Reg. No., player name, mobile, jersey..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-navy-700"
            />
          </div>

          <select
            value={playerRole}
            onChange={(e) => {
              setPlayerRole(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white font-devanagari"
          >
            <option value="">All Roles</option>
            <option value="batsman">फलंदाज (Batsman)</option>
            <option value="bowler">गोलंदाज (Bowler)</option>
            <option value="all_rounder">अष्टपैलू (All-Rounder)</option>
            <option value="wk">यष्टीरक्षक (WK)</option>
          </select>

          <select
            value={availability}
            onChange={(e) => {
              setAvailability(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white font-devanagari"
          >
            <option value="">All Availability</option>
            <option value="feb_28">२८ फेब्रुवारी २०२७</option>
            <option value="mar_1">१ मार्च २०२७</option>
            <option value="both">दोन्ही दिवस उपलब्ध</option>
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

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-[#0F274A] text-white text-xs">
              <tr>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">नोंदणी क्रमांक</div>
                  <div className="text-[10px] font-medium text-slate-300">Reg. No.</div>
                </th>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">खेळाडूचे नाव</div>
                  <div className="text-[10px] font-medium text-slate-300">Player Name</div>
                </th>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">मोबाईल</div>
                  <div className="text-[10px] font-medium text-slate-300">Mobile</div>
                </th>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">भूमिका</div>
                  <div className="text-[10px] font-medium text-slate-300">Role</div>
                </th>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">जर्सी / साईज</div>
                  <div className="text-[10px] font-medium text-slate-300">Jersey &amp; Pant</div>
                </th>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">उपलब्धता</div>
                  <div className="text-[10px] font-medium text-slate-300">Availability</div>
                </th>
                <th className="px-4 py-3">
                  <div className="font-bold font-devanagari">दिनांक</div>
                  <div className="text-[10px] font-medium text-slate-300">Submitted</div>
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
                    No player registrations match the current filters.
                  </td>
                </tr>
              ) : (
                items.map((reg) => {
                  const jerseySizeText =
                    reg.jersey_size === 'other' && reg.jersey_size_other
                      ? `Other(${reg.jersey_size_other})`
                      : reg.jersey_size;
                  return (
                    <tr key={reg.id} className="hover:bg-blue-50/35">
                      <td className="px-4 py-3 font-extrabold text-blue-700 whitespace-nowrap">
                        <Link to={`/admin/registrations/${reg.id}`} className="hover:underline">
                          {reg.registration_no}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 font-devanagari">
                        {reg.player_name}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 inline-flex items-center justify-center">
                            <Phone className="w-3 h-3" />
                          </span>
                          {reg.mobile}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-bold text-navy-800 font-devanagari">
                        {formatPlayerRoleShort(reg.player_role)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs">
                        <div className="inline-flex items-center gap-1 font-bold text-slate-800">
                          <Shirt className="w-3.5 h-3.5 text-amber-600" />
                          {reg.jersey_name} (#{reg.jersey_number})
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Size: {jerseySizeText} / Pant: {reg.track_pant_size}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-700 font-devanagari whitespace-nowrap">
                        {formatAvailabilityMarathi(reg.availability)}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {formatDateTime(reg.submitted_at)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge status={reg.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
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
