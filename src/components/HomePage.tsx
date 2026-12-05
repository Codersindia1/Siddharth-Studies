import { useMemo, useState, type FormEvent } from 'react';
import {
  ArrowDownRight,
  Atom,
  Award,
  BookMarked,
  BookOpen,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  Layers,
  RotateCcw,
  Search,
  TrendingUp,
} from 'lucide-react';
import {
  CLASS_LEVELS,
  PDF_CATEGORIES,
  type LibraryFilters,
  type PdfCategory,
  type PdfDocumentMeta,
} from '../types/library';
import {
  computeLibraryStats,
  filterAndSortDocuments,
  getFeaturedDocuments,
  getNextToppersDocuments,
  getPhysicsWallahDocuments,
  getPopularDocuments,
  getRecentDocuments,
} from '../utils/libraryLogic';
import { HeroScene3D } from './HeroScene3D';
import { ResourceCard } from './ResourceCard';

interface HomePageProps {
  documents: PdfDocumentMeta[];
  loading: boolean;
  error: string | null;
  filters: LibraryFilters;
  onFiltersChange: (next: LibraryFilters) => void;
  onOpenDocument: (id: string) => void;
  onDownloadDocument: (doc: PdfDocumentMeta) => void;
  onRetryLoad: () => void;
}

const CATEGORY_DESCRIPTIONS: Record<PdfCategory, string> = {
  'Next Toppers Papers': 'High-yield sample papers and board mock sets curated for top scorers.',
  'Physics Wallah Papers': 'PW Udaan, Victory, and Arjuna batch sample papers and practice sheets.',
  'CBSE Sample Papers': 'Official board blueprint papers with competency questions and marking keys.',
  'Previous Year Papers': 'Solved past board examination sets with examiner value points.',
  'Practice Papers': 'Timed chapter and full-syllabus practice tests for speed and accuracy.',
  'Question Banks': 'Structured chapter-wise numericals, derivations, and case-based problems.',
  'Notes & Study Materials': 'Concise formula sheets, concept maps, and quick revision notes.',
  'Other PDFs': 'Formula handbooks, reference tables, and supplementary study guides.',
};

function CategoryIcon({ category }: { category: PdfCategory }) {
  switch (category) {
    case 'Next Toppers Papers':
      return <Award className="h-5 w-5 text-blue-400" />;
    case 'Physics Wallah Papers':
      return <Atom className="h-5 w-5 text-violet-400" />;
    case 'CBSE Sample Papers':
      return <FileText className="h-5 w-5 text-sky-400" />;
    case 'Previous Year Papers':
      return <BookMarked className="h-5 w-5 text-indigo-400" />;
    case 'Practice Papers':
      return <FileSpreadsheet className="h-5 w-5 text-blue-300" />;
    case 'Question Banks':
      return <Layers className="h-5 w-5 text-purple-400" />;
    case 'Notes & Study Materials':
      return <BookOpen className="h-5 w-5 text-cyan-400" />;
    default:
      return <FolderOpen className="h-5 w-5 text-slate-300" />;
  }
}

