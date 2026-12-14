'use client';

import Image from 'next/image';
import { useState } from 'react';
import {
  ArrowUpCircle, BookOpen, Building2, Check, Lock, Sparkles, Tent, Users, X,
} from 'lucide-react';
import type { EraId, GameState, Language, SparkId } from '@/lib/game/types';
import { BUILDINGS, BUILDING_ORDER, ERAS, SPARK_MAP, SPARKS, getEffectiveBuildingDef } from '@/lib/game/data';
import { artUrl, settlementArt } from '@/lib/game/art';
import { sound } from '@/lib/game/audio';
import {
  canAdvanceEra, canUnlockSpark, getFactionIncome, getMissingTechPrerequisites,
  getSparkCost, getTechPrerequisites,
} from '@/lib/game/engine';
import { fmt, getLocalizedBuildingInfo, LOCALES } from '@/lib/game/i18n';
import { FLAVOR } from '@/lib/game/flavor';
import { LoreIcon, ProdIcon } from './Icons';
import { Miniature } from './Miniature';
import { TechTree } from './TechTree';
import './TechModal.css';

interface TechModalProps {
  state?: GameState;
  initialEra?: EraId;
  lang: Language;
  onUnlockSpark?: (id: SparkId) => void;
  onAdvanceEra?: () => void;
  onClose: () => void;
}

type ViewMode = 'tree' | 'buildings';

