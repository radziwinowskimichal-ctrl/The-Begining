import { useState } from 'react';
import { Check, Crosshair, Heart, Hourglass, Lock, TentTree, Users, X } from 'lucide-react';
import type { BuildingId, GameState, Language, Settlement, UnitType } from '../game/types';
import { BUILDINGS, BUILDING_ORDER, ERAS, TRAINABLE_UNITS, UNITS } from '../game/data';
import { getBuildingBlockReason, getGoldPrice, getSettlementMaxPop, getSettlementYields, getUnitTrainBlockReason } from '../game/engine';
import { hexDist, hexKey, isHostileTo } from '../game/hex';
import { LOCALES } from '../game/i18n';
import { FLAVOR } from '../game/flavor';
import { settlementArt } from '../game/art';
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
  const list: Project[] = kind === 'unit'
    ? TRAINABLE_UNITS.filter((id) => UNITS[id].era <= player.era + 1 && getUnitTrainBlockReason(state, 'player', id) !== 'obsolete')
      .map((id) => ({ kind: 'unit', id }))
    : BUILDING_ORDER.filter((id) => BUILDINGS[id].era <= player.era + 1)
      .sort((a,b) => Number(city.buildings.includes(a)) - Number(city.buildings.includes(b)))
      .map((id) => ({ kind: 'building', id }));

  function turns(cost: number, wonder: boolean) {
    const rate = wonder && player.sparks.includes('architecture') ? Math.ceil(yields.prod * 1.15) : yields.prod;
    return Math.max(1, Math.ceil(cost / Math.max(1, rate)));
  }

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
            <span title={L.maxPop}><Users size={15}/>{city.pop}/{getSettlementMaxPop(state, city)}</span>
            <span title={L.hp}><Heart size={14} fill="#d35542" stroke="#873621" />{city.hp}/{city.maxHp}</span>
            {canPack && <span>{L.richness}: {state.tiles[hexKey(city.q, city.r)].richness}%</span>}
          </div>
        </div>
        {unitHere && (
          <button className="cel-btn order-square" title={L.units[unitHere.type].name} onClick={() => actions.onSelectUnitOnTile(unitHere.id)}>
            <Miniature art={`unit-${unitHere.type}`} label={L.units[unitHere.type].name} className="size-8" />
          </button>
        )}
        <button className="dismiss-button" onClick={actions.onClearSelection} aria-label={L.close}><X size={18} /></button>
      </header>

      <div className="city-tools flex items-center flex-wrap justify-between gap-2">
        <div className="selection-stats">
          <span title={L.food}><FoodIcon />+{yields.food}</span>
          <span title={L.prod}><ProdIcon />+{yields.prod}</span>
          <span title={L.lore}><LoreIcon />+{yields.lore}</span>
          {yields.gold > 0 && <span title={L.gold}><GoldIcon />+{yields.gold}</span>}
        </div>
        {canPack && (
          <button onClick={() => actions.onPackCamp(city.id)} title={L.packedCampInfo} className="cel-btn rounded-xl px-3 py-1.5 text-xs">
            <TentTree size={15} /> {L.actPackCamp}
          </button>
        )}
        {canStrike && (
          <button onClick={() => actions.onCityStrike(city.id)} className="cel-btn cel-btn-crimson rounded-xl px-3 py-1.5 text-xs">
            <Crosshair size={15} /> {L.actCityStrike}
          </button>
        )}
      </div>

      <div className="project-status">
        {current ? (
          <>
            <Miniature art={current.kind === 'building' ? `building-${current.id as BuildingId}` : `unit-${current.id as UnitType}`} className="size-9" />
            <div className="grow min-w-0">
              <div>{L.producing}: <strong>{current.kind === 'building' ? L.buildings[current.id as BuildingId].name : L.units[current.id as UnitType].name}</strong></div>
              <div className="production-track"><i style={{ width: `${100 * current.progress / current.cost}%` }} /></div>
            </div>
            <span className="inline-flex items-center gap-1"><Hourglass size={14} />{turns(current.cost - current.progress, !!BUILDINGS[current.id as BuildingId]?.isWonder)}{L.turnShort}</span>
          </>
        ) : L.chooseProduction}
      </div>
      <div className="production-tabs">
        <button aria-pressed={kind === 'building'} onClick={() => setKind('building')}>{L.buildingsTab}</button>
        <button aria-pressed={kind === 'unit'} onClick={() => setKind('unit')}>{L.unitsTab}</button>
      </div>
      <div key={kind} className="production-list cel-scroll">
        {list.map((item) => {
          const id = item.id;
          const def = item.kind === 'unit' ? UNITS[item.id] : BUILDINGS[item.id];
          const price = getGoldPrice(player, def.goldCost);
          const label = item.kind === 'unit' ? L.units[item.id].name : L.buildings[item.id].name;
          const description = item.kind === 'unit' ? L.units[item.id].role : L.buildings[item.id].desc;
          const block = item.kind === 'unit' ? getUnitTrainBlockReason(state, 'player', item.id) : getBuildingBlockReason(state, city, item.id);
          const selected = current?.id === id;
          const wonder = item.kind === 'building' && !!BUILDINGS[item.id].isWonder;
          const lockText = block === 'era' ? `${L.requiresEra}: ${L.eras[def.era].name}`
            : block === 'spark' && def.requiredSpark ? `${L.requiresSpark}: ${L.sparks[def.requiredSpark].name}`
            : block === 'cap' ? L.capReached : block === 'trade' ? L.noValidTradeTarget
            : block === 'wonder' ? L.wonderClaimed : null;
          const n = turns(def.cost - (selected ? current.progress : 0), wonder);
          const choose = () => actions.onSetProduction(city.id, kind, id);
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
              <button className="project-name" onClick={choose} disabled={!!block}>
                <Miniature art={item.kind === 'unit' ? `unit-${item.id}` : `building-${item.id}`} className="project-art" />
                <span>
                  <strong>{label}</strong>
                  <small>{lockText ?? description}</small>
                </span>
              </button>
              {block === 'built' ? (
                <span className="project-built"><Check size={15} />{L.built}</span>
              ) : block ? <Lock size={16} className="shrink-0 text-stone-500 mx-2" /> : (
                <div className="project-prices">
                  {price && (
                    <button className="cel-btn" onClick={() => actions.onBuyWithGold(city.id, kind, id)} disabled={player.gold < price}
                      data-tip-title={`${L.buyWithGold}: ${label}`} data-tip-body={price !== def.goldCost ? L.sparks.coinage.effect : L.gold}
                      aria-label={`${L.buyWithGold}: ${label}, ${price}`}>
                      <GoldIcon />{price}
                    </button>
                  )}
                  <button className="cel-btn cel-btn-gold" aria-label={`${label}: ${n}${L.turnShort}`} onClick={choose}>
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