import { toMarkdownBytes, formatFromBytes } from '@firecrawl/anydoc';
import { extractPdfMarkdown } from './pdf-fallback.js';

function isPdfBuffer(buffer) {
  return buffer.length >= 5 && buffer.subarray(0, 5).toString('ascii') === '%PDF-';
}

export async function convertBuffer(buffer, originalName = '') {
  let format = null;
  try {
    format = formatFromBytes(buffer);
  } catch {
    format = null;
  }
  if (!format && /\.csv$/i.test(originalName || '')) {
    format = 'csv';
  }

  const isPdf = format === 'pdf' || isPdfBuffer(buffer) || /\.pdf$/i.test(originalName || '');

  if (isPdf) {
    try {
      const markdown = await toMarkdownBytes(buffer, 'pdf');
      return { markdown, format: 'pdf' };
    } catch {
      const markdown = await extractPdfMarkdown(buffer);
      return { markdown, format: 'pdf', fallback: 'pdfplumber' };
    }
  }

  const markdown = await toMarkdownBytes(buffer, format ?? undefined);
  return { markdown, format: format ?? 'unknown' };
}