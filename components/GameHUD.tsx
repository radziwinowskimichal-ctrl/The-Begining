'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight, BookMarked, ChevronDown, Crown, Handshake, Home, Hourglass, MapPin, Minus, Pause, Plus, Save, Sparkles,
  Sprout, Tent, Volume2, VolumeX, X,
} from 'lucide-react';
import type { BuildingId, FactionId, GameState, Language, Settlement, ToastNotice, UnitType } from '@/lib/game/types';
import { getEffectiveBuildingDef, SPARKS } from '@/lib/game/data';
import {
  canAdvanceEra, computeScore, formatTechTurns, getFactionIncome, getMaxSettlements, getNextAttentionTarget,
  getSettlementCount, getSettlementHexLabel, getSettlementYields, getSparkCost, getTechProgress,
  getTechTurnsEstimate, getTileYields,
} from '@/lib/game/engine';
import type { OrderView } from '@/lib/game/hex';
import { fmt, formatEraYear, getLocalizedBuildingInfo, getLocalizedUnitInfo, LOCALES } from '@/lib/game/i18n';
import { FLAVOR } from '@/lib/game/flavor';
import { eraArt, settlementArt } from '@/lib/game/art';
import { FoodIcon, GoldIcon, LoreIcon, ProdIcon, ScoreIcon } from './Icons';
import { Miniature } from './Miniature';
import { UnitMenu, type UnitAction } from './UnitMenu';
import { SettlementMenu, type ProjectHandler } from './SettlementMenu';
import { pickTileQuip, wrapQuote } from './HoverTooltip';
import type { PendingBuildingPlacement } from './AeternisGame';
import './Orders.css';

