export function checkQuality(markdown) {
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
  return warnings;
}