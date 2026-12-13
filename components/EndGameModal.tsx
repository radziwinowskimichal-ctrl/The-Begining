'use client';

import { Crown, Home, Infinity as InfinityIcon, RotateCcw, ShieldOff, Trophy } from 'lucide-react';
import type { GameState, Language } from '@/lib/game/types';
import { getLocalizedTribeName, LOCALES } from '@/lib/game/i18n';
import { EraIcon, ScoreIcon } from './Icons';

interface EndGameModalProps {
  state: GameState;
  lang: Language;
  onRestart: () => void;
  onEndless: () => void;
  onOpenScores: () => void;
  onMainMenu: () => void;
}

export function EndGameModal({
  state,
  lang,
  onRestart,
  onEndless,
  onOpenScores,
  onMainMenu,
}: EndGameModalProps) {
  const over = state.gameOver;
  if (!over) return null;
  const L = LOCALES[lang];
  const { score, victory, type, turn, winnerName } = over;
  const winnerFaction = Object.values(state.factions).find((f) => f.name === winnerName);
  const displayWinnerName = winnerFaction ? getLocalizedTribeName(lang, winnerFaction.presetId, winnerName) : winnerName;

  const grade =
    score.total >= 1350 ? 'S' : score.total >= 950 ? 'A' : score.total >= 620 ? 'B' : 'C';

  const rows = [
    { label: L.sbSettlements, val: score.settlements, color: '#5ec962' },
    { label: L.sbEra, val: score.eraAndSparks, color: '#5fb8f5' },
    { label: L.sbTerritory, val: score.territory, color: '#a9c951' },
    { label: L.sbTrade, val: score.tradeAndGold, color: '#f5bd38' },
    { label: L.sbWonders, val: score.wondersAndGlory, color: '#e67e3e' },
  ];
  const maxVal = Math.max(100, ...rows.map((r) => r.val));

  return (
    <div className="fixed inset-0 z-50 bg-[#1d140d]/76 flex items-center justify-center p-3 sm:p-5">
      <div className="cel-panel rounded-3xl max-w-md w-full p-5 sm:p-6 flex flex-col items-center gap-3.5 animate-cel-banner max-h-[90vh] cel-scroll">
        <div
          className={`w-16 h-16 rounded-full border-[3px] border-[#2a1e17] shadow-[0_4px_0_#2a1e17] flex items-center justify-center ${
            victory ? 'bg-[#ffd43b]' : 'bg-[#e3a5a0]'
          }`}
        >
          {victory ? <Crown className="w-9 h-9 text-[#2a1e17]" /> : <ShieldOff className="w-8 h-8 text-[#5c1c16]" />}
        </div>

        <div className="text-center">
          <h2 className="font-display text-3xl font-extrabold leading-tight">
            {victory ? L.victoryTitle : L.defeatTitle}
          </h2>
          <div className="mt-1 inline-flex items-center gap-2 text-xs font-extrabold text-[#5c4532]">
            <span className="px-2.5 py-0.5 rounded-full bg-[#efe0bf] border border-[#2a1e17]">
              {L.victories[type]}
            </span>
            <span className="inline-flex items-center gap-1">
              <EraIcon era={state.factions.player.era} className="w-4 h-4" />
              {L.eras[state.factions.player.era].name}
            </span>
            <span>
              {L.turn} {turn}
            </span>
          </div>
          {!victory && (
            <div className="text-xs font-bold text-[#7c352d] mt-1">
              {L.winnerWas}: {displayWinnerName}
            </div>
          )}
        </div>

        <div className="w-full cel-card rounded-2xl p-3.5 space-y-2">
          <div className="flex items-center justify-between border-b border-[#d6be96] pb-1.5">
            <span className="text-xs font-black uppercase tracking-wider text-[#6a513b]">{L.scoreBreakdown}</span>
            <span className="w-7 h-7 rounded-lg bg-[#f4ba3f] border-2 border-[#2a1e17] font-display font-extrabold text-sm inline-flex items-center justify-center">
              {grade}
            </span>
          </div>
          {rows.map((row) => (
            <div key={row.label} className="space-y-0.5">
              <div className="flex justify-between text-xs font-extrabold">
                <span>{row.label}</span>
                <span>{row.val}</span>
              </div>
              <div className="h-2 rounded-full bg-[#e8d8b7] border border-[#2a1e17] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, (row.val / maxVal) * 100)}%`, backgroundColor: row.color }}
                />
              </div>
            </div>
          ))}
          <div className="flex items-center justify-between pt-2 border-t-2 border-[#2a1e17] text-base font-black">
            <span>{L.sbTotal}</span>
            <span className="inline-flex items-center gap-1 text-[#995c06]">
              <ScoreIcon className="w-5 h-5" />
              {score.total}
            </span>
          </div>
        </div>

        <div className="w-full flex flex-col gap-2">
          <button type="button" onClick={onRestart} className="cel-btn cel-btn-gold rounded-2xl py-2.5 text-base w-full">
            <RotateCcw className="w-4.5 h-4.5" />
            {L.restart}
          </button>
          {victory && (
            <button type="button" onClick={onEndless} className="cel-btn cel-btn-emerald rounded-2xl py-2 text-sm w-full">
              <InfinityIcon className="w-4 h-4" />
              {L.endlessContinue}
            </button>
          )}
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={onOpenScores} className="cel-btn rounded-2xl py-2 text-xs sm:text-sm">
              <Trophy className="w-4 h-4 text-[#c97e12]" />
              {L.highScores}
            </button>
            <button type="button" onClick={onMainMenu} className="cel-btn rounded-2xl py-2 text-xs sm:text-sm">
              <Home className="w-4 h-4" />
              {L.mainMenu}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
