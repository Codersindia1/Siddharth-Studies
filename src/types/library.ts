export const PDF_CATEGORIES = [
  'Next Toppers Papers',
  'Physics Wallah Papers',
  'CBSE Sample Papers',
  'Previous Year Papers',
  'Practice Papers',
  'Question Banks',
  'Notes & Study Materials',
  'Other PDFs',
] as const;

export type PdfCategory = (typeof PDF_CATEGORIES)[number];

export const CLASS_LEVELS = ['9', '10', '11', '12'] as const;
export type ClassLevel = (typeof CLASS_LEVELS)[number];

export const SUBJECT_LIST = [
  'Mathematics',
  'Science',
  'Social Science',
  'English',
  'Physics',
  'Chemistry',
  'Biology',
  'Computer Science',
  'Hindi',
  'Economics',
  'Accountancy',
  'Business Studies',
  'Other',
] as const;

export type SubjectName = (typeof SUBJECT_LIST)[number];

export const YEAR_OPTIONS = ['2026', '2025', '2024', '2023', '2022', '2021'] as const;

export const SUB_CATEGORY_SUGGESTIONS = [
  'Class 10 Sample Papers',
  'Next Toppers Class 10 Sample Papers',
  'Class 9 Sample Papers',
  'Class 11 Sample Papers',
  'Class 12 Sample Papers',
  'Abhay Series',
  'Udaan Batch',
  'Victory Sheet',
  'Arjuna Batch',
  'Chapter-Wise Notes',
] as const;

export interface PdfDocumentMeta {
  id: string;
  title: string;
  description: string;
  classLevel: ClassLevel;
  subject: string;
  category: PdfCategory;
  subCategory?: string;
  year: string;
  tags: string[];
  featured: boolean;
  downloads: number;
  fileName: string;
  fileSize: number;
  pageCount?: number;
  thumbnailDataUrl?: string;
  createdAt: number;
  updatedAt: number;
  isSeeded?: boolean;
  isStaticManifest?: boolean;
  staticPdfUrl?: string;
  externalUrl?: string;
}

export interface StaticPdfManifestEntry {
  id?: string;
  title: string;
  description?: string;
  classLevel?: ClassLevel;
  subject?: string;
  category?: PdfCategory;
  subCategory?: string;
  year?: string;
  tags?: string[];
  featured?: boolean;
  downloads?: number;
  fileName?: string;
  pdfUrl?: string;
  driveLink?: string;
  externalUrl?: string;
  fileSize?: number;
  pageCount?: number;
  thumbnailUrl?: string;
  createdAt?: string | number;
}

export interface PdfDocumentRecord extends PdfDocumentMeta {
  pdfBlob: Blob;
}

export interface LibraryFilters {
  query: string;
  classLevel: string;
  subject: string;
  category: string;
  year: string;
  sortBy: 'recent' | 'popular' | 'title';
}

export interface LibraryStats {
  totalDocuments: number;
  totalDownloads: number;
  totalStorageBytes: number;
  featuredCount: number;
  categoryCounts: Record<PdfCategory, number>;
}

export interface DocumentFormInput {
  title: string;
  description: string;
  classLevel: ClassLevel;
  subject: string;
  category: PdfCategory;
  subCategory: string;
  year: string;
  tagsRaw: string;
  featured: boolean;
  sourceMode?: 'link' | 'file';
  externalUrl?: string;
}
