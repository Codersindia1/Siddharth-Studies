import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLibraryStats,
  filterAndSortDocuments,
  formatBytes,
  getNextToppersDocuments,
  getPhysicsWallahDocuments,
  getRelatedDocuments,
  normalizeTags,
  validateDocumentInput,
} from './libraryLogic';
import { createEducationalPdfBytes } from './pdfGenerator';
import type { PdfDocumentMeta } from '../types/library';

const sampleDocs: PdfDocumentMeta[] = [
  {
    id: 'doc-1',
    title: 'Next Toppers Class 10 Mathematics Standard Paper 1',
    description: 'Full syllabus board pattern sample paper with step-by-step solutions.',
    classLevel: '10',
    subject: 'Mathematics',
    category: 'Next Toppers Papers',
    subCategory: 'Next Toppers Class 10 Sample Papers',
    year: '2026',
    tags: ['CBSE', 'Standard Maths', 'Trigonometry'],
    featured: true,
    downloads: 420,
    fileName: 'nt-maths-10.pdf',
    fileSize: 204800,
    createdAt: 1000,
    updatedAt: 1000,
  },
  {
    id: 'doc-2',
    title: 'CBSE Official Science Sample Question Paper',
    description: 'Competency-based questions for Physics, Chemistry, and Biology.',
    classLevel: '10',
    subject: 'Science',
    category: 'CBSE Sample Papers',
    year: '2026',
    tags: ['CBSE', 'Physics', 'Chemistry'],
    featured: true,
    downloads: 680,
    fileName: 'cbse-science-10.pdf',
    fileSize: 512000,
    createdAt: 2000,
    updatedAt: 2000,
  },
  {
    id: 'doc-3',
    title: 'Class 12 Physics Electrostatics Question Bank',
    description: 'High-yield board numericals and derivations for Chapter 1 & 2.',
    classLevel: '12',
    subject: 'Physics',
    category: 'Question Banks',
    year: '2025',
    tags: ['Electrostatics', 'Derivations'],
    featured: false,
    downloads: 195,
    fileName: 'physics-12-qb.pdf',
    fileSize: 1048576,
    createdAt: 3000,
    updatedAt: 3000,
  },
];

test('filterAndSortDocuments filters by query, class, category, and sorts properly', () => {
  const byQuery = filterAndSortDocuments(sampleDocs, {
    query: 'trigonometry',
    classLevel: 'all',
    subject: 'all',
    category: 'all',
    year: 'all',
    sortBy: 'recent',
  });
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].id, 'doc-1');

  const byClassAndPopular = filterAndSortDocuments(sampleDocs, {
    query: '',
    classLevel: '10',
    subject: 'all',
    category: 'all',
    year: 'all',
    sortBy: 'popular',
  });
  assert.equal(byClassAndPopular.length, 2);
  assert.equal(byClassAndPopular[0].id, 'doc-2');

  const bySubCategory = filterAndSortDocuments(sampleDocs, {
    query: 'next toppers class 10 sample papers',
    classLevel: 'all',
    subject: 'all',
    category: 'all',
    year: 'all',
    sortBy: 'recent',
  });
  assert.equal(bySubCategory.length, 1);
  assert.equal(bySubCategory[0].id, 'doc-1');
});

test('getRelatedDocuments prioritizes matching class and subject', () => {
  const related = getRelatedDocuments(sampleDocs[0], sampleDocs, 2);
  assert.equal(related.length, 2);
  assert.equal(related[0].id, 'doc-2');
});

test('computeLibraryStats aggregates downloads, storage, and category counts', () => {
  const stats = computeLibraryStats(sampleDocs);
  assert.equal(stats.totalDocuments, 3);
  assert.equal(stats.totalDownloads, 1295);
  assert.equal(stats.featuredCount, 2);
  assert.equal(stats.categoryCounts['Next Toppers Papers'], 1);
  assert.equal(stats.categoryCounts['Question Banks'], 1);
});

