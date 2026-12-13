'use client';

import { useState } from 'react';
import {
  Check, ChevronDown, ChevronUp, Crosshair, Heart, Hourglass, Lock, Plus,
  TentTree, Users, X,
} from 'lucide-react';
import type { BuildingId, GameState, Language, Settlement, UnitType } from '@/lib/game/types';
import {
  BUILDINGS, BUILDING_ORDER, ERAS, TRAINABLE_UNITS,
  getEffectiveBuildingDef, getEffectiveUnitDef,
} from '@/lib/game/data';
import {
  MAX_PRODUCTION_QUEUE, getBuildingBlockReason, getGoldPrice,
  getMaxSettlements, getSettlementCount, getSettlementMaxPop,
  getSettlementYields, getUnitTrainBlockReason,
} from '@/lib/game/engine';
import { hexDist, hexKey, isHostileTo } from '@/lib/game/hex';
import {
  LOCALES, getLocalizedBuildingInfo, getLocalizedUnitInfo,
} from '@/lib/game/i18n';
import { FLAVOR } from '@/lib/game/flavor';
import { settlementArt } from '@/lib/game/art';
import { Miniature } from './Miniature';
import { FoodIcon, GoldIcon, LoreIcon, ProdIcon } from './Icons';

export type ProjectHandler = (cityId: string, kind: 'unit' | 'building', id: UnitType | BuildingId) => void;

interface SettlementMenuProps {
  state: GameState;
  city: Settlement;
  lang: Language;
  onSelectUnitOnTile: (unitId: string) => void;
  onClearSelection: () => void;
  onPackCamp: (cityId: string) => void;
  onCityStrike: (cityId: string) => void;
  onSetProduction: ProjectHandler;
  onEnqueueProduction: ProjectHandler;
  onRemoveQueued: (cityId: string, index: number) => void;
  onMoveQueued: (cityId: string, index: number, delta: -1 | 1) => void;
  onConfirmProduction: () => void;
  onBuyWithGold: ProjectHandler;
}

type Project = { kind: 'unit'; id: UnitType } | { kind: 'building'; id: BuildingId };