export function TechModal({ state, initialEra, lang, onUnlockSpark, onAdvanceEra, onClose }: TechModalProps) {
  const L = LOCALES[lang];
  const F = FLAVOR[lang];
  const player = state?.factions.player;
  const loreIncome = player && state ? getFactionIncome(state, 'player').lore : 0;
  const currentEra = initialEra ?? player?.era ?? 0;
  const [era, setEra] = useState<EraId>(currentEra);
  const [view, setView] = useState<ViewMode>('tree');
  const [selectedId, setSelectedId] = useState<SparkId>(() => {
    const eraTechs = SPARKS.filter((tech) => tech.era === currentEra);
    return eraTechs.find((tech) => tech.id === ERAS[currentEra].catalystSpark)?.id ?? eraTechs[0].id;
  });
  const selected = SPARK_MAP[selectedId];
  const selectedText = L.sparks[selectedId];
  const owned = !!player?.sparks.includes(selectedId);
  const prereqs = getTechPrerequisites(selectedId);
  const missing = player ? getMissingTechPrerequisites(player, selectedId) : prereqs;
  const available = !!player && canUnlockSpark(player, selectedId);
  const cost = player ? getSparkCost(player, selectedId) : selected.cost;
  const turnsLeft = player && !owned && !available && loreIncome > 0
    ? Math.max(1, Math.ceil((cost - player.lore) / loreIncome)) : null;
  const advance = !!player && canAdvanceEra(player);
  const catalyst = player && ERAS[player.era].catalystSpark;
  const requirement = !player || !catalyst ? ''
    : player.sparks.includes(catalyst) ? L.oneMoreDiscovery
    : player.sparks.some((id) => SPARK_MAP[id].era === player.era)
    ? `${L.requiresSpark}: ${L.sparks[catalyst].name}`
    : fmt(L.ascendLocked, L.sparks[catalyst].name);

  const select = (id: SparkId) => {
    setSelectedId(id);
    sound.play('select');
  };

  const unlock = () => {
    if (available) onUnlockSpark?.(selectedId);
  };

  const changeView = (next: ViewMode) => {
    setView(next);
    sound.play('select');
  };

  return (
    <div className="codex-overlay" onClick={onClose}>
      <section
        className="cel-panel codex animate-cel-pop"
        role="dialog"
        aria-modal="true"
        aria-label={L.erasAndSparks}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="codex-header">
          <BookOpen className="book-glyph" size={26} />
          <h2 className="font-display">{view === 'tree' ? L.techTree : L.erasAndSparks}</h2>
          <nav className="codex-view-tabs" aria-label={L.erasAndSparks}>
            <button type="button" aria-pressed={view === 'tree'} onClick={() => changeView('tree')}>
              <Sparkles size={15} />{L.technologies}
            </button>
            <button type="button" aria-pressed={view === 'buildings'} onClick={() => changeView('buildings')}>
              <Building2 size={15} />{L.buildingCodex}
            </button>
          </nav>
          {player && state && (
            <span className="codex-lore" data-tip-title={`${L.lore}: ${Math.floor(player.lore)} (+${loreIncome})`} data-tip-flavor={F.hud.lore}>
              <LoreIcon className="size-6" /> {Math.floor(player.lore)}
              <span>+{loreIncome}</span>
            </span>
          )}
          <button type="button" className="dismiss-button" aria-label={L.close} onClick={onClose}><X size={18} /></button>
        </header>

        <div className="codex-body cel-scroll">
          {view === 'tree' ? (
            <div className="tree-view">
              <div className="tree-hint">
                <p>{L.techTreeHint}</p>
                <div className="tree-legend" aria-hidden="true">
                  <span><i data-state="owned" />{L.unlocked}</span>
                  <span><i data-state="available" />{L.igniteSpark}</span>
                  <span><i data-state="reachable" />{L.needLore}</span>
                  <span><i data-state="locked" />{L.prerequisites}</span>
                </div>
              </div>

              <TechTree
                faction={player}
                lang={lang}
                selectedId={selectedId}
                initialEra={initialEra ?? player?.era}
                onSelect={select}
              />

              <section className="tech-inspector" aria-live="polite">
                <div className="inspector-main">
                  <div className="inspector-title-row">
                    <span className="inspector-icon">
                      <Miniature art={`tech-${selectedId}`} label={selectedText.name} className="size-full" />
                    </span>
                    <div className="inspector-heading">
                      <div className="inspector-kicker">
                        {L.eras[selected.era].name}
                        {selected.isCatalyst && <span className="catalyst">{L.catalystBadge}</span>}
                      </div>
                      <h3>{selectedText.name}</h3>
                    </div>
                    <div className={`inspector-status ${owned ? 'is-owned' : available ? 'is-available' : missing.length ? 'is-locked' : 'is-reachable'}`}>
                      {owned ? <><Check size={14} />{L.unlocked}</> : missing.length ? <><Lock size={13} />{L.missingPrerequisites}</> : <><LoreIcon className="size-4" />{cost}</>}
                    </div>
                  </div>
                  <p className="inspector-effect">{selectedText.effect}</p>
                  <div className="inspector-eureka">
                    <Sparkles size={13} />
                    {player?.eurekas.includes(selectedId) ? L.eurekaDone : `${L.eurekaLabel}: ${selectedText.eureka}`}
                  </div>
                  <p className="inspector-flavor">{F.sparks[selectedId]}</p>
                </div>

                <div className="inspector-side">
                  <div className="inspector-prereqs">
                    <span className="inspector-label">{L.prerequisites}</span>
                    {prereqs.length === 0 ? (
                      <span className="prereq-empty">{L.noPrerequisites}</span>
                    ) : (
                      <div className="prereq-list">
                        {prereqs.map((req) => {
                          const has = !!player?.sparks.includes(req);
                          return (
                            <button
                              key={req}
                              type="button"
                              className={`prereq-chip ${has ? 'has' : 'missing'}`}
                              onClick={() => select(req)}
                              title={L.sparks[req].name}
                            >
                              <Miniature art={`tech-${req}`} className="size-6" />
                              <span>{L.sparks[req].name}</span>
                              {has ? <Check size={11} /> : <Lock size={10} />}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {!owned && (
                    <button
                      type="button"
                      className={`cel-btn inspector-buy ${available ? 'cel-btn-gold' : ''}`}
                      disabled={!available}
                      onClick={unlock}
                      aria-label={`${available ? L.igniteSpark : L.needLore}: ${selectedText.name}`}
                      data-tip-title={available ? L.igniteSpark : missing.length ? L.missingPrerequisites : L.needLore}
                      data-tip-body={missing.length ? missing.map((id) => L.sparks[id].name).join(', ') : `${cost} ${L.lore}`}
                    >
                      {available ? (
                        <><Sparkles size={16} />{L.igniteSpark} <span className="inspector-cost"><LoreIcon className="size-4" />{cost}</span></>
                      ) : missing.length ? (
                        <><Lock size={14} />{L.missingPrerequisites}</>
                      ) : turnsLeft ? (
                        <><LoreIcon className="size-4" />{fmt(L.turnsToAfford, turnsLeft)}</>
                      ) : (
                        <><Lock size={14} />{L.needLore}</>
                      )}
                    </button>
                  )}
                  {owned && <div className="inspector-owned"><Check size={15} />{L.unlocked}</div>}
                </div>
              </section>

              <div className="tree-era-laws">
                <span><Tent size={14} />{L.maxSettlements}: <b>{ERAS[selected.era].maxSettlements}</b></span>
                <span><Users size={14} />{L.maxPop}: <b>{ERAS[selected.era].maxPop}</b></span>
                <span>{ERAS[selected.era].canPackCamp ? L.campMobile : L.campFixed}</span>
                <span>{ERAS[selected.era].canTradeRoutes ? L.roadsUnlocked : L.roadsLocked}</span>
              </div>
            </div>
          ) : (
            <div className="buildings-view">
              <nav className="era-tabs" aria-label={L.eraLabel}>
                {ERAS.map(({ id }) => {
                  const discoveries = SPARKS.filter((tech) => tech.era === id);
                  const complete = player && discoveries.every((tech) => player.sparks.includes(tech.id));
                  const affordable = player && discoveries.some((tech) => canUnlockSpark(player, tech.id));
                  return (
                    <button key={id} type="button" aria-pressed={id === era} onClick={() => { setEra(id); sound.play('select'); }}>
                      <Miniature art={settlementArt[id]} className="era-thumb" />
                      <span>{L.eras[id].name}</span>
                      {player && (id > player.era ? <Lock size={14} />
                        : complete ? <Check size={16} className="tab-complete" />
                        : affordable ? <Sparkles size={16} className="tab-ready" />
                        : id === player.era && <i />)}
                    </button>
                  );
                })}
              </nav>
              <div className="building-catalog-head">
                <div>
                  <h3>{L.buildingCodex} · {L.eras[era].name}</h3>
                  <p>{L.eras[era].tagline}</p>
                </div>
                <span className="catalog-laws">
                  <Tent size={14} />{ERAS[era].maxSettlements}
                  <Users size={14} />{ERAS[era].maxPop}
                </span>
              </div>
              <div className="building-grid">
                {BUILDING_ORDER.filter((id) => BUILDINGS[id].era === era).map((id) => {
                  const def = getEffectiveBuildingDef(player?.presetId, id);
                  const bInfo = getLocalizedBuildingInfo(lang, player?.presetId, id);
                  const required = def.requiredSpark;
                  const built = state?.settlements.some((city) => city.ownerId === 'player' && city.buildings.includes(id));
                  const synergyClue = L.buildingSynergies[id];
                  return (
                    <article key={id} className="building-entry" data-tip-title={bInfo.name} data-tip-flavor={F.buildings[id]}>
                      <Miniature art={`building-${id}`} label={bInfo.name} className="building-thumb" />
                      <div className="entry-details">
                        <h4>
                          {bInfo.name}
                          {def.isWonder && <span className="catalyst">{L.wondersBadge}</span>}
                          {bInfo.isTribeUnique && <span className="tribe-codex-badge">{L.tribeUniqueBadge}</span>}
                        </h4>
                        <p>{bInfo.desc}</p>
                        {synergyClue && (
                          <small className="text-[#1f5e2c] font-extrabold">
                            <Sparkles size={12} /> {L.synergyBonusLabel}: {synergyClue}
                          </small>
                        )}
                        {built ? <small className="eureka-earned"><Check size={14} /> {L.built}</small>
                          : required && !player?.sparks.includes(required) && (
                            <small><Lock size={12} /> {L.requiresSpark}: {L.sparks[required].name}</small>
                          )}
                      </div>
                      <strong className="building-cost tabular-nums" title={L.prod}><ProdIcon className="size-5" /> {def.cost}</strong>
                    </article>
                  );
                })}
              </div>
              <div className="era-etching" aria-hidden="true">
                <Image
                  src={artUrl(`era-${era}`)}
                  alt=""
                  fill
                  sizes="(max-width: 800px) 100vw, 1160px"
                  referrerPolicy="no-referrer"
                  draggable={false}
                />
              </div>
            </div>
          )}
        </div>

        <footer className="codex-footer">
          <div>
            <strong>{L.currentEra}: {player ? L.eras[player.era].name : L.eras[era].name}</strong>
            <p>{player && player.era < 3 ? (advance ? L.eras[(player.era + 1) as EraId].tagline : requirement) : L.eras[era].tagline}</p>
          </div>
          {player && player.era < 3 && (
            <button
              type="button"
              disabled={!advance}
              onClick={onAdvanceEra}
              className={`cel-btn rounded-xl ${advance ? 'cel-btn-gold animate-glow-pulse' : ''}`}
            >
              <ArrowUpCircle size={18} /> {L.advanceEra}
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}
