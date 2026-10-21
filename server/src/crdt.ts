export interface CellValue {
  raw: string;
  ts: number;
  clientId: string;
}

export type SheetState = Map<string, CellValue>;

export function cellKey(row: number, col: number): string {
  return `${row},${col}`;
}

/** Last-writer-wins CRDT merge per cell. */
export function mergeCell(
  existing: CellValue | undefined,
  incoming: CellValue,
): CellValue {
  if (!existing) return incoming;
  if (incoming.ts > existing.ts) return incoming;
  if (incoming.ts < existing.ts) return existing;
  return incoming.clientId > existing.clientId ? incoming : existing;
}

export function applyUpdate(state: SheetState, key: string, value: CellValue): SheetState {
  const next = new Map(state);
  const merged = mergeCell(state.get(key), value);
  next.set(key, merged);
  return next;
}

export function encodeState(state: SheetState): Record<string, CellValue> {
  return Object.fromEntries(state);
}

export function decodeState(obj: Record<string, CellValue>): SheetState {
  return new Map(Object.entries(obj));
}
