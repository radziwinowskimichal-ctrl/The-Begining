'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Building2,
  Compass,
  Crosshair,
  Footprints,
  Hammer,
  Heart,
  MapPin,
  Shield,
  Sparkles,
  Swords,
  Users,
  Waves,
} from 'lucide-react';
import type { BuildingId, GameState, Language, Tile } from '@/lib/game/types';
import { getEffectiveBuildingDef, getEffectiveUnitDef, MAX_HEX_BUILDINGS } from '@/lib/game/data';
import {
  canPlaceBuildingOnTile,
  getBuildingPlacementBonusDetails,
  getNextBorderExpansionPreview,
  getPlannedBuildingsOnTile,
  getSettlementMaxPop,
  getSettlementYields,
  getTileDefensePct,
  getTileYields,
  getUnitCombatStrength,
  getWorkedTileKeys,
} from '@/lib/game/engine';
import { isPassableLand, tileMoveCost } from '@/lib/game/hex';
import { fmt, getLocalizedBuildingInfo, getLocalizedTribeName, getLocalizedUnitInfo, LOCALES } from '@/lib/game/i18n';
import { FLAVOR } from '@/lib/game/flavor';
import { settlementArt } from '@/lib/game/art';
import { FoodIcon, GoldIcon, LoreIcon, ProdIcon } from './Icons';
import { Miniature } from './Miniature';
import './HoverTooltip.css';

interface UiTip {
  title: string;
  body?: string;
  flavor?: string;
}

interface HoverTooltipProps {
  state: GameState | null;
  tileKey: string | null;
  lang: Language;
  revision: number;
  allowMapTip: boolean;
  placingCityId?: string | null;
  placingBuildingId?: BuildingId | null;
  placingMode?: 'set' | 'queue' | 'buy' | null;
}

