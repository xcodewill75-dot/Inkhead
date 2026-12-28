import { useEffect, useState } from 'react';
import { Coins, Check, Heart, Map as MapIcon, Pause, Play, RotateCcw, Sparkles, Volume2 } from 'lucide-react';
import {
  DIFFICULTY_INFO,
  HudSnapshot,
  I18N,
  Language,
} from '../game/types';
import { CanvasPortrait } from './CanvasPortrait';

interface Props {
  hud: HudSnapshot;
  language: Language;
  onPauseToggle: () => void;
  onRetry: () => void;
  onMap: () => void;
  onPlaySfx: (name: string) => void;
  onTestSound: () => void;
}

function formatTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function HudAndOverlays({
  hud,
  language,
  onPauseToggle,
  onRetry,
  onMap,
  onPlaySfx,
  onTestSound,
}: Props) {
  const t = I18N[language];
  const progressPct = Math.round((1 - hud.bossHpRatio) * 100);

  // Cuphead-style sequential animated stat reveal (step 0..6)
  const [revealStep, setRevealStep] = useState(0);

  useEffect(() => {
    if (hud.battlePhase !== 'victory') {
      setRevealStep(0);
      return;
    }
    setRevealStep(0);
    const timers: number[] = [];
    const delays = [320, 720, 1120, 1520, 1920, 2320, 2820];
    delays.forEach((ms, idx) => {
      timers.push(
        window.setTimeout(() => {
          setRevealStep(idx + 1);
          if (idx < 6) onPlaySfx('tally_tick');
          else onPlaySfx('grade_stamp');
        }, ms)
      );
    });
    return () => {
      timers.forEach((id) => clearTimeout(id));
    };
  }, [hud.battlePhase, onPlaySfx]);

  const gradeColor =
    hud.rank === 'S'
      ? 'text-[#7b2be2] border-[#7b2be2] bg-gradient-to-br from-[#ffe88c] via-[#ffd4f1] to-[#c9f3ff]'
      : hud.rank?.startsWith('A')
      ? 'text-[#c28700] border-[#d99f33] bg-[#fff2b8]'
      : 'text-[#b6362c] border-[#b6362c] bg-[#ffeadb]';

  return (
    <>
      {/* ── MINIMAL TOP HUD ────────────────────────────────────── */}
      <div className="fixed top-0 inset-x-0 z-20 pointer-events-none flex items-start justify-between p-3 sm:p-4 gap-3">
        {/* Left: P1 (and P2 if Co-op!) HP & EX Cards */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 bg-[#f5e6c8]/95 border-[3px] border-[#1e1611] shadow-[0_3px_0_#1e1611] rounded-xl px-2.5 py-1.5">
            <span className="font-display text-xs sm:text-sm text-[#1e1611] tabular-nums mr-0.5">
              {hud.coopEnabled ? 'P1' : 'HP'} {hud.hp}/{hud.maxHp}
            </span>
            <div className="flex items-center gap-0.5">
              {Array.from({ length: hud.maxHp }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 ${
                    i < hud.hp
                      ? 'fill-[#c93e2e] text-[#1e1611]'
                      : 'fill-[#cbb793] text-[#6d5944]'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-1">
            {Array.from({ length: hud.maxCards }).map((_, i) => {
              const filled = i < hud.cards;
              const charging = i === hud.cards;
              return (
                <div
                  key={i}
                  className={`relative w-5 h-7 rounded border-2 border-[#1e1611] overflow-hidden shadow-[0_2px_0_#1e1611] ${
                    filled ? 'bg-[#2c7ee6] -translate-y-0.5' : 'bg-[#f5e6c8]/75'
                  }`}
                >
                  {charging && (
                    <div
                      style={{ height: `${Math.round(hud.cardMeter * 100)}%` }}
                      className="absolute bottom-0 inset-x-0 bg-[#64a8ff]"
                    />
                  )}
                  {filled && (
                    <span className="absolute inset-0 flex items-center justify-center text-[9px] font-black text-[#fff8e2]">
                      ★
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Player 2 compact co-op status */}
          {hud.coopEnabled && hud.p2MaxHp !== undefined && (
            <div className="flex items-center gap-1.5 bg-[#e6f7ef]/95 border-[2.5px] border-[#1e1611] shadow-[0_2px_0_#1e1611] rounded-lg px-2 py-1">
              <span className="font-display text-xs text-[#19573f] tabular-nums">
                P2 {hud.p2Hp}/{hud.p2MaxHp}
              </span>
              <div className="flex items-center gap-0.5">
                {Array.from({ length: hud.p2MaxHp }).map((_, i) => (
                  <Heart
                    key={i}
                    className={`w-3.5 h-3.5 ${
                      i < (hud.p2Hp ?? 0)
                        ? 'fill-[#218c66] text-[#1e1611]'
                        : 'fill-[#c1d4cb] text-[#557063]'
                    }`}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Center: Compact Boss Progress Strip */}
        <div className="hidden sm:flex flex-col items-center gap-1 flex-1 max-w-sm">
          <div className="flex items-center gap-2 text-xs font-bold text-[#f9ebc8] ink-outline-sm">
            <span className="font-display text-sm tracking-wide">{hud.bossName}</span>
            <span>·</span>
            <span className="tabular-nums">
              {hud.stageMode === 'gallery'
                ? `${t.score}: ${hud.score}`
                : hud.stageMode === 'mausoleum'
                ? `${language === 'ru' ? 'Призраки' : 'Ghosts'}: ${hud.parries}/${hud.targetGoal}`
                : hud.stageMode === 'rungun'
                ? `${progressPct}%`
                : `${language === 'ru' ? 'Фаза' : 'Phase'} ${hud.bossPhase}/${hud.bossMaxPhases}`}
            </span>
          </div>
          <div className="relative w-full h-3.5 rounded-full bg-[#241a13]/90 border-[2.5px] border-[#1e1611] overflow-hidden shadow-[0_2px_0_#1e1611]">
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full bg-gradient-to-r from-[#d99f33] to-[#c93e2e] transition-[width] duration-150"
            />
            {hud.phaseMarkers.map((m) => (
              <div
                key={m}
                style={{ left: `${(1 - m) * 100}%` }}
                className="absolute top-0 bottom-0 w-0.5 bg-[#f5e6c8]"
              />
            ))}
          </div>
        </div>

        {/* Right: Timer + Sound Check + Pause Button */}
        <div className="flex items-center gap-1.5 sm:gap-2 pointer-events-auto">
          <div className="bg-[#f5e6c8]/90 border-[2.5px] border-[#1e1611] shadow-[0_3px_0_#1e1611] rounded-lg px-2.5 py-1 text-xs sm:text-sm font-bold text-[#1e1611] tabular-nums">
            {formatTime(hud.elapsed)}
          </div>
          <button
            onClick={onTestSound}
            className="vintage-btn bg-[#ffe078] text-[#1e1611] p-2 rounded-xl cursor-pointer"
            aria-label={t.soundCheck}
            title={t.soundCheck}
          >
            <Volume2 className="w-5 h-5" />
          </button>
          <button
            onClick={onPauseToggle}
            className="vintage-btn bg-[#f5e6c8] text-[#1e1611] p-2 rounded-xl cursor-pointer"
            aria-label={t.pause}
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* ── INTRO BANNER ───────────────────────────────────────── */}
      {hud.battlePhase === 'intro' && (
        <div className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center p-4">
          <div className="animate-banner text-center">
            <div className="font-display text-5xl sm:text-7xl md:text-8xl text-[#ffdf6b] ink-outline-lg tracking-wide">
              {hud.introBannerText}
            </div>
          </div>
        </div>
      )}

      {/* ── KNOCKOUT! BURST ────────────────────────────────────── */}
      {hud.battlePhase === 'knockout' && (
        <div className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center p-4">
          <div className="animate-banner text-center">
            <div className="font-display text-6xl sm:text-8xl md:text-9xl text-[#fff5d6] ink-outline-lg tracking-wider">
              {hud.stageMode === 'gallery'
                ? 'BRAVO!'
                : hud.stageMode === 'mausoleum'
                ? language === 'ru'
                  ? 'КУБОК СПАСЁН!'
                  : 'CHALICE SAVED!'
                : hud.stageMode === 'rungun'
                ? 'GOAL!'
                : 'A KNOCKOUT!'}
            </div>
          </div>
        </div>
      )}

      {/* ── PAUSE MENU ─────────────────────────────────────────── */}
      {hud.battlePhase === 'paused' && (
        <div className="fixed inset-0 z-40 bg-[#140d09]/72 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="vintage-card w-full max-w-xs rounded-2xl p-6 flex flex-col items-center gap-3">
            <h2 className="font-display text-3xl text-[#1e1611] mb-1">{t.pause}</h2>
            <button
              onClick={onPauseToggle}
              className="vintage-btn w-full bg-[#c93e2e] text-[#fff6df] font-display text-xl py-2.5 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>{t.resume}</span>
            </button>
            <button
              onClick={onRetry}
              className="vintage-btn w-full bg-[#f5e6c8] text-[#1e1611] font-display text-lg py-2 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{t.retry}</span>
            </button>
            <button
              onClick={onMap}
              className="vintage-btn w-full bg-[#ebd09d] text-[#1e1611] font-display text-lg py-2 rounded-xl flex items-center justify-center gap-2 cursor-pointer"
            >
              <MapIcon className="w-4 h-4" />
              <span>{t.worldMap}</span>
            </button>
          </div>
        </div>
      )}

      {/* ── CUPHEAD-STYLE SIDE-BY-SIDE SEQUENTIAL RESULTS SCREEN ─ */}
      {hud.battlePhase === 'victory' && (
        <div className="fixed inset-0 z-40 bg-[#160f0b]/84 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="vintage-card w-full max-w-3xl rounded-3xl p-5 sm:p-7 flex flex-col md:flex-row items-center gap-6">
            {/* LEFT: Animated Victorious Hero Showcase */}
            <div className="flex flex-col items-center justify-center md:w-[42%] gap-2">
              <div className="font-display text-2xl sm:text-3xl text-[#b6362c] tracking-wide">
                {language === 'ru' ? 'ИТОГИ БОЯ' : 'THE RESULTS!'}
              </div>
              <div className="relative w-44 h-44 sm:w-52 sm:h-52 rounded-full bg-gradient-to-b from-[#ffe99e] to-[#d99f33] border-[4px] border-[#1e1611] shadow-[0_6px_0_#1e1611] flex items-center justify-center overflow-hidden">
                <CanvasPortrait subject="hero" width={220} height={220} className="w-full h-full" />
              </div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#5e4229]">
                {hud.bossName}
                {hud.isNewBest ? ` · ${t.newBest}` : ''}
              </div>
              {hud.unlockedSuperName && (
                <div className="mt-1 inline-flex items-center gap-1.5 bg-[#7a4ca6] text-[#fff6e0] border-2 border-[#1e1611] shadow-[0_2px_0_#1e1611] rounded-lg px-3 py-1 font-display text-xs sm:text-sm animate-bounce">
                  <Sparkles className="w-4 h-4" />
                  <span>{hud.unlockedSuperName}</span>
                </div>
              )}
            </div>

            {/* RIGHT: Sequential Animated Stats + Grade Stamp */}
            <div className="flex-1 w-full flex flex-col gap-3">
              <div className="flex flex-col gap-2 text-base sm:text-lg font-display text-[#1e1611] tabular-nums border-y-[3px] border-[#1e1611]/25 py-3">
                <div
                  className={`flex justify-between items-center transition-all duration-300 ${
                    revealStep >= 1 ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
                  }`}
                >
                  <span>{t.time}</span>
                  <span className={hud.timeBonus ? 'text-[#287a49]' : 'text-[#8c2d23]'}>
                    {formatTime(hud.elapsed)} {hud.timeBonus ? '★' : ''}
                  </span>
                </div>

                <div
                  className={`flex justify-between items-center transition-all duration-300 ${
                    revealStep >= 2 ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
                  }`}
                >
                  <span>{t.hpBonus}</span>
                  <span className={hud.hpBonus ? 'text-[#287a49]' : 'text-[#8c2d23]'}>
                    {hud.hp}/{hud.maxHp} {hud.hpBonus ? '★' : ''}
                  </span>
                </div>

                <div
                  className={`flex justify-between items-center transition-all duration-300 ${
                    revealStep >= 3 ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
                  }`}
                >
                  <span>{t.parries}</span>
                  <span className={hud.parryBonus ? 'text-[#c92872]' : 'text-[#8c2d23]'}>
                    {hud.parries} {hud.parryBonus ? '★' : ''}
                  </span>
                </div>

                <div
                  className={`flex justify-between items-center transition-all duration-300 ${
                    revealStep >= 4 ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
                  }`}
                >
                  <span>{t.superUses}</span>
                  <span className={hud.superCount >= 6 ? 'text-[#2366ba]' : 'text-[#5c4632]'}>
                    {hud.superCount} {hud.superCount >= 6 ? '★' : ''}
                  </span>
                </div>

                <div
                  className={`flex justify-between items-center transition-all duration-300 ${
                    revealStep >= 5 ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
                  }`}
                >
                  <span>{t.skillLevel}</span>
                  <span className="text-[#78481d]">
                    {DIFFICULTY_INFO[hud.difficulty].label[language]}
                  </span>
                </div>

                <div
                  className={`flex justify-between items-center transition-all duration-300 pt-1 border-t border-[#1e1611]/15 ${
                    revealStep >= 6 ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-sm">
                    <Coins className="w-4 h-4 text-[#b57c16]" />
                    {t.coins}
                  </span>
                  <span className="text-[#b57c16]">+{hud.coinsEarned ?? 0}</span>
                </div>
              </div>

              {/* Final Stamp Reveal */}
              <div className="flex items-center justify-between gap-4 min-h-[76px]">
                <span className="font-display text-2xl sm:text-3xl text-[#1e1611]">
                  {t.grade}:
                </span>
                {revealStep >= 7 ? (
                  <div
                    className={`animate-stamp w-20 h-20 sm:w-22 sm:h-22 rounded-full border-[5px] flex items-center justify-center shadow-lg ${gradeColor}`}
                  >
                    <span className="font-display text-4xl sm:text-5xl">{hud.rank ?? 'B'}</span>
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-full border-4 border-dashed border-[#1e1611]/25" />
                )}
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2.5 mt-1">
                <button
                  onClick={onRetry}
                  className="vintage-btn bg-[#f5e6c8] text-[#1e1611] font-display text-base sm:text-lg py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>{t.retry}</span>
                </button>
                <button
                  onClick={onMap}
                  className="vintage-btn bg-[#c93e2e] text-[#fff6df] font-display text-base sm:text-lg py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-5 h-5" />
                  <span>{t.worldMap}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── DEFEAT SCREEN ──────────────────────────────────────── */}
      {hud.battlePhase === 'defeat' && (
        <div className="fixed inset-0 z-40 bg-[#140d09]/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="vintage-card w-full max-w-md rounded-2xl p-6 flex flex-col gap-4 items-center text-center">
            <h2 className="font-display text-4xl text-[#b6362c]">{t.defeatTitle}</h2>
            <div className="w-24 h-24 rounded-full bg-[#2b1e16] border-[3.5px] border-[#1e1611] overflow-hidden shadow-md">
              <CanvasPortrait subject={hud.stageId} width={130} height={130} className="w-full h-full" />
            </div>
            <p className="font-editorial italic text-base sm:text-lg text-[#2e2017] px-2">
              {hud.deathQuote}
            </p>
            <div className="w-full flex flex-col gap-1.5">
              <div className="flex justify-between text-xs font-bold text-[#5e4229] tabular-nums">
                <span>{t.bossProgress}</span>
                <span>{Math.round(hud.defeatProgress * 100)}%</span>
              </div>
              <div className="relative w-full h-4 rounded-full bg-[#d9c4a0] border-[2.5px] border-[#1e1611] overflow-hidden">
                <div
                  style={{ width: `${Math.round(hud.defeatProgress * 100)}%` }}
                  className="h-full bg-[#c93e2e]"
                />
                {hud.phaseMarkers.map((m) => (
                  <div
                    key={m}
                    style={{ left: `${(1 - m) * 100}%` }}
                    className="absolute top-0 bottom-0 w-0.5 bg-[#1e1611]"
                  />
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 w-full mt-1">
              <button
                onClick={onRetry}
                className="vintage-btn bg-[#c93e2e] text-[#fff6df] font-display text-lg py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{t.retry}</span>
              </button>
              <button
                onClick={onMap}
                className="vintage-btn bg-[#f5e6c8] text-[#1e1611] font-display text-lg py-2.5 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MapIcon className="w-4 h-4" />
                <span>{t.worldMap}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
