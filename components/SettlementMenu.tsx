'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft, Check, ChevronDown, ChevronUp, Crosshair, Crown, Hammer, Heart, Hourglass, Lock,
  MapPin, Maximize2, Minus, Pencil, Pickaxe, Plus, Sparkles, Sprout, TentTree, Users, X,
} from 'lucide-react';
import type { BuildingId, GameState, Language, Settlement, UnitType } from '@/lib/game/types';
import {
  BUILDINGS, BUILDING_ORDER, ERAS, MAX_HEX_BUILDINGS, TRAINABLE_UNITS,
  getEffectiveBuildingDef, getEffectiveUnitDef,
} from '@/lib/game/data';
import {
  MAX_PRODUCTION_QUEUE, canPlaceBuildingOnTile, getBuildingBlockReason,
  getBuildingPlacementBonusDetails, getGoldPrice, getMaxSettlements,
  getNextBorderExpansionPreview, getPlannedBuildingsOnTile, getSettlementCount,
  getSettlementEligibleBuildingTiles, getSettlementHexLabel, getSettlementMaxPop,
  getSettlementWorkedTiles, getSettlementYields, getTileYields, getUnitTrainBlockReason,
} from '@/lib/game/engine';
import { hexDist, hexKey, isHostileTo } from '@/lib/game/hex';
import {
  fmt, LOCALES, getLocalizedBuildingInfo, getLocalizedUnitInfo,
} from '@/lib/game/i18n';
import { FLAVOR } from '@/lib/game/flavor';
import { settlementArt } from '@/lib/game/art';
import { Miniature } from './Miniature';
import { FoodIcon, GoldIcon, LoreIcon, ProdIcon } from './Icons';
import type { PendingBuildingPlacement } from './AeternisGame';

export type ProjectHandler = (
  cityId: string,
  kind: 'unit' | 'building',
  id: UnitType | BuildingId,
  targetHexKey?: string
) => void;

interface SettlementMenuProps {
  state: GameState;
  city: Settlement;
  lang: Language;
  pendingPlacement: PendingBuildingPlacement | null;
  showYields: boolean;
  onToggleYields: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onSelectUnitOnTile: (unitId: string) => void;
  onClearSelection: () => void;
  onStartBuildingPlacement: (cityId: string, buildingId: BuildingId, mode: 'set' | 'queue' | 'buy') => void;
  onCancelBuildingPlacement: () => void;
  onPlaceBuildingAtHex: (tileKey: string) => void;
  onRenameCity: (cityId: string, newName: string) => boolean;
  onPackCamp: (cityId: string) => void;
  onCityStrike: (cityId: string) => void;
  onToggleWorkedTile: (cityId: string, tileKey: string) => void;
  onFocusCity: (cityId: string) => void;
  onSetProduction: ProjectHandler;
  onEnqueueProduction: ProjectHandler;
  onRemoveQueued: (cityId: string, index: number) => void;
  onMoveQueued: (cityId: string, index: number, delta: -1 | 1) => void;
  onConfirmProduction: () => void;
  onBuyWithGold: ProjectHandler;
}

type Project = { kind: 'unit'; id: UnitType } | { kind: 'building'; id: BuildingId };

function formatBonusTokens(
  bonus: Partial<{ food: number; prod: number; lore: number; gold: number }>,
  L: (typeof LOCALES)['pl']
): string[] {
  const parts: string[] = [];
  if (bonus.food) parts.push(`+${bonus.food} ${L.food}`);
  if (bonus.prod) parts.push(`+${bonus.prod} ${L.prod}`);
  if (bonus.lore) parts.push(`+${bonus.lore} ${L.lore}`);
  if (bonus.gold) parts.push(`+${bonus.gold} ${L.gold}`);
  return parts;
}