export function HomePage({
  documents,
  loading,
  error,
  filters,
  onFiltersChange,
  onOpenDocument,
  onDownloadDocument,
  onRetryLoad,
}: HomePageProps) {
  const [heroSearchInput, setHeroSearchInput] = useState(filters.query);
  const [hovered3dLabel, setHovered3dLabel] = useState<string | null>(null);

  const stats = useMemo(() => computeLibraryStats(documents), [documents]);
  const nextToppersDocs = useMemo(() => getNextToppersDocuments(documents, 6), [documents]);
  const physicsWallahDocs = useMemo(() => getPhysicsWallahDocuments(documents, 6), [documents]);
  const featuredDocs = useMemo(() => getFeaturedDocuments(documents, 3), [documents]);
  const recentDocs = useMemo(() => getRecentDocuments(documents, 3), [documents]);
  const popularDocs = useMemo(() => getPopularDocuments(documents, 3), [documents]);
  const filteredDocs = useMemo(
    () => filterAndSortDocuments(documents, filters),
    [documents, filters]
  );

  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    for (const d of documents) set.add(d.subject);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [documents]);

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    for (const d of documents) set.add(d.year);
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [documents]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleHeroSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    onFiltersChange({ ...filters, query: heroSearchInput });
    scrollToSection('library-explorer');
  };

  const handleSelectCategory = (category: PdfCategory) => {
    onFiltersChange({ ...filters, category });
    scrollToSection('library-explorer');
  };

  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.classLevel !== 'all' ||
    filters.subject !== 'all' ||
    filters.category !== 'all' ||
    filters.year !== 'all';

  const resetFilters = () => {
    setHeroSearchInput('');
    onFiltersChange({
      query: '',
      classLevel: 'all',
      subject: 'all',
      category: 'all',
      year: 'all',
      sortBy: 'recent',
    });
  };

  return (
    <main>
      {/* Interactive 3D Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80 bg-[#060913]">
        <HeroScene3D
          onSelectCategory={handleSelectCategory}
          onHoverLabel={setHovered3dLabel}
        />

        {/* Contrast scrim over left side so hero typography remains crisp while 3D books shine */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060913]/85 via-[#060913]/75 to-[#060913]/90 md:bg-gradient-to-r md:from-[#060913] md:via-[#060913]/45 md:to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#060913] to-transparent"
        />

        <div className="relative z-10 mx-auto flex min-h-[540px] max-w-7xl flex-col justify-center px-4 py-16 sm:px-6 lg:min-h-[610px] lg:px-8">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-blue-300">
              Your Free Library. Your Smarter Future.
            </p>

            <h1 className="font-display text-balance mt-3 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Everything You Need to{' '}
              <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-violet-400 bg-clip-text text-transparent">
                Ace Your Exams.
              </span>
            </h1>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Free access to Next Toppers sample papers, CBSE Class 10 resources, previous year
              question papers, question banks, and chapter-wise notes — ready to preview and
              download instantly.
            </p>

            {/* Hero Search Bar */}
            <form
              onSubmit={handleHeroSearchSubmit}
              className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={heroSearchInput}
                  onChange={(e) => {
                    setHeroSearchInput(e.target.value);
                    onFiltersChange({ ...filters, query: e.target.value });
                  }}
                  placeholder="Search Maths, Next Toppers, Class 10..."
                  aria-label="Search study PDFs"
                  className="w-full rounded-xl border border-slate-700/90 bg-[#0b1120]/95 py-3.5 pl-11 pr-4 text-sm text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 py-3.5 text-sm font-semibold text-white whitespace-nowrap shrink-0 shadow-lg hover:from-blue-500 hover:to-violet-500 transition-colors"
              >
                Explore Resources
                <ArrowDownRight className="h-4 w-4" />
              </button>
            </form>

            {/* Quick library summary metrics & 3D object hover caption */}
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-800/80 pt-5 text-xs text-slate-300">
              <div className="flex flex-wrap items-center gap-4 tabular-nums">
                <span>
                  <strong className="font-semibold text-white">{stats.totalDocuments}</strong> Free
                  PDFs
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span>
                  <strong className="font-semibold text-white">
                    {stats.totalDownloads.toLocaleString()}
                  </strong>{' '}
                  Downloads
                </span>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span>Classes 9 – 12</span>
              </div>

              <p className="text-xs font-medium text-blue-300" aria-live="polite">
                {hovered3dLabel ?? 'Hover or click floating 3D books to jump to a category'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Error / Loading states */}
      {error && (
        <div className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-950/40 p-5 text-sm text-rose-200 sm:flex-row sm:items-center"
          >
            <span>{error}</span>
            <button
              type="button"
              onClick={onRetryLoad}
              className="rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-500"
            >
              Retry Loading
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-80 animate-pulse rounded-xl border border-slate-800 bg-slate-900/60"
              />
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* Categories Section */}
          <section
            id="categories-section"
            aria-labelledby="categories-heading"
            className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8"
          >
            <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 id="categories-heading" className="font-display text-2xl font-bold text-white sm:text-3xl">
                  Browse by Resource Category
                </h2>
                <p className="mt-1.5 text-sm text-slate-400">
                  Organized collections tailored for board preparation and daily revision.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetFilters();
                  scrollToSection('library-explorer');
                }}
                className="self-start text-sm font-medium text-blue-400 hover:text-blue-300 sm:self-auto"
              >
                View all resources →
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PDF_CATEGORIES.map((category) => {
                const count = stats.categoryCounts[category] ?? 0;
                const isActive = filters.category === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => handleSelectCategory(category)}
                    className={`surface-glass-interactive flex flex-col items-start rounded-xl p-5 text-left ${
                      isActive ? 'border-blue-500/70 bg-blue-950/35' : ''
                    }`}
                  >
                    <div className="mb-3 flex w-full items-center justify-between">
                      <CategoryIcon category={category} />
                      <span className="font-mono text-xs text-slate-400 tabular-nums">
                        {count} {count === 1 ? 'PDF' : 'PDFs'}
                      </span>
                    </div>
                    <h3 className="font-display text-base font-semibold text-white">
                      {category}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
                      {CATEGORY_DESCRIPTIONS[category]}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Dedicated NEXT TOPPERS Section */}
          <section
            id="next-toppers-section"
            aria-labelledby="next-toppers-heading"
            className="border-t border-slate-800/70 bg-[#080d1a]/60 py-14"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="flex items-start gap-3">
                  <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-blue-500/30 bg-blue-950/50 text-blue-400">
                    <Award className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="next-toppers-heading"
                      className="font-display text-2xl font-bold text-white sm:text-3xl"
                    >
                      NEXT TOPPERS
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Dedicated collection of Next Toppers sample papers, Abhay series mocks, and board revision sets.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectCategory('Next Toppers Papers')}
                  className="self-start text-sm font-medium text-blue-400 hover:text-blue-300 sm:self-auto whitespace-nowrap"
                >
                  Filter Next Toppers ({nextToppersDocs.length}) →
                </button>
              </div>

              {nextToppersDocs.length === 0 ? (
                <div className="surface-glass rounded-2xl p-8 text-center text-sm text-slate-400">
                  No Next Toppers PDFs uploaded yet. Add them from the Admin Dashboard under &ldquo;Next Toppers Papers&rdquo;.
                </div>
              ) : (
                <div
                  data-testid="next-toppers-grid"
                  className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
                >
                  {nextToppersDocs.map((doc) => (
                    <ResourceCard
                      key={`nt-${doc.id}`}
                      doc={doc}
                      onOpen={onOpenDocument}
                      onDownload={onDownloadDocument}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Dedicated PHYSICS WALLAH Section */}
          <section
            id="physics-wallah-section"
            aria-labelledby="physics-wallah-heading"
            className="border-t border-slate-800/70 py-14"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="flex items-start gap-3">
                  <div className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-950/50 text-violet-400">
                    <Atom className="h-5 w-5" />
                  </div>
                  <div>
                    <h2
                      id="physics-wallah-heading"
                      className="font-display text-2xl font-bold text-white sm:text-3xl"
                    >
                      PHYSICS WALLAH
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Dedicated PW collection featuring Udaan, Victory, and Arjuna batch papers, question banks, and formula sheets.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleSelectCategory('Physics Wallah Papers')}
                  className="self-start text-sm font-medium text-violet-400 hover:text-violet-300 sm:self-auto whitespace-nowrap"
                >
                  Filter Physics Wallah ({physicsWallahDocs.length}) →
                </button>
              </div>

              {physicsWallahDocs.length === 0 ? (
                <div className="surface-glass rounded-2xl p-8 text-center text-sm text-slate-400">
                  No Physics Wallah PDFs uploaded yet. Add them from the Admin Dashboard under &ldquo;Physics Wallah Papers&rdquo;.
                </div>
              ) : (
                <div
                  data-testid="physics-wallah-grid"
                  className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
                >
                  {physicsWallahDocs.map((doc) => (
                    <ResourceCard
                      key={`pw-${doc.id}`}
                      doc={doc}
                      onOpen={onOpenDocument}
                      onDownload={onDownloadDocument}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Featured PDFs */}
          {featuredDocs.length > 0 && (
            <section
              id="featured-section"
              aria-labelledby="featured-heading"
              className="border-t border-slate-800/70 bg-[#080d1a]/60 py-14"
            >
              <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-8">
                  <h2 id="featured-heading" className="font-display text-2xl font-bold text-white sm:text-3xl">
                    Featured Exam Papers
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-400">
                    Hand-picked board papers and question banks recommended for exam readiness.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {featuredDocs.map((doc) => (
                    <ResourceCard
                      key={doc.id}
                      doc={doc}
                      onOpen={onOpenDocument}
                      onDownload={onDownloadDocument}
                    />
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Full Filterable Library Explorer */}
          <section
            id="library-explorer"
            aria-labelledby="explorer-heading"
            className="border-t border-slate-800/70 py-14"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                  <h2 id="explorer-heading" className="font-display text-2xl font-bold text-white sm:text-3xl">
                    Complete PDF Library
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-400 tabular-nums">
                    Showing {filteredDocs.length} of {documents.length} free study resources
                  </p>
                </div>

                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500/60 hover:text-white"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Filters
                  </button>
                )}
              </div>

              {/* Filter Control Bar */}
              <div className="surface-glass mb-8 rounded-2xl p-4 sm:p-5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                  <div className="lg:col-span-2">
                    <label htmlFor="library-search" className="mb-1 block text-xs text-slate-400">
                      Search Keywords
                    </label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="library-search"
                        type="search"
                        value={filters.query}
                        onChange={(e) => {
                          setHeroSearchInput(e.target.value);
                          onFiltersChange({ ...filters, query: e.target.value });
                        }}
                        placeholder="Title, topic, or tag..."
                        className="w-full rounded-lg border border-slate-700 bg-slate-950/90 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="filter-class" className="mb-1 block text-xs text-slate-400">
                      Class
                    </label>
                    <select
                      id="filter-class"
                      value={filters.classLevel}
                      onChange={(e) =>
                        onFiltersChange({ ...filters, classLevel: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                    >
                      <option value="all">All Classes</option>
                      {CLASS_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          Class {lvl}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="filter-subject" className="mb-1 block text-xs text-slate-400">
                      Subject
                    </label>
                    <select
                      id="filter-subject"
                      value={filters.subject}
                      onChange={(e) =>
                        onFiltersChange({ ...filters, subject: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                    >
                      <option value="all">All Subjects</option>
                      {availableSubjects.map((subj) => (
                        <option key={subj} value={subj}>
                          {subj}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="filter-category" className="mb-1 block text-xs text-slate-400">
                      Category
                    </label>
                    <select
                      id="filter-category"
                      value={filters.category}
                      onChange={(e) =>
                        onFiltersChange({ ...filters, category: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                    >
                      <option value="all">All Categories</option>
                      {PDF_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="filter-year" className="mb-1 block text-xs text-slate-400">
                      Year & Sort
                    </label>
                    <div className="flex gap-2">
                      <select
                        id="filter-year"
                        aria-label="Filter by year"
                        value={filters.year}
                        onChange={(e) =>
                          onFiltersChange({ ...filters, year: e.target.value })
                        }
                        className="w-1/2 rounded-lg border border-slate-700 bg-slate-950/90 px-2 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                      >
                        <option value="all">All Years</option>
                        {availableYears.map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Sort resources"
                        value={filters.sortBy}
                        onChange={(e) =>
                          onFiltersChange({
                            ...filters,
                            sortBy: e.target.value as LibraryFilters['sortBy'],
                          })
                        }
                        className="w-1/2 rounded-lg border border-slate-700 bg-slate-950/90 px-2 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                      >
                        <option value="recent">Newest</option>
                        <option value="popular">Popular</option>
                        <option value="title">A–Z</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {filteredDocs.length === 0 ? (
                <div className="surface-glass rounded-2xl p-12 text-center">
                  <FileText className="mx-auto mb-3 h-10 w-10 text-slate-500" />
                  <h3 className="font-display text-lg font-semibold text-white">
                    No matching study PDFs found
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-400">
                    Try adjusting your class, subject, year, or keyword filters to see more
                    resources.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-500"
                  >
                    Clear All Filters
                  </button>
                </div>
              ) : (
                <div
                  data-testid="library-results-grid"
                  className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
                >
                  {filteredDocs.map((doc) => (
                    <ResourceCard
                      key={doc.id}
                      doc={doc}
                      onOpen={onOpenDocument}
                      onDownload={onDownloadDocument}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Recently Added & Popular Downloads */}
          <section
            id="popular-section"
            aria-label="Recent and popular study resources"
            className="border-t border-slate-800/70 bg-[#080d1a]/60 py-14"
          >
            <div className="mx-auto max-w-7xl space-y-14 px-4 sm:px-6 lg:px-8">
              <div>
                <div className="mb-6 flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white">
                      Recently Added PDFs
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Latest papers, question banks, and study notes added to the library.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {recentDocs.map((doc) => (
                    <ResourceCard
                      key={`recent-${doc.id}`}
                      doc={doc}
                      onOpen={onOpenDocument}
                      onDownload={onDownloadDocument}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-6 flex items-center gap-2.5">
                  <TrendingUp className="h-5 w-5 text-blue-400" />
                  <div>
                    <h2 className="font-display text-2xl font-bold text-white">
                      Popular Downloads
                    </h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Most downloaded sample papers and formula sheets by students.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {popularDocs.map((doc) => (
                    <ResourceCard
                      key={`popular-${doc.id}`}
                      doc={doc}
                      onOpen={onOpenDocument}
                      onDownload={onDownloadDocument}
                    />
                  ))}
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </main>
  );
}
