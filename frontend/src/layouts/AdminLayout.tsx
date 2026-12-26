import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Calendar,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  FileText,
  Gavel,
  Home,
  LogOut,
  Menu,
  Settings,
  Users,
  X,
} from 'lucide-react';
import { clearAdminSession, getStoredAdminUser } from '../services/api';
import { BatsmanSilhouette, BplCrestLogo } from '../utils/teamLogos';

const navItems = [
  { to: '/admin/dashboard', label: 'डॅशबोर्ड / Dashboard', icon: Home, hasChevron: false },
  { to: '/admin/registrations', label: 'नोंदणी (Registrations)', icon: ClipboardList, hasChevron: true },
  { to: '/admin/teams', label: 'संघ (Teams)', icon: Users, hasChevron: true },
  { to: '/admin/documents', label: 'दस्तऐवज (Documents)', icon: FileText, hasChevron: true },
  { to: '/admin/reports', label: 'अहवाल (Reports)', icon: BarChart3, hasChevron: true },
  { to: '/admin/settings', label: 'सेटिंग्ज (Settings)', icon: Settings, hasChevron: true },
];

const auctionNavItems = [
  { to: '/admin/auction', label: 'Auction Dashboard', end: true },
  { to: '/admin/auction/setup', label: 'Auction Setup' },
  { to: '/admin/auction/icon-players', label: 'Icon Player Selection' },
  { to: '/admin/auction/icon-live', label: 'Live Auction' },
  { to: '/admin/auction/pool', label: 'Auction Pool' },
  { to: '/admin/auction/sold', label: 'Sold Players' },
  { to: '/admin/auction/unsold', label: 'Unsold Players' },
  { to: '/admin/auction/bid-history', label: 'Bid History' },
  { to: '/admin/auction/team-squads', label: 'Team Squads' },
  { to: '/admin/auction/reports', label: 'Auction Reports' },
];

