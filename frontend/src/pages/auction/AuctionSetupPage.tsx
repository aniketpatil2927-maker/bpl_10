import React, { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, KeyRound, Save, Settings } from 'lucide-react';
import {
  getAuctionSnapshot,
  listTeamOwners,
  saveAuctionSetup,
  upsertTeamOwner,
} from '../../services/auctionApi';
import { getTeams } from '../../services/api';
import { Team } from '../../types';
import { AuctionCategoryConfig, TeamOwnerAccount } from '../../types/auction';

const DEFAULT_CATEGORIES: AuctionCategoryConfig[] = [
  { key: 'batsman', label: 'Batsmen', order: 1, basePrice: 5000 },
  { key: 'all_rounder', label: 'All-Rounders', order: 2, basePrice: 7000 },
  { key: 'bowler', label: 'Bowlers', order: 3, basePrice: 5000 },
  { key: 'wk', label: 'Wicket Keepers', order: 4, basePrice: 5000 },
];

export const AuctionSetupPage: React.FC = () => {
  const [auctionName, setAuctionName] = useState('BPL Season 10 Player Auction');
  const [auctionDate, setAuctionDate] = useState('2027-02-20');
  const [initialPurse, setInitialPurse] = useState(200000);
  const [maxSquadSize, setMaxSquadSize] = useState(15);
  const [minSquadSize, setMinSquadSize] = useState(11);
  const [iconPlayerCount, setIconPlayerCount] = useState(10);
  const [bidIncrement, setBidIncrement] = useState(1000);
  const [timerSeconds, setTimerSeconds] = useState(15);
  const [allowUnsoldRound, setAllowUnsoldRound] = useState(true);
  const [autoSell, setAutoSell] = useState(false);
  const [categories, setCategories] = useState<AuctionCategoryConfig[]>(DEFAULT_CATEGORIES);

  const [teams, setTeams] = useState<Team[]>([]);
  const [owners, setOwners] = useState<TeamOwnerAccount[]>([]);
  const [ownerTeamId, setOwnerTeamId] = useState<number>(0);
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');

  const [saving, setSaving] = useState(false);
  const [savingOwner, setSavingOwner] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [snap, teamList, ownerList] = await Promise.all([
          getAuctionSnapshot(),
          getTeams(),
          listTeamOwners(),
        ]);
        setTeams(teamList);
        if (teamList.length > 0) setOwnerTeamId(teamList[0].id);
        setOwners(ownerList);

        if (snap.session) {
          setAuctionName(snap.session.auction_name);
          setAuctionDate(snap.session.auction_date || '');
          setInitialPurse(snap.session.initial_purse);
          setMaxSquadSize(snap.session.max_squad_size);
          setMinSquadSize(snap.session.min_squad_size);
          setIconPlayerCount(snap.session.icon_player_count);
          setBidIncrement(snap.session.bid_increment);
          setTimerSeconds(snap.session.timer_seconds);
          setAllowUnsoldRound(snap.session.allow_unsold_round);
          setAutoSell(snap.session.auto_sell);
          if (snap.session.categories && snap.session.categories.length > 0) {
            setCategories([...snap.session.categories].sort((a, b) => a.order - b.order));
          }
        }
      } catch (err) {
        console.error(err);
      }
    })();
  }, []);

  const moveCategory = (index: number, delta: -1 | 1) => {
    const next = [...categories];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setCategories(next.map((c, idx) => ({ ...c, order: idx + 1 })));
  };

  const handleSaveSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      await saveAuctionSetup({
        season_id: 10,
        auction_name: auctionName,
        auction_date: auctionDate || null,
        initial_purse: Number(initialPurse),
        max_squad_size: Number(maxSquadSize),
        min_squad_size: Number(minSquadSize),
        icon_player_count: Number(iconPlayerCount),
        bid_increment: Number(bidIncrement),
        timer_seconds: Number(timerSeconds),
        allow_unsold_round: allowUnsoldRound,
        auto_sell: autoSell,
        categories,
      });
      setMessage('Auction setup & team purses saved to MySQL successfully.');
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to save auction setup.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingOwner(true);
    setMessage(null);
    setError(null);
    try {
      await upsertTeamOwner({
        team_id: ownerTeamId,
        name: ownerName,
        email: ownerEmail,
        password: ownerPassword,
      });
      const updated = await listTeamOwners();
      setOwners(updated);
      setOwnerName('');
      setOwnerEmail('');
      setOwnerPassword('');
      setMessage('Team Owner login credentials saved.');
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Failed to save team owner account.'
      );
    } finally {
      setSavingOwner(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            BPL Season 10 – Auction Setup
          </h1>
          <p className="text-sm text-slate-600">
            Configure team purse, squad limits, Icon player count (8–10), round order, and timer.
          </p>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
          {error}
        </div>
      )}

      <form
        onSubmit={handleSaveSetup}
        className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Auction Name
            </label>
            <input
              type="text"
              required
              value={auctionName}
              onChange={(e) => setAuctionName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Auction Date
            </label>
            <input
              type="date"
              value={auctionDate}
              onChange={(e) => setAuctionDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Initial Team Purse (₹)
            </label>
            <input
              type="number"
              min={10000}
              step={5000}
              required
              value={initialPurse}
              onChange={(e) => setInitialPurse(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Min Squad Size
            </label>
            <input
              type="number"
              min={1}
              max={25}
              required
              value={minSquadSize}
              onChange={(e) => setMinSquadSize(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Max Squad Size
            </label>
            <input
              type="number"
              min={1}
              max={30}
              required
              value={maxSquadSize}
              onChange={(e) => setMaxSquadSize(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Icon Player Count (8–10)
            </label>
            <select
              value={iconPlayerCount}
              onChange={(e) => setIconPlayerCount(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value={8}>8 Icon Players</option>
              <option value={9}>9 Icon Players</option>
              <option value={10}>10 Icon Players (Default)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Default Bid Increment (₹)
            </label>
            <input
              type="number"
              min={100}
              step={500}
              required
              value={bidIncrement}
              onChange={(e) => setBidIncrement(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold uppercase text-slate-600">
              Bidding Timer Duration
            </label>
            <select
              value={timerSeconds}
              onChange={(e) => setTimerSeconds(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value={10}>10 seconds</option>
              <option value={15}>15 seconds (Default)</option>
              <option value={20}>20 seconds</option>
              <option value={30}>30 seconds</option>
            </select>
          </div>

          <div className="flex flex-col justify-center gap-2 pt-2">
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={allowUnsoldRound}
                onChange={(e) => setAllowUnsoldRound(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Allow Unsold Player Round
            </label>
            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={autoSell}
                onChange={(e) => setAutoSell(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600"
              />
              Auto-Sell when timer expires (optional)
            </label>
          </div>
        </div>

        {/* Categories & Main Auction Order */}
        <div className="border-t border-slate-200 pt-5">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold uppercase text-slate-700">
            <Settings className="h-4 w-4 text-indigo-600" />
            Main Auction Category Order & Base Prices
          </h3>
          <div className="space-y-2">
            {categories.map((cat, idx) => (
              <div
                key={cat.key}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs font-bold text-amber-400">
                    ROUND {idx + 1}
                  </span>
                  <span className="font-bold text-slate-900">{cat.label}</span>
                  <span className="text-xs text-slate-500">({cat.key})</span>
                </div>

                <div className="flex items-center gap-3">
                  <label className="text-xs font-semibold text-slate-600">
                    Base Price ₹
                    <input
                      type="number"
                      min={500}
                      step={500}
                      value={cat.basePrice}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setCategories((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, basePrice: val } : item))
                        );
                      }}
                      className="ml-2 w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm font-bold text-slate-900"
                    />
                  </label>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveCategory(idx, -1)}
                    className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === categories.length - 1}
                    onClick={() => moveCategory(idx, 1)}
                    className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#0f172a] px-6 py-3 text-sm font-extrabold text-amber-400 hover:bg-slate-800 disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving Setup...' : 'Save Auction Setup'}
          </button>
        </div>
      </form>

      {/* Team Owner Live Bidding Accounts */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <KeyRound className="h-5 w-5 text-indigo-600" />
          Team Owner Bidding Logins (`/team/login` → `/team/auction`)
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Create or update Team Owner accounts so each franchise can place live bids from their own
          device.
        </p>

        <form onSubmit={handleSaveOwner} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-5">
          <select
            value={ownerTeamId}
            onChange={(e) => setOwnerTeamId(Number(e.target.value))}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          >
            {teams.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name_marathi}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Owner Name"
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="email"
            required
            placeholder="owner@team.com"
            value={ownerEmail}
            onChange={(e) => setOwnerEmail(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            type="password"
            required
            minLength={6}
            placeholder="Password (min 6 chars)"
            value={ownerPassword}
            onChange={(e) => setOwnerPassword(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={savingOwner}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
          >
            {savingOwner ? 'Saving...' : 'Save Team Login'}
          </button>
        </form>

        {owners.length > 0 && (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                  <th className="py-2">Team</th>
                  <th className="py-2">Owner Name</th>
                  <th className="py-2">Login Email</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {owners.map((o) => (
                  <tr key={o.id} className="border-b border-slate-100">
                    <td className="py-2 font-semibold text-slate-900">{o.team_name_marathi}</td>
                    <td className="py-2 text-slate-700">{o.name}</td>
                    <td className="py-2 font-mono text-xs text-slate-600">{o.email}</td>
                    <td className="py-2">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        {o.status}
                      </span>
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
