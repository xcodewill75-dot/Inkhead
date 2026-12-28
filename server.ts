import http from 'http';
import path from 'path';
import fs from 'fs';
import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

interface RoomMember {
  id: string;
  role: 'host' | 'guest';
  name: string;
  ws: WebSocket;
}

interface RoomState {
  code: string;
  host?: RoomMember;
  guest?: RoomMember;
  stageId?: string;
  difficulty?: string;
  createdAt: number;
}

const rooms = new Map<string, RoomState>();

function makeCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? makeCode() : code;
}

function sendJson(ws: WebSocket | undefined, payload: unknown): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // ignore send failure
  }
}

function broadcastRoomState(room: RoomState): void {
  const payload = {
    type: 'room:state',
    code: room.code,
    hasHost: Boolean(room.host),
    hasGuest: Boolean(room.guest),
    hostName: room.host?.name ?? 'P1',
    guestName: room.guest?.name ?? null,
    playerCount: (room.host ? 1 : 0) + (room.guest ? 1 : 0),
    stageId: room.stageId ?? null,
    difficulty: room.difficulty ?? null,
  };
  sendJson(room.host?.ws, payload);
  sendJson(room.guest?.ws, payload);
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size, uptime: Math.round(process.uptime()) });
  });

  // Mount Vite middleware in development, or static dist/ in production (e.g. Render deploy)
  const distDir = path.resolve(__dirname, 'dist');
  if (isProd && fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const server = http.createServer(app);

  // Attach WebSocket multiplayer server on the same port (/ws)
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let memberRoom: RoomState | null = null;
    let memberRole: 'host' | 'guest' | null = null;

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'room:create') {
        if (memberRoom) leaveRoom();
        const code = makeCode();
        const room: RoomState = {
          code,
          createdAt: Date.now(),
          host: { id: `h-${Date.now()}`, role: 'host', name: String(msg.name || 'P1').slice(0, 16), ws },
        };
        rooms.set(code, room);
        memberRoom = room;
        memberRole = 'host';
        sendJson(ws, { type: 'room:joined', role: 'host', code });
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:join') {
        const code = String(msg.code || '').trim().toUpperCase();
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'room:error', message: 'Room not found' });
          return;
        }
        if (room.guest && room.guest.ws.readyState === WebSocket.OPEN) {
          sendJson(ws, { type: 'room:error', message: 'Room is full' });
          return;
        }
        if (memberRoom) leaveRoom();
        room.guest = { id: `g-${Date.now()}`, role: 'guest', name: String(msg.name || 'P2').slice(0, 16), ws };
        memberRoom = room;
        memberRole = 'guest';
        sendJson(ws, { type: 'room:joined', role: 'guest', code: room.code });
        broadcastRoomState(room);
        return;
      }

      if (!memberRoom || !memberRole) return;

      if (type === 'room:leave') {
        leaveRoom();
        return;
      }

      if (type === 'room:start' && memberRole === 'host') {
        memberRoom.stageId = String(msg.stageId || 'kettleton');
        memberRoom.difficulty = String(msg.difficulty || 'regular');
        const startPayload = {
          type: 'room:start',
          stageId: memberRoom.stageId,
          difficulty: memberRoom.difficulty,
        };
        sendJson(memberRoom.host?.ws, startPayload);
        sendJson(memberRoom.guest?.ws, startPayload);
        return;
      }

      if (type === 'player:sync') {
        const target = memberRole === 'host' ? memberRoom.guest?.ws : memberRoom.host?.ws;
        sendJson(target, msg);
        return;
      }

      if (type === 'player:damage' && memberRole === 'guest') {
        sendJson(memberRoom.host?.ws, msg);
        return;
      }

      if (type === 'ping') {
        sendJson(ws, { type: 'pong', ts: Date.now() });
      }
    });

    function leaveRoom() {
      if (!memberRoom || !memberRole) return;
      const room = memberRoom;
      if (memberRole === 'host') {
        sendJson(room.guest?.ws, { type: 'room:closed' });
        rooms.delete(room.code);
      } else {
        room.guest = undefined;
        broadcastRoomState(room);
      }
      memberRoom = null;
      memberRole = null;
    }

    ws.on('close', leaveRoom);
    ws.on('error', leaveRoom);
  });

  // Periodic stale room cleanup (older than 4 hours)
  setInterval(() => {
    const now = Date.now();
    for (const [code, room] of rooms.entries()) {
      if (now - room.createdAt > 14400000 && !room.host && !room.guest) {
        rooms.delete(code);
      }
    }
  }, 600000);

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Inkwell Capers server listening on http://localhost:${PORT} (WS: /ws)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
