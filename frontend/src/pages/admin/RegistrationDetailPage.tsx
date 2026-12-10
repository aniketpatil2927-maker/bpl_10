import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Edit3,
  FileText,
  Image as ImageIcon,
  Loader2,
  Printer,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { StatusBadge } from '../../components/StatusBadge';
import {
  deleteAdminRegistration,
  fetchAdminRegistrationById,
  fetchAdminTeams,
  getAdminDocumentUrl,
  updateAdminRegistration,
} from '../../services/api';
import { AdminRegistration, RegistrationStatus, Team } from '../../types';
import { formatDateTime, formatGenderMarathi } from '../../utils/formatters';

export const RegistrationDetailPage: React.FC = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [reg, setReg] = useState<AdminRegistration | null>(null);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [docMode, setDocMode] = useState<'png' | 'pdf' | 'html'>('png');
  const [cacheBust, setCacheBust] = useState(Date.now());
  const [editing, setEditing] = useState(searchParams.get('edit') === '1');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Edit form fields
  const [ownerName, setOwnerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [gender, setGender] = useState<'male'>('male');
  const [teamId, setTeamId] = useState(1);
  const [coOwnerName, setCoOwnerName] = useState('');
  const [feedback, setFeedback] = useState('');
  const [status, setStatus] = useState<RegistrationStatus>('pending');
  const [finalBidAmount, setFinalBidAmount] = useState('');
  const [paymentReceived, setPaymentReceived] = useState(false);
  const [officeNotes, setOfficeNotes] = useState('');

  const populateForm = (data: AdminRegistration) => {
    setOwnerName(data.owner_name);
    setMobile(data.mobile.replace(/^\+91/, ''));
    setGender('male');
    setTeamId(data.team_id);
    setCoOwnerName(data.co_owner_name || '');
    setFeedback(data.feedback || '');
    setStatus(data.status);
    setFinalBidAmount(
      data.final_bid_amount !== null && data.final_bid_amount !== undefined
        ? String(data.final_bid_amount)
        : ''
    );
    setPaymentReceived(data.payment_received);
    setOfficeNotes(data.office_notes || '');
  };

  useEffect(() => {
    if (!id) return;
    Promise.all([fetchAdminRegistrationById(Number(id)), fetchAdminTeams()])
      .then(([regData, teamsData]) => {
        setReg(regData);
        setTeams(teamsData);
        populateForm(regData);
      })
      .finally(() => setLoading(false));
  }, [id]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reg) return;
    setSaving(true);
    setErrorMsg(null);
    setSaveMessage(null);
    try {
      const updated = await updateAdminRegistration(reg.id, {
        owner_name: ownerName.trim(),
        mobile: mobile.trim(),
        gender,
        team_id: Number(teamId),
        co_owner_name: coOwnerName.trim() || null,
        feedback: feedback.trim() || null,
        status,
        final_bid_amount: finalBidAmount ? Number(finalBidAmount) : null,
        payment_received: paymentReceived,
        office_notes: officeNotes.trim() || null,
      });
      setReg(updated);
      populateForm(updated);
      setEditing(false);
      setCacheBust(Date.now());
      setSaveMessage('Registration updated and official PDF/PNG documents regenerated.');
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setErrorMsg(axiosErr?.response?.data?.message || 'Failed to update registration.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!reg) return;
    if (!window.confirm(`Delete ${reg.registration_no}? This cannot be undone.`)) return;
    await deleteAdminRegistration(reg.id);
    navigate('/admin/registrations', { replace: true });
  };

  const handlePrint = () => {
    if (!reg) return;
    const url = getAdminDocumentUrl(reg.id, 'pdf', false);
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (win) win.addEventListener('load', () => win.print());
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-navy-800" />
      </div>
    );
  }

  if (!reg) {
    return <div className="p-8 text-center text-slate-500">Registration not found.</div>;
  }

  const pngUrl = `${getAdminDocumentUrl(reg.id, 'png', false)}&v=${cacheBust}`;
  const pdfUrl = `${getAdminDocumentUrl(reg.id, 'pdf', false)}&v=${cacheBust}`;
  const htmlUrl = `${getAdminDocumentUrl(reg.id, 'html', false)}&v=${cacheBust}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/admin/registrations')}
            className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl font-extrabold text-navy-900">{reg.registration_no}</h1>
              <StatusBadge status={reg.status} />
            </div>
            <p className="text-xs text-slate-500">Submitted {formatDateTime(reg.submitted_at)}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={getAdminDocumentUrl(reg.id, 'pdf', true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-800 text-white text-xs sm:text-sm font-bold hover:bg-navy-700"
          >
            <Download className="w-4 h-4 text-gold-400" /> Download PDF
          </a>
          <a
            href={getAdminDocumentUrl(reg.id, 'png', true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs sm:text-sm font-bold hover:bg-slate-50"
          >
            <ImageIcon className="w-4 h-4 text-navy-700" /> Download PNG
          </a>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-500 text-navy-950 text-xs sm:text-sm font-bold hover:bg-gold-400"
          >
            <Printer className="w-4 h-4" /> Print
          </button>
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs sm:text-sm font-bold hover:bg-amber-100"
          >
            {editing ? <X className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
            {editing ? 'Cancel Edit' : 'Edit'}
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-bold hover:bg-rose-100"
          >
            <Trash2 className="w-4 h-4" /> Delete
          </button>
        </div>
      </div>

      {saveMessage && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl px-4 py-3 text-sm font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {errorMsg && (
        <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-3 text-sm font-semibold">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Details / Edit Panel */}
        <div className="xl:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm h-fit">
          {editing ? (
            <form onSubmit={handleSave} className="space-y-4">
              <h2 className="text-base font-bold text-navy-900 border-b border-slate-100 pb-2">
                Edit Registration & Office Details
              </h2>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Owner Name</label>
                <input
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Mobile (10 digits)
                  </label>
                  <input
                    type="text"
                    required
                    value={mobile}
                    onChange={(e) => setMobile(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as 'male')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="male">पुरुष (Male)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Team</label>
                  <select
                    value={teamId}
                    onChange={(e) => setTeamId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {teams.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name_marathi}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as RegistrationStatus)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="pending">Pending</option>
                    <option value="approved">Approved</option>
                    <option value="rejected">Rejected</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Co-owner / Authorized Player
                </label>
                <input
                  type="text"
                  value={coOwnerName}
                  onChange={(e) => setCoOwnerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Feedback</label>
                <textarea
                  rows={2}
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Final Bid Amount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={finalBidAmount}
                    onChange={(e) => setFinalBidAmount(e.target.value)}
                    placeholder="e.g. 50000"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={paymentReceived}
                      onChange={(e) => setPaymentReceived(e.target.checked)}
                      className="w-4 h-4 rounded"
                    />
                    Payment Received
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Office Notes (Internal)
                </label>
                <input
                  type="text"
                  value={officeNotes}
                  onChange={(e) => setOfficeNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 rounded-xl bg-navy-800 text-white font-bold text-sm hover:bg-navy-700 flex items-center justify-center gap-2"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving & Regenerating Document...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-gold-400" />
                    <span>Save & Regenerate PDF/PNG</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <h2 className="text-base font-bold text-navy-900 border-b border-slate-100 pb-2">
                Owner & Registration Summary
              </h2>
              <dl className="divide-y divide-slate-100 text-sm">
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Registration No.</dt>
                  <dd className="font-bold text-navy-900">{reg.registration_no}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Owner Name</dt>
                  <dd className="font-bold text-slate-900 text-right">{reg.owner_name}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Mobile</dt>
                  <dd className="font-semibold text-slate-800">{reg.mobile}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Gender</dt>
                  <dd className="font-semibold text-slate-800">
                    {formatGenderMarathi(reg.gender)}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Selected Team</dt>
                  <dd className="font-bold text-navy-800 font-devanagari">{reg.team_name}</dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Co-owner</dt>
                  <dd className="text-slate-800 text-right">{reg.co_owner_name || '—'}</dd>
                </div>
                <div className="py-2.5">
                  <dt className="text-slate-500 mb-1">Feedback / Remarks</dt>
                  <dd className="text-slate-800 bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                    {reg.feedback || '—'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Final Bid Amount</dt>
                  <dd className="font-bold text-slate-900">
                    {reg.final_bid_amount !== null
                      ? `₹ ${Number(reg.final_bid_amount).toLocaleString('en-IN')}`
                      : '—'}
                  </dd>
                </div>
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-slate-500">Payment Received</dt>
                  <dd className="font-semibold">{reg.payment_received ? 'Yes' : 'No'}</dd>
                </div>
                {reg.office_notes && (
                  <div className="py-2.5">
                    <dt className="text-slate-500 mb-1">Office Notes</dt>
                    <dd className="text-slate-800">{reg.office_notes}</dd>
                  </div>
                )}
              </dl>
            </div>
          )}
        </div>

        {/* Large Document Preview */}
        <div className="xl:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="px-5 py-3.5 bg-navy-800 text-white flex flex-wrap items-center justify-between gap-2 border-b-2 border-gold-500">
            <span className="font-bold text-sm text-gold-300">
              Generated Official BPL Season 10 Document
            </span>
            <div className="flex items-center gap-2">
              <div className="inline-flex rounded-lg bg-navy-900 p-0.5 border border-navy-600">
                <button
                  type="button"
                  onClick={() => setDocMode('png')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                    docMode === 'png' ? 'bg-gold-500 text-navy-950' : 'text-slate-300'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" /> PNG Preview
                </button>
                <button
                  type="button"
                  onClick={() => setDocMode('pdf')}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold ${
                    docMode === 'pdf' ? 'bg-gold-500 text-navy-950' : 'text-slate-300'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" /> PDF View
                </button>
              </div>
              <a
                href={getAdminDocumentUrl(reg.id, docMode, false, true)}
                onClick={(e) => {
                  e.preventDefault();
                  fetch(getAdminDocumentUrl(reg.id, 'png', false, true)).then(() =>
                    setCacheBust(Date.now())
                  );
                }}
                title="Regenerate Document"
                className="p-1.5 rounded-lg bg-navy-700 hover:bg-navy-600 text-gold-300"
              >
                <RefreshCw className="w-4 h-4" />
              </a>
            </div>
          </div>
          <div className="p-4 bg-slate-100 flex justify-center">
            {docMode === 'png' ? (
              <img
                src={pngUrl}
                alt={`BPL Document ${reg.registration_no}`}
                onError={() => setDocMode('html')}
                className="max-w-full h-auto rounded-lg shadow-md border border-slate-300 bg-white"
              />
            ) : docMode === 'html' ? (
              <iframe
                src={htmlUrl}
                title={`BPL Document ${reg.registration_no}`}
                className="w-full min-h-[780px] rounded-lg border border-slate-300 bg-white"
              />
            ) : (
              <iframe
                src={pdfUrl}
                title={`BPL Document ${reg.registration_no}`}
                className="w-full min-h-[780px] rounded-lg border border-slate-300 bg-white"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
