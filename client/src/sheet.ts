export interface CellValue {
  raw: string;
  ts: number;
  clientId: string;
}

export type Cells = Record<string, CellValue>;

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

export function getRaw(cells: Cells, row: number, col: number): string {
  return cells[cellKey(row, col)]?.raw ?? '';
}
