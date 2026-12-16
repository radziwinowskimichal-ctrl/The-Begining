'use client';

import { useState } from 'react';
import { ArrowLeft, BookMarked, BookOpen, FolderOpen, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { eraArt } from '@/lib/game/art';
import { Miniature } from './Miniature';
import './MainMenu.css';
import type { DifficultyId, EraId, GameConfig, Language, MapSizeId, SaveSlotMeta, TribePresetId } from '@/lib/game/types';
import { ERAS, TRIBE_PRESETS } from '@/lib/game/data';
import { LOCALES } from '@/lib/game/i18n';
import { TribeCrest } from './Icons';
import { LanguageSwitch } from './LanguageSwitch';

interface MainMenuProps {
  lang: Language;
  setup: boolean;
  onSetup: (visible: boolean) => void;
  onBrowseEra: (era: EraId) => void;
  muted: boolean;
  latestSave: SaveSlotMeta | null;
  defaultConfig: GameConfig;
  onChangeLang: (l: Language) => void;
  onToggleMute: () => void;
  onContinue: () => void;
  onStartNew: (config: GameConfig) => void;
  onOpenLoad: () => void;
  onOpenScores: () => void;
  onOpenTutorial: () => void;
  onOpenEncyclopedia: () => void;
}

const TRIBES: TribePresetId[] = ['solarii', 'sylvanii', 'ferran'];
const MAPS: MapSizeId[] = ['compact', 'standard', 'expansive'];
const DIFFS: DifficultyId[] = ['peaceful', 'balanced', 'fierce'];

export function MainMenu({
  lang,
  muted,
  setup,
  onSetup,
  onBrowseEra,
  latestSave,
  defaultConfig,
  onChangeLang,
  onToggleMute,
  onContinue,
  onStartNew,
  onOpenLoad,
  onOpenScores,
  onOpenTutorial,
  onOpenEncyclopedia,
}: MainMenuProps) {
  const L = LOCALES[lang];
  const [tribeId, setTribeId] = useState<TribePresetId>(defaultConfig.tribeId);
  const [mapSize, setMapSize] = useState<MapSizeId>(defaultConfig.mapSize);
  const [difficulty, setDifficulty] = useState<DifficultyId>(defaultConfig.difficulty);

  return (
    <main className={`title-screen ${setup ? 'in-setup' : ''}`}>
      {!setup && (
        <div className="valley-scene" aria-hidden="true">
          <div className="valley-painting" />
          <div className="firelight">{Array.from({ length: 11 }, (_, i) => <i key={i} />)}</div>
        </div>
      )}
      <div className="title-settings">
        <LanguageSwitch lang={lang} onChange={onChangeLang} />
        <button
          type="button"
          onClick={onToggleMute}
          title={muted ? L.unmute : L.mute}
          aria-label={muted ? L.unmute : L.mute}
          className="cel-btn rounded-full size-11"
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>

      {!setup ? (
        <>
          <div className={`title-center ${latestSave ? 'has-continue' : ''}`}>
            <div className="title-lockup">
              <SunCrest />
              <h1 data-title={L.title}>{L.title}</h1>
              <div className="title-subtitle"><i />{L.subtitle}<i /></div>
            </div>
            <nav className="title-actions">
              {latestSave && (
                <button type="button" className="royal-button royal-primary" onClick={onContinue}>
                  <RotateCcw /><span>{L.continueGame}</span>
                  <small>{L.turnShort} {latestSave.turn}</small>
                </button>
              )}
              <button type="button" className={`royal-button ${latestSave ? '' : 'royal-primary'}`} onClick={() => onSetup(true)}>
                <Play className="play-symbol" fill="currentColor" /><span>{L.newGame}</span>
              </button>
              <div className="title-utilities">
                <button type="button" className="royal-button royal-utility" onClick={onOpenLoad} aria-label={L.loadGame}>
                  <FolderOpen /><span>{L.loadGame}</span>
                </button>
                <button type="button" className="royal-button royal-utility" onClick={onOpenTutorial} aria-label={L.tutorial}>
                  <BookOpen /><span>{L.tutorial}</span>
                </button>
                <button type="button" className="royal-button royal-utility" onClick={onOpenScores} aria-label={L.highScores}>
                  <Trophy /><span>{L.highScores}</span>
                </button>
                <button
                  type="button"
                  className="royal-button royal-utility"
                  onClick={onOpenEncyclopedia}
                  aria-label={L.encyclopedia}
                  data-testid="menu-encyclopedia-btn"
                >
                  <BookMarked /><span>{L.encyclopedia}</span>
                </button>
              </div>
            </nav>
          </div>

          <nav aria-label={L.erasAndSparks} className="title-timeline">
            {ERAS.map(({ id }) => (
              <button key={id} type="button" onClick={() => onBrowseEra(id)} title={`${L.browseEra}: ${L.eras[id].name}`}>
                <span className="era-seal"><Miniature art={eraArt[id]} className="size-full" /></span>
                <span>{L.eras[id].name}</span>
              </button>
            ))}
          </nav>
        </>
      ) : (
        <div className="cel-panel setup-panel rounded-3xl p-5 w-full max-w-lg cel-scroll animate-cel-pop">
          <div className="flex items-center justify-between mb-4">
            <button
              type="button"
              onClick={() => onSetup(false)}
              className="cel-btn rounded-full px-3 py-1.5 text-xs"
            >
              <ArrowLeft className="w-4 h-4" />
              {L.back}
            </button>
            <h2 className="font-display text-2xl font-bold">{L.newGame}</h2>
            <div className="w-16" />
          </div>

          <div className="mb-4">
            <div className="text-xs font-black uppercase tracking-wider text-[#6a513b] mb-2">
              {L.chooseTribe}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {TRIBES.map((id) => {
                const selected = tribeId === id;
                const preset = TRIBE_PRESETS[id];
                const uniqueUnitNames = Object.values(L.tribeUnits[id] ?? {}).map((u) => u.name);
                const uniqueBuildingNames = Object.values(L.tribeBuildings[id] ?? {}).map((b) => b.name);
                const uniqueList = [...uniqueUnitNames, ...uniqueBuildingNames];
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setTribeId(id)}
                    className={`text-left rounded-2xl p-3 border-2 border-[#2a1e17] transition-all cursor-pointer flex flex-col ${
                      selected
                        ? 'bg-[#fff4cf] shadow-[0_3px_0_#2a1e17] -translate-y-0.5 ring-2 ring-[#e69d2c]'
                        : 'bg-[#fdf6e7] hover:bg-[#fffaf0]'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <TribeCrest tribeId={id} className="w-6 h-6 shrink-0" />
                      <span className="font-extrabold text-sm" style={{ color: preset.colorDark }}>
                        {L.tribes[id].name}
                      </span>
                    </div>
                    <p className="text-[11px] font-bold text-[#5d4736] leading-snug">
                      {L.tribes[id].bonus}
                    </p>
                    {uniqueList.length > 0 && (
                      <div className="mt-1.5 pt-1.5 border-t border-[#d8c196] flex flex-wrap gap-1">
                        {uniqueList.map((uName) => (
                          <span
                            key={uName}
                            className="text-[9.5px] font-black leading-tight px-1.5 py-0.5 rounded bg-[#f5e3ba] border border-[#b59155] text-[#4c3318]"
                          >
                            {uName}
                          </span>
                        ))}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-4">
            <div className="text-xs font-black uppercase tracking-wider text-[#6a513b] mb-2">
              {L.mapSize}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {MAPS.map((m) => {
                const selected = mapSize === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMapSize(m)}
                    className={`rounded-2xl p-2.5 border-2 border-[#2a1e17] text-center transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#fff4cf] shadow-[0_3px_0_#2a1e17] -translate-y-0.5'
                        : 'bg-[#fdf6e7] hover:bg-[#fffaf0]'
                    }`}
                  >
                    <div className="font-extrabold text-xs sm:text-sm">{L.mapSizes[m].name}</div>
                    <div className="text-[10.5px] font-bold text-[#6a513b] mt-0.5">{L.mapSizes[m].desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-5">
            <div className="text-xs font-black uppercase tracking-wider text-[#6a513b] mb-2">
              {L.difficulty}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {DIFFS.map((d) => {
                const selected = difficulty === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`rounded-2xl p-2.5 border-2 border-[#2a1e17] text-center transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#fff4cf] shadow-[0_3px_0_#2a1e17] -translate-y-0.5'
                        : 'bg-[#fdf6e7] hover:bg-[#fffaf0]'
                    }`}
                  >
                    <div className="font-extrabold text-xs sm:text-sm">{L.difficulties[d].name}</div>
                    <div className="text-[10.5px] font-bold text-[#6a513b] mt-0.5">{L.difficulties[d].desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            data-start="true"
            onClick={() => onStartNew({ tribeId, mapSize, difficulty })}
            className="cel-btn cel-btn-gold rounded-2xl w-full py-3 text-base"
          >
            <Play className="w-5 h-5 fill-current" />
            {L.startJourney}
          </button>
        </div>
      )}
    </main>
  );
}

function SunCrest() {
  return (
    <svg className="sun-crest" viewBox="0 0 258 96" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="gold-rim" x1="0" x2="0.1" y1="0" y2="1">
          <stop stopColor="#fffad5" />
          <stop offset=".43" stopColor="#ffdc6b" />
          <stop offset="1" stopColor="#ed9022" />
        </linearGradient>
      </defs>
      <g stroke="#492914" strokeLinejoin="round" fill="url(#gold-rim)">
        {Array.from({ length: 13 }, (_, i) => (
          <path
            key={i}
            strokeWidth="1.7"
            transform={`rotate(${(i - 6) * 15} 129 71)`}
            d={`M125 32L129 ${i % 2 ? 17 : i === 6 ? 2 : 9}L133 32L129 40Z`}
          />
        ))}
        <circle cx="129" cy="71" r="32" strokeWidth="2.5" />
        <circle cx="129" cy="71" r="27" stroke="#c78027" strokeWidth="1.5" />
        <path d="M77 87L104 61L114 67L129 45L145 67L155 61L182 87Z" fill="#633a1d" strokeWidth="2.8" />
        <path d="M79 86L103 62L95 81L115 67L129 46L145 68L134 62L128 74L121 69L105 86ZM128 86L135 69L143 73L155 62L179 86L155 74L159 84Z" strokeWidth="1" />
        <path d="M66 86H192L185 92H73Z" strokeWidth="2.4" />
        {[false, true].map((flip) => (
          <g key={String(flip)} transform={flip ? 'translate(258 0) scale(-1 1)' : undefined} strokeWidth="1.6">
            <path d="M86 86Q35 78 19 26Q32 75 86 83Z" />
            <path d="M25 44Q11 39 14 18Q26 24 25 44ZM32 56Q21 46 2 45Q10 60 32 56ZM35 59Q27 46 39 30Q46 48 35 59ZM47 72Q32 61 12 65Q31 79 47 72ZM51 73Q47 56 53 46Q65 63 51 73ZM65 81Q54 74 30 83Q43 94 65 81ZM70 82Q60 75 67 61Q79 70 70 82Z" />
          </g>
        ))}
      </g>
    </svg>
  );
}
