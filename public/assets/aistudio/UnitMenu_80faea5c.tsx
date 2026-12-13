import {
  ArrowRight, Compass, Crosshair, Eye, Flag, Footprints, Hammer, Heart, Leaf,
  MapPin, Route, Shield, SkipForward, Square, Swords, Tent, X,
} from 'lucide-react';
import type { GameState, Language, Unit } from '../game/types';
import type { OrderView } from '../game/hex';
import { hexKey } from '../game/hex';
import { UNITS } from '../game/data';
import { getUnitVision } from '../game/mapGen';
import {
  canForageTile, canFoundAt, findTradePartnerPair, getAllowedImprovement, getTileYields, getUnitCombatStrength,
} from '../game/engine';
import { fmt, LOCALES } from '../game/i18n';
import { FLAVOR } from '../game/flavor';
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
  onSelectCity: (cityId: string) => void;
  onClose: () => void;
}

function specialAction(state: GameState, unit: Unit, lang: Language) {
  const L = LOCALES[lang];
  const def = UNITS[unit.type];
  if (def.canForage) {
    return { icon: Leaf, label: L.actForage, disabled: !canForageTile(state, unit) };
  }
  if (def.canFound) {
    return { icon: Tent, label: unit.type === 'migrant' ? L.actFoundCamp : L.actFoundCity, disabled: !canFoundAt(state, unit).ok };
  }
  if (def.canImprove) {
    const imp = getAllowedImprovement(state, unit);
    return { icon: Hammer, label: imp ? L.improvements[imp] : L.actImprove, disabled: !imp };
  }
  if (def.canTrade) {
    return { icon: Route, label: L.actTradeRoute, disabled: !findTradePartnerPair(state, 'player', unit) };
  }
  return null;
}

export function UnitMenu({ state, unit, lang, orders, popup, onAction, onSelectCity, onClose }: UnitMenuProps) {
  const L = LOCALES[lang];
  const info = L.units[unit.type];
  const def = UNITS[unit.type];
  const { mode, targets, path } = orders;
  const arrival = path?.[path.length - 1];
  const tile = state.tiles[hexKey(unit.q, unit.r)];
  const tileYields = getTileYields(tile, state.factions.player);
  const F = FLAVOR[lang];
  const city = state.settlements.find((s) => s.q === unit.q && s.r === unit.r && s.ownerId === 'player');
  const special = specialAction(state, unit, lang);
  const canAttack = targets.attackableUnits.size + targets.attackableSettlements.size > 0;
  const isMoving = mode === 'move';
  const progress = arrival && path ? fmt(L.arriving, path.length, arrival.journey) : null;

  return (
    <section className={`cel-panel selection-panel unit-orders animate-cel-slide ${popup ? 'at-pointer' : ''}`}
      style={popup ? {
        left: `clamp(12px, ${popup.x + 506 < window.innerWidth ? popup.x + 44 : popup.x - 499}px, 100vw - 467px)`,
        top: `clamp(80px, ${popup.y - 55}px, 100dvh - 280px)`,
      } : undefined}
      aria-label={L.unitOrders}>
      <header className="selection-header">
        <div
          className="unit-portrait cursor-help"
          style={{ backgroundColor: state.factions.player.accent }}
          data-tip-title={info.name}
          data-tip-body={info.role}
          data-tip-flavor={F.units[unit.type]}
        >
          <Miniature art={`unit-${unit.type}`} className="size-full" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2">
            <h3 title={info.role}>{info.name}</h3>
            {unit.level > 1 && <span className="text-xs font-black text-amber-800">{L.level} {unit.level}</span>}
            {unit.fortified && <span className="text-xs font-black text-sky-800">{L.fortified}</span>}
          </div>
          <div className="selection-stats">
            <span title={L.hp}><Heart size={14} fill="#d35542" stroke="#873621" /> {unit.hp}/{unit.maxHp}</span>
            <span title={L.moves}><Footprints size={16} color="#367861" /> {unit.moves}/{unit.maxMoves}</span>
            {def.strength > 0 && (
              <span title={def.ranged ? L.ranged : L.strength}>
                {def.ranged ? <Crosshair size={15} /> : <Swords size={15} />}
                {Math.round(getUnitCombatStrength(state, unit, Boolean(def.ranged)))}
              </span>
            )}
            {def.canImprove && <span title={L.charges}><Hammer size={14} /> {unit.charges}</span>}
            {def.canForage && state.factions.player.sparks.includes('tracking') && (
              <span data-tip-title={L.sparks.tracking.name} data-tip-body={L.sparks.tracking.effect}>
                <Eye size={15} /> {getUnitVision(state, unit)}
              </span>
            )}
          </div>
        </div>
        {city && !mode && (
          <button onClick={() => onSelectCity(city.id)} className="cel-btn order-square" title={city.name} aria-label={city.name}>
            <Tent size={18} />
          </button>
        )}
        <button onClick={onClose} className="dismiss-button" aria-label={L.close}><X size={18} /></button>
      </header>

      {mode ? (
        <div key="aim" className="order-instructions animate-cel-pop" data-mode={mode}>
          {isMoving ? <Footprints size={23} /> : <Crosshair size={23} />}
          <div className="flex-1">
            <strong>{isMoving ? L.actMove : L.actAttack}</strong>
            <p aria-live="polite">{isMoving ? progress ?? L.pickMove : L.pickAttack}</p>
          </div>
          <button className="cel-btn order-button" onClick={() => onAction('cancel')} title="Esc">{L.cancel}</button>
        </div>
      ) : unit.marchTo ? (
        <div key="journey" className="animate-cel-pop">
          <div className="march-status" role="status">
            <Flag size={16} fill="currentColor" />
            <strong>{L.marching}</strong>
            <span>{progress ?? L.noPath}</span>
          </div>
          <div className="order-list">
            <button className="cel-btn cel-btn-gold order-button grow" onClick={() => onAction('move')}>
              <Route size={17} /> {L.redirect}
            </button>
            <button className="cel-btn order-button grow" onClick={() => onAction('stop')} title={`${L.stopMarch} (X)`}>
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
            <button className="cel-btn cel-btn-emerald order-button grow" disabled={special.disabled}
              onClick={() => onAction('special')} title={`${special.label} (1)`}>
              <special.icon size={17} /> {special.label} <kbd aria-hidden="true">1</kbd>
            </button>
          )}
          {canAttack && (
            <button className="cel-btn cel-btn-crimson order-button grow" onClick={() => onAction('attack')} title={`${L.actAttack} (R)`}>
              <Crosshair size={17} /> {L.actAttack}
            </button>
          )}
          <button className="cel-btn order-square" disabled={unit.moves <= 0} aria-label={L.actFortify}
            title={`${L.actFortify} (F)`} onClick={() => onAction('fortify')}>
            <Shield size={19} />
          </button>
          {!def.canFound && !def.canTrade && (
            <button className={`cel-btn order-square ${unit.autoExplore ? 'cel-btn-cobalt' : ''}`}
              aria-label={unit.autoExplore ? L.actStopAuto : L.actAutoExplore}
              aria-pressed={unit.autoExplore} title={`${unit.autoExplore ? L.actStopAuto : L.actAutoExplore} (E)`}
              onClick={() => onAction('explore')}>
              {unit.autoExplore ? <Square size={14} fill="currentColor" /> : <Compass size={20} />}
            </button>
          )}
          <button className="cel-btn order-square" disabled={unit.moves <= 0} aria-label={L.actSkip}
            title={`${L.actSkip} (4)`} onClick={() => onAction('skip')}>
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
        {state.factions.player.era === 0 ? (
          <span>{L.richness}: {Math.round(tile.richness)}%</span>
        ) : unit.marchTo && !mode && (
          <span className="inline-flex items-center gap-1"><ArrowRight size={13} />{L.terrains[state.tiles[unit.marchTo].terrain]}</span>
        )}
      </footer>
    </section>
  );
}