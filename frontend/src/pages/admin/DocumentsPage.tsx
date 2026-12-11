import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  FileText,
  Image as ImageIcon,
  Loader2,
  Printer,
  RefreshCw,
} from 'lucide-react';
import {
  fetchAdminRegistrationById,
  fetchAdminRegistrations,
  getAdminDocumentUrl,
} from '../../services/api';
import { AdminRegistration } from '../../types';
import { formatDateTime, formatPlayerRoleShort } from '../../utils/formatters';

export const DocumentsPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [singleReg, setSingleReg] = useState<AdminRegistration | null>(null);
  const [list, setList] = useState<AdminRegistration[]>([]);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<'png' | 'pdf' | 'html'>('png');
  const [cacheBust, setCacheBust] = useState(Date.now());

  useEffect(() => {
    setLoading(true);
    if (id) {
      fetchAdminRegistrationById(Number(id))
        .then(setSingleReg)
        .finally(() => setLoading(false));
    } else {
      fetchAdminRegistrations({ page: 1, limit: 30 })
        .then((res) => setList(res.items))
        .finally(() => setLoading(false));
    }
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-navy-800" />
      </div>
    );
  }

  if (id && singleReg) {
    const pngUrl = `${getAdminDocumentUrl(singleReg.id, 'png', false)}&v=${cacheBust}`;
    const pdfUrl = `${getAdminDocumentUrl(singleReg.id, 'pdf', false)}&v=${cacheBust}`;
    const htmlUrl = `${getAdminDocumentUrl(singleReg.id, 'html', false)}&v=${cacheBust}`;

    const handlePrint = () => {
      const win = window.open(htmlUrl, '_blank', 'noopener,noreferrer');
      if (win) win.addEventListener('load', () => win.print());
    };

    const handleRegenerate = async () => {
      await fetch(getAdminDocumentUrl(singleReg.id, 'png', false, true));
      setCacheBust(Date.now());
    };

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/admin/documents')}
              className="p-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl font-extrabold text-navy-900">
                Document: {singleReg.registration_no}
              </h1>
              <p className="text-xs text-slate-500">
                {singleReg.player_name} • {formatPlayerRoleShort(singleReg.player_role)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-white border border-slate-300 p-0.5">
              <button
                type="button"
                onClick={() => setMode('png')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                  mode === 'png' ? 'bg-navy-800 text-gold-300' : 'text-slate-600'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" /> PNG
              </button>
              <button
                type="button"
                onClick={() => setMode('pdf')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                  mode === 'pdf' ? 'bg-navy-800 text-gold-300' : 'text-slate-600'
                }`}
              >
                <FileText className="w-3.5 h-3.5" /> PDF
              </button>
              <button
                type="button"
                onClick={() => setMode('html')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                  mode === 'html' ? 'bg-navy-800 text-gold-300' : 'text-slate-600'
                }`}
              >
                HTML
              </button>
            </div>
            <button
              type="button"
              onClick={handleRegenerate}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Regenerate
            </button>
            <a
              href={getAdminDocumentUrl(singleReg.id, 'pdf', true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-navy-800 text-white text-xs font-bold hover:bg-navy-700"
            >
              <Download className="w-3.5 h-3.5 text-gold-400" /> PDF
            </a>
            <a
              href={getAdminDocumentUrl(singleReg.id, 'png', true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-xs font-bold hover:bg-slate-50"
            >
              <ImageIcon className="w-3.5 h-3.5" /> PNG
            </a>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gold-500 text-navy-950 text-xs font-bold hover:bg-gold-400"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
          </div>
        </div>

        <div className="bg-slate-200/70 rounded-2xl p-4 sm:p-6 border border-slate-300 flex justify-center">
          {mode === 'png' ? (
            <img
              src={pngUrl}
              alt={singleReg.registration_no}
              onError={() => setMode('html')}
              className="max-w-3xl w-full h-auto rounded-lg shadow-xl bg-white"
            />
          ) : mode === 'html' ? (
            <iframe
              src={htmlUrl}
              title={singleReg.registration_no}
              className="w-full max-w-4xl min-h-[820px] rounded-lg shadow-xl bg-white"
            />
          ) : (
            <iframe
              src={pdfUrl}
              title={singleReg.registration_no}
              className="w-full max-w-4xl min-h-[820px] rounded-lg shadow-xl bg-white"
            />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Player Form Documents</h1>
        <p className="text-sm text-slate-500">
          Official print-ready A4 PDF and PNG player registration forms
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-slate-200 p-10 text-center text-slate-400">
            No player documents generated yet.
          </div>
        ) : (
          list.map((reg) => (
            <div
              key={reg.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-navy-900">{reg.registration_no}</span>
                  <span className="text-[11px] text-slate-500">
                    {formatDateTime(reg.submitted_at)}
                  </span>
                </div>
                <p className="font-bold text-slate-800 mt-1 font-devanagari">{reg.player_name}</p>
                <p className="text-xs text-navy-700 font-devanagari mt-0.5">
                  {formatPlayerRoleShort(reg.player_role)} • {reg.jersey_name} (#
                  {reg.jersey_number})
                </p>
              </div>
              <div className="flex items-center gap-2 pt-3 border-t border-slate-100">
                <Link
                  to={`/admin/documents/${reg.id}`}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-navy-800 text-white text-xs font-bold hover:bg-navy-700"
                >
                  <FileText className="w-3.5 h-3.5 text-gold-400" /> Preview
                </Link>
                <a
                  href={getAdminDocumentUrl(reg.id, 'pdf', true)}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold hover:bg-slate-200"
                >
                  <Download className="w-3.5 h-3.5" /> PDF
                </a>
                <a
                  href={getAdminDocumentUrl(reg.id, 'png', true)}
                  className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold hover:bg-slate-200"
                >
                  <ImageIcon className="w-3.5 h-3.5" /> PNG
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
