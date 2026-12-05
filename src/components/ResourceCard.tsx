import { useState, type MouseEvent } from 'react';
import { Download, Eye } from 'lucide-react';
import type { PdfDocumentMeta } from '../types/library';
import { formatBytes } from '../utils/libraryLogic';
import { PdfThumbnail } from './PdfThumbnail';

interface ResourceCardProps {
  doc: PdfDocumentMeta;
  onOpen: (id: string) => void;
  onDownload: (doc: PdfDocumentMeta) => void;
}

export function ResourceCard({ doc, onOpen, onDownload }: ResourceCardProps) {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, hovered: false });

  const handleMouseMove = (e: MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -py * 7,
      ry: px * 7,
      hovered: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, hovered: false });
  };

  return (
    <article
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        transform: tilt.hovered
          ? `perspective(950px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-4px)`
          : 'perspective(950px) rotateX(0deg) rotateY(0deg) translateY(0px)',
      }}
      className="surface-glass-interactive group flex flex-col overflow-hidden rounded-xl"
    >
      <button
        type="button"
        onClick={() => onOpen(doc.id)}
        className="w-full text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400"
        aria-label={`Open ${doc.title}`}
      >
        <PdfThumbnail doc={doc} className="h-44 w-full border-b border-slate-800/80" />
      </button>

      <div className="flex flex-1 flex-col p-5">
        {/* Zero-pill clean unboxed metadata */}
        <div className="mb-2 flex items-center gap-2 text-xs font-medium text-slate-400">
          <span className="text-blue-300">Class {doc.classLevel}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{doc.subject}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums shrink-0">{doc.year}</span>
        </div>

        <h3 className="font-display mb-2 text-lg font-semibold leading-snug text-white group-hover:text-blue-300 transition-colors">
          <button
            type="button"
            onClick={() => onOpen(doc.id)}
            className="text-left hover:underline decoration-blue-400/60 underline-offset-4 focus-visible:outline-2 focus-visible:outline-blue-400"
          >
            {doc.title}
          </button>
        </h3>

        <p className="mb-4 line-clamp-2 text-sm leading-relaxed text-slate-300">
          {doc.description}
        </p>

        <div className="mt-auto border-t border-slate-800/80 pt-3.5">
          <div className="mb-3 flex items-center justify-between text-xs text-slate-400">
            <span className="truncate pr-2">
              {doc.subCategory ? `${doc.category} · ${doc.subCategory}` : doc.category}
            </span>
            <span className="font-mono tabular-nums shrink-0">
              {doc.downloads.toLocaleString()} downloads
              {doc.fileSize > 0
                ? ` · ${formatBytes(doc.fileSize)}`
                : doc.externalUrl
                  ? ' · Drive PDF'
                  : ''}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpen(doc.id)}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-slate-700/80 bg-slate-900/90 px-3 py-2 text-xs font-semibold text-slate-100 whitespace-nowrap hover:border-blue-500/60 hover:text-white transition-colors"
            >
              <Eye className="h-3.5 w-3.5" />
              Preview PDF
            </button>
            <button
              type="button"
              onClick={() => onDownload(doc)}
              aria-label={`Download ${doc.title}`}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 hover:from-blue-500 hover:to-violet-500 transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
