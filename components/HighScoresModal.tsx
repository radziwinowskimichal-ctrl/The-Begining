'use client';

import { Trophy, X } from 'lucide-react';
import type { HighScoreEntry, Language } from '@/lib/game/types';
import { formatDateTime, getLocalizedTribeName, LOCALES } from '@/lib/game/i18n';
import { EraIcon, ScoreIcon, TribeCrest } from './Icons';

interface HighScoresModalProps {
  lang: Language;
  scores: HighScoreEntry[];
  highlightId?: string;
  onClose: () => void;
}

export function HighScoresModal({ lang, scores, highlightId, onClose }: HighScoresModalProps) {
  const L = LOCALES[lang];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1d140d]/72 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="cel-panel rounded-3xl w-full max-w-2xl max-h-[84vh] flex flex-col overflow-hidden animate-cel-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b-2 border-[#644426] bg-gradient-to-b from-[#fff4d8] to-[#f3d9a9]">
          <div className="flex items-center gap-2.5">
            <Trophy className="w-6 h-6 text-[#cc8112]" />
            <h2 className="font-display text-xl sm:text-2xl font-bold">{L.highScores}</h2>
          </div>
          <button type="button" onClick={onClose} className="dismiss-button" aria-label={L.close}>
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 cel-scroll">
          {scores.length === 0 ? (
            <div className="text-center py-10 text-sm font-bold text-[#6c543e]">{L.noHighScores}</div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {scores.map((entry, idx) => {
                const isNew = highlightId && entry.id === highlightId;
                const medalBg =
                  idx === 0
                    ? 'bg-[#ffd43b]'
                    : idx === 1
                    ? 'bg-[#dee2e6]'
                    : idx === 2
                    ? 'bg-[#e3a36f]'
                    : 'bg-[#ead8b5]';
                return (
                  <div
                    key={entry.id}
                    className={`rounded-2xl border-2 border-[#2a1e17] px-3.5 py-2.5 flex items-center justify-between gap-3 ${
                      isNew ? 'bg-[#fff2c2] ring-2 ring-[#e69d2c]' : 'bg-[#fffaf0]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-full border-2 border-[#2a1e17] text-xs font-black inline-flex items-center justify-center shrink-0 tabular-nums ${medalBg}`}
                      >
                        {idx + 1}
                      </span>
                      <TribeCrest tribeId={entry.tribeId} className="w-7 h-7 shrink-0" />
                      <div className="min-w-0">
                        <div className="font-extrabold text-sm flex items-center gap-2">
                          <span className="truncate">{getLocalizedTribeName(lang, entry.tribeId, entry.name)}</span>
                          <span
                            className={`text-[10px] font-black px-1.5 py-0.5 rounded-full border border-[#2a1e17] ${
                              entry.victory ? 'bg-[#c9efc0]' : 'bg-[#f4c6c2]'
                            }`}
                          >
                            {L.victories[entry.victoryType]}
                          </span>
                        </div>
                        <div className="text-[11px] font-bold text-[#624a37] flex flex-wrap items-center gap-x-2.5 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <EraIcon era={entry.era} className="w-3.5 h-3.5" />
                            {L.eras[entry.era].name}
                          </span>
                          <span>
                            {L.turnShort} {entry.turn}
                          </span>
                          <span>{L.difficulties[entry.difficulty].name}</span>
                          <span className="opacity-70">{formatDateTime(entry.date, lang)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="inline-flex items-center gap-1 font-black text-base shrink-0 tabular-nums">
                      <ScoreIcon className="w-4.5 h-4.5" />
                      <span>{entry.score}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
