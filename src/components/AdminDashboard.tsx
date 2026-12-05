import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FileUp,
  Info,
  Link2,
  Lock,
  LogOut,
  RotateCcw,
  Search,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react';
import {
  CLASS_LEVELS,
  PDF_CATEGORIES,
  SUB_CATEGORY_SUGGESTIONS,
  SUBJECT_LIST,
  YEAR_OPTIONS,
  type ClassLevel,
  type DocumentFormInput,
  type PdfCategory,
  type PdfDocumentMeta,
} from '../types/library';
import {
  deleteDocumentById,
  resetStarterLibrary,
  saveNewDocument,
  updateAdminPasscode,
  updateDocumentMeta,
  verifyAdminPasscode,
} from '../storage/indexedDb';
import {
  buildManifestEntrySnippet,
  computeLibraryStats,
  formatBytes,
  normalizeTags,
  validateDocumentInput,
} from '../utils/libraryLogic';

interface AdminDashboardProps {
  documents: PdfDocumentMeta[];
  isAuthenticated: boolean;
  onLoginSuccess: () => void;
  onLogout: () => void;
  onRefreshDocs: () => Promise<void>;
  onPreviewDoc: (id: string) => void;
}

const INITIAL_FORM: DocumentFormInput = {
  title: '',
  description: '',
  classLevel: '10',
  subject: 'Mathematics',
  category: 'Next Toppers Papers',
  subCategory: '',
  year: '2026',
  tagsRaw: '',
  featured: false,
  sourceMode: 'link',
  externalUrl: '',
};

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read thumbnail image.'));
    reader.readAsDataURL(file);
  });
}

