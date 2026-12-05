import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { PdfDocumentMeta } from '../types/library';
import { getDocumentBlob } from '../storage/indexedDb';
import { formatBytes, getRelatedDocuments, resolveExternalPdfUrls } from '../utils/libraryLogic';
import { ResourceCard } from './ResourceCard';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface PdfViewerPageProps {
  doc: PdfDocumentMeta;
  allDocs: PdfDocumentMeta[];
  onBack: () => void;
  onSelectDoc: (id: string) => void;
  onDownload: (doc: PdfDocumentMeta) => void;
}

export function PdfViewerPage({
  doc,
  allDocs,
  onBack,
  onSelectDoc,
  onDownload,
}: PdfViewerPageProps) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [numPages, setNumPages] = useState<number>(doc.pageCount ?? 0);
  const [zoom, setZoom] = useState<number>(1.0);
  const [loadingBlob, setLoadingBlob] = useState(true);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState(false);

  const pagesContainerRef = useRef<HTMLDivElement | null>(null);
  const externalUrls = doc.externalUrl ? resolveExternalPdfUrls(doc.externalUrl) : null;

  useEffect(() => {
    let active = true;
    let currentUrl: string | null = null;

    if (doc.externalUrl) {
      setLoadingBlob(false);
      setRenderError(null);
      setBlobUrl(null);
      setPdfBytes(null);
      setNumPages(doc.pageCount ?? 0);
      return;
    }

    setLoadingBlob(true);
    setRenderError(null);
    setBlobUrl(null);
    setPdfBytes(null);

    getDocumentBlob(doc.id, doc.staticPdfUrl)
      .then(async (blob) => {
        if (!active) return;
        if (!blob) {
          setRenderError('PDF binary could not be found.');
          setLoadingBlob(false);
          return;
        }
        currentUrl = URL.createObjectURL(blob);
        setBlobUrl(currentUrl);
        const buf = await blob.arrayBuffer();
        if (!active) return;
        setPdfBytes(new Uint8Array(buf));
        setLoadingBlob(false);
      })
      .catch((err) => {
        if (!active) return;
        setRenderError(err instanceof Error ? err.message : 'Unable to load PDF preview.');
        setLoadingBlob(false);
      });

    return () => {
      active = false;
      if (currentUrl) {
        URL.revokeObjectURL(currentUrl);
      }
    };
  }, [doc.id, doc.staticPdfUrl, doc.externalUrl, doc.pageCount]);

  useEffect(() => {
    if (doc.externalUrl) return;
    const container = pagesContainerRef.current;
    if (!pdfBytes || !container) return;

    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    const renderAllPages = async () => {
      try {
        container.innerHTML = '';
        loadingTask = pdfjsLib.getDocument({ data: pdfBytes.slice() });
        const pdfDoc = await loadingTask.promise;
        if (cancelled) {
          await pdfDoc.cleanup();
          return;
        }

        setNumPages(pdfDoc.numPages);

        const availableWidth = Math.max(300, container.clientWidth - 32);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        for (let pageNumber = 1; pageNumber <= pdfDoc.numPages; pageNumber += 1) {
          if (cancelled) break;
          const page = await pdfDoc.getPage(pageNumber);
          if (cancelled) break;

          const baseViewport = page.getViewport({ scale: 1 });
          const fitScale = Math.min(availableWidth / baseViewport.width, 1.55);
          const effectiveScale = fitScale * zoom;
          const viewport = page.getViewport({ scale: effectiveScale });

          const pageWrapper = document.createElement('div');
          pageWrapper.className =
            'mx-auto mb-5 overflow-hidden rounded-lg border border-slate-700/70 bg-white shadow-xl';
          pageWrapper.style.width = `${Math.floor(viewport.width)}px`;

          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          canvas.width = Math.floor(viewport.width * dpr);
          canvas.height = Math.floor(viewport.height * dpr);
          canvas.style.width = `${Math.floor(viewport.width)}px`;
          canvas.style.height = `${Math.floor(viewport.height)}px`;
          canvas.style.display = 'block';

          if (ctx) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            await page.render({
              canvasContext: ctx,
              viewport,
              canvas,
            }).promise;
          }

          const footerLabel = document.createElement('div');
          footerLabel.className =
            'border-t border-slate-200 bg-slate-100 px-3 py-1.5 text-right font-mono text-[11px] text-slate-600';
          footerLabel.textContent = `Page ${pageNumber} of ${pdfDoc.numPages}`;

          pageWrapper.appendChild(canvas);
          pageWrapper.appendChild(footerLabel);
          container.appendChild(pageWrapper);
        }

        await pdfDoc.cleanup();
      } catch (err) {
        if (!cancelled) {
          setRenderError(
            err instanceof Error ? err.message : 'Unable to render PDF pages.'
          );
        }
      }
    };

    renderAllPages();

    return () => {
      cancelled = true;
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [pdfBytes, zoom, isExpanded]);

  const relatedDocs = getRelatedDocuments(doc, allDocs, 3);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Back navigation */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-900/80 px-3.5 py-2 text-sm font-medium text-slate-200 hover:border-blue-500/50 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Library
        </button>

        <div className="flex items-center gap-2 text-xs text-slate-400">
          <span>{doc.category}</span>
          <span aria-hidden="true">/</span>
          <span>Class {doc.classLevel}</span>
          <span aria-hidden="true">/</span>
          <span className="text-slate-200">{doc.subject}</span>
        </div>
      </div>

      {/* Document details & action header */}
      <section className="surface-glass mb-8 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-3xl">
            <div className="mb-2 flex flex-wrap items-center gap-2.5 text-xs font-medium text-blue-300">
              <span>{doc.category}</span>
              {doc.subCategory && (
                <>
                  <span aria-hidden="true" className="text-slate-600">
                    ·
                  </span>
                  <span>{doc.subCategory}</span>
                </>
              )}
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span>Class {doc.classLevel}</span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span>{doc.subject}</span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span className="font-mono tabular-nums">Year {doc.year}</span>
            </div>

            <h1 className="font-display text-balance text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {doc.title}
            </h1>

            <p className="mt-3 text-sm leading-relaxed text-slate-300 sm:text-base">
              {doc.description}
            </p>

            {doc.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                <span className="font-medium text-slate-500">Topics:</span>
                {doc.tags.map((tag, idx) => (
                  <span key={tag} className="inline-flex items-center gap-3">
                    <span className="text-slate-300">{tag}</span>
                    {idx < doc.tags.length - 1 && (
                      <span aria-hidden="true" className="text-slate-600">
                        ·
                      </span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-col gap-3 sm:flex-row lg:flex-col lg:items-end">
            <button
              type="button"
              onClick={() => onDownload(doc)}
              data-testid="viewer-download-btn"
              className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3 text-sm font-semibold text-white shadow-lg hover:from-blue-500 hover:to-violet-500 transition-colors"
            >
              <Download className="h-4 w-4" />
              Download Free PDF
            </button>

            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400 tabular-nums">
              <span data-testid="viewer-download-count">
                {doc.downloads.toLocaleString()} downloads
              </span>
              {doc.fileSize > 0 ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{formatBytes(doc.fileSize)}</span>
                </>
              ) : externalUrls ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{externalUrls.isGoogleDrive ? 'Google Drive PDF' : 'External PDF'}</span>
                </>
              ) : null}
              {numPages > 0 ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    {numPages} {numPages === 1 ? 'page' : 'pages'}
                  </span>
                </>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* Embedded PDF Previewer */}
      <section
        aria-label="Embedded PDF Viewer"
        className={`surface-glass overflow-hidden rounded-2xl ${
          isExpanded ? 'fixed inset-3 z-50 flex flex-col bg-[#080c18]' : 'mb-14'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-slate-900/80 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5 text-sm font-medium text-slate-200 min-w-0">
            <FileText className="h-4 w-4 text-blue-400 shrink-0" />
            <span className="truncate">{doc.fileName}</span>
            {numPages > 0 && (
              <span className="hidden font-mono text-xs text-slate-400 sm:inline tabular-nums">
                ({numPages} {numPages === 1 ? 'page' : 'pages'})
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {!externalUrls && (
              <div className="flex items-center rounded-lg border border-slate-700 bg-slate-800/80">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
                  aria-label="Zoom out PDF"
                  className="px-2.5 py-1.5 text-slate-200 hover:text-white"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="px-2 font-mono text-xs text-slate-300 tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
                  aria-label="Zoom in PDF"
                  className="px-2.5 py-1.5 text-slate-200 hover:text-white"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {externalUrls ? (
              <a
                href={externalUrls.openUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/60 hover:text-white transition-colors"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                {externalUrls.isGoogleDrive ? 'Open in Drive' : 'Open PDF Link'}
              </a>
            ) : (
              blobUrl && (
                <a
                  href={blobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/60 hover:text-white transition-colors"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Open Raw PDF
                </a>
              )
            )}
            <button
              type="button"
              onClick={() => setIsExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/60 hover:text-white transition-colors"
            >
              {isExpanded ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  Exit Fullscreen
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  Expand Viewer
                </>
              )}
            </button>
          </div>
        </div>

        <div
          className={`overflow-y-auto bg-[#0a0f1e] p-4 sm:p-6 ${
            isExpanded ? 'flex-1' : 'h-[540px] sm:h-[680px]'
          }`}
        >
          {externalUrls ? (
            <iframe
              src={externalUrls.previewUrl}
              title={doc.title}
              allow="autoplay"
              data-testid="pdf-drive-iframe"
              className="h-full w-full rounded-lg border border-slate-700/70 bg-white"
            />
          ) : (
            <>
              {loadingBlob && (
                <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                  <div className="h-8 w-8 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
                  <p className="text-sm text-slate-300">Loading PDF preview...</p>
                </div>
              )}

              {!loadingBlob && renderError && (
                <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
                  <p className="text-sm font-medium text-rose-300">{renderError}</p>
                  {blobUrl && (
                    <button
                      type="button"
                      onClick={() => onDownload(doc)}
                      className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
                    >
                      <Download className="h-4 w-4" />
                      Download PDF Instead
                    </button>
                  )}
                </div>
              )}

              <div
                ref={pagesContainerRef}
                data-testid="pdf-canvas-pages"
                className={loadingBlob || renderError ? 'hidden' : 'w-full'}
              />
            </>
          )}
        </div>
      </section>

      {/* Related Resources */}
      {relatedDocs.length > 0 && (
        <section aria-labelledby="related-heading">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <h2 id="related-heading" className="font-display text-2xl font-bold text-white">
                Related Study Resources
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Recommended papers and notes matching Class {doc.classLevel} and {doc.subject}.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {relatedDocs.map((related) => (
              <ResourceCard
                key={related.id}
                doc={related}
                onOpen={onSelectDoc}
                onDownload={onDownload}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
