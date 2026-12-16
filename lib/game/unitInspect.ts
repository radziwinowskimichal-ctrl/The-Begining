import {
  getEffectiveUnitDef,
  getTribeUnitMod,
  TRIBE_PRESETS,
} from './data';
import { getTileDefensePct, getUnitCombatStrength } from './engine';
import { FLAVOR } from './flavor';
import { hexKey } from './hex';
import { fmt, getLocalizedUnitInfo, LOCALES } from './i18n';
import { getUnitVision } from './mapGen';
import type { GameState, Language, TerrainType, Unit, UnitType } from './types';

export type UnitAnimProfile =
  | 'warrior'
  | 'ranged'
  | 'scout'
  | 'artisan'
  | 'caravan'
  | 'siege'
  | 'beast';

export type UnitInspectStatus =
  | 'fortified'
  | 'autoExplore'
  | 'marching'
  | 'ready'
  | 'exhausted';

export interface UnitInspectSummary {
  unitId: string;
  unitType: UnitType;
  name: string;
  role: string;
  isTribeUnique: boolean;
  tribeName: string;
  tribeAccent: string;
  eraName: string;
  flavorQuote: string;
  hp: number;
  maxHp: number;
  hpPct: number;
  moves: number;
  maxMoves: number;
  vision: number;
  isCombat: boolean;
  isRanged: boolean;
  combatStrength: number;
  meleeStrength: number;
  rangedStrength: number | null;
  range: number | null;
  defenseBonusPct: number;
  terrain: TerrainType;
  terrainLabel: string;
  resourceLabel: string | null;
  hasRiver: boolean;
  inSettlementName: string | null;
  level: number;
  maxLevel: number;
  xp: number;
  xpToNext: number;
  xpPct: number;
  charges: number | null;
  status: UnitInspectStatus;
  statusLabel: string;
  abilities: string[];
  animProfile: UnitAnimProfile;
}

export const UNIT_MAX_LEVEL = 4;

export function getUnitAnimProfile(type: UnitType): UnitAnimProfile {
  switch (type) {
    case 'spearman':
    case 'legionary':
    case 'hunter':
    case 'raider':
      return 'warrior';
    case 'archer':
      return 'ranged';
    case 'catapult':
      return 'siege';
    case 'artisan':
      return 'artisan';
    case 'caravan':
      return 'caravan';
    case 'wolf':
    case 'wild_mammoth':
      return 'beast';
    case 'forager':
    case 'pioneer':
    case 'migrant':
    default:
      return 'scout';
  }
}

export function getUnitXpThreshold(level: number): number {
  if (level >= UNIT_MAX_LEVEL) return 0;
  return Math.max(1, level) * 28;
}