export function AdminDashboard({
  documents,
  isAuthenticated,
  onLoginSuccess,
  onLogout,
  onRefreshDocs,
  onPreviewDoc,
}: AdminDashboardProps) {
  // Login state
  const [passcodeInput, setPasscodeInput] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Upload form state
  const [form, setForm] = useState<DocumentFormInput>(INITIAL_FORM);
  const [customSubject, setCustomSubject] = useState('');
  const [selectedPdfFile, setSelectedPdfFile] = useState<File | null>(null);
  const [thumbnailDataUrl, setThumbnailDataUrl] = useState<string | undefined>(undefined);
  const [thumbnailName, setThumbnailName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  // Manage list state
  const [adminSearch, setAdminSearch] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Edit modal state
  const [editingDoc, setEditingDoc] = useState<PdfDocumentMeta | null>(null);
  const [editForm, setEditForm] = useState<DocumentFormInput>(INITIAL_FORM);
  const [editCustomSubject, setEditCustomSubject] = useState('');
  const [editPdfFile, setEditPdfFile] = useState<File | null>(null);
  const [editThumbnailUrl, setEditThumbnailUrl] = useState<string | undefined>(undefined);
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Passcode update state
  const [newPasscode, setNewPasscode] = useState('');
  const [passcodeStatus, setPasscodeStatus] = useState<string | null>(null);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!passcodeInput.trim()) {
      setAuthError('Please enter your admin passcode.');
      return;
    }
    setAuthLoading(true);
    try {
      const ok = await verifyAdminPasscode(passcodeInput.trim());
      if (ok) {
        setPasscodeInput('');
        onLoginSuccess();
      } else {
        setAuthError('Incorrect passcode. Please check your passcode and try again.');
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Unable to verify passcode.');
    } finally {
      setAuthLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <main className="mx-auto flex min-h-[72vh] max-w-lg items-center px-4 py-12 sm:px-6">
        <div className="surface-glass w-full rounded-2xl p-6 sm:p-8">
          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600/20 text-blue-400 border border-blue-500/30">
              <Lock className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold text-white">
                Siddharth Studies Admin
              </h1>
              <p className="text-xs text-slate-400">
                Sign in to upload, edit, and manage PDF study materials
              </p>
            </div>
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-passcode-input"
                className="mb-1.5 block text-sm font-medium text-slate-200"
              >
                Admin Passcode
              </label>
              <div className="relative">
                <input
                  id="admin-passcode-input"
                  type={showPasscode ? 'text' : 'password'}
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Enter admin passcode"
                  autoComplete="current-password"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/90 px-4 py-3 pr-11 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((prev) => !prev)}
                  aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {authError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-colors"
            >
              {authLoading ? 'Verifying...' : 'Unlock Admin Dashboard'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const stats = computeLibraryStats(documents);

  const handleThumbnailChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Thumbnail must be an image file (PNG, JPG, WebP).');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setThumbnailDataUrl(dataUrl);
      setThumbnailName(file.name);
      setUploadError(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to read thumbnail.');
    }
  };

  const handleUploadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    setUploadSuccess(null);

    const resolvedSubject =
      form.subject === 'Other' && customSubject.trim() ? customSubject.trim() : form.subject;
    const isLinkMode = (form.sourceMode ?? 'link') === 'link';
    const payloadInput: DocumentFormInput = {
      ...form,
      subject: resolvedSubject,
      sourceMode: isLinkMode ? 'link' : 'file',
    };

    const validationError = validateDocumentInput(payloadInput, {
      requireFile: !isLinkMode,
      file: selectedPdfFile,
    });
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    if (!isLinkMode && !selectedPdfFile) return;

    setUploading(true);
    try {
      const now = Date.now();
      const safeTitleFileName = `${payloadInput.title
        .trim()
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'study_material'}.pdf`;

      const newMeta: PdfDocumentMeta = {
        id: `pdf-${now}-${Math.random().toString(36).slice(2, 7)}`,
        title: payloadInput.title.trim(),
        description: payloadInput.description.trim(),
        classLevel: payloadInput.classLevel,
        subject: payloadInput.subject,
        category: payloadInput.category,
        subCategory: payloadInput.subCategory.trim() || undefined,
        year: payloadInput.year.trim(),
        tags: normalizeTags(payloadInput.tagsRaw),
        featured: payloadInput.featured,
        downloads: 0,
        fileName: isLinkMode ? safeTitleFileName : selectedPdfFile!.name,
        fileSize: isLinkMode ? 0 : selectedPdfFile!.size,
        externalUrl: isLinkMode ? payloadInput.externalUrl?.trim() : undefined,
        thumbnailDataUrl,
        createdAt: now,
        updatedAt: now,
        isSeeded: false,
      };

      await saveNewDocument(newMeta, isLinkMode ? null : selectedPdfFile);
      await onRefreshDocs();

      setForm(INITIAL_FORM);
      setCustomSubject('');
      setSelectedPdfFile(null);
      setThumbnailDataUrl(undefined);
      setThumbnailName(null);
      setUploadSuccess(`"${newMeta.title}" has been added and published to the library.`);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to publish PDF.');
    } finally {
      setUploading(false);
    }
  };

  const openEditModal = (doc: PdfDocumentMeta) => {
    const isKnownSubject = (SUBJECT_LIST as readonly string[]).includes(doc.subject);
    setEditingDoc(doc);
    setEditForm({
      title: doc.title,
      description: doc.description,
      classLevel: doc.classLevel,
      subject: isKnownSubject ? doc.subject : 'Other',
      category: doc.category,
      subCategory: doc.subCategory ?? '',
      year: doc.year,
      tagsRaw: doc.tags.join(', '),
      featured: doc.featured,
      sourceMode: doc.externalUrl ? 'link' : 'file',
      externalUrl: doc.externalUrl ?? '',
    });
    setEditCustomSubject(isKnownSubject ? '' : doc.subject);
    setEditPdfFile(null);
    setEditThumbnailUrl(doc.thumbnailDataUrl);
    setEditError(null);
  };

  const handleEditThumbnailChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setEditError('Thumbnail must be an image file.');
      return;
    }
    try {
      const dataUrl = await readFileAsDataUrl(file);
      setEditThumbnailUrl(dataUrl);
      setEditError(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Unable to read thumbnail.');
    }
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;

    const resolvedSubject =
      editForm.subject === 'Other' && editCustomSubject.trim()
        ? editCustomSubject.trim()
        : editForm.subject;

    const isLinkEdit = Boolean(editForm.externalUrl?.trim()) && !editPdfFile;

    const payloadInput: DocumentFormInput = {
      ...editForm,
      subject: resolvedSubject,
      sourceMode: isLinkEdit ? 'link' : 'file',
    };

    const validationError = validateDocumentInput(payloadInput, {
      requireFile: false,
      file: editPdfFile,
    });
    if (validationError) {
      setEditError(validationError);
      return;
    }

    setSavingEdit(true);
    setEditError(null);
    try {
      await updateDocumentMeta(
        editingDoc.id,
        {
          title: payloadInput.title.trim(),
          description: payloadInput.description.trim(),
          classLevel: payloadInput.classLevel,
          subject: payloadInput.subject,
          category: payloadInput.category,
          subCategory: payloadInput.subCategory.trim() || undefined,
          year: payloadInput.year.trim(),
          tags: normalizeTags(payloadInput.tagsRaw),
          featured: payloadInput.featured,
          thumbnailDataUrl: editThumbnailUrl,
          externalUrl: editPdfFile ? undefined : payloadInput.externalUrl?.trim() || undefined,
          ...(editPdfFile
            ? {
                fileName: editPdfFile.name,
                fileSize: editPdfFile.size,
              }
            : {}),
        },
        editPdfFile
      );
      await onRefreshDocs();
      setActionMessage(`Updated "${payloadInput.title.trim()}".`);
      setEditingDoc(null);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'Failed to update PDF.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (doc: PdfDocumentMeta) => {
    try {
      await deleteDocumentById(doc.id);
      await onRefreshDocs();
      setDeleteConfirmId(null);
      setActionMessage(`Deleted "${doc.title}" from the library.`);
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Unable to delete document.');
    }
  };

  const handlePasscodeUpdate = async (e: FormEvent) => {
    e.preventDefault();
    setPasscodeStatus(null);
    if (newPasscode.trim().length < 6) {
      setPasscodeStatus('Passcode must be at least 6 characters.');
      return;
    }
    await updateAdminPasscode(newPasscode.trim());
    setNewPasscode('');
    setPasscodeStatus('Admin passcode updated in this browser.');
  };

  const handleRestoreSeeds = async () => {
    await resetStarterLibrary();
    await onRefreshDocs();
    setActionMessage('Starter sample papers restored.');
  };

  const handleCopyManifestJson = async (doc: PdfDocumentMeta) => {
    const snippet = buildManifestEntrySnippet(doc);
    const instruction = doc.externalUrl
      ? `Copied JSON for "${doc.title}". Paste this into public/pdfs/manifest.json on GitHub and push—Netlify/Vercel will publish your Google Drive PDF live for everyone.`
      : `Copied JSON for "${doc.title}". Upload "${doc.fileName}" to public/pdfs/ on GitHub and paste this into public/pdfs/manifest.json for Netlify/Vercel.`;
    try {
      await navigator.clipboard.writeText(snippet);
      setActionMessage(instruction);
    } catch {
      setActionMessage(
        doc.externalUrl
          ? `Paste the Drive link JSON entry for "${doc.title}" into public/pdfs/manifest.json on GitHub.`
          : `Add "${doc.fileName}" to public/pdfs/ on GitHub and update public/pdfs/manifest.json.`
      );
    }
  };

  const filteredAdminDocs = [...documents]
    .sort((a, b) => b.createdAt - a.createdAt)
    .filter((doc) => {
      if (!adminSearch.trim()) return true;
      const q = adminSearch.toLowerCase();
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.subject.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q) ||
        (doc.subCategory?.toLowerCase().includes(q) ?? false) ||
        `class ${doc.classLevel}`.includes(q)
      );
    });

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Siddharth Studies — Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Add Google Drive PDF links or upload files, organize categories, and export entries for Netlify/Vercel.
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:border-rose-500/50 hover:text-white transition-colors"
        >
          <LogOut className="h-3.5 w-3.5" />
          Lock Dashboard
        </button>
      </div>

      {/* Honest IndexedDB + Netlify/Vercel Static Publishing Notice */}
      <div
        role="note"
        className="mb-8 flex items-start gap-3 rounded-xl border border-blue-500/30 bg-blue-950/30 p-4 text-xs leading-relaxed text-blue-100"
      >
        <Info className="h-4 w-4 shrink-0 text-blue-400 mt-0.5" />
        <div className="space-y-1.5">
          <p>
            <span className="font-semibold text-white">Local Preview vs. Live Deployment: </span>
            Entries added here save to this browser&apos;s IndexedDB immediately so you can preview them.
          </p>
          <p>
            <span className="font-semibold text-white">Publish Drive Links Live on Netlify / Vercel: </span>
            Add your Google Drive link below (set Drive sharing to <em>&ldquo;Anyone with the link&rdquo;</em>), click{' '}
            <strong className="text-sky-200">Copy JSON</strong> on its row, and paste it into{' '}
            <code className="text-sky-200">public/pdfs/manifest.json</code> in GitHub. Push to GitHub and Netlify/Vercel
            updates live for every visitor without uploading any PDF files.
          </p>
        </div>
      </div>

      {/* 4-Column Stats Strip */}
      <section aria-label="Library statistics" className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="surface-glass rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">Total PDFs</p>
          <p className="font-display mt-1 text-2xl font-bold text-white tabular-nums">
            {stats.totalDocuments}
          </p>
        </div>
        <div className="surface-glass rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">Total Downloads</p>
          <p className="font-display mt-1 text-2xl font-bold text-blue-300 tabular-nums">
            {stats.totalDownloads.toLocaleString()}
          </p>
        </div>
        <div className="surface-glass rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">Featured Resources</p>
          <p className="font-display mt-1 text-2xl font-bold text-violet-300 tabular-nums">
            {stats.featuredCount}
          </p>
        </div>
        <div className="surface-glass rounded-xl p-5">
          <p className="text-xs font-medium text-slate-400">Local Storage Used</p>
          <p className="font-display mt-1 text-2xl font-bold text-white tabular-nums">
            {formatBytes(stats.totalStorageBytes)}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left Column: Upload New PDF Form */}
        <section className="lg:col-span-5" aria-labelledby="upload-pdf-heading">
          <div className="surface-glass rounded-2xl p-6">
            <div className="mb-5 flex items-center gap-2.5">
              <UploadCloud className="h-5 w-5 text-blue-400" />
              <h2 id="upload-pdf-heading" className="font-display text-lg font-bold text-white">
                Upload New PDF
              </h2>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label htmlFor="upload-title" className="mb-1 block text-xs font-medium text-slate-300">
                  PDF Title *
                </label>
                <input
                  id="upload-title"
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. Next Toppers Class 10 Science Set 2"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="upload-description"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Description *
                </label>
                <textarea
                  id="upload-description"
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe chapters covered, marking scheme, or exam focus..."
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3.5 py-2 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="upload-class" className="mb-1 block text-xs font-medium text-slate-300">
                    Class *
                  </label>
                  <select
                    id="upload-class"
                    value={form.classLevel}
                    onChange={(e) =>
                      setForm({ ...form, classLevel: e.target.value as ClassLevel })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {CLASS_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        Class {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="upload-year" className="mb-1 block text-xs font-medium text-slate-300">
                    Year *
                  </label>
                  <select
                    id="upload-year"
                    value={form.year}
                    onChange={(e) => setForm({ ...form, year: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {YEAR_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="upload-subject"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    Subject *
                  </label>
                  <select
                    id="upload-subject"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {SUBJECT_LIST.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="upload-category"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    Category *
                  </label>
                  <select
                    id="upload-category"
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as PdfCategory })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {PDF_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {form.subject === 'Other' && (
                <div>
                  <label
                    htmlFor="upload-custom-subject"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    Custom Subject Name
                  </label>
                  <input
                    id="upload-custom-subject"
                    type="text"
                    value={customSubject}
                    onChange={(e) => setCustomSubject(e.target.value)}
                    placeholder="e.g. Sanskrit, Physical Education"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="upload-subcategory"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Sub-Category (optional)
                </label>
                <input
                  id="upload-subcategory"
                  type="text"
                  list="subcategory-suggestions"
                  value={form.subCategory}
                  onChange={(e) => setForm({ ...form, subCategory: e.target.value })}
                  placeholder="e.g. Next Toppers Class 10 Sample Papers"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
                <datalist id="subcategory-suggestions">
                  {SUB_CATEGORY_SUGGESTIONS.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>

              <div>
                <label htmlFor="upload-tags" className="mb-1 block text-xs font-medium text-slate-300">
                  Tags (comma separated)
                </label>
                <input
                  id="upload-tags"
                  type="text"
                  value={form.tagsRaw}
                  onChange={(e) => setForm({ ...form, tagsRaw: e.target.value })}
                  placeholder="e.g. CBSE, Chapter 1, Solutions"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-slate-300">
                  PDF Source *
                </span>
                <div className="mb-3 grid grid-cols-2 gap-2 rounded-lg border border-slate-800 bg-slate-950/80 p-1">
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, sourceMode: 'link' })}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      (form.sourceMode ?? 'link') === 'link'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    Google Drive Link
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, sourceMode: 'file' })}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      form.sourceMode === 'file'
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <FileUp className="h-3.5 w-3.5" />
                    Upload PDF File
                  </button>
                </div>

                {(form.sourceMode ?? 'link') === 'link' ? (
                  <div>
                    <label
                      htmlFor="upload-external-url"
                      className="mb-1 block text-xs font-medium text-slate-300"
                    >
                      Google Drive Share Link or PDF URL *
                    </label>
                    <input
                      id="upload-external-url"
                      type="url"
                      value={form.externalUrl ?? ''}
                      onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
                      placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      Set Google Drive sharing to &ldquo;Anyone with the link&rdquo; so visitors can preview and download directly.
                    </p>
                  </div>
                ) : (
                  <label
                    htmlFor="upload-pdf-file"
                    className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-700 bg-slate-950/60 p-4 text-center hover:border-blue-500/70 transition-colors"
                  >
                    <FileUp className="mb-1.5 h-5 w-5 text-blue-400" />
                    <span className="text-xs font-medium text-slate-200">
                      {selectedPdfFile
                        ? `${selectedPdfFile.name} (${formatBytes(selectedPdfFile.size)})`
                        : 'Click to select a PDF file from your computer'}
                    </span>
                    <input
                      id="upload-pdf-file"
                      type="file"
                      accept="application/pdf,.pdf"
                      onChange={(e) => setSelectedPdfFile(e.target.files?.[0] ?? null)}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>

              <div>
                <label
                  htmlFor="upload-thumbnail"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Custom Thumbnail Image (optional)
                </label>
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="upload-thumbnail"
                    className="cursor-pointer rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-blue-500/60"
                  >
                    {thumbnailName ? 'Change Image' : 'Choose Thumbnail'}
                    <input
                      id="upload-thumbnail"
                      type="file"
                      accept="image/*"
                      onChange={handleThumbnailChange}
                      className="sr-only"
                    />
                  </label>
                  <span className="truncate text-xs text-slate-400">
                    {thumbnailName ?? 'Auto-generated subject cover if omitted'}
                  </span>
                  {thumbnailDataUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setThumbnailDataUrl(undefined);
                        setThumbnailName(null);
                      }}
                      className="text-xs text-rose-300 hover:text-rose-200"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-600"
                />
                <span>Feature this PDF on Homepage</span>
              </label>

              {uploadError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200"
                >
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                  <span>{uploadError}</span>
                </div>
              )}

              {uploadSuccess && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/40 p-3 text-xs text-emerald-200"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400 mt-0.5" />
                  <span>{uploadSuccess}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={uploading}
                className="w-full rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 py-3 text-sm font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-colors"
              >
                {uploading ? 'Saving PDF...' : 'Publish PDF to Library'}
              </button>
            </form>
          </div>
        </section>

        {/* Right Column: Manage All Uploaded PDFs & Security */}
        <section className="space-y-6 lg:col-span-7" aria-labelledby="manage-pdfs-heading">
          <div className="surface-glass rounded-2xl p-6">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h2 id="manage-pdfs-heading" className="font-display text-lg font-bold text-white">
                Manage Library PDFs ({documents.length})
              </h2>

              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="Filter uploaded PDFs..."
                  aria-label="Filter uploaded PDFs"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950/90 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            {actionMessage && (
              <div
                role="status"
                className="mb-4 flex items-center justify-between rounded-lg border border-blue-500/30 bg-blue-950/40 px-3.5 py-2.5 text-xs text-blue-100"
              >
                <span>{actionMessage}</span>
                <button
                  type="button"
                  onClick={() => setActionMessage(null)}
                  aria-label="Dismiss notification"
                  className="text-blue-300 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {filteredAdminDocs.length === 0 ? (
              <div className="rounded-xl border border-slate-800 bg-slate-950/50 p-8 text-center">
                <p className="text-sm font-medium text-slate-300">No PDFs match your search.</p>
                <p className="mt-1 text-xs text-slate-500">
                  Upload a new PDF on the left or clear your search query.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {filteredAdminDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
                        <span className="text-blue-300 font-medium">Class {doc.classLevel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{doc.subject}</span>
                        <span aria-hidden="true">·</span>
                        <span>{doc.category}</span>
                        {doc.subCategory && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-sky-300">{doc.subCategory}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{doc.year}</span>
                        {doc.featured && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-violet-300 font-medium">Featured</span>
                          </>
                        )}
                        {doc.isStaticManifest && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-emerald-300 font-medium">Live GitHub PDF</span>
                          </>
                        )}
                      </div>
                      <h3 className="mt-1 truncate text-sm font-semibold text-white">
                        {doc.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                        {doc.downloads.toLocaleString()} downloads
                        {doc.fileSize > 0
                          ? ` · ${formatBytes(doc.fileSize)}`
                          : doc.externalUrl
                            ? ' · Google Drive'
                            : ''}
                      </p>
                    </div>

                    <div className="flex flex-wrap shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onPreviewDoc(doc.id)}
                        aria-label={`Preview ${doc.title}`}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/60 hover:text-white"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>

                      {!doc.isSeeded && !doc.isStaticManifest && (
                        <button
                          type="button"
                          onClick={() => handleCopyManifestJson(doc)}
                          aria-label={`Copy GitHub JSON for ${doc.title}`}
                          title="Copy JSON entry for public/pdfs/manifest.json"
                          className="inline-flex items-center gap-1 rounded-lg border border-sky-500/40 bg-sky-950/40 px-2.5 py-1.5 text-xs font-medium text-sky-200 hover:border-sky-400 hover:text-white"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy JSON
                        </button>
                      )}

                      {!doc.isStaticManifest && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEditModal(doc)}
                            aria-label={`Edit ${doc.title}`}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-blue-500/60 hover:text-white"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            Edit
                          </button>

                          {deleteConfirmId === doc.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleDelete(doc)}
                                aria-label={`Confirm delete ${doc.title}`}
                                className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteConfirmId(null)}
                                className="rounded-lg border border-slate-700 px-2 py-1.5 text-xs text-slate-300 hover:text-white"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteConfirmId(doc.id)}
                              aria-label={`Delete ${doc.title}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-950/30 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-900/50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Delete
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Security & Maintenance Tools */}
          <div className="surface-glass rounded-2xl p-6">
            <h2 className="font-display text-base font-bold text-white">
              Security & Library Controls
            </h2>
            <div className="mt-4 grid grid-cols-1 gap-6 sm:grid-cols-2">
              <form onSubmit={handlePasscodeUpdate} className="space-y-3">
                <label
                  htmlFor="new-passcode-input"
                  className="block text-xs font-medium text-slate-300"
                >
                  Change Admin Passcode (local browser)
                </label>
                <div className="flex gap-2">
                  <input
                    id="new-passcode-input"
                    type="password"
                    value={newPasscode}
                    onChange={(e) => setNewPasscode(e.target.value)}
                    placeholder="New passcode (min 6 chars)"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950/90 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="shrink-0 rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-semibold text-white hover:border-blue-500/60"
                  >
                    Update
                  </button>
                </div>
                {passcodeStatus && (
                  <p className="text-xs text-blue-300">{passcodeStatus}</p>
                )}
              </form>

              <div className="flex flex-col justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-300">Starter Sample Papers</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Restore any deleted starter Next Toppers & CBSE demo papers.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRestoreSeeds}
                  className="mt-3 inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500/60 hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore Starter PDFs
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Edit Document Modal */}
      {editingDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
        >
          <div className="surface-glass max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-[#0b1120] p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="edit-modal-title" className="font-display text-lg font-bold text-white">
                Edit PDF Details
              </h2>
              <button
                type="button"
                onClick={() => setEditingDoc(null)}
                aria-label="Close edit dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label htmlFor="edit-title" className="mb-1 block text-xs font-medium text-slate-300">
                  PDF Title *
                </label>
                <input
                  id="edit-title"
                  type="text"
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-description"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Description *
                </label>
                <textarea
                  id="edit-description"
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-class" className="mb-1 block text-xs font-medium text-slate-300">
                    Class
                  </label>
                  <select
                    id="edit-class"
                    value={editForm.classLevel}
                    onChange={(e) =>
                      setEditForm({ ...editForm, classLevel: e.target.value as ClassLevel })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {CLASS_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        Class {lvl}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="edit-year" className="mb-1 block text-xs font-medium text-slate-300">
                    Year
                  </label>
                  <select
                    id="edit-year"
                    value={editForm.year}
                    onChange={(e) => setEditForm({ ...editForm, year: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {YEAR_OPTIONS.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="edit-subject" className="mb-1 block text-xs font-medium text-slate-300">
                    Subject
                  </label>
                  <select
                    id="edit-subject"
                    value={editForm.subject}
                    onChange={(e) => setEditForm({ ...editForm, subject: e.target.value })}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {SUBJECT_LIST.map((subj) => (
                      <option key={subj} value={subj}>
                        {subj}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="edit-category"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    Category
                  </label>
                  <select
                    id="edit-category"
                    value={editForm.category}
                    onChange={(e) =>
                      setEditForm({ ...editForm, category: e.target.value as PdfCategory })
                    }
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                  >
                    {PDF_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {editForm.subject === 'Other' && (
                <div>
                  <label
                    htmlFor="edit-custom-subject"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    Custom Subject
                  </label>
                  <input
                    id="edit-custom-subject"
                    type="text"
                    value={editCustomSubject}
                    onChange={(e) => setEditCustomSubject(e.target.value)}
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="edit-subcategory"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Sub-Category (optional)
                </label>
                <input
                  id="edit-subcategory"
                  type="text"
                  list="subcategory-suggestions"
                  value={editForm.subCategory}
                  onChange={(e) => setEditForm({ ...editForm, subCategory: e.target.value })}
                  placeholder="e.g. Next Toppers Class 10 Sample Papers"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label htmlFor="edit-tags" className="mb-1 block text-xs font-medium text-slate-300">
                  Tags
                </label>
                <input
                  id="edit-tags"
                  type="text"
                  value={editForm.tagsRaw}
                  onChange={(e) => setEditForm({ ...editForm, tagsRaw: e.target.value })}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-external-url"
                  className="mb-1 block text-xs font-medium text-slate-300"
                >
                  Google Drive Link / PDF URL (optional)
                </label>
                <input
                  id="edit-external-url"
                  type="url"
                  value={editForm.externalUrl ?? ''}
                  onChange={(e) => setEditForm({ ...editForm, externalUrl: e.target.value })}
                  placeholder="https://drive.google.com/file/d/.../view"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="edit-replace-pdf"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    Replace PDF File (optional)
                  </label>
                  <input
                    id="edit-replace-pdf"
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => setEditPdfFile(e.target.files?.[0] ?? null)}
                    className="w-full text-xs text-slate-300 file:mr-2 file:rounded-md file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="edit-thumbnail"
                    className="mb-1 block text-xs font-medium text-slate-300"
                  >
                    Update Thumbnail (optional)
                  </label>
                  <input
                    id="edit-thumbnail"
                    type="file"
                    accept="image/*"
                    onChange={handleEditThumbnailChange}
                    className="w-full text-xs text-slate-300 file:mr-2 file:rounded-md file:border-0 file:bg-slate-800 file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-white"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.featured}
                  onChange={(e) => setEditForm({ ...editForm, featured: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-600"
                />
                <span>Feature this PDF on Homepage</span>
              </label>

              {editError && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/30 bg-rose-950/40 p-3 text-xs text-rose-200"
                >
                  {editError}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingDoc(null)}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 px-5 py-2 text-xs font-semibold text-white hover:from-blue-500 hover:to-violet-500 disabled:opacity-60"
                >
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
