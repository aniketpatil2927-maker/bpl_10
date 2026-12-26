import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Crown, Lock, Mail } from 'lucide-react';
import { adminLogin, setStoredAdminSession } from '../../services/api';
import { BplCrestLogo } from '../../utils/teamLogos';

export const TeamOwnerLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { token, admin } = await adminLogin({ email, password, rememberMe: true });
      if (admin.role !== 'team_owner' && admin.role !== 'admin' && admin.role !== 'super_admin') {
        setError('Unauthorized role for Team Owner Bidding Console.');
        return;
      }
      setStoredAdminSession(token, admin, true);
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
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#070d1f] via-[#141a3f] to-[#081026] p-4">
      <div className="w-full max-w-md rounded-3xl border border-amber-400/30 bg-slate-900/95 p-8 text-white shadow-2xl">
        <div className="text-center">
          <BplCrestLogo className="mx-auto h-20 w-20" />
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-extrabold uppercase tracking-wider text-amber-300">
            <Crown className="h-3.5 w-3.5" />
            BPL SEASON 10 • बेलवाडी प्रीमियर लीग
          </div>
          <h1 className="mt-3 text-2xl font-extrabold">Team Owner Auction Login</h1>
          <p className="mt-1 text-xs text-slate-400">
            Sign in with your team credentials to bid live in the BPL Season 10 Player Auction.
          </p>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2.5 text-sm text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Team Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="team@bplseason10.com"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2.5 pl-10 pr-3 text-sm text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-amber-400 py-3 text-sm font-extrabold text-slate-950 shadow-lg hover:bg-amber-300 disabled:opacity-50"
          >
            {loading ? 'Signing In...' : 'Enter Team Auction Console'}
          </button>
        </form>
      </div>
    </div>
  );
};
