import {
  CLASS_LEVELS,
  PDF_CATEGORIES,
  type ClassLevel,
  type DocumentFormInput,
  type LibraryFilters,
  type LibraryStats,
  type PdfCategory,
  type PdfDocumentMeta,
  type StaticPdfManifestEntry,
} from '../types/library';

export function normalizeTags(tagsRaw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of tagsRaw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(trimmed);
    }
  }
  return result;
}

export function extractGoogleDriveFileId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();
    if (!host.includes('drive.google.com') && !host.includes('docs.google.com')) {
      return null;
    }

    const fileMatch = url.pathname.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch?.[1]) return fileMatch[1];

    const dMatch = url.pathname.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (dMatch?.[1]) return dMatch[1];

    const idParam = url.searchParams.get('id');
    if (idParam && /^[a-zA-Z0-9_-]+$/.test(idParam)) return idParam;

    return null;
  } catch {
    return null;
  }
}

export function resolveExternalPdfUrls(rawUrl: string): {
  isGoogleDrive: boolean;
  fileId: string | null;
  previewUrl: string;
  downloadUrl: string;
  openUrl: string;
} {
  const trimmed = rawUrl.trim();
  const fileId = extractGoogleDriveFileId(trimmed);
  if (fileId) {
    return {
      isGoogleDrive: true,
      fileId,
      previewUrl: `https://drive.google.com/file/d/${fileId}/preview`,
      downloadUrl: `https://drive.google.com/uc?export=download&id=${fileId}`,
      openUrl: `https://drive.google.com/file/d/${fileId}/view`,
    };
  }
  return {
    isGoogleDrive: false,
    fileId: null,
    previewUrl: trimmed,
    downloadUrl: trimmed,
    openUrl: trimmed,
  };
}

export function isValidHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateDocumentInput(
  input: DocumentFormInput,
  options: { requireFile: boolean; file: File | null }
): string | null {
  if (!input.title.trim()) {
    return 'Document title is required.';
  }
  if (input.title.trim().length < 3) {
    return 'Document title must be at least 3 characters.';
  }
  if (!input.description.trim()) {
    return 'Document description is required.';
  }
  if (!input.subject.trim()) {
    return 'Please select or enter a subject.';
  }
  if (!/^\d{4}$/.test(input.year.trim())) {
    return 'Year must be a valid 4-digit year (e.g. 2026).';
  }

  const mode = input.sourceMode ?? (input.externalUrl?.trim() ? 'link' : 'file');

  if (mode === 'link') {
    const link = input.externalUrl?.trim() ?? '';
    if (!link) {
      return 'Please paste a Google Drive link or PDF URL.';
    }
    if (!isValidHttpUrl(link)) {
      return 'Please enter a valid https:// Google Drive or PDF link.';
    }
    return null;
  }

  if (options.requireFile) {
    if (!options.file) {
      return 'Please choose a PDF file to upload.';
    }
    const isPdf =
      options.file.type === 'application/pdf' ||
      options.file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      return 'Only PDF files (.pdf) are supported.';
    }
    if (options.file.size === 0) {
      return 'The selected PDF file appears to be empty.';
    }
  }
  return null;
}

export function filterAndSortDocuments(
  documents: PdfDocumentMeta[],
  filters: LibraryFilters
): PdfDocumentMeta[] {
  const q = filters.query.trim().toLowerCase();

  const filtered = documents.filter((doc) => {
    if (filters.classLevel !== 'all' && doc.classLevel !== filters.classLevel) {
      return false;
    }
    if (filters.subject !== 'all' && doc.subject.toLowerCase() !== filters.subject.toLowerCase()) {
      return false;
    }
    if (filters.category !== 'all' && doc.category !== filters.category) {
      return false;
    }
    if (filters.year !== 'all' && doc.year !== filters.year) {
      return false;
    }
    if (q) {
      const haystack = [
        doc.title,
        doc.description,
        doc.subject,
        doc.category,
        doc.subCategory ?? '',
        `class ${doc.classLevel}`,
        doc.year,
        ...doc.tags,
      ]
        .join(' ')
        .toLowerCase();
      const terms = q.split(/\s+/).filter(Boolean);
      for (const term of terms) {
        if (!haystack.includes(term)) {
          return false;
        }
      }
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'popular') {
      if (b.downloads !== a.downloads) return b.downloads - a.downloads;
      return b.createdAt - a.createdAt;
    }
    if (filters.sortBy === 'title') {
      return a.title.localeCompare(b.title);
    }
    return b.createdAt - a.createdAt;
  });
}