export const AdminLayout: React.FC = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [auctionOpen, setAuctionOpen] = useState(true);
  const navigate = useNavigate();
  const adminUser = getStoredAdminUser();

  const handleLogout = () => {
    clearAdminSession();
    navigate('/admin/login', { replace: true });
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="relative flex flex-col h-full bg-gradient-to-b from-[#071836] via-[#0B2249] to-[#05122B] text-white overflow-hidden">
      {/* Subtle Stadium Glow */}
      <div className="pointer-events-none absolute -top-16 -left-16 w-48 h-48 rounded-full bg-blue-500/15 blur-2xl" />

      {/* Brand Crest */}
      <div className="relative shrink-0 px-4 pt-5 pb-4 text-center border-b border-white/10">
        {isMobile && (
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="absolute right-3 top-3 p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        )}
        <BplCrestLogo className="w-20 h-20 mx-auto drop-shadow-[0_6px_16px_rgba(245,158,11,0.35)]" />
        <h2 className="mt-2 text-base font-extrabold tracking-tight text-white font-devanagari">
          बेलवाडी प्रीमियर लीग
        </h2>
        <p className="text-xs font-bold text-amber-300 tracking-wide mt-0.5">BPL - Season 10</p>
        <div className="mt-2 inline-block px-3 py-0.5 rounded-full bg-gradient-to-r from-amber-500/25 via-amber-400/30 to-amber-500/25 border border-amber-400/50 text-[10px] font-extrabold tracking-wider text-amber-300 uppercase">
          10th ANNIVERSARY EDITION
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="relative flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-1.5 z-10">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `group flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-[13px] font-bold transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 text-[#071836] shadow-[0_4px_14px_rgba(245,158,11,0.35)]'
                    : 'text-slate-200 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-[#071836]' : 'text-amber-300/90 group-hover:text-amber-300'
                      }`}
                    />
                    <span className="truncate font-devanagari">{item.label}</span>
                  </span>
                  {item.hasChevron && (
                    <ChevronRight
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isActive ? 'text-[#071836]' : 'text-slate-400 group-hover:text-white'
                      }`}
                    />
                  )}
                </>
              )}
            </NavLink>
          );
        })}

        <div className="pt-2">
          <button
            type="button"
            onClick={() => setAuctionOpen((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-[13px] font-bold text-amber-300 bg-white/5 hover:bg-white/10 transition-all"
          >
            <span className="flex items-center gap-2.5">
              <Gavel className="w-4 h-4 shrink-0 text-amber-400" />
              <span className="font-devanagari">लिलाव (Auction)</span>
            </span>
            {auctionOpen ? (
              <ChevronDown className="w-4 h-4 text-amber-300" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {auctionOpen && (
            <div className="mt-1 ml-3 pl-3 border-l border-amber-400/25 space-y-1">
              {auctionNavItems.map((sub) => (
                <NavLink
                  key={sub.to}
                  to={sub.to}
                  end={sub.end}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) =>
                    `block px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-amber-400 text-[#071836] font-bold'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  {sub.label}
                </NavLink>
              ))}
            </div>
          )}
        </div>

        <div className="pt-3 mt-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-[13px] font-bold text-slate-200 hover:bg-rose-500/15 hover:text-rose-200 transition font-devanagari"
          >
            <LogOut className="w-4 h-4 text-amber-400" />
            <span>बाहेर पडणे / Logout</span>
          </button>
        </div>
      </nav>

      {/* Bottom Stadium & Golden Batsman Artwork */}
      <div className="relative h-24 shrink-0 pointer-events-none select-none overflow-hidden mt-auto">
        {/* Floodlight glow */}
        <div className="absolute -bottom-6 left-4 w-28 h-28 rounded-full bg-amber-400/20 blur-2xl" />
        <div className="absolute bottom-2 left-2 w-24 h-24 rounded-full bg-sky-400/10 blur-xl" />
        <svg
          viewBox="0 0 240 140"
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Stadium Light Tower */}
          <g opacity="0.45">
            <rect x="24" y="28" width="22" height="10" rx="2" fill="#93C5FD" />
            <line x1="35" y1="38" x2="35" y2="115" stroke="#64748B" strokeWidth="2" />
            <polygon points="24,38 46,38 72,115 0,115" fill="#FEF08A" opacity="0.08" />
          </g>
          {/* Gold sweeping ribbon */}
          <path
            d="M0 118 Q 115 88 240 40 L240 62 Q 125 108 0 132 Z"
            fill="url(#sideGoldWave)"
            opacity="0.88"
          />
          <path
            d="M0 128 Q 130 98 240 58 L240 140 L0 140 Z"
            fill="#040D1E"
            opacity="0.85"
          />
          <defs>
            <linearGradient id="sideGoldWave" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#B45309" />
              <stop offset="50%" stopColor="#FBBF24" />
              <stop offset="100%" stopColor="#FEF08A" />
            </linearGradient>
          </defs>
        </svg>
        <div className="absolute bottom-3 left-10">
          <BatsmanSilhouette className="w-20 h-20 opacity-95 drop-shadow-[0_4px_12px_rgba(251,191,36,0.45)]" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#EEF3F9]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block lg:w-[244px] shrink-0 shadow-xl z-30">
        <div className="sticky top-0 h-screen">{renderSidebarContent(false)}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/65 backdrop-blur-xs"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] z-10 shadow-2xl h-full">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Stadium Banner Header */}
        <header className="relative bg-gradient-to-r from-[#081A3A] via-[#102B5C] to-[#0A1D42] text-white border-b-[3px] border-amber-400 shadow-md overflow-hidden">
          {/* Decorative stadium spotlights & golden swoosh */}
          <svg
            viewBox="0 0 1200 96"
            className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
            preserveAspectRatio="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="720" cy="14" r="70" fill="#60A5FA" opacity="0.25" />
            <circle cx="880" cy="18" r="55" fill="#FDE047" opacity="0.18" />
            <path
              d="M0 84 Q 420 50 780 78 T 1200 44 L1200 96 L0 96 Z"
              fill="#F59E0B"
              opacity="0.28"
            />
            <path
              d="M120 90 Q 520 62 960 84 L1200 64"
              stroke="#FDE047"
              strokeWidth="2"
              fill="none"
              opacity="0.65"
            />
          </svg>

          <div className="relative px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-amber-300 hover:bg-white/10"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>

              <BatsmanSilhouette className="hidden sm:block w-11 h-11 shrink-0 drop-shadow" />

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-lg sm:text-2xl font-black tracking-tight text-white">
                    BPL SEASON 10
                  </h1>
                  <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-amber-300 to-amber-500 text-[#071836] text-xs sm:text-sm font-extrabold shadow-sm">
                    Admin Panel
                  </span>
                </div>
                <p className="text-[11px] sm:text-xs text-amber-200/95 font-devanagari truncate mt-0.5">
                  खेळाडू नोंदणी व्यवस्थापन प्रणाली
                  <span className="hidden md:inline text-slate-300 ml-2 font-sans">
                    • Player Registration Management System
                  </span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              <div className="hidden md:flex items-center gap-2.5 pr-4 border-r border-white/15">
                <div className="p-2 rounded-lg bg-white/10 border border-white/15 text-amber-300">
                  <Calendar className="w-4 h-4" />
                </div>
                <div className="text-right leading-tight">
                  <p className="text-xs font-bold text-white">Season 10</p>
                  <p className="text-[11px] text-amber-200 font-devanagari">२८ फेब्रुवारी २०२७</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-[#071836] flex items-center justify-center font-black text-sm shadow ring-2 ring-amber-200/40">
                  {(adminUser?.name || 'A').charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:block leading-tight">
                  <p className="text-xs font-bold text-white flex items-center gap-1">
                    {adminUser?.name?.split(' ')[0] || 'Admin'}
                    <ChevronDown className="w-3.5 h-3.5 text-slate-300" />
                  </p>
                  <p className="text-[11px] text-slate-300">
                    {adminUser?.role === 'super_admin' ? 'Super Administrator' : 'Administrator'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-5 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
