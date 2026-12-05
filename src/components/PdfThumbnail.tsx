import { useState } from 'react';
import { BookOpen, FileText } from 'lucide-react';
import type { PdfCategory, PdfDocumentMeta } from '../types/library';

interface PdfThumbnailProps {
  doc: PdfDocumentMeta;
  className?: string;
}

const CATEGORY_GRADIENTS: Record<PdfCategory, { from: string; to: string; accent: string }> = {
  'Next Toppers Papers': {
    from: 'from-[#0F1E46]',
    to: 'to-[#1E1B4B]',
    accent: '#60A5FA',
  },
  'Physics Wallah Papers': {
    from: 'from-[#1F1247]',
    to: 'to-[#0F172A]',
    accent: '#C084FC',
  },
  'CBSE Sample Papers': {
    from: 'from-[#0D213F]',
    to: 'to-[#172554]',
    accent: '#38BDF8',
  },
  'Previous Year Papers': {
    from: 'from-[#171738]',
    to: 'to-[#2E1065]',
    accent: '#A78BFA',
  },
  'Practice Papers': {
    from: 'from-[#0C1D36]',
    to: 'to-[#1E293B]',
    accent: '#3B82F6',
  },
  'Question Banks': {
    from: 'from-[#1B1440]',
    to: 'to-[#0F172A]',
    accent: '#8B5CF6',
  },
  'Notes & Study Materials': {
    from: 'from-[#0F2438]',
    to: 'to-[#1E1B4B]',
    accent: '#22D3EE',
  },
  'Other PDFs': {
    from: 'from-[#111827]',
    to: 'to-[#1E293B]',
    accent: '#818CF8',
  },
};

export function PdfThumbnail({ doc, className = '' }: PdfThumbnailProps) {
  const [imgError, setImgError] = useState(false);
  const palette = CATEGORY_GRADIENTS[doc.category] ?? CATEGORY_GRADIENTS['Other PDFs'];

  if (doc.thumbnailDataUrl && !imgError) {
    return (
      <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
        <img
          src={doc.thumbnailDataUrl}
          alt={`${doc.title} cover`}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060913]/85 via-transparent to-transparent" />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-gradient-to-br ${palette.from} ${palette.to} p-4 ${className}`}
    >
      {/* Subtle geometric blueprint overlay */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
        viewBox="0 0 320 200"
        fill="none"
      >
        <circle cx="275" cy="36" r="64" stroke={palette.accent} strokeWidth="1" />
        <circle cx="275" cy="36" r="38" stroke={palette.accent} strokeWidth="0.75" strokeDasharray="4 4" />
        <path d="M0 160 H320 M0 120 H320 M210 0 V200" stroke="rgba(255,255,255,0.12)" strokeWidth="0.75" />
      </svg>

      <div className="relative z-10 flex items-center justify-between text-xs font-medium text-slate-300">
        <span className="truncate pr-2">{doc.subject}</span>
        <span className="font-mono text-[11px] text-blue-300 shrink-0 tabular-nums">
          Class {doc.classLevel}
        </span>
      </div>

      <div className="relative z-10 my-auto py-2">
        <div className="mb-2 flex items-center gap-2 text-blue-300/90">
          {doc.category === 'Notes & Study Materials' ? (
            <BookOpen className="h-4 w-4 shrink-0" />
          ) : (
            <FileText className="h-4 w-4 shrink-0" />
          )}
          <span className="text-[11px] font-semibold tracking-wide text-blue-200/90 truncate">
            {doc.category}
          </span>
        </div>
        <p className="font-display line-clamp-2 text-base font-semibold leading-snug text-white">
          {doc.title}
        </p>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-2 text-[11px] text-slate-300">
        <span>Siddharth Studies</span>
        <span className="font-mono tabular-nums">{doc.year}</span>
      </div>
    </div>
  );
}
