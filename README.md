# collab-sheet

Google Sheets-lite in the browser. Multiple people edit the same grid over
WebSocket; a simple last-writer-wins CRDT keeps cells in sync. Type `=SUM(A1:A3)`
in a cell and it evaluates on the client. Drag column borders to resize.

## Run

```bash
npm install
npm run dev:server   # port 4200
npm run dev:client   # port 5173, proxies /ws to server
```

Open two browser tabs to the same sheet URL and edit cells — changes propagate
in real time.

## Architecture

- **Server** — rooms keyed by sheet ID; broadcasts cell updates with Lamport clocks
- **Client** — React grid, formula stub (`=SUM(range)`), column resize handles
- **Sync** — per-cell CRDT merge: higher timestamp wins; ties broken by client ID

## Test

```bash
npm test
```

## License

MIT
