import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Camera,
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
  Shirt,
  Sparkles,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { z } from 'zod';
import { DocumentPreviewModal } from '../../components/DocumentPreviewModal';
import { PublicLayout } from '../../layouts/PublicLayout';
import {
  fetchPublicSettings,
  getPublicDocumentUrl,
  submitRegistration,
} from '../../services/api';
import {
  BplPublicSettings,
  PlayerAvailability,
  PlayerRole,
  PublicRegistration,
} from '../../types';
import {
  formatAvailabilityMarathi,
  formatDateTime,
  formatPlayerRoleMarathi,
} from '../../utils/formatters';
import { BplCrestLogo } from '../../utils/teamLogos';

const JERSEY_SIZES = ['34', '36', '38', '40', '42', '44', 'other'] as const;
const PANT_SIZES = ['28', '30', '32', '34', '36', '38', '40'] as const;

const playerRegistrationSchema = z
  .object({
    player_name: z
      .string()
      .trim()
      .min(2, 'खेळाडूचे पूर्ण नाव किमान २ अक्षरांचे असावे.'),
    mobile: z
      .string()
      .trim()
      .refine((val) => /^[6-9]\d{9}$/.test(val.replace(/\D/g, '').slice(-10)), {
        message: 'कृपया वैध १० अंकी मोबाईल क्रमांक प्रविष्ट करा.',
      }),
    alternate_mobile: z
      .string()
      .trim()
      .optional()
      .refine(
        (val) => !val || /^[6-9]\d{9}$/.test(val.replace(/\D/g, '').slice(-10)),
        { message: 'पर्यायी मोबाईल क्रमांक १० अंकी वैध असावा.' }
      ),
    player_role: z.enum(['batsman', 'bowler', 'all_rounder', 'wk'], {
      errorMap: () => ({ message: 'कृपया खेळाडूची भूमिका निवडा.' }),
    }),
    jersey_name: z
      .string()
      .trim()
      .min(1, 'जर्सीवरील नाव आवश्यक आहे.')
      .max(40, 'जर्सीवरील नाव कमाल ४० अक्षरांपर्यंत असावे.'),
    jersey_number: z
      .string()
      .trim()
      .regex(/^\d{1,3}$/, 'पसंतीचा जर्सी क्रमांक ० ते ९९९ दरम्यान असावा.'),
    jersey_size: z.enum(['34', '36', '38', '40', '42', '44', 'other'], {
      errorMap: () => ({ message: 'कृपया जर्सीची साईज निवडा.' }),
    }),
    jersey_size_other: z.string().trim().max(25).optional(),
    track_pant_size: z.enum(['28', '30', '32', '34', '36', '38', '40'], {
      errorMap: () => ({ message: 'कृपया ट्रॅक पँट साईज निवडा.' }),
    }),
    bpl_experience: z.string().trim().min(2, 'BPL चा अनुभव नमूद करा.'),
    availability: z.enum(['feb_28', 'mar_1', 'both'], {
      errorMap: () => ({ message: 'कृपया स्पर्धेसाठी उपलब्धता निवडा.' }),
    }),
    declaration_accepted: z.literal(true, {
      errorMap: () => ({ message: 'कृपया नियम, अटी व सूचना मान्य करा.' }),
    }),
  })
  .refine(
    (data) =>
      data.jersey_size !== 'other' || Boolean(data.jersey_size_other && data.jersey_size_other.trim()),
    {
      path: ['jersey_size_other'],
      message: 'कृपया इतर जर्सी माप प्रविष्ट करा.',
    }
  );

async function resizePhotoToDataUri(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const targetW = 240;
        const targetH = 280;
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas unavailable'));
          return;
        }
        const scale = Math.max(targetW / img.width, targetH / img.height);
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        const offsetX = (targetW - drawW) / 2;
        const offsetY = (targetH - drawH) / 2;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

