import { useCallback, useEffect, useState } from 'react';
import type { LibraryFilters, PdfCategory, PdfDocumentMeta } from './types/library';
import {
  getAllDocumentsMeta,
  getDocumentBlob,
  incrementDocumentDownloads,
} from './storage/indexedDb';
import { resolveExternalPdfUrls } from './utils/libraryLogic';
import { Navbar } from './components/Navbar';
import { HomePage } from './components/HomePage';
import { PdfViewerPage } from './components/PdfViewerPage';
import { AdminDashboard } from './components/AdminDashboard';
import { Footer } from './components/Footer';

type ActiveRoute =
  | { view: 'home' }
  | { view: 'viewer'; docId: string }
  | { view: 'admin' };

const DEFAULT_FILTERS: LibraryFilters = {
  query: '',
  classLevel: 'all',
  subject: 'all',
  category: 'all',
  year: 'all',
  sortBy: 'recent',
};

export default function App() {
  const [route, setRoute] = useState<ActiveRoute>({ view: 'home' });
  const [documents, setDocuments] = useState<PdfDocumentMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<LibraryFilters>(DEFAULT_FILTERS);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const docs = await getAllDocumentsMeta();
      setDocuments(docs);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to load PDF library from IndexedDB.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const navigateHome = (sectionId?: string) => {
    setRoute({ view: 'home' });
    if (sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({
          behavior: 'smooth',
          block: 'start',
        });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navigateViewer = (docId: string) => {
    setRoute({ view: 'viewer', docId });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateAdmin = () => {
    setRoute({ view: 'admin' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCategoryFromFooter = (category: PdfCategory) => {
    setFilters((prev) => ({ ...prev, category }));
    navigateHome('library-explorer');
  };

  const handleDownloadDocument = async (doc: PdfDocumentMeta) => {
    try {
      if (doc.externalUrl) {
        const { downloadUrl } = resolveExternalPdfUrls(doc.externalUrl);
        const anchor = document.createElement('a');
        anchor.href = downloadUrl;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        anchor.download = doc.fileName.toLowerCase().endsWith('.pdf')
          ? doc.fileName
          : `${doc.fileName}.pdf`;
        document.body.appendChild(anchor);
        anchor.click();
        document.body.removeChild(anchor);

        const updated = await incrementDocumentDownloads(doc.id, doc);
        if (updated) {
          setDocuments((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item))
          );
        }
        setToastMessage(`Downloading "${doc.title}"`);
        return;
      }

      const blob = await getDocumentBlob(doc.id, doc.staticPdfUrl);
      if (!blob) {
        setToastMessage('Unable to locate PDF file.');
        return;
      }

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = doc.fileName.toLowerCase().endsWith('.pdf')
        ? doc.fileName
        : `${doc.fileName}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);

      const updated = await incrementDocumentDownloads(doc.id, doc);
      if (updated) {
        setDocuments((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      }
      setToastMessage(`Downloading "${doc.title}"`);
    } catch (err) {
      setToastMessage(
        err instanceof Error ? err.message : 'Download failed. Please try again.'
      );
    }
  };

  const activeDoc =
    route.view === 'viewer'
      ? documents.find((d) => d.id === route.docId) ?? null
      : null;

  return (
    <div className="flex min-h-screen flex-col bg-[#060913] text-slate-100">
      <Navbar
        currentView={route.view}
        onNavigateHome={navigateHome}
        onNavigateAdmin={navigateAdmin}
      />

      <div className="flex-1">
        {route.view === 'home' && (
          <HomePage
            documents={documents}
            loading={loading}
            error={error}
            filters={filters}
            onFiltersChange={setFilters}
            onOpenDocument={navigateViewer}
            onDownloadDocument={handleDownloadDocument}
            onRetryLoad={loadDocuments}
          />
        )}

        {route.view === 'viewer' && (
          activeDoc ? (
            <PdfViewerPage
              doc={activeDoc}
              allDocs={documents}
              onBack={() => navigateHome('library-explorer')}
              onSelectDoc={navigateViewer}
              onDownload={handleDownloadDocument}
            />
          ) : (
            <main className="mx-auto max-w-3xl px-4 py-20 text-center">
              <h1 className="font-display text-2xl font-bold text-white">
                Document Not Found
              </h1>
              <p className="mt-2 text-sm text-slate-400">
                This PDF may have been removed from local IndexedDB storage.
              </p>
              <button
                type="button"
                onClick={() => navigateHome()}
                className="mt-6 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white"
              >
                Return to Library
              </button>
            </main>
          )
        )}

        {route.view === 'admin' && (
          <AdminDashboard
            documents={documents}
            isAuthenticated={adminAuthenticated}
            onLoginSuccess={() => setAdminAuthenticated(true)}
            onLogout={() => setAdminAuthenticated(false)}
            onRefreshDocs={loadDocuments}
            onPreviewDoc={navigateViewer}
          />
        )}
      </div>

      <Footer
        onSelectCategory={handleSelectCategoryFromFooter}
        onNavigateAdmin={navigateAdmin}
        onNavigateHome={() => navigateHome()}
      />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-5 z-50 rounded-xl border border-blue-500/40 bg-[#0d1428] px-4 py-3 text-xs font-medium text-blue-100 shadow-2xl"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
