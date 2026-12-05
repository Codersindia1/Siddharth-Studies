import {
  PDF_CATEGORIES,
  type DocumentFormInput,
  type LibraryFilters,
  type LibraryStats,
  type PdfCategory,
  type PdfDocumentMeta,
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
