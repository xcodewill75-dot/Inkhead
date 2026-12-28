import { Award, Lock, Star, X } from 'lucide-react';
import { I18N, Language, STAGES, SaveProgress } from '../game/types';
import { CanvasPortrait } from './CanvasPortrait';

interface Props {
  language: Language;
  progress: SaveProgress;
  onClose: () => void;
}

export function CollectionModal({ language, progress, onClose }: Props) {
  const t = I18N[language];

  const stamps = [
    {
      id: 'first_ko',
      label: language === 'ru' ? 'Первый нокаут' : 'First Knockout',
      desc: language === 'ru' ? 'Победите любого босса' : 'Defeat any boss',
      done: progress.totalKnockouts >= 1,
    },
    {
      id: 'parry_ace',
      label: language === 'ru' ? 'Мастер парирования' : 'Parry Virtuoso',
      desc: language === 'ru' ? '10 успешных парирований' : 'Land 10 total parries',
      done: progress.totalParries >= 10,
    },
    {
      id: 'no_hit',
      label: language === 'ru' ? 'Без царапины' : 'Untouchable',
      desc: language === 'ru' ? 'Пройдите уровень без урона' : 'Clear any stage hitless',
      done: Object.values(progress.stages).some((s) => s.noHit),
    },
    {
      id: 'all_bosses',
      label: language === 'ru' ? 'Легенда острова' : 'Isle Champion',
      desc: language === 'ru' ? 'Победите всех 3 боссов' : 'Defeat all 3 bosses',
      done: progress.contracts >= 3,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#140d09]/78 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="vintage-card w-full max-w-3xl rounded-2xl p-5 sm:p-6 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between border-b-2 border-[#1e1611]/20 pb-3">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-[#1e1611]">{t.collection}</h2>
            <p className="text-xs sm:text-sm text-[#5e4229] font-medium">{t.collectionSub}</p>
          </div>
          <button
            onClick={onClose}
            className="vintage-btn bg-[#f8eed8] p-1.5 rounded-lg cursor-pointer"
            aria-label={t.back}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Summary stats row */}
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs sm:text-sm font-bold text-[#3d2b1f] tabular-nums">
          <span>
            {language === 'ru' ? 'Контракты' : 'Contracts'}: {progress.contracts}/3
          </span>
          <span>·</span>
          <span>
            {t.parries}: {progress.totalParries}
          </span>
          <span>·</span>
          <span>
            {language === 'ru' ? 'Нокауты' : 'Knockouts'}: {progress.totalKnockouts}
          </span>
        </div>

        {/* Character Sketchbook Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {/* Always unlocked Hero Card */}
          <div className="rounded-xl border-[3px] border-[#1e1611] bg-[#fff5de] p-3 flex flex-col items-center text-center gap-1.5">
            <div className="w-24 h-24 rounded-lg bg-[#2e4866] border-2 border-[#1e1611] overflow-hidden">
              <CanvasPortrait subject="hero" width={120} height={120} className="w-full h-full" />
            </div>
            <div className="font-display text-base text-[#1e1611]">
              {language === 'ru' ? 'ПИП ЧЕРНИЛЬНИЦА' : 'PIP INKWELL'}
            </div>
            <div className="text-[11px] text-[#5e4229] leading-snug">
              {language === 'ru'
                ? 'Наш отважный герой со стеклянной головой и быстрым пальцем-пушкой!'
                : 'Our plucky glass-headed hero with a trusty finger-gun!'}
            </div>
          </div>

          {STAGES.map((stage) => {
            const rec = progress.stages[stage.id];
            const unlocked = !!rec?.cleared;
            return (
              <div
                key={stage.id}
                className={`rounded-xl border-[3px] border-[#1e1611] p-3 flex flex-col items-center text-center gap-1.5 ${
                  unlocked ? 'bg-[#fff5de]' : 'bg-[#d8c39b]/75'
                }`}
              >
                <div className="relative w-24 h-24 rounded-lg bg-[#2a1e17] border-2 border-[#1e1611] overflow-hidden">
                  <CanvasPortrait
                    subject={stage.id}
                    width={120}
                    height={120}
                    className={`w-full h-full ${unlocked ? '' : 'grayscale contrast-50 opacity-55'}`}
                  />
                  {!unlocked && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#140d09]/45">
                      <Lock className="w-7 h-7 text-[#f5e6c8]" />
                    </div>
                  )}
                </div>
                <div className="font-display text-base text-[#1e1611]">
                  {stage.name[language]}
                </div>
                <div className="text-[11px] font-bold text-[#6e492c] flex items-center gap-1">
                  {unlocked ? (
                    <>
                      <Star className="w-3.5 h-3.5 fill-[#d99f33] text-[#1e1611]" />
                      <span>
                        {rec.bestRank} · {rec.bestTime ? `${rec.bestTime.toFixed(1)}s` : ''}
                      </span>
                    </>
                  ) : (
                    <span>{t.locked}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Achievement Stamps */}
        <div className="border-t-2 border-[#1e1611]/20 pt-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {stamps.map((s) => (
              <div
                key={s.id}
                className={`rounded-xl border-2 border-[#1e1611] p-2.5 text-center flex flex-col items-center gap-1 ${
                  s.done ? 'bg-[#fae6a2]' : 'bg-[#dfd0b4]/70 opacity-75'
                }`}
              >
                <Award
                  className={`w-5 h-5 ${s.done ? 'text-[#c93e2e]' : 'text-[#6e5a47]'}`}
                />
                <div className="text-xs font-bold leading-tight text-[#1e1611]">{s.label}</div>
                <div className="text-[10px] text-[#523a27] leading-tight">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
