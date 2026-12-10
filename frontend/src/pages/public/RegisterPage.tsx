import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  FileText,
  Image as ImageIcon,
  Loader2,
  Phone,
  Printer,
  ShieldCheck,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import { z } from 'zod';
import { DocumentPreviewModal } from '../../components/DocumentPreviewModal';
import { PublicLayout } from '../../layouts/PublicLayout';
import {
  fetchPublicSettings,
  fetchPublicTeams,
  getPublicDocumentUrl,
  submitRegistration,
} from '../../services/api';
import { BplPublicSettings, PublicRegistration, Team } from '../../types';
import { formatDateTime } from '../../utils/formatters';
import { TeamEmblem } from '../../utils/teamLogos';

const registrationSchema = z.object({
  owner_name: z
    .string()
    .trim()
    .min(2, 'संघ मालकाचे पूर्ण नाव किमान २ अक्षरांचे असावे.'),
  mobile: z
    .string()
    .trim()
    .refine((val) => /^[6-9]\d{9}$/.test(val.replace(/\D/g, '').slice(-10)), {
      message: 'कृपया वैध १० अंकी मोबाईल क्रमांक प्रविष्ट करा.',
    }),
  gender: z.literal('male').default('male'),
  team_id: z.number().int().positive('कृपया संघ निवडा.'),
  co_owner_name: z.string().trim().max(150).optional(),
  feedback: z.string().trim().max(1000).optional(),
  declaration_accepted: z.literal(true, {
    errorMap: () => ({ message: 'कृपया घोषणा स्वीकारा.' }),
  }),
});

