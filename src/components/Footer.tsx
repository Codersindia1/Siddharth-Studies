import { PDF_CATEGORIES, type PdfCategory } from '../types/library';

interface FooterProps {
  onSelectCategory: (category: PdfCategory) => void;
  onNavigateAdmin: () => void;
  onNavigateHome: () => void;
}

export function Footer({ onSelectCategory, onNavigateAdmin, onNavigateHome }: FooterProps) {
  return (
    <footer className="border-t border-slate-800/80 bg-[#050811] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
          <div>
            <button
              type="button"
              onClick={onNavigateHome}
              className="font-display text-xl font-bold tracking-tight text-white"
            >
              Siddharth{' '}
              <span className="bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
                Studies
              </span>
            </button>
            <p className="mt-2 text-sm font-medium text-blue-300">
              Your Free Library. Your Smarter Future.
            </p>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-slate-400">
              Free educational PDF library for Class 9–12 students. Uploaded PDFs are stored
              locally in your browser via IndexedDB (no cloud database or subscriptions required).
            </p>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white">Library Categories</h3>
            <ul className="mt-3 grid grid-cols-1 gap-2 text-xs text-slate-400 sm:grid-cols-2">
              {PDF_CATEGORIES.map((category) => (
                <li key={category}>
                  <button
                    type="button"
                    onClick={() => onSelectCategory(category)}
                    className="text-left hover:text-blue-300 transition-colors"
                  >
                    {category}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="font-display text-sm font-semibold text-white">Library Management</h3>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              Need to upload Next Toppers papers, CBSE sample papers, or chapter notes? Open the
              password-protected Admin Dashboard to manage documents on this browser.
            </p>
            <button
              type="button"
              onClick={onNavigateAdmin}
              className="mt-4 inline-flex items-center rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500/60 hover:text-white transition-colors"
            >
              Open Admin Dashboard
            </button>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-800/80 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} Siddharth Studies. Free Educational Resources.</p>
          <p>Local IndexedDB Browser Storage · No Paywalls</p>
        </div>
      </div>
    </footer>
  );
}
