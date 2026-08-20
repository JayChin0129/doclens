export type Chunk = { id: string; label: string; text: string };

export function chunkMarkdown(md: string): { chunks: Chunk[]; annotated: string } {
  const lines = (md || '').split(/\r?\n/);
  const chunks: Chunk[] = [];
  let cur = '';
  let n = 0;
  const flush = () => {
    const t = cur.trim();
    if (t) {
      n += 1;
      chunks.push({ id: `src-${n}`, label: `§${n}`, text: t });
    }
    cur = '';
  };
  for (const line of lines) {
    if (/^#{1,6}\s/.test(line)) {
      flush();
      cur = line + '\n';
    } else {
      cur += line + '\n';
    }
  }
  flush();
  const annotated = chunks.map((c) => `[${c.label}] ${c.text}`).join('\n\n');
  return { chunks, annotated };
}

export function addCitationLinks(text: string): string {
  return (text || '').replace(/\[§\s*(\d+)\]/g, (_m, n: string) => `[§${n}](#src-${n})`);
}