import type {
  BuildingId,
  DifficultyId,
  EraId,
  MapSizeId,
  SparkId,
  TechBranchId,
  TribeBuildingMod,
  TribePresetId,
  TribeUnitMod,
  UnitType,
  Yields,
} from './types';

export interface EraDef {
  id: EraId;
  maxSettlements: number;
  maxPop: number;
  canPackCamp: boolean;
  canBuildRoads: boolean;
  canTradeRoutes: boolean;
  hasDepletion: boolean;
  territoryMaxRadius: number;
  sparksRequiredToAdvance: number;
  catalystSpark?: SparkId;
  accent: string;
  badgeBg: string;
  seaTop: string;
  seaBottom: string;
  warmTint: string;
  startYear: number; // negative = BCE
  endYear: number;
  turnSpanStart: number;
  turnSpanEnd: number;
}

export const ERAS: EraDef[] = [
  {
    id: 0,
    maxSettlements: 1,
    maxPop: 2,
    canPackCamp: true,
    canBuildRoads: false,
    canTradeRoutes: false,
    hasDepletion: true,
    territoryMaxRadius: 1,
    sparksRequiredToAdvance: 2,
    catalystSpark: 'grain',
    accent: '#c96f32',
    badgeBg: '#f6d6b0',
    seaTop: '#3e8496',
    seaBottom: '#2d6375',
    warmTint: 'rgba(255, 214, 158, 0.04)',
    startYear: -12000,
    endYear: -5500,
    turnSpanStart: 1,
    turnSpanEnd: 22,
  },
  {
    id: 1,
    maxSettlements: 2,
    maxPop: 5,
    canPackCamp: false,
    canBuildRoads: false,
    canTradeRoutes: false,
    hasDepletion: false,
    territoryMaxRadius: 2,
    sparksRequiredToAdvance: 2,
    catalystSpark: 'bronze_work',
    accent: '#4f9c54',
    badgeBg: '#ccebc4',
    seaTop: '#3c8ea1',
    seaBottom: '#2a6b7d',
    warmTint: 'rgba(255, 240, 190, 0.04)',
    startYear: -5500,
    endYear: -2600,
    turnSpanStart: 22,
    turnSpanEnd: 48,
  },
  {
    id: 2,
    maxSettlements: 4,
    maxPop: 8,
    canPackCamp: false,
    canBuildRoads: true,
    canTradeRoutes: true,
    hasDepletion: false,
    territoryMaxRadius: 2,
    sparksRequiredToAdvance: 2,
    catalystSpark: 'masonry',
    accent: '#cc8c22',
    badgeBg: '#f9e3ad',
    seaTop: '#3b95ad',
    seaBottom: '#266d85',
    warmTint: 'rgba(255, 226, 162, 0.06)',
    startYear: -2600,
    endYear: -800,
    turnSpanStart: 48,
    turnSpanEnd: 75,
  },
  {
    id: 3,
    maxSettlements: 8,
    maxPop: 14,
    canPackCamp: false,
    canBuildRoads: true,
    canTradeRoutes: true,
    hasDepletion: false,
    territoryMaxRadius: 3,
    sparksRequiredToAdvance: 3,
    accent: '#3b6ea8',
    badgeBg: '#c9e0f8',
    seaTop: '#409ec0',
    seaBottom: '#287294',
    warmTint: 'rgba(255, 248, 224, 0.05)',
    startYear: -800,
    endYear: 450,
    turnSpanStart: 75,
    turnSpanEnd: 100,
  },
];

export interface TechBranchDef {
  id: TechBranchId;
  accent: string;
  tint: string;
  order: number;
}

export const TECH_BRANCHES: TechBranchDef[] = [
  { id: 'craft', accent: '#b86826', tint: 'rgba(201, 111, 50, 0.14)', order: 0 },
  { id: 'military', accent: '#9e382e', tint: 'rgba(176, 56, 46, 0.13)', order: 1 },
  { id: 'nature', accent: '#428549', tint: 'rgba(79, 156, 84, 0.13)', order: 2 },
  { id: 'knowledge', accent: '#366399', tint: 'rgba(59, 110, 168, 0.13)', order: 3 },
];

export const TECH_BRANCH_MAP: Record<TechBranchId, TechBranchDef> = Object.fromEntries(
  TECH_BRANCHES.map((b) => [b.id, b])
) as Record<TechBranchId, TechBranchDef>;

export interface SparkDef {
  id: SparkId;
  branch: TechBranchId;
  era: EraId;
  cost: number;
  isCatalyst?: boolean;
  /** Every later technology must be reachable from an earlier discovery. */
  requires?: SparkId[];
  /** Visual tier column (0..) and lane row (0..2) inside its thematic tree. */
  col: number;
  lane: number;
}

export const SPARKS: SparkDef[] = [
  // =========================================================================
  // 1. CRAFT, WHEEL & COMMERCE (10 techs) — includes Wheel -> Pottery branch
  // =========================================================================
  { id: 'fire', branch: 'craft', era: 0, cost: 28, col: 0, lane: 1 },
  { id: 'basketry', branch: 'craft', era: 0, cost: 34, requires: ['fire'], col: 1, lane: 2 },
  { id: 'carpentry', branch: 'craft', era: 1, cost: 56, requires: ['fire'], col: 1, lane: 0 },
  { id: 'wheel', branch: 'craft', era: 1, cost: 66, requires: ['carpentry'], col: 2, lane: 0 },
  { id: 'pottery', branch: 'craft', era: 1, cost: 72, requires: ['basketry', 'wheel'], col: 3, lane: 1 },
  { id: 'sailing', branch: 'craft', era: 2, cost: 125, requires: ['wheel'], col: 4, lane: 0 },
  { id: 'kiln_glaze', branch: 'craft', era: 2, cost: 115, requires: ['pottery'], col: 4, lane: 2 },
  { id: 'weights', branch: 'craft', era: 2, cost: 140, requires: ['pottery', 'sailing'], col: 5, lane: 1 },
  { id: 'coinage', branch: 'craft', era: 3, cost: 210, requires: ['weights'], col: 6, lane: 0 },
  { id: 'guilds', branch: 'craft', era: 3, cost: 235, requires: ['kiln_glaze', 'weights'], col: 6, lane: 2 },

  // =========================================================================
  // 2. HUNTING, ARMS & FORTIFICATION (10 techs) — includes Bow -> ... -> Swordsmithing
  // =========================================================================
  { id: 'tracking', branch: 'military', era: 0, cost: 30, col: 0, lane: 1 },
  { id: 'flint', branch: 'military', era: 0, cost: 36, requires: ['tracking'], col: 1, lane: 1 },
  { id: 'bow', branch: 'military', era: 1, cost: 62, requires: ['flint'], col: 2, lane: 0 },
  { id: 'leather_armor', branch: 'military', era: 1, cost: 68, requires: ['flint'], col: 2, lane: 2 },
  { id: 'bronze_work', branch: 'military', era: 1, cost: 96, isCatalyst: true, requires: ['bow', 'leather_armor'], col: 3, lane: 1 },
  { id: 'masonry', branch: 'military', era: 2, cost: 145, isCatalyst: true, requires: ['bronze_work'], col: 4, lane: 2 },
  { id: 'iron_craft', branch: 'military', era: 3, cost: 195, requires: ['bronze_work'], col: 4, lane: 0 },
  { id: 'swordsmithing', branch: 'military', era: 3, cost: 230, requires: ['iron_craft'], col: 5, lane: 0 },
  { id: 'architecture', branch: 'military', era: 3, cost: 245, requires: ['masonry'], col: 5, lane: 2 },
  { id: 'tactics', branch: 'military', era: 3, cost: 275, requires: ['swordsmithing', 'architecture'], col: 6, lane: 1 },

  // =========================================================================
  // 3. AGRICULTURE, NATURE & WATER (9 techs)
  // =========================================================================
  { id: 'hideworking', branch: 'nature', era: 0, cost: 32, col: 0, lane: 1 },
  { id: 'herbalism', branch: 'nature', era: 0, cost: 36, requires: ['hideworking'], col: 1, lane: 0 },
  { id: 'grain', branch: 'nature', era: 0, cost: 44, isCatalyst: true, requires: ['hideworking'], col: 1, lane: 2 },
  { id: 'husbandry', branch: 'nature', era: 1, cost: 66, requires: ['hideworking', 'herbalism'], col: 2, lane: 0 },
  { id: 'irrigation', branch: 'nature', era: 1, cost: 72, requires: ['grain'], col: 2, lane: 2 },
  { id: 'fermentation', branch: 'nature', era: 2, cost: 130, requires: ['husbandry', 'irrigation'], col: 3, lane: 0 },
  { id: 'calendar', branch: 'nature', era: 2, cost: 120, requires: ['irrigation'], col: 3, lane: 2 },
  { id: 'watermill', branch: 'nature', era: 3, cost: 205, requires: ['calendar', 'fermentation'], col: 4, lane: 1 },
  { id: 'agronomy', branch: 'nature', era: 3, cost: 245, requires: ['calendar', 'watermill'], col: 5, lane: 1 },

  // =========================================================================
  // 4. CULTURE, WRITING & KNOWLEDGE (9 techs)
  // =========================================================================
  { id: 'oral_tradition', branch: 'knowledge', era: 0, cost: 30, col: 0, lane: 1 },
  { id: 'star_lore', branch: 'knowledge', era: 0, cost: 38, requires: ['oral_tradition'], col: 1, lane: 1 },
  { id: 'megaliths', branch: 'knowledge', era: 1, cost: 70, requires: ['oral_tradition', 'star_lore'], col: 2, lane: 1 },
  { id: 'writing', branch: 'knowledge', era: 2, cost: 125, requires: ['megaliths'], col: 3, lane: 0 },
  { id: 'law_codes', branch: 'knowledge', era: 2, cost: 135, requires: ['megaliths'], col: 3, lane: 2 },
  { id: 'diplomacy_lore', branch: 'knowledge', era: 2, cost: 145, requires: ['writing', 'law_codes'], col: 4, lane: 1 },
  { id: 'theatre', branch: 'knowledge', era: 3, cost: 210, requires: ['writing'], col: 5, lane: 0 },
  { id: 'mathematics', branch: 'knowledge', era: 3, cost: 220, requires: ['writing', 'law_codes'], col: 5, lane: 2 },
  { id: 'philosophy', branch: 'knowledge', era: 3, cost: 280, requires: ['theatre', 'mathematics', 'diplomacy_lore'], col: 6, lane: 1 },
];

