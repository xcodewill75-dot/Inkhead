// Real WebSocket Online Co-op Client
// Connects to the built-in server (/ws) OR a custom Render WebSocket URL (wss://your-app.onrender.com/ws)

import { Difficulty, HeroEntity, StageId, WeaponId } from './types';

export type OnlineStatus = 'offline' | 'connecting' | 'waiting' | 'ready' | 'error';
export type OnlineRole = 'none' | 'host' | 'guest';

export interface OnlineRoomSnapshot {
  status: OnlineStatus;
  role: OnlineRole;
  code: string;
  playerCount: number;
  serverUrl: string;
  error?: string;
}

export interface RemotePlayerSync {
  x: number;
  y: number;
  facing: 1 | -1;
  anim: HeroEntity['anim'];
  hp: number;
  maxHp: number;
  ghostY?: number;
  bossHp?: number;
  bossPhase?: number;
  bossScore?: number;
  bulletEvent?: { x: number; y: number; vx: number; vy: number; weapon: WeaponId; isEx: boolean };
}

export class OnlineCoopClient {
  private ws: WebSocket | null = null;
  private status: OnlineStatus = 'offline';
  private role: OnlineRole = 'none';
  private code = '';
  private playerCount = 0;
  private serverUrl = '';
  private error?: string;

  onStateChange?: (snap: OnlineRoomSnapshot) => void;
  onStartStage?: (stageId: StageId, difficulty: Difficulty) => void;
  onRemoteSync?: (data: RemotePlayerSync) => void;
  onRemoteDamage?: (damage: number) => void;

  getDefaultServerUrl(): string {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  getSnapshot(): OnlineRoomSnapshot {
    return {
      status: this.status,
      role: this.role,
      code: this.code,
      playerCount: this.playerCount,
      serverUrl: this.serverUrl || this.getDefaultServerUrl(),
      error: this.error,
    };
  }

  private emit(): void {
    this.onStateChange?.(this.getSnapshot());
  }

  private normalizeWsUrl(raw?: string): string {
    const trimmed = (raw || '').trim();
    if (!trimmed) return this.getDefaultServerUrl();
    let url = trimmed;
    if (url.startsWith('https://')) url = 'wss://' + url.slice('https://'.length);
    else if (url.startsWith('http://')) url = 'ws://' + url.slice('http://'.length);
    else if (!url.startsWith('ws://') && !url.startsWith('wss://')) url = 'wss://' + url;
    if (!url.endsWith('/ws')) url = url.replace(/\/+$/, '') + '/ws';
    return url;
  }

  private connect(rawUrl: string | undefined, onOpen: () => void): void {
    this.disconnect();
    this.serverUrl = this.normalizeWsUrl(rawUrl);
    this.status = 'connecting';
    this.error = undefined;
    this.emit();

    try {
      const ws = new WebSocket(this.serverUrl);
      this.ws = ws;

      ws.onopen = () => {
        onOpen();
      };

      ws.onmessage = (evt) => {
        let msg: Record<string, unknown>;
        try {
          msg = JSON.parse(String(evt.data));
        } catch {
          return;
        }
        const type = String(msg.type || '');

        if (type === 'room:joined') {
          this.role = msg.role === 'guest' ? 'guest' : 'host';
          this.code = String(msg.code || '');
          this.status = this.role === 'host' ? 'waiting' : 'ready';
          this.emit();
        } else if (type === 'room:state') {
          this.code = String(msg.code || this.code);
          this.playerCount = Number(msg.playerCount || 1);
          this.status = this.playerCount >= 2 ? 'ready' : 'waiting';
          this.emit();
        } else if (type === 'room:start') {
          this.onStartStage?.(
            String(msg.stageId || 'kettleton') as StageId,
            String(msg.difficulty || 'regular') as Difficulty
          );
        } else if (type === 'player:sync') {
          this.onRemoteSync?.(msg as unknown as RemotePlayerSync);
        } else if (type === 'player:damage') {
          this.onRemoteDamage?.(Number(msg.damage || 0));
        } else if (type === 'room:closed') {
          this.error = 'Host closed the room';
          this.disconnect('error');
        } else if (type === 'room:error') {
          this.error = String(msg.message || 'Connection error');
          this.status = 'error';
          this.emit();
        }
      };

      ws.onerror = () => {
        this.error = 'Could not connect to server';
        this.status = 'error';
        this.emit();
      };

      ws.onclose = () => {
        if (this.status !== 'offline' && this.status !== 'error') {
          this.status = 'offline';
          this.role = 'none';
          this.playerCount = 0;
          this.emit();
        }
      };
    } catch {
      this.error = 'Invalid WebSocket URL';
      this.status = 'error';
      this.emit();
    }
  }

  createRoom(rawUrl?: string): void {
    this.connect(rawUrl, () => {
      this.send({ type: 'room:create', name: 'P1' });
    });
  }

  joinRoom(code: string, rawUrl?: string): void {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    this.connect(rawUrl, () => {
      this.send({ type: 'room:join', code: clean, name: 'P2' });
    });
  }

  startStage(stageId: StageId, difficulty: Difficulty): void {
    this.send({ type: 'room:start', stageId, difficulty });
  }

  sendPlayerSync(data: RemotePlayerSync): void {
    this.send({ type: 'player:sync', ...data });
  }

  sendDamage(damage: number): void {
    this.send({ type: 'player:damage', damage });
  }

  private send(payload: unknown): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  disconnect(nextStatus: OnlineStatus = 'offline'): void {
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: 'room:leave' }));
        }
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.role = 'none';
    this.code = '';
    this.playerCount = 0;
    this.status = nextStatus;
    if (nextStatus === 'offline') this.error = undefined;
    this.emit();
  }
}
