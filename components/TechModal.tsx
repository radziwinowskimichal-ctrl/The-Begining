'use client';

import Image from 'next/image';
import { useMemo, useState } from 'react';
import {
  ArrowDown, ArrowUp, ArrowUpCircle, BookMarked, BookOpen, Building2, Check,
  FlaskConical, Layers, ListPlus, Lock, Sparkles, Tent, Trash2, Users, X,
} from 'lucide-react';
import type { EraId, GameState, Language, SparkId, TechBranchId } from '@/lib/game/types';
import {
  BUILDINGS, BUILDING_ORDER, ERAS, SPARK_MAP, SPARKS, TECH_BRANCHES, getEffectiveBuildingDef,
} from '@/lib/game/data';
import { artUrl, settlementArt } from '@/lib/game/art';
import { sound } from '@/lib/game/audio';
import {
  canAdvanceEra,
  canQueueResearch,
  formatTechTurns,
  getFactionIncome,
  getMissingTechPrerequisites,
  getSparkCost,
  getTechPrerequisiteChain,
  getTechPrerequisites,
  getTechProgress,
  getTechTurnsEstimate,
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
  onSetResearch?: (id: SparkId) => void;
  onEnqueueResearch?: (id: SparkId) => void;
  onRemoveResearch?: (index: number) => void;
  onMoveResearch?: (index: number, delta: -1 | 1) => void;
  onAdvanceEra?: () => void;
  onOpenEncyclopedia?: (entryId: string) => void;
  onClose: () => void;
}

type ViewMode = 'tree' | 'buildings';