export const SPARK_MAP: Record<SparkId, SparkDef> = Object.fromEntries(
  SPARKS.map((s) => [s.id, s])
) as Record<SparkId, SparkDef>;

export interface UnitDef {
  type: UnitType;
  era: EraId;
  cost: number;
  goldCost?: number;
  maxHp: number;
  moves: number;
  strength: number;
  ranged?: number;
  range?: number;
  vision: number;
  charges?: number;
  canForage?: boolean;
  canFound?: boolean;
  canImprove?: boolean;
  canTrade?: boolean;
  isCivilian?: boolean;
  isWild?: boolean;
  requiredSpark?: SparkId;
  obsoleteEra?: EraId;
}

export const UNITS: Record<UnitType, UnitDef> = {
  forager: {
    type: 'forager',
    era: 0,
    cost: 20,
    maxHp: 50,
    moves: 2,
    strength: 7,
    vision: 2,
    canForage: true,
    obsoleteEra: 2,
  },
  hunter: {
    type: 'hunter',
    era: 0,
    cost: 26,
    goldCost: 56,
    maxHp: 70,
    moves: 2,
    strength: 15,
    vision: 2,
    canForage: true,
    obsoleteEra: 2,
  },
  migrant: {
    type: 'migrant',
    era: 0,
    cost: 999,
    maxHp: 60,
    moves: 3,
    strength: 0,
    vision: 2,
    canFound: true,
    isCivilian: true,
  },
  artisan: {
    type: 'artisan',
    era: 1,
    cost: 32,
    goldCost: 68,
    maxHp: 45,
    moves: 2,
    strength: 0,
    vision: 2,
    charges: 3,
    canImprove: true,
    isCivilian: true,
  },
  pioneer: {
    type: 'pioneer',
    era: 1,
    cost: 52,
    goldCost: 115,
    maxHp: 50,
    moves: 2,
    strength: 0,
    vision: 2,
    canFound: true,
    isCivilian: true,
  },
  spearman: {
    type: 'spearman',
    era: 2,
    cost: 44,
    goldCost: 92,
    maxHp: 90,
    moves: 2,
    strength: 24,
    vision: 2,
    obsoleteEra: 3,
  },
  archer: {
    type: 'archer',
    era: 2,
    cost: 46,
    goldCost: 98,
    maxHp: 68,
    moves: 2,
    strength: 12,
    ranged: 22,
    range: 2,
    vision: 2,
    requiredSpark: 'bow',
  },
  caravan: {
    type: 'caravan',
    era: 2,
    cost: 42,
    goldCost: 86,
    maxHp: 55,
    moves: 3,
    strength: 0,
    vision: 2,
    canTrade: true,
    isCivilian: true,
  },
  legionary: {
    type: 'legionary',
    era: 3,
    cost: 66,
    goldCost: 140,
    maxHp: 110,
    moves: 2,
    strength: 35,
    vision: 2,
    requiredSpark: 'swordsmithing',
  },
  catapult: {
    type: 'catapult',
    era: 3,
    cost: 76,
    goldCost: 160,
    maxHp: 75,
    moves: 2,
    strength: 13,
    ranged: 38,
    range: 2,
    vision: 2,
    requiredSpark: 'architecture',
  },
  wolf: {
    type: 'wolf',
    era: 0,
    cost: 999,
    maxHp: 40,
    moves: 2,
    strength: 10,
    vision: 2,
    isWild: true,
  },
  wild_mammoth: {
    type: 'wild_mammoth',
    era: 0,
    cost: 999,
    maxHp: 64,
    moves: 1,
    strength: 13,
    vision: 1,
    isWild: true,
  },
  raider: {
    type: 'raider',
    era: 2,
    cost: 999,
    maxHp: 74,
    moves: 2,
    strength: 20,
    vision: 2,
    isWild: true,
  },
};