function positionBox(el: HTMLElement | null, x: number, y: number, anchor: HTMLElement | null) {
  if (!el) return;
  const pad = 12;
  const offsetX = 28;
  const offsetY = 14;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const rect = el.getBoundingClientRect();
  let left = x + offsetX;
  let top = y - offsetY;
  if (left + rect.width + pad > vw) left = x - rect.width - offsetX;
  if (top + rect.height + pad > vh) top = vh - rect.height - pad;
  if (top < pad) top = y + 20;
  const row = anchor?.closest('.tech-entry, .building-entry')?.getBoundingClientRect();
  if (row) {
    top = row.bottom + rect.height + pad + 5 < vh ? row.bottom + 5 : row.top - rect.height - 5;
    left = x - rect.width / 2;
  }
  left = Math.max(pad, Math.min(vw - rect.width - pad, left));
  top = Math.max(pad, Math.min(vh - rect.height - pad, top));
  el.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0)`;
}

export function wrapQuote(text: string, lang: Language): string {
  if (lang === 'en') return `“${text}”`;
  if (lang === 'de') return `„${text}“`;
  return `„${text}”`;
}

export function pickTileQuip(tile: Tile, state: GameState, lang: Language): string {
  const F = FLAVOR[lang];
  const era = state.factions.player.era;
  if (tile.resource) return F.resources[tile.resource];
  if (tile.improvement) return F.improvements[tile.improvement];
  if (era === 0 && isPassableLand(tile) && tile.richness < 45) return F.features.depleted;
  if (tile.hasRoad) return tile.roadTier >= 2 ? F.features.roadStone : F.features.roadTrail;
  if (tile.hasRiver && isPassableLand(tile)) return F.features.river;
  return F.terrains[tile.terrain][era];
}

export function HoverTooltip({
  state,
  tileKey,
  lang,
  revision,
  allowMapTip,
  placingCityId,
  placingBuildingId,
  placingMode,
}: HoverTooltipProps) {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const pointerRef = useRef({ x: -999, y: -999 });
  const [uiTip, setUiTip] = useState<UiTip | null>(null);
  const [visibleTileKey, setVisibleTileKey] = useState<string | null>(null);
  const visibleTileRef = useRef<string | null>(null);
  const activeUiElRef = useRef<HTMLElement | null>(null);
  const openTimerRef = useRef<number | null>(null);

  useLayoutEffect(() => {
    visibleTileRef.current = visibleTileKey;
  }, [visibleTileKey]);

  // Brief settle delay before opening a map tooltip from rest; instant while sliding across hexes.
  useEffect(() => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (!allowMapTip || !tileKey) {
      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = null;
        setVisibleTileKey(null);
      }, 0);
      return () => {
        if (openTimerRef.current !== null) {
          window.clearTimeout(openTimerRef.current);
          openTimerRef.current = null;
        }
      };
    }
    const isFog = state?.tiles[tileKey]?.vis === 0;
    const delay = visibleTileRef.current ? 0 : isFog ? 340 : 160;
    openTimerRef.current = window.setTimeout(() => {
      openTimerRef.current = null;
      setVisibleTileKey(tileKey);
    }, delay);
    return () => {
      if (openTimerRef.current !== null) {
        window.clearTimeout(openTimerRef.current);
        openTimerRef.current = null;
      }
    };
  }, [tileKey, allowMapTip, state]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      if (!activeUiElRef.current && e.buttons === 0) {
        const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-tip-title]');
        const title = target?.dataset.tipTitle ?? '';
        if (target && title) {
          activeUiElRef.current = target;
          setUiTip({
            title,
            body: target.dataset.tipBody,
            flavor: target.dataset.tipFlavor,
          });
          return;
        }
      }
      positionBox(boxRef.current, e.clientX, e.clientY, activeUiElRef.current);
    };

    const clearUiTip = () => {
      activeUiElRef.current = null;
      setUiTip(null);
    };

    const showUiTip = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-tip-title]');
      const touch = e.pointerType !== 'mouse';
      if (touch && (e.type !== 'pointerup' || !target?.closest('.codex-pages, .codex-body'))) return;
      if (!touch && e.type !== 'pointerover') return;
      if (target === activeUiElRef.current) {
        if (touch) clearUiTip();
        return;
      }
      activeUiElRef.current = target ?? null;
      if (!target) {
        setUiTip(null);
        return;
      }
      const title = target.dataset.tipTitle ?? '';
      if (!title) {
        setUiTip(null);
        return;
      }
      pointerRef.current.x = e.clientX;
      pointerRef.current.y = e.clientY;
      setUiTip({
        title,
        body: target.dataset.tipBody,
        flavor: target.dataset.tipFlavor,
      });
    };

    const onOut = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (!activeUiElRef.current) return;
      const rel = e.relatedTarget as Node | null;
      if (rel && activeUiElRef.current.contains(rel)) return;
      activeUiElRef.current = null;
      setUiTip(null);
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' || !activeUiElRef.current?.contains(e.target as Node)) clearUiTip();
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerover', showUiTip, { passive: true });
    document.addEventListener('pointerup', showUiTip, { passive: true });
    document.addEventListener('pointerout', onOut, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('scroll', clearUiTip, true);
    window.addEventListener('keydown', clearUiTip, { passive: true });
    window.addEventListener('blur', clearUiTip);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerover', showUiTip);
      document.removeEventListener('pointerup', showUiTip);
      document.removeEventListener('pointerout', onOut);
      window.removeEventListener('pointerdown', onDown);
      document.removeEventListener('scroll', clearUiTip, true);
      window.removeEventListener('keydown', clearUiTip);
      window.removeEventListener('blur', clearUiTip);
    };
  }, []);

  // Drop stale UI tooltip if its host element was unmounted (e.g. closing a modal)
  useEffect(() => {
    if (!uiTip) return;
    const rafId = window.requestAnimationFrame(() => {
      if (activeUiElRef.current && !activeUiElRef.current.isConnected) {
        activeUiElRef.current = null;
        setUiTip(null);
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [uiTip, revision]);

  const activeMapTileKey = allowMapTip && tileKey && visibleTileKey ? tileKey : null;

  useLayoutEffect(() => {
    positionBox(boxRef.current, pointerRef.current.x, pointerRef.current.y, activeUiElRef.current);
  }, [uiTip, activeMapTileKey, revision, lang]);

  if (uiTip) {
    return (
      <div ref={boxRef} className="hover-tooltip" role="tooltip">
        <div className="ht-title">{uiTip.title}</div>
        {uiTip.body && <div className="ht-body">{uiTip.body}</div>}
        {uiTip.flavor && <div className="ht-quote">{wrapQuote(uiTip.flavor, lang)}</div>}
      </div>
    );
  }

  if (!state || !activeMapTileKey) return null;
  const tile = state.tiles[activeMapTileKey];
  if (!tile) return null;

  const L = LOCALES[lang];
  const F = FLAVOR[lang];
  const player = state.factions.player;

  if (tile.vis === 0) {
    return (
      <div ref={boxRef} className="hover-tooltip ht-fog" role="tooltip">
        <div className="ht-head">
          <Compass size={15} className="text-[#8a6534] shrink-0" />
          <span className="ht-title">{L.fogTitle}</span>
        </div>
        <div className="ht-quote">{wrapQuote(F.features.fog[player.era], lang)}</div>
      </div>
    );
  }

  const unit = state.units.find(
    (u) => u.q === tile.q && u.r === tile.r && (u.ownerId === 'player' || tile.vis === 2)
  );
  const city = state.settlements.find((s) => s.q === tile.q && s.r === tile.r);
  const yields = getTileYields(tile, player);
  const hasYields = yields.food > 0 || yields.prod > 0 || yields.lore > 0 || yields.gold > 0;
  const passable = isPassableLand(tile);
  const defPct = getTileDefensePct(tile, false);
  const isWorked = !city && tile.ownerId === 'player' && getWorkedTileKeys(state, 'player').has(tile.key);
  const ownerFaction = tile.ownerId ? state.factions[tile.ownerId] : null;
  const ownerCity = tile.settlementId ? state.settlements.find((s) => s.id === tile.settlementId) ?? null : null;
  const nextBorderFor =
    !tile.ownerId && !city
      ? state.settlements
          .filter((s) => s.ownerId === 'player')
          .map((s) => ({ s, preview: getNextBorderExpansionPreview(state, s, lang) }))
          .find((entry) => entry.preview.tile?.key === tile.key && entry.preview.turnsLeft !== null) ?? null
      : null;
  const tileQuip = pickTileQuip(tile, state, lang);
  const tileBuildings = tile.buildings ?? [];
  const buildingHereCity = state.settlements.find(
    (s) => s.producing?.kind === 'building' && (s.producing.targetHexKey ?? `${s.q},${s.r}`) === tile.key
  );
  const constructingItem = buildingHereCity?.producing;
  const constructingName =
    constructingItem && buildingHereCity
      ? getLocalizedBuildingInfo(lang, state.factions[buildingHereCity.ownerId]?.presetId, constructingItem.id as BuildingId).name
      : '';
  const constructingTurns =
    constructingItem && buildingHereCity
      ? (() => {
          const cf = state.factions[buildingHereCity.ownerId];
          const sy = getSettlementYields(state, buildingHereCity);
          const isWonder = Boolean(getEffectiveBuildingDef(cf.presetId, constructingItem.id as BuildingId).isWonder);
          const rate = isWonder && cf.sparks.includes('architecture') ? Math.ceil(sy.prod * 1.15) : sy.prod;
          return Math.max(1, Math.ceil((constructingItem.cost - constructingItem.progress) / Math.max(1, rate)));
        })()
      : 0;

  const placingCity =
    placingCityId && placingBuildingId
      ? state.settlements.find((s) => s.id === placingCityId && s.ownerId === 'player') ?? null
      : null;

  const placementPreview =
    placingCity && placingBuildingId
      ? (() => {
          const bInfo = getLocalizedBuildingInfo(lang, player.presetId, placingBuildingId);
          const excludeProducing = placingMode !== 'queue';
          const belongs = tile.settlementId === placingCity.id && tile.ownerId === 'player' && passable;
          const eligible = belongs && canPlaceBuildingOnTile(state, placingCity, tile.key, excludeProducing);
          const occ = (tile.buildings?.length ?? 0) + getPlannedBuildingsOnTile(state, placingCity, tile.key, excludeProducing);
          const details = getBuildingPlacementBonusDetails(tile, placingBuildingId, lang);
          const bonusParts: string[] = [];
          if (details.bonus.food) bonusParts.push(`+${details.bonus.food} ${L.food}`);
          if (details.bonus.prod) bonusParts.push(`+${details.bonus.prod} ${L.prod}`);
          if (details.bonus.lore) bonusParts.push(`+${details.bonus.lore} ${L.lore}`);
          if (details.bonus.gold) bonusParts.push(`+${details.bonus.gold} ${L.gold}`);
          return {
            bName: bInfo.name,
            belongs,
            eligible,
            occ,
            bonusParts,
            reasons: details.reasons,
          };
        })()
      : null;

  return (
    <div ref={boxRef} className="hover-tooltip" role="tooltip">
      {placementPreview && (
        <div
          className={`ht-placement-card ${
            !placementPreview.eligible
              ? 'is-blocked'
              : placementPreview.bonusParts.length > 0
              ? ''
              : 'is-neutral'
          }`}
        >
          <div className="ht-placement-head">
            <Hammer size={12} className="shrink-0" />
            <span className="truncate">{placementPreview.bName}</span>
            {placementPreview.belongs && (
              <span className="ml-auto tabular-nums">{placementPreview.occ}/{MAX_HEX_BUILDINGS}</span>
            )}
          </div>
          {!placementPreview.belongs ? (
            <div className="ht-placement-hint">{L.placeNotOwnedWarn}</div>
          ) : !placementPreview.eligible ? (
            <div className="ht-placement-hint">{L.placeHexFullWarn}</div>
          ) : (
            <>
              <div className="ht-placement-bonus">
                {placementPreview.bonusParts.length > 0
                  ? `${L.synergyBonusLabel}: ${placementPreview.bonusParts.join(', ')}${placementPreview.reasons.length ? ` (${placementPreview.reasons.join(' + ')})` : ''}`
                  : L.placeNoBonus}
              </div>
              <div className="ht-placement-hint">{L.placeClickHexHint}</div>
            </>
          )}
        </div>
      )}
      {unit && (() => {
        const uf = state.factions[unit.ownerId];
        const tribeId = uf.id !== 'wild' ? uf.presetId : undefined;
        const uDef = getEffectiveUnitDef(tribeId, unit.type);
        const uInfo = getLocalizedUnitInfo(lang, tribeId, unit.type);
        const isMine = unit.ownerId === 'player';
        const isWild = unit.ownerId === 'wild';
        const str = Math.round(getUnitCombatStrength(state, unit, Boolean(uDef.ranged)));
        return (
          <div className="ht-section">
            <div className="ht-entity">
              <div className="ht-avatar" style={{ backgroundColor: isWild ? '#f6cbc6' : uf.accent }}>
                <Miniature art={`unit-${unit.type}`} className="size-full" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="ht-row">
                  <span className="ht-title">{uInfo.name}</span>
                  {uInfo.isTribeUnique && <span className="ht-badge ht-badge-gold">{L.tribeUniqueBadge}</span>}
                  {unit.level > 1 && <span className="ht-badge ht-badge-gold">★ {unit.level}</span>}
                </div>
                <div className="ht-sub">
                  <span className="ht-dot" style={{ backgroundColor: uf.color }} />
                  <span>{isMine ? L.yourTribe : isWild ? L.wildOwner : getLocalizedTribeName(lang, uf.presetId, uf.name)}</span>
                  {!isMine && !isWild && <span>• {L.dipStatus[uf.diplomacy]}</span>}
                </div>
              </div>
            </div>
            <div className="ht-stats">
              <span><Heart size={12} fill="#d35542" stroke="#873621" /> {Math.ceil(unit.hp)}/{unit.maxHp}</span>
              {isMine && <span><Footprints size={12} className="text-[#2f6e58]" /> {unit.moves}/{unit.maxMoves}</span>}
              {uDef.strength > 0 && (
                <span>{uDef.ranged ? <Crosshair size={12} /> : <Swords size={12} />} {str}</span>
              )}
              {unit.fortified && <span className="text-[#265685]"><Shield size={12} /> {L.fortified}</span>}
              {unit.marchTo && <span className="text-[#245f4f]">{L.marching}</span>}
            </div>
            <div className="ht-quote">{wrapQuote(F.units[unit.type], lang)}</div>
          </div>
        );
      })()}

      {city && (() => {
        const cf = state.factions[city.ownerId];
        const isMine = city.ownerId === 'player';
        const sy = isMine ? getSettlementYields(state, city) : null;
        return (
          <div className="ht-section">
            <div className="ht-entity">
              <Miniature art={settlementArt[cf.era]} className="w-10 h-9 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="ht-row">
                  <span className="ht-title">{city.name}</span>
                  <span className="ht-badge">{L.settlementTiers[cf.era]}</span>
                </div>
                <div className="ht-sub">
                  <span className="ht-dot" style={{ backgroundColor: cf.color }} />
                  <span>{isMine ? L.yourTribe : getLocalizedTribeName(lang, cf.presetId, cf.name)}</span>
                </div>
              </div>
            </div>
            <div className="ht-stats">
              <span><Users size={12} /> {city.pop}/{getSettlementMaxPop(state, city)}</span>
              <span><Heart size={12} fill="#d35542" stroke="#873621" /> {Math.ceil(city.hp)}/{city.maxHp}</span>
            </div>
            {sy && (
              <div className="ht-yields">
                <span className="ht-y-food"><FoodIcon className="size-3.5" />+{sy.food}</span>
                <span className="ht-y-prod"><ProdIcon className="size-3.5" />+{sy.prod}</span>
                <span className="ht-y-lore"><LoreIcon className="size-3.5" />+{sy.lore}</span>
                {sy.gold > 0 && <span className="ht-y-gold"><GoldIcon className="size-3.5" />+{sy.gold}</span>}
              </div>
            )}
            <div className="ht-quote">{wrapQuote(F.settlements[cf.era], lang)}</div>
          </div>
        );
      })()}

      <div className="ht-section">
        <div className="ht-row">
          <span className={unit || city ? 'ht-subtitle' : 'ht-title'}>
            {L.terrains[tile.terrain]}
          </span>
          {isWorked && <span className="ht-badge ht-badge-gold">{L.workedTile}</span>}
          {tile.vis === 1 && <span className="ht-badge">{L.shroudLabel}</span>}
        </div>

        {(tile.resource || tile.improvement || tileBuildings.length > 0 || constructingItem || tile.hasRiver || tile.hasRoad || (ownerFaction && !city) || nextBorderFor) && (
          <div className="ht-tags">
            {tile.resource && (
              <span className="ht-tag ht-tag-res">
                <Sparkles size={11} /> {L.resources[tile.resource]}
              </span>
            )}
            {tile.improvement && (
              <span className="ht-tag ht-tag-imp">{L.improvements[tile.improvement]} (1/1)</span>
            )}
            {tileBuildings.length > 0 && (
              <span className="ht-tag ht-tag-imp">
                <Building2 size={11} /> {fmt(L.hexSlotsLabel, tileBuildings.length)}: {tileBuildings.map((bId) => getLocalizedBuildingInfo(lang, ownerFaction?.presetId, bId).name).join(', ')}
              </span>
            )}
            {constructingItem && (
              <span className="ht-tag ht-tag-res">
                <Hammer size={11} /> {L.constructionInProgress}: {constructingName} ({constructingTurns}{L.turnShort})
              </span>
            )}
            {tile.settlementId && !city && tileBuildings.length === 0 && !constructingItem && ownerFaction?.id === 'player' && (
              <span className="ht-tag">{fmt(L.hexSlotsLabel, 0)}/{MAX_HEX_BUILDINGS}</span>
            )}
            {tile.hasRiver && passable && (
              <span className="ht-tag ht-tag-water"><Waves size={11} /> {L.riverLabel}</span>
            )}
            {tile.hasRoad && (
              <span className="ht-tag">{tile.roadTier >= 2 ? L.roadStone : L.roadTrail}</span>
            )}
            {ownerFaction && !city && (
              <span className="ht-tag">
                <span className="ht-dot" style={{ backgroundColor: ownerFaction.color }} />
                {ownerCity
                  ? fmt(
                      L.territoryOf,
                      ownerCity.name,
                      ownerFaction.id === 'player'
                        ? L.yourTribe
                        : getLocalizedTribeName(lang, ownerFaction.presetId, ownerFaction.name)
                    )
                  : getLocalizedTribeName(lang, ownerFaction.presetId, ownerFaction.name)}
              </span>
            )}
            {nextBorderFor && nextBorderFor.preview.turnsLeft !== null && (
              <span className="ht-tag ht-tag-imp">
                <MapPin size={11} /> {fmt(L.borderExpandNextTooltip, nextBorderFor.s.name, nextBorderFor.preview.turnsLeft)}
              </span>
            )}
          </div>
        )}

        {hasYields && !city && (
          <div className="ht-yields">
            {yields.food > 0 && <span className="ht-y-food"><FoodIcon className="size-3.5" />{yields.food}</span>}
            {yields.prod > 0 && <span className="ht-y-prod"><ProdIcon className="size-3.5" />{yields.prod}</span>}
            {yields.lore > 0 && <span className="ht-y-lore"><LoreIcon className="size-3.5" />{yields.lore}</span>}
            {yields.gold > 0 && <span className="ht-y-gold"><GoldIcon className="size-3.5" />{yields.gold}</span>}
          </div>
        )}

        <div className="ht-meta">
          <span>
            {passable ? `${L.moveCost}: ${tileMoveCost(tile)}` : L.impassable}
          </span>
          {defPct > 0 && <span>{L.defense}: +{defPct}%</span>}
          {player.era === 0 && passable && !city && (
            <span>{L.richness}: {Math.round(tile.richness)}%</span>
          )}
        </div>

        {(!unit && !city) || tile.resource || tile.improvement ? (
          <div className="ht-quote">{wrapQuote(tileQuip, lang)}</div>
        ) : null}
      </div>
    </div>
  );
}
