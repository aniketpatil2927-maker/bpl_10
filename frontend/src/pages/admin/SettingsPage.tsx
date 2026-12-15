import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import {
  changeAdminPasswordApi,
  fetchAdminSettings,
  updateAdminSettings,
} from '../../services/api';
import { BplAdminSettings } from '../../types';

export const SettingsPage: React.FC = () => {
  const [settings, setSettings] = useState<BplAdminSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMessage, setPwdMessage] = useState<string | null>(null);
  const [pwdError, setPwdError] = useState<string | null>(null);

  useEffect(() => {
    fetchAdminSettings()
      .then(setSettings)
      .finally(() => setLoading(false));
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const updated = await updateAdminSettings(settings);
      setSettings(updated);
      setMessage('BPL Season 10 player form settings saved successfully.');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr?.response?.data?.message || 'Failed to update settings.');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwdSaving(true);
    setPwdMessage(null);
    setPwdError(null);
    try {
      await changeAdminPasswordApi({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setPwdMessage('Admin password changed successfully.');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setPwdError(axiosErr?.response?.data?.message || 'Failed to update password.');
    } finally {
      setPwdSaving(false);
    }
  };

  if (loading || !settings) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-navy-800" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">System &amp; Form Settings</h1>
        <p className="text-sm text-slate-500">
          Configure official BPL Season 10 Player Registration PDF text, rules, and instructions
        </p>
      </div>

      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-5"
      >
        {message && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-xl text-sm font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> {message}
          </div>
        )}
        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl text-sm font-semibold">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Season Title</label>
            <input
              type="text"
              value={settings.season_title}
              onChange={(e) => setSettings({ ...settings, season_title: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Form Subtitle</label>
            <input
              type="text"
              value={settings.form_subtitle}
              onChange={(e) => setSettings({ ...settings, form_subtitle: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Event Dates</label>
            <input
              type="text"
              value={settings.event_info}
              onChange={(e) => setSettings({ ...settings, event_info: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Registration Window
            </label>
            <input
              type="text"
              value={settings.registration_window}
              onChange={(e) => setSettings({ ...settings, registration_window: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Last Date of Registration (Closes after this date, IST)
            </label>
            <input
              type="date"
              value={(settings.registration_deadline || '2026-12-19').slice(0, 10)}
              onChange={(e) =>
                setSettings({
                  ...settings,
                  registration_deadline: `${e.target.value}T23:59:59+05:30`,
                })
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Fee Summary</label>
            <input
              type="text"
              value={settings.fee_summary}
              onChange={(e) => setSettings({ ...settings, fee_summary: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Declaration Text</label>
          <input
            type="text"
            value={settings.declaration_text}
            onChange={(e) => setSettings({ ...settings, declaration_text: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Kit Banner Text</label>
          <input
            type="text"
            value={settings.kit_banner}
            onChange={(e) => setSettings({ ...settings, kit_banner: e.target.value })}
            className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <label className="flex items-center gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.prevent_duplicate_mobile}
            onChange={(e) =>
              setSettings({ ...settings, prevent_duplicate_mobile: e.target.checked })
            }
            className="w-4 h-4 rounded text-navy-800"
          />
          <div>
            <p className="text-sm font-bold text-slate-800">
              Prevent Duplicate Mobile Registrations
            </p>
            <p className="text-xs text-slate-500">
              Block multiple player registrations from the same 10-digit mobile number
            </p>
          </div>
        </label>

        {/* Rules Editor */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 uppercase">
              २. नियम आणि अटी (Rules &amp; Regulations)
            </label>
            <button
              type="button"
              onClick={() =>
                setSettings({ ...settings, rules_items: [...settings.rules_items, ''] })
              }
              className="inline-flex items-center gap-1 text-xs font-bold text-navy-800 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" /> Add Rule
            </button>
          </div>
          {settings.rules_items.map((rule, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                value={rule}
                onChange={(e) => {
                  const next = [...settings.rules_items];
                  next[idx] = e.target.value;
                  setSettings({ ...settings, rules_items: next });
                }}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              {settings.rules_items.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      rules_items: settings.rules_items.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        {/* Instructions Editor */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-slate-700 uppercase">
              ३. खेळाडूंसाठी महत्त्वाच्या सूचना (Player Instructions)
            </label>
            <button
              type="button"
              onClick={() =>
                setSettings({
                  ...settings,
                  instructions_items: [...settings.instructions_items, ''],
                })
              }
              className="inline-flex items-center gap-1 text-xs font-bold text-navy-800 hover:underline"
            >
              <Plus className="w-3.5 h-3.5" /> Add Instruction
            </button>
          </div>
          {settings.instructions_items.map((inst, idx) => (
            <div key={idx} className="flex gap-2">
              <input
                type="text"
                value={inst}
                onChange={(e) => {
                  const next = [...settings.instructions_items];
                  next[idx] = e.target.value;
                  setSettings({ ...settings, instructions_items: next });
                }}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
              />
              {settings.instructions_items.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      instructions_items: settings.instructions_items.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-navy-800 text-white font-bold text-sm hover:bg-navy-700"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4 text-gold-400" />
          )}
          Save Settings
        </button>
      </form>

      {/* Change Admin Password */}
      <form
        onSubmit={handlePasswordChange}
        className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
      >
        <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-navy-700" /> Change Admin Password
        </h2>
        {pwdMessage && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-sm font-semibold">
            {pwdMessage}
          </div>
        )}
        {pwdError && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-2.5 rounded-xl text-sm font-semibold">
            {pwdError}
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            type="password"
            required
            placeholder="Current Password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
          <input
            type="password"
            required
            minLength={8}
            placeholder="New Password (min 8 chars)"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <button
          type="submit"
          disabled={pwdSaving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-sm hover:bg-slate-800"
        >
          {pwdSaving && <Loader2 className="w-4 h-4 animate-spin" />}
          Update Password
        </button>
      </form>
    </div>
  );
};
