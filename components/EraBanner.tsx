'use client';

import { Sparkles } from 'lucide-react';
import type { EraId, Language } from '@/lib/game/types';
import { ERAS } from '@/lib/game/data';
import { LOCALES } from '@/lib/game/i18n';
import { settlementArt } from '@/lib/game/art';
import { Miniature } from './Miniature';

interface EraBannerProps {
  era: EraId;
  lang: Language;
  onDismiss: () => void;
}

export function EraBanner({ era, lang, onDismiss }: EraBannerProps) {
  const L = LOCALES[lang];
  const def = ERAS[era];
  const info = L.eras[era];

  return (
    <div
      className="fixed inset-0 z-45 bg-[#1d140d]/68 flex items-center justify-center p-4"
      onClick={onDismiss}
    >
      <div
        className="cel-panel rounded-3xl max-w-md max-h-[90dvh] cel-scroll w-full p-6 text-center animate-cel-banner flex flex-col items-center gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <Miniature art={settlementArt[era]} className="w-32 h-28 animate-float-slow" />

        <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-[#9c6112]">
          <Sparkles className="w-4 h-4" />
          {L.eraReached}
          <Sparkles className="w-4 h-4" />
        </div>

        <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight">{info.name}</h2>
        <p className="text-sm font-bold text-[#5e4735] -mt-1">{info.tagline}</p>

        <ul className="w-full text-left rounded-2xl bg-[#fff9ec] border-2 border-[#2a1e17] p-3.5 space-y-1.5 text-xs sm:text-sm font-extrabold text-[#3c2c1f]">
          {info.changes.map((line, i) => (
            <li key={i} className="flex items-start gap-2">
              <span
                className="w-2.5 h-2.5 rounded-full border border-[#2a1e17] mt-1 shrink-0"
                style={{ backgroundColor: def.accent }}
              />
              <span>{line}</span>
            </li>
          ))}
        </ul>

        <button
          type="button"
          onClick={onDismiss}
          className="cel-btn cel-btn-gold rounded-2xl w-full py-3 text-base mt-1"
        >
          {L.continueBtn}
        </button>
      </div>
    </div>
  );
}