interface GameHUDProps {
  state: GameState;
  lang: Language;
  muted: boolean;
  toasts: ToastNotice[];
  onOpenTech: () => void;
  onOpenDiplomacy: () => void;
  onOpenEncyclopedia: () => void;
  onOpenSave: () => void;
  onOpenPause: () => void;
  onToggleMute: () => void;
  onFocusHome: () => void;
  onDismissTutorial: () => void;
  onSelectUnitOnTile: (unitId: string) => void;
  onFocusUnit: (unitId: string) => void;
  onSelectCityOnTile: (cityId: string) => void;
  onClearSelection: () => void;
  orders: OrderView | null;
  unitPopup: { x: number; y: number } | null;
  pendingPlacement: PendingBuildingPlacement | null;
  onStartBuildingPlacement: (cityId: string, buildingId: BuildingId, mode: 'set' | 'queue' | 'buy') => void;
  onCancelBuildingPlacement: () => void;
  onPlaceBuildingAtHex: (tileKey: string) => void;
  onRenameCity: (cityId: string, newName: string) => boolean;
  onUnitAction: (action: UnitAction) => void;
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
  onPrimaryTurnButton: () => void;
  onForceEndTurn: () => void;
  showYields: boolean;
  onToggleYields: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export function GameHUD(props: GameHUDProps) {
  const { state, lang, muted, toasts, showYields } = props;
  const L = LOCALES[lang];
  const F = FLAVOR[lang];
  const player = state.factions.player;
  const income = getFactionIncome(state, 'player');
  const score = computeScore(state, 'player').total;
  const cityCount = getSettlementCount(state, 'player');
  const cityCap = getMaxSettlements(state, 'player');
  const yearLabel = formatEraYear(player.era, state.turn, lang);

  const readyAscend = canAdvanceEra(player);
  const activeResearchId = player.activeResearch ?? null;
  const needsResearchChoice = !activeResearchId;
  const activeEst = activeResearchId ? getTechTurnsEstimate(player, activeResearchId, income.lore) : null;
  const activeProg = activeResearchId ? getTechProgress(player, activeResearchId) : 0;
  const activeCost = activeResearchId ? getSparkCost(player, activeResearchId) : 0;
  const activePct = activeResearchId ? Math.min(100, (100 * activeProg) / Math.max(1, activeCost)) : 0;
  const activeTurnsLabel = activeEst ? fmt(L.turnsProgressFmt, formatTechTurns(activeEst.exact, lang)) : '';
  const researchQueueCount = player.researchQueue?.length ?? 0;
  const eraSparks = SPARKS.filter((s) => s.era === player.era);
  const eraProgress = `${eraSparks.filter((s) => player.sparks.includes(s.id)).length}/${eraSparks.length}`;
  const metRivals = (['rival_1', 'rival_2'] as FactionId[]).filter(
    (rid) => !state.factions[rid].eliminated && state.factions[rid].diplomacy !== 'unmet'
  );
  const atWarWithAny = metRivals.some((rid) => state.factions[rid].diplomacy === 'war');

  const [citiesOpen, setCitiesOpen] = useState(false);
  const citiesMenuRef = useRef<HTMLDivElement>(null);

  const selectedUnit = state.selectedUnitId
    ? state.units.find((u) => u.id === state.selectedUnitId) ?? null
    : null;
  const selectedCity = state.selectedSettlementId
    ? state.settlements.find((s) => s.id === state.selectedSettlementId) ?? null
    : null;
  const selectedTile = state.selectedHexKey ? state.tiles[state.selectedHexKey] ?? null : null;
  const playerCities = state.settlements
    .filter((s) => s.ownerId === 'player')
    .sort((a, b) => Number(b.isCapital) - Number(a.isCapital));
  const isPlayerCityView = selectedCity?.ownerId === 'player';
  const hasMultipleCities = playerCities.length > 1;
  const isCitiesExpanded = hasMultipleCities && citiesOpen;
  const idleCitiesCount = playerCities.filter((c) => !c.producing).length;

  useEffect(() => {
    if (!isCitiesExpanded) return;
    const onPointerDown = (e: PointerEvent) => {
      if (citiesMenuRef.current && !citiesMenuRef.current.contains(e.target as Node)) {
        setCitiesOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setCitiesOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isCitiesExpanded]);

  const attention = getNextAttentionTarget(state);

  const renderCityChip = (city: Settlement, inDrawer: boolean) => {
    const prod = city.producing;
    const sy = getSettlementYields(state, city);
    const qLen = city.productionQueue?.length ?? 0;
    const isSel = selectedCity?.id === city.id;
    const isWonder =
      prod?.kind === 'building' &&
      Boolean(getEffectiveBuildingDef(player.presetId, prod.id as BuildingId).isWonder);
    const rate =
      isWonder && player.sparks.includes('architecture') ? Math.ceil(sy.prod * 1.15) : sy.prod;
    const prodName = prod
      ? prod.kind === 'building'
        ? getLocalizedBuildingInfo(lang, player.presetId, prod.id as BuildingId).name
        : getLocalizedUnitInfo(lang, player.presetId, prod.id as UnitType).name
      : L.idle;
    const whereLabel =
      prod?.kind === 'building' && prod.targetHexKey
        ? getSettlementHexLabel(state, city, prod.targetHexKey, lang)
        : '';
    const turnsLeft = prod
      ? Math.max(1, Math.ceil((prod.cost - prod.progress) / Math.max(1, rate)))
      : 0;
    const pct = prod ? Math.min(100, (100 * prod.progress) / Math.max(1, prod.cost)) : 0;

    return (
      <button
        key={city.id}
        type="button"
        tabIndex={inDrawer && !isCitiesExpanded ? -1 : 0}
        onClick={() => {
          setCitiesOpen(false);
          props.onFocusCity(city.id);
        }}
        className={`cel-panel-sm city-prod-chip ${inDrawer ? 'is-drawer-item' : ''} ${isSel ? 'is-selected' : ''} ${!prod ? 'is-idle' : ''}`}
        title={`${city.name} • ${prodName}${whereLabel ? ` @ ${whereLabel}` : ''}`}
      >
        <span className="city-prod-pop tabular-nums">{city.pop}</span>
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
            {city.isCapital && <Crown size={10} className="inline mr-1 -mt-0.5 text-[#b56d0e]" aria-hidden="true" />}
            {city.name}
          </span>
          <span className="city-prod-project">
            <span className="truncate">{prodName}</span>
            {whereLabel && (
              <span className="city-prod-where">
                <MapPin size={9} /> {whereLabel}
              </span>
            )}
          </span>
          {inDrawer && (
            <span className="city-prod-yields tabular-nums">
              <span className="text-[#276b33]"><FoodIcon className="size-3" />{sy.food}</span>
              <span className="text-[#965214]"><ProdIcon className="size-3" />{sy.prod}</span>
              {sy.lore > 0 && <span className="text-[#24639c]"><LoreIcon className="size-3" />{sy.lore}</span>}
              {sy.gold > 0 && <span className="text-[#9e6b09]"><GoldIcon className="size-3" />{sy.gold}</span>}
            </span>
          )}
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
  };

  if (isPlayerCityView && selectedCity) {
    return (
      <>
        {toasts.length > 0 && (
          <div className="fixed inset-x-0 top-18 z-30 pointer-events-none flex flex-col items-center gap-1.5 px-3">
            {toasts.slice(-3).map((toast) => {
              const bg =
                toast.tone === 'gold' || toast.tone === 'era'
                  ? 'bg-[#ffe8a3]'
                  : toast.tone === 'emerald'
                  ? 'bg-[#cef2c4]'
                  : toast.tone === 'crimson'
                  ? 'bg-[#f8c7c2]'
                  : 'bg-[#fdf6e7]';
              return (
                <div
                  key={toast.id}
                  className={`border-2 border-[#2a1e17] shadow-[0_3px_0_#2a1e17] rounded-full px-4 py-1 text-xs font-black text-[#2a1e17] animate-cel-banner ${bg}`}
                >
                  {toast.text}
                </div>
              );
            })}
          </div>
        )}
        <SettlementMenu key={selectedCity.id} city={selectedCity} {...props} />
      </>
    );
  }

  return (
    <div className="game-hud fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
      <div className="hud-header flex flex-wrap items-start justify-between gap-2">
        <button
          type="button"
          onClick={props.onOpenTech}
          className={`pointer-events-auto cel-btn era-trigger rounded-2xl text-left ${
            readyAscend ? 'cel-btn-gold animate-glow-pulse' : needsResearchChoice ? 'ring-2 ring-[#5fb8f5]' : ''
          }`}
          aria-label={`${L.erasAndSparks}: ${L.eras[player.era].name}, ${eraProgress}`}
          data-tip-title={`${L.eras[player.era].name} (${yearLabel})`}
          data-tip-body={`${L.eras[player.era].tagline} / ${L.technologies}: ${eraProgress}`}
          data-tip-flavor={F.hud.era}
        >
          <Miniature art={eraArt[player.era]} className="size-9 sm:size-11" />
          <div className="leading-tight pr-0.5">
            <div className="font-display font-bold text-base sm:text-lg flex items-center gap-1.5">
              <span>{L.eras[player.era].name}</span>
              {(readyAscend || needsResearchChoice) && <Sparkles className="w-3.5 h-3.5 text-[#b56608]" />}
            </div>
            <div className="flex items-center gap-2 text-[11px] font-extrabold text-[#5c4532]">
              <span>{yearLabel}</span>
              <span className="inline-flex items-center gap-0.5 text-[#245b84]">
                <LoreIcon className="size-3.5" />{eraProgress}
              </span>
            </div>
          </div>
        </button>

        <div className="hud-income pointer-events-auto cel-panel-sm rounded-2xl px-3 py-2 flex items-center gap-2.5 sm:gap-3.5 text-[13px] font-black tabular-nums order-3 lg:order-2">
          <span
            className="inline-flex items-center gap-1 cursor-help"
            data-tip-title={`${L.food}: +${income.food}`}
            data-tip-flavor={F.hud.food}
          >
            <FoodIcon className="w-4 h-4" />
            <span className="text-[#276b33]">+{income.food}</span>
          </span>
          <span
            className="inline-flex items-center gap-1 cursor-help"
            data-tip-title={`${L.prod}: +${income.prod}`}
            data-tip-flavor={F.hud.prod}
          >
            <ProdIcon className="w-4 h-4" />
            <span className="text-[#965214]">+{income.prod}</span>
          </span>
          <button
            type="button"
            onClick={props.onOpenTech}
            data-testid="hud-research-btn"
            className={`hud-research-pill ${needsResearchChoice ? 'is-idle' : ''}`}
            data-tip-title={
              activeResearchId
                ? `${L.sparks[activeResearchId].name}: ${Math.floor(activeProg)}/${activeCost} (+${income.lore})`
                : `${L.chooseResearchLabel} (+${income.lore})`
            }
            data-tip-flavor={F.hud.lore}
          >
            {activeResearchId ? (
              <Miniature art={`tech-${activeResearchId}`} className="size-5 shrink-0" />
            ) : (
              <LoreIcon className="w-4 h-4 shrink-0" />
            )}
            <span className="hud-research-meta">
              <span className="hud-research-name">
                {activeResearchId ? L.sparks[activeResearchId].name : L.chooseResearchLabel}
              </span>
              {activeResearchId && (
                <span className="hud-research-bar" aria-hidden="true">
                  <i style={{ width: `${activePct}%` }} />
                </span>
              )}
            </span>
            <span className="hud-research-rate">
              {activeResearchId && activeTurnsLabel ? activeTurnsLabel : `+${income.lore}`}
              {researchQueueCount > 0 && <em>+{researchQueueCount}</em>}
            </span>
          </button>
          <span
            className="inline-flex items-center gap-1 cursor-help"
            data-tip-title={`${L.gold}: ${Math.floor(player.gold)}${income.gold > 0 ? ` (+${income.gold})` : ''}`}
            data-tip-flavor={F.hud.gold}
          >
            <GoldIcon className="w-4 h-4" />
            <span>{Math.floor(player.gold)}</span>
            {income.gold > 0 && <span className="text-[#9e6b09] text-[10.5px]">+{income.gold}</span>}
          </span>
          <span
            className={`inline-flex items-center gap-1 pl-2 border-l-2 border-[#cfb78d] cursor-help ${
              cityCount >= cityCap ? 'text-[#9e5314]' : 'text-[#2a1e17]'
            }`}
            data-tip-title={`${L.maxSettlements}: ${cityCount}/${cityCap}`}
            data-tip-body={L.territoryCapTooltip}
            data-tip-flavor={F.hud.cap}
          >
            <Tent className="w-3.5 h-3.5" />
            <span>
              {cityCount}/{cityCap}
            </span>
          </span>
        </div>

        <div className="hud-tools pointer-events-auto flex items-center gap-1.5 order-2 lg:order-3">
          <div className="cel-panel-sm rounded-2xl px-2.5 sm:px-3 py-2 flex items-center gap-2.5 text-[13px] font-black tabular-nums">
            <span
              className="inline-flex items-center gap-1 cursor-help"
              data-tip-title={`${L.score}: ${score}`}
              data-tip-flavor={F.hud.score}
            >
              <ScoreIcon className="w-4 h-4" />
              <span>{score}</span>
            </span>
            <span
              className="pl-2 border-l-2 border-[#cfb78d] text-[#4e3a29] cursor-help"
              data-tip-title={`${L.turn} ${state.turn}${!state.endless ? ` / ${state.maxTurns}` : ''}`}
              data-tip-flavor={F.hud.turn}
            >
              {L.turnShort} {state.turn}
              {!state.endless && <span className="opacity-65">/{state.maxTurns}</span>}
            </span>
          </div>

          {metRivals.length > 0 && (
            <button
              type="button"
              onClick={props.onOpenDiplomacy}
              title={L.diplomacy}
              aria-label={L.diplomacy}
              className={`cel-btn rounded-xl w-9.5 h-9.5 p-0 relative ${atWarWithAny ? 'cel-btn-crimson' : ''}`}
            >
              <Handshake className="size-4.5" />
              {atWarWithAny && (
                <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#ffe066] border border-[#2a1e17]" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={props.onFocusHome}
            title={`${L.actHome} (H)`}
            aria-label={L.actHome}
            className="cel-btn rounded-xl w-9.5 h-9.5 p-0 hidden sm:inline-flex"
          >
            <Home className="size-4.5" />
          </button>

          <button
            type="button"
            onClick={props.onOpenEncyclopedia}
            title={L.encyclopedia}
            aria-label={L.encyclopedia}
            data-testid="hud-encyclopedia-btn"
            className="cel-btn rounded-xl w-9.5 h-9.5 p-0"
          >
            <BookMarked className="size-4.5" />
          </button>

          <button
            type="button"
            onClick={props.onOpenSave}
            title={`${L.saveGame} (Ctrl+S)`}
            aria-label={L.saveGame}
            className="cel-btn rounded-xl w-9.5 h-9.5 p-0"
          >
            <Save className="size-4.5" />
          </button>

          <button
            type="button"
            onClick={props.onToggleMute}
            title={muted ? L.unmute : L.mute}
            aria-label={muted ? L.unmute : L.mute}
            className="cel-btn rounded-xl w-9.5 h-9.5 p-0 hidden sm:inline-flex"
          >
            {muted ? <VolumeX className="size-4.5" /> : <Volume2 className="size-4.5" />}
          </button>

          <button
            type="button"
            onClick={props.onOpenPause}
            title={`${L.pauseTitle} (Esc)`}
            aria-label={L.pauseTitle}
            className="cel-btn rounded-xl w-9.5 h-9.5 p-0"
          >
            <Pause className="size-4.5" />
          </button>
        </div>
      </div>

      {playerCities.length > 0 && (
        <div
          ref={citiesMenuRef}
          className="cities-overview-bar pointer-events-auto"
          aria-label={L.citiesBarTitle}
        >
          {hasMultipleCities ? (
            <div className="cities-drawer-wrap">
              <button
                type="button"
                data-testid="cities-drawer-toggle"
                aria-expanded={isCitiesExpanded}
                aria-controls="cities-slideout-list"
                onClick={() => setCitiesOpen((prev) => !prev)}
                className={`cel-panel-sm cities-drawer-trigger ${isCitiesExpanded ? 'is-open' : ''}`}
              >
                <Miniature art={settlementArt[player.era]} className="size-6" />
                <span className="cities-drawer-label">{L.citiesListLabel}</span>
                <span className="cities-drawer-count tabular-nums">{playerCities.length}</span>
                {idleCitiesCount > 0 && (
                  <span className="cities-drawer-idle tabular-nums">
                    {fmt(L.citiesIdleCount, idleCitiesCount)}
                  </span>
                )}
                <ChevronDown size={15} className="cities-drawer-chevron" aria-hidden="true" />
              </button>

              <div
                id="cities-slideout-list"
                data-testid="cities-drawer-list"
                data-open={isCitiesExpanded ? 'true' : 'false'}
                aria-hidden={!isCitiesExpanded}
                className="cities-drawer-panel"
              >
                <div className="cities-drawer-inner">
                  <div className="cel-panel cities-drawer-card">
                    {playerCities.map((city) => renderCityChip(city, true))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            renderCityChip(playerCities[0], false)
          )}
        </div>
      )}

      <div className="hud-notifications flex-1 min-h-0 flex flex-col items-center pt-1.5 gap-1.5 pointer-events-none">
        {state.tutorialStep < 4 && state.factions.player.era === 0 && toasts.length === 0 && !props.orders?.mode && !selectedUnit?.marchTo && !props.unitPopup && (
          <div className="pointer-events-auto cel-panel-sm rounded-2xl px-3.5 py-2 max-w-lg text-xs font-extrabold text-[#473424] flex items-center gap-2 animate-cel-pop">
            <Sparkles className="w-3.5 h-3.5 text-[#c77c12] shrink-0" />
            <span className="leading-snug">{L.hints[state.tutorialStep]}</span>
            <button
              type="button"
              onClick={props.onDismissTutorial}
              className="opacity-60 hover:opacity-100 cursor-pointer shrink-0"
              aria-label={L.close}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {toasts.slice(-3).map((toast) => {
          const bg =
            toast.tone === 'gold' || toast.tone === 'era'
              ? 'bg-[#ffe8a3]'
              : toast.tone === 'emerald'
              ? 'bg-[#cef2c4]'
              : toast.tone === 'crimson'
              ? 'bg-[#f8c7c2]'
              : 'bg-[#fdf6e7]';
          return (
            <div
              key={toast.id}
              className={`border-2 border-[#2a1e17] shadow-[0_3px_0_#2a1e17] rounded-full px-4 py-1 text-xs font-black text-[#2a1e17] animate-cel-banner ${bg}`}
            >
              {toast.text}
            </div>
          );
        })}
      </div>

      <div className="hud-bottom flex items-end justify-between gap-3">
        <div className="selection-anchor pointer-events-auto">
          {selectedUnit?.ownerId === 'player' && props.orders && (
            <UnitMenu
              key={`${selectedUnit.id}-${!!props.unitPopup}`}
              state={state}
              unit={selectedUnit}
              lang={lang}
              orders={props.orders}
              popup={props.unitPopup}
              onAction={props.onUnitAction}
              onFocusUnit={() => props.onFocusUnit(selectedUnit.id)}
              onSelectCity={props.onSelectCityOnTile}
              onClose={props.onClearSelection}
            />
          )}
          {selectedCity?.ownerId === 'player' && (
            <SettlementMenu key={selectedCity.id} city={selectedCity} {...props} />
          )}

          {selectedTile &&
            selectedTile.vis > 0 &&
            !(selectedUnit && selectedUnit.ownerId === 'player') &&
            !(selectedCity && selectedCity.ownerId === 'player') && (() => {
              const ty = getTileYields(selectedTile, player);
              return (
                <div className="cel-panel-sm rounded-2xl px-3.5 py-2 inline-flex flex-col gap-1 animate-cel-slide">
                  <div className="font-extrabold text-xs flex items-center gap-2">
                    <span>{L.terrains[selectedTile.terrain]}</span>
                    {selectedTile.resource && (
                      <span className="text-[#8a5214]">• {L.resources[selectedTile.resource]}</span>
                    )}
                    {selectedTile.improvement && (
                      <span className="text-[#2c6f3d]">• {L.improvements[selectedTile.improvement]}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 text-[11px] font-black">
                    {ty.food > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[#276b33]">
                        <FoodIcon className="w-3.5 h-3.5" />
                        {ty.food}
                      </span>
                    )}
                    {ty.prod > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[#965214]">
                        <ProdIcon className="w-3.5 h-3.5" />
                        {ty.prod}
                      </span>
                    )}
                    {ty.lore > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[#24639c]">
                        <LoreIcon className="w-3.5 h-3.5" />
                        {ty.lore}
                      </span>
                    )}
                    {ty.gold > 0 && (
                      <span className="inline-flex items-center gap-0.5 text-[#9e6b09]">
                        <GoldIcon className="w-3.5 h-3.5" />
                        {ty.gold}
                      </span>
                    )}
                    {selectedUnit && selectedUnit.ownerId !== 'player' && (
                      <button
                        type="button"
                        onClick={() => props.onFocusUnit(selectedUnit.id)}
                        className="text-[#a32e24] pl-1.5 border-l border-[#cfb78d] underline decoration-dotted underline-offset-2 cursor-pointer hover:text-[#7c1d15]"
                        aria-label={`${L.inspectUnit}: ${getLocalizedUnitInfo(lang, state.factions[selectedUnit.ownerId]?.presetId, selectedUnit.type).name}`}
                      >
                        {getLocalizedUnitInfo(lang, state.factions[selectedUnit.ownerId]?.presetId, selectedUnit.type).name} ({Math.ceil(selectedUnit.hp)} HP)
                      </button>
                    )}
                  </div>
                  <p className="font-display italic text-[11px] font-semibold text-[#6b4c2d] leading-snug max-w-[300px] border-l-2 border-[#d49b3e] pl-2 mt-0.5">
                    {wrapQuote(
                      selectedUnit && selectedUnit.ownerId !== 'player'
                        ? F.units[selectedUnit.type]
                        : selectedCity
                        ? F.settlements[state.factions[selectedCity.ownerId].era]
                        : pickTileQuip(selectedTile, state, lang),
                      lang
                    )}
                  </p>
                </div>
              );
            })()}
        </div>

        <div className="turn-tools pointer-events-auto flex flex-col items-end gap-2.5 shrink-0">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={props.onToggleYields}
              aria-pressed={showYields}
              aria-label={L.toggleYields}
              data-tip-title={`${L.toggleYields} (Y)`}
              data-tip-flavor={F.hud.yields}
              className={`cel-btn rounded-full w-8 h-8 p-0 ${showYields ? 'cel-btn-gold' : ''}`}
            >
              <Sprout className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={props.onZoomOut}
              className="cel-btn rounded-full w-8 h-8 p-0"
              aria-label={L.zoomOut}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={props.onZoomIn}
              className="cel-btn rounded-full w-8 h-8 p-0"
              aria-label={L.zoomIn}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          {attention && (
            <button
              type="button"
              onClick={props.onForceEndTurn}
              className="end-shortcut cel-btn rounded-full px-3 py-2 text-xs font-black"
              title="Shift+Enter"
            >
              <Hourglass className="w-3 h-3" />
              <span>{L.endTurnHint}</span>
              <span className="hidden sm:inline">
                {L.turnShort} {state.turn + 1}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={props.onPrimaryTurnButton}
            className={`turn-dial cel-btn rounded-full w-20 h-20 sm:w-23 sm:h-23 flex-col gap-0.5 p-2 text-center leading-tight ${
              attention ? 'cel-btn-emerald' : 'cel-btn-gold animate-glow-pulse'
            }`}
            title="Space / Enter"
          >
            {attention ? (
              <>
                <ArrowRight className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.8]" />
                <span className="text-[10.5px] sm:text-[11px] font-black">
                  {attention.kind === 'unit' ? L.nextUnit : L.cityOrder}
                </span>
              </>
            ) : (
              <>
                <Hourglass className="w-6 h-6 sm:w-7 sm:h-7 stroke-[2.5]" />
                <span className="text-[10px] sm:text-[10.5px] font-black leading-none">{L.nextTurn}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