export const RegisterPage: React.FC = () => {
  const [teams, setTeams] = useState<Team[]>([]);
  const [settings, setSettings] = useState<BplPublicSettings | null>(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [showRulesDrawer, setShowRulesDrawer] = useState(false);

  // Form states
  const [ownerName, setOwnerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [gender] = useState<'male'>('male');
  const [teamId, setTeamId] = useState<number | null>(null);
  const [coOwnerName, setCoOwnerName] = useState('');
  const [feedback, setFeedback] = useState('');
  const [declarationAccepted, setDeclarationAccepted] = useState(false);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Success state
  const [submittedData, setSubmittedData] = useState<{
    registration: PublicRegistration;
    documentReady: boolean;
  } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [teamsData, settingsData] = await Promise.all([
          fetchPublicTeams(),
          fetchPublicSettings(),
        ]);
        if (!active) return;
        setTeams(teamsData);
        setSettings(settingsData);
      } catch {
        if (!active) return;
        setInitError('Unable to connect to server. कृपया पुन्हा प्रयत्न करा.');
      } finally {
        if (active) setLoadingInit(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const validation = useMemo(() => {
    return registrationSchema.safeParse({
      owner_name: ownerName,
      mobile,
      gender: gender || undefined,
      team_id: teamId ?? 0,
      co_owner_name: coOwnerName,
      feedback,
      declaration_accepted: declarationAccepted,
    });
  }, [ownerName, mobile, gender, teamId, coOwnerName, feedback, declarationAccepted]);

  const fieldErrors = useMemo(() => {
    const map: Record<string, string> = {};
    if (!validation.success) {
      for (const issue of validation.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!map[key]) map[key] = issue.message;
      }
    }
    return map;
  }, [validation]);

  const canSubmit = validation.success && !submitting;

  const handleMobileChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, 10);
    setMobile(digitsOnly);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      owner_name: true,
      mobile: true,
      gender: true,
      team_id: true,
      declaration_accepted: true,
    });
    setSubmitError(null);

    if (!validation.success || !teamId || !gender) {
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitRegistration({
        owner_name: ownerName.trim(),
        mobile: mobile.trim(),
        gender,
        team_id: teamId,
        co_owner_name: coOwnerName.trim(),
        feedback: feedback.trim(),
        declaration_accepted: true,
      });
      setSubmittedData({
        registration: result.registration,
        documentReady: result.documentReady,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setSubmitError(
        axiosErr?.response?.data?.message ||
          'Registration failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrint = () => {
    if (!submittedData) return;
    const url = getPublicDocumentUrl(submittedData.registration.registration_no, 'pdf', false);
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (win) {
      win.addEventListener('load', () => win.print());
    }
  };

  const resetForNew = () => {
    setOwnerName('');
    setMobile('');
    setTeamId(null);
    setCoOwnerName('');
    setFeedback('');
    setDeclarationAccepted(false);
    setTouched({});
    setSubmitError(null);
    setSubmittedData(null);
  };

  if (loadingInit) {
    return (
      <PublicLayout>
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-sm">
          <Loader2 className="w-8 h-8 animate-spin text-navy-800 mx-auto" />
          <p className="mt-3 text-sm font-medium text-slate-600">
            नोंदणी फॉर्म लोड होत आहे...
          </p>
        </div>
      </PublicLayout>
    );
  }

  if (initError) {
    return (
      <PublicLayout>
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center">
          <AlertCircle className="w-8 h-8 text-rose-600 mx-auto" />
          <p className="mt-2 font-semibold text-rose-800">{initError}</p>
        </div>
      </PublicLayout>
    );
  }

  if (submittedData) {
    const reg = submittedData.registration;
    const pdfViewUrl = getPublicDocumentUrl(reg.registration_no, 'pdf', false);
    const pdfDownloadUrl = getPublicDocumentUrl(reg.registration_no, 'pdf', true);
    const pngViewUrl = getPublicDocumentUrl(reg.registration_no, 'png', false);
    const pngDownloadUrl = getPublicDocumentUrl(reg.registration_no, 'png', true);
    const htmlViewUrl = getPublicDocumentUrl(reg.registration_no, 'html', false);

    return (
      <PublicLayout>
        <div className="bg-white rounded-2xl border border-emerald-200 shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-emerald-700 to-emerald-600 px-6 py-6 text-white text-center">
            <CheckCircle2 className="w-12 h-12 mx-auto text-gold-300" />
            <h2 className="text-2xl font-extrabold mt-2">Registration Successful!</h2>
            <p className="text-emerald-100 text-sm mt-1 font-devanagari">
              तुमची BPL Season 10 संघ मालकी नोंदणी यशस्वीरित्या पूर्ण झाली आहे.
            </p>
          </div>

          <div className="p-5 sm:p-8 space-y-6">
            <div className="bg-navy-50 border-2 border-navy-200 rounded-2xl p-5 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-navy-700">
                Registration Number / नोंदणी क्रमांक
              </p>
              <p className="text-3xl sm:text-4xl font-black text-navy-900 tracking-wide mt-1">
                {reg.registration_no}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Submitted: {formatDateTime(reg.submitted_at)}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-xl p-4 border border-slate-200 text-sm">
              <div>
                <p className="text-xs text-slate-500">संघ मालकाचे नाव</p>
                <p className="font-bold text-slate-900">{reg.owner_name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">मोबाईल क्रमांक</p>
                <p className="font-bold text-slate-900">{reg.mobile}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">निवडलेला संघ</p>
                <p className="font-bold text-navy-800">{reg.team_name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">सह-मालक / अधिकृत खेळाडू</p>
                <p className="font-semibold text-slate-800">{reg.co_owner_name || '—'}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => setPreviewOpen(true)}
                className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-navy-800 text-white font-bold text-sm hover:bg-navy-700 transition shadow-sm"
              >
                <Eye className="w-4 h-4 text-gold-400" />
                View Registration
              </button>
              <a
                href={pdfDownloadUrl}
                className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-gold-500 text-navy-950 font-bold text-sm hover:bg-gold-400 transition shadow-sm"
              >
                <Download className="w-4 h-4" />
                Download PDF
              </a>
              <a
                href={pngDownloadUrl}
                className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-slate-100 text-slate-800 font-bold text-sm hover:bg-slate-200 transition border border-slate-300"
              >
                <ImageIcon className="w-4 h-4 text-navy-700" />
                Download Image
              </a>
              <button
                type="button"
                onClick={handlePrint}
                className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-emerald-600 text-white font-bold text-sm hover:bg-emerald-700 transition shadow-sm"
              >
                <Printer className="w-4 h-4" />
                Print
              </button>
            </div>

            <div className="pt-2 text-center">
              <button
                type="button"
                onClick={resetForNew}
                className="text-sm font-semibold text-navy-700 hover:text-navy-900 underline"
              >
                नवीन नोंदणी करा (Submit Another Registration)
              </button>
            </div>
          </div>
        </div>

        <DocumentPreviewModal
          isOpen={previewOpen}
          onClose={() => setPreviewOpen(false)}
          title={`${reg.registration_no} — ${reg.owner_name}`}
          pdfUrl={pdfViewUrl}
          pdfDownloadUrl={pdfDownloadUrl}
          pngUrl={pngViewUrl}
          pngDownloadUrl={pngDownloadUrl}
          htmlUrl={htmlViewUrl}
        />
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="space-y-6">
        {/* Intro & Registration Info Card */}
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900 font-devanagari">
                संघ मालकी नोंदणी अर्ज
              </h2>
              <p className="text-sm text-slate-600 mt-1 font-devanagari">
                कृपया खालील माहिती काळजीपूर्वक भरा.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRulesDrawer((v) => !v)}
              className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-semibold hover:bg-amber-100 transition"
            >
              <Trophy className="w-4 h-4 text-amber-600" />
              <span>नियम व बक्षीस तपशील पहा</span>
              {showRulesDrawer ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          {showRulesDrawer && settings && (
            <div className="mt-5 pt-5 border-t border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4">
                <h3 className="font-bold text-amber-900 text-sm mb-2 flex items-center gap-1.5">
                  <FileText className="w-4 h-4" />
                  नियम आणि रचना (Rules & Structure)
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 font-devanagari">
                  {settings.rules_items.map((rule, i) => (
                    <li key={i}>{rule}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-4">
                <h3 className="font-bold text-emerald-900 text-sm mb-2 flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" />
                  बक्षीस वितरण (Prize Distribution)
                </h3>
                <div className="space-y-1.5">
                  {settings.prize_items.map((p, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-xs bg-white/80 px-2.5 py-1.5 rounded-lg border border-emerald-100"
                    >
                      <span className="font-semibold text-slate-800">{p.rank}</span>
                      <span className="font-bold text-emerald-800">{p.prize}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* Registration Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {submitError && (
            <div className="bg-rose-50 border border-rose-300 rounded-2xl p-4 flex items-start gap-3 text-rose-800">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
              <div className="text-sm font-semibold">{submitError}</div>
            </div>
          )}

          {/* Owner Details */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="p-2 rounded-lg bg-navy-50 text-navy-800">
                <User className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-navy-900 text-base sm:text-lg font-devanagari">
                  १. संघ मालकाची माहिती (Owner Details)
                </h3>
              </div>
            </div>

            <div>
              <label
                htmlFor="owner_name"
                className="block text-sm font-bold text-slate-800 mb-1.5 font-devanagari"
              >
                संघ मालकाचे पूर्ण नाव <span className="text-rose-600">*</span>
              </label>
              <input
                id="owner_name"
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, owner_name: true }))}
                placeholder="उदा. राजेश पाटील"
                className={`w-full px-4 py-3.5 rounded-xl border text-base transition focus:outline-none focus:ring-2 ${
                  touched.owner_name && fieldErrors.owner_name
                    ? 'border-rose-400 focus:ring-rose-200 bg-rose-50/40'
                    : 'border-slate-300 focus:border-navy-700 focus:ring-navy-100'
                }`}
              />
              {touched.owner_name && fieldErrors.owner_name && (
                <p className="mt-1.5 text-xs font-semibold text-rose-600">
                  {fieldErrors.owner_name}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="mobile"
                  className="block text-sm font-bold text-slate-800 mb-1.5 font-devanagari"
                >
                  मोबाईल क्रमांक (Mobile / WhatsApp) <span className="text-rose-600">*</span>
                </label>
                <div className="relative flex">
                  <span className="inline-flex items-center gap-1 px-3.5 rounded-l-xl border border-r-0 border-slate-300 bg-slate-100 text-slate-700 font-bold text-sm">
                    <Phone className="w-3.5 h-3.5 text-navy-700" />
                    +91
                  </span>
                  <input
                    id="mobile"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={mobile}
                    onChange={(e) => handleMobileChange(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, mobile: true }))}
                    placeholder="९८७६५४३२१० (10 digits)"
                    className={`w-full px-4 py-3.5 rounded-r-xl border text-base transition focus:outline-none focus:ring-2 ${
                      touched.mobile && fieldErrors.mobile
                        ? 'border-rose-400 focus:ring-rose-200 bg-rose-50/40'
                        : 'border-slate-300 focus:border-navy-700 focus:ring-navy-100'
                    }`}
                  />
                </div>
                {touched.mobile && fieldErrors.mobile && (
                  <p className="mt-1.5 text-xs font-semibold text-rose-600">
                    {fieldErrors.mobile}
                  </p>
                )}
              </div>

              <div>
                <span className="block text-sm font-bold text-slate-800 mb-1.5 font-devanagari">
                  लिंग (Gender) <span className="text-rose-600">*</span>
                </span>
                <div className="flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-navy-800 bg-navy-50 text-navy-900 shadow-sm">
                  <input
                    type="radio"
                    name="gender"
                    value="male"
                    checked
                    readOnly
                    className="w-4 h-4 text-navy-800 focus:ring-navy-700"
                  />
                  <div>
                    <p className="font-bold text-sm leading-tight">पुरुष</p>
                    <p className="text-[11px] text-slate-500">Male (Default)</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Team Selection */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-gold-50 text-gold-700">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-navy-900 text-base sm:text-lg font-devanagari">
                    २. पसंतीचा संघ निवडा <span className="text-rose-600">*</span>
                  </h3>
                  <p className="text-xs text-slate-500">फक्त एकच संघ निवडा (Select one team)</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {teams.map((team) => {
                const isSelected = teamId === team.id;
                return (
                  <button
                    key={team.id}
                    type="button"
                    onClick={() => {
                      setTeamId(team.id);
                      setTouched((t) => ({ ...t, team_id: true }));
                    }}
                    className={`relative flex items-center gap-3.5 p-4 rounded-2xl border-2 text-left transition-all ${
                      isSelected
                        ? 'border-navy-800 bg-gradient-to-br from-navy-50 to-gold-50/60 shadow-md ring-2 ring-gold-400/50'
                        : 'border-slate-200 bg-white hover:border-navy-300 hover:bg-slate-50'
                    }`}
                  >
                    <TeamEmblem code={team.code} className="w-12 h-12 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-extrabold text-navy-950 text-base leading-snug font-devanagari">
                        {team.name_marathi}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">{team.name_english}</p>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        isSelected
                          ? 'border-navy-800 bg-navy-800 text-gold-300'
                          : 'border-slate-300 bg-white'
                      }`}
                    >
                      {isSelected && <span className="w-2 h-2 rounded-full bg-gold-400" />}
                    </div>
                  </button>
                );
              })}
            </div>
            {touched.team_id && fieldErrors.team_id && (
              <p className="text-xs font-semibold text-rose-600">{fieldErrors.team_id}</p>
            )}
          </section>

          {/* Additional Information */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="p-2 rounded-lg bg-slate-100 text-slate-700">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-navy-900 text-base sm:text-lg font-devanagari">
                ३. अतिरिक्त माहिती (Additional Information)
              </h3>
            </div>

            <div>
              <label
                htmlFor="co_owner_name"
                className="block text-sm font-bold text-slate-800 mb-1.5 font-devanagari"
              >
                सह-मालक / अधिकृत खेळाडूचे नाव
              </label>
              <input
                id="co_owner_name"
                type="text"
                value={coOwnerName}
                onChange={(e) => setCoOwnerName(e.target.value)}
                placeholder="ऐच्छिक (Optional)"
                className="w-full px-4 py-3.5 rounded-xl border border-slate-300 text-base focus:outline-none focus:border-navy-700 focus:ring-2 focus:ring-navy-100"
              />
            </div>

            <div>
              <label
                htmlFor="feedback"
                className="block text-sm font-bold text-slate-800 mb-1.5 font-devanagari"
              >
                मालकाच्या सूचना / अभिप्राय
              </label>
              <textarea
                id="feedback"
                rows={3}
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                placeholder="काही विशेष सूचना असल्यास येथे लिहा (Optional)"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-base focus:outline-none focus:border-navy-700 focus:ring-2 focus:ring-navy-100"
              />
            </div>
          </section>

          {/* Declaration */}
          <section className="bg-gradient-to-br from-navy-900 to-navy-800 text-white rounded-2xl p-5 sm:p-6 shadow-md border-2 border-gold-500/50 space-y-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-6 h-6 text-gold-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-gold-300 text-sm uppercase tracking-wide">
                  हमीपत्र / घोषणा (Declaration)
                </h3>
                <p className="text-sm sm:text-base text-slate-100 mt-1.5 leading-relaxed font-devanagari">
                  {settings?.declaration_text ||
                    'मी BPL Season 10 चे वरील सर्व मालकी नियम व अटी वाचल्या असून, संघाची रक्कम वेळेत भरून देण्याची मी हमी देतो.'}
                </p>
              </div>
            </div>

            <label className="flex items-center gap-3 bg-navy-950/50 border border-gold-400/40 rounded-xl p-3.5 cursor-pointer hover:bg-navy-950/70 transition">
              <input
                type="checkbox"
                checked={declarationAccepted}
                onChange={(e) => {
                  setDeclarationAccepted(e.target.checked);
                  setTouched((t) => ({ ...t, declaration_accepted: true }));
                }}
                className="w-5 h-5 rounded border-gold-400 text-gold-500 focus:ring-gold-400"
              />
              <span className="text-sm sm:text-base font-bold text-white font-devanagari">
                मी वरील माहिती व नियम मान्य करतो. <span className="text-gold-400">*</span>
              </span>
            </label>
            {touched.declaration_accepted && fieldErrors.declaration_accepted && (
              <p className="text-xs font-semibold text-gold-300">
                {fieldErrors.declaration_accepted}
              </p>
            )}

            <button
              type="submit"
              disabled={!canSubmit}
              className={`w-full py-4 px-6 rounded-xl font-extrabold text-base sm:text-lg transition-all flex items-center justify-center gap-2.5 shadow-lg ${
                canSubmit
                  ? 'bg-gold-500 text-navy-950 hover:bg-gold-400 active:scale-[0.99] cursor-pointer'
                  : 'bg-slate-600/60 text-slate-300 cursor-not-allowed'
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>नोंदणी जतन व दस्तऐवज तयार होत आहे...</span>
                </>
              ) : (
                <span>नोंदणी पूर्ण करा (Submit Registration)</span>
              )}
            </button>
          </section>
        </form>
      </div>
    </PublicLayout>
  );
};