test('normalizeTags deduplicates case-insensitively and trims whitespace', () => {
  assert.deepEqual(normalizeTags(' CBSE, math , cbse,  Sample Paper '), [
    'CBSE',
    'math',
    'Sample Paper',
  ]);
});

test('validateDocumentInput enforces required fields and PDF file type', () => {
  const missingTitle = validateDocumentInput(
    {
      title: ' ',
      description: 'Valid description',
      classLevel: '10',
      subject: 'Mathematics',
      category: 'Practice Papers',
      subCategory: '',
      year: '2026',
      tagsRaw: '',
      featured: false,
    },
    { requireFile: false, file: null }
  );
  assert.equal(missingTitle, 'Document title is required.');

  const missingFile = validateDocumentInput(
    {
      title: 'Practice Paper 1',
      description: 'Valid description',
      classLevel: '10',
      subject: 'Mathematics',
      category: 'Practice Papers',
      subCategory: '',
      year: '2026',
      tagsRaw: '',
      featured: false,
    },
    { requireFile: true, file: null }
  );
  assert.equal(missingFile, 'Please choose a PDF file to upload.');
});

test('formatBytes renders human-readable sizes', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1024), '1.0 KB');
  assert.equal(formatBytes(1048576), '1.0 MB');
});

test('createEducationalPdfBytes outputs valid PDF 1.4 binary structure', () => {
  const bytes = createEducationalPdfBytes({
    title: 'Class 10 Mathematics Sample Paper',
    subjectLabel: 'Mathematics',
    classLabel: 'Class 10',
    categoryLabel: 'Next Toppers Papers',
    year: '2026',
    pages: [
      {
        heading: 'Section A: Multiple Choice Questions',
        subheading: 'Maximum Marks: 80 | Time: 3 Hours',
        lines: ['Q1. Find the HCF of 96 and 404 using prime factorization.'],
      },
      {
        heading: 'Section B: Short Answer Solutions',
        lines: ['Answer 1: 96 = 2^5 * 3 and 404 = 2^2 * 101, so HCF = 4.'],
      },
    ],
  });

  const text = new TextDecoder('latin1').decode(bytes);
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.includes('/Type /Catalog'));
  assert.ok(text.includes('/Count 2'));
  assert.ok(text.includes('xref'));
  assert.ok(text.trimEnd().endsWith('%%EOF'));
});

test('getNextToppersDocuments and getPhysicsWallahDocuments filter by category or tags', () => {
  const mixedDocs: PdfDocumentMeta[] = [
    ...sampleDocs,
    {
      id: 'doc-pw-1',
      title: 'Physics Wallah Class 10 Science Udaan Paper',
      description: 'PW batch mock test paper.',
      classLevel: '10',
      subject: 'Science',
      category: 'Physics Wallah Papers',
      year: '2026',
      tags: ['PW', 'Science'],
      featured: false,
      downloads: 300,
      fileName: 'pw-sci-10.pdf',
      fileSize: 102400,
      createdAt: 4000,
      updatedAt: 4000,
    },
    {
      id: 'doc-pw-2',
      title: 'Arjuna JEE Formula Sheet',
      description: 'Quick formula sheet.',
      classLevel: '11',
      subject: 'Physics',
      category: 'Notes & Study Materials',
      year: '2026',
      tags: ['PW', 'Physics'],
      featured: false,
      downloads: 150,
      fileName: 'arjuna-pw.pdf',
      fileSize: 90000,
      createdAt: 4100,
      updatedAt: 4100,
    },
  ];

  const nt = getNextToppersDocuments(mixedDocs);
  assert.equal(nt.length, 1);
  assert.equal(nt[0].id, 'doc-1');

  const pw = getPhysicsWallahDocuments(mixedDocs);
  assert.equal(pw.length, 2);
  assert.equal(pw[0].id, 'doc-pw-1');
  assert.equal(pw[1].id, 'doc-pw-2');
});