export function getFeaturedDocuments(documents: PdfDocumentMeta[], limit = 6): PdfDocumentMeta[] {
  return [...documents]
    .filter((doc) => doc.featured)
    .sort((a, b) => b.downloads - a.downloads || b.createdAt - a.createdAt)
    .slice(0, limit);
}

export function getRecentDocuments(documents: PdfDocumentMeta[], limit = 6): PdfDocumentMeta[] {
  return [...documents].sort((a, b) => b.createdAt - a.createdAt).slice(0, limit);
}

export function getPopularDocuments(documents: PdfDocumentMeta[], limit = 6): PdfDocumentMeta[] {
  return [...documents].sort((a, b) => b.downloads - a.downloads).slice(0, limit);
}

export function getNextToppersDocuments(documents: PdfDocumentMeta[], limit = 6): PdfDocumentMeta[] {
  return [...documents]
    .filter((doc) => {
      if (doc.category === 'Next Toppers Papers') return true;
      const haystack = `${doc.title} ${doc.tags.join(' ')}`.toLowerCase();
      return haystack.includes('next toppers');
    })
    .sort((a, b) => b.downloads - a.downloads || b.createdAt - a.createdAt)
    .slice(0, limit);
}

export function getPhysicsWallahDocuments(documents: PdfDocumentMeta[], limit = 6): PdfDocumentMeta[] {
  return [...documents]
    .filter((doc) => {
      if (doc.category === 'Physics Wallah Papers') return true;
      const titleLower = doc.title.toLowerCase();
      const hasTag = doc.tags.some((t) => {
        const tl = t.trim().toLowerCase();
        return tl === 'pw' || tl === 'physics wallah';
      });
      return titleLower.includes('physics wallah') || hasTag;
    })
    .sort((a, b) => b.downloads - a.downloads || b.createdAt - a.createdAt)
    .slice(0, limit);
}

export function getRelatedDocuments(
  target: PdfDocumentMeta,
  documents: PdfDocumentMeta[],
  limit = 4
): PdfDocumentMeta[] {
  const targetTags = new Set(target.tags.map((t) => t.toLowerCase()));

  return documents
    .filter((doc) => doc.id !== target.id)
    .map((doc) => {
      let score = 0;
      if (doc.classLevel === target.classLevel) score += 3;
      if (doc.subject.toLowerCase() === target.subject.toLowerCase()) score += 4;
      if (doc.category === target.category) score += 2;
      if (doc.year === target.year) score += 1;
      for (const tag of doc.tags) {
        if (targetTags.has(tag.toLowerCase())) score += 1.5;
      }
      return { doc, score };
    })
    .sort((a, b) => b.score - a.score || b.doc.downloads - a.doc.downloads)
    .slice(0, limit)
    .map((entry) => entry.doc);
}

