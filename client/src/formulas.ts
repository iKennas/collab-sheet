/** Parse A1-style ref to row/col (0-based). */
export function parseRef(ref: string): { row: number; col: number } | null {
  const m = /^([A-Z]+)(\d+)$/i.exec(ref.trim());
  if (!m) return null;
  const col = m[1].toUpperCase().split('').reduce((n, c) => n * 26 + (c.charCodeAt(0) - 64), 0) - 1;
  const row = parseInt(m[2], 10) - 1;
  return { row, col };
}

export function parseRange(range: string): { row: number; col: number }[] {
  const [start, end] = range.split(':');
  const a = parseRef(start);
  const b = parseRef(end ?? start);
  if (!a || !b) return [];
  const cells: { row: number; col: number }[] = [];
  for (let r = Math.min(a.row, b.row); r <= Math.max(a.row, b.row); r++) {
    for (let c = Math.min(a.col, b.col); c <= Math.max(a.col, b.col); c++) {
      cells.push({ row: r, col: c });
    }
  }
  return cells;
}

export type CellGetter = (row: number, col: number) => string;

function num(v: string): number {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
}

/** Evaluate formula stub: =SUM(A1:A3) */
export function evaluateFormula(raw: string, get: CellGetter): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith('=')) return raw;

  const expr = trimmed.slice(1).trim();
  const sumMatch = /^SUM\(([^)]+)\)$/i.exec(expr);
  if (sumMatch) {
    const cells = parseRange(sumMatch[1]);
    const total = cells.reduce((s, { row, col }) => s + num(get(row, col)), 0);
    return String(total);
  }

  return raw;
}
