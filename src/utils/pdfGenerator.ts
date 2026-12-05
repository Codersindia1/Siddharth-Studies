/**
 * Pure zero-dependency PDF 1.4 binary generator.
 * Produces standards-compliant multi-page PDF documents for Siddharth Studies
 * starter library resources so visitors can preview real embedded PDFs and
 * download valid .pdf files offline.
 */

export interface PdfPageContent {
  heading: string;
  subheading?: string;
  lines: string[];
}

export interface PdfSpec {
  title: string;
  author?: string;
  subjectLabel: string;
  classLabel: string;
  categoryLabel: string;
  year: string;
  pages: PdfPageContent[];
}

function escapePdfText(input: string): string {
  // Strip non-ASCII chars to keep standard PDF WinAnsiEncoding valid
  const ascii = input.replace(/[^\x20-\x7E]/g, ' ');
  return ascii
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapText(text: string, maxChars: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ' ' + word;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function buildPageStream(spec: PdfSpec, page: PdfPageContent, pageIndex: number, totalPages: number): string {
  const ops: string[] = [];

  // Deep navy header banner
  ops.push('0.04 0.08 0.18 rg');
  ops.push('0 742 612 100 re f');

  // Electric blue accent strip under banner
  ops.push('0.18 0.45 0.96 rg');
  ops.push('0 738 612 4 re f');

  // Brand title in header
  ops.push('BT');
  ops.push('/F2 11 Tf');
  ops.push('0.60 0.78 1.00 rg');
  ops.push('48 812 Td');
  ops.push(`(${escapePdfText('SIDDHARTH STUDIES  |  FREE EDUCATIONAL LIBRARY')}) Tj`);
  ops.push('ET');

  // Document title in header
  ops.push('BT');
  ops.push('/F2 16 Tf');
  ops.push('1 1 1 rg');
  ops.push('48 784 Td');
  const titleTrunc = spec.title.length > 56 ? `${spec.title.slice(0, 53)}...` : spec.title;
  ops.push(`(${escapePdfText(titleTrunc)}) Tj`);
  ops.push('ET');

  // Metadata bar inside header
  ops.push('BT');
  ops.push('/F1 9.5 Tf');
  ops.push('0.80 0.86 0.96 rg');
  ops.push('48 758 Td');
  const metaLine = `${spec.classLabel}  |  ${spec.subjectLabel}  |  ${spec.categoryLabel}  |  Edition ${spec.year}`;
  ops.push(`(${escapePdfText(metaLine)}) Tj`);
  ops.push('ET');

  // Page section heading
  let cursorY = 700;
  ops.push('BT');
  ops.push('/F2 14 Tf');
  ops.push('0.08 0.12 0.24 rg');
  ops.push(`48 ${cursorY} Td`);
  ops.push(`(${escapePdfText(page.heading)}) Tj`);
  ops.push('ET');
  cursorY -= 20;

  if (page.subheading) {
    ops.push('BT');
    ops.push('/F1 10.5 Tf');
    ops.push('0.24 0.36 0.68 rg');
    ops.push(`48 ${cursorY} Td`);
    ops.push(`(${escapePdfText(page.subheading)}) Tj`);
    ops.push('ET');
    cursorY -= 16;
  }

  // Hairline divider
  ops.push('0.82 0.85 0.91 RG');
  ops.push('0.75 w');
  ops.push(`48 ${cursorY} m 564 ${cursorY} l S`);
  cursorY -= 24;

  // Body paragraphs and questions
  for (const rawLine of page.lines) {
    if (!rawLine.trim()) {
      cursorY -= 10;
      continue;
    }
    const isBoldLine =
      rawLine.startsWith('Q') ||
      rawLine.startsWith('Section') ||
      rawLine.startsWith('Key') ||
      rawLine.startsWith('Formula') ||
      rawLine.startsWith('Answer') ||
      rawLine.startsWith('Note:');
    const wrapped = wrapText(rawLine, 84);
    for (let i = 0; i < wrapped.length; i += 1) {
      if (cursorY < 76) break;
      ops.push('BT');
      ops.push(`${isBoldLine && i === 0 ? '/F2' : '/F1'} 10.5 Tf`);
      ops.push(isBoldLine && i === 0 ? '0.07 0.10 0.19 rg' : '0.18 0.22 0.30 rg');
      ops.push(`48 ${cursorY} Td`);
      ops.push(`(${escapePdfText(wrapped[i])}) Tj`);
      ops.push('ET');
      cursorY -= 15;
    }
    cursorY -= 4;
  }

  // Footer rule and page number
  ops.push('0.86 0.89 0.94 RG');
  ops.push('0.6 w');
  ops.push('48 52 m 564 52 l S');

  ops.push('BT');
  ops.push('/F1 9 Tf');
  ops.push('0.42 0.48 0.58 rg');
  ops.push('48 36 Td');
  ops.push(`(${escapePdfText('Siddharth Studies - Your Free Library. Your Smarter Future.')}) Tj`);
  ops.push('ET');

  ops.push('BT');
  ops.push('/F1 9 Tf');
  ops.push('0.42 0.48 0.58 rg');
  ops.push('505 36 Td');
  ops.push(`(${escapePdfText(`Page ${pageIndex + 1} of ${totalPages}`)}) Tj`);
  ops.push('ET');

  return ops.join('\n');
}

export function createEducationalPdfBytes(spec: PdfSpec): Uint8Array {
  const encoder = new TextEncoder();
  const pages = spec.pages.length > 0 ? spec.pages : [{ heading: spec.title, lines: ['Study material'] }];

  // Object allocation:
  // 1: Catalog
  // 2: Pages
  // 3: Font F1 (Helvetica)
  // 4: Font F2 (Helvetica-Bold)
  // 5..(5 + 2*N - 1): Page objects & Content stream objects
  const objects: string[] = [];
  const pageObjIds: number[] = [];

  for (let i = 0; i < pages.length; i += 1) {
    const pageId = 5 + i * 2;
    pageObjIds.push(pageId);
  }

  objects.push(`1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n`);
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`
  );
  objects.push(
    `3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n`
  );
  objects.push(
    `4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n`
  );

  for (let i = 0; i < pages.length; i += 1) {
    const pageId = 5 + i * 2;
    const contentId = pageId + 1;
    const stream = buildPageStream(spec, pages[i], i, pages.length);
    const streamBytesLength = encoder.encode(stream).length;

    objects.push(
      `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${contentId} 0 obj\n<< /Length ${streamBytesLength} >>\nstream\n${stream}\nendstream\nendobj\n`
    );
  }

  const header = '%PDF-1.4\n%\xFF\xFF\xFF\xFF\n';
  const chunks: Uint8Array[] = [encoder.encode(header)];
  let offset = chunks[0].length;
  const offsets: number[] = [0];

  for (const objStr of objects) {
    offsets.push(offset);
    const bytes = encoder.encode(objStr);
    chunks.push(bytes);
    offset += bytes.length;
  }

  const xrefStart = offset;
  const xrefLines = [`xref\n0 ${offsets.length}\n0000000000 65535 f \n`];
  for (let i = 1; i < offsets.length; i += 1) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  const trailer = `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  chunks.push(encoder.encode(xrefLines.join('') + trailer));

  const totalLength = chunks.reduce((sum, arr) => sum + arr.length, 0);
  const output = new Uint8Array(totalLength);
  let writePos = 0;
  for (const chunk of chunks) {
    output.set(chunk, writePos);
    writePos += chunk.length;
  }
  return output;
}

export function createEducationalPdfBlob(spec: PdfSpec): Blob {
  const bytes = createEducationalPdfBytes(spec);
  return new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
}
