import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  currentView: 'home' | 'viewer' | 'admin';
  onNavigateHome: (sectionId?: string) => void;
  onNavigateAdmin: () => void;
}

export function Navbar({ currentView, onNavigateHome, onNavigateAdmin }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleSectionClick = (sectionId?: string) => {
    setMobileOpen(false);
    onNavigateHome(sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#060913]/92">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line text-based brand logo */}
        <button
          type="button"
          onClick={() => handleSectionClick()}
          className="font-display text-left text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
        >
          Siddharth{' '}
          <span className="bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
            Studies
          </span>
        </button>

        {/* Zone 2: 5 single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
        >
          <button
            type="button"
            onClick={() => handleSectionClick('next-toppers-section')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            Next Toppers
          </button>
          <button
            type="button"
            onClick={() => handleSectionClick('physics-wallah-section')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            Physics Wallah
          </button>
          <button
            type="button"
            onClick={() => handleSectionClick('categories-section')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            Categories
          </button>
          <button
            type="button"
            onClick={() => handleSectionClick('library-explorer')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            Library
          </button>
          <button
            type="button"
            onClick={() => handleSectionClick('popular-section')}
            className="whitespace-nowrap shrink-0 py-1 hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-400"
          >
            Popular
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {currentView === 'admin' ? (
            <button
              type="button"
              onClick={() => handleSectionClick()}
              className="hidden sm:inline-flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-sm font-semibold text-slate-100 whitespace-nowrap shrink-0 hover:border-blue-500/50 hover:text-white transition-colors"
            >
              Back to Library
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigateAdmin();
              }}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white whitespace-nowrap shrink-0 shadow-sm hover:from-blue-500 hover:to-violet-500 transition-colors"
            >
              Admin Dashboard
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/80 text-slate-200 md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-800/80 bg-[#080d1c] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => handleSectionClick('next-toppers-section')}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-slate-800/60"
            >
              Next Toppers
            </button>
            <button
              type="button"
              onClick={() => handleSectionClick('physics-wallah-section')}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-slate-800/60"
            >
              Physics Wallah
            </button>
            <button
              type="button"
              onClick={() => handleSectionClick('categories-section')}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-slate-800/60"
            >
              Categories
            </button>
            <button
              type="button"
              onClick={() => handleSectionClick('library-explorer')}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-slate-800/60"
            >
              Library
            </button>
            <button
              type="button"
              onClick={() => handleSectionClick('popular-section')}
              className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-slate-800/60"
            >
              Popular
            </button>
            <div className="mt-2 pt-2 border-t border-slate-800">
              {currentView === 'admin' ? (
                <button
                  type="button"
                  onClick={() => handleSectionClick()}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Back to Library
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigateAdmin();
                  }}
                  className="w-full rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white"
                >
                  Admin Dashboard
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