export const TRAINABLE_UNITS: UnitType[] = [
  'forager',
  'hunter',
  'artisan',
  'pioneer',
  'spearman',
  'archer',
  'caravan',
  'legionary',
  'catapult',
];

export interface BuildingDef {
  id: BuildingId;
  era: EraId;
  cost: number;
  goldCost?: number;
  yields: Partial<Yields>;
  defenseBonus?: number;
  canCityStrike?: boolean;
  popCapBonus?: number;
  requiredSpark?: SparkId;
  isWonder?: boolean;
  scoreBonus?: number;
}

export const MAX_HEX_BUILDINGS = 3;

export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  totem: {
    id: 'totem',
    era: 0,
    cost: 20,
    yields: { lore: 2 },
    scoreBonus: 15,
  },
  drying_rack: {
    id: 'drying_rack',
    era: 0,
    cost: 20,
    yields: { food: 2, prod: 1 },
    scoreBonus: 12,
  },
  fire_pit: {
    id: 'fire_pit',
    era: 0,
    cost: 22,
    yields: { food: 1, prod: 1, lore: 1 },
    defenseBonus: 10,
    requiredSpark: 'fire',
    scoreBonus: 16,
  },
  basket_store: {
    id: 'basket_store',
    era: 0,
    cost: 24,
    yields: { food: 2, gold: 1 },
    requiredSpark: 'basketry',
    scoreBonus: 18,
  },
  flint_knapper: {
    id: 'flint_knapper',
    era: 0,
    cost: 26,
    yields: { prod: 2, lore: 1 },
    requiredSpark: 'flint',
    scoreBonus: 20,
  },
  smoke_lodge: {
    id: 'smoke_lodge',
    era: 0,
    cost: 26,
    yields: { food: 1, prod: 1, gold: 2 },
    defenseBonus: 15,
    requiredSpark: 'hideworking',
    scoreBonus: 20,
  },
  granary: {
    id: 'granary',
    era: 1,
    cost: 34,
    goldCost: 78,
    yields: { food: 3 },
    popCapBonus: 1,
    requiredSpark: 'pottery',
    scoreBonus: 25,
  },
  canal: {
    id: 'canal',
    era: 1,
    cost: 36,
    goldCost: 82,
    yields: { food: 2, prod: 1 },
    requiredSpark: 'irrigation',
    scoreBonus: 26,
  },
  kraal: {
    id: 'kraal',
    era: 1,
    cost: 36,
    goldCost: 82,
    yields: { food: 2, gold: 2 },
    requiredSpark: 'husbandry',
    scoreBonus: 26,
  },
  megalith: {
    id: 'megalith',
    era: 1,
    cost: 42,
    yields: { lore: 3 },
    requiredSpark: 'megaliths',
    scoreBonus: 40,
  },
  carpenter: {
    id: 'carpenter',
    era: 1,
    cost: 38,
    goldCost: 86,
    yields: { prod: 3, gold: 1 },
    requiredSpark: 'carpentry',
    scoreBonus: 28,
  },
  palisade: {
    id: 'palisade',
    era: 1,
    cost: 34,
    goldCost: 78,
    yields: {},
    defenseBonus: 35,
    canCityStrike: true,
    scoreBonus: 20,
  },
  kiln: {
    id: 'kiln',
    era: 1,
    cost: 42,
    goldCost: 94,
    yields: { prod: 2, lore: 2 },
    requiredSpark: 'bronze_work',
    scoreBonus: 32,
  },
  foundry: {
    id: 'foundry',
    era: 2,
    cost: 54,
    goldCost: 118,
    yields: { prod: 4 },
    scoreBonus: 35,
  },
  agora: {
    id: 'agora',
    era: 2,
    cost: 52,
    goldCost: 112,
    yields: { gold: 5, food: 1 },
    scoreBonus: 35,
  },
  tablet_house: {
    id: 'tablet_house',
    era: 2,
    cost: 58,
    goldCost: 128,
    yields: { lore: 4 },
    requiredSpark: 'writing',
    scoreBonus: 45,
  },
  ramparts: {
    id: 'ramparts',
    era: 2,
    cost: 56,
    goldCost: 122,
    yields: { prod: 1 },
    defenseBonus: 60,
    canCityStrike: true,
    scoreBonus: 35,
  },
  aqueduct: {
    id: 'aqueduct',
    era: 3,
    cost: 76,
    goldCost: 162,
    yields: { food: 5, prod: 2 },
    popCapBonus: 3,
    scoreBonus: 55,
  },
  academy: {
    id: 'academy',
    era: 3,
    cost: 82,
    goldCost: 176,
    yields: { lore: 6, gold: 2 },
    scoreBonus: 65,
  },
  wonder_library: {
    id: 'wonder_library',
    era: 3,
    cost: 140,
    yields: { lore: 10, gold: 4 },
    isWonder: true,
    scoreBonus: 220,
  },
  wonder_citadel: {
    id: 'wonder_citadel',
    era: 3,
    cost: 140,
    yields: { prod: 10, lore: 3 },
    defenseBonus: 80,
    canCityStrike: true,
    isWonder: true,
    scoreBonus: 220,
  },
  wonder_forum: {
    id: 'wonder_forum',
    era: 3,
    cost: 140,
    yields: { gold: 14, food: 6, lore: 4 },
    isWonder: true,
    scoreBonus: 220,
  },
};

