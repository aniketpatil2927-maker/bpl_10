import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart2,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Hourglass,
  Loader2,
  Pencil,
  Phone,
  Plus,
  RotateCw,
  Search,
  Shield,
  Shirt,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge';
import {
  deleteAdminRegistration,
  downloadAdminExport,
  fetchAdminRegistrations,
  fetchDashboardData,
  getAdminDocumentUrl,
} from '../../services/api';
import { AdminRegistration, DashboardData } from '../../types';
import {
  formatAvailabilityMarathi,
  formatPlayerRoleShort,
} from '../../utils/formatters';

export const DashboardPage: React.FC = () => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loadingDash, setLoadingDash] = useState(true);

  const [items, setItems] = useState<AdminRegistration[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalRecords, setTotalRecords] = useState(0);
  const [loadingTable, setLoadingTable] = useState(true);

  const [search, setSearch] = useState('');
  const [playerRole, setPlayerRole] = useState('');
  const [availability, setAvailability] = useState('');
  const [status, setStatus] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [exporting, setExporting] = useState<'excel' | 'pdf' | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      const dash = await fetchDashboardData();
      setData(dash);
    } finally {
      setLoadingDash(false);
    }
  }, []);

  const loadTable = useCallback(async () => {
    setLoadingTable(true);
    try {
      const res = await fetchAdminRegistrations({
        page,
        limit: 5,
        search: search || undefined,
        playerRole: playerRole || undefined,
        availability: availability || undefined,
        status: status || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
      setItems(res.items);
      setTotalRecords(res.pagination.total);
      setTotalPages(res.pagination.totalPages);
    } finally {
      setLoadingTable(false);
    }
  }, [page, search, playerRole, availability, status, dateFrom, dateTo]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadTable();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadTable]);

  const handleRefresh = () => {
    loadDashboard();
    loadTable();
  };

  const handleDelete = async (reg: AdminRegistration) => {
    if (
      !window.confirm(
        `नोंदणी ${reg.registration_no} (${reg.player_name}) हटवायची आहे का? (Delete this player registration?)`
      )
    ) {
      return;
    }
    await deleteAdminRegistration(reg.id);
    handleRefresh();
  };

  const handleExport = async (kind: 'excel' | 'pdf') => {
    setExporting(kind);
    try {
      await downloadAdminExport(kind, {
        search: search || undefined,
        playerRole: playerRole || undefined,
        availability: availability || undefined,
        status: status || undefined,
        dateFrom: dateFrom || undefined,
        dateTo: dateTo || undefined,
      });
    } finally {
      setExporting(null);
    }
  };

  if (loadingDash) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 animate-spin text-[#0F274A]" />
      </div>
    );
  }

  if (!data) return null;

  const totalCount = data.stats.total;
  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  // Build donut segments for the 4 roles
  let offsetAcc = 0;
  const roleSegments = data.roleStats.map((r) => {
    const ratio = totalCount > 0 ? r.count / totalCount : 0;
    const dash = ratio * circumference;
    const seg = { ...r, dash, offset: -offsetAcc };
    offsetAcc += dash;
    return seg;
  });

  const maxBarCount = Math.max(1, ...data.roleStats.map((r) => r.count));
  const showingFrom = totalRecords === 0 ? 0 : (page - 1) * 5 + 1;
  const showingTo = Math.min(page * 5, totalRecords);

  const pageNumbers: number[] = [];
  for (let p = 1; p <= Math.min(totalPages, 5); p += 1) {
    pageNumbers.push(p);
  }

  return (
    <div className="space-y-4">
      {/* ROW 1: 6 KPI CARDS */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-white via-blue-50/70 to-blue-100/60 p-3.5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-blue-100 text-blue-700 shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-800 font-devanagari truncate">
                एकूण खेळाडू
              </p>
              <p className="text-[10px] font-medium text-slate-500 truncate">Total Players</p>
            </div>
          </div>
          <p className="text-2xl font-black text-[#0F274A] text-center mt-2.5">
            {data.stats.total}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-white via-amber-50/70 to-amber-100/60 p-3.5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-100 text-amber-700 shrink-0">
              <CalendarCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-800 font-devanagari truncate">
                आजची नोंदणी
              </p>
              <p className="text-[10px] font-medium text-slate-500 truncate">Today&apos;s Reg.</p>
            </div>
          </div>
          <p className="text-2xl font-black text-amber-700 text-center mt-2.5">
            {data.stats.today}
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-white via-sky-50/70 to-sky-100/50 p-3.5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-sky-100 text-blue-700 shrink-0">
              <Trophy className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-800 font-devanagari truncate">
                फलंदाज / गोलंदाज
              </p>
              <p className="text-[10px] font-medium text-slate-500 truncate">Bat / Bowl</p>
            </div>
          </div>
          <p className="text-2xl font-black text-[#0F274A] text-center mt-2.5">
            {data.stats.batsman} / {data.stats.bowler}
          </p>
        </div>

        <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-white via-indigo-50/70 to-indigo-100/50 p-3.5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-indigo-100 text-indigo-700 shrink-0">
              <Shield className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-800 font-devanagari truncate">
                अष्टपैलू / यष्टीरक्षक
              </p>
              <p className="text-[10px] font-medium text-slate-500 truncate">All-R / WK</p>
            </div>
          </div>
          <p className="text-2xl font-black text-indigo-800 text-center mt-2.5">
            {data.stats.allRounder} / {data.stats.wicketKeeper}
          </p>
        </div>

        <div className="rounded-2xl border border-orange-200/80 bg-gradient-to-br from-white via-orange-50/70 to-amber-100/50 p-3.5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-orange-100 text-amber-700 shrink-0">
              <Hourglass className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-800 font-devanagari truncate">
                प्रलंबित
              </p>
              <p className="text-[10px] font-medium text-slate-500 truncate">Pending</p>
            </div>
          </div>
          <p className="text-2xl font-black text-amber-700 text-center mt-2.5">
            {data.stats.pending}
          </p>
        </div>

        <div className="rounded-2xl border border-green-200/80 bg-gradient-to-br from-white via-green-50/70 to-emerald-100/60 p-3.5 shadow-sm">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-slate-800 font-devanagari truncate">मंजूर</p>
              <p className="text-[10px] font-medium text-slate-500 truncate">Approved</p>
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-700 text-center mt-2.5">
            {data.stats.approved}
          </p>
        </div>
      </div>

      {/* ROW 2: ROLE & AVAILABILITY CARDS (LEFT) + ANALYTICS (RIGHT) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* Left: Role-wise & Availability Cards */}
        <div className="xl:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#0F274A]" />
              <h2 className="text-sm font-extrabold text-[#0F274A] font-devanagari">
                भूमिकानिहाय खेळाडू{' '}
                <span className="font-sans font-bold text-slate-500">(Player Roles)</span>
              </h2>
            </div>
            <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              Fee Paid: {data.stats.feePaidCount} • Kit Issued: {data.stats.kitIssuedCount}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {data.roleStats.map((role) => {
              const pct = totalCount > 0 ? Math.round((role.count / totalCount) * 100) : 0;
              return (
                <div
                  key={role.role}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-extrabold text-[#0F274A] font-devanagari">
                        {role.labelMarathi}
                      </p>
                      <p className="text-[10px] text-slate-500">{role.labelEnglish}</p>
                    </div>
                    <span className="text-sm font-black text-[#0F274A]">
                      {role.count}{' '}
                      <span className="text-[11px] font-semibold text-slate-500">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${role.count === 0 ? 0 : Math.max(8, pct)}%`,
                        backgroundColor: role.color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Availability strip */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {data.availabilityStats.map((av) => (
              <div
                key={av.availability}
                className="rounded-xl bg-blue-50/60 border border-blue-100 px-3 py-2 text-center"
              >
                <p className="text-[10px] font-bold text-slate-600 font-devanagari truncate">
                  {av.labelMarathi}
                </p>
                <p className="text-base font-black text-[#0F274A] mt-0.5">{av.count}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Registration Analytics (Role Donut + Bar Chart) */}
        <div className="xl:col-span-6 bg-white rounded-2xl border border-slate-200/90 p-4 shadow-sm flex flex-col">
          <div className="flex items-center gap-2 mb-3">
            <BarChart2 className="w-4 h-4 text-[#0F274A]" />
            <h2 className="text-sm font-extrabold text-[#0F274A] font-devanagari">
              नोंदणीचे विश्लेषण{' '}
              <span className="font-sans font-bold text-slate-500">(Player Analytics)</span>
            </h2>
          </div>

          <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            {/* Donut Chart */}
            <div className="sm:col-span-5 flex items-center justify-center gap-3">
              <div className="relative w-28 h-28 shrink-0">
                <svg viewBox="0 0 112 112" className="w-full h-full -rotate-90">
                  <circle
                    cx="56"
                    cy="56"
                    r={radius}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="15"
                  />
                  {totalCount > 0 &&
                    roleSegments.map((seg) => (
                      <circle
                        key={seg.role}
                        cx="56"
                        cy="56"
                        r={radius}
                        fill="none"
                        stroke={seg.color}
                        strokeWidth="15"
                        strokeDasharray={`${seg.dash} ${circumference}`}
                        strokeDashoffset={seg.offset}
                      />
                    ))}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-black text-[#0F274A] leading-none">
                    {totalCount}
                  </span>
                  <span className="text-[9px] font-bold text-slate-500 font-devanagari mt-0.5">
                    एकूण खेळाडू
                  </span>
                </div>
              </div>

              <div className="space-y-1.5 text-[11px]">
                {data.roleStats.map((r) => (
                  <div key={r.role} className="flex items-center gap-1.5">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: r.color }}
                    />
                    <span className="font-bold text-slate-700 font-devanagari">
                      {r.labelMarathi}:
                    </span>
                    <span className="font-extrabold text-[#0F274A]">{r.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Vertical Bar Chart */}
            <div className="sm:col-span-7 border-t sm:border-t-0 sm:border-l border-slate-100 pt-3 sm:pt-0 sm:pl-4">
              <p className="text-xs font-bold text-center text-slate-700 font-devanagari mb-2">
                भूमिकानिहाय खेळाडू संख्या
              </p>
              <div className="relative h-36 flex items-end justify-between gap-4 px-2 pt-4 border-b border-slate-200">
                <div className="pointer-events-none absolute inset-x-0 top-4 bottom-0 flex flex-col justify-between">
                  {[0, 1, 2, 3].map((line) => (
                    <div key={line} className="border-t border-dashed border-slate-200/80 w-full" />
                  ))}
                </div>

                {data.roleStats.map((r) => {
                  const barHeightPct =
                    r.count === 0 ? 4 : Math.max(12, Math.round((r.count / maxBarCount) * 100));
                  return (
                    <div
                      key={r.role}
                      className="relative z-10 flex-1 flex flex-col items-center justify-end h-full"
                    >
                      <span className="text-[11px] font-extrabold text-[#0F274A] mb-1">
                        {r.count}
                      </span>
                      <div className="w-full max-w-[34px] flex-1 flex items-end">
                        <div
                          className="w-full rounded-t-md transition-all duration-500"
                          style={{
                            height: `${barHeightPct}%`,
                            backgroundColor: r.color,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="grid grid-cols-4 gap-1 mt-1.5 text-center">
                {data.roleStats.map((r) => (
                  <div
                    key={r.role}
                    className="text-[10px] font-bold text-slate-600 font-devanagari truncate"
                  >
                    {r.labelMarathi}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ROW 3: RECENT PLAYER REGISTRATIONS TABLE */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-[#0F274A]" />
            <h2 className="text-sm sm:text-base font-extrabold text-[#0F274A] font-devanagari">
              अलीकडील खेळाडू नोंदणी{' '}
              <span className="font-sans font-bold text-slate-500">(Recent Players)</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => handleExport('excel')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
            >
              {exporting === 'excel' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              )}
              Excel Export
            </button>

            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => handleExport('pdf')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50 transition disabled:opacity-60"
            >
              {exporting === 'pdf' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileText className="w-3.5 h-3.5 text-rose-600" />
              )}
              PDF Export
            </button>

            <Link
              to="/admin/registrations"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 text-[#071836] text-xs font-extrabold hover:brightness-105 transition shadow-sm font-devanagari"
            >
              <Plus className="w-3.5 h-3.5" />
              सर्व नोंदणी पहा
            </Link>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-4 py-3 bg-slate-50/70 border-b border-slate-200 flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[210px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="नाव / मोबाईल / जर्सी / नोंदणी क्रमांक शोधा..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-devanagari focus:outline-none focus:border-[#0F274A]"
            />
          </div>

          <select
            value={playerRole}
            onChange={(e) => {
              setPlayerRole(e.target.value);
              setPage(1);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 font-devanagari"
          >
            <option value="">सर्व भूमिका (All Roles)</option>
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
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 font-devanagari"
          >
            <option value="">सर्व उपलब्धता (Availability)</option>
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
            className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 font-devanagari"
          >
            <option value="">सर्व स्थिती (All Status)</option>
            <option value="pending">प्रलंबित (Pending)</option>
            <option value="approved">मंजूर (Approved)</option>
            <option value="rejected">नाकारले (Rejected)</option>
          </select>

          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-300 bg-white text-xs text-slate-600">
            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              aria-label="From Date"
              className="text-[11px] focus:outline-none bg-transparent"
            />
            <span className="text-slate-400">-</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
              aria-label="To Date"
              className="text-[11px] focus:outline-none bg-transparent"
            />
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            title="Refresh"
            className="p-1.5 rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-100"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0F274A] text-white text-xs">
                <th className="px-4 py-2.5">
                  <div className="font-bold font-devanagari">नोंदणी क्रमांक</div>
                  <div className="text-[10px] font-medium text-slate-300">Reg. No.</div>
                </th>
                <th className="px-4 py-2.5">
                  <div className="font-bold font-devanagari">खेळाडूचे नाव</div>
                  <div className="text-[10px] font-medium text-slate-300">Player Name</div>
                </th>
                <th className="px-4 py-2.5">
                  <div className="font-bold font-devanagari">मोबाईल</div>
                  <div className="text-[10px] font-medium text-slate-300">Mobile</div>
                </th>
                <th className="px-4 py-2.5">
                  <div className="font-bold font-devanagari">भूमिका</div>
                  <div className="text-[10px] font-medium text-slate-300">Role</div>
                </th>
                <th className="px-4 py-2.5">
                  <div className="font-bold font-devanagari">जर्सी नाव / क्र.</div>
                  <div className="text-[10px] font-medium text-slate-300">Jersey</div>
                </th>
                <th className="px-4 py-2.5">
                  <div className="font-bold font-devanagari">साईज (जर्सी/पँट)</div>
                  <div className="text-[10px] font-medium text-slate-300">Kit Size</div>
                </th>
                <th className="px-4 py-2.5">
                  <div className="font-bold font-devanagari">उपलब्धता</div>
                  <div className="text-[10px] font-medium text-slate-300">Availability</div>
                </th>
                <th className="px-4 py-2.5 text-center">
                  <div className="font-bold font-devanagari">स्थिती</div>
                  <div className="text-[10px] font-medium text-slate-300">Status</div>
                </th>
                <th className="px-4 py-2.5 text-center">
                  <div className="font-bold font-devanagari">कारवाई</div>
                  <div className="text-[10px] font-medium text-slate-300">Actions</div>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {loadingTable ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#0F274A] mx-auto" />
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-4 py-10 text-center text-slate-400 text-sm">
                    कोणतीही खेळाडू नोंदणी आढळली नाही. (No player registrations yet.)
                  </td>
                </tr>
              ) : (
                items.map((reg) => {
                  const jerseySizeText =
                    reg.jersey_size === 'other' && reg.jersey_size_other
                      ? `Other(${reg.jersey_size_other})`
                      : reg.jersey_size;
                  return (
                    <tr key={reg.id} className="hover:bg-blue-50/35 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Link
                          to={`/admin/registrations/${reg.id}`}
                          className="font-extrabold text-blue-700 hover:underline"
                        >
                          {reg.registration_no}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-bold text-slate-900 font-devanagari">
                        {reg.player_name}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-slate-700">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 inline-flex items-center justify-center">
                            <Phone className="w-3 h-3" />
                          </span>
                          <span className="font-medium">{reg.mobile}</span>
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-bold text-navy-800 font-devanagari">
                        {formatPlayerRoleShort(reg.player_role)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                          <Shirt className="w-3.5 h-3.5 text-amber-600" />
                          {reg.jersey_name} (#{reg.jersey_number})
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-slate-700">
                        {jerseySizeText} / {reg.track_pant_size}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-xs font-semibold text-slate-700 font-devanagari">
                        {formatAvailabilityMarathi(reg.availability)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge status={reg.status} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <Link
                            to={`/admin/registrations/${reg.id}`}
                            title="View Details & Form PDF"
                            className="p-1.5 rounded-lg text-slate-600 hover:text-blue-700 hover:bg-blue-50 transition"
                          >
                            <Eye className="w-4 h-4" />
                          </Link>
                          <a
                            href={getAdminDocumentUrl(reg.id, 'pdf', true)}
                            title="Download PDF"
                            className="p-1.5 rounded-lg text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 transition"
                          >
                            <Download className="w-4 h-4" />
                          </a>
                          <Link
                            to={`/admin/registrations/${reg.id}?edit=1`}
                            title="Edit Player"
                            className="p-1.5 rounded-lg text-slate-600 hover:text-amber-700 hover:bg-amber-50 transition"
                          >
                            <Pencil className="w-4 h-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDelete(reg)}
                            title="Delete"
                            className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition"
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

        {/* Footer Pagination */}
        <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
          <span className="font-devanagari">
            एकूण <strong>{totalRecords}</strong> नोंदणी पैकी <strong>{showingFrom}</strong> ते{' '}
            <strong>{showingTo}</strong> दाखवित आहे
          </span>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="w-7 h-7 rounded-md border border-slate-300 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`w-7 h-7 rounded-md text-xs font-extrabold transition ${
                  num === page
                    ? 'bg-amber-400 text-[#071836] shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {num}
              </button>
            ))}

            {totalPages > 5 && (
              <>
                <span className="px-1 text-slate-400">...</span>
                <button
                  type="button"
                  onClick={() => setPage(totalPages)}
                  className={`w-7 h-7 rounded-md text-xs font-extrabold ${
                    page === totalPages
                      ? 'bg-amber-400 text-[#071836]'
                      : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  {totalPages}
                </button>
              </>
            )}

            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="w-7 h-7 rounded-md border border-slate-300 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
