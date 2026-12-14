'use client';

import { useState } from 'react';
import { FolderOpen, Save, Trash2, X } from 'lucide-react';
import type { Language, SaveSlotMeta } from '@/lib/game/types';
import { MANUAL_SLOT_COUNT } from '@/lib/game/data';
import { formatDateTime, LOCALES } from '@/lib/game/i18n';
import { EraIcon, ScoreIcon, TribeCrest } from './Icons';

interface SaveLoadModalProps {
  lang: Language;
  canSave: boolean;
  defaultLabel: string;
  slots: Record<string, SaveSlotMeta | null>;
  onSave: (slotId: string, label: string) => void;
  onLoad: (slotId: string) => void;
  onDelete: (slotId: string) => void;
  onClose: () => void;
}

export function SaveLoadModal({
  lang,
  canSave,
  defaultLabel,
  slots,
  onSave,
  onLoad,
  onDelete,
  onClose,
}: SaveLoadModalProps) {
  const L = LOCALES[lang];
  const [label, setLabel] = useState(defaultLabel);
  const slotIds = ['autosave', ...Array.from({ length: MANUAL_SLOT_COUNT }, (_, i) => `slot_${i + 1}`)];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1d140d]/72 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="cel-panel rounded-3xl w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden animate-cel-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b-2 border-[#644426] bg-gradient-to-b from-[#fff4d8] to-[#f3d9a9]">
          <h2 className="font-display text-xl sm:text-2xl font-bold">
            {canSave ? L.saveLoad : L.loadGame}
          </h2>
          <button type="button" onClick={onClose} className="dismiss-button" aria-label={L.close}>
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="p-4 sm:p-5 cel-scroll flex flex-col gap-3">
          {canSave && (
            <div className="mb-1">
              <input
                type="text"
                value={label}
                maxLength={36}
                onChange={(e) => setLabel(e.target.value)}
                placeholder={L.saveNamePlaceholder}
                className="w-full rounded-xl border-2 border-[#2a1e17] bg-[#fffcf4] px-3.5 py-2.5 text-sm font-bold text-[#2a1e17] focus:outline-none focus:ring-2 focus:ring-[#e69d2c]"
              />
            </div>
          )}

          {slotIds.map((sid, idx) => {
            const meta = slots[sid];
            const isAuto = sid === 'autosave';
            return (
              <div
                key={sid}
                className={`rounded-2xl border-2 border-[#2a1e17] p-3.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 ${
                  meta ? 'bg-[#fffaf0] shadow-[0_2.5px_0_rgba(42,30,23,0.8)]' : 'bg-[#efe3ca]/85'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {meta ? (
                    <TribeCrest tribeId={meta.tribeId} className="w-9 h-9 shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-full border-2 border-dashed border-[#8d7453] flex items-center justify-center text-xs font-black text-[#8d7453] shrink-0 tabular-nums">
                      {isAuto ? 'A' : idx}
                    </div>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-[#ead4a7] border border-[#2a1e17]">
                        {isAuto ? L.autosave : `${L.slotLabel} ${idx}`}
                      </span>
                      {meta && (
                        <span className="font-extrabold text-sm truncate">{meta.label}</span>
                      )}
                    </div>
                    {meta ? (
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11.5px] font-bold text-[#5e4735] tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <EraIcon era={meta.era} className="w-3.5 h-3.5" />
                          {L.eras[meta.era].name}
                        </span>
                        <span>
                          {L.turn} {meta.turn}/{meta.maxTurns}
                        </span>
                        <span className="inline-flex items-center gap-0.5">
                          <ScoreIcon className="w-3.5 h-3.5" />
                          {meta.score}
                        </span>
                        <span className="opacity-75">{formatDateTime(meta.savedAt, lang)}</span>
                      </div>
                    ) : (
                      <div className="text-xs font-bold text-[#7c6449] mt-0.5">{L.emptySlot}</div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {canSave && !isAuto && (
                    <button
                      type="button"
                      onClick={() => onSave(sid, label)}
                      className="cel-btn cel-btn-gold rounded-xl px-3 py-1.5 text-xs"
                    >
                      <Save className="w-3.5 h-3.5" />
                      {meta ? L.overwrite : L.saveHere}
                    </button>
                  )}
                  {meta && (
                    <>
                      <button
                        type="button"
                        onClick={() => onLoad(sid)}
                        className="cel-btn cel-btn-emerald rounded-xl px-3 py-1.5 text-xs"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        {L.load}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(sid)}
                        className="cel-btn rounded-xl w-8 h-8 p-0 text-[#a83226]"
                        title={L.delete}
                        aria-label={L.delete}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