export function SettlementMenu({ state, city, lang, ...actions }: SettlementMenuProps) {
  const [kind, setKind] = useState<Project['kind']>(city.producing?.kind ?? 'building');
  const L = LOCALES[lang];
  const F = FLAVOR[lang];
  const player = state.factions.player;
  const yields = getSettlementYields(state, city);
  const canPack = ERAS[player.era].canPackCamp;
  const canStrike = city.canStrike && state.units.some((u) => isHostileTo(state, 'player', u.ownerId) && hexDist(city, u) <= 2);
  const unitHere = state.units.find((u) => u.ownerId === 'player' && u.q === city.q && u.r === city.r);
  const current = city.producing;
  const queue = city.productionQueue ?? [];

  const list: Project[] = kind === 'unit'
    ? TRAINABLE_UNITS.filter((id) => getEffectiveUnitDef(player.presetId, id).era <= player.era + 1 && getUnitTrainBlockReason(state, 'player', id) !== 'obsolete')
      .map((id) => ({ kind: 'unit', id }))
    : BUILDING_ORDER.filter((id) => getEffectiveBuildingDef(player.presetId, id).era <= player.era + 1)
      .sort((a, b) => Number(city.buildings.includes(a)) - Number(city.buildings.includes(b)))
      .map((id) => ({ kind: 'building', id }));

  const queuedPioneers = state.settlements.reduce((acc, s) => {
    if (s.ownerId !== 'player') return acc;
    const active = s.producing?.kind === 'unit' && s.producing.id === 'pioneer' ? 1 : 0;
    const inQ = (s.productionQueue ?? []).filter((q) => q.kind === 'unit' && q.id === 'pioneer').length;
    return acc + active + inQ;
  }, 0);
  const existingPioneers = state.units.filter((u) => u.ownerId === 'player' && u.type === 'pioneer').length;
  const pioneerCapReached = getSettlementCount(state, 'player') + existingPioneers + queuedPioneers >= getMaxSettlements(state, 'player');

  function turns(cost: number, wonder: boolean) {
    const rate = wonder && player.sparks.includes('architecture') ? Math.ceil(yields.prod * 1.15) : yields.prod;
    return Math.max(1, Math.ceil(cost / Math.max(1, rate)));
  }

  const currentName = current
    ? current.kind === 'building'
      ? getLocalizedBuildingInfo(lang, player.presetId, current.id as BuildingId).name
      : getLocalizedUnitInfo(lang, player.presetId, current.id as UnitType).name
    : '';
  const currentIsWonder = current?.kind === 'building' && !!getEffectiveBuildingDef(player.presetId, current.id as BuildingId).isWonder;

  return (
    <section className="cel-panel selection-panel city-orders animate-cel-slide" aria-label={city.name}>
      <header className="selection-header">
        <Miniature art={settlementArt[player.era]} className="size-14" />
        <div className="min-w-0 grow">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h3>{city.name}</h3>
            <span className="text-xs font-bold text-stone-600">{L.settlementTiers[player.era]}</span>
          </div>
          <div className="selection-stats">
            <span title={L.maxPop}><Users size={15} />{city.pop}/{getSettlementMaxPop(state, city)}</span>
            <span title={L.hp}><Heart size={14} fill="#d35542" stroke="#873621" />{city.hp}/{city.maxHp}</span>
            {canPack && <span>{L.richness}: {state.tiles[hexKey(city.q, city.r)].richness}%</span>}
          </div>
        </div>
        {unitHere && (() => {
          const uHereName = getLocalizedUnitInfo(lang, player.presetId, unitHere.type).name;
          return (
            <button type="button" className="cel-btn order-square" title={uHereName} onClick={() => actions.onSelectUnitOnTile(unitHere.id)}>
              <Miniature art={`unit-${unitHere.type}`} label={uHereName} className="size-8" />
            </button>
          );
        })()}
        <button type="button" className="dismiss-button" onClick={actions.onClearSelection} aria-label={L.close}><X size={18} /></button>
      </header>

      <div className="city-tools flex items-center flex-wrap justify-between gap-2">
        <div className="selection-stats">
          <span title={L.food}><FoodIcon />+{yields.food}</span>
          <span title={L.prod}><ProdIcon />+{yields.prod}</span>
          <span title={L.lore}><LoreIcon />+{yields.lore}</span>
          {yields.gold > 0 && <span title={L.gold}><GoldIcon />+{yields.gold}</span>}
        </div>
        {canPack && (
          <button type="button" onClick={() => actions.onPackCamp(city.id)} title={L.packedCampInfo} className="cel-btn rounded-xl px-3 py-1.5 text-xs">
            <TentTree size={15} /> {L.actPackCamp}
          </button>
        )}
        {canStrike && (
          <button type="button" onClick={() => actions.onCityStrike(city.id)} className="cel-btn cel-btn-crimson rounded-xl px-3 py-1.5 text-xs">
            <Crosshair size={15} /> {L.actCityStrike}
          </button>
        )}
      </div>

      <div className="project-status">
        {current ? (
          <>
            <Miniature art={current.kind === 'building' ? `building-${current.id as BuildingId}` : `unit-${current.id as UnitType}`} className="size-9" />
            <div className="grow min-w-0">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-[#7a5a30] leading-none mb-0.5">{L.producing}</div>
              <div className="truncate font-bold text-[#2f1f10] text-[12.5px] leading-tight">{currentName}</div>
              <div className="production-track"><i style={{ width: `${(100 * current.progress) / Math.max(1, current.cost)}%` }} /></div>
            </div>
            <span className="inline-flex items-center gap-1 shrink-0"><Hourglass size={14} />{turns(current.cost - current.progress, currentIsWonder)}{L.turnShort}</span>
            <button
              type="button"
              className="queue-icon-btn"
              onClick={() => actions.onRemoveQueued(city.id, -1)}
              aria-label={L.removeFromQueue}
              title={L.removeFromQueue}
            >
              <X size={13} />
            </button>
            <button
              type="button"
              className="cel-btn cel-btn-emerald confirm-close-btn"
              onClick={actions.onConfirmProduction}
              title={L.confirmClose}
            >
              <Check size={14} />
              <span>{L.confirmClose}</span>
            </button>
          </>
        ) : L.chooseProduction}
      </div>

      {queue.length > 0 && (
        <div className="queue-strip" aria-label={L.productionQueue}>
          <div className="queue-strip-head">
            <span>{L.productionQueue} ({queue.length}/{MAX_PRODUCTION_QUEUE})</span>
          </div>
          <div className="queue-items cel-scroll">
            {queue.map((qItem, idx) => {
              const qName = qItem.kind === 'building'
                ? getLocalizedBuildingInfo(lang, player.presetId, qItem.id as BuildingId).name
                : getLocalizedUnitInfo(lang, player.presetId, qItem.id as UnitType).name;
              const qWonder = qItem.kind === 'building' && !!getEffectiveBuildingDef(player.presetId, qItem.id as BuildingId).isWonder;
              const qTurns = turns(qItem.cost - qItem.progress, qWonder);
              return (
                <div key={`${qItem.kind}-${qItem.id}-${idx}`} className="queue-row">
                  <span className="queue-pos">#{idx + 2}</span>
                  <Miniature art={qItem.kind === 'building' ? `building-${qItem.id as BuildingId}` : `unit-${qItem.id as UnitType}`} className="size-6" />
                  <span className="queue-row-name">{qName}</span>
                  <span className="queue-row-turns">{qTurns}{L.turnShort}</span>
                  <div className="queue-row-actions">
                    <button
                      type="button"
                      className="queue-icon-btn"
                      disabled={idx === 0}
                      onClick={() => actions.onMoveQueued(city.id, idx, -1)}
                      aria-label={L.moveUp}
                      title={L.moveUp}
                    >
                      <ChevronUp size={13} />
                    </button>
                    <button
                      type="button"
                      className="queue-icon-btn"
                      disabled={idx === queue.length - 1}
                      onClick={() => actions.onMoveQueued(city.id, idx, 1)}
                      aria-label={L.moveDown}
                      title={L.moveDown}
                    >
                      <ChevronDown size={13} />
                    </button>
                    <button
                      type="button"
                      className="queue-icon-btn"
                      onClick={() => actions.onRemoveQueued(city.id, idx)}
                      aria-label={L.removeFromQueue}
                      title={L.removeFromQueue}
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="production-tabs">
        <button type="button" aria-pressed={kind === 'building'} onClick={() => setKind('building')}>{L.buildingsTab}</button>
        <button type="button" aria-pressed={kind === 'unit'} onClick={() => setKind('unit')}>{L.unitsTab}</button>
      </div>
      <div key={kind} className="production-list cel-scroll">
        {list.map((item) => {
          const id = item.id;
          const def = item.kind === 'unit'
            ? getEffectiveUnitDef(player.presetId, item.id)
            : getEffectiveBuildingDef(player.presetId, item.id);
          const price = getGoldPrice(player, def.goldCost);
          const uInfo = item.kind === 'unit' ? getLocalizedUnitInfo(lang, player.presetId, item.id) : null;
          const bInfo = item.kind === 'building' ? getLocalizedBuildingInfo(lang, player.presetId, item.id) : null;
          const label = uInfo ? uInfo.name : bInfo!.name;
          const description = uInfo ? uInfo.role : bInfo!.desc;
          const isUnique = uInfo ? uInfo.isTribeUnique : bInfo!.isTribeUnique;
          const block = item.kind === 'unit'
            ? getUnitTrainBlockReason(state, 'player', item.id)
            : getBuildingBlockReason(state, city, item.id);
          const selected = current?.kind === item.kind && current?.id === id;
          const queuedCopies = queue.filter((q) => q.kind === item.kind && q.id === id).length;
          const wonder = item.kind === 'building' && !!BUILDINGS[item.id].isWonder;
          const lockText = block === 'era' ? `${L.requiresEra}: ${L.eras[def.era].name}`
            : block === 'spark' && def.requiredSpark ? `${L.requiresSpark}: ${L.sparks[def.requiredSpark].name}`
            : block === 'cap' ? L.capReached : block === 'trade' ? L.noValidTradeTarget
            : block === 'wonder' ? L.wonderClaimed : null;
          const n = turns(def.cost - (selected ? current.progress : 0), wonder);
          const choose = () => actions.onSetProduction(city.id, kind, id);

          const buildingAlreadyQueued = item.kind === 'building' && (selected || queuedCopies > 0);
          const wonderQueuedElsewhere = wonder && state.settlements.some(
            (other) => other.ownerId === 'player' && (
              (other.producing?.kind === 'building' && other.producing.id === item.id) ||
              (other.productionQueue ?? []).some((q) => q.kind === 'building' && q.id === item.id)
            )
          );
          const pioneerBlocked = item.kind === 'unit' && item.id === 'pioneer' && pioneerCapReached;
          const queueDisabled =
            !!block ||
            (Boolean(current) && queue.length >= MAX_PRODUCTION_QUEUE) ||
            buildingAlreadyQueued ||
            wonderQueuedElsewhere ||
            pioneerBlocked;

          return (
            <div
              key={id}
              className="production-option"
              data-active={selected}
              data-wonder={wonder}
              data-tip-title={label}
              data-tip-body={lockText ? `${description} (${lockText})` : description}
              data-tip-flavor={item.kind === 'unit' ? F.units[item.id] : F.buildings[item.id]}
            >
              <button type="button" className="project-name" onClick={choose} disabled={!!block}>
                <Miniature art={item.kind === 'unit' ? `unit-${item.id}` : `building-${item.id}`} className="project-art" />
                <span>
                  <span className="project-title-line">
                    <strong>{label}</strong>
                    {isUnique && <span className="tribe-unique-badge">{L.tribeUniqueBadge}</span>}
                    {queuedCopies > 0 && <span className="queued-pill">{L.queuedBadge}{queuedCopies > 1 ? ` ×${queuedCopies}` : ''}</span>}
                  </span>
                  <small>{lockText ?? description}</small>
                </span>
              </button>
              {block === 'built' ? (
                <span className="project-built"><Check size={15} />{L.built}</span>
              ) : block ? <Lock size={16} className="shrink-0 text-stone-500 mx-2" /> : (
                <div className="project-prices">
                  {price && (
                    <button
                      type="button"
                      className="cel-btn"
                      onClick={() => actions.onBuyWithGold(city.id, kind, id)}
                      disabled={player.gold < price}
                      data-tip-title={`${L.buyWithGold}: ${label}`}
                      data-tip-body={price !== def.goldCost ? L.sparks.coinage.effect : L.gold}
                      aria-label={`${L.buyWithGold}: ${label}, ${price}`}
                    >
                      <GoldIcon />{price}
                    </button>
                  )}
                  <button
                    type="button"
                    className="cel-btn project-add-queue"
                    disabled={queueDisabled}
                    onClick={() => actions.onEnqueueProduction(city.id, kind, id)}
                    aria-label={`${L.addToQueue}: ${label}`}
                    title={`${L.addToQueue}: ${label}`}
                  >
                    <Plus size={14} />
                  </button>
                  <button type="button" className="cel-btn cel-btn-gold" aria-label={`${label}: ${n}${L.turnShort}`} onClick={choose}>
                    <Hourglass size={13} />{n}{L.turnShort}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
