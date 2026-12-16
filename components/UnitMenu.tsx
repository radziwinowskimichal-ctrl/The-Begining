'use client';

import {
  ArrowRight, Compass, Crosshair, Eye, Flag, Footprints, Hammer, Heart, Leaf,
  MapPin, Route, Shield, SkipForward, Square, Swords, Tent, X,
} from 'lucide-react';
import type { GameState, Language, Unit } from '@/lib/game/types';
import type { OrderView } from '@/lib/game/hex';
import { hexKey } from '@/lib/game/hex';
import { getEffectiveUnitDef } from '@/lib/game/data';
import { getUnitVision } from '@/lib/game/mapGen';
import {
  canForageTile, canFoundAt, findTradePartnerPair, getAllowedImprovement,
  getImprovementYieldDelta, getTileImprovementChoice, getTileYields,
  getUnitCombatStrength,
} from '@/lib/game/engine';
import { fmt, getLocalizedUnitInfo, LOCALES } from '@/lib/game/i18n';
import { FLAVOR } from '@/lib/game/flavor';
import { FoodIcon, GoldIcon, LoreIcon, ProdIcon } from './Icons';
import { Miniature } from './Miniature';

export type UnitAction = 'move' | 'attack' | 'special' | 'fortify' | 'explore' | 'skip' | 'stop' | 'cancel';

interface UnitMenuProps {
  state: GameState;
  unit: Unit;
  lang: Language;
  orders: OrderView;
  popup: { x: number; y: number } | null;
  onAction: (action: UnitAction) => void;
  onFocusUnit: () => void;
  onSelectCity: (cityId: string) => void;
  onClose: () => void;
}

interface SpecialActionDescriptor {
  icon: typeof Leaf;
  label: string;
  disabled: boolean;
  tipTitle?: string;
  tipBody?: string;
  tipFlavor?: string;
}

function specialAction(state: GameState, unit: Unit, lang: Language): SpecialActionDescriptor | null {
  const L = LOCALES[lang];
  const F = FLAVOR[lang];
  const owner = state.factions[unit.ownerId];
  const def = getEffectiveUnitDef(owner?.presetId, unit.type);

  if (def.canForage) {
    return { icon: Leaf, label: L.actForage, disabled: !canForageTile(state, unit) };
  }
  if (def.canFound) {
    return { icon: Tent, label: unit.type === 'migrant' ? L.actFoundCamp : L.actFoundCity, disabled: !canFoundAt(state, unit).ok };
  }
  if (def.canImprove) {
    const tile = state.tiles[hexKey(unit.q, unit.r)];
    const allowed = getAllowedImprovement(state, unit);
    const tileImp = allowed ?? getTileImprovementChoice(tile);
    const impName = tileImp ? L.improvements[tileImp] : L.actImprove;

    if (tile && tileImp) {
      const delta = getImprovementYieldDelta(tile, tileImp, owner);
      const yieldParts: string[] = [];
      if (delta.food > 0) yieldParts.push(`+${delta.food} ${L.food}`);
      if (delta.prod > 0) yieldParts.push(`+${delta.prod} ${L.prod}`);
      if (delta.lore > 0) yieldParts.push(`+${delta.lore} ${L.lore}`);
      if (delta.gold > 0) yieldParts.push(`+${delta.gold} ${L.gold}`);
      const yieldSummary = yieldParts.length > 0 ? yieldParts.join(' • ') : '+0';

      let disableReason: string | null = null;
      if (!allowed) {
        if (tile.improvement) disableReason = L.tileAlreadyImproved;
        else if (unit.ownerId && tile.ownerId && tile.ownerId !== unit.ownerId) disableReason = L.enemyTerritoryBlocked;
        else if (unit.charges <= 0 || unit.moves <= 0) disableReason = L.noMovesOrCharges;
        else disableReason = L.cantImproveHere;
      }

      const extras: string[] = [];
      if (!tile.ownerId && allowed) extras.push(L.willClaimTile);
      if (disableReason) extras.push(disableReason);

      return {
        icon: Hammer,
        label: impName,
        disabled: !allowed,
        tipTitle: `${impName} (${yieldSummary})`,
        tipBody: `${L.artYieldSummary} ${yieldSummary}${extras.length ? ` • ${extras.join(' • ')}` : ''}`,
        tipFlavor: F.improvements[tileImp],
      };
    }

    return {
      icon: Hammer,
      label: L.actImprove,
      disabled: true,
      tipTitle: L.actImprove,
      tipBody: L.cantImproveHere,
    };
  }
  if (def.canTrade) {
    return { icon: Route, label: L.actTradeRoute, disabled: !findTradePartnerPair(state, 'player', unit) };
  }
  return null;
}

