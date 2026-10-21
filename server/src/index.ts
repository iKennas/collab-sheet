import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { WebSocketServer, WebSocket } from 'ws';
import {
  type SheetState,
  applyUpdate,
  decodeState,
  encodeState,
  type CellValue,
} from './crdt.js';

const PORT = Number(process.env.PORT) || 4200;
const rooms = new Map<string, SheetState>();
let lamport = 0;

function nextTs(): number {
  return ++lamport;
}

function getRoom(id: string): SheetState {
  let room = rooms.get(id);
  if (!room) {
    room = new Map();
    rooms.set(id, room);
  }
  return room;
}

function broadcast(roomId: string, msg: object, except?: WebSocket): void {
  const payload = JSON.stringify(msg);
  for (const [ws, meta] of clients) {
    if (meta.roomId === roomId && ws !== except && ws.readyState === WebSocket.OPEN) {
      ws.send(payload);
    }
  }
}

interface ClientMeta {
  roomId: string;
  clientId: string;
}

const clients = new Map<WebSocket, ClientMeta>();

const app = express();
app.use(cors());
app.get('/health', (_req, res) => res.json({ ok: true }));

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    let msg: { type: string; [k: string]: unknown };
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    if (msg.type === 'join') {
      const roomId = String(msg.roomId ?? 'default');
      const clientId = String(msg.clientId ?? crypto.randomUUID());
      clients.set(ws, { roomId, clientId });
      const state = getRoom(roomId);
      ws.send(JSON.stringify({ type: 'sync', cells: encodeState(state), clientId }));
      return;
    }

    const meta = clients.get(ws);
    if (!meta) return;

    if (msg.type === 'cell-update') {
      const key = String(msg.key);
      const rawVal = String(msg.raw ?? '');
      const value: CellValue = {
        raw: rawVal,
        ts: typeof msg.ts === 'number' ? msg.ts : nextTs(),
        clientId: meta.clientId,
      };
      const room = getRoom(meta.roomId);
      const next = applyUpdate(room, key, value);
      rooms.set(meta.roomId, next);
      broadcast(meta.roomId, { type: 'cell-update', key, value }, ws);
    }

    if (msg.type === 'column-width') {
      broadcast(meta.roomId, {
        type: 'column-width',
        col: msg.col,
        width: msg.width,
      }, ws);
    }
  });

  ws.on('close', () => clients.delete(ws));
});

if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => console.log(`collab-sheet server on :${PORT}`));
}

export { server, getRoom, rooms };
