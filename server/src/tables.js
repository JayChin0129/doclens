export function extractTables(markdown) {
  const lines = (markdown || '').split(/\r?\n/);
  const tables = [];
  let cur = [];
  let inTable = false;
  const flush = () => {
    if (cur.length >= 2) tables.push(cur.join('\n'));
    cur = [];
    inTable = false;
  };
  for (const line of lines) {
    const trimmed = line.trim();
    const isTableLine = trimmed.startsWith('|') && trimmed.endsWith('|');
    if (isTableLine) {
      cur.push(trimmed);
      inTable = true;
    } else if (inTable) {
      flush();
    }
  }
  if (inTable) flush();
  return tables;
}

function csvEscape(cell) {
  if (/[",\r\n]/.test(cell)) {
    return '"' + cell.replace(/"/g, '""') + '"';
  }
  return cell;
}

export function markdownTableToCsv(mdTable) {
  const rows = mdTable.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.startsWith('|'));
  const parsed = rows.map((r) => r.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim()));
  const header = parsed[0] || [];
  const data = parsed.slice(1).filter((row) => !row.every((c) => /^:?-{3,}:?$/.test(c)));
  return [header, ...data].map((row) => row.map(csvEscape).join(',')).join('\n');
}

export function extractTablesAsText(markdown) {
  const tables = extractTables(markdown);
  if (!tables.length) return '未在文档中找到表格';
  const parts = tables.map((t, i) => {
    const csv = markdownTableToCsv(t);
    return '## 表格 ' + (i + 1) + '\n\n' + t + '\n\n**CSV**\n\n```csv\n' + csv + '\n```';
  });
  return '共找到 ' + tables.length + ' 个表格：\n\n' + parts.join('\n\n');
}