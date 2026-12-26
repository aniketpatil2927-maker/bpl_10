import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Lock, Loader2, Mail, ShieldCheck } from 'lucide-react';
import { loginAdminApi, setStoredAdminSession, setStoredTeamSession } from '../../services/api';
import { BplCrestLogo } from '../../utils/teamLogos';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const data = await loginAdminApi({ email, password, rememberMe });
      if (data.admin.role === 'team_owner') {
        setStoredTeamSession(data.token, data.admin, rememberMe);
        navigate('/team/auction', { replace: true });
      } else {
        setStoredAdminSession(data.token, data.admin, rememberMe);
        navigate('/admin/dashboard', { replace: true });
      }
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr?.response?.data?.message || 'Invalid credentials or server error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden border border-gold-500/30">
        <div className="bg-navy-900 px-6 py-7 text-center border-b-4 border-gold-500">
          <BplCrestLogo className="w-16 h-16 mx-auto drop-shadow-lg" />
          <h1 className="text-xl font-extrabold text-white mt-3 tracking-wide">BPL SEASON 10</h1>
          <p className="text-xs font-semibold text-gold-300 uppercase tracking-widest mt-1">
            Authorized Admin Portal
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-5">
          {error && (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="email" className="block text-sm font-bold text-slate-700 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@bplseason10.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-navy-700 focus:ring-2 focus:ring-navy-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-bold text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:border-navy-700 focus:ring-2 focus:ring-navy-100"
              />
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 rounded border-slate-300 text-navy-800 focus:ring-navy-700"
            />
            <span>Remember me for 7 days</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 px-5 rounded-xl bg-navy-800 text-white font-bold text-sm hover:bg-navy-700 transition flex items-center justify-center gap-2 shadow-md disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4 text-gold-400" />
                <span>Login to Admin Panel</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