export const RegisterPage: React.FC = () => {
  const [settings, setSettings] = useState<BplPublicSettings | null>(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [initError, setInitError] = useState<string | null>(null);
  const [showRulesDrawer, setShowRulesDrawer] = useState(false);

  // Form states
  const [playerName, setPlayerName] = useState('');
  const [mobile, setMobile] = useState('');
  const [alternateMobile, setAlternateMobile] = useState('');
  const [playerRole, setPlayerRole] = useState<PlayerRole>('all_rounder');
  const [jerseyName, setJerseyName] = useState('');
  const [jerseyNumber, setJerseyNumber] = useState('');
  const [jerseySize, setJerseySize] = useState<string>('38');
  const [jerseySizeOther, setJerseySizeOther] = useState('');
  const [trackPantSize, setTrackPantSize] = useState<string>('32');
  const [hasExperience, setHasExperience] = useState<'no' | 'yes'>('no');
  const [experienceSeason, setExperienceSeason] = useState('');
  const [availability, setAvailability] = useState<PlayerAvailability>('both');
  const [photoData, setPhotoData] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [declarationAccepted, setDeclarationAccepted] = useState(false);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [previewStep, setPreviewStep] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Success state
  const [submittedData, setSubmittedData] = useState<{
    registration: PublicRegistration;
    documentReady: boolean;
  } | null>(null);
  const [docModalOpen, setDocModalOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetchPublicSettings()
      .then((data) => {
        if (active) setSettings(data);
      })
      .catch(() => {
        if (active) setInitError('Unable to connect to server. कृपया पुन्हा प्रयत्न करा.');
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const bplExperienceText = useMemo(() => {
    if (hasExperience === 'no') return 'नाही';
    const trimmed = experienceSeason.trim();
    return trimmed ? `होय (${trimmed})` : 'होय';
  }, [hasExperience, experienceSeason]);

  const validation = useMemo(() => {
    return playerRegistrationSchema.safeParse({
      player_name: playerName,
      mobile,
      alternate_mobile: alternateMobile,
      player_role: playerRole,
      jersey_name: jerseyName,
      jersey_number: jerseyNumber,
      jersey_size: jerseySize,
      jersey_size_other: jerseySizeOther,
      track_pant_size: trackPantSize,
      bpl_experience: bplExperienceText,
      availability,
      declaration_accepted: declarationAccepted,
    });
  }, [
    playerName,
    mobile,
    alternateMobile,
    playerRole,
    jerseyName,
    jerseyNumber,
    jerseySize,
    jerseySizeOther,
    trackPantSize,
    bplExperienceText,
    availability,
    declarationAccepted,
  ]);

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

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setPhotoError(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setPhotoError('कृपया फक्त JPG किंवा PNG फोटो निवडा.');
      return;
    }
    try {
      const dataUri = await resizePhotoToDataUri(file);
      setPhotoData(dataUri);
    } catch {
      setPhotoError('फोटो लोड करता आला नाही. कृपया दुसरा फोटो निवडा.');
    }
  };

  const handleOpenPreview = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({
      player_name: true,
      mobile: true,
      alternate_mobile: true,
      jersey_name: true,
      jersey_number: true,
      jersey_size_other: true,
      declaration_accepted: true,
    });
    setSubmitError(null);
    if (!validation.success) return;
    setPreviewStep(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmSubmit = async () => {
    if (!validation.success) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await submitRegistration({
        player_name: playerName.trim(),
        mobile: mobile.trim(),
        alternate_mobile: alternateMobile.trim() || undefined,
        player_role: playerRole,
        jersey_name: jerseyName.trim().toUpperCase(),
        jersey_number: jerseyNumber.trim(),
        jersey_size: jerseySize,
        jersey_size_other: jerseySize === 'other' ? jerseySizeOther.trim() : undefined,
        track_pant_size: trackPantSize,
        bpl_experience: bplExperienceText,
        availability,
        photo_data: photoData,
        declaration_accepted: true,
      });
      setSubmittedData({
        registration: result.registration,
        documentReady: result.documentReady,
      });
      setPreviewStep(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setSubmitError(
        axiosErr?.response?.data?.message || 'Registration failed. Please try again.'
      );
      setPreviewStep(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrint = () => {
    if (!submittedData) return;
    const url = getPublicDocumentUrl(submittedData.registration.registration_no, 'html', false);
    const win = window.open(url, '_blank', 'noopener,noreferrer');
    if (win) {
      win.addEventListener('load', () => win.print());
    }
  };

  const resetForNew = () => {
    setPlayerName('');
    setMobile('');
    setAlternateMobile('');
    setPlayerRole('all_rounder');
    setJerseyName('');
    setJerseyNumber('');
    setJerseySize('38');
    setJerseySizeOther('');
    setTrackPantSize('32');
    setHasExperience('no');
    setExperienceSeason('');
    setAvailability('both');
    setPhotoData(null);
    setDeclarationAccepted(false);
    setTouched({});
    setPreviewStep(false);
    setSubmitError(null);
    setSubmittedData(null);
  };

  if (loadingInit) {
    return (
      <PublicLayout>
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center shadow-sm">
          <Loader2 className="w-8 h-8 animate-spin text-navy-800 mx-auto" />
          <p className="mt-3 text-sm font-medium text-slate-600">
            खेळाडू नोंदणी फॉर्म लोड होत आहे...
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

  const isRegistrationClosed =
    Boolean(settings?.registration_closed) ||
    (settings?.registration_deadline
      ? Date.now() > Date.parse(settings.registration_deadline)
      : false);

  if (isRegistrationClosed) {
    return (
      <PublicLayout>
        <div className="bg-white rounded-2xl border-2 border-rose-200 shadow-lg overflow-hidden">
          <div className="bg-gradient-to-r from-navy-900 to-navy-800 px-6 py-6 text-white text-center border-b-4 border-gold-500">
            <Calendar className="w-12 h-12 mx-auto text-gold-400" />
            <h2 className="text-2xl font-extrabold mt-2 font-devanagari">
              खेळाडू नोंदणी बंद झाली आहे
            </h2>
            <p className="text-gold-300 text-sm font-semibold mt-1">
              Player Registration Closed
            </p>
          </div>

          <div className="p-6 sm:p-8 text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm font-bold font-devanagari">
              अंतिम तारीख: १९ डिसेंबर २०२६ (Last Date: 19 December 2026)
            </div>
            <p className="text-base font-bold text-slate-800 font-devanagari max-w-xl mx-auto">
              खेळाडू नोंदणीची अंतिम मुदत १९ डिसेंबर २०२६ रोजी समाप्त झाली आहे. आता नवीन अर्ज स्वीकारले जाणार नाहीत.
            </p>
            <p className="text-xs sm:text-sm text-slate-500 max-w-lg mx-auto">
              Online player registrations for BPL Season 10 closed after 19 December 2026. Please contact the BPL Committee for any assistance.
            </p>
          </div>
        </div>
      </PublicLayout>
    );
  }

  // SUCCESS RECEIPT VIEW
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
              तुमचा BPL Season 10 खेळाडू नोंदणी अर्ज यशस्वीरित्या जमा झाला आहे.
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 bg-slate-50 rounded-xl p-4 border border-slate-200 text-sm">
              <div>
                <p className="text-xs text-slate-500">खेळाडूचे नाव (Player Name)</p>
                <p className="font-bold text-slate-900 font-devanagari">{reg.player_name}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">मोबाईल क्रमांक</p>
                <p className="font-bold text-slate-900">{reg.mobile}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">भूमिका (Role)</p>
                <p className="font-bold text-navy-800 font-devanagari">
                  {formatPlayerRoleMarathi(reg.player_role)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">जर्सी नाव व क्रमांक</p>
                <p className="font-bold text-slate-900">
                  {reg.jersey_name} (#{reg.jersey_number})
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">जर्सी / ट्रॅक पँट साईज</p>
                <p className="font-bold text-slate-900">
                  {reg.jersey_size === 'other' && reg.jersey_size_other
                    ? `Other (${reg.jersey_size_other})`
                    : reg.jersey_size}{' '}
                  / {reg.track_pant_size}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">उपलब्धता (Availability)</p>
                <p className="font-bold text-slate-900 font-devanagari">
                  {formatAvailabilityMarathi(reg.availability)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <button
                type="button"
                onClick={() => setDocModalOpen(true)}
                className="flex items-center justify-center gap-2 px-4 py-3.5 rounded-xl bg-navy-800 text-white font-bold text-sm hover:bg-navy-700 transition shadow-sm"
              >
                <Eye className="w-4 h-4 text-gold-400" />
                View Form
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
                नवीन खेळाडू नोंदणी करा (Register Another Player)
              </button>
            </div>
          </div>
        </div>

        <DocumentPreviewModal
          isOpen={docModalOpen}
          onClose={() => setDocModalOpen(false)}
          title={`${reg.registration_no} — ${reg.player_name}`}
          pdfUrl={pdfViewUrl}
          pdfDownloadUrl={pdfDownloadUrl}
          pngUrl={pngViewUrl}
          pngDownloadUrl={pngDownloadUrl}
          htmlUrl={htmlViewUrl}
        />
      </PublicLayout>
    );
  }

  // PRE-SUBMIT OFFICIAL FORM PREVIEW STEP
  if (previewStep) {
    const todayFormatted = new Date().toLocaleDateString('en-GB');
    return (
      <PublicLayout>
        <div className="space-y-5">
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-navy-900 font-devanagari">
                अर्जाचा प्रिव्ह्यू तपासा (Form Preview Before Submission)
              </h2>
              <p className="text-xs text-slate-600 font-devanagari">
                कृपया तुमची सर्व माहिती तपासून मगच "नोंदणी सबमिट करा" बटण दाबा.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewStep(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs sm:text-sm font-bold hover:bg-slate-100"
              >
                <ArrowLeft className="w-4 h-4" /> दुरुस्ती करा (Edit)
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSubmit}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs sm:text-sm font-extrabold hover:bg-emerald-700 shadow-md disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>सबमिट होत आहे...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>नोंदणी सबमिट करा (Confirm & Submit)</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Official BPL Season 10 Player Form Preview Card */}
          <div className="bg-white rounded-2xl border-2 border-navy-800 shadow-xl p-4 sm:p-6 space-y-4">
            {/* Banner */}
            <div className="bg-gradient-to-r from-[#091830] via-[#0F274A] to-[#173C70] text-white rounded-xl border-b-4 border-gold-500 p-4 flex items-center justify-between gap-4">
              <BplCrestLogo className="w-14 h-14 sm:w-16 sm:h-16 shrink-0" />
              <div className="text-center flex-1">
                <span className="inline-block px-3 py-0.5 rounded-full bg-gold-500 text-navy-950 text-[10px] font-extrabold mb-1">
                  १० वे भव्य पर्व • 10th ANNIVERSARY EDITION
                </span>
                <h3 className="text-base sm:text-xl font-extrabold font-devanagari">
                  {settings?.season_title || 'बेलवाडी प्रीमियर लीग (BPL - Season 10)'}
                </h3>
                <p className="text-xs sm:text-sm font-bold text-gold-300 font-devanagari">
                  {settings?.form_subtitle || 'खेळाडू नोंदणी अर्ज (Player Registration Form)'}
                </p>
                <p className="text-[11px] text-slate-200 mt-0.5 font-devanagari">
                  {settings?.event_info}
                </p>
              </div>
              <div className="w-16 h-20 sm:w-20 sm:h-24 bg-white border-2 border-gold-400 rounded-md overflow-hidden flex items-center justify-center text-center shrink-0">
                {photoData ? (
                  <img src={photoData} alt="Preview" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-[10px] text-slate-500 font-bold px-1 leading-tight font-devanagari">
                    पासपोर्ट फोटो
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs font-bold text-navy-900 font-devanagari">
              <span>{settings?.registration_window}</span>
              <span>दिनांक: {todayFormatted}</span>
              <span>{settings?.fee_summary}</span>
            </div>

            {/* Table Preview */}
            <div className="border border-navy-800 rounded-xl overflow-hidden">
              <div className="bg-navy-800 text-white px-4 py-2 text-xs sm:text-sm font-bold border-b-2 border-gold-500 font-devanagari">
                १. खेळाडूचा वैयक्तिक व किट तपशील (Player &amp; Kit Details)
              </div>
              <div className="divide-y divide-slate-200 text-xs sm:text-sm">
                <div className="grid grid-cols-1 sm:grid-cols-3 p-3 gap-1">
                  <span className="font-bold text-navy-900">खेळाडूचे पूर्ण नाव:</span>
                  <span className="sm:col-span-2 font-semibold text-slate-900 font-devanagari">
                    {playerName}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 p-3 gap-1">
                  <span className="font-bold text-navy-900">मोबाईल / पर्यायी क्र.:</span>
                  <span className="sm:col-span-2 font-semibold text-slate-900">
                    +91 {mobile}
                    {alternateMobile ? `  |  पर्यायी: +91 ${alternateMobile}` : ''}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 p-3 gap-1">
                  <span className="font-bold text-navy-900">खेळाडूची भूमिका:</span>
                  <span className="sm:col-span-2 font-bold text-navy-800 font-devanagari">
                    ☑ {formatPlayerRoleMarathi(playerRole)}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 p-3 gap-1">
                  <span className="font-bold text-navy-900">जर्सी नाव व क्रमांक:</span>
                  <span className="sm:col-span-2 font-bold text-slate-900">
                    {jerseyName.toUpperCase()} &nbsp;|&nbsp; क्रमांक: #{jerseyNumber}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 p-3 gap-1">
                  <span className="font-bold text-navy-900">जर्सी / ट्रॅक पँट साईज:</span>
                  <span className="sm:col-span-2 flex flex-wrap items-center gap-2">
                    <span>जर्सी:</span>
                    {['34', '36', '38', '40', '42', '44'].map((sz) => (
                      <span
                        key={sz}
                        className={`px-2 py-0.5 rounded text-xs font-bold border ${
                          jerseySize === sz
                            ? 'bg-navy-800 text-gold-300 border-gold-400 rounded-full'
                            : 'bg-white text-slate-500 border-slate-300'
                        }`}
                      >
                        {sz}
                      </span>
                    ))}
                    {jerseySize === 'other' && (
                      <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-navy-800 text-gold-300 border border-gold-400">
                        इतर: {jerseySizeOther}
                      </span>
                    )}
                    <span className="ml-2">पँट:</span>
                    {['28', '30', '32', '34', '36', '38', '40'].map((sz) => (
                      <span
                        key={sz}
                        className={`px-2 py-0.5 rounded text-xs font-bold border ${
                          trackPantSize === sz
                            ? 'bg-navy-800 text-gold-300 border-gold-400 rounded-full'
                            : 'bg-white text-slate-500 border-slate-300'
                        }`}
                      >
                        {sz}
                      </span>
                    ))}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 p-3 gap-1">
                  <span className="font-bold text-navy-900">BPL चा अनुभव:</span>
                  <span className="sm:col-span-2 font-semibold text-slate-900 font-devanagari">
                    {bplExperienceText}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 p-3 gap-1">
                  <span className="font-bold text-navy-900">स्पर्धेसाठी उपलब्धता:</span>
                  <span className="sm:col-span-2 font-bold text-emerald-700 font-devanagari">
                    ☑ {formatAvailabilityMarathi(availability)}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-emerald-50 border border-emerald-300 rounded-lg px-3.5 py-2.5 text-xs font-bold text-emerald-900 font-devanagari">
              {settings?.kit_banner}
            </div>

            <div className="text-center text-xs font-bold text-navy-900 pt-1 font-devanagari">
              ☑ {settings?.declaration_text}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setPreviewStep(false)}
                className="px-5 py-3 rounded-xl border border-slate-300 text-slate-700 font-bold text-sm hover:bg-slate-100"
              >
                ← दुरुस्ती करा (Back to Edit)
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSubmit}
                className="px-6 py-3 rounded-xl bg-emerald-600 text-white font-extrabold text-sm hover:bg-emerald-700 shadow-md flex items-center gap-2 disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>नोंदणी जतन होत आहे...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>नोंदणी पूर्ण करा (Confirm & Submit)</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </PublicLayout>
    );
  }

  // MAIN PLAYER REGISTRATION FORM
  return (
    <PublicLayout>
      <div className="space-y-6">
        {/* Intro & Registration Window Banner */}
        <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900 font-devanagari">
                खेळाडू नोंदणी अर्ज (Player Registration)
              </h2>
              <p className="text-sm text-slate-600 mt-1 font-devanagari">
                कृपया खालील सर्व वैयक्तिक व किट तपशील काळजीपूर्वक भरा.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowRulesDrawer((v) => !v)}
              className="inline-flex items-center gap-2 self-start sm:self-auto px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm font-semibold hover:bg-amber-100 transition"
            >
              <FileText className="w-4 h-4 text-amber-600" />
              <span>नियम व सूचना पहा</span>
              {showRulesDrawer ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs font-bold">
            <div className="bg-navy-50 text-navy-900 px-3.5 py-2.5 rounded-xl border border-navy-100 font-devanagari">
              {settings?.registration_window}
            </div>
            <div className="bg-amber-50 text-amber-900 px-3.5 py-2.5 rounded-xl border border-amber-200 font-devanagari">
              {settings?.event_info}
            </div>
            <div className="bg-emerald-50 text-emerald-900 px-3.5 py-2.5 rounded-xl border border-emerald-200 font-devanagari">
              {settings?.fee_summary}
            </div>
          </div>

          {showRulesDrawer && settings && (
            <div className="pt-3 border-t border-slate-200 grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-4">
                <h3 className="font-bold text-amber-900 text-sm mb-2">
                  २. नियम आणि अटी (Rules &amp; Regulations)
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 font-devanagari">
                  {settings.rules_items.map((rule, i) => (
                    <li key={i}>{rule}</li>
                  ))}
                </ul>
              </div>
              <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-4">
                <h3 className="font-bold text-blue-900 text-sm mb-2">
                  ३. खेळाडूंसाठी महत्त्वाच्या सूचना (Player Instructions)
                </h3>
                <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-700 font-devanagari">
                  {settings.instructions_items.map((inst, i) => (
                    <li key={i}>{inst}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>

        <form onSubmit={handleOpenPreview} noValidate className="space-y-6">
          {submitError && (
            <div className="bg-rose-50 border border-rose-300 rounded-2xl p-4 flex items-start gap-3 text-rose-800">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
              <div className="text-sm font-semibold">{submitError}</div>
            </div>
          )}

          {/* 1. Player Personal Details & Role */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="p-2 rounded-lg bg-navy-50 text-navy-800">
                <User className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-navy-900 text-base sm:text-lg font-devanagari">
                १. खेळाडूची वैयक्तिक माहिती (Player Details)
              </h3>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              <div className="md:col-span-9 space-y-4">
                <div>
                  <label
                    htmlFor="player_name"
                    className="block text-sm font-bold text-slate-800 mb-1.5 font-devanagari"
                  >
                    खेळाडूचे पूर्ण नाव (Player Name) <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="player_name"
                    type="text"
                    value={playerName}
                    onChange={(e) => setPlayerName(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, player_name: true }))}
                    placeholder="उदा. अनिकेत पाटील"
                    className={`w-full px-4 py-3.5 rounded-xl border text-base focus:outline-none focus:ring-2 ${
                      touched.player_name && fieldErrors.player_name
                        ? 'border-rose-400 focus:ring-rose-200 bg-rose-50/40'
                        : 'border-slate-300 focus:border-navy-700 focus:ring-navy-100'
                    }`}
                  />
                  {touched.player_name && fieldErrors.player_name && (
                    <p className="mt-1 text-xs font-semibold text-rose-600">
                      {fieldErrors.player_name}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="mobile"
                      className="block text-sm font-bold text-slate-800 mb-1.5 font-devanagari"
                    >
                      मोबाईल क्रमांक (Mobile / WhatsApp) <span className="text-rose-600">*</span>
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center gap-1 px-3 rounded-l-xl border border-r-0 border-slate-300 bg-slate-100 text-slate-700 font-bold text-sm">
                        <Phone className="w-3.5 h-3.5 text-navy-700" /> +91
                      </span>
                      <input
                        id="mobile"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={mobile}
                        onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        onBlur={() => setTouched((t) => ({ ...t, mobile: true }))}
                        placeholder="9876543210"
                        className={`w-full px-3.5 py-3.5 rounded-r-xl border text-base focus:outline-none focus:ring-2 ${
                          touched.mobile && fieldErrors.mobile
                            ? 'border-rose-400 focus:ring-rose-200 bg-rose-50/40'
                            : 'border-slate-300 focus:border-navy-700 focus:ring-navy-100'
                        }`}
                      />
                    </div>
                    {touched.mobile && fieldErrors.mobile && (
                      <p className="mt-1 text-xs font-semibold text-rose-600">
                        {fieldErrors.mobile}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="alternate_mobile"
                      className="block text-sm font-bold text-slate-800 mb-1.5 font-devanagari"
                    >
                      पर्यायी मोबाईल क्र. (Optional)
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-slate-300 bg-slate-100 text-slate-600 font-bold text-sm">
                        +91
                      </span>
                      <input
                        id="alternate_mobile"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        value={alternateMobile}
                        onChange={(e) =>
                          setAlternateMobile(e.target.value.replace(/\D/g, '').slice(0, 10))
                        }
                        onBlur={() => setTouched((t) => ({ ...t, alternate_mobile: true }))}
                        placeholder="ऐच्छिक (10 digits)"
                        className="w-full px-3.5 py-3.5 rounded-r-xl border border-slate-300 text-base focus:outline-none focus:border-navy-700 focus:ring-2 focus:ring-navy-100"
                      />
                    </div>
                    {touched.alternate_mobile && fieldErrors.alternate_mobile && (
                      <p className="mt-1 text-xs font-semibold text-rose-600">
                        {fieldErrors.alternate_mobile}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Passport Photo Upload */}
              <div className="md:col-span-3 flex flex-col items-center">
                <span className="text-xs font-bold text-slate-700 mb-1.5 font-devanagari text-center">
                  पासपोर्ट फोटो (ऐच्छिक)
                </span>
                <div className="relative w-28 h-32 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center overflow-hidden">
                  {photoData ? (
                    <>
                      <img src={photoData} alt="Player" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setPhotoData(null)}
                        className="absolute top-1 right-1 p-1 rounded-full bg-slate-900/70 text-white hover:bg-rose-600"
                        title="Remove Photo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </>
                  ) : (
                    <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center p-2 text-center hover:bg-slate-100 transition">
                      <Camera className="w-6 h-6 text-slate-400 mb-1" />
                      <span className="text-[11px] font-semibold text-slate-600 font-devanagari">
                        फोटो निवडा
                      </span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={handlePhotoChange}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>
                {photoError && (
                  <p className="mt-1 text-[11px] text-rose-600 font-semibold text-center">
                    {photoError}
                  </p>
                )}
              </div>
            </div>

            {/* Player Role */}
            <div>
              <span className="block text-sm font-bold text-slate-800 mb-2 font-devanagari">
                खेळाडूची भूमिका (Player Role) <span className="text-rose-600">*</span>
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { value: 'batsman' as const, label: 'फलंदाज', sub: 'Batsman' },
                  { value: 'bowler' as const, label: 'गोलंदाज', sub: 'Bowler' },
                  { value: 'all_rounder' as const, label: 'अष्टपैलू', sub: 'All-Rounder' },
                  { value: 'wk' as const, label: 'यष्टीरक्षक', sub: 'Wicket-Keeper (WK)' },
                ].map((item) => {
                  const selected = playerRole === item.value;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setPlayerRole(item.value)}
                      className={`p-3.5 rounded-xl border-2 text-left transition ${
                        selected
                          ? 'border-navy-800 bg-navy-50 shadow-sm ring-2 ring-gold-400/50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <p className="font-extrabold text-sm text-navy-900 font-devanagari">
                        {item.label}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">{item.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 2. Jersey & Kit Details */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="p-2 rounded-lg bg-gold-50 text-gold-700">
                <Shirt className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-navy-900 text-base sm:text-lg font-devanagari">
                २. जर्सी व किट तपशील (Jersey &amp; Kit Details)
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="jersey_name"
                  className="block text-sm font-bold text-slate-800 mb-1.5 font-devanagari"
                >
                  जर्सीवरील नाव (Jersey Name) <span className="text-rose-600">*</span>
                </label>
                <input
                  id="jersey_name"
                  type="text"
                  maxLength={40}
                  value={jerseyName}
                  onChange={(e) => setJerseyName(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, jersey_name: true }))}
                  placeholder="उदा. ANIKET"
                  className={`w-full px-4 py-3.5 rounded-xl border text-base uppercase focus:outline-none focus:ring-2 ${
                    touched.jersey_name && fieldErrors.jersey_name
                      ? 'border-rose-400 focus:ring-rose-200 bg-rose-50/40'
                      : 'border-slate-300 focus:border-navy-700 focus:ring-navy-100'
                  }`}
                />
                {touched.jersey_name && fieldErrors.jersey_name && (
                  <p className="mt-1 text-xs font-semibold text-rose-600">
                    {fieldErrors.jersey_name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="jersey_number"
                  className="block text-sm font-bold text-slate-800 mb-1.5 font-devanagari"
                >
                  पसंतीचा जर्सी क्रमांक (Jersey No.) <span className="text-rose-600">*</span>
                </label>
                <input
                  id="jersey_number"
                  type="tel"
                  inputMode="numeric"
                  maxLength={3}
                  value={jerseyNumber}
                  onChange={(e) =>
                    setJerseyNumber(e.target.value.replace(/\D/g, '').slice(0, 3))
                  }
                  onBlur={() => setTouched((t) => ({ ...t, jersey_number: true }))}
                  placeholder="उदा. 7 किंवा 45"
                  className={`w-full px-4 py-3.5 rounded-xl border text-base focus:outline-none focus:ring-2 ${
                    touched.jersey_number && fieldErrors.jersey_number
                      ? 'border-rose-400 focus:ring-rose-200 bg-rose-50/40'
                      : 'border-slate-300 focus:border-navy-700 focus:ring-navy-100'
                  }`}
                />
                {touched.jersey_number && fieldErrors.jersey_number && (
                  <p className="mt-1 text-xs font-semibold text-rose-600">
                    {fieldErrors.jersey_number}
                  </p>
                )}
              </div>
            </div>

            {/* Jersey Size */}
            <div>
              <span className="block text-sm font-bold text-slate-800 mb-2 font-devanagari">
                जर्सीची साईज (Jersey Size - अंकामध्ये) <span className="text-rose-600">*</span>
              </span>
              <div className="flex flex-wrap gap-2.5">
                {JERSEY_SIZES.map((sz) => {
                  const active = jerseySize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setJerseySize(sz)}
                      className={`px-4 py-2.5 rounded-xl border-2 text-sm font-extrabold transition ${
                        active
                          ? 'border-navy-800 bg-navy-800 text-gold-300 shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {sz === 'other' ? 'इतर माप (Other)' : sz}
                    </button>
                  );
                })}
              </div>
              {jerseySize === 'other' && (
                <div className="mt-3 max-w-xs">
                  <input
                    type="text"
                    value={jerseySizeOther}
                    onChange={(e) => setJerseySizeOther(e.target.value)}
                    onBlur={() => setTouched((t) => ({ ...t, jersey_size_other: true }))}
                    placeholder="इतर माप लिहा (उदा. 46)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
                  />
                  {touched.jersey_size_other && fieldErrors.jersey_size_other && (
                    <p className="mt-1 text-xs font-semibold text-rose-600">
                      {fieldErrors.jersey_size_other}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Track Pant Size */}
            <div>
              <span className="block text-sm font-bold text-slate-800 mb-2 font-devanagari">
                ट्रॅक पँट साईज (Track Pant Size - कंबर माप){' '}
                <span className="text-rose-600">*</span>
              </span>
              <div className="flex flex-wrap gap-2.5">
                {PANT_SIZES.map((sz) => {
                  const active = trackPantSize === sz;
                  return (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setTrackPantSize(sz)}
                      className={`px-4 py-2.5 rounded-xl border-2 text-sm font-extrabold transition ${
                        active
                          ? 'border-navy-800 bg-navy-800 text-gold-300 shadow-sm'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {sz}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm font-bold text-emerald-900 font-devanagari">
              <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{settings?.kit_banner}</span>
            </div>
          </section>

          {/* 3. Experience & Availability */}
          <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
              <div className="p-2 rounded-lg bg-emerald-50 text-emerald-700">
                <Calendar className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-navy-900 text-base sm:text-lg font-devanagari">
                ३. BPL अनुभव व उपलब्धता (Experience &amp; Availability)
              </h3>
            </div>

            <div>
              <span className="block text-sm font-bold text-slate-800 mb-2 font-devanagari">
                BPL चा अनुभव (होय/नाही, असल्यास हंगाम) <span className="text-rose-600">*</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setHasExperience('no')}
                  className={`p-3.5 rounded-xl border-2 text-left transition ${
                    hasExperience === 'no'
                      ? 'border-navy-800 bg-navy-50 font-bold text-navy-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <p className="text-sm font-bold font-devanagari">नाही (प्रथमच नोंदणी)</p>
                  <p className="text-[11px] text-slate-500">First-time BPL player</p>
                </button>
                <button
                  type="button"
                  onClick={() => setHasExperience('yes')}
                  className={`p-3.5 rounded-xl border-2 text-left transition ${
                    hasExperience === 'yes'
                      ? 'border-navy-800 bg-navy-50 font-bold text-navy-900'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <p className="text-sm font-bold font-devanagari">होय (यापूर्वी BPL खेळलो आहे)</p>
                  <p className="text-[11px] text-slate-500">Played previous season(s)</p>
                </button>
              </div>
              {hasExperience === 'yes' && (
                <div className="mt-3">
                  <input
                    type="text"
                    value={experienceSeason}
                    onChange={(e) => setExperienceSeason(e.target.value)}
                    placeholder="कोणत्या हंगामात खेळलात ते लिहा (उदा. हंगाम ८ व ९)"
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm font-devanagari"
                  />
                </div>
              )}
            </div>

            <div>
              <span className="block text-sm font-bold text-slate-800 mb-2 font-devanagari">
                स्पर्धेसाठी उपलब्धता (Availability) <span className="text-rose-600">*</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { value: 'feb_28' as const, label: '२८ फेब्रुवारी २०२७' },
                  { value: 'mar_1' as const, label: '१ मार्च २०२७' },
                  { value: 'both' as const, label: 'दोन्ही दिवस उपलब्ध' },
                ].map((opt) => {
                  const selected = availability === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setAvailability(opt.value)}
                      className={`p-3.5 rounded-xl border-2 text-center font-bold text-sm transition font-devanagari ${
                        selected
                          ? 'border-navy-800 bg-navy-50 text-navy-900 ring-2 ring-gold-400/50'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* 4. Declaration & Preview CTA */}
          <section className="bg-gradient-to-br from-navy-900 to-navy-800 text-white rounded-2xl p-5 sm:p-6 shadow-md border-2 border-gold-500/50 space-y-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-6 h-6 text-gold-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-gold-300 text-sm uppercase tracking-wide flex items-center gap-1.5">
                  <Trophy className="w-4 h-4" /> नियम, अटी व हमीपत्र (Declaration)
                </h3>
                <p className="text-xs sm:text-sm text-slate-200 mt-1 font-devanagari">
                  अर्जासोबत ₹ २५०/- नोंदणी फी व ₹ १००/- हमी डिपॉझिट (Security Deposit) नियम लागू राहतील.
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
                {settings?.declaration_text ||
                  'मी वरील सर्व नियम, अटी व सूचना वाचल्या असून त्या मला पूर्णपणे मान्य आहेत.'}{' '}
                <span className="text-gold-400">*</span>
              </span>
            </label>
            {touched.declaration_accepted && fieldErrors.declaration_accepted && (
              <p className="text-xs font-semibold text-gold-300">
                {fieldErrors.declaration_accepted}
              </p>
            )}

            <button
              type="submit"
              disabled={!validation.success}
              className={`w-full py-4 px-6 rounded-xl font-extrabold text-base sm:text-lg transition-all flex items-center justify-center gap-2.5 shadow-lg ${
                validation.success
                  ? 'bg-gold-500 text-navy-950 hover:bg-gold-400 active:scale-[0.99] cursor-pointer'
                  : 'bg-slate-600/60 text-slate-300 cursor-not-allowed'
              }`}
            >
              <Eye className="w-5 h-5" />
              <span>अर्ज तपासा व सबमिट करा (Preview &amp; Submit)</span>
            </button>
          </section>
        </form>
      </div>
    </PublicLayout>
  );
};
