import { useCallback, useEffect, useRef, useState } from 'react';
import type { CellValue, Cells } from './sheet';
import { cellKey, getRaw } from './sheet';
import { evaluateFormula } from './formulas';
import './App.css';

const ROWS = 20;
const COLS = 8;
const DEFAULT_WIDTH = 100;

function colLabel(c: number): string {
  let n = c + 1;
  let s = '';
  while (n > 0) {
    n--;
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26);
  }
  return s;
}

interface Props {
  roomId: string;
}

export default function App({ roomId }: Props) {
  const [cells, setCells] = useState<Cells>({});
  const [widths, setWidths] = useState<Record<number, number>>({});
  const [active, setActive] = useState<{ row: number; col: number } | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const clientIdRef = useRef(crypto.randomUUID());
  const lamportRef = useRef(0);

  const connect = useCallback(() => {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({
        type: 'join',
        roomId,
        clientId: clientIdRef.current,
      }));
    };

    ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data as string);
      if (msg.type === 'sync') {
        setCells(msg.cells ?? {});
        return;
      }
      if (msg.type === 'cell-update') {
        setCells((prev) => ({ ...prev, [msg.key]: msg.value as CellValue }));
        return;
      }
      if (msg.type === 'column-width') {
        setWidths((prev) => ({ ...prev, [msg.col as number]: msg.width as number }));
      }
    };

    return () => ws.close();
  }, [roomId]);

  useEffect(() => {
    const cleanup = connect();
    return cleanup;
  }, [connect]);

  const sendCell = (row: number, col: number, raw: string) => {
    const key = cellKey(row, col);
    const ts = ++lamportRef.current;
    const value: CellValue = { raw, ts, clientId: clientIdRef.current };
    setCells((prev) => ({ ...prev, [key]: value }));
    wsRef.current?.send(JSON.stringify({ type: 'cell-update', key, raw, ts }));
  };

  const sendWidth = (col: number, width: number) => {
    setWidths((prev) => ({ ...prev, [col]: width }));
    wsRef.current?.send(JSON.stringify({ type: 'column-width', col, width }));
  };

  const display = (row: number, col: number) => {
    const raw = getRaw(cells, row, col);
    return evaluateFormula(raw, (r, c) => getRaw(cells, r, c));
  };

  return (
    <div className="sheet-wrap">
      <header>
        <h1>collab-sheet</h1>
        <span className="room">Room: {roomId}</span>
      </header>
      <table className="grid">
        <thead>
          <tr>
            <th className="corner" />
            {Array.from({ length: COLS }, (_, c) => (
              <th key={c} style={{ width: widths[c] ?? DEFAULT_WIDTH }}>
                {colLabel(c)}
                <div
                  className="resize-handle"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    const startX = e.clientX;
                    const startW = widths[c] ?? DEFAULT_WIDTH;
                    const onMove = (ev: MouseEvent) => {
                      sendWidth(c, Math.max(40, startW + ev.clientX - startX));
                    };
                    const onUp = () => {
                      window.removeEventListener('mousemove', onMove);
                      window.removeEventListener('mouseup', onUp);
                    };
                    window.addEventListener('mousemove', onMove);
                    window.addEventListener('mouseup', onUp);
                  }}
                />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: ROWS }, (_, row) => (
            <tr key={row}>
              <td className="row-label">{row + 1}</td>
              {Array.from({ length: COLS }, (_, col) => {
                const isActive = active?.row === row && active?.col === col;
                return (
                  <td key={col} style={{ width: widths[col] ?? DEFAULT_WIDTH }}>
                    {isActive ? (
                      <input
                        autoFocus
                        className="cell-input"
                        defaultValue={getRaw(cells, row, col)}
                        onBlur={(e) => {
                          sendCell(row, col, e.target.value);
                          setActive(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
                        }}
                      />
                    ) : (
                      <div
                        className="cell"
                        onClick={() => setActive({ row, col })}
                      >
                        {display(row, col)}
                      </div>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
