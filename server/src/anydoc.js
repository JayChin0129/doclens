import { assessQuality } from './quality.js';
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

  if (isPdf) return convertPdf(buffer);

  const markdown = await toMarkdownBytes(buffer, format ?? undefined);
  return { markdown, format: format ?? 'unknown', ...assessQuality(markdown) };
}

export async function convertPdf(buffer, primary = toMarkdownBytes, backup = extractPdfMarkdown) {
  let first;
  try {
    const markdown = await primary(buffer, 'pdf');
    first = { markdown, format: 'pdf', ...assessQuality(markdown) };
    if (!first.retry) return first;
  } catch (error) {
    first = { error: error.message };
  }

  try {
    const markdown = await backup(buffer);
    const quality = assessQuality(markdown);
    if (!markdown.trim()) throw new Error('未提取到文字，请检查是否需要 OCR');
    if (first.markdown?.trim() && first.score >= quality.score) return first;
    return { markdown, format: 'pdf', fallback: 'pdfplumber', ...quality };
  } catch (error) {
    if (!first.markdown?.trim()) {
      throw new Error([first.error, error.message].filter(Boolean).join(' / '));
    }
    first.warnings.push('备用解析失败，已保留原结果：' + error.message);
    return first;
  }
}