export function computeLibraryStats(documents: PdfDocumentMeta[]): LibraryStats {
  const categoryCounts = Object.fromEntries(
    PDF_CATEGORIES.map((cat) => [cat, 0])
  ) as Record<PdfCategory, number>;

  let totalDownloads = 0;
  let totalStorageBytes = 0;
  let featuredCount = 0;

  for (const doc of documents) {
    totalDownloads += doc.downloads;
    totalStorageBytes += doc.fileSize;
    if (doc.featured) featuredCount += 1;
    if (doc.category in categoryCounts) {
      categoryCounts[doc.category] += 1;
    } else {
      categoryCounts['Other PDFs'] += 1;
    }
  }

  return {
    totalDocuments: documents.length,
    totalDownloads,
    totalStorageBytes,
    featuredCount,
    categoryCounts,
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let value = bytes;
  let idx = 0;
  while (value >= 1024 && idx < units.length - 1) {
    value /= 1024;
    idx += 1;
  }
  return `${idx === 0 ? value : value.toFixed(1)} ${units[idx]}`;
}

export function normalizeManifestEntries(raw: unknown): PdfDocumentMeta[] {
  if (!Array.isArray(raw)) return [];

  const validClasses = new Set<string>(CLASS_LEVELS);
  const validCategories = new Set<string>(PDF_CATEGORIES);
  const result: PdfDocumentMeta[] = [];

  raw.forEach((item, index) => {
    if (!item || typeof item !== 'object') return;
    const entry = item as Partial<StaticPdfManifestEntry>;
    const title = typeof entry.title === 'string' ? entry.title.trim() : '';
    const fileName = typeof entry.fileName === 'string' ? entry.fileName.trim() : '';
    const rawPdfUrl = typeof entry.pdfUrl === 'string' ? entry.pdfUrl.trim() : '';
    const rawExternal =
      (typeof entry.driveLink === 'string' ? entry.driveLink.trim() : '') ||
      (typeof entry.externalUrl === 'string' ? entry.externalUrl.trim() : '');

    if (!title || (!fileName && !rawPdfUrl && !rawExternal)) return;

    const cleanFileName =
      fileName ||
      (rawPdfUrl ? rawPdfUrl.split('/').pop() : '') ||
      `${title.replace(/[^a-zA-Z0-9]+/g, '_')}.pdf`;

    const staticPdfUrl = rawExternal
      ? undefined
      : rawPdfUrl
        ? rawPdfUrl
        : `/pdfs/${cleanFileName.replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/')}`;

    const classLevel: ClassLevel =
      typeof entry.classLevel === 'string' && validClasses.has(entry.classLevel)
        ? (entry.classLevel as ClassLevel)
        : '10';

    const category: PdfCategory =
      typeof entry.category === 'string' && validCategories.has(entry.category)
        ? (entry.category as PdfCategory)
        : 'Other PDFs';

    const parsedTimestamp =
      typeof entry.createdAt === 'number'
        ? entry.createdAt
        : typeof entry.createdAt === 'string' && !Number.isNaN(Date.parse(entry.createdAt))
          ? Date.parse(entry.createdAt)
          : Date.now() - index * 1000;

    const id =
      typeof entry.id === 'string' && entry.id.trim()
        ? entry.id.trim()
        : `static-${cleanFileName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${index}`;

    result.push({
      id,
      title,
      description:
        typeof entry.description === 'string' && entry.description.trim()
          ? entry.description.trim()
          : `${title} — Class ${classLevel} ${entry.subject || 'Study'} PDF resource.`,
      classLevel,
      subject:
        typeof entry.subject === 'string' && entry.subject.trim()
          ? entry.subject.trim()
          : 'Mathematics',
      category,
      subCategory:
        typeof entry.subCategory === 'string' && entry.subCategory.trim()
          ? entry.subCategory.trim()
          : undefined,
      year:
        typeof entry.year === 'string' && /^\d{4}$/.test(entry.year.trim())
          ? entry.year.trim()
          : '2026',
      tags: Array.isArray(entry.tags)
        ? entry.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
        : [],
      featured: Boolean(entry.featured),
      downloads: typeof entry.downloads === 'number' && entry.downloads >= 0 ? entry.downloads : 0,
      fileName: cleanFileName,
      fileSize: typeof entry.fileSize === 'number' && entry.fileSize > 0 ? entry.fileSize : 0,
      pageCount: typeof entry.pageCount === 'number' && entry.pageCount > 0 ? entry.pageCount : undefined,
      thumbnailDataUrl:
        typeof entry.thumbnailUrl === 'string' && entry.thumbnailUrl.trim()
          ? entry.thumbnailUrl.trim()
          : undefined,
      createdAt: parsedTimestamp,
      updatedAt: parsedTimestamp,
      isSeeded: false,
      isStaticManifest: true,
      staticPdfUrl,
      externalUrl: rawExternal || undefined,
    });
  });

  return result;
}

export function mergeLibraryDocuments(
  localDocs: PdfDocumentMeta[],
  staticDocs: PdfDocumentMeta[],
  staticDownloadDeltas: Record<string, number> = {}
): PdfDocumentMeta[] {
  const staticIds = new Set(staticDocs.map((doc) => doc.id));

  const hydratedStatic = staticDocs.map((doc) => ({
    ...doc,
    downloads: doc.downloads + (staticDownloadDeltas[doc.id] ?? 0),
  }));

  const remainingLocal = localDocs.filter((doc) => !staticIds.has(doc.id));
  return [...hydratedStatic, ...remainingLocal];
}

export function buildManifestEntrySnippet(doc: PdfDocumentMeta): string {
  const safeFileName = doc.fileName.toLowerCase().endsWith('.pdf')
    ? doc.fileName
    : `${doc.fileName}.pdf`;
  const payload: StaticPdfManifestEntry = {
    id: doc.id,
    title: doc.title,
    description: doc.description,
    classLevel: doc.classLevel,
    subject: doc.subject,
    category: doc.category,
    ...(doc.subCategory ? { subCategory: doc.subCategory } : {}),
    year: doc.year,
    tags: doc.tags,
    featured: doc.featured,
    ...(doc.externalUrl
      ? {
          driveLink: doc.externalUrl,
          fileName: safeFileName,
        }
      : {
          fileName: safeFileName,
          fileSize: doc.fileSize,
        }),
  };
  return JSON.stringify(payload, null, 2);
}