export function TechModal({
  state,
  initialEra,
  lang,
  onUnlockSpark,
  onSetResearch,
  onEnqueueResearch,
  onRemoveResearch,
  onMoveResearch,
  onAdvanceEra,
  onOpenEncyclopedia,
  onClose,
}: TechModalProps) {
  const L = LOCALES[lang];
  const F = FLAVOR[lang];
  const player = state?.factions.player;
  const loreIncome = player && state ? getFactionIncome(state, 'player').lore : 0;
  const currentEra = initialEra ?? player?.era ?? 0;
  const [era, setEra] = useState<EraId>(currentEra);
  const [view, setView] = useState<ViewMode>('tree');
  const [branchFilter, setBranchFilter] = useState<TechBranchId | 'all'>('all');
  const [selectedId, setSelectedId] = useState<SparkId>(() => {
    if (player?.activeResearch) return player.activeResearch;
    const eraTechs = SPARKS.filter((tech) => tech.era === currentEra);
    const firstAvailable = player
      ? eraTechs.find((t) => canQueueResearch(player, t.id) && getMissingTechPrerequisites(player, t.id).length === 0)
      : undefined;
    return firstAvailable?.id ?? eraTechs.find((t) => t.id === ERAS[currentEra].catalystSpark)?.id ?? eraTechs[0].id;
  });

  const selected = SPARK_MAP[selectedId];
  const selectedText = L.sparks[selectedId];
  const owned = !!player?.sparks.includes(selectedId);
  const prereqs = getTechPrerequisites(selectedId);
  const missing = player ? getMissingTechPrerequisites(player, selectedId) : prereqs;
  const isActive = player?.activeResearch === selectedId;
  const queueIdx = player?.researchQueue?.indexOf(selectedId) ?? -1;
  const isQueued = queueIdx >= 0;
  const eraOk = !player || selected.era <= player.era;
  const canStart = !!player && canQueueResearch(player, selectedId) && !isActive;
  const canQueue = !!player && canQueueResearch(player, selectedId) && !isActive && !isQueued;

  const cost = player ? getSparkCost(player, selectedId) : selected.cost;
  const progress = player ? getTechProgress(player, selectedId) : 0;
  const pct = owned ? 100 : Math.min(100, (100 * progress) / Math.max(1, cost));
  const est = player && !owned ? getTechTurnsEstimate(player, selectedId, loreIncome) : null;
  const turnsText = est ? fmt(L.turnsProgressFmt, formatTechTurns(est.exact, lang)) : null;

  const autoChainNames = useMemo(() => {
    if (!player || owned || !eraOk) return '';
    const chain = getTechPrerequisiteChain(selectedId).filter((req) => !player.sparks.includes(req));
    return chain.map((id) => L.sparks[id].name).join(' → ');
  }, [player, owned, eraOk, selectedId, L.sparks]);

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

  const handleSetResearch = () => {
    if (!player || !canStart) return;
    if (onSetResearch) {
      onSetResearch(selectedId);
    } else if (onUnlockSpark) {
      onUnlockSpark(selectedId);
    }
  };

  const handleEnqueue = () => {
    if (!player || !canQueue) return;
    onEnqueueResearch?.(selectedId);
  };

  const changeView = (next: ViewMode) => {
    setView(next);
    sound.play('select');
  };

  // Cumulative queue turn preview
  const queueSummary = (() => {
    if (!player) return { activeEst: null, items: [] as { id: SparkId; turns: string; cumTurns: string }[] };
    const activeId = player.activeResearch ?? null;
    const activeEst = activeId ? getTechTurnsEstimate(player, activeId, loreIncome) : null;
    let cumLore = activeEst ? activeEst.remaining : 0;
    const items: { id: SparkId; turns: string; cumTurns: string }[] = [];
    for (const id of player.researchQueue ?? []) {
      const e = getTechTurnsEstimate(player, id, loreIncome);
      cumLore += e?.remaining ?? getSparkCost(player, id);
      const singleStr = e ? formatTechTurns(e.exact, lang) : '—';
      const cumStr = loreIncome > 0 ? formatTechTurns(Number((cumLore / loreIncome).toFixed(1)), lang) : '—';
      items.push({ id, turns: singleStr, cumTurns: cumStr });
    }
    return { activeEst, items };
  })();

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
            <span
              className="codex-lore"
              data-tip-title={`${L.lore}: ${fmt(L.sciencePerTurnLabel, loreIncome)}`}
              data-tip-flavor={F.hud.lore}
            >
              <LoreIcon className="size-6" />
              <span>{fmt(L.sciencePerTurnLabel, loreIncome)}</span>
            </span>
          )}
          <button type="button" className="dismiss-button" aria-label={L.close} onClick={onClose}>
            <X size={18} />
          </button>
        </header>

        <div className="codex-body cel-scroll">
          {view === 'tree' ? (
            <div className="tree-view">
              <div className="tree-hint">
                <p>{L.techTreeHint}</p>
                <div className="tree-legend" aria-hidden="true">
                  <span><i data-state="owned" />{L.unlocked}</span>
                  <span><i data-state="available" />{L.researchingNowBadge}</span>
                  <span><i data-state="reachable" />{L.queuedBadge}</span>
                  <span><i data-state="locked" />{L.prerequisites}</span>
                </div>
              </div>

              <div className="branch-filter-tabs" role="tablist" aria-label={L.techTree}>
                <button
                  type="button"
                  role="tab"
                  aria-selected={branchFilter === 'all'}
                  className={branchFilter === 'all' ? 'is-active' : ''}
                  onClick={() => { setBranchFilter('all'); sound.play('select'); }}
                >
                  <Layers size={13} />
                  <span>{L.allBranchesTab}</span>
                  <small>{player ? `${player.sparks.length}/${SPARKS.length}` : SPARKS.length}</small>
                </button>
                {TECH_BRANCHES.map((b) => {
                  const techs = SPARKS.filter((s) => s.branch === b.id);
                  const known = player ? techs.filter((t) => player.sparks.includes(t.id)).length : 0;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      role="tab"
                      aria-selected={branchFilter === b.id}
                      className={branchFilter === b.id ? 'is-active' : ''}
                      onClick={() => { setBranchFilter(b.id); sound.play('select'); }}
                    >
                      <i className="branch-dot" style={{ background: b.accent }} />
                      <span>{L.techBranches[b.id].name}</span>
                      <small>{player ? `${known}/${techs.length}` : techs.length}</small>
                    </button>
                  );
                })}
              </div>

              {player && (
                <div className="research-queue-strip" data-testid="research-queue-strip">
                  <div className="rq-head">
                    <FlaskConical size={14} />
                    <strong>{L.researchQueueTitle}</strong>
                    <span className="rq-hint">{L.queuedResearchHint}</span>
                  </div>
                  <div className="rq-slots">
                    {player.activeResearch ? (() => {
                      const activeId = player.activeResearch;
                      const aCost = getSparkCost(player, activeId);
                      const aProg = getTechProgress(player, activeId);
                      const aPct = Math.min(100, (100 * aProg) / Math.max(1, aCost));
                      const aTurns = queueSummary.activeEst
                        ? fmt(L.turnsProgressFmt, formatTechTurns(queueSummary.activeEst.exact, lang))
                        : '—';
                      return (
                        <div className="rq-item is-active" data-testid="rq-active-item">
                          <button type="button" className="rq-item-main" onClick={() => select(activeId)}>
                            <Miniature art={`tech-${activeId}`} className="size-7" />
                            <div className="rq-item-text">
                              <span className="rq-badge">{L.researchingNowBadge}</span>
                              <strong>{L.sparks[activeId].name}</strong>
                              <div className="rq-bar">
                                <span className="tabular-nums">{Math.floor(aProg)}/{aCost} • {aTurns}</span>
                                <div><i style={{ width: `${aPct}%` }} /></div>
                              </div>
                            </div>
                          </button>
                          {onRemoveResearch && (
                            <button
                              type="button"
                              className="rq-ctrl-btn is-danger"
                              title={L.removeFromQueue}
                              aria-label={`${L.removeFromQueue}: ${L.sparks[activeId].name}`}
                              onClick={() => onRemoveResearch(-1)}
                            >
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      );
                    })() : (
                      <div className="rq-empty">{L.queueEmptyHint}</div>
                    )}

                    {queueSummary.items.map((item, idx) => (
                      <div key={item.id} className="rq-item is-queued" data-testid={`rq-queued-item-${idx}`}>
                        <button type="button" className="rq-item-main" onClick={() => select(item.id)}>
                          <Miniature art={`tech-${item.id}`} className="size-6" />
                          <div className="rq-item-text">
                            <span className="rq-badge">#{idx + 1} • {fmt(L.turnsProgressFmt, item.cumTurns)}</span>
                            <strong>{L.sparks[item.id].name}</strong>
                          </div>
                        </button>
                        <div className="rq-item-controls">
                          {onMoveResearch && idx > 0 && (
                            <button
                              type="button"
                              className="rq-ctrl-btn"
                              title={L.moveUp}
                              aria-label={`${L.moveUp}: ${L.sparks[item.id].name}`}
                              onClick={() => onMoveResearch(idx, -1)}
                            >
                              <ArrowUp size={11} />
                            </button>
                          )}
                          {onMoveResearch && idx < queueSummary.items.length - 1 && (
                            <button
                              type="button"
                              className="rq-ctrl-btn"
                              title={L.moveDown}
                              aria-label={`${L.moveDown}: ${L.sparks[item.id].name}`}
                              onClick={() => onMoveResearch(idx, 1)}
                            >
                              <ArrowDown size={11} />
                            </button>
                          )}
                          {onRemoveResearch && (
                            <button
                              type="button"
                              className="rq-ctrl-btn is-danger"
                              title={L.removeFromQueue}
                              aria-label={`${L.removeFromQueue}: ${L.sparks[item.id].name}`}
                              onClick={() => onRemoveResearch(idx)}
                            >
                              <Trash2 size={11} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <TechTree
                faction={player}
                loreIncome={loreIncome}
                lang={lang}
                selectedId={selectedId}
                branchFilter={branchFilter}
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
                        <span>{L.techBranches[selected.branch].name}</span>
                        <span>•</span>
                        <span>{L.eras[selected.era].name}</span>
                        {selected.isCatalyst && <span className="catalyst">{L.catalystBadge}</span>}
                      </div>
                      <h3>{selectedText.name}</h3>
                    </div>
                    <div
                      className={`inspector-status ${
                        owned
                          ? 'is-owned'
                          : isActive
                          ? 'is-available'
                          : !eraOk || missing.length
                          ? 'is-locked'
                          : 'is-reachable'
                      }`}
                    >
                      {owned ? (
                        <>
                          <Check size={14} />
                          {L.unlocked}
                        </>
                      ) : isActive ? (
                        <>
                          <FlaskConical size={13} />
                          {L.researchingNowBadge} {turnsText && `(${turnsText})`}
                        </>
                      ) : isQueued ? (
                        <>
                          <ListPlus size={13} />
                          {fmt(L.inResearchQueueBadge, queueIdx + 1)}
                        </>
                      ) : (
                        <>
                          <LoreIcon className="size-4" />
                          {Math.floor(progress)}/{cost} {turnsText && `(${turnsText})`}
                        </>
                      )}
                    </div>
                  </div>
                  {!owned && player && (
                    <div className="inspector-progress-track" aria-hidden="true">
                      <div className="inspector-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                  )}
                  <p className="inspector-effect">{selectedText.effect}</p>
                  <div className="inspector-eureka">
                    <Sparkles size={13} />
                    {player?.eurekas.includes(selectedId) ? L.eurekaDone : `${L.eurekaLabel}: ${selectedText.eureka}`}
                  </div>
                  {autoChainNames && (
                    <p className="inspector-chain-hint">
                      {fmt(L.autoQueueChainHint, `${autoChainNames} → ${selectedText.name}`)}
                    </p>
                  )}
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

                  {!owned && player && (
                    <div className="inspector-actions-row">
                      {!eraOk ? (
                        <div className="inspector-era-locked">
                          <Lock size={14} /> {L.requiresEra}: {L.eras[selected.era].name}
                        </div>
                      ) : (
                        <>
                          <button
                            type="button"
                            data-testid="tech-start-research-btn"
                            className={`cel-btn inspector-buy ${canStart ? 'cel-btn-gold' : ''}`}
                            disabled={!canStart}
                            onClick={handleSetResearch}
                          >
                            <FlaskConical size={15} />
                            <span>{isActive ? L.researchingNowBadge : L.startResearchBtn}</span>
                            {turnsText && <small className="tabular-nums">({turnsText})</small>}
                          </button>
                          {onEnqueueResearch && (
                            <button
                              type="button"
                              data-testid="tech-queue-research-btn"
                              className="cel-btn inspector-queue-btn"
                              disabled={!canQueue}
                              onClick={handleEnqueue}
                              title={L.addToResearchQueue}
                            >
                              <ListPlus size={14} />
                              <span>{L.addToResearchQueue}</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  )}

                  {owned && <div className="inspector-owned"><Check size={15} />{L.unlocked}</div>}

                  {onOpenEncyclopedia && (
                    <button
                      type="button"
                      className="cel-btn inspector-wiki-btn"
                      onClick={() => {
                        sound.play('click');
                        onOpenEncyclopedia(`tech:${selectedId}`);
                      }}
                      data-testid="tech-inspector-wiki"
                    >
                      <BookMarked size={14} />
                      <span>{L.openInEncyclopedia}</span>
                    </button>
                  )}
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
                  return (
                    <button key={id} type="button" aria-pressed={id === era} onClick={() => { setEra(id); sound.play('select'); }}>
                      <Miniature art={settlementArt[id]} className="era-thumb" />
                      <span>{L.eras[id].name}</span>
                      {player && (id > player.era ? <Lock size={14} />
                        : complete ? <Check size={16} className="tab-complete" />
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
                      <div className="building-entry-aside">
                        <strong className="building-cost tabular-nums" title={L.prod}><ProdIcon className="size-5" /> {def.cost}</strong>
                        {onOpenEncyclopedia && (
                          <button
                            type="button"
                            className="cel-btn building-wiki-btn"
                            title={L.openInEncyclopedia}
                            aria-label={`${L.openInEncyclopedia}: ${bInfo.name}`}
                            onClick={() => {
                              sound.play('click');
                              onOpenEncyclopedia(`building:${id}`);
                            }}
                          >
                            <BookMarked size={13} />
                          </button>
                        )}
                      </div>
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
