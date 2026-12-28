import { useState } from 'react';
import { Globe, Play, Users, Wifi, WifiOff, X, Copy, Check } from 'lucide-react';
import { OnlineRoomSnapshot } from '../game/network';
import { Difficulty, Language, STAGES, StageId } from '../game/types';

interface Props {
  language: Language;
  snapshot: OnlineRoomSnapshot;
  defaultDifficulty: Difficulty;
  onCreateRoom: (serverUrl?: string) => void;
  onJoinRoom: (code: string, serverUrl?: string) => void;
  onDisconnect: () => void;
  onStartOnlineStage: (stageId: StageId, difficulty: Difficulty) => void;
  onClose: () => void;
}

export function OnlineCoopModal({
  language,
  snapshot,
  defaultDifficulty,
  onCreateRoom,
  onJoinRoom,
  onDisconnect,
  onStartOnlineStage,
  onClose,
}: Props) {
  const [serverUrl, setServerUrl] = useState(snapshot.serverUrl);
  const [joinCode, setJoinCode] = useState('');
  const [stageId, setStageId] = useState<StageId>('kettleton');
  const [difficulty, setDifficulty] = useState<Difficulty>(defaultDifficulty);
  const [copied, setCopied] = useState(false);

  const copyCode = () => {
    navigator.clipboard?.writeText(snapshot.code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#120b07]/82 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="vintage-card w-full max-w-md rounded-2xl p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b-2 border-[#1e1611]/20 pb-3">
          <div className="flex items-center gap-2">
            <Globe className="w-6 h-6 text-[#2a8660]" />
            <div>
              <h2 className="font-display text-xl sm:text-2xl text-[#1e1611] leading-none">
                {language === 'ru' ? 'ОНЛАЙН КООП (RENDER)' : 'ONLINE CO-OP (RENDER)'}
              </h2>
              <p className="text-[11px] font-bold text-[#61442a] mt-0.5">
                {language === 'ru'
                  ? 'Играйте вдвоём на расстоянии через WebSocket'
                  : 'Play together remotely over WebSocket'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="vintage-btn bg-[#f8eed8] p-1.5 rounded-xl cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Custom Render / Default Server URL */}
        <label className="flex flex-col gap-1">
          <span className="text-xs font-bold text-[#5c3e24]">
            {language === 'ru' ? 'Адрес сервера (свой Render или текущий):' : 'Server URL (your Render or default):'}
          </span>
          <input
            type="text"
            value={serverUrl}
            onChange={(e) => setServerUrl(e.target.value)}
            placeholder="wss://your-app.onrender.com/ws"
            className="rounded-lg border-[2.5px] border-[#1e1611] bg-[#fff9ec] px-3 py-1.5 text-xs font-mono text-[#1e1611]"
          />
        </label>

        {snapshot.error && (
          <div className="rounded-lg bg-[#d94136] text-[#fff6df] border-2 border-[#1e1611] px-3 py-1.5 text-xs font-bold flex items-center gap-1.5">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>{snapshot.error}</span>
          </div>
        )}

        {snapshot.status === 'offline' || snapshot.status === 'error' ? (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={() => onCreateRoom(serverUrl)}
              className="vintage-btn bg-[#2a9c6d] text-[#fff8e6] font-display text-base py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Users className="w-5 h-5" />
              <span>{language === 'ru' ? 'СОЗДАТЬ КОМНАТУ (P1)' : 'CREATE ROOM (P1)'}</span>
            </button>

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={joinCode}
                maxLength={4}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder={language === 'ru' ? 'КОД' : 'CODE'}
                className="w-28 text-center uppercase tracking-[0.2em] font-display text-lg rounded-xl border-[3px] border-[#1e1611] bg-[#fff9ec] py-2 text-[#1e1611]"
              />
              <button
                type="button"
                disabled={joinCode.trim().length < 4}
                onClick={() => onJoinRoom(joinCode, serverUrl)}
                className={`vintage-btn flex-1 font-display text-base py-2 rounded-xl ${
                  joinCode.trim().length >= 4
                    ? 'bg-[#c93e2e] text-[#fff6df] cursor-pointer'
                    : 'bg-[#cbb695] text-[#6d5944] opacity-70 cursor-not-allowed'
                }`}
              >
                {language === 'ru' ? 'ВОЙТИ (P2)' : 'JOIN (P2)'}
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-3 bg-[#fff7e3] border-[3px] border-[#1e1611] rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-bold text-[#2b7a4b]">
                <Wifi className="w-4 h-4" />
                {snapshot.status === 'connecting'
                  ? language === 'ru'
                    ? 'Подключение...'
                    : 'Connecting...'
                  : snapshot.playerCount >= 2
                  ? language === 'ru'
                    ? 'Оба игрока в комнате (2/2)'
                    : 'Both players ready (2/2)'
                  : language === 'ru'
                  ? 'Ожидание друга (1/2)...'
                  : 'Waiting for P2 (1/2)...'}
              </span>
              <span className="text-xs font-display px-2 py-0.5 rounded bg-[#ebb242] border border-[#1e1611]">
                {snapshot.role === 'host' ? 'P1' : 'P2'}
              </span>
            </div>

            {snapshot.code && (
              <div className="flex items-center justify-center gap-2 py-1">
                <span className="font-display text-3xl tracking-[0.25em] text-[#1e1611]">
                  {snapshot.code}
                </span>
                <button
                  type="button"
                  onClick={copyCode}
                  className="vintage-btn bg-[#ffe078] p-1.5 rounded-lg cursor-pointer"
                  title="Copy"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            )}

            {snapshot.role === 'host' && (
              <div className="flex flex-col gap-2 border-t-2 border-[#1e1611]/15 pt-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={stageId}
                    onChange={(e) => setStageId(e.target.value as StageId)}
                    className="rounded-lg border-2 border-[#1e1611] bg-[#fff] px-2 py-1.5 text-xs font-bold text-[#1e1611]"
                  >
                    {STAGES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name[language]}
                      </option>
                    ))}
                  </select>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                    className="rounded-lg border-2 border-[#1e1611] bg-[#fff] px-2 py-1.5 text-xs font-bold text-[#1e1611]"
                  >
                    <option value="simple">{language === 'ru' ? 'Простой' : 'Simple'}</option>
                    <option value="regular">{language === 'ru' ? 'Обычный' : 'Regular'}</option>
                    <option value="expert">{language === 'ru' ? 'Эксперт' : 'Expert'}</option>
                  </select>
                </div>
                <button
                  type="button"
                  disabled={snapshot.playerCount < 2}
                  onClick={() => onStartOnlineStage(stageId, difficulty)}
                  className={`vintage-btn py-2 rounded-xl font-display text-base flex items-center justify-center gap-1.5 ${
                    snapshot.playerCount >= 2
                      ? 'bg-[#c93e2e] text-[#fff6df] cursor-pointer'
                      : 'bg-[#cbb695] text-[#6d5944] opacity-75 cursor-not-allowed'
                  }`}
                >
                  <Play className="w-4 h-4" />
                  <span>{language === 'ru' ? 'НАЧАТЬ БОЙ ВДВОЁМ!' : 'START CO-OP BATTLE!'}</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onDisconnect}
              className="vintage-btn bg-[#e8cfa1] text-[#5e2919] py-1.5 rounded-lg text-xs font-bold cursor-pointer"
            >
              {language === 'ru' ? 'ОТКЛЮЧИТЬСЯ' : 'DISCONNECT'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