export function UnitMenu({ state, unit, lang, orders, popup, onAction, onFocusUnit, onSelectCity, onClose }: UnitMenuProps) {
  const L = LOCALES[lang];
  const player = state.factions.player;
  const info = getLocalizedUnitInfo(lang, player.presetId, unit.type);
  const def = getEffectiveUnitDef(player.presetId, unit.type);
  const { mode, targets, path } = orders;
  const arrival = path?.[path.length - 1];
  const tile = state.tiles[hexKey(unit.q, unit.r)];
  const tileYields = getTileYields(tile, player);
  const F = FLAVOR[lang];
  const city = state.settlements.find((s) => s.q === unit.q && s.r === unit.r && s.ownerId === 'player');
  const special = specialAction(state, unit, lang);
  const canAttack = targets.attackableUnits.size + targets.attackableSettlements.size > 0;
  const isMoving = mode === 'move';
  const progress = arrival && path ? fmt(L.arriving, path.length, arrival.journey) : null;
  const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1280;

  return (
    <section
      className={`cel-panel selection-panel unit-orders animate-cel-slide ${popup ? 'at-pointer' : ''}`}
      style={popup ? {
        left: `clamp(14px, ${popup.x + 506 < viewportWidth ? popup.x + 44 : popup.x - 499}px, 100vw - 472px)`,
        top: `clamp(82px, ${popup.y - 55}px, 100dvh - 300px)`,
      } : undefined}
      aria-label={L.unitOrders}
    >
      <header className="selection-header">
        <button
          type="button"
          onClick={onFocusUnit}
          className="unit-portrait unit-portrait-btn"
          style={{ backgroundColor: player.accent }}
          aria-label={`${L.inspectUnit}: ${info.name}`}
          title={`${L.inspectUnit} • ${L.centerOnUnit}`}
          data-testid="unit-avatar-btn"
          data-tip-title={info.name}
          data-tip-body={`${info.role} • ${L.inspectUnit}`}
          data-tip-flavor={F.units[unit.type]}
        >
          <Miniature art={`unit-${unit.type}`} className="size-full" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 title={info.role}>{info.name}</h3>
            {info.isTribeUnique && <span className="tribe-unique-badge">{L.tribeUniqueBadge}</span>}
            {unit.level > 1 && (
              <span className="rounded-md bg-[#ffe7ae] border border-[#c39038] px-1.5 py-0.5 text-[10.5px] font-black text-[#74420a] tabular-nums">
                {L.level} {unit.level}
              </span>
            )}
            {unit.fortified && (
              <span className="rounded-md bg-[#d8eefc] border border-[#5c92b8] px-1.5 py-0.5 text-[10.5px] font-black text-[#174d73]">
                {L.fortified}
              </span>
            )}
          </div>
          <div className="selection-stats tabular-nums">
            <span title={L.hp}><Heart size={14} fill="#d35542" stroke="#873621" /> {unit.hp}/{unit.maxHp}</span>
            <span title={L.moves}><Footprints size={16} color="#367861" /> {unit.moves}/{unit.maxMoves}</span>
            {def.strength > 0 && (
              <span title={def.ranged ? L.ranged : L.strength}>
                {def.ranged ? <Crosshair size={15} /> : <Swords size={15} />}
                {Math.round(getUnitCombatStrength(state, unit, Boolean(def.ranged)))}
              </span>
            )}
            {def.canImprove && <span title={L.charges}><Hammer size={14} /> {unit.charges}</span>}
            {def.canForage && player.sparks.includes('tracking') && (
              <span data-tip-title={L.sparks.tracking.name} data-tip-body={L.sparks.tracking.effect}>
                <Eye size={15} /> {getUnitVision(state, unit)}
              </span>
            )}
          </div>
        </div>
        {city && !mode && (
          <button type="button" onClick={() => onSelectCity(city.id)} className="cel-btn order-square" title={city.name} aria-label={city.name}>
            <Tent size={18} />
          </button>
        )}
        <button type="button" onClick={onClose} className="dismiss-button" aria-label={L.close}><X size={18} /></button>
      </header>

      {mode ? (
        <div key="aim" className="order-instructions animate-cel-pop" data-mode={mode}>
          {isMoving ? <Footprints size={23} /> : <Crosshair size={23} />}
          <div className="flex-1">
            <strong>{isMoving ? L.actMove : L.actAttack}</strong>
            <p aria-live="polite">{isMoving ? progress ?? L.pickMove : L.pickAttack}</p>
          </div>
          <button type="button" className="cel-btn order-button" onClick={() => onAction('cancel')} title="Esc">{L.cancel}</button>
        </div>
      ) : unit.marchTo ? (
        <div key="journey" className="animate-cel-pop">
          <div className="march-status" role="status">
            <Flag size={16} fill="currentColor" />
            <strong>{L.marching}</strong>
            <span>{progress ?? L.noPath}</span>
          </div>
          <div className="order-list">
            <button type="button" className="cel-btn cel-btn-gold order-button grow" onClick={() => onAction('move')}>
              <Route size={17} /> {L.redirect}
            </button>
            <button type="button" className="cel-btn order-button grow" onClick={() => onAction('stop')} title={`${L.stopMarch} (X)`}>
              <Square size={13} fill="currentColor" /> {L.stopMarch}
            </button>
          </div>
        </div>
      ) : (
        <div className="order-list" role="group" aria-label={L.unitOrders}>
          <button type="button" className="cel-btn cel-btn-gold order-button grow" onClick={() => onAction('move')} title={`${L.actMove} (G)`} aria-keyshortcuts="G">
            <Footprints size={18} /> {L.actMove} <kbd aria-hidden="true">G</kbd>
          </button>
          {special && (
            <span
              className="inline-flex grow"
              data-tip-title={special.tipTitle}
              data-tip-body={special.tipBody}
              data-tip-flavor={special.tipFlavor}
            >
              <button
                type="button"
                className="cel-btn cel-btn-emerald order-button w-full"
                disabled={special.disabled}
                onClick={() => onAction('special')}
                title={special.tipTitle ? `${special.tipTitle} (1)` : `${special.label} (1)`}
              >
                <special.icon size={17} /> {special.label} <kbd aria-hidden="true">1</kbd>
              </button>
            </span>
          )}
          {canAttack && (
            <button type="button" className="cel-btn cel-btn-crimson order-button grow" onClick={() => onAction('attack')} title={`${L.actAttack} (R)`}>
              <Crosshair size={17} /> {L.actAttack}
            </button>
          )}
          <button
            type="button"
            className="cel-btn order-square"
            disabled={unit.moves <= 0}
            aria-label={L.actFortify}
            title={`${L.actFortify} (F)`}
            onClick={() => onAction('fortify')}
          >
            <Shield size={19} />
          </button>
          {!def.canFound && !def.canTrade && (
            <button
              type="button"
              className={`cel-btn order-square ${unit.autoExplore ? 'cel-btn-cobalt' : ''}`}
              aria-label={unit.autoExplore ? L.actStopAuto : L.actAutoExplore}
              aria-pressed={unit.autoExplore}
              title={`${unit.autoExplore ? L.actStopAuto : L.actAutoExplore} (E)`}
              onClick={() => onAction('explore')}
            >
              {unit.autoExplore ? <Square size={14} fill="currentColor" /> : <Compass size={20} />}
            </button>
          )}
          <button
            type="button"
            className="cel-btn order-square"
            disabled={unit.moves <= 0}
            aria-label={L.actSkip}
            title={`${L.actSkip} (4)`}
            onClick={() => onAction('skip')}
          >
            <SkipForward size={17} />
          </button>
        </div>
      )}
      <footer className="unit-ground">
        <span className="inline-flex items-center gap-1.5">
          <MapPin size={14} />{L.terrains[tile.terrain]}{tile.resource && ` / ${L.resources[tile.resource]}`}
        </span>
        <span className="inline-flex items-center gap-2 font-black">
          {tileYields.food > 0 && <span className="inline-flex items-center gap-0.5 text-[#276b33]"><FoodIcon className="size-3.5" />{tileYields.food}</span>}
          {tileYields.prod > 0 && <span className="inline-flex items-center gap-0.5 text-[#965214]"><ProdIcon className="size-3.5" />{tileYields.prod}</span>}
          {tileYields.lore > 0 && <span className="inline-flex items-center gap-0.5 text-[#24639c]"><LoreIcon className="size-3.5" />{tileYields.lore}</span>}
          {tileYields.gold > 0 && <span className="inline-flex items-center gap-0.5 text-[#9e6b09]"><GoldIcon className="size-3.5" />{tileYields.gold}</span>}
        </span>
        {player.era === 0 ? (
          <span>{L.richness}: {Math.round(tile.richness)}%</span>
        ) : unit.marchTo && !mode && (
          <span className="inline-flex items-center gap-1"><ArrowRight size={13} />{L.terrains[state.tiles[unit.marchTo].terrain]}</span>
        )}
      </footer>
    </section>
  );
}
