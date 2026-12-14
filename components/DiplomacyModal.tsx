'use client';

import { Gift, Handshake, Swords, X } from 'lucide-react';
import type { FactionId, GameState, Language } from '@/lib/game/types';
import { computeScore } from '@/lib/game/engine';
import { getLocalizedTribeName, LOCALES } from '@/lib/game/i18n';
import { EraIcon, GoldIcon, ScoreIcon, TribeCrest } from './Icons';

interface DiplomacyModalProps {
  state: GameState;
  lang: Language;
  onAction: (rivalId: FactionId, action: 'peace' | 'trade' | 'gift' | 'war') => void;
  onClose: () => void;
}

export function DiplomacyModal({ state, lang, onAction, onClose }: DiplomacyModalProps) {
  const L = LOCALES[lang];
  const player = state.factions.player;
  const rivals = (['rival_1', 'rival_2'] as FactionId[])
    .map((id) => state.factions[id])
    .filter((f) => !f.eliminated && f.diplomacy !== 'unmet');

  return (
    <div
      className="fixed inset-0 z-40 bg-[#1d140d]/70 flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="cel-panel rounded-3xl w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden animate-cel-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b-2 border-[#644426] bg-gradient-to-b from-[#fff4d8] to-[#f3d9a9]">
          <div className="flex items-center gap-2.5">
            <Handshake className="w-5.5 h-5.5 text-[#8a5814]" />
            <h2 className="font-display text-xl sm:text-2xl font-bold">{L.diplomacy}</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="cel-panel-sm rounded-full px-3 py-1 text-xs font-black inline-flex items-center gap-1.5 tabular-nums">
              <GoldIcon className="w-3.5 h-3.5" />
              {Math.floor(player.gold)}
            </span>
            <button type="button" onClick={onClose} className="dismiss-button" aria-label={L.close}>
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-5 cel-scroll flex flex-col gap-3.5">
          {rivals.length === 0 ? (
            <div className="text-center py-8 text-sm font-bold text-[#664e38]">{L.noRivalsMet}</div>
          ) : (
            rivals.map((rf) => {
              const rScore = computeScore(state, rf.id).total;
              const statusColor =
                rf.diplomacy === 'war'
                  ? 'bg-[#f4b9b4]'
                  : rf.diplomacy === 'trade'
                  ? 'bg-[#ffe699]'
                  : 'bg-[#d4efc9]';
              return (
                <div key={rf.id} className="cel-card rounded-2xl p-4 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <TribeCrest tribeId={rf.presetId} className="w-10 h-10 shrink-0" />
                      <div>
                        <div className="font-display font-bold text-lg leading-tight">{getLocalizedTribeName(lang, rf.presetId, rf.name)}</div>
                        <div className="text-xs font-bold text-[#5e4735] flex items-center gap-2.5 tabular-nums">
                          <span className="inline-flex items-center gap-1">
                            <EraIcon era={rf.era} className="w-3.5 h-3.5" />
                            {L.eras[rf.era].name}
                          </span>
                          <span className="inline-flex items-center gap-0.5">
                            <ScoreIcon className="w-3.5 h-3.5" />
                            {rScore}
                          </span>
                        </div>
                      </div>
                    </div>
                    <span className={`text-xs font-black px-2.5 py-1 rounded-full border-2 border-[#2a1e17] ${statusColor}`}>
                      {L.dipStatus[rf.diplomacy]}
                    </span>
                  </div>

                  <p className="text-xs italic font-bold text-[#574130] bg-[#f4e7cb] rounded-xl px-3.5 py-2.5 border border-[#cfb78d]">
                    “{L.dipGreeting[rf.diplomacy]}”
                  </p>

                  <div className="flex items-center justify-between text-[12px] font-extrabold text-[#5b4432] tabular-nums">
                    <span>
                      {L.relation}: {rf.relation > 0 ? `+${rf.relation}` : rf.relation}
                    </span>
                    {rf.diplomacy === 'trade' && <span className="text-[#8a5d0e]">{L.tradePactBonus}</span>}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-0.5">
                    {rf.diplomacy === 'war' ? (
                      <button
                        type="button"
                        onClick={() => onAction(rf.id, 'peace')}
                        className="cel-btn cel-btn-emerald rounded-xl px-3 py-1.5 text-xs flex-1"
                      >
                        <Handshake className="w-3.5 h-3.5" />
                        {L.offerPeace}
                      </button>
                    ) : (
                      <>
                        {rf.diplomacy === 'peace' && (
                          <button
                            type="button"
                            disabled={rf.relation < 15}
                            onClick={() => onAction(rf.id, 'trade')}
                            className="cel-btn cel-btn-gold rounded-xl px-3 py-1.5 text-xs"
                            title={L.tradePactBonus}
                          >
                            <Handshake className="w-3.5 h-3.5" />
                            {L.signTrade}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={player.gold < 25 || rf.giftCooldown > 0}
                          onClick={() => onAction(rf.id, 'gift')}
                          className="cel-btn rounded-xl px-3 py-1.5 text-xs"
                        >
                          <Gift className="w-3.5 h-3.5 text-[#c77d12]" />
                          {L.sendGift}
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction(rf.id, 'war')}
                          className="cel-btn cel-btn-crimson rounded-xl px-3 py-1.5 text-xs ml-auto"
                        >
                          <Swords className="w-3.5 h-3.5" />
                          {L.declareWar}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