export function SettlementMenu({ state, city, lang, ...actions }: SettlementMenuProps) {
  const [kind, setKind] = useState<Project['kind']>(city.producing?.kind ?? 'building');
  const [isEditingName, setIsEditingName] = useState(false);
  const [draftName, setDraftName] = useState(city.name);
  const [dockExpanded, setDockExpanded] = useState(
    () => typeof window === 'undefined' || window.innerWidth > 820
  );
  const [citiesSwitcherOpen, setCitiesSwitcherOpen] = useState(false);
  const citiesSwitcherRef = useRef<HTMLDivElement>(null);

  const L = LOCALES[lang];
  const F = FLAVOR[lang];
  const player = state.factions.player;
  const playerCities = state.settlements
    .filter((s) => s.ownerId === 'player')
    .sort((a, b) => Number(b.isCapital) - Number(a.isCapital));
  const hasMultipleCities = playerCities.length > 1;
  const isSwitcherOpen = hasMultipleCities && citiesSwitcherOpen;

  useEffect(() => {
    if (!isSwitcherOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (citiesSwitcherRef.current && !citiesSwitcherRef.current.contains(e.target as Node)) {
        setCitiesSwitcherOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCitiesSwitcherOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isSwitcherOpen]);

  const yields = getSettlementYields(state, city);
  const maxPop = getSettlementMaxPop(state, city);
  const canPack = ERAS[player.era].canPackCamp;
  const canStrike =
    city.canStrike &&
    state.units.some((u) => isHostileTo(state, 'player', u.ownerId) && hexDist(city, u) <= 2);
  const unitHere = state.units.find((u) => u.ownerId === 'player' && u.q === city.q && u.r === city.r);
  const current = city.producing;
  const queue = city.productionQueue ?? [];

  const centerKey = hexKey(city.q, city.r);
  const territoryTiles = getSettlementEligibleBuildingTiles(state, city);
  const workedTiles = getSettlementWorkedTiles(state, city);
  const workedSet = new Set(workedTiles.map((t) => t.key));
  const nonCenterCount = territoryTiles.filter((t) => t.key !== centerKey).length;
  const workedCap = Math.min(city.pop, nonCenterCount);
  const borderPreview = getNextBorderExpansionPreview(state, city, lang);

  const foodSurplus = Math.max(1, yields.food - city.pop * 1.35);
  const popGrowthTurns =
    city.pop < maxPop ? Math.max(1, Math.ceil((city.foodNeeded - city.foodStored) / foodSurplus)) : null;
  const popGrowthPct =
    city.pop >= maxPop ? 100 : Math.min(100, (100 * city.foodStored) / Math.max(1, city.foodNeeded));

  const activePlacement =
    actions.pendingPlacement && actions.pendingPlacement.cityId === city.id
      ? actions.pendingPlacement
      : null;

  const canPlaceSetAnywhere = territoryTiles.some((t) => canPlaceBuildingOnTile(state, city, t.key, true));
  const canPlaceQueueAnywhere = territoryTiles.some((t) => canPlaceBuildingOnTile(state, city, t.key, false));

  const list: Project[] =
    kind === 'unit'
      ? TRAINABLE_UNITS.filter(
          (id) =>
            getEffectiveUnitDef(player.presetId, id).era <= player.era + 1 &&
            getUnitTrainBlockReason(state, 'player', id) !== 'obsolete'
        ).map((id) => ({ kind: 'unit', id }))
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
  const pioneerCapReached =
    getSettlementCount(state, 'player') + existingPioneers + queuedPioneers >=
    getMaxSettlements(state, 'player');

  function turns(cost: number, wonder: boolean) {
    const rate = wonder && player.sparks.includes('architecture') ? Math.ceil(yields.prod * 1.15) : yields.prod;
    return Math.max(1, Math.ceil(cost / Math.max(1, rate)));
  }

  function commitRename() {
    if (actions.onRenameCity(city.id, draftName)) {
      setIsEditingName(false);
    }
  }

  const currentName = current
    ? current.kind === 'building'
      ? getLocalizedBuildingInfo(lang, player.presetId, current.id as BuildingId).name
      : getLocalizedUnitInfo(lang, player.presetId, current.id as UnitType).name
    : '';
  const currentWhere =
    current?.kind === 'building' && current.targetHexKey
      ? getSettlementHexLabel(state, city, current.targetHexKey, lang)
      : '';
  const currentIsWonder =
    current?.kind === 'building' && !!getEffectiveBuildingDef(player.presetId, current.id as BuildingId).isWonder;

  const placingInfo = activePlacement
    ? getLocalizedBuildingInfo(lang, player.presetId, activePlacement.buildingId)
    : null;
  const placingSynergyClue = activePlacement
    ? L.buildingSynergies[activePlacement.buildingId]
    : undefined;
  const placingModeText = activePlacement
    ? activePlacement.mode === 'buy'
      ? L.placeModeBuy
      : activePlacement.mode === 'queue'
      ? L.placeModeQueue
      : L.placeModeSet
    : '';

  return (
    <section
      className="city-screen-shell fixed inset-0 z-20 pointer-events-none flex flex-col justify-between animate-cel-pop"
      aria-label={city.name}
      data-testid="city-view-screen"
    >
      {/* Top Civ 6 City Banner Ribbon */}
      <div className="city-top-wrap pointer-events-none flex flex-col items-center gap-2">
        <header className="city-top-ribbon cel-panel pointer-events-auto">
          <div className="city-top-identity">
            <Miniature art={settlementArt[player.era]} className="size-11 sm:size-12 shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                {isEditingName ? (
                  <form
                    className="city-rename-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitRename();
                    }}
                  >
                    <input
                      type="text"
                      value={draftName}
                      maxLength={28}
                      autoFocus
                      data-testid="rename-city-input"
                      aria-label={L.renameCity}
                      onChange={(e) => setDraftName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsEditingName(false);
                          setDraftName(city.name);
                        } else if (e.key === 'Enter') {
                          e.stopPropagation();
                        }
                      }}
                      className="city-rename-input"
                    />
                    <button
                      type="submit"
                      data-testid="save-city-name-btn"
                      className="cel-btn cel-btn-emerald city-rename-action"
                      title={L.saveName}
                      aria-label={L.saveName}
                    >
                      <Check size={14} />
                    </button>
                    <button
                      type="button"
                      className="cel-btn city-rename-action"
                      onClick={() => {
                        setIsEditingName(false);
                        setDraftName(city.name);
                      }}
                      title={L.cancel}
                      aria-label={L.cancel}
                    >
                      <X size={14} />
                    </button>
                  </form>
                ) : (
                  <>
                    <h2 className="city-title-heading" data-testid="city-view-name">
                      {city.name}
                    </h2>
                    <button
                      type="button"
                      data-testid="rename-city-btn"
                      onClick={() => {
                        setDraftName(city.name);
                        setIsEditingName(true);
                      }}
                      className="city-rename-trigger"
                      title={L.renameCity}
                      aria-label={L.renameCity}
                    >
                      <Pencil size={13} />
                    </button>
                  </>
                )}
                <span className="city-tier-tag">{L.settlementTiers[player.era]}</span>
                {hasMultipleCities && (
                  <div ref={citiesSwitcherRef} className="cities-drawer-wrap is-in-ribbon">
                    <button
                      type="button"
                      data-testid="city-view-switcher-toggle"
                      aria-expanded={isSwitcherOpen}
                      aria-controls="city-view-switcher-list"
                      onClick={() => setCitiesSwitcherOpen((prev) => !prev)}
                      className={`cel-panel-sm cities-drawer-trigger is-compact ${isSwitcherOpen ? 'is-open' : ''}`}
                    >
                      <span className="cities-drawer-label">{L.citiesListLabel}</span>
                      <span className="cities-drawer-count tabular-nums">{playerCities.length}</span>
                      <ChevronDown size={14} className="cities-drawer-chevron" aria-hidden="true" />
                    </button>
                    <div
                      id="city-view-switcher-list"
                      data-testid="city-view-switcher-list"
                      data-open={isSwitcherOpen ? 'true' : 'false'}
                      aria-hidden={!isSwitcherOpen}
                      className="cities-drawer-panel"
                    >
                      <div className="cities-drawer-inner">
                        <div className="cel-panel cities-drawer-card">
                          {playerCities.map((other) => {
                            const prod = other.producing;
                            const sy = getSettlementYields(state, other);
                            const qLen = other.productionQueue?.length ?? 0;
                            const prodName = prod
                              ? prod.kind === 'building'
                                ? getLocalizedBuildingInfo(lang, player.presetId, prod.id as BuildingId).name
                                : getLocalizedUnitInfo(lang, player.presetId, prod.id as UnitType).name
                              : L.idle;
                            const turnsLeft = prod
                              ? Math.max(1, Math.ceil((prod.cost - prod.progress) / Math.max(1, sy.prod)))
                              : 0;
                            const pct = prod
                              ? Math.min(100, (100 * prod.progress) / Math.max(1, prod.cost))
                              : 0;
                            return (
                              <button
                                key={other.id}
                                type="button"
                                tabIndex={isSwitcherOpen ? 0 : -1}
                                onClick={() => {
                                  setCitiesSwitcherOpen(false);
                                  actions.onFocusCity(other.id);
                                }}
                                className={`cel-panel-sm city-prod-chip is-drawer-item ${other.id === city.id ? 'is-selected' : ''} ${!prod ? 'is-idle' : ''}`}
                              >
                                <span className="city-prod-pop tabular-nums">{other.pop}</span>
                                {prod ? (
                                  <Miniature
                                    art={prod.kind === 'building' ? `building-${prod.id as BuildingId}` : `unit-${prod.id as UnitType}`}
                                    className="size-7"
                                  />
                                ) : (
                                  <span className="city-prod-idle-dot" />
                                )}
                                <span className="city-prod-info">
                                  <span className="city-prod-city">
                                    {other.isCapital && <Crown size={10} className="inline mr-1 -mt-0.5 text-[#b56d0e]" aria-hidden="true" />}
                                    {other.name}
                                  </span>
                                  <span className="city-prod-project">
                                    <span className="truncate">{prodName}</span>
                                  </span>
                                </span>
                                {prod ? (
                                  <span className="city-prod-turns tabular-nums">
                                    {turnsLeft}{L.turnShort}
                                    {qLen > 0 && <em>+{qLen}</em>}
                                  </span>
                                ) : (
                                  <span className="city-prod-turns is-idle">{L.idle}</span>
                                )}
                                {prod && (
                                  <span className="city-prod-bar" aria-hidden="true">
                                    <i style={{ width: `${pct}%` }} />
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="city-top-metrics tabular-nums">
                <span className="city-metric-chip" title={L.maxPop}>
                  <Users size={13} />
                  <b>
                    {city.pop}/{maxPop}
                  </b>
                  <span className="city-mini-track" aria-hidden="true">
                    <i style={{ width: `${popGrowthPct}%` }} />
                  </span>
                  {popGrowthTurns !== null && <em className="text-[#266931]">{popGrowthTurns}{L.turnShort}</em>}
                </span>

                <span className="city-metric-chip" title={L.hp}>
                  <Heart size={13} fill="#d35542" stroke="#873621" />
                  <b>
                    {city.hp}/{city.maxHp}
                  </b>
                </span>

                <span className="city-metric-chip" title={L.workedCapHint}>
                  <Pickaxe size={12} />
                  <span>{L.cityViewCitizens}:</span>
                  <b>
                    {workedTiles.length}/{workedCap}
                  </b>
                </span>

                <span
                  className={`city-metric-chip ${borderPreview.lockedByEra ? 'is-muted' : 'is-border'}`}
                  title={L.borderExpandTitle}
                >
                  <Maximize2 size={11} />
                  {borderPreview.lockedByEra ? (
                    <span>{L.borderExpandLocked}</span>
                  ) : borderPreview.tile && borderPreview.turnsLeft !== null && borderPreview.targetLabel ? (
                    <>
                      <span>{fmt(L.borderExpandIn, borderPreview.turnsLeft, borderPreview.targetLabel)}</span>
                      <span className="city-mini-track is-emerald" aria-hidden="true">
                        <i
                          style={{
                            width: `${Math.min(
                              100,
                              (100 * borderPreview.cultureStored) / Math.max(1, borderPreview.cultureNeeded)
                            )}%`,
                          }}
                        />
                      </span>
                    </>
                  ) : (
                    <span>{L.borderExpandMaxed}</span>
                  )}
                </span>

                {canPack && (
                  <span className="city-metric-chip">
                    {L.richness}: <b>{state.tiles[centerKey].richness}%</b>
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="city-top-actions">
            <span className="city-gold-pill tabular-nums" title={L.gold}>
              <GoldIcon className="size-4" />
              {Math.floor(player.gold)}
            </span>

            <div className="hidden md:flex items-center gap-1">
              <button
                type="button"
                onClick={actions.onToggleYields}
                aria-pressed={actions.showYields}
                title={`${L.toggleYields} (Y)`}
                aria-label={L.toggleYields}
                className={`cel-btn rounded-xl w-8.5 h-8.5 p-0 ${actions.showYields ? 'cel-btn-gold' : ''}`}
              >
                <Sprout className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={actions.onZoomOut}
                className="cel-btn rounded-xl w-8.5 h-8.5 p-0"
                title={L.zoomOut}
                aria-label={L.zoomOut}
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={actions.onZoomIn}
                className="cel-btn rounded-xl w-8.5 h-8.5 p-0"
                title={L.zoomIn}
                aria-label={L.zoomIn}
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {unitHere &&
              (() => {
                const uHereName = getLocalizedUnitInfo(lang, player.presetId, unitHere.type).name;
                return (
                  <button
                    type="button"
                    className="cel-btn rounded-xl px-2 py-1.5"
                    title={uHereName}
                    aria-label={uHereName}
                    onClick={() => actions.onSelectUnitOnTile(unitHere.id)}
                  >
                    <Miniature art={`unit-${unitHere.type}`} label={uHereName} className="size-7" />
                  </button>
                );
              })()}

            {canPack && (
              <button
                type="button"
                onClick={() => actions.onPackCamp(city.id)}
                title={L.packedCampInfo}
                className="cel-btn rounded-xl px-3 py-1.5 text-xs"
              >
                <TentTree size={15} />
                <span className="hidden sm:inline">{L.actPackCamp}</span>
              </button>
            )}

            {canStrike && (
              <button
                type="button"
                onClick={() => actions.onCityStrike(city.id)}
                className="cel-btn cel-btn-crimson rounded-xl px-3 py-1.5 text-xs"
              >
                <Crosshair size={15} />
                <span className="hidden sm:inline">{L.actCityStrike}</span>
              </button>
            )}

            <button
              type="button"
              data-testid="exit-city-view"
              onClick={actions.onClearSelection}
              className="cel-btn cel-btn-gold rounded-xl px-3 sm:px-3.5 py-1.5 text-xs sm:text-[13px] font-black"
            >
              <ArrowLeft size={15} />
              <span>{L.exitCityView}</span>
            </button>
          </div>
        </header>

        {/* Active On-Map Building Placement Mode Banner */}
        {activePlacement && placingInfo && (
          <div
            className="city-placement-banner cel-panel pointer-events-auto animate-cel-pop"
            role="status"
            data-testid="city-placement-banner"
          >
            <Miniature
              art={`building-${activePlacement.buildingId}`}
              className="size-9 sm:size-10 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="city-placement-kicker">{L.placeOnMapTitle}:</span>
                <strong className="text-[13.5px] font-black text-[#1d3f22]">{placingInfo.name}</strong>
                <span className="city-placement-mode">{placingModeText}</span>
              </div>
              <div className="city-placement-sub">
                <span>{L.placeClickHexHint}</span>
                {placingSynergyClue && (
                  <span className="city-placement-clue">
                    <Sparkles size={11} className="shrink-0" />
                    {placingSynergyClue}
                  </span>
                )}
              </div>
            </div>
            <button
              type="button"
              data-testid="cancel-placement-btn"
              onClick={actions.onCancelBuildingPlacement}
              className="cel-btn rounded-xl px-3 py-1.5 text-xs shrink-0"
            >
              <X size={14} />
              {L.cancel}
            </button>
          </div>
        )}
      </div>

      {/* Bottom & Side Ergonomic Docks leaving the animated hex diorama open in the middle */}
      <div className="city-screen-body">
        {/* Bottom-Left City Yields & Hex Synergy Dock */}
        <aside className="city-left-dock cel-panel pointer-events-auto" aria-label={L.workedHexesTitle}>
          <div className="city-dock-head">
            <div className="city-dock-yields tabular-nums">
              <span title={L.food}>
                <FoodIcon className="size-4" />
                <b className="text-[#276b33]">+{yields.food}</b>
              </span>
              <span title={L.prod}>
                <ProdIcon className="size-4" />
                <b className="text-[#965214]">+{yields.prod}</b>
              </span>
              <span title={L.lore}>
                <LoreIcon className="size-4" />
                <b className="text-[#24639c]">+{yields.lore}</b>
              </span>
              {yields.gold > 0 && (
                <span title={L.gold}>
                  <GoldIcon className="size-4" />
                  <b className="text-[#9e6b09]">+{yields.gold}</b>
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setDockExpanded((v) => !v)}
              className="city-dock-toggle"
              aria-expanded={dockExpanded}
              title={L.workedHexesTitle}
            >
              <span>
                {L.workedHexesTitle} ({workedTiles.length}/{workedCap})
              </span>
              {dockExpanded ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
            </button>
          </div>

          {dockExpanded && (
            <>
              <div className="city-dock-hint">
                {activePlacement ? (
                  <span className="text-[#185d2c] font-black">{L.placeClickHexHint}</span>
                ) : (
                  <span>{L.clickHexToWorkHint}</span>
                )}
              </div>

              <div className="territory-hex-list city-dock-hexes cel-scroll">
                {territoryTiles.map((t) => {
                  const isCenter = t.key === centerKey;
                  const isWorked = workedSet.has(t.key);
                  const builtCount = t.buildings?.length ?? 0;
                  const excludeProd = activePlacement ? activePlacement.mode !== 'queue' : true;
                  const plannedCount = getPlannedBuildingsOnTile(state, city, t.key, excludeProd);
                  const displayPlannedCount = getPlannedBuildingsOnTile(state, city, t.key, false);
                  const canPlaceHere = builtCount + plannedCount < MAX_HEX_BUILDINGS;
                  const ty = getTileYields(t, player);
                  const hexLabel = getSettlementHexLabel(state, city, t.key, lang);

                  const placementDetails = activePlacement
                    ? getBuildingPlacementBonusDetails(t, activePlacement.buildingId, lang)
                    : null;
                  const bonusTokens = placementDetails ? formatBonusTokens(placementDetails.bonus, L) : [];

                  const cardInteractive = activePlacement ? canPlaceHere : !isCenter;

                  return (
                    <div
                      key={t.key}
                      role={cardInteractive ? 'button' : undefined}
                      tabIndex={cardInteractive ? 0 : undefined}
                      onClick={() => {
                        if (activePlacement) {
                          if (canPlaceHere) actions.onPlaceBuildingAtHex(t.key);
                        } else if (!isCenter) {
                          actions.onToggleWorkedTile(city.id, t.key);
                        }
                      }}
                      onKeyDown={(e) => {
                        if (!cardInteractive) return;
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (activePlacement) {
                            if (canPlaceHere) actions.onPlaceBuildingAtHex(t.key);
                          } else if (!isCenter) {
                            actions.onToggleWorkedTile(city.id, t.key);
                          }
                        }
                      }}
                      className={`territory-hex-card ${isWorked ? 'is-worked' : ''} ${
                        activePlacement
                          ? canPlaceHere
                            ? bonusTokens.length > 0
                              ? 'is-place-synergy'
                              : 'is-place-ready'
                            : 'is-place-full'
                          : cardInteractive
                          ? 'cursor-pointer hover:border-[#b97d21]'
                          : ''
                      }`}
                    >
                      <div className="territory-hex-top">
                        <span className="territory-hex-select">
                          <MapPin
                            size={11}
                            className={
                              activePlacement && canPlaceHere
                                ? 'text-[#247a38] shrink-0'
                                : isWorked
                                ? 'text-[#b56608] shrink-0'
                                : 'opacity-55 shrink-0'
                            }
                          />
                          <span className="truncate">{hexLabel}</span>
                        </span>
                        {!isCenter && !activePlacement && (
                          <span className={`territory-work-btn ${isWorked ? 'active' : ''}`}>
                            {isWorked ? L.workedActive : L.workedInactive}
                          </span>
                        )}
                        {activePlacement && (
                          <span
                            className={`city-hex-place-pill tabular-nums ${
                              !canPlaceHere ? 'is-full' : bonusTokens.length > 0 ? 'is-bonus' : 'is-neutral'
                            }`}
                          >
                            {!canPlaceHere
                              ? L.hexFullLabel
                              : bonusTokens.length > 0
                              ? bonusTokens.join(' ')
                              : L.noBonusPill}
                          </span>
                        )}
                      </div>

                      <div className="territory-hex-meta tabular-nums">
                        <span className="territory-yields">
                          {ty.food > 0 && <span className="text-[#276b33]">+{ty.food}Ż</span>}
                          {ty.prod > 0 && <span className="text-[#965214]">+{ty.prod}P</span>}
                          {ty.lore > 0 && <span className="text-[#24639c]">+{ty.lore}W</span>}
                          {ty.gold > 0 && <span className="text-[#9e6b09]">+{ty.gold}Z</span>}
                        </span>
                        {t.resource && <span className="territory-res-pill">{L.resources[t.resource]}</span>}
                        {!isCenter && t.improvement && (
                          <span className="territory-imp-pill">{L.improvements[t.improvement]}</span>
                        )}
                        <span className="territory-slots" title={fmt(L.hexSlotsLabel, builtCount)}>
                          {[0, 1, 2].map((slotIdx) => (
                            <i
                              key={slotIdx}
                              className={
                                slotIdx < builtCount
                                  ? 'slot-built'
                                  : slotIdx < builtCount + displayPlannedCount
                                  ? 'slot-planned'
                                  : ''
                              }
                            />
                          ))}
                          <b>{builtCount}/3</b>
                        </span>
                      </div>

                      {activePlacement && canPlaceHere && placementDetails && placementDetails.reasons.length > 0 && (
                        <div className="city-hex-reason">{placementDetails.reasons.join(' • ')}</div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </aside>

        {/* Right Civ 6 Production & Multi-Queue Drawer */}
        <aside className="city-right-drawer cel-panel pointer-events-auto" aria-label={L.producing}>
          <div className="project-status">
            {current ? (
              <>
                <Miniature
                  art={
                    current.kind === 'building'
                      ? `building-${current.id as BuildingId}`
                      : `unit-${current.id as UnitType}`
                  }
                  className="size-9 shrink-0"
                />
                <div className="project-status-info">
                  <div className="flex flex-wrap items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-[#7a5a30] leading-none mb-0.5">
                    <span className="whitespace-nowrap">{L.producing}</span>
                    {currentWhere && (
                      <span className="hex-where-pill whitespace-nowrap">
                        <MapPin size={10} className="shrink-0" /> {currentWhere}
                      </span>
                    )}
                  </div>
                  <div className="truncate font-bold text-[#2f1f10] text-[13px] leading-tight">{currentName}</div>
                  <div className="production-track">
                    <i style={{ width: `${(100 * current.progress) / Math.max(1, current.cost)}%` }} />
                  </div>
                </div>
                <div className="project-status-actions">
                  <span className="inline-flex items-center gap-1 shrink-0 tabular-nums font-extrabold text-[12px]">
                    <Hourglass size={13} />
                    {turns(current.cost - current.progress, currentIsWonder)}
                    {L.turnShort}
                  </span>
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
                    <Check size={13} />
                    <span>{L.confirmClose}</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#6e5028] py-0.5">
                <Hammer size={14} className="shrink-0" />
                <span>{L.chooseProduction}</span>
              </div>
            )}
          </div>

          {queue.length > 0 && (
            <div className="queue-strip" aria-label={L.productionQueue}>
              <div className="queue-strip-head">
                <span>
                  {L.productionQueue} ({queue.length}/{MAX_PRODUCTION_QUEUE})
                </span>
              </div>
              <div className="queue-items cel-scroll">
                {queue.map((qItem, idx) => {
                  const qName =
                    qItem.kind === 'building'
                      ? getLocalizedBuildingInfo(lang, player.presetId, qItem.id as BuildingId).name
                      : getLocalizedUnitInfo(lang, player.presetId, qItem.id as UnitType).name;
                  const qWhere =
                    qItem.kind === 'building' && qItem.targetHexKey
                      ? getSettlementHexLabel(state, city, qItem.targetHexKey, lang)
                      : '';
                  const qWonder =
                    qItem.kind === 'building' &&
                    !!getEffectiveBuildingDef(player.presetId, qItem.id as BuildingId).isWonder;
                  const qTurns = turns(qItem.cost - qItem.progress, qWonder);
                  return (
                    <div key={`${qItem.kind}-${qItem.id}-${idx}`} className="queue-row">
                      <span className="queue-pos tabular-nums">#{idx + 2}</span>
                      <Miniature
                        art={
                          qItem.kind === 'building'
                            ? `building-${qItem.id as BuildingId}`
                            : `unit-${qItem.id as UnitType}`
                        }
                        className="size-6"
                      />
                      <span className="queue-row-name">
                        {qName}
                        {qWhere && <em className="queue-where"> @ {qWhere}</em>}
                      </span>
                      <span className="queue-row-turns tabular-nums">
                        {qTurns}
                        {L.turnShort}
                      </span>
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
            <button
              type="button"
              data-testid="tab-buildings"
              aria-pressed={kind === 'building'}
              onClick={() => setKind('building')}
            >
              {L.buildingsTab}
            </button>
            <button
              type="button"
              data-testid="tab-units"
              aria-pressed={kind === 'unit'}
              onClick={() => setKind('unit')}
            >
              {L.unitsTab}
            </button>
          </div>

          <div key={kind} className="production-list cel-scroll">
            {list.map((item) => {
              const id = item.id;
              const isBuilding = item.kind === 'building';
              const def = isBuilding
                ? getEffectiveBuildingDef(player.presetId, item.id)
                : getEffectiveUnitDef(player.presetId, item.id);
              const price = getGoldPrice(player, def.goldCost);
              const uInfo = !isBuilding ? getLocalizedUnitInfo(lang, player.presetId, item.id) : null;
              const bInfo = isBuilding ? getLocalizedBuildingInfo(lang, player.presetId, item.id) : null;
              const label = uInfo ? uInfo.name : bInfo!.name;
              const description = uInfo ? uInfo.role : bInfo!.desc;
              const isUnique = uInfo ? uInfo.isTribeUnique : bInfo!.isTribeUnique;
              const block = isBuilding
                ? getBuildingBlockReason(state, city, item.id)
                : getUnitTrainBlockReason(state, 'player', item.id);
              const selected = current?.kind === item.kind && current?.id === id;
              const queuedCopies = queue.filter((q) => q.kind === item.kind && q.id === id).length;
              const wonder = isBuilding && !!BUILDINGS[item.id].isWonder;
              const lockText =
                block === 'era'
                  ? `${L.requiresEra}: ${L.eras[def.era].name}`
                  : block === 'spark' && def.requiredSpark
                  ? `${L.requiresSpark}: ${L.sparks[def.requiredSpark].name}`
                  : block === 'cap'
                  ? L.capReached
                  : block === 'trade'
                  ? L.noValidTradeTarget
                  : block === 'wonder'
                  ? L.wonderClaimed
                  : block === 'full'
                  ? L.hexFullLabel
                  : null;
              const n = turns(def.cost - (selected ? current.progress : 0), wonder);

              const synergyClue = isBuilding ? L.buildingSynergies[item.id] : undefined;
              const isPlacingThis = Boolean(isBuilding && activePlacement?.buildingId === item.id);

              const buildingAlreadyQueued = isBuilding && (selected || queuedCopies > 0);
              const wonderQueuedElsewhere =
                wonder &&
                state.settlements.some(
                  (other) =>
                    other.ownerId === 'player' &&
                    ((other.producing?.kind === 'building' && other.producing.id === item.id) ||
                      (other.productionQueue ?? []).some(
                        (q) => q.kind === 'building' && q.id === item.id
                      ))
                );
              const pioneerBlocked = !isBuilding && item.id === 'pioneer' && pioneerCapReached;
              const queueDisabled =
                !!block ||
                (Boolean(current) && queue.length >= MAX_PRODUCTION_QUEUE) ||
                buildingAlreadyQueued ||
                wonderQueuedElsewhere ||
                pioneerBlocked ||
                (isBuilding && !canPlaceQueueAnywhere);

              const choose = () => {
                if (isBuilding) {
                  actions.onStartBuildingPlacement(city.id, item.id, 'set');
                } else {
                  actions.onSetProduction(city.id, 'unit', item.id);
                }
              };

              const handleQueue = () => {
                if (isBuilding) {
                  actions.onStartBuildingPlacement(city.id, item.id, 'queue');
                } else {
                  actions.onEnqueueProduction(city.id, 'unit', item.id);
                }
              };

              const handleBuy = () => {
                if (isBuilding) {
                  actions.onStartBuildingPlacement(city.id, item.id, 'buy');
                } else {
                  actions.onBuyWithGold(city.id, 'unit', item.id);
                }
              };

              return (
                <div
                  key={id}
                  className="production-option"
                  data-active={selected}
                  data-placing={isPlacingThis}
                  data-wonder={wonder}
                  data-testid={`prod-option-${item.kind}-${id}`}
                  data-tip-title={label}
                  data-tip-body={
                    lockText
                      ? `${description} (${lockText})`
                      : synergyClue
                      ? `${description} • ${L.synergyBonusLabel}: ${synergyClue}`
                      : description
                  }
                  data-tip-flavor={item.kind === 'unit' ? F.units[item.id] : F.buildings[item.id]}
                >
                  <button
                    type="button"
                    className="project-name"
                    onClick={choose}
                    disabled={!!block || (isBuilding && !canPlaceSetAnywhere)}
                  >
                    <Miniature
                      art={item.kind === 'unit' ? `unit-${item.id}` : `building-${item.id}`}
                      className="project-art"
                    />
                    <span className="min-w-0">
                      <span className="project-title-line">
                        <strong>{label}</strong>
                        {isUnique && <span className="tribe-unique-badge">{L.tribeUniqueBadge}</span>}
                        {queuedCopies > 0 && (
                          <span className="queued-pill">
                            {L.queuedBadge}
                            {queuedCopies > 1 ? ` ×${queuedCopies}` : ''}
                          </span>
                        )}
                        {isPlacingThis && <span className="placing-pill">{L.pickHexOnMap}</span>}
                      </span>
                      <small>{lockText ?? description}</small>
                      {synergyClue && !lockText && block !== 'built' && (
                        <span className="synergy-clue-line">
                          <Sparkles size={10} className="shrink-0" />
                          <span>
                            {L.synergyBonusLabel}: {synergyClue}
                          </span>
                        </span>
                      )}
                    </span>
                  </button>

                  {block === 'built' ? (
                    <span className="project-built">
                      <Check size={15} />
                      {L.built}
                    </span>
                  ) : block ? (
                    <Lock size={16} className="shrink-0 text-stone-500 mx-2" />
                  ) : (
                    <div className="project-prices">
                      {price && (
                        <button
                          type="button"
                          className={`cel-btn ${
                            isPlacingThis && activePlacement?.mode === 'buy' ? 'ring-2 ring-[#2f8b45]' : ''
                          }`}
                          onClick={handleBuy}
                          disabled={player.gold < price || (isBuilding && !canPlaceSetAnywhere)}
                          data-tip-title={`${L.buyWithGold}: ${label}`}
                          data-tip-body={
                            isBuilding
                              ? `${L.placeClickHexHint}${price !== def.goldCost ? ` • ${L.sparks.coinage.effect}` : ''}`
                              : price !== def.goldCost
                              ? L.sparks.coinage.effect
                              : L.gold
                          }
                          aria-label={`${L.buyWithGold}: ${label}, ${price}`}
                        >
                          <GoldIcon />
                          {price}
                        </button>
                      )}
                      <button
                        type="button"
                        className={`cel-btn project-add-queue ${
                          isPlacingThis && activePlacement?.mode === 'queue' ? 'ring-2 ring-[#2f8b45]' : ''
                        }`}
                        disabled={queueDisabled}
                        onClick={handleQueue}
                        aria-label={`${L.addToQueue}: ${label}`}
                        title={`${L.addToQueue}: ${label}`}
                      >
                        <Plus size={14} />
                      </button>
                      <button
                        type="button"
                        className={`cel-btn cel-btn-gold tabular-nums ${
                          isPlacingThis && activePlacement?.mode === 'set' ? 'ring-2 ring-[#1c6b31]' : ''
                        }`}
                        disabled={isBuilding && !canPlaceSetAnywhere}
                        aria-label={`${label}: ${n}${L.turnShort}`}
                        onClick={choose}
                      >
                        <Hourglass size={13} />
                        {n}
                        {L.turnShort}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </section>
  );
}