export const BUILDING_ORDER: BuildingId[] = [
  'totem',
  'drying_rack',
  'fire_pit',
  'basket_store',
  'flint_knapper',
  'smoke_lodge',
  'granary',
  'canal',
  'kraal',
  'megalith',
  'carpenter',
  'palisade',
  'kiln',
  'foundry',
  'agora',
  'tablet_house',
  'ramparts',
  'aqueduct',
  'academy',
  'wonder_library',
  'wonder_citadel',
  'wonder_forum',
];

export interface TribePreset {
  id: TribePresetId;
  color: string;
  colorLight: string;
  colorDark: string;
  accent: string;
  names: string[];
}

export const TRIBE_UNIT_MODS: Record<TribePresetId, Partial<Record<UnitType, TribeUnitMod>>> = {
  sylvanii: {
    forager: { costDelta: -2, movesDelta: 1, forageRiverOrPlainsBonus: 2 },
    artisan: { chargesDelta: 1, movesDelta: 1 },
  },
  solarii: {
    caravan: { movesDelta: 1, routeGoldBonus: 3, routeLoreBonus: 1 },
    archer: { rangedDelta: 4, visionDelta: 1 },
  },
  ferran: {
    spearman: { maxHpDelta: 15, strengthDelta: 3, healOnKill: 10 },
    hunter: { strengthDelta: 1, movesDelta: 1 },
  },
};