export function buildUnitInspectSummary(
  state: GameState,
  unit: Unit,
  lang: Language
): UnitInspectSummary {
  const L = LOCALES[lang];
  const F = FLAVOR[lang];
  const owner = state.factions[unit.ownerId];
  const presetId = owner && owner.id !== 'wild' ? owner.presetId : undefined;
  const info = getLocalizedUnitInfo(lang, presetId, unit.type);
  const def = getEffectiveUnitDef(presetId, unit.type);
  const mod = getTribeUnitMod(presetId, unit.type);
  const tile = state.tiles[hexKey(unit.q, unit.r)];
  const settlement = state.settlements.find((s) => s.q === unit.q && s.r === unit.r);

  const isRanged = Boolean(def.ranged && def.ranged > 0);
  const meleeStrength = def.strength > 0 ? Math.round(getUnitCombatStrength(state, unit, false)) : 0;
  const rangedStrength = isRanged ? Math.round(getUnitCombatStrength(state, unit, true)) : null;
  const combatStrength = isRanged ? (rangedStrength ?? meleeStrength) : meleeStrength;
  const isCombat = def.strength > 0 || isRanged;
  const defenseBonusPct = getTileDefensePct(tile, unit.fortified);
  const vision = getUnitVision(state, unit, tile);

  const xpToNext = getUnitXpThreshold(unit.level);
  const xpPct =
    unit.level >= UNIT_MAX_LEVEL
      ? 100
      : xpToNext > 0
      ? Math.max(0, Math.min(100, Math.round((unit.xp / xpToNext) * 100)))
      : 0;

  let status: UnitInspectStatus = 'ready';
  let statusLabel = L.unitStatusReady;
  if (unit.fortified) {
    status = 'fortified';
    statusLabel = L.fortified;
  } else if (unit.autoExplore) {
    status = 'autoExplore';
    statusLabel = L.actAutoExplore;
  } else if (unit.marchTo) {
    status = 'marching';
    statusLabel = L.marching;
  } else if (unit.moves <= 0) {
    status = 'exhausted';
    statusLabel = L.unitStatusExhausted;
  }

  const abilities: string[] = [];
  if (def.canForage) abilities.push(L.actForage);
  if (def.canFound) abilities.push(unit.type === 'migrant' ? L.actFoundCamp : L.actFoundCity);
  if (def.canImprove) abilities.push(L.actImprove);
  if (def.canTrade) abilities.push(L.actTradeRoute);
  if (isRanged && def.range) {
    abilities.push(`${L.ranged} (${def.range})`);
  }

  if (mod) {
    if (mod.forageRiverOrPlainsBonus) {
      abilities.push(fmt(L.unitPerkForageBonus, mod.forageRiverOrPlainsBonus));
    }
    if (mod.healOnKill) {
      abilities.push(fmt(L.unitPerkHealOnKill, mod.healOnKill));
    }
    if (mod.routeGoldBonus || mod.routeLoreBonus) {
      const parts: string[] = [];
      if (mod.routeGoldBonus) parts.push(`+${mod.routeGoldBonus} ${L.gold}`);
      if (mod.routeLoreBonus) parts.push(`+${mod.routeLoreBonus} ${L.lore}`);
      abilities.push(parts.join(' · '));
    }
    if (mod.visionDelta) {
      abilities.push(`+${mod.visionDelta} ${L.unitVision}`);
    }
    if (mod.chargesDelta) {
      abilities.push(`+${mod.chargesDelta} ${L.charges}`);
    }
  }

  const tribeAccent =
    owner?.accent ?? (presetId ? TRIBE_PRESETS[presetId].accent : '#c78c32');
  const tribeName = owner?.name ?? L.eras[def.era].name;

  return {
    unitId: unit.id,
    unitType: unit.type,
    name: info.name,
    role: info.role,
    isTribeUnique: info.isTribeUnique,
    tribeName,
    tribeAccent,
    eraName: L.eras[def.era].name,
    flavorQuote: lang === 'en' ? `“${F.units[unit.type]}”` : `„${F.units[unit.type]}”`,
    hp: Math.ceil(unit.hp),
    maxHp: unit.maxHp,
    hpPct: Math.max(0, Math.min(100, Math.round((unit.hp / Math.max(1, unit.maxHp)) * 100))),
    moves: unit.moves,
    maxMoves: unit.maxMoves,
    vision,
    isCombat,
    isRanged,
    combatStrength,
    meleeStrength,
    rangedStrength,
    range: def.range ?? null,
    defenseBonusPct,
    terrain: tile?.terrain ?? 'plains',
    terrainLabel: tile ? L.terrains[tile.terrain] : L.terrains.plains,
    resourceLabel: tile?.resource ? L.resources[tile.resource] : null,
    hasRiver: Boolean(tile?.hasRiver),
    inSettlementName: settlement?.name ?? null,
    level: unit.level,
    maxLevel: UNIT_MAX_LEVEL,
    xp: unit.xp,
    xpToNext,
    xpPct,
    charges: def.canImprove ? unit.charges : null,
    status,
    statusLabel,
    abilities,
    animProfile: getUnitAnimProfile(unit.type),
  };
}
