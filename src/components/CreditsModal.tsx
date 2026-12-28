import { X } from 'lucide-react';
import { I18N, Language } from '../game/types';
import { CanvasPortrait } from './CanvasPortrait';

interface Props {
  language: Language;
  onClose: () => void;
}

export function CreditsModal({ language, onClose }: Props) {
  const t = I18N[language];
  const entries = [
    {
      role: language === 'ru' ? 'Игровой дизайн и движок' : 'Game Design & Engine',
      name: 'Inkwell Capers Studio',
    },
    {
      role: language === 'ru' ? 'Анимация персонажей (12 кадров/с)' : 'Rubber-Hose Character Animation',
      name: 'Procedural Ink & Squash Rig',
    },
    {
      role: language === 'ru' ? 'Акварельные фоны и карта' : 'Watercolor Arenas & Atlas',
      name: 'Vintage Gouache Collection',
    },
    {
      role: language === 'ru' ? 'Музыка и звуковые эффекты' : 'Ragtime Synth & Foley SFX',
      name: 'Web Audio Brass Band',
    },
    {
      role: language === 'ru' ? 'Вдохновение' : 'Artistic Inspiration',
      name: language === 'ru' ? 'Американские мультфильмы 1930-х' : '1930s Golden-Age Cartoons',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#140d09]/78 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="vintage-card w-full max-w-md rounded-2xl p-5 sm:p-6 flex flex-col items-center text-center gap-4">
        <div className="w-full flex items-center justify-between border-b-2 border-[#1e1611]/20 pb-2.5">
          <h2 className="font-display text-2xl sm:text-3xl text-[#1e1611]">{t.credits}</h2>
          <button
            onClick={onClose}
            className="vintage-btn bg-[#f8eed8] p-1.5 rounded-lg cursor-pointer"
            aria-label={t.back}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <CanvasPortrait subject="hero" width={128} height={128} className="w-24 h-24" />
        <p className="font-editorial italic text-sm text-[#4a3423]">{t.creditsSub}</p>

        <div className="w-full flex flex-col gap-2.5 border-y-2 border-[#1e1611]/20 py-3">
          {entries.map((item) => (
            <div key={item.role} className="flex flex-col">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#855228]">
                {item.role}
              </span>
              <span className="font-display text-base text-[#1e1611]">{item.name}</span>
            </div>
          ))}
        </div>

        <button
          onClick={onClose}
          className="vintage-btn bg-[#c93e2e] text-[#fff6df] px-8 py-2 rounded-xl font-display text-lg cursor-pointer"
        >
          {t.back}
        </button>
      </div>
    </div>
  );
}