export const TRIBE_BUILDING_MODS: Record<TribePresetId, Partial<Record<BuildingId, TribeBuildingMod>>> = {
  sylvanii: {
    granary: { costDelta: -2, yieldsBonus: { food: 2 }, popCapBonusDelta: 1, scoreBonusDelta: 10 },
    tablet_house: { yieldsBonus: { lore: 2, prod: 1 }, culturePerTurnBonus: 2, scoreBonusDelta: 15 },
  },
  solarii: {
    agora: { yieldsBonus: { gold: 4, lore: 1, food: 1 }, scoreBonusDelta: 15 },
    foundry: { yieldsBonus: { prod: 1, gold: 2 }, scoreBonusDelta: 15 },
  },
  ferran: {
    palisade: { defenseBonusDelta: 25, yieldsBonus: { prod: 2 }, cityStrikeBonus: 6, scoreBonusDelta: 10 },
    ramparts: { defenseBonusDelta: 30, yieldsBonus: { prod: 2 }, cityStrikeBonus: 10, scoreBonusDelta: 15 },
  },
};

export function getTribeUnitMod(tribeId: TribePresetId | undefined, type: UnitType): TribeUnitMod | undefined {
  return tribeId ? TRIBE_UNIT_MODS[tribeId]?.[type] : undefined;
}

export function getTribeBuildingMod(tribeId: TribePresetId | undefined, id: BuildingId): TribeBuildingMod | undefined {
  return tribeId ? TRIBE_BUILDING_MODS[tribeId]?.[id] : undefined;
}

export function getEffectiveUnitDef(tribeId: TribePresetId | undefined, type: UnitType): UnitDef {
  const base = UNITS[type];
  const mod = getTribeUnitMod(tribeId, type);
  if (!mod) return base;
  return {
    ...base,
    cost: Math.max(8, base.cost + (mod.costDelta ?? 0)),
    goldCost: base.goldCost !== undefined ? Math.max(12, base.goldCost + (mod.goldCostDelta ?? 0)) : undefined,
    maxHp: base.maxHp + (mod.maxHpDelta ?? 0),
    moves: base.moves + (mod.movesDelta ?? 0),
    strength: base.strength + (mod.strengthDelta ?? 0),
    ranged: base.ranged !== undefined ? base.ranged + (mod.rangedDelta ?? 0) : undefined,
    vision: base.vision + (mod.visionDelta ?? 0),
    charges: base.charges !== undefined ? base.charges + (mod.chargesDelta ?? 0) : mod.chargesDelta,
  };
}

