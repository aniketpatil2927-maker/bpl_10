import React, { useState } from 'react';
import { Download, FileText, Image as ImageIcon, Printer, X } from 'lucide-react';

interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  pdfUrl: string;
  pdfDownloadUrl: string;
  pngUrl: string;
  pngDownloadUrl: string;
  htmlUrl?: string;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  isOpen,
  onClose,
  title,
  pdfUrl,
  pdfDownloadUrl,
  pngUrl,
  pngDownloadUrl,
  htmlUrl,
}) => {
  const [viewMode, setViewMode] = useState<'png' | 'pdf' | 'html'>('png');

  if (!isOpen) return null;

  const handlePrint = () => {
    const targetUrl = viewMode === 'html' && htmlUrl ? htmlUrl : htmlUrl || pdfUrl;
    const win = window.open(targetUrl, '_blank', 'noopener,noreferrer');
    if (win) {
      win.addEventListener('load', () => {
        win.print();
      });
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-3 sm:p-6">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 bg-navy-800 text-white border-b-2 border-gold-500">
          <div>
            <h3 className="font-bold text-base sm:text-lg text-gold-300">{title}</h3>
            <p className="text-xs text-slate-300">Official A4 Registration Document Preview</p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg bg-navy-900 p-0.5 border border-navy-600">
              <button
                type="button"
                onClick={() => setViewMode('png')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition ${
                  viewMode === 'png'
                    ? 'bg-gold-500 text-navy-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" /> Image
              </button>
              <button
                type="button"
                onClick={() => setViewMode('pdf')}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition ${
                  viewMode === 'pdf'
                    ? 'bg-gold-500 text-navy-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" /> PDF
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-navy-700"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-100 p-4 flex justify-center">
          {viewMode === 'png' ? (
            <img
              src={pngUrl}
              alt={title}
              onError={() => {
                if (htmlUrl) setViewMode('html');
              }}
              className="max-w-full h-auto rounded-lg shadow-lg border border-slate-300 bg-white"
            />
          ) : viewMode === 'html' && htmlUrl ? (
            <iframe
              src={htmlUrl}
              title={title}
              className="w-full min-h-[70vh] rounded-lg border border-slate-300 bg-white"
            />
          ) : (
            <iframe
              src={pdfUrl}
              title={title}
              className="w-full min-h-[70vh] rounded-lg border border-slate-300 bg-white"
            />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 px-5 py-3 bg-white border-t border-slate-200">
          <a
            href={pdfDownloadUrl}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-navy-800 text-white text-sm font-semibold hover:bg-navy-700 transition"
          >
            <Download className="w-4 h-4 text-gold-400" /> Download PDF
          </a>
          <a
            href={pngDownloadUrl}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-semibold hover:bg-slate-200 transition border border-slate-300"
          >
            <ImageIcon className="w-4 h-4 text-navy-700" /> Download Image
          </a>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gold-500 text-navy-950 text-sm font-bold hover:bg-gold-400 transition"
          >
            <Printer className="w-4 h-4" /> Print
          </button>
        </div>
      </div>
    </div>
  );
};
