import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Lock, Mail } from 'lucide-react';
import { OFFICIAL_ICON_TEAM_CARDS } from '../../components/auction/IconTeamCardsGrid';
import { adminLogin, setStoredTeamSession } from '../../services/api';
import { BplCrestLogo } from '../../utils/teamLogos';

export const TEAM_LOGIN_ACCOUNTS = [
  { teamCode: 'raigad-ranveer', email: 'raigad@bplseason10.com', defaultPassword: 'Team@BPL10' },
  { teamCode: 'pratapgad-hillrose', email: 'panhala@bplseason10.com', defaultPassword: 'Team@BPL10' },
  { teamCode: 'shivneri-yoddha', email: 'shivneri@bplseason10.com', defaultPassword: 'Team@BPL10' },
  { teamCode: 'sinhgad-rakshak', email: 'sinhgad@bplseason10.com', defaultPassword: 'Team@BPL10' },
  { teamCode: 'pratapgad-shiledar', email: 'pratapgad@bplseason10.com', defaultPassword: 'Team@BPL10' },
  { teamCode: 'rajgad-rajrani', email: 'rajgad@bplseason10.com', defaultPassword: 'Team@BPL10' },
];

export const TeamOwnerLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSelectTeam = (selectedEmail: string) => {
    setEmail(selectedEmail);
    const matched = TEAM_LOGIN_ACCOUNTS.find((a) => a.email === selectedEmail);
    setPassword(matched ? matched.defaultPassword : '');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { token, admin } = await adminLogin({ email, password, rememberMe: true });
      if (admin.role !== 'team_owner' && admin.role !== 'admin' && admin.role !== 'super_admin') {
        setError('Unauthorized account.');
        return;
      }
      setStoredTeamSession(token, admin, true);
      navigate('/team/auction', { replace: true });
    } catch (err: unknown) {
      setError(
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
          'Invalid email or password.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070b19] flex items-center justify-center p-4 text-white">
      <div className="w-full max-w-md rounded-3xl border border-amber-400/30 bg-slate-900/95 p-6 shadow-2xl">
        <div className="text-center">
          <BplCrestLogo className="mx-auto h-16 w-16" />
          <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
            <Crown className="h-3.5 w-3.5" />
            BPL SEASON 10 • बेलवाडी प्रीमियर लीग
          </div>
          <h1 className="mt-2 text-xl font-extrabold">Team &amp; Icon Player Login</h1>
          <p className="mt-1 text-xs text-slate-400">
            Select your team to auto-fill credentials and open your mobile Live Auction screen.
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-xs font-semibold text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">
              Select Team
            </label>
            <select
              value={email}
              onChange={(e) => handleSelectTeam(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 text-sm font-semibold text-amber-300 focus:border-amber-400 focus:outline-none"
            >
              <option value="">-- Choose Your Team --</option>
              {OFFICIAL_ICON_TEAM_CARDS.map((card) => {
                const acct = TEAM_LOGIN_ACCOUNTS.find((a) => a.teamCode === card.teamCode);
                return (
                  <option key={card.teamCode} value={acct?.email || ''}>
                    {card.teamName} — {card.iconPlayerName}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="raigad@bplseason10.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-3 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-3 pl-10 pr-3 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-amber-400 py-3.5 text-sm font-extrabold text-slate-950 shadow-lg hover:bg-amber-300 active:scale-95 disabled:opacity-50"
          >
            {loading ? 'Signing In...' : 'Open Live Auction'}
          </button>
        </form>
      </div>
    </div>
  );
};