export function getEffectiveBuildingDef(tribeId: TribePresetId | undefined, id: BuildingId): BuildingDef {
  const base = BUILDINGS[id];
  const mod = getTribeBuildingMod(tribeId, id);
  if (!mod) return base;
  const yb = mod.yieldsBonus;
  return {
    ...base,
    cost: Math.max(8, base.cost + (mod.costDelta ?? 0)),
    goldCost: base.goldCost !== undefined ? Math.max(15, base.goldCost + (mod.goldCostDelta ?? 0)) : undefined,
    yields: yb
      ? {
          food: (base.yields.food ?? 0) + (yb.food ?? 0) || undefined,
          prod: (base.yields.prod ?? 0) + (yb.prod ?? 0) || undefined,
          lore: (base.yields.lore ?? 0) + (yb.lore ?? 0) || undefined,
          gold: (base.yields.gold ?? 0) + (yb.gold ?? 0) || undefined,
        }
      : base.yields,
    defenseBonus:
      base.defenseBonus !== undefined || mod.defenseBonusDelta !== undefined
        ? (base.defenseBonus ?? 0) + (mod.defenseBonusDelta ?? 0)
        : undefined,
    popCapBonus:
      base.popCapBonus !== undefined || mod.popCapBonusDelta !== undefined
        ? (base.popCapBonus ?? 0) + (mod.popCapBonusDelta ?? 0)
        : undefined,
    scoreBonus:
      base.scoreBonus !== undefined || mod.scoreBonusDelta !== undefined
        ? (base.scoreBonus ?? 0) + (mod.scoreBonusDelta ?? 0)
        : undefined,
  };
}

export const TRIBE_PRESETS: Record<TribePresetId, TribePreset> = {
  solarii: {
    id: 'solarii',
    color: '#d97a1e',
    colorLight: '#f7b955',
    colorDark: '#8c470b',
    accent: '#ffe89c',
    names: ['Tyr', 'Sydon', 'Byblos', 'Kartagina', 'Ugarit', 'Arwad', 'Kition', 'Berut'],
  },
  sylvanii: {
    id: 'sylvanii',
    color: '#348a54',
    colorLight: '#6bc987',
    colorDark: '#1b5731',
    accent: '#d8f7b8',
    names: ['Ur', 'Uruk', 'Eridu', 'Lagasz', 'Kisz', 'Nippur', 'Larsa', 'Sippar'],
  },
  ferran: {
    id: 'ferran',
    color: '#3967a6',
    colorLight: '#6ca0e6',
    colorDark: '#1e3e6b',
    accent: '#c9e2ff',
    names: ['Bibrakte', 'Alesia', 'Gergowia', 'Biskupin', 'Hallstatt', 'Manching', 'Heuneburg', 'Segedunum'],
  },
};

export const MAP_SIZES: Record<MapSizeId, { width: number; height: number; wildCount: number; relicCount: number }> = {
  compact: { width: 14, height: 10, wildCount: 4, relicCount: 5 },
  standard: { width: 17, height: 12, wildCount: 6, relicCount: 7 },
  expansive: { width: 21, height: 14, wildCount: 9, relicCount: 10 },
};

export const DIFFICULTIES: Record<DifficultyId, { aiYieldMult: number; aiAggro: number; wildAggro: number; startLore: number }> = {
  peaceful: { aiYieldMult: 0.78, aiAggro: 0.2, wildAggro: 0.35, startLore: 2 },
  balanced: { aiYieldMult: 0.96, aiAggro: 0.55, wildAggro: 0.6, startLore: 0 },
  fierce: { aiYieldMult: 1.18, aiAggro: 0.85, wildAggro: 0.8, startLore: 0 },
};

export const MAX_TURNS = 100;
export const SAVE_VERSION = 1;
export const MANUAL_SLOT_COUNT = 5;
