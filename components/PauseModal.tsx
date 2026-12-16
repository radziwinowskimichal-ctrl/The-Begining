'use client';

import { BookMarked, Home, Play, RotateCcw, Save, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { Language } from '@/lib/game/types';
import { LOCALES } from '@/lib/game/i18n';
import { LanguageSwitch } from './LanguageSwitch';

interface PauseModalProps {
  lang: Language;
  muted: boolean;
  onChangeLang: (l: Language) => void;
  onToggleMute: () => void;
  onResume: () => void;
  onOpenSaveLoad: () => void;
  onOpenEncyclopedia: () => void;
  onOpenScores: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
}

export function PauseModal({
  lang,
  muted,
  onChangeLang,
  onToggleMute,
  onResume,
  onOpenSaveLoad,
  onOpenEncyclopedia,
  onOpenScores,
  onRestart,
  onMainMenu,
}: PauseModalProps) {
  const L = LOCALES[lang];

  return (
    <div
      className="fixed inset-0 z-40 bg-[#1d140d]/72 flex items-center justify-center p-4"
      onClick={onResume}
    >
      <div
        className="cel-panel rounded-3xl w-full max-w-md max-h-[92dvh] flex flex-col overflow-hidden animate-cel-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b-2 border-[#644426] bg-gradient-to-b from-[#fff4d8] to-[#f3d9a9]">
          <h2 className="font-display text-2xl font-bold">{L.pauseTitle}</h2>
          <div className="flex items-center gap-1.5">
            <LanguageSwitch lang={lang} onChange={onChangeLang} />
            <button
              type="button"
              onClick={onToggleMute}
              title={muted ? L.unmute : L.mute}
              aria-label={muted ? L.unmute : L.mute}
              className="cel-btn rounded-full w-9 h-9 p-0"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="p-5 cel-scroll flex flex-col gap-3">
          <button type="button" onClick={onResume} className="cel-btn cel-btn-gold rounded-2xl py-2.5 text-base">
            <Play className="w-4.5 h-4.5 fill-current" />
            {L.resume}
          </button>

          <button type="button" onClick={onOpenSaveLoad} className="cel-btn cel-btn-emerald rounded-2xl py-2.5 text-sm">
            <Save className="w-4 h-4" />
            {L.saveLoad}
          </button>

          <button type="button" onClick={onOpenEncyclopedia} className="cel-btn rounded-2xl py-2.5 text-sm">
            <BookMarked className="w-4 h-4 text-[#7c4d1a]" />
            {L.encyclopedia}
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button type="button" onClick={onOpenScores} className="cel-btn rounded-2xl py-2 text-xs sm:text-sm">
              <Trophy className="w-4 h-4 text-[#c97e12]" />
              {L.highScores}
            </button>
            <button type="button" onClick={onRestart} className="cel-btn rounded-2xl py-2 text-xs sm:text-sm">
              <RotateCcw className="w-4 h-4" />
              {L.restart}
            </button>
          </div>

          <button type="button" onClick={onMainMenu} className="cel-btn rounded-2xl py-2 text-sm text-[#783128]">
            <Home className="w-4 h-4" />
            {L.mainMenu}
          </button>

          <div className="mt-1 rounded-2xl bg-[#efe1c2] border border-[#bfa377] p-3.5 text-[11.5px] font-bold text-[#523d2d]">
            <div className="text-[10px] font-black uppercase tracking-wider text-[#735840] mb-1.5">
              {L.controlsTitle}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1">
              <div>{L.ctrlPan}</div>
              <div>{L.ctrlZoom}</div>
              <div>{L.ctrlNext}</div>
              <div>{L.ctrlMove}</div>
              <div>{L.ctrlStop}</div>
              <div>{L.ctrlTurn}</div>
              <div>{L.ctrlSave}</div>
              <div>{L.ctrlYields}</div>
              <div>{L.ctrlTech}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
