export function assessQuality(markdown) {
  if (!markdown?.trim()) return { score: 0, warnings: ['没有可读文字，扫描件可能需要 OCR'], retry: true };
  // Detect runs of UTF-8 bytes interpreted as Latin-1 or Windows-1252.
  const broken = markdown.match(/[\u00e0-\u00ef][\u0080-\u00bf\u0152\u0153\u0160\u0161\u0178\u017d\u017e\u0192\u2013-\u203a\u20ac\u2122]{2}/g) || [];
  const corrupted = broken.length >= 3;
  const warnings = [];
  const lines = (markdown || '').split(/\r?\n/);
  let garbled = 0;
  const suspicious = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes('\uFFFD')) garbled++;
    const letters = (line.match(/[A-Za-z]/g) || []).length;
    const single = (line.match(/\b[A-Za-z]\b/g) || []).length;
    if (letters > 8 && single / letters > 0.5) suspicious.push(i + 1);
  }
  if (garbled > 0) warnings.push(`发现 ${garbled} 行包含乱码字符，建议人工核对`);
  if (suspicious.length > 0) warnings.push(`第 ${suspicious.slice(0, 5).join('、')} 行疑似公式或排版错乱`);
  if (corrupted) warnings.push('疑似中文编码异常，请检查原文件的字符集');
  const score = 100 - (corrupted ? 40 : 0) - Math.min(40, garbled * 10) - Math.min(15, suspicious.length * 3);
  return { score, warnings, retry: corrupted || garbled > 0 };

}