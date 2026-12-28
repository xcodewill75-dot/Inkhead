import { useState } from 'react';
import { Volume2, X } from 'lucide-react';
import {
  Difficulty,
  DIFFICULTY_INFO,
  GameSettings,
  I18N,
  TouchMode,
} from '../game/types';

interface Props {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onResetProgress: () => void;
  onClose: () => void;
}

export function OptionsModal({ settings, onChange, onResetProgress, onClose }: Props) {
  const t = I18N[settings.language];
  const [confirmReset, setConfirmReset] = useState(false);

  const update = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    onChange({ ...settings, [key]: val });
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#140d09]/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="vintage-card w-full max-w-md rounded-2xl p-5 sm:p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b-2 border-[#1e1611]/20 pb-2.5">
          <h2 className="font-display text-2xl sm:text-3xl text-[#1e1611]">{t.options}</h2>
          <button
            onClick={onClose}
            className="vintage-btn bg-[#f8eed8] p-1.5 rounded-lg cursor-pointer"
            aria-label={t.back}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Music Volume */}
        <label className="flex flex-col gap-1">
          <div className="flex justify-between text-sm font-bold">
            <span className="flex items-center gap-1.5">
              <Volume2 className="w-4 h-4" />
              {t.music}
            </span>
            <span className="tabular-nums">{Math.round(settings.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.musicVolume}
            onChange={(e) => update('musicVolume', parseFloat(e.target.value))}
            className="accent-[#c93e2e] w-full h-2.5 cursor-pointer"
          />
        </label>

        {/* SFX Volume */}
        <label className="flex flex-col gap-1">
          <div className="flex justify-between text-sm font-bold">
            <span>{t.sfx}</span>
            <span className="tabular-nums">{Math.round(settings.sfxVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={settings.sfxVolume}
            onChange={(e) => update('sfxVolume', parseFloat(e.target.value))}
            className="accent-[#c93e2e] w-full h-2.5 cursor-pointer"
          />
        </label>

        {/* Language */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold">{t.language}</span>
          <div className="flex gap-1.5">
            {(['ru', 'en'] as const).map((lang) => (
              <button
                key={lang}
                onClick={() => update('language', lang)}
                className={`px-3.5 py-1.5 rounded-lg border-2 border-[#1e1611] text-xs font-bold cursor-pointer ${
                  settings.language === lang
                    ? 'bg-[#c93e2e] text-[#fff6df]'
                    : 'bg-[#f8eed8] text-[#1e1611]'
                }`}
              >
                {lang === 'ru' ? 'Русский' : 'English'}
              </button>
            ))}
          </div>
        </div>

        {/* Default Difficulty */}
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">{t.difficulty}</span>
          <div className="grid grid-cols-3 gap-1.5">
            {(['simple', 'regular', 'expert'] as Difficulty[]).map((d) => (
              <button
                key={d}
                onClick={() => update('difficulty', d)}
                className={`py-1.5 rounded-lg border-2 border-[#1e1611] text-xs font-bold cursor-pointer ${
                  settings.difficulty === d
                    ? 'bg-[#c93e2e] text-[#fff6df]'
                    : 'bg-[#f8eed8] text-[#1e1611]'
                }`}
              >
                {DIFFICULTY_INFO[d].label[settings.language]}
              </button>
            ))}
          </div>
        </div>

        {/* Toggles */}
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold">{t.filmGrain}</span>
          <button
            onClick={() => update('filmGrain', !settings.filmGrain)}
            className={`px-4 py-1.5 rounded-lg border-2 border-[#1e1611] text-xs font-bold cursor-pointer ${
              settings.filmGrain ? 'bg-[#358559] text-[#fff8e6]' : 'bg-[#d8c4a0] text-[#1e1611]'
            }`}
          >
            {settings.filmGrain ? t.on : t.off}
          </button>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-bold">{t.autoFire}</span>
          <button
            onClick={() => update('autoFire', !settings.autoFire)}
            className={`px-4 py-1.5 rounded-lg border-2 border-[#1e1611] text-xs font-bold cursor-pointer ${
              settings.autoFire ? 'bg-[#358559] text-[#fff8e6]' : 'bg-[#d8c4a0] text-[#1e1611]'
            }`}
          >
            {settings.autoFire ? t.on : t.off}
          </button>
        </div>

        {/* Touch controls mode */}
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-bold">{t.touchControls}</span>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: 'auto', label: t.touchAuto },
                { id: 'always', label: t.touchAlways },
                { id: 'off', label: t.touchOff },
              ] as Array<{ id: TouchMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                onClick={() => update('touchMode', opt.id)}
                className={`py-1.5 rounded-lg border-2 border-[#1e1611] text-xs font-bold cursor-pointer ${
                  settings.touchMode === opt.id
                    ? 'bg-[#2e6b6b] text-[#fff6df]'
                    : 'bg-[#f8eed8] text-[#1e1611]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Safe Reset Progress */}
        <div className="border-t-2 border-[#1e1611]/20 pt-3 flex items-center justify-between gap-2">
          {!confirmReset ? (
            <button
              onClick={() => setConfirmReset(true)}
              className="text-xs font-bold text-[#9c2a22] underline cursor-pointer"
            >
              {t.resetProgress}
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  onResetProgress();
                  setConfirmReset(false);
                }}
                className="px-3 py-1 rounded-lg bg-[#b6362c] text-[#fff6df] border-2 border-[#1e1611] text-xs font-bold cursor-pointer"
              >
                {t.confirmReset}
              </button>
              <button
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1 rounded-lg bg-[#f8eed8] text-[#1e1611] border-2 border-[#1e1611] text-xs font-bold cursor-pointer"
              >
                {t.cancel}
              </button>
            </div>
          )}

          <button
            onClick={onClose}
            className="vintage-btn bg-[#ebb242] text-[#1e1611] px-5 py-2 rounded-xl font-display text-base cursor-pointer"
          >
            {t.back}
          </button>
        </div>
      </div>
    </div>
  );
}
