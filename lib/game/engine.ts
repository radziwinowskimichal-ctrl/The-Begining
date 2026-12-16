import type {
  BuildingId,
  CombatPreview,
  EraId,
  Faction,
  FactionId,
  GameState,
  HexCoord,
  ImprovementType,
  Language,
  ProductionItem,
  ScoreBreakdown,
  Settlement,
  SparkId,
  Tile,
  Unit,
  UnitType,
  VictoryType,
  VisualEffectsBus,
  Yields,
} from './types';
import {
  BUILDINGS,
  DIFFICULTIES,
  ERAS,
  getEffectiveBuildingDef,
  getEffectiveUnitDef,
  getTribeBuildingMod,
  getTribeUnitMod,
  MAP_SIZES,
  MAX_HEX_BUILDINGS,
  SPARK_MAP,
  SPARKS,
  TRAINABLE_UNITS,
  UNITS,
  type SparkDef,
} from './data';
import {
  computeUnitReach,
  findLandPath,
  getHexesInRange,
  getNeighbors,
  hexDist,
  hexKey,
  isHostileTo,
  isPassableLand,
  planRoutes,
  type MarchStep,
} from './hex';
import { fmt, getLocalizedBuildingInfo, getLocalizedUnitInfo, LOCALES } from './i18n';
import { getUnitVision, nextCityName, recomputePlayerVisibility, revealAround } from './mapGen';

function allocId(state: GameState, prefix: string): string {
  return `${prefix}_${state.nextEntityId++}`;
}

export function getSettlementMaxPop(state: GameState, settlement: Settlement): number {
  const faction = state.factions[settlement.ownerId];
  let cap = ERAS[faction.era].maxPop + (faction.sparks.includes('agronomy') ? 1 : 0);
  for (const bId of settlement.buildings) {
    cap += getEffectiveBuildingDef(faction.presetId, bId).popCapBonus ?? 0;
  }
  return cap;
}

export function getSettlementCount(state: GameState, fid: FactionId): number {
  return state.settlements.filter((s) => s.ownerId === fid).length;
}

export function getMaxSettlements(state: GameState, fid: FactionId): number {
  return ERAS[state.factions[fid].era].maxSettlements;
}

export function getSparkCost(faction: Faction, sparkId: SparkId): number {
  const base = SPARK_MAP[sparkId].cost;
  return faction.eurekas.includes(sparkId) ? Math.max(6, Math.round(base * 0.7)) : base;
}

export function getTechPrerequisites(id: SparkId): SparkId[] {
  return SPARK_MAP[id]?.requires ?? [];
}

export function getMissingTechPrerequisites(faction: Faction, id: SparkId): SparkId[] {
  return getTechPrerequisites(id).filter((req) => !faction.sparks.includes(req));
}

export function getTechProgress(faction: Faction, sparkId: SparkId): number {
  if (faction.sparks.includes(sparkId)) return getSparkCost(faction, sparkId);
  return Math.max(0, faction.researchProgress?.[sparkId] ?? 0);
}

export function getTechRemainingLore(faction: Faction, sparkId: SparkId): number {
  if (faction.sparks.includes(sparkId)) return 0;
  return Math.max(0, getSparkCost(faction, sparkId) - getTechProgress(faction, sparkId));
}

export function getTechTurnsEstimate(
  faction: Faction,
  sparkId: SparkId,
  loreIncome: number
): { exact: number; whole: number; remaining: number; cost: number; progress: number } | null {
  const def = SPARK_MAP[sparkId];
  if (!def) return null;
  const cost = getSparkCost(faction, sparkId);
  const progress = Math.min(cost, getTechProgress(faction, sparkId));
  const remaining = Math.max(0, cost - progress);
  if (faction.sparks.includes(sparkId)) {
    return { exact: 0, whole: 0, remaining: 0, cost, progress: cost };
  }
  if (loreIncome <= 0) return null;
  const exact = Number((remaining / loreIncome).toFixed(1));
  return {
    exact,
    whole: Math.max(1, Math.ceil(remaining / loreIncome)),
    remaining,
    cost,
    progress,
  };
}

export function formatTechTurns(exact: number, lang: Language): string {
  if (exact <= 0) return '1';
  const roundedInt = Math.round(exact);
  if (Math.abs(exact - roundedInt) < 0.05) {
    return String(Math.max(1, roundedInt));
  }
  const str = exact.toFixed(1);
  return lang === 'en' ? str : str.replace('.', ',');
}

export function canQueueResearch(faction: Faction, id: SparkId): boolean {
  const def = SPARK_MAP[id];
  if (!def) return false;
  return def.era <= faction.era && !faction.sparks.includes(id);
}

export function canUnlockSpark(faction: Faction, id: SparkId): boolean {
  const def = SPARK_MAP[id];
  if (!def) return false;
  return def.era <= faction.era
    && !faction.sparks.includes(id)
    && getMissingTechPrerequisites(faction, id).length === 0
    && faction.lore >= getTechRemainingLore(faction, id);
}

/** Transitive prerequisites, oldest first. Used by research queue pathing, AI, and legacy-save repair. */
export function getTechPrerequisiteChain(id: SparkId): SparkId[] {
  const ordered: SparkId[] = [];
  const visiting = new Set<SparkId>();
  const visit = (current: SparkId) => {
    if (visiting.has(current) || !SPARK_MAP[current]) return;
    visiting.add(current);
    for (const prerequisite of getTechPrerequisites(current)) visit(prerequisite);
    if (!ordered.includes(current)) ordered.push(current);
  };
  visit(id);
  return ordered.filter((tech) => tech !== id);
}

export const MAX_RESEARCH_QUEUE = 10;

/** Keep saves from before prerequisites valid by restoring missing links and cleaning research queue. */
export function normalizeResearch(faction: Faction): void {
  faction.sparks = faction.sparks.filter((id) => Boolean(SPARK_MAP[id]));
  const owned = new Set(faction.sparks);
  const add = (id: SparkId) => {
    if (!SPARK_MAP[id]) return;
    for (const prerequisite of getTechPrerequisites(id)) {
      if (!SPARK_MAP[prerequisite]) continue;
      if (!owned.has(prerequisite)) {
        owned.add(prerequisite);
        faction.sparks.push(prerequisite);
      }
      add(prerequisite);
    }
  };
  for (const id of [...faction.sparks]) add(id);

  if (!faction.researchProgress || typeof faction.researchProgress !== 'object') {
    faction.researchProgress = {};
  }
  for (const k of Object.keys(faction.researchProgress) as SparkId[]) {
    if (!SPARK_MAP[k] || owned.has(k)) {
      delete faction.researchProgress[k];
    }
  }

  const rawQueue = Array.isArray(faction.researchQueue) ? faction.researchQueue : [];
  const seen = new Set<SparkId>();
  const cleanedQueue: SparkId[] = [];
  for (const id of rawQueue) {
    if (!SPARK_MAP[id] || owned.has(id) || seen.has(id) || SPARK_MAP[id].era > faction.era) continue;
    seen.add(id);
    cleanedQueue.push(id);
  }
  faction.researchQueue = cleanedQueue.slice(0, MAX_RESEARCH_QUEUE);

  let active = faction.activeResearch ?? null;
  if (
    active &&
    (!SPARK_MAP[active] || owned.has(active) || SPARK_MAP[active].era > faction.era || getMissingTechPrerequisites(faction, active).length > 0)
  ) {
    active = null;
  }
  if (active) {
    faction.researchQueue = faction.researchQueue.filter((q) => q !== active);
  } else {
    const idx = faction.researchQueue.findIndex((q) => getMissingTechPrerequisites(faction, q).length === 0);
    if (idx >= 0) {
      active = faction.researchQueue.splice(idx, 1)[0];
    }
  }
  faction.activeResearch = active;
}

export function getGoldPrice(faction: Faction, base: number | undefined) {
  return base && faction.sparks.includes('coinage') ? Math.round(base * 0.8) : base;
}

function getUnitBaseMaxHp(faction: Faction, type: UnitType): number {
  const def = getEffectiveUnitDef(faction.presetId, type);
  return def.maxHp + (!def.isCivilian && faction.sparks.includes('leather_armor') ? 15 : 0);
}

function getUnitStartingCharges(faction: Faction, type: UnitType): number {
  const def = getEffectiveUnitDef(faction.presetId, type);
  if (type !== 'artisan') return def.charges ?? 0;
  return (def.charges ?? 0) + (faction.sparks.includes('carpentry') ? 1 : 0) + (faction.sparks.includes('guilds') ? 1 : 0);
}

function getMaxMoves(faction: Faction, type: UnitType): number {
  const def = getEffectiveUnitDef(faction.presetId, type);
  let moves = def.moves;
  if (type === 'caravan' && faction.sparks.includes('wheel')) moves++;
  if (def.canFound && faction.sparks.includes('hideworking')) moves++;
  if (!def.isCivilian && faction.sparks.includes('tactics')) moves++;
  return moves;
}

export function getTileYields(tile: Tile, faction?: Faction): Yields {
  const y: Yields = { food: 0, prod: 0, lore: 0, gold: 0 };
  switch (tile.terrain) {
    case 'plains':
      y.food = 2;
      break;
    case 'forest':
      y.food = 1;
      y.prod = 2;
      break;
    case 'hills':
      y.prod = 2;
      if (faction?.sparks.includes('bronze_work')) y.prod += 1;
      break;
    case 'coast':
      y.food = 1;
      y.gold = 1;
      if (faction?.sparks.includes('sailing')) {
        y.food += 2;
        y.gold += 2;
      }
      break;
    case 'mountain':
      y.lore = 1;
      if (faction?.sparks.includes('star_lore')) y.lore += 1;
      break;
    default:
      break;
  }

  if (tile.hasRiver && tile.terrain !== 'water' && tile.terrain !== 'coast' && tile.terrain !== 'mountain') {
    y.food += 1;
  }

  switch (tile.resource) {
    case 'berries':
      y.food += 2;
      if (faction?.sparks.includes('herbalism')) y.food += 1;
      break;
    case 'wheat':
      y.food += 2;
      break;
    case 'mammoth':
      y.food += 2;
      y.prod += 1;
      break;
    case 'cattle':
      y.food += 2;
      y.prod += 1;
      y.gold += 1;
      break;
    case 'stone':
      y.prod += 2;
      break;
    case 'copper':
      y.prod += 1;
      y.gold += 2;
      break;
    case 'relic':
      y.lore += 2;
      break;
    default:
      break;
  }

  switch (tile.improvement) {
    case 'farm':
      y.food += 2;
      if (tile.hasRiver) y.food += 1;
      if (faction?.sparks.includes('irrigation')) y.food += 2;
      if (faction?.sparks.includes('calendar')) y.prod += 1;
      if (faction?.sparks.includes('agronomy')) {
        y.food += 1;
        y.prod += 1;
      }
      break;
    case 'pasture':
      y.food += 1;
      y.prod += 2;
      if (faction?.sparks.includes('husbandry')) {
        y.prod += 1;
        y.gold += 2;
      }
      if (faction?.sparks.includes('agronomy')) {
        y.food += 1;
        y.prod += 1;
      }
      break;
    case 'quarry':
      y.prod += 2;
      y.gold += 1;
      if (faction?.sparks.includes('wheel')) y.prod += 1;
      break;
    case 'lumber':
      y.prod += 2;
      if (faction?.sparks.includes('carpentry')) y.prod += 1;
      break;
    default:
      break;
  }

  // Paleolithic wild depletion lowers yield on overworked patches, incentivizing organic migration!
  if ((!faction || faction.era === 0) && tile.richness < 42 && y.food > 1) {
    y.food -= 1;
  }

  return y;
}

function tileYieldHeuristic(t: Tile, f?: Faction): number {
  const y = getTileYields(t, f);
  return y.food * 1.35 + y.prod * 1.25 + y.lore * 1.4 + y.gold * 0.9;
}

type SynergyReasonKey = keyof LocaleDictReasons;
type LocaleDictReasons = (typeof LOCALES)['en']['synergyReasons'];

interface PlacementBonusSpec {
  bonus: Partial<Yields>;
  reasonKeys: SynergyReasonKey[];
}

function evaluateBuildingPlacementSpec(tile: Tile | undefined, bId: BuildingId): PlacementBonusSpec {
  if (!tile) return { bonus: {}, reasonKeys: [] };

  if (bId === 'drying_rack') {
    if (tile.resource === 'mammoth') return { bonus: { food: 2 }, reasonKeys: ['mammoth'] };
    if (tile.resource === 'cattle' || tile.improvement === 'pasture') {
      return { bonus: { food: 1 }, reasonKeys: ['cattlePasture'] };
    }
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'totem') {
    if (tile.resource === 'relic') return { bonus: { lore: 2 }, reasonKeys: ['relic'] };
    if (tile.terrain === 'mountain') return { bonus: { lore: 1 }, reasonKeys: ['mountain'] };
    if (tile.terrain === 'forest') return { bonus: { lore: 1 }, reasonKeys: ['forest'] };
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'fire_pit') {
    if (tile.terrain === 'forest' && tile.hasRiver) return { bonus: { food: 1 }, reasonKeys: ['forest', 'river'] };
    if (tile.terrain === 'forest') return { bonus: { food: 1 }, reasonKeys: ['forest'] };
    if (tile.hasRiver) return { bonus: { food: 1 }, reasonKeys: ['river'] };
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'basket_store') {
    if (tile.resource === 'berries' || tile.resource === 'wheat' || tile.improvement === 'farm') {
      return { bonus: { food: 1 }, reasonKeys: ['berriesWheatFarm'] };
    }
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'flint_knapper') {
    if (tile.terrain === 'hills' || tile.resource === 'stone' || tile.improvement === 'quarry') {
      return { bonus: { prod: 1 }, reasonKeys: ['hillsStoneQuarry'] };
    }
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'smoke_lodge') {
    if (tile.resource === 'mammoth') return { bonus: { food: 1 }, reasonKeys: ['mammoth'] };
    if (tile.resource === 'cattle' || tile.improvement === 'pasture') {
      return { bonus: { food: 1 }, reasonKeys: ['cattlePasture'] };
    }
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'granary') {
    if (tile.resource === 'wheat' || tile.improvement === 'farm') {
      return { bonus: { food: 1 }, reasonKeys: ['wheatFarm'] };
    }
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'canal') {
    if (tile.hasRiver) return { bonus: { food: 1 }, reasonKeys: ['river'] };
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'kraal') {
    if (tile.resource === 'mammoth') return { bonus: { food: 1 }, reasonKeys: ['mammoth'] };
    if (tile.improvement === 'pasture' || tile.resource === 'cattle') {
      return { bonus: { food: 1 }, reasonKeys: ['cattlePasture'] };
    }
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'megalith' || bId === 'tablet_house') {
    if (tile.resource === 'relic' || tile.resource === 'stone') {
      return { bonus: { lore: 1 }, reasonKeys: ['stoneRelic'] };
    }
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'carpenter') {
    if (tile.terrain === 'forest' || tile.improvement === 'lumber') {
      return { bonus: { prod: 1 }, reasonKeys: ['forestLumber'] };
    }
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'palisade' || bId === 'ramparts') {
    if (tile.terrain === 'hills') return { bonus: { prod: 1 }, reasonKeys: ['hills'] };
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'kiln') {
    if (tile.terrain === 'hills' || tile.resource === 'copper' || tile.improvement === 'quarry') {
      return { bonus: { prod: 1 }, reasonKeys: ['hillsCopperQuarry'] };
    }
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'foundry') {
    if (tile.resource === 'copper') return { bonus: { prod: 2 }, reasonKeys: ['copper'] };
    if (tile.terrain === 'hills' || tile.improvement === 'quarry') {
      return { bonus: { prod: 1 }, reasonKeys: ['hillsStoneQuarry'] };
    }
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'agora') {
    if (tile.hasRiver || tile.terrain === 'coast' || tile.hasRoad) {
      return { bonus: { gold: 2 }, reasonKeys: ['riverCoastRoad'] };
    }
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'aqueduct') {
    if (tile.hasRiver) return { bonus: { food: 2 }, reasonKeys: ['river'] };
    if (tile.terrain === 'hills') return { bonus: { food: 1, prod: 1 }, reasonKeys: ['hills'] };
    return { bonus: {}, reasonKeys: [] };
  }

  if (bId === 'academy') {
    if (tile.resource === 'relic' || tile.terrain === 'mountain') {
      return { bonus: { lore: 2 }, reasonKeys: ['mountainRelic'] };
    }
    return { bonus: {}, reasonKeys: [] };
  }

  return { bonus: {}, reasonKeys: [] };
}

export function getBuildingPlacementBonus(tile: Tile | undefined, bId: BuildingId): Partial<Yields> {
  return evaluateBuildingPlacementSpec(tile, bId).bonus;
}

export function getBuildingPlacementBonusDetails(
  tile: Tile | undefined,
  bId: BuildingId,
  lang: Language
): { bonus: Partial<Yields>; reasons: string[] } {
  const spec = evaluateBuildingPlacementSpec(tile, bId);
  const dict = LOCALES[lang].synergyReasons;
  return {
    bonus: spec.bonus,
    reasons: spec.reasonKeys.map((k) => dict[k]),
  };
}

export function getSettlementEligibleBuildingTiles(state: GameState, s: Settlement): Tile[] {
  const centerKey = hexKey(s.q, s.r);
  return state.tileKeys
    .map((k) => state.tiles[k])
    .filter((t) => t.settlementId === s.id && t.ownerId === s.ownerId && isPassableLand(t))
    .sort((a, b) => {
      if (a.key === centerKey) return -1;
      if (b.key === centerKey) return 1;
      return hexDist(a, s) - hexDist(b, s) || a.key.localeCompare(b.key);
    });
}

export function getPlannedBuildingsOnTile(
  state: GameState,
  s: Settlement,
  tileKey: string,
  excludeProducing = false
): number {
  let count = 0;
  if (!excludeProducing && s.producing?.kind === 'building' && s.producing.targetHexKey === tileKey) {
    count++;
  }
  for (const q of s.productionQueue ?? []) {
    if (q.kind === 'building' && q.targetHexKey === tileKey) count++;
  }
  return count;
}

export function canPlaceBuildingOnTile(
  state: GameState,
  s: Settlement,
  tileKey: string,
  excludeProducing = false
): boolean {
  const tile = state.tiles[tileKey];
  if (!tile || tile.settlementId !== s.id || tile.ownerId !== s.ownerId || !isPassableLand(tile)) {
    return false;
  }
  const existing = tile.buildings?.length ?? 0;
  const planned = getPlannedBuildingsOnTile(state, s, tileKey, excludeProducing);
  return existing + planned < MAX_HEX_BUILDINGS;
}

export function findBestBuildingHex(
  state: GameState,
  s: Settlement,
  bId?: BuildingId,
  preferredHexKey?: string,
  excludeProducing = false
): string | null {
  if (preferredHexKey && canPlaceBuildingOnTile(state, s, preferredHexKey, excludeProducing)) {
    return preferredHexKey;
  }
  const eligible = getSettlementEligibleBuildingTiles(state, s).filter((t) =>
    canPlaceBuildingOnTile(state, s, t.key, excludeProducing)
  );
  if (eligible.length === 0) return null;
  const centerKey = hexKey(s.q, s.r);
  eligible.sort((a, b) => {
    const synA = bId ? Object.values(getBuildingPlacementBonus(a, bId)).reduce((sum, v) => sum + (v ?? 0), 0) : 0;
    const synB = bId ? Object.values(getBuildingPlacementBonus(b, bId)).reduce((sum, v) => sum + (v ?? 0), 0) : 0;
    if (synB !== synA) return synB - synA;
    const occA = (a.buildings?.length ?? 0) + getPlannedBuildingsOnTile(state, s, a.key, excludeProducing);
    const occB = (b.buildings?.length ?? 0) + getPlannedBuildingsOnTile(state, s, b.key, excludeProducing);
    if (occA !== occB) return occA - occB;
    if (a.key === centerKey) return -1;
    if (b.key === centerKey) return 1;
    return hexDist(a, s) - hexDist(b, s);
  });
  return eligible[0].key;
}

export function findBuildingTile(state: GameState, s: Settlement, bId: BuildingId): Tile | undefined {
  return state.tileKeys
    .map((k) => state.tiles[k])
    .find((t) => t.settlementId === s.id && t.buildings?.includes(bId));
}

export function getSettlementHexLabel(
  state: GameState,
  s: Settlement,
  targetHexKey: string | undefined,
  lang: Language
): string {
  const L = LOCALES[lang];
  if (!targetHexKey) return L.centerHexLabel;
  const centerKey = hexKey(s.q, s.r);
  if (targetHexKey === centerKey) return L.centerHexLabel;
  const tile = state.tiles[targetHexKey];
  if (!tile) return L.centerHexLabel;
  const terrainName = L.terrains[tile.terrain];
  const dq = tile.q - s.q;
  const dr = tile.r - s.r;
  return `${terrainName} (${dq >= 0 ? `+${dq}` : dq},${dr >= 0 ? `+${dr}` : dr})`;
}

export function syncSettlementWorkedTiles(state: GameState, s: Settlement, autoFill = true): string[] {
  const f = state.factions[s.ownerId];
  const centerKey = hexKey(s.q, s.r);
  const eligible = state.tileKeys
    .map((k) => state.tiles[k])
    .filter((t) => t.settlementId === s.id && t.key !== centerKey && t.ownerId === s.ownerId);

  const eligibleMap = new Map(eligible.map((t) => [t.key, t]));
  const next: string[] = [];

  if (Array.isArray(s.workedTileKeys)) {
    for (const k of s.workedTileKeys) {
      if (eligibleMap.has(k) && !next.includes(k) && next.length < s.pop) {
        next.push(k);
      }
    }
  }

  if (autoFill && next.length < Math.min(s.pop, eligible.length)) {
    const remaining = eligible
      .filter((t) => !next.includes(t.key))
      .sort((a, b) => tileYieldHeuristic(b, f) - tileYieldHeuristic(a, f));
    for (const t of remaining) {
      if (next.length >= s.pop) break;
      next.push(t.key);
    }
  }

  s.workedTileKeys = next;
  return next;
}

export function getSettlementWorkedTiles(state: GameState, s: Settlement): Tile[] {
  const keys = Array.isArray(s.workedTileKeys)
    ? syncSettlementWorkedTiles(state, s, false)
    : syncSettlementWorkedTiles(state, s, true);
  return keys.map((k) => state.tiles[k]).filter((t): t is Tile => Boolean(t));
}

export function toggleSettlementWorkedTile(
  state: GameState,
  settlementId: string,
  tileKey: string,
  fx?: VisualEffectsBus
): boolean {
  const s = state.settlements.find((c) => c.id === settlementId);
  if (!s || s.pop <= 0) return false;
  const centerKey = hexKey(s.q, s.r);
  const tile = state.tiles[tileKey];
  if (!tile || tile.key === centerKey || tile.settlementId !== s.id || tile.ownerId !== s.ownerId) {
    return false;
  }

  const current = Array.isArray(s.workedTileKeys)
    ? syncSettlementWorkedTiles(state, s, false)
    : syncSettlementWorkedTiles(state, s, true);

  const existingIdx = current.indexOf(tileKey);
  if (existingIdx >= 0) {
    current.splice(existingIdx, 1);
  } else {
    if (current.length >= s.pop) {
      const f = state.factions[s.ownerId];
      // Replace lowest-yield worked hex so player keeps 1-click responsiveness within strict pop cap
      let dropIdx = 0;
      let lowestScore = Infinity;
      for (let i = 0; i < current.length; i++) {
        const wt = state.tiles[current[i]];
        const sc = wt ? tileYieldHeuristic(wt, f) : -Infinity;
        if (sc < lowestScore) {
          lowestScore = sc;
          dropIdx = i;
        }
      }
      current.splice(dropIdx, 1);
    }
    current.push(tileKey);
  }
  s.workedTileKeys = current.slice(0, s.pop);
  tile.popAnim = performance.now();
  if (s.ownerId === 'player') fx?.onSfx?.('click');
  return true;
}

export function renameSettlement(
  state: GameState,
  settlementId: string,
  rawName: string,
  fx?: VisualEffectsBus
): boolean {
  const s = state.settlements.find((c) => c.id === settlementId);
  if (!s) return false;
  const cleaned = rawName.trim().replace(/\s+/g, ' ').slice(0, 28);
  if (!cleaned) return false;
  if (s.name !== cleaned) {
    s.name = cleaned;
  }
  if (s.ownerId === 'player') fx?.onSfx?.('click');
  return true;
}

export function getWorkedTileKeys(state: GameState, fid: FactionId): Set<string> {
  const keys = new Set<string>();
  for (const s of state.settlements) {
    if (s.ownerId !== fid) continue;
    for (const t of getSettlementWorkedTiles(state, s)) keys.add(t.key);
  }
  return keys;
}

export function getSettlementYields(state: GameState, s: Settlement): Yields {
  const f = state.factions[s.ownerId];
  const y: Yields = {
    food: 2 + (s.isCapital && f.presetId === 'sylvanii' ? 1 : 0) + (f.sparks.includes('grain') ? 1 : 0),
    prod: 2 + f.era + (f.presetId === 'ferran' ? 1 : 0),
    lore: 1 + (s.isCapital ? 1 : 0) + (s.isCapital && f.sparks.includes('oral_tradition') ? 1 : 0) + Math.floor(s.pop * 0.35),
    gold: (f.era >= 2 ? 2 : f.era === 1 ? 1 : 0) + (f.sparks.includes('law_codes') ? 2 : 0),
  };

  // Work up to N selected owned non-center tiles (1 per settlement pop)
  const centerKey = hexKey(s.q, s.r);
  const worked = getSettlementWorkedTiles(state, s);
  for (const t of worked) {
    const ty = getTileYields(t, f);
    y.food += ty.food;
    y.prod += ty.prod;
    y.lore += ty.lore;
    y.gold += ty.gold;
  }

  // Camp center river warmth
  const centerTile = state.tiles[centerKey];
  if (centerTile?.hasRiver) y.food += 1;
  if (f.sparks.includes('watermill') && (centerTile?.hasRiver || s.buildings.includes('aqueduct'))) {
    y.prod += 4;
  }

  // Buildings & Wonders (base yields + hex-specific synergy bonus where built)
  for (const bId of s.buildings) {
    const by = getEffectiveBuildingDef(f.presetId, bId).yields;
    if (bId === 'granary' && f.sparks.includes('calendar')) y.food += 2;
    y.food += by.food ?? 0;
    y.prod += by.prod ?? 0;
    y.lore += by.lore ?? 0;
    y.gold += by.gold ?? 0;

    const placedTile = findBuildingTile(state, s, bId) ?? centerTile;
    const syn = getBuildingPlacementBonus(placedTile, bId);
    y.food += syn.food ?? 0;
    y.prod += syn.prod ?? 0;
    y.lore += syn.lore ?? 0;
    y.gold += syn.gold ?? 0;
  }

  // Technology-driven settlement infrastructure bonuses
  if (f.sparks.includes('kiln_glaze') && (s.buildings.includes('granary') || s.buildings.includes('kiln'))) {
    y.food += 1;
    y.prod += 1;
  }
  if (f.sparks.includes('fermentation') && (s.buildings.includes('granary') || s.buildings.includes('kraal'))) {
    y.food += 1;
    y.gold += 1;
  }
  if (f.sparks.includes('guilds') && s.buildings.length >= 2) {
    y.prod += 2;
    y.gold += 2;
  }
  if (f.sparks.includes('mathematics') && (s.buildings.includes('tablet_house') || s.buildings.includes('academy'))) {
    y.lore += 2;
  }

  // Connected Trade Routes
  const wheelBonus = f.sparks.includes('wheel') ? 2 : 0;
  let connected = false;
  for (const tr of state.tradeRoutes) {
    if (tr.ownerId !== s.ownerId) continue;
    if (tr.fromId === s.id || tr.toId === s.id) {
      connected = true;
      y.gold += tr.goldPerTurn + wheelBonus;
      y.food += tr.foodPerTurn;
      y.prod += tr.prodPerTurn;
      y.lore += tr.lorePerTurn ?? 0;
    }
  }
  if (connected && f.sparks.includes('weights')) {
    y.prod += 2;
    y.lore += 1;
  }

  // Grand Forum doubles trade bonus glow slightly via generous extra multiplier
  if (s.buildings.includes('wonder_forum')) {
    y.gold += Math.round(y.gold * 0.35);
  }

  // Paleolithic camp slowly drops fertility if stationary many turns without migrating
  if (f.era === 0 && centerTile && centerTile.richness < 45) {
    y.food = Math.max(1, y.food - 1);
  }

  // Slight difficulty multiplier for AI rivals
  if (f.isAI && f.id !== 'wild') {
    const mult = DIFFICULTIES[state.config.difficulty].aiYieldMult;
    y.food = Math.max(1, Math.round(y.food * mult));
    y.prod = Math.max(1, Math.round(y.prod * mult));
    y.lore = Math.max(1, Math.round(y.lore * mult));
    y.gold = Math.max(0, Math.round(y.gold * mult));
  }

  return y;
}

export function getFactionIncome(state: GameState, fid: FactionId): Yields {
  const f = state.factions[fid];
  const total: Yields = {
    food: 0,
    prod: 0,
    lore: (f.presetId === 'solarii' ? 1 : 0) + (f.sparks.includes('fire') ? 1 : 0),
    gold: 0,
  };
  for (const s of state.settlements) {
    if (s.ownerId !== fid) continue;
    const sy = getSettlementYields(state, s);
    total.food += sy.food;
    total.prod += sy.prod;
    total.lore += sy.lore;
    total.gold += sy.gold;
  }
  // Active diplomatic trade pacts (+diplomacy_lore synergy)
  const dipLoreBonus = f.sparks.includes('diplomacy_lore') ? 2 : 0;
  if (fid === 'player') {
    for (const rid of ['rival_1', 'rival_2'] as FactionId[]) {
      const rf = state.factions[rid];
      if (!rf.eliminated && rf.diplomacy === 'trade') {
        total.lore += 2 + dipLoreBonus;
        total.gold += 3 + dipLoreBonus;
      }
    }
  } else if (f.diplomacy === 'trade' && !f.eliminated) {
    total.lore += 2 + dipLoreBonus;
    total.gold += 3 + dipLoreBonus;
  }
  return total;
}

export function getUnitCombatStrength(state: GameState, unit: Unit, ranged = false): number {
  const f = state.factions[unit.ownerId];
  const def = getEffectiveUnitDef(f && f.id !== 'wild' ? f.presetId : undefined, unit.type);
  let str = ranged ? def.ranged ?? def.strength : def.strength;
  if (str <= 0) return 0;

  if (f && f.id !== 'wild') {
    if (f.presetId === 'ferran') str += 3;
    if (f.sparks.includes('flint') && (unit.type === 'hunter' || unit.type === 'forager')) {
      str += 4;
    }
    if (f.sparks.includes('bow') && unit.type === 'hunter') {
      str += 3;
    }
    if (f.sparks.includes('bow') && unit.type === 'archer' && ranged) {
      str += 4;
    }
    if (f.sparks.includes('iron_craft') && !def.isCivilian) {
      str += 4;
    }
    if (f.sparks.includes('swordsmithing') && (unit.type === 'spearman' || unit.type === 'legionary')) {
      str += 5;
    }
  }
  str += (unit.level - 1) * 3;
  // Wounded units fight slightly softer (never below 65%)
  const hpFactor = 0.65 + 0.35 * (unit.hp / unit.maxHp);
  return Math.max(2, str * hpFactor);
}

export function getTileDefensePct(tile: Tile | undefined, fortified: boolean): number {
  let pct = 0;
  if (tile?.terrain === 'forest') pct += 20;
  if (tile?.terrain === 'hills') pct += 30;
  if (fortified) pct += 30;
  return pct;
}

export function previewCombat(state: GameState, attacker: Unit, target: Unit): CombatPreview {
  const atkFaction = state.factions[attacker.ownerId];
  const def = getEffectiveUnitDef(atkFaction?.id !== 'wild' ? atkFaction?.presetId : undefined, attacker.type);
  const isRanged = Boolean(def.ranged && def.range && def.range > 1);
  const targetTile = state.tiles[hexKey(target.q, target.r)];
  const atkTile = state.tiles[hexKey(attacker.q, attacker.r)];
  const defBonusPct = getTileDefensePct(targetTile, target.fortified);

  const atkStr = getUnitCombatStrength(state, attacker, isRanged);
  const targetIsCivilian = UNITS[target.type].strength === 0;
  const defStr = targetIsCivilian
    ? 2
    : getUnitCombatStrength(state, target, false) * (1 + defBonusPct / 100);

  const ratio = atkStr / Math.max(3, defStr);
  const defenderDamage = targetIsCivilian
    ? target.hp
    : Math.max(7, Math.min(90, Math.round(24 * Math.pow(ratio, 0.78))));

  const atkDefPct = getTileDefensePct(atkTile, false);
  const attackerDamage =
    isRanged || targetIsCivilian
      ? 0
      : Math.max(3, Math.min(55, Math.round(16 * Math.pow(1 / Math.max(0.25, ratio), 0.72) * (1 - atkDefPct / 220))));

  return {
    attackerDamage,
    defenderDamage,
    defenseBonusPct: defBonusPct,
    willKill: defenderDamage >= target.hp,
  };
}

export function canAdvanceEra(faction: Faction): boolean {
  if (faction.era >= 3) return false;
  const def = ERAS[faction.era];
  const ownedInEra = faction.sparks.filter((id) => SPARK_MAP[id].era === faction.era).length;
  const hasCatalyst = !def.catalystSpark || faction.sparks.includes(def.catalystSpark);
  return hasCatalyst && ownedInEra >= def.sparksRequiredToAdvance;
}

export function getConnectedCityCount(state: GameState, fid: FactionId): number {
  const cities = state.settlements.filter((s) => s.ownerId === fid);
  if (cities.length === 0) return 0;
  const routes = state.tradeRoutes.filter((r) => r.ownerId === fid);
  const connected = new Set<string>();
  for (const r of routes) {
    connected.add(r.fromId);
    connected.add(r.toId);
  }
  return connected.size;
}

export function isWonderBuiltAnywhere(state: GameState, bId: BuildingId): boolean {
  return state.settlements.some((s) => s.buildings.includes(bId));
}

export function computeScore(state: GameState, fid: FactionId): ScoreBreakdown {
  const f = state.factions[fid];
  const mySettlements = state.settlements.filter((s) => s.ownerId === fid);
  const totalPop = mySettlements.reduce((sum, s) => sum + s.pop, 0);
  const settlements = mySettlements.length * 45 + totalPop * 26;

  const kilnGlazeBonus = f.sparks.includes('kiln_glaze')
    ? mySettlements.filter((s) => s.buildings.includes('granary') || s.buildings.includes('kiln')).length * 15
    : 0;
  const eraAndSparks = f.era * 115 + f.sparks.length * 32
    + (f.sparks.includes('philosophy') ? 150 : 0)
    + (f.sparks.includes('tactics') ? 100 : 0)
    + (f.sparks.includes('theatre') ? mySettlements.length * 35 : 0)
    + kilnGlazeBonus;

  let ownedCount = 0;
  let improvedCount = 0;
  for (const k of state.tileKeys) {
    const t = state.tiles[k];
    if (t.ownerId === fid) {
      ownedCount++;
      if (t.improvement) improvedCount++;
    }
  }
  const territory = ownedCount * 4 + improvedCount * 18;

  const routes = state.tradeRoutes.filter((r) => r.ownerId === fid).length;
  const tradePacts =
    fid === 'player'
      ? (['rival_1', 'rival_2'] as FactionId[]).filter((r) => state.factions[r].diplomacy === 'trade').length
      : f.diplomacy === 'trade'
      ? 1
      : 0;
  const tradeAndGold = routes * 55 + tradePacts * 35 + Math.floor(f.gold * 0.28);

  let buildingScore = 0;
  for (const s of mySettlements) {
    for (const bId of s.buildings) {
      buildingScore += getEffectiveBuildingDef(f.presetId, bId).scoreBonus ?? 15;
    }
  }
  const glory = f.stats.combatWins * 14 + f.stats.relicsClaimed * 20;
  const wondersAndGlory = buildingScore + glory;

  return {
    settlements,
    eraAndSparks,
    territory,
    tradeAndGold,
    wondersAndGlory,
    total: settlements + eraAndSparks + territory + tradeAndGold + wondersAndGlory,
  };
}

function grantEureka(
  state: GameState,
  fid: FactionId,
  sparkId: SparkId,
  lang: Language,
  fx?: VisualEffectsBus,
  coord?: HexCoord
): void {
  const f = state.factions[fid];
  if (f.sparks.includes(sparkId) || f.eurekas.includes(sparkId)) return;
  f.eurekas.push(sparkId);
  if (fid === 'player' && SPARK_MAP[sparkId].era <= f.era) {
    const L = LOCALES[lang];
    fx?.onSfx?.('eureka');
    fx?.onToast?.(fmt(L.toastEureka, L.sparks[sparkId].name), 'gold');
    if (coord) {
      fx?.onFloat?.(coord, L.floatEureka, '#ffe066', 1.15);
      fx?.onBurst?.(coord, 'sparkle');
    }
  }
  // Civ 6 rule: if this Eureka lowers the cost of the active tech below accumulated progress, complete it right away!
  if (
    f.activeResearch === sparkId &&
    getTechRemainingLore(f, sparkId) <= 0 &&
    getMissingTechPrerequisites(f, sparkId).length === 0 &&
    SPARK_MAP[sparkId].era <= f.era
  ) {
    applySciencePoints(state, fid, 0, lang, fx);
  }
}

export function evaluateEurekas(state: GameState, fid: FactionId, lang: Language, fx?: VisualEffectsBus, coord?: HexCoord): void {
  if (fid === 'wild') return;
  const f = state.factions[fid];
  const st = f.stats;
  const myCities = state.settlements.filter((s) => s.ownerId === fid);
  const myUnits = state.units.filter((u) => u.ownerId === fid);
  const maxPop = myCities.reduce((m, s) => Math.max(m, s.pop), 0);
  const hasBuilding = (id: BuildingId) => myCities.some((city) => city.buildings.includes(id));
  const territory = state.tileKeys.map((key) => state.tiles[key]).filter((tile) => tile.ownerId === fid);
  const anyTradePact = (['rival_1', 'rival_2'] as FactionId[]).some((rid) => state.factions[rid].diplomacy === 'trade');
  const combatUnitClasses = (['spearman', 'archer', 'legionary', 'catapult'] as UnitType[]).filter((ut) =>
    myUnits.some((u) => u.type === ut)
  ).length;

  const earned: Record<SparkId, boolean> = {
    // Craft, Wheel & Commerce
    fire: st.forageCount + st.huntCount >= 2,
    basketry: st.forageCount >= 4,
    carpentry: territory.some((t) => t.improvement === 'lumber'),
    wheel: st.tilesMoved >= 18,
    pottery: st.farmsBuilt >= 1,
    kiln_glaze: hasBuilding('granary') || hasBuilding('kiln'),
    sailing: territory.filter((t) => t.terrain === 'coast').length >= 2,
    weights: st.routesCreated >= 1,
    coinage: f.gold >= 150,
    guilds: myCities.some((c) => c.buildings.length >= 3) || st.routesCreated >= 2,
    // Hunting, Arms & Fortification
    tracking: st.tilesMoved >= 6,
    flint: st.visitedStoneOrHill,
    bow: st.huntCount >= 1 || st.forageCount >= 5,
    leather_armor: hasBuilding('drying_rack') || hasBuilding('smoke_lodge'),
    bronze_work: st.quarriesBuilt >= 1,
    masonry: myCities.length >= 2 || st.routesCreated >= 1,
    iron_craft: st.combatWins >= 3,
    swordsmithing: st.combatWins >= 4,
    architecture: maxPop >= 6,
    tactics: st.combatWins >= 5 || combatUnitClasses >= 2,
    // Agriculture, Nature & Water
    hideworking: hasBuilding('drying_rack'),
    herbalism: territory.some((t) => t.resource === 'berries') || st.forageCount >= 3,
    grain: st.foragedRiverOrPlains,
    husbandry: territory.some((t) => t.improvement === 'pasture'),
    irrigation: st.farmsBuilt >= 2,
    calendar: maxPop >= 5,
    fermentation: hasBuilding('kraal') || st.farmsBuilt >= 2,
    watermill: hasBuilding('aqueduct'),
    agronomy: st.farmsBuilt >= 3,
    // Culture, Writing & Knowledge
    oral_tradition: hasBuilding('totem') || st.forageCount >= 1,
    star_lore:
      st.tilesMoved >= 5 ||
      territory.some((t) => t.terrain === 'mountain') ||
      myCities.some((c) => getNeighbors(c.q, c.r).some((n) => state.tiles[hexKey(n.q, n.r)]?.terrain === 'mountain')),
    megaliths: maxPop >= 3 || st.relicsClaimed >= 1,
    writing: st.metRival || hasBuilding('megalith'),
    law_codes: myCities.length >= 2 || maxPop >= 4,
    diplomacy_lore: (st.metRival && anyTradePact) || st.routesCreated >= 1,
    theatre: hasBuilding('academy'),
    mathematics: hasBuilding('tablet_house') || hasBuilding('academy'),
    philosophy: st.wondersBuilt >= 1 || f.sparks.length >= 8,
  };
  for (const { id } of SPARKS) {
    if (earned[id]) grantEureka(state, fid, id, lang, fx, coord);
  }
}

export function checkFirstContacts(state: GameState, lang: Language, fx?: VisualEffectsBus): void {
  const player = state.factions.player;
  for (const rid of ['rival_1', 'rival_2'] as FactionId[]) {
    const rf = state.factions[rid];
    if (rf.eliminated || rf.diplomacy !== 'unmet') continue;
    const seenUnit = state.units.some((u) => u.ownerId === rid && state.tiles[hexKey(u.q, u.r)]?.vis === 2);
    const seenCity = state.settlements.some((s) => s.ownerId === rid && state.tiles[hexKey(s.q, s.r)]?.vis === 2);
    if (seenUnit || seenCity) {
      rf.diplomacy = 'peace';
      rf.relation = state.config.difficulty === 'peaceful' ? 35 : state.config.difficulty === 'fierce' ? -5 : 15;
      player.stats.metRival = true;
      rf.stats.metRival = true;
      const L = LOCALES[lang];
      fx?.onSfx?.('diplomacy');
      fx?.onToast?.(fmt(L.toastRivalMet, rf.name), 'info');
      evaluateEurekas(state, 'player', lang, fx);
      state.activeDiplomacyFactionId = rid;
    }
  }
}

function claimRelicIfPresent(state: GameState, unit: Unit, lang: Language, fx?: VisualEffectsBus): void {
  const tile = state.tiles[hexKey(unit.q, unit.r)];
  if (!tile || tile.resource !== 'relic' || unit.ownerId === 'wild') return;
  tile.resource = undefined;
  tile.popAnim = performance.now();
  const f = state.factions[unit.ownerId];
  f.stats.relicsClaimed++;

  const roll = Math.abs(state.seed + state.turn * 17 + tile.q * 13 + tile.r * 7) % 3;
  const L = LOCALES[lang];
  if (roll === 0) {
    const gain = 6 + f.era * 5;
    applySciencePoints(state, unit.ownerId, gain, lang, fx);
    if (unit.ownerId === 'player') {
      fx?.onFloat?.(unit, `+${gain} ✦`, '#a9d6ff', 1.2);
      fx?.onToast?.(fmt(L.toastRelicLore, gain), 'gold');
    }
  } else if (roll === 1) {
    const gain = 11 + f.era * 5;
    const cap = state.settlements.find((s) => s.ownerId === unit.ownerId);
    if (cap) cap.foodStored += gain;
    else applySciencePoints(state, unit.ownerId, 6, lang, fx);
    if (unit.ownerId === 'player') {
      fx?.onFloat?.(unit, `+${gain} 🌾`, '#9ef08a', 1.2);
      fx?.onToast?.(fmt(L.toastRelicFood, gain), 'emerald');
    }
  } else {
    const gain = 28 + f.era * 14;
    f.gold += gain;
    if (unit.ownerId === 'player') {
      fx?.onFloat?.(unit, `+${gain} ●`, '#ffe066', 1.2);
      fx?.onToast?.(fmt(L.toastRelicGold, gain), 'gold');
    }
  }

  if (unit.ownerId === 'player') {
    fx?.onSfx?.('relic');
    fx?.onBurst?.(unit, 'sparkle');
  }
  evaluateEurekas(state, unit.ownerId, lang, fx, unit);
}

function walkSegment(state: GameState, unit: Unit, steps: MarchStep[], lang: Language, fx?: VisualEffectsBus) {
  const f = state.factions[unit.ownerId];
  const dest = steps[steps.length - 1];
  const destKey = hexKey(dest.q, dest.r);
  unit.fortified = false;
  for (const step of steps) {
    if (unit.q !== step.q) unit.facing = step.q > unit.q ? 1 : -1;
    unit.q = step.q;
    unit.r = step.r;
    unit.moves = step.remaining;
    f.stats.tilesMoved++;
    const tile = state.tiles[hexKey(step.q, step.r)];
    if (tile.terrain === 'hills' || tile.resource === 'stone' || tile.resource === 'copper') {
      f.stats.visitedStoneOrHill = true;
    }
    if (unit.ownerId === 'player' && step !== dest) {
      revealAround(state, step, getUnitVision(state, unit, tile));
    }
    claimRelicIfPresent(state, unit, lang, fx);
  }

  if (unit.ownerId === 'player' || state.tiles[destKey].vis === 2) {
    fx?.onUnitMove?.(unit.id, steps);
    fx?.onBurst?.(dest, 'dust');
    if (unit.ownerId === 'player') fx?.onSfx?.('move');
  }

  if (unit.ownerId === 'player') {
    if (state.selectedUnitId === unit.id) state.selectedHexKey = destKey;
    if (state.tutorialStep === 0) state.tutorialStep = 1;
    recomputePlayerVisibility(state);
    checkFirstContacts(state, lang, fx);
  }

  evaluateEurekas(state, unit.ownerId, lang, fx, dest);
}

// Used by wildlife, rival tribes and explicit auto-exploration only.
function moveUnit(state: GameState, unitId: string, dest: HexCoord, lang: Language, fx?: VisualEffectsBus): boolean {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit || unit.moves <= 0) return false;
  const steps = planRoutes(state, unit, false).get(hexKey(dest.q, dest.r));
  if (!steps) return false;
  walkSegment(state, unit, steps, lang, fx);
  return true;
}

export function cancelOrders(unit: Unit) {
  delete unit.marchTo;
  unit.autoExplore = false;
  unit.fortified = false;
}

export function orderMarch(
  state: GameState, unitId: string, destination: string, lang: Language, fx?: VisualEffectsBus
): boolean {
  const unit = state.units.find((u) => u.id === unitId && u.ownerId === 'player');
  if (!unit || state.gameOver) return false;
  const plan = planRoutes(state, unit).get(destination);
  if (!plan) return false;
  cancelOrders(unit);
  unit.marchTo = destination;
  advanceMarch(state, unit, lang, fx, plan);
  return true;
}

function advanceMarch(state: GameState, unit: Unit, lang: Language, fx?: VisualEffectsBus, initial?: MarchStep[]) {
  if (!unit.marchTo) return;
  const L = LOCALES[lang];
  const plan = initial ?? planRoutes(state, unit).get(unit.marchTo);
  const today: MarchStep[] = [];
  let blocked = !plan;
  for (const step of plan ?? []) {
    if (step.turn !== state.turn) break;
    // A unit outside vision may have crossed a road between turns. Never
    // stack or turn an ordinary move order into an unrequested attack.
    if (state.units.some((other) => other.q === step.q && other.r === step.r)) {
      blocked = true;
      break;
    }
    today.push(step);
  }
  if (today.length) {
    walkSegment(state, unit, today, lang, fx);
    if (!initial && state.selectedUnitId === unit.id) fx?.onFocus?.(unit);
  }
  if (blocked || unit.marchTo === hexKey(unit.q, unit.r)) {
    delete unit.marchTo;
    if (blocked || !initial) {
      const uName = getLocalizedUnitInfo(lang, state.factions[unit.ownerId]?.presetId, unit.type).name;
      fx?.onToast?.(fmt(blocked ? L.routeBlocked : L.routeComplete, uName), blocked ? 'crimson' : 'emerald');
      if (!blocked) fx?.onBurst?.(unit, 'sparkle');
    }
  } else if (!today.length) {
    fx?.onSfx?.('select');
  }
}

function awardXp(state: GameState, unit: Unit, amount: number, lang: Language, fx?: VisualEffectsBus): void {
  if (unit.ownerId === 'wild' || unit.hp <= 0) return;
  unit.xp += amount;
  const threshold = unit.level * 28;
  if (unit.xp >= threshold && unit.level < 4) {
    unit.xp -= threshold;
    unit.level++;
    unit.maxHp += 10;
    unit.hp = Math.min(unit.maxHp, unit.hp + 22);
    if (unit.ownerId === 'player' || state.tiles[hexKey(unit.q, unit.r)]?.vis === 2) {
      fx?.onFloat?.(unit, LOCALES[lang].floatPromoted, '#ffe066', 1.2);
      fx?.onBurst?.(unit, 'sparkle');
      if (unit.ownerId === 'player') fx?.onSfx?.('eureka');
    }
  }
}

export function attackUnit(
  state: GameState,
  attackerId: string,
  targetId: string,
  lang: Language,
  fx?: VisualEffectsBus
): boolean {
  const attacker = state.units.find((u) => u.id === attackerId);
  const target = state.units.find((u) => u.id === targetId);
  if (!attacker || !target || attacker.moves <= 0 || attacker.acted) return false;
  if (!isHostileTo(state, attacker.ownerId, target.ownerId)) return false;

  const atkOwner = state.factions[attacker.ownerId];
  const def = getEffectiveUnitDef(atkOwner?.id !== 'wild' ? atkOwner?.presetId : undefined, attacker.type);
  const isRanged = Boolean(def.ranged && def.range && def.range > 1);
  const dist = hexDist(attacker, target);
  if (isRanged ? dist > (def.range ?? 2) : dist !== 1) return false;

  if (target.q > attacker.q) attacker.facing = 1;
  else if (target.q < attacker.q) attacker.facing = -1;

  const prev = previewCombat(state, attacker, target);
  const jitter = 0.92 + Math.random() * 0.16;
  const dmgToTarget = Math.max(4, Math.round(prev.defenderDamage * jitter));
  const dmgToAttacker = prev.attackerDamage > 0 ? Math.max(2, Math.round(prev.attackerDamage * (2 - jitter))) : 0;

  const visible =
    attacker.ownerId === 'player' ||
    target.ownerId === 'player' ||
    state.tiles[hexKey(target.q, target.r)]?.vis === 2;

  const tCoord = { q: target.q, r: target.r };
  if (visible) {
    if (isRanged) {
      const pKind = attacker.type === 'catapult' ? 'boulder' : 'arrow';
      fx?.onProjectile?.({ q: attacker.q, r: attacker.r }, tCoord, pKind);
      fx?.onSfx?.(attacker.type === 'catapult' ? 'attack_siege' : 'attack_bow');
      fx?.onShake?.(attacker.type === 'catapult' ? 9 : 4);
    } else {
      fx?.onMeleeAttack?.(attacker.id, tCoord, 1);
      fx?.onSfx?.('attack_melee');
      fx?.onShake?.(6);
    }
    fx?.onUnitHit?.(target.id, dmgToTarget, tCoord);
    fx?.onBurst?.(tCoord, 'combat');
    fx?.onFloat?.(tCoord, `-${dmgToTarget}`, '#ff6b57', 1.15);
  }

  target.hp -= dmgToTarget;
  cancelOrders(attacker);
  attacker.acted = true;
  attacker.moves = 0;

  const atkFaction = state.factions[attacker.ownerId];
  if (target.hp <= 0) {
    state.units = state.units.filter((u) => u.id !== target.id);
    if (visible) {
      fx?.onSfx?.('kill');
      fx?.onBurst?.(tCoord, 'dust');
    }
    if (atkFaction && atkFaction.id !== 'wild') {
      atkFaction.stats.combatWins++;
      if (target.ownerId === 'wild') atkFaction.stats.huntCount++;
      if (attacker.ownerId === 'player') state.battlesWonPlayer++;

      const unitMod = getTribeUnitMod(atkFaction.presetId, attacker.type);
      if (unitMod?.healOnKill && attacker.hp > 0) {
        attacker.hp = Math.min(attacker.maxHp, attacker.hp + unitMod.healOnKill);
        if (visible) fx?.onFloat?.(attacker, `+${unitMod.healOnKill} ❤`, '#7ef296', 0.95);
      }

      // Heroic hunt trophy!
      if (target.type === 'wild_mammoth') {
        const cap = state.settlements.find((s) => s.ownerId === attacker.ownerId);
        if (cap) cap.foodStored += 12;
        applySciencePoints(state, attacker.ownerId, 5, lang, fx);
        if (attacker.ownerId === 'player') {
          fx?.onFloat?.(tCoord, '+12 🌾 +5 ✦', '#ffe066', 1.18);
          fx?.onToast?.(fmt(LOCALES[lang].toastMammothTrophy, 12, 5), 'gold');
          fx?.onBurst?.(tCoord, 'sparkle');
        }
      } else if (target.type === 'wolf') {
        applySciencePoints(state, attacker.ownerId, 2, lang, fx);
        if (attacker.ownerId === 'player') fx?.onFloat?.(tCoord, '+2 ✦', '#a9d6ff', 1.0);
      } else if (target.type === 'raider') {
        atkFaction.gold += 22;
        applySciencePoints(state, attacker.ownerId, 3, lang, fx);
        if (attacker.ownerId === 'player') fx?.onFloat?.(tCoord, '+22 ● +3 ✦', '#ffe066', 1.05);
      }
    }

    // Melee victor advances triumphantly onto cleared hex if no hostile settlement sits there
    const blockingCity = state.settlements.some((s) => s.q === tCoord.q && s.r === tCoord.r && s.ownerId !== attacker.ownerId);
    if (!isRanged && !blockingCity) {
      attacker.q = tCoord.q;
      attacker.r = tCoord.r;
      if (visible) fx?.onUnitMove?.(attacker.id, [tCoord]);
      claimRelicIfPresent(state, attacker, lang, fx);
      if (attacker.ownerId === 'player') state.selectedHexKey = hexKey(tCoord.q, tCoord.r);
    }

    awardXp(state, attacker, 16, lang, fx);
  } else {
    awardXp(state, attacker, 8, lang, fx);
    if (dmgToAttacker > 0) {
      attacker.hp -= dmgToAttacker;
      if (visible) {
        fx?.onUnitHit?.(attacker.id, dmgToAttacker, { q: attacker.q, r: attacker.r });
        fx?.onFloat?.(attacker, `-${dmgToAttacker}`, '#ff9b70', 0.96);
      }
      if (attacker.hp <= 0) {
        state.units = state.units.filter((u) => u.id !== attacker.id);
        if (state.selectedUnitId === attacker.id) state.selectedUnitId = null;
        if (visible) fx?.onBurst?.({ q: attacker.q, r: attacker.r }, 'dust');
        awardXp(state, target, 14, lang, fx);
      } else {
        awardXp(state, target, 6, lang, fx);
      }
    }
  }

  if (attacker.ownerId === 'player' || target.ownerId === 'player') {
    recomputePlayerVisibility(state);
    evaluateEurekas(state, 'player', lang, fx, tCoord);
    checkVictoryOrDefeat(state, lang, fx);
  }
  return true;
}

export function attackSettlement(
  state: GameState,
  attackerId: string,
  settlementId: string,
  lang: Language,
  fx?: VisualEffectsBus
): boolean {
  const attacker = state.units.find((u) => u.id === attackerId);
  const city = state.settlements.find((s) => s.id === settlementId);
  if (!attacker || !city || attacker.moves <= 0 || attacker.acted) return false;
  if (!isHostileTo(state, attacker.ownerId, city.ownerId)) return false;

  const atkOwner = state.factions[attacker.ownerId];
  const def = getEffectiveUnitDef(atkOwner?.id !== 'wild' ? atkOwner?.presetId : undefined, attacker.type);
  const isRanged = Boolean(def.ranged && def.range && def.range > 1);
  const dist = hexDist(attacker, city);
  if (isRanged ? dist > (def.range ?? 2) : dist !== 1) return false;

  const rawAtk = getUnitCombatStrength(state, attacker, isRanged);
  const siegeMult = attacker.type === 'catapult' ? 1.55 : 1.0;
  const dmg = Math.max(8, Math.round(rawAtk * 1.15 * siegeMult));
  const retaliation = isRanged ? 0 : Math.max(6, Math.round(10 + state.factions[city.ownerId].era * 4));

  const cCoord = { q: city.q, r: city.r };
  const visible =
    attacker.ownerId === 'player' ||
    city.ownerId === 'player' ||
    state.tiles[hexKey(city.q, city.r)]?.vis === 2;

  if (visible) {
    if (isRanged) {
      fx?.onProjectile?.(attacker, cCoord, attacker.type === 'catapult' ? 'boulder' : 'arrow');
      fx?.onSfx?.(attacker.type === 'catapult' ? 'attack_siege' : 'attack_bow');
      fx?.onShake?.(attacker.type === 'catapult' ? 10 : 5);
    } else {
      fx?.onMeleeAttack?.(attacker.id, cCoord, 1.2);
      fx?.onSfx?.('attack_melee');
      fx?.onShake?.(7);
    }
    fx?.onTileHit?.(cCoord, dmg);
    fx?.onBurst?.(cCoord, 'combat');
    fx?.onFloat?.(cCoord, `-${dmg}`, '#ff6b57', 1.22);
  }

  city.hp -= dmg;
  attacker.moves = 0;
  attacker.acted = true;
  cancelOrders(attacker);

  if (city.hp <= 0 && !isRanged && attacker.ownerId !== 'wild') {
    const oldOwner = city.ownerId;
    city.ownerId = attacker.ownerId;
    city.hp = Math.round(city.maxHp * 0.45);
    city.pop = Math.max(1, city.pop - 1);
    city.producing = null;
    city.productionQueue = [];
    for (const k of state.tileKeys) {
      const t = state.tiles[k];
      if (t.settlementId === city.id) {
        t.ownerId = attacker.ownerId;
        t.popAnim = performance.now();
      }
    }
    syncSettlementWorkedTiles(state, city, true);
    // Remove severed trade routes belonging to old owner involving this city
    state.tradeRoutes = state.tradeRoutes.filter(
      (r) => !(r.ownerId === oldOwner && (r.fromId === city.id || r.toId === city.id))
    );
    attacker.q = city.q;
    attacker.r = city.r;
    state.factions[attacker.ownerId].stats.combatWins++;
    if (attacker.ownerId === 'player') {
      fx?.onSfx?.('found');
      fx?.onBurst?.(cCoord, 'found');
      fx?.onShake?.(10);
      fx?.onToast?.(fmt(LOCALES[lang].toastCityCaptured, city.name), 'gold');
    }

    // Check if oldOwner eliminated
    const leftCities = state.settlements.some((s) => s.ownerId === oldOwner);
    const leftFounders = state.units.some((u) => u.ownerId === oldOwner && UNITS[u.type].canFound);
    if (!leftCities && !leftFounders && oldOwner !== 'wild') {
      state.factions[oldOwner].eliminated = true;
      state.units = state.units.filter((u) => u.ownerId !== oldOwner);
    }
    awardXp(state, attacker, 24, lang, fx);
  } else {
    if (city.hp <= 0) city.hp = 1; // Ranged bombard knocks to 1 HP for dramatic capture!
    if (retaliation > 0) {
      attacker.hp -= retaliation;
      if (visible) {
        fx?.onUnitHit?.(attacker.id, retaliation, attacker);
        fx?.onFloat?.(attacker, `-${retaliation}`, '#ff9b70', 0.95);
      }
      if (attacker.hp <= 0) {
        state.units = state.units.filter((u) => u.id !== attacker.id);
        if (state.selectedUnitId === attacker.id) state.selectedUnitId = null;
      }
    }
  }

  recomputePlayerVisibility(state);
  checkVictoryOrDefeat(state, lang, fx);
  return true;
}

export function canForageTile(state: GameState, unit: Unit): boolean {
  const def = UNITS[unit.type];
  if (!def.canForage || unit.moves <= 0 || unit.acted) return false;
  const tile = state.tiles[hexKey(unit.q, unit.r)];
  if (!tile || !isPassableLand(tile)) return false;
  return tile.richness >= 30;
}

export function performForage(state: GameState, unitId: string, lang: Language, fx?: VisualEffectsBus): boolean {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit) return false;
  const tile = state.tiles[hexKey(unit.q, unit.r)];
  if (!tile || !canForageTile(state, unit)) {
    if (unit.ownerId === 'player') {
      fx?.onSfx?.('error');
      fx?.onToast?.(LOCALES[lang].tileDepleted, 'crimson');
    }
    return false;
  }

  const f = state.factions[unit.ownerId];
  const hasBaskets = f.sparks.includes('basketry');
  let foodGain = tile.terrain === 'hills' ? 3 : 4;
  if (hasBaskets) foodGain += 2;
  let loreGain = 1;
  if (tile.resource === 'berries' || tile.resource === 'wheat') foodGain += 3;
  if (tile.resource === 'mammoth' || tile.resource === 'cattle') {
    foodGain += 3;
    loreGain += 1;
  }
  if (tile.hasRiver) foodGain += 1;
  if (tile.terrain === 'hills' || tile.resource === 'stone') loreGain += 1;
  const unitMod = getTribeUnitMod(f.presetId, unit.type);
  if (unitMod?.forageRiverOrPlainsBonus && (tile.hasRiver || tile.terrain === 'plains')) {
    foodGain += unitMod.forageRiverOrPlainsBonus;
  }

  const nearest = state.settlements
    .filter((s) => s.ownerId === unit.ownerId)
    .sort((a, b) => hexDist(a, unit) - hexDist(b, unit))[0];
  if (nearest) nearest.foodStored += foodGain;
  applySciencePoints(state, unit.ownerId, loreGain, lang, fx);

  tile.richness = Math.max(15, tile.richness - (hasBaskets ? 22 : 34));
  tile.popAnim = performance.now();
  unit.moves = 0;
  unit.acted = true;
  cancelOrders(unit);
  f.stats.forageCount++;
  if (tile.hasRiver || tile.terrain === 'plains') {
    f.stats.foragedRiverOrPlains = true;
  }

  if (unit.ownerId === 'player') {
    if (state.tutorialStep === 1) state.tutorialStep = 2;
    fx?.onSfx?.('forage');
    fx?.onBurst?.(unit, 'harvest');
    fx?.onFloat?.(unit, `+${foodGain} 🌾  +${loreGain} ✦`, '#a4f58c', 1.12);
  }
  evaluateEurekas(state, unit.ownerId, lang, fx, unit);
  return true;
}

export function canFoundAt(state: GameState, unit: Unit): { ok: boolean; reason?: 'cap' | 'close' | 'terrain' } {
  const def = UNITS[unit.type];
  if (!def.canFound) return { ok: false, reason: 'terrain' };
  const tile = state.tiles[hexKey(unit.q, unit.r)];
  if (!tile || !isPassableLand(tile)) return { ok: false, reason: 'terrain' };
  if (unit.type !== 'migrant') {
    if (getSettlementCount(state, unit.ownerId) >= getMaxSettlements(state, unit.ownerId)) {
      return { ok: false, reason: 'cap' };
    }
  }
  const tooClose = state.settlements.some((s) => hexDist(s, unit) < 3);
  if (tooClose) return { ok: false, reason: 'close' };
  return { ok: true };
}

function linkOrganicFootpath(state: GameState, newCity: Settlement): void {
  const f = state.factions[newCity.ownerId];
  if (f.era < 1) return;
  const sibling = state.settlements
    .filter((s) => s.ownerId === newCity.ownerId && s.id !== newCity.id)
    .sort((a, b) => hexDist(a, newCity) - hexDist(b, newCity))[0];
  if (!sibling || hexDist(sibling, newCity) > 6) return;
  const path = findLandPath(state, newCity, sibling, true);
  if (!path) return;
  for (const c of path) {
    const t = state.tiles[hexKey(c.q, c.r)];
    if (t && !t.hasRoad) {
      t.hasRoad = true;
      t.roadTier = f.era >= 2 ? 2 : 1;
    }
  }
}

export function foundSettlement(state: GameState, unitId: string, lang: Language, fx?: VisualEffectsBus): boolean {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit) return false;
  const check = canFoundAt(state, unit);
  const L = LOCALES[lang];
  if (!check.ok) {
    if (unit.ownerId === 'player') {
      fx?.onSfx?.('error');
      fx?.onToast?.(
        check.reason === 'cap' ? L.capReached : check.reason === 'close' ? L.tooCloseToCity : L.cantFoundHere,
        'crimson'
      );
    }
    return false;
  }

  const f = state.factions[unit.ownerId];
  const isUnpack = unit.type === 'migrant';
  const sid = allocId(state, 'set');
  const name = isUnpack && unit.packedName ? unit.packedName : nextCityName(f);
  const centerTile = state.tiles[hexKey(unit.q, unit.r)];
  const hasCapital = state.settlements.some((s) => s.ownerId === unit.ownerId && s.isCapital);

  if (centerTile.resource === 'relic') claimRelicIfPresent(state, unit, lang, fx);
  centerTile.resource = undefined;
  centerTile.improvement = undefined;
  centerTile.ownerId = unit.ownerId;
  centerTile.settlementId = sid;
  centerTile.popAnim = performance.now();

  for (const n of getNeighbors(unit.q, unit.r)) {
    const nt = state.tiles[hexKey(n.q, n.r)];
    if (nt && nt.terrain !== 'water' && !nt.ownerId) {
      nt.ownerId = unit.ownerId;
      nt.settlementId = sid;
      nt.popAnim = performance.now();
    }
  }

  const buildings = isUnpack && unit.packedBuildings ? [...unit.packedBuildings] : [];
  const baseHp = 80 + f.era * 22 + (f.sparks.includes('masonry') ? 30 : 0);
  const pop = isUnpack && unit.packedPop ? unit.packedPop : 1;
  const newCity: Settlement = {
    id: sid,
    name,
    ownerId: unit.ownerId,
    q: unit.q,
    r: unit.r,
    pop,
    foodStored: isUnpack && unit.packedFood ? unit.packedFood : 0,
    foodNeeded: 15 + pop * 8,
    cultureStored: 0,
    cultureNeeded: 16,
    hp: baseHp,
    maxHp: baseHp,
    isCapital: !hasCapital,
    canStrike: buildings.some((b) => BUILDINGS[b].canCityStrike),
    buildings,
    producing: null,
    productionQueue: [],
    turnsAtLocation: 0,
    foundedTurn: state.turn,
  };

  state.settlements.push(newCity);
  // Distribute unpacked buildings onto valid city hexes (max 3 per hex)
  for (const bId of buildings) {
    const destKey = findBestBuildingHex(state, newCity, bId, centerTile.key, true);
    if (destKey) {
      const dt = state.tiles[destKey];
      dt.buildings = [...(dt.buildings ?? []), bId];
    }
  }
  syncSettlementWorkedTiles(state, newCity, true);
  state.units = state.units.filter((u) => u.id !== unit.id);
  linkOrganicFootpath(state, newCity);

  if (unit.ownerId === 'player') {
    state.selectedUnitId = null;
    state.selectedSettlementId = sid;
    state.selectedHexKey = centerTile.key;
    recomputePlayerVisibility(state);
    checkFirstContacts(state, lang, fx);
    fx?.onSfx?.('found');
    fx?.onBurst?.(newCity, 'found');
    fx?.onShake?.(5);
    fx?.onFloat?.(newCity, isUnpack ? L.floatCampMoved : name, '#ffe694', 1.25);
    fx?.onToast?.(fmt(L.toastFounded, name), 'emerald');
    if (isUnpack && state.tutorialStep === 3) state.tutorialStep = 4;
  }
  evaluateEurekas(state, unit.ownerId, lang, fx, newCity);
  return true;
}

/** Paleolithic exclusive: pack up the Hearth Camp and migrate organically to fresher hunting grounds */
export function packPaleolithicCamp(state: GameState, settlementId: string, lang: Language, fx?: VisualEffectsBus): boolean {
  const s = state.settlements.find((c) => c.id === settlementId);
  if (!s) return false;
  const f = state.factions[s.ownerId];
  if (!ERAS[f.era].canPackCamp) return false;

  // Ensure no unit already standing exactly on camp tile (nudge friendly aside if needed)
  const blocker = state.units.find((u) => u.q === s.q && u.r === s.r);
  if (blocker) {
    const free = getNeighbors(s.q, s.r)
      .map((n) => state.tiles[hexKey(n.q, n.r)])
      .find((nt) => isPassableLand(nt) && !state.units.some((u) => u.q === nt.q && u.r === nt.r));
    if (!free) return false;
    blocker.q = free.q;
    blocker.r = free.r;
  }

  for (const k of state.tileKeys) {
    const t = state.tiles[k];
    if (t.settlementId === s.id) {
      t.settlementId = undefined;
      t.ownerId = undefined;
      t.buildings = undefined;
    }
  }

  const uid = allocId(state, 'unit');
  const moves = getMaxMoves(f, 'migrant');
  state.units.push({
    id: uid,
    type: 'migrant',
    ownerId: s.ownerId,
    q: s.q,
    r: s.r,
    hp: UNITS.migrant.maxHp,
    maxHp: UNITS.migrant.maxHp,
    moves,
    maxMoves: moves,
    xp: 0,
    level: 1,
    fortified: false,
    autoExplore: false,
    charges: 1,
    acted: false,
    packedPop: s.pop,
    packedFood: s.foodStored,
    packedName: s.name,
    packedBuildings: [...s.buildings],
    facing: 1,
  });

  state.settlements = state.settlements.filter((c) => c.id !== s.id);
  if (s.ownerId === 'player') {
    state.selectedSettlementId = null;
    state.selectedUnitId = uid;
    state.selectedHexKey = hexKey(s.q, s.r);
    recomputePlayerVisibility(state);
    fx?.onSfx?.('pack');
    fx?.onBurst?.({ q: s.q, r: s.r }, 'dust');
    fx?.onToast?.(LOCALES[lang].toastCampPacked, 'gold');
  }
  return true;
}

export function getTileImprovementChoice(tile: Tile | undefined): ImprovementType | null {
  if (!tile || !isPassableLand(tile)) return null;
  if (tile.resource === 'mammoth' || tile.resource === 'cattle') return 'pasture';
  if (tile.terrain === 'hills') return 'quarry';
  if (tile.terrain === 'forest') return 'lumber';
  if (tile.terrain === 'plains') return 'farm';
  return null;
}

export function getImprovementYieldDelta(
  tile: Tile,
  imp: ImprovementType,
  faction?: Faction
): Yields {
  const baseTile: Tile = tile.improvement ? { ...tile, improvement: undefined } : tile;
  const before = getTileYields(baseTile, faction);
  const after = getTileYields({ ...baseTile, improvement: imp, richness: 100 }, faction);
  return {
    food: after.food - before.food,
    prod: after.prod - before.prod,
    lore: after.lore - before.lore,
    gold: after.gold - before.gold,
  };
}

export function getAllowedImprovement(state: GameState, unit: Unit): ImprovementType | null {
  if (!UNITS[unit.type].canImprove || unit.charges <= 0 || unit.moves <= 0) return null;
  const tile = state.tiles[hexKey(unit.q, unit.r)];
  if (!tile || !isPassableLand(tile) || tile.improvement) return null;
  if (tile.ownerId && tile.ownerId !== unit.ownerId) return null;
  if (state.settlements.some((s) => s.q === tile.q && s.r === tile.r)) return null;
  return getTileImprovementChoice(tile);
}

export function buildImprovement(state: GameState, unitId: string, lang: Language, fx?: VisualEffectsBus): boolean {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit) return false;
  const imp = getAllowedImprovement(state, unit);
  if (!imp) return false;
  const tile = state.tiles[hexKey(unit.q, unit.r)];
  tile.improvement = imp;
  tile.richness = 100;
  tile.popAnim = performance.now();

  // Gently absorb bordering unowned tile into nearest friendly settlement
  if (!tile.ownerId) {
    const near = state.settlements
      .filter((s) => s.ownerId === unit.ownerId && hexDist(s, tile) <= 2)
      .sort((a, b) => hexDist(a, tile) - hexDist(b, tile))[0];
    if (near) {
      tile.ownerId = unit.ownerId;
      tile.settlementId = near.id;
      syncSettlementWorkedTiles(state, near, true);
    }
  }

  const f = state.factions[unit.ownerId];
  if (imp === 'farm') f.stats.farmsBuilt++;
  if (imp === 'quarry') f.stats.quarriesBuilt++;

  unit.charges--;
  unit.moves = 0;
  unit.acted = true;
  cancelOrders(unit);

  if (unit.ownerId === 'player') {
    fx?.onSfx?.('build');
    fx?.onBurst?.(tile, 'found');
    fx?.onFloat?.(tile, LOCALES[lang].improvements[imp], '#ffe89c', 1.05);
  }

  if (unit.charges <= 0) {
    state.units = state.units.filter((u) => u.id !== unit.id);
    if (state.selectedUnitId === unit.id) state.selectedUnitId = null;
  }
  evaluateEurekas(state, f.id, lang, fx, tile);
  return true;
}

export function findTradePartnerPair(state: GameState, fid: FactionId, originCoord: HexCoord): { from: Settlement; to: Settlement; path: HexCoord[] } | null {
  const cities = state.settlements.filter((s) => s.ownerId === fid);
  if (cities.length < 2) return null;
  const sorted = [...cities].sort((a, b) => hexDist(a, originCoord) - hexDist(b, originCoord));
  for (const from of sorted) {
    for (const to of sorted) {
      if (from.id === to.id) continue;
      const exists = state.tradeRoutes.some(
        (r) =>
          r.ownerId === fid &&
          ((r.fromId === from.id && r.toId === to.id) || (r.fromId === to.id && r.toId === from.id))
      );
      if (exists) continue;
      const path = findLandPath(state, from, to, true);
      if (path && path.length >= 2) return { from, to, path };
    }
  }
  return null;
}

export function establishTradeRoute(state: GameState, unitId: string, lang: Language, fx?: VisualEffectsBus): boolean {
  const unit = state.units.find((u) => u.id === unitId);
  if (!unit || !UNITS[unit.type].canTrade) return false;
  const pair = findTradePartnerPair(state, unit.ownerId, unit);
  const L = LOCALES[lang];
  if (!pair) {
    if (unit.ownerId === 'player') {
      fx?.onSfx?.('error');
      fx?.onToast?.(L.noValidTradeTarget, 'crimson');
    }
    return false;
  }

  for (const c of pair.path) {
    const t = state.tiles[hexKey(c.q, c.r)];
    if (t) {
      t.hasRoad = true;
      t.roadTier = 2;
      t.popAnim = performance.now();
    }
  }

  const dist = Math.max(3, pair.path.length - 1);
  const owner = state.factions[unit.ownerId];
  const caravanMod = getTribeUnitMod(owner.presetId, unit.type);
  const goldPerTurn = 3 + Math.floor(dist * 0.5) + (caravanMod?.routeGoldBonus ?? 0);
  const lorePerTurn = caravanMod?.routeLoreBonus ?? 0;

  state.tradeRoutes.push({
    id: allocId(state, 'route'),
    ownerId: unit.ownerId,
    fromId: pair.from.id,
    toId: pair.to.id,
    path: pair.path,
    goldPerTurn,
    foodPerTurn: 2,
    prodPerTurn: 1,
    lorePerTurn,
    progressOffset: Math.random(),
  });

  owner.stats.routesCreated++;
  state.units = state.units.filter((u) => u.id !== unit.id);
  if (state.selectedUnitId === unit.id) state.selectedUnitId = null;

  if (unit.ownerId === 'player') {
    fx?.onSfx?.('trade');
    fx?.onBurst?.(pair.from, 'sparkle');
    fx?.onBurst?.(pair.to, 'sparkle');
    fx?.onFloat?.(
      pair.from,
      lorePerTurn > 0 ? `+${goldPerTurn} ● +${lorePerTurn} ✦` : `+${goldPerTurn} ●`,
      '#ffe066',
      1.2
    );
    fx?.onToast?.(fmt(L.toastTradeOpen, pair.from.name, pair.to.name), 'gold');
  }
  evaluateEurekas(state, unit.ownerId, lang, fx, pair.from);
  checkVictoryOrDefeat(state, lang, fx);
  return true;
}

export function fortifyUnit(unit: Unit, fx?: VisualEffectsBus): void {
  cancelOrders(unit);
  unit.fortified = true;
  unit.moves = 0;
  unit.acted = true;
  fx?.onSfx?.('click');
}

export function toggleAutoExplore(state: GameState, unit: Unit, lang: Language, fx?: VisualEffectsBus): void {
  delete unit.marchTo;
  unit.autoExplore = !unit.autoExplore;
  unit.fortified = false;
  fx?.onSfx?.('click');
  if (unit.autoExplore && unit.moves > 0) {
    stepAutoExploreUnit(state, unit, lang, fx);
  }
}

export function stepAutoExploreUnit(state: GameState, unit: Unit, lang: Language, fx?: VisualEffectsBus): boolean {
  const { reachable } = computeUnitReach(state, unit);
  if (reachable.size === 0) return false;
  let bestKey: string | null = null;
  let bestScore = -9999;

  for (const [key] of reachable.entries()) {
    const t = state.tiles[key];
    if (!t) continue;
    let sc = Math.random() * 2;
    if (t.resource === 'relic') sc += 80;
    for (const n of getHexesInRange(t, getUnitVision(state, unit, t))) {
      const nt = state.tiles[hexKey(n.q, n.r)];
      if (nt && nt.vis === 0) sc += 14;
    }
    if (t.terrain === 'hills') sc += 6;
    if (sc > bestScore) {
      bestScore = sc;
      bestKey = key;
    }
  }

  // If entire neighborhood already revealed, head toward closest fog tile
  if (bestScore < 10) {
    const fogTile = state.tileKeys
      .map((k) => state.tiles[k])
      .filter((t) => isPassableLand(t) && t.vis === 0)
      .sort((a, b) => hexDist(a, unit) - hexDist(b, unit))[0];
    if (!fogTile) {
      unit.autoExplore = false;
      return false;
    }
    const longPath = findLandPath(state, unit, fogTile, true, unit.ownerId);
    if (!longPath || longPath.length < 2) {
      unit.autoExplore = false;
      return false;
    }
    const step = longPath.slice(1).reverse().find((c) => reachable.has(hexKey(c.q, c.r)));
    if (!step) return false;
    return moveUnit(state, unit.id, step, lang, fx);
  }

  if (bestKey) {
    const dest = state.tiles[bestKey];
    return moveUnit(state, unit.id, { q: dest.q, r: dest.r }, lang, fx);
  }
  return false;
}

export function fireCityStrike(state: GameState, settlementId: string, lang: Language, fx?: VisualEffectsBus): boolean {
  const city = state.settlements.find((s) => s.id === settlementId);
  if (!city || !city.canStrike) return false;
  const targets = state.units
    .filter((u) => isHostileTo(state, city.ownerId, u.ownerId) && hexDist(city, u) <= 2)
    .sort((a, b) => a.hp - b.hp);
  if (targets.length === 0) return false;

  const target = targets[0];
  const f = state.factions[city.ownerId];
  let buildingStrikeBonus = 0;
  for (const bId of city.buildings) {
    buildingStrikeBonus += getTribeBuildingMod(f.presetId, bId)?.cityStrikeBonus ?? 0;
  }
  const dmg =
    16 +
    f.era * 7 +
    (city.buildings.includes('wonder_citadel') ? 10 : 0) +
    (f.sparks.includes('tactics') ? 5 : 0) +
    buildingStrikeBonus;
  city.canStrike = false;
  target.hp -= dmg;
  const visible = city.ownerId === 'player' || state.tiles[hexKey(target.q, target.r)]?.vis === 2;
  if (visible) {
    fx?.onProjectile?.(city, target, 'arrow');
    fx?.onSfx?.('attack_bow');
    fx?.onUnitHit?.(target.id, dmg, target);
    fx?.onFloat?.(target, `-${dmg}`, '#ff6b57', 1.15);
    if (city.ownerId === 'player') {
      fx?.onToast?.(fmt(LOCALES[lang].toastCityStruck, city.name, dmg), 'emerald');
    }
  }
  if (target.hp <= 0) {
    state.units = state.units.filter((u) => u.id !== target.id);
    if (visible) {
      fx?.onSfx?.('kill');
      fx?.onBurst?.(target, 'dust');
    }
  }
  return true;
}

export function getUnitTrainBlockReason(
  state: GameState,
  fid: FactionId,
  uType: UnitType
): 'era' | 'spark' | 'cap' | 'obsolete' | 'trade' | null {
  const f = state.factions[fid];
  const def = getEffectiveUnitDef(f.presetId, uType);
  if (def.era > f.era) return 'era';
  if (def.requiredSpark && !f.sparks.includes(def.requiredSpark)) return 'spark';
  if (def.obsoleteEra !== undefined && f.era >= def.obsoleteEra) return 'obsolete';
  if (uType === 'pioneer') {
    const existingPioneers = state.units.filter((u) => u.ownerId === fid && u.type === 'pioneer').length;
    if (getSettlementCount(state, fid) + existingPioneers >= getMaxSettlements(state, fid)) {
      return 'cap';
    }
  }
  if (uType === 'caravan' && getSettlementCount(state, fid) < 2) {
    return 'trade';
  }
  return null;
}

export function getBuildingBlockReason(
  state: GameState,
  s: Settlement,
  bId: BuildingId
): 'built' | 'wonder' | 'era' | 'spark' | 'full' | null {
  const f = state.factions[s.ownerId];
  const def = getEffectiveBuildingDef(f.presetId, bId);
  if (s.buildings.includes(bId)) return 'built';
  if (def.isWonder && isWonderBuiltAnywhere(state, bId)) return 'wonder';
  if (def.era > f.era) return 'era';
  if (def.requiredSpark && !f.sparks.includes(def.requiredSpark)) return 'spark';
  const hasFreeHex = getSettlementEligibleBuildingTiles(state, s).some(
    (t) => (t.buildings?.length ?? 0) < MAX_HEX_BUILDINGS
  );
  if (!hasFreeHex) return 'full';
  return null;
}

function getQueuedPioneerCount(state: GameState, fid: FactionId): number {
  let count = 0;
  for (const city of state.settlements) {
    if (city.ownerId !== fid) continue;
    if (city.producing?.kind === 'unit' && city.producing.id === 'pioneer') count++;
    for (const q of city.productionQueue ?? []) {
      if (q.kind === 'unit' && q.id === 'pioneer') count++;
    }
  }
  return count;
}

export const MAX_PRODUCTION_QUEUE = 8;

export function promoteNextQueuedProduction(state: GameState, s: Settlement): boolean {
  if (!Array.isArray(s.productionQueue)) s.productionQueue = [];
  const f = state.factions[s.ownerId];
  while (s.productionQueue.length > 0) {
    const next = s.productionQueue.shift()!;
    if (next.kind === 'unit') {
      const uType = next.id as UnitType;
      if (getUnitTrainBlockReason(state, s.ownerId, uType)) continue;
      const cost = getEffectiveUnitDef(f.presetId, uType).cost;
      s.producing = { kind: 'unit', id: uType, cost, progress: Math.min(next.progress ?? 0, cost) };
      return true;
    } else {
      const bId = next.id as BuildingId;
      if (getBuildingBlockReason(state, s, bId)) continue;
      const destHex = findBestBuildingHex(state, s, bId, next.targetHexKey, true);
      if (!destHex) continue;
      const cost = getEffectiveBuildingDef(f.presetId, bId).cost;
      s.producing = {
        kind: 'building',
        id: bId,
        cost,
        progress: Math.min(next.progress ?? 0, cost),
        targetHexKey: destHex,
      };
      return true;
    }
  }
  s.producing = null;
  return false;
}

export function setSettlementProduction(
  state: GameState,
  settlementId: string,
  kind: 'unit' | 'building',
  id: UnitType | BuildingId,
  fx?: VisualEffectsBus,
  targetHexKey?: string
): boolean {
  const s = state.settlements.find((c) => c.id === settlementId);
  if (!s) return false;
  const f = state.factions[s.ownerId];
  if (kind === 'unit') {
    const uType = id as UnitType;
    if (getUnitTrainBlockReason(state, s.ownerId, uType)) return false;
    const cost = getEffectiveUnitDef(f.presetId, uType).cost;
    const prevProg = s.producing?.kind === kind && s.producing.id === id ? s.producing.progress : 0;
    s.producing = { kind, id, cost, progress: prevProg };
  } else {
    const bId = id as BuildingId;
    if (getBuildingBlockReason(state, s, bId)) return false;
    if (targetHexKey) {
      // Explicit hex chosen: verify it belongs to s and has room (< MAX_HEX_BUILDINGS considering other queued buildings)
      const queueCountExcludingSelf = (s.productionQueue ?? []).filter(
        (q) => q.kind === 'building' && q.id !== bId && q.targetHexKey === targetHexKey
      ).length;
      const tile = state.tiles[targetHexKey];
      if (
        !tile ||
        tile.settlementId !== s.id ||
        tile.ownerId !== s.ownerId ||
        !isPassableLand(tile) ||
        (tile.buildings?.length ?? 0) + queueCountExcludingSelf >= MAX_HEX_BUILDINGS
      ) {
        return false;
      }
    }
    const chosenHex =
      targetHexKey ??
      findBestBuildingHex(
        state,
        s,
        bId,
        s.producing?.kind === kind && s.producing.id === id ? s.producing.targetHexKey : undefined,
        true
      );
    if (!chosenHex) return false;
    const cost = getEffectiveBuildingDef(f.presetId, bId).cost;
    const prevProg = s.producing?.kind === kind && s.producing.id === id ? s.producing.progress : 0;
    s.producing = { kind, id, cost, progress: prevProg, targetHexKey: chosenHex };
    if (Array.isArray(s.productionQueue)) {
      s.productionQueue = s.productionQueue.filter((q) => !(q.kind === 'building' && q.id === bId));
    }
  }
  if (s.ownerId === 'player') fx?.onSfx?.('select');
  return true;
}

export function enqueueSettlementProduction(
  state: GameState,
  settlementId: string,
  kind: 'unit' | 'building',
  id: UnitType | BuildingId,
  fx?: VisualEffectsBus,
  targetHexKey?: string
): boolean {
  const s = state.settlements.find((c) => c.id === settlementId);
  if (!s) return false;
  if (!Array.isArray(s.productionQueue)) s.productionQueue = [];
  const f = state.factions[s.ownerId];

  let item: ProductionItem;
  if (kind === 'unit') {
    const uType = id as UnitType;
    if (getUnitTrainBlockReason(state, s.ownerId, uType)) return false;
    if (uType === 'pioneer') {
      const existingPioneers = state.units.filter((u) => u.ownerId === s.ownerId && u.type === 'pioneer').length;
      const queuedPioneers = getQueuedPioneerCount(state, s.ownerId);
      if (getSettlementCount(state, s.ownerId) + existingPioneers + queuedPioneers >= getMaxSettlements(state, s.ownerId)) {
        return false;
      }
    }
    const cost = getEffectiveUnitDef(f.presetId, uType).cost;
    item = { kind: 'unit', id: uType, cost, progress: 0 };
  } else {
    const bId = id as BuildingId;
    if (getBuildingBlockReason(state, s, bId)) return false;
    const alreadyInThisCity =
      (s.producing?.kind === 'building' && s.producing.id === bId) ||
      s.productionQueue.some((q) => q.kind === 'building' && q.id === bId);
    if (alreadyInThisCity) return false;
    const def = getEffectiveBuildingDef(f.presetId, bId);
    if (def.isWonder) {
      const wonderQueuedElsewhere = state.settlements.some(
        (other) =>
          other.ownerId === s.ownerId &&
          ((other.producing?.kind === 'building' && other.producing.id === bId) ||
            (other.productionQueue ?? []).some((q) => q.kind === 'building' && q.id === bId))
      );
      if (wonderQueuedElsewhere) return false;
    }
    if (targetHexKey && !canPlaceBuildingOnTile(state, s, targetHexKey, false)) {
      return false;
    }
    const chosenHex = findBestBuildingHex(state, s, bId, targetHexKey, false);
    if (!chosenHex) return false;
    item = { kind: 'building', id: bId, cost: def.cost, progress: 0, targetHexKey: chosenHex };
  }

  if (!s.producing) {
    s.producing = item;
  } else {
    if (s.productionQueue.length >= MAX_PRODUCTION_QUEUE) return false;
    s.productionQueue.push(item);
  }
  if (s.ownerId === 'player') fx?.onSfx?.('select');
  return true;
}

export function removeQueuedProduction(
  state: GameState,
  settlementId: string,
  index: number,
  fx?: VisualEffectsBus
): boolean {
  const s = state.settlements.find((c) => c.id === settlementId);
  if (!s) return false;
  if (!Array.isArray(s.productionQueue)) s.productionQueue = [];
  if (index === -1) {
    if (!s.producing) return false;
    s.producing = null;
    promoteNextQueuedProduction(state, s);
  } else if (index >= 0 && index < s.productionQueue.length) {
    s.productionQueue.splice(index, 1);
  } else {
    return false;
  }
  if (s.ownerId === 'player') fx?.onSfx?.('click');
  return true;
}

export function moveQueuedProduction(
  state: GameState,
  settlementId: string,
  index: number,
  delta: -1 | 1,
  fx?: VisualEffectsBus
): boolean {
  const s = state.settlements.find((c) => c.id === settlementId);
  if (!s || !Array.isArray(s.productionQueue)) return false;
  const target = index + delta;
  if (index < 0 || index >= s.productionQueue.length || target < 0 || target >= s.productionQueue.length) {
    return false;
  }
  const [item] = s.productionQueue.splice(index, 1);
  s.productionQueue.splice(target, 0, item);
  if (s.ownerId === 'player') fx?.onSfx?.('click');
  return true;
}

function spawnUnitNear(state: GameState, s: Settlement, uType: UnitType): Unit {
  const candidates = [{ q: s.q, r: s.r }, ...getNeighbors(s.q, s.r)];
  const spot =
    candidates.find((c) => {
      const t = state.tiles[hexKey(c.q, c.r)];
      return isPassableLand(t) && !state.units.some((u) => u.q === c.q && u.r === c.r);
    }) ?? { q: s.q, r: s.r };
  const f = state.factions[s.ownerId];
  const moves = getMaxMoves(f, uType);
  const maxHp = getUnitBaseMaxHp(f, uType);

  const u: Unit = {
    id: allocId(state, 'unit'),
    type: uType,
    ownerId: s.ownerId,
    q: spot.q,
    r: spot.r,
    hp: maxHp,
    maxHp,
    moves,
    maxMoves: moves,
    xp: 0,
    level: 1,
    fortified: false,
    autoExplore: false,
    charges: getUnitStartingCharges(f, uType),
    acted: false,
    facing: 1,
  };
  state.units.push(u);
  return u;
}

function applyCompletedBuilding(
  state: GameState,
  s: Settlement,
  bId: BuildingId,
  lang: Language,
  fx?: VisualEffectsBus,
  targetHexKey?: string
): void {
  const f = state.factions[s.ownerId];
  const def = getEffectiveBuildingDef(f.presetId, bId);
  const chosenHex = findBestBuildingHex(state, s, bId, targetHexKey, true);
  if (!chosenHex) return;

  if (!s.buildings.includes(bId)) s.buildings.push(bId);
  const destTile = state.tiles[chosenHex];
  if (destTile) {
    destTile.buildings = [...(destTile.buildings ?? []), bId];
    destTile.popAnim = performance.now();
  }
  if (def.defenseBonus) {
    s.maxHp += def.defenseBonus;
    s.hp = Math.min(s.maxHp, s.hp + def.defenseBonus);
  }
  if (def.canCityStrike) s.canStrike = true;

  const effectCoord = destTile ?? s;
  const bName = getLocalizedBuildingInfo(lang, f.presetId, bId).name;
  if (def.isWonder) {
    f.stats.wondersBuilt++;
    // Cancel any rival working on the same wonder with small gold refund and purge queued copies
    for (const other of state.settlements) {
      if (Array.isArray(other.productionQueue)) {
        other.productionQueue = other.productionQueue.filter((q) => !(q.kind === 'building' && q.id === bId));
      }
      if (other.id !== s.id && other.producing?.kind === 'building' && other.producing.id === bId) {
        other.producing = null;
        state.factions[other.ownerId].gold += 35;
        promoteNextQueuedProduction(state, other);
      }
    }
    fx?.onSfx?.('era_up');
    fx?.onBurst?.(effectCoord, 'era');
    fx?.onShake?.(8);
    fx?.onToast?.(fmt(LOCALES[lang].toastWonderBuilt, s.name, bName), 'era');
  } else if (s.ownerId === 'player') {
    fx?.onSfx?.('build');
    fx?.onBurst?.(effectCoord, 'found');
    fx?.onToast?.(fmt(LOCALES[lang].toastBuilt, s.name, bName), 'emerald');
  }
  evaluateEurekas(state, s.ownerId, lang, fx, effectCoord);
}

export function buyWithGold(
  state: GameState,
  settlementId: string,
  kind: 'unit' | 'building',
  id: UnitType | BuildingId,
  lang: Language,
  fx?: VisualEffectsBus,
  targetHexKey?: string
): boolean {
  const s = state.settlements.find((c) => c.id === settlementId);
  if (!s) return false;
  const f = state.factions[s.ownerId];
  const def = kind === 'unit' ? getEffectiveUnitDef(f.presetId, id as UnitType) : getEffectiveBuildingDef(f.presetId, id as BuildingId);
  const goldCost = getGoldPrice(f, def.goldCost);
  if (!goldCost) return false;
  if (f.gold < goldCost) {
    if (s.ownerId === 'player') {
      fx?.onSfx?.('error');
      fx?.onToast?.(LOCALES[lang].toastNotEnoughGold, 'crimson');
    }
    return false;
  }

  if (kind === 'unit') {
    const uType = id as UnitType;
    if (getUnitTrainBlockReason(state, s.ownerId, uType)) return false;
    f.gold -= goldCost;
    const spawned = spawnUnitNear(state, s, uType);
    if (s.producing?.kind === 'unit' && s.producing.id === uType) {
      s.producing = null;
      promoteNextQueuedProduction(state, s);
    }
    if (s.ownerId === 'player') {
      state.selectedSettlementId = null;
      state.selectedUnitId = spawned.id;
      state.selectedHexKey = hexKey(spawned.q, spawned.r);
      fx?.onSfx?.('trade');
      fx?.onBurst?.(spawned, 'sparkle');
      fx?.onToast?.(
        fmt(LOCALES[lang].toastTrained, s.name, getLocalizedUnitInfo(lang, f.presetId, uType).name),
        'emerald'
      );
    }
  } else {
    const bId = id as BuildingId;
    if (getBuildingBlockReason(state, s, bId)) return false;
    if (targetHexKey) {
      const tile = state.tiles[targetHexKey];
      if (
        !tile ||
        tile.settlementId !== s.id ||
        tile.ownerId !== s.ownerId ||
        !isPassableLand(tile) ||
        (tile.buildings?.length ?? 0) >= MAX_HEX_BUILDINGS
      ) {
        return false;
      }
    }
    const chosenHex = findBestBuildingHex(state, s, bId, targetHexKey, true);
    if (!chosenHex) return false;
    f.gold -= goldCost;
    if (Array.isArray(s.productionQueue)) {
      s.productionQueue = s.productionQueue.filter((q) => !(q.kind === 'building' && q.id === bId));
    }
    if (s.producing?.kind === 'building' && s.producing.id === bId) {
      s.producing = null;
      promoteNextQueuedProduction(state, s);
    }
    applyCompletedBuilding(state, s, bId, lang, fx, chosenHex);
  }
  checkVictoryOrDefeat(state, lang, fx);
  return true;
}

function completeSparkDiscovery(
  state: GameState,
  fid: FactionId,
  sparkId: SparkId,
  lang: Language,
  fx?: VisualEffectsBus
): void {
  const f = state.factions[fid];
  if (f.sparks.includes(sparkId)) return;
  f.sparks.push(sparkId);
  if (f.researchProgress) delete f.researchProgress[sparkId];
  if (f.activeResearch === sparkId) f.activeResearch = null;
  if (Array.isArray(f.researchQueue)) {
    f.researchQueue = f.researchQueue.filter((q) => q !== sparkId);
  }

  // Instant passive touches
  if (sparkId === 'masonry' || sparkId === 'leather_armor' || sparkId === 'law_codes') {
    const cityHpBonus = sparkId === 'masonry' ? 30 : sparkId === 'law_codes' ? 15 : 10;
    for (const s of state.settlements) {
      if (s.ownerId === fid) {
        s.maxHp += cityHpBonus;
        s.hp += cityHpBonus;
      }
    }
  }
  if (sparkId === 'diplomacy_lore') {
    for (const rid of ['rival_1', 'rival_2'] as FactionId[]) {
      const rf = state.factions[rid];
      if (!rf.eliminated && rf.diplomacy !== 'unmet') {
        rf.relation = Math.min(100, rf.relation + 15);
      }
    }
  }
  if (
    sparkId === 'carpentry' ||
    sparkId === 'guilds' ||
    sparkId === 'hideworking' ||
    sparkId === 'wheel' ||
    sparkId === 'leather_armor' ||
    sparkId === 'tactics'
  ) {
    for (const u of state.units) {
      if (u.ownerId !== fid) continue;
      if ((sparkId === 'carpentry' || sparkId === 'guilds') && u.type === 'artisan') u.charges++;
      const def = getEffectiveUnitDef(f.presetId, u.type);
      if (sparkId === 'leather_armor' && !def.isCivilian) {
        u.maxHp += 15;
        u.hp += 15;
      }
      if (
        (sparkId === 'hideworking' && def.canFound) ||
        (sparkId === 'wheel' && u.type === 'caravan') ||
        (sparkId === 'tactics' && !def.isCivilian)
      ) {
        const max = getMaxMoves(f, u.type);
        if (u.moves > 0) u.moves += max - u.maxMoves;
        u.maxMoves = max;
      }
    }
  }

  const cap = state.settlements.find((s) => s.ownerId === fid);
  if (fid === 'player') {
    if (state.tutorialStep === 2) state.tutorialStep = 3;
    recomputePlayerVisibility(state);
    fx?.onSfx?.('spark');
    if (cap) {
      fx?.onBurst?.(cap, 'sparkle');
      fx?.onFloat?.(cap, LOCALES[lang].sparks[sparkId].name, '#bfe2ff', 1.15);
    }
    fx?.onToast?.(fmt(LOCALES[lang].toastSpark, LOCALES[lang].sparks[sparkId].name), 'gold');
  }
  evaluateEurekas(state, fid, lang, fx, cap);
  checkVictoryOrDefeat(state, lang, fx);
}

export function applySciencePoints(
  state: GameState,
  fid: FactionId,
  amount: number,
  lang: Language,
  fx?: VisualEffectsBus
): SparkId[] {
  const f = state.factions[fid];
  if (!f || f.eliminated || fid === 'wild') return [];
  normalizeResearch(f);
  f.researchProgress ??= {};
  let pool = Math.max(0, (f.lore || 0) + Math.max(0, amount));
  f.lore = 0;

  const unlocked: SparkId[] = [];
  let guard = 0;
  while (guard < 40) {
    guard++;
    normalizeResearch(f);
    const active = f.activeResearch;
    if (!active) break;
    const needed = getTechRemainingLore(f, active);
    if (needed <= 0) {
      completeSparkDiscovery(state, fid, active, lang, fx);
      unlocked.push(active);
      continue;
    }
    if (pool <= 0) break;
    if (pool >= needed) {
      f.researchProgress[active] = getSparkCost(f, active);
      pool -= needed;
      completeSparkDiscovery(state, fid, active, lang, fx);
      unlocked.push(active);
    } else {
      f.researchProgress[active] = (f.researchProgress[active] ?? 0) + pool;
      pool = 0;
    }
  }

  // Only buffer unspent science while no research project is active
  if (pool > 0) {
    f.lore = pool;
  }
  return unlocked;
}

export function setActiveResearch(
  state: GameState,
  fid: FactionId,
  sparkId: SparkId,
  lang: Language,
  fx?: VisualEffectsBus
): boolean {
  const f = state.factions[fid];
  if (!f || !canQueueResearch(f, sparkId)) {
    if (fid === 'player') fx?.onSfx?.('error');
    return false;
  }
  const chain = getTechPrerequisiteChain(sparkId).filter((req) => !f.sparks.includes(req));
  const fullPath = [...chain, sparkId];
  if (fullPath.some((id) => SPARK_MAP[id].era > f.era)) {
    if (fid === 'player') fx?.onSfx?.('error');
    return false;
  }
  const tail = (f.researchQueue ?? []).filter((id) => !fullPath.includes(id));
  f.activeResearch = fullPath[0];
  f.researchQueue = [...fullPath.slice(1), ...tail].slice(0, MAX_RESEARCH_QUEUE);
  if (fid === 'player') fx?.onSfx?.('select');
  applySciencePoints(state, fid, 0, lang, fx);
  return true;
}

export function enqueueResearch(
  state: GameState,
  fid: FactionId,
  sparkId: SparkId,
  lang: Language,
  fx?: VisualEffectsBus
): boolean {
  const f = state.factions[fid];
  if (!f || !canQueueResearch(f, sparkId)) return false;
  normalizeResearch(f);
  const existing = new Set<SparkId>([...(f.sparks ?? []), ...(f.activeResearch ? [f.activeResearch] : []), ...(f.researchQueue ?? [])]);
  if (existing.has(sparkId)) return false;

  const missingChain = getTechPrerequisiteChain(sparkId).filter((req) => !existing.has(req));
  const additions = [...missingChain, sparkId];
  if (additions.some((id) => SPARK_MAP[id].era > f.era)) {
    if (fid === 'player') fx?.onSfx?.('error');
    return false;
  }
  if (!f.activeResearch) {
    f.activeResearch = additions[0];
    f.researchQueue = additions.slice(1, MAX_RESEARCH_QUEUE + 1);
  } else {
    const combined = [...(f.researchQueue ?? []), ...additions];
    if (combined.length > MAX_RESEARCH_QUEUE) return false;
    f.researchQueue = combined;
  }
  if (fid === 'player') fx?.onSfx?.('click');
  applySciencePoints(state, fid, 0, lang, fx);
  return true;
}

export function removeQueuedResearch(
  state: GameState,
  fid: FactionId,
  index: number,
  fx?: VisualEffectsBus
): boolean {
  const f = state.factions[fid];
  if (!f) return false;
  normalizeResearch(f);
  if (index === -1) {
    // Cancel active and promote first valid item from queue
    if (!f.activeResearch) return false;
    const removed = f.activeResearch;
    f.activeResearch = null;
    f.researchQueue = (f.researchQueue ?? []).filter((id) => !getTechPrerequisiteChain(id).includes(removed));
    normalizeResearch(f);
    if (fid === 'player') fx?.onSfx?.('click');
    return true;
  }
  const queue = f.researchQueue ?? [];
  if (index < 0 || index >= queue.length) return false;
  const removed = queue[index];
  f.researchQueue = queue.filter((id, i) => i !== index && !getTechPrerequisiteChain(id).includes(removed));
  if (fid === 'player') fx?.onSfx?.('click');
  return true;
}

export function moveQueuedResearch(
  state: GameState,
  fid: FactionId,
  index: number,
  delta: -1 | 1,
  fx?: VisualEffectsBus
): boolean {
  const f = state.factions[fid];
  if (!f || !Array.isArray(f.researchQueue)) return false;
  const target = index + delta;
  if (index < 0 || index >= f.researchQueue.length || target < 0 || target >= f.researchQueue.length) return false;
  const copy = [...f.researchQueue];
  const [moved] = copy.splice(index, 1);
  copy.splice(target, 0, moved);
  // Ensure every item appears after all of its unowned prerequisites
  const resolved = new Set<SparkId>([...f.sparks, ...(f.activeResearch ? [f.activeResearch] : [])]);
  for (const id of copy) {
    if (getTechPrerequisites(id).some((req) => !resolved.has(req))) {
      return false;
    }
    resolved.add(id);
  }
  f.researchQueue = copy;
  if (fid === 'player') fx?.onSfx?.('click');
  return true;
}

export function unlockSpark(
  state: GameState,
  fid: FactionId,
  sparkId: SparkId,
  lang: Language,
  fx?: VisualEffectsBus
): boolean {
  const f = state.factions[fid];
  if (!canUnlockSpark(f, sparkId)) {
    if (fid === 'player') fx?.onSfx?.('error');
    return false;
  }
  f.lore -= getTechRemainingLore(f, sparkId);
  completeSparkDiscovery(state, fid, sparkId, lang, fx);
  return true;
}

export function advanceEra(state: GameState, fid: FactionId, lang: Language, fx?: VisualEffectsBus): boolean {
  const f = state.factions[fid];
  if (!canAdvanceEra(f)) return false;

  f.era = (f.era + 1) as EraId;
  for (const s of state.settlements) {
    if (s.ownerId !== fid) continue;
    s.maxHp += 24;
    s.hp = Math.min(s.maxHp, s.hp + 30);
    const t = state.tiles[hexKey(s.q, s.r)];
    if (t) t.popAnim = performance.now();
  }

  // Upgrade roads visually when entering Bronze/Classical
  if (f.era >= 2) {
    for (const k of state.tileKeys) {
      const t = state.tiles[k];
      if (t.hasRoad && t.ownerId === fid) t.roadTier = 2;
    }
    // Mammoths gradually transition into domesticated cattle herds as millennia roll into the Bronze Age
    for (const k of state.tileKeys) {
      const t = state.tiles[k];
      if (t.resource === 'mammoth' && (t.ownerId === fid || fid === 'player')) {
        t.resource = 'cattle';
      }
    }
  }

  // Reset wild depletion once Neolithic agriculture blossoms
  if (f.era >= 1) {
    for (const k of state.tileKeys) {
      const t = state.tiles[k];
      if (t.ownerId === fid) t.richness = 100;
    }
  }

  const L = LOCALES[lang];
  if (fid === 'player') {
    state.pendingEraBanner = f.era;
    if (state.tutorialStep < 4) state.tutorialStep = 4;
    const cap = state.settlements.find((s) => s.ownerId === 'player');
    if (cap) {
      fx?.onFocus?.(cap);
      fx?.onBurst?.(cap, 'era');
    }
    for (const s of state.settlements) {
      if (s.ownerId === 'player') fx?.onBurst?.(s, 'era');
    }
    fx?.onFlash?.('#ffe9a6', 0.42);
    fx?.onShake?.(8);
    fx?.onSfx?.('era_up');
    fx?.onToast?.(fmt(L.toastNewEra, L.eras[f.era].name), 'era');
  } else if (f.diplomacy !== 'unmet') {
    fx?.onToast?.(fmt(L.toastRivalEra, f.name, L.eras[f.era].name), 'info');
  }
  return true;
}

export interface BorderExpansionPreview {
  lockedByEra: boolean;
  cultureStored: number;
  cultureNeeded: number;
  culturePerTurn: number;
  turnsLeft: number | null;
  tile: Tile | null;
  targetLabel: string | null;
}

export function getSettlementCulturePerTurn(state: GameState, s: Settlement): number {
  const f = state.factions[s.ownerId];
  const sy = getSettlementYields(state, s);
  let buildingCultureBonus = 0;
  for (const bId of s.buildings) {
    buildingCultureBonus += getTribeBuildingMod(f.presetId, bId)?.culturePerTurnBonus ?? 0;
  }
  const techCulture =
    (f.sparks.includes('theatre') ? 3 : 0) +
    (f.sparks.includes('oral_tradition') && s.buildings.includes('totem') ? 1 : 0) +
    (f.sparks.includes('law_codes') ? 1 : 0);
  return Math.max(2, sy.lore) + techCulture + buildingCultureBonus;
}

export function pickNextBorderCandidate(state: GameState, s: Settlement): Tile | null {
  const f = state.factions[s.ownerId];
  const maxR = ERAS[f.era].territoryMaxRadius;
  const candidates = getHexesInRange(s, maxR)
    .map((c) => state.tiles[hexKey(c.q, c.r)])
    .filter(
      (t): t is Tile =>
        Boolean(t) &&
        !t.ownerId &&
        t.terrain !== 'water' &&
        getNeighbors(t.q, t.r).some((n) => state.tiles[hexKey(n.q, n.r)]?.settlementId === s.id)
    );
  if (candidates.length === 0) return null;

  candidates.sort((a, b) => {
    const score = (t: Tile) =>
      (t.resource ? 16 : 0) +
      (t.hasRiver ? 8 : 0) +
      (t.terrain === 'plains' ? 6 : t.terrain === 'forest' ? 5 : t.terrain === 'hills' ? 4 : -4) -
      hexDist(t, s) * 3;
    return score(b) - score(a) || a.key.localeCompare(b.key);
  });

  return candidates[0];
}

export function getNextBorderExpansionPreview(
  state: GameState,
  s: Settlement,
  lang: Language
): BorderExpansionPreview {
  const f = state.factions[s.ownerId];
  const culturePerTurn = getSettlementCulturePerTurn(state, s);
  if (f.era < 1) {
    return {
      lockedByEra: true,
      cultureStored: s.cultureStored,
      cultureNeeded: s.cultureNeeded,
      culturePerTurn: 0,
      turnsLeft: null,
      tile: null,
      targetLabel: null,
    };
  }
  const tile = pickNextBorderCandidate(state, s);
  if (!tile) {
    return {
      lockedByEra: false,
      cultureStored: s.cultureStored,
      cultureNeeded: s.cultureNeeded,
      culturePerTurn,
      turnsLeft: null,
      tile: null,
      targetLabel: null,
    };
  }
  const turnsLeft = Math.max(1, Math.ceil((s.cultureNeeded - s.cultureStored) / Math.max(1, culturePerTurn)));
  const baseLabel = getSettlementHexLabel(state, s, tile.key, lang);
  const targetLabel = tile.resource ? `${baseLabel} • ${LOCALES[lang].resources[tile.resource]}` : baseLabel;
  return {
    lockedByEra: false,
    cultureStored: s.cultureStored,
    cultureNeeded: s.cultureNeeded,
    culturePerTurn,
    turnsLeft,
    tile,
    targetLabel,
  };
}

function expandBorders(state: GameState, s: Settlement, lang: Language, fx?: VisualEffectsBus): void {
  const pick = pickNextBorderCandidate(state, s);
  if (!pick) return;
  pick.ownerId = s.ownerId;
  pick.settlementId = s.id;
  pick.popAnim = performance.now();
  syncSettlementWorkedTiles(state, s, true);
  if (s.ownerId === 'player') {
    fx?.onSfx?.('border');
    fx?.onBurst?.(pick, 'sparkle');
    fx?.onToast?.(fmt(LOCALES[lang].toastBorderPop, s.name), 'info');
  }
}

export function performDiplomacy(
  state: GameState,
  rivalId: FactionId,
  action: 'peace' | 'trade' | 'gift' | 'war',
  lang: Language,
  fx?: VisualEffectsBus
): boolean {
  const rf = state.factions[rivalId];
  const pf = state.factions.player;
  if (!rf || rf.eliminated || rf.diplomacy === 'unmet') return false;
  const L = LOCALES[lang];

  if (action === 'war' && rf.diplomacy !== 'war') {
    rf.diplomacy = 'war';
    rf.relation = Math.max(-100, rf.relation - 55);
    fx?.onSfx?.('attack_melee');
    fx?.onToast?.(fmt(L.toastWarDeclared, rf.name), 'crimson');
    return true;
  }
  if (action === 'peace' && rf.diplomacy === 'war') {
    rf.diplomacy = 'peace';
    rf.relation = Math.max(-10, rf.relation + 30);
    fx?.onSfx?.('diplomacy');
    fx?.onToast?.(fmt(L.toastPeaceSigned, rf.name), 'emerald');
    return true;
  }
  if (action === 'trade' && rf.diplomacy === 'peace' && rf.relation >= 15) {
    rf.diplomacy = 'trade';
    rf.relation = Math.min(100, rf.relation + 20);
    fx?.onSfx?.('trade');
    fx?.onToast?.(fmt(L.toastTradeSigned, rf.name), 'gold');
    return true;
  }
  if (action === 'gift' && pf.gold >= 25 && rf.giftCooldown <= 0) {
    pf.gold -= 25;
    rf.gold += 25;
    rf.relation = Math.min(100, rf.relation + 25);
    rf.giftCooldown = 5;
    fx?.onSfx?.('trade');
    fx?.onToast?.(fmt(L.toastGiftSent, rf.name), 'gold');
    return true;
  }
  return false;
}

function runFactionTurnEconomy(state: GameState, fid: FactionId, lang: Language, fx?: VisualEffectsBus): void {
  const f = state.factions[fid];
  if (f.eliminated || fid === 'wild') return;
  if (f.giftCooldown > 0) f.giftCooldown--;

  const income = getFactionIncome(state, fid);
  f.gold += income.gold;
  applySciencePoints(state, fid, income.lore, lang, fx);

  const L = LOCALES[lang];

  for (const s of state.settlements) {
    if (s.ownerId !== fid) continue;
    s.turnsAtLocation++;
    const sy = getSettlementYields(state, s);
    s.canStrike = s.buildings.some((b) => BUILDINGS[b].canCityStrike);

    // Passive camp healing
    if (s.hp < s.maxHp) {
      s.hp = Math.min(s.maxHp, s.hp + 10);
    }

    // Paleolithic local wild richness gradually lowers while rooted in the same campsite
    if (f.era === 0) {
      for (const c of getHexesInRange(s, 1)) {
        const t = state.tiles[hexKey(c.q, c.r)];
        if (t && isPassableLand(t)) {
          t.richness = Math.max(24, t.richness - 3);
        }
      }
      const center = state.tiles[hexKey(s.q, s.r)];
      if (fid === 'player' && center && s.turnsAtLocation === 10 && center.richness <= 72) {
        fx?.onToast?.(fmt(L.toastDepletedWarn, s.name), 'gold');
      }
    }

    // Population growth respecting strict organic Epoch cap!
    const popCap = getSettlementMaxPop(state, s);
    const surplus = Math.max(1, sy.food - s.pop * 1.35);
    if (s.pop < popCap) {
      s.foodStored += surplus;
      if (s.foodStored >= s.foodNeeded) {
        s.foodStored -= s.foodNeeded;
        s.pop++;
        s.foodNeeded = Math.round(16 + s.pop * 9 + s.pop * s.pop * 1.1);
        syncSettlementWorkedTiles(state, s, true);
        const ct = state.tiles[hexKey(s.q, s.r)];
        if (ct) ct.popAnim = performance.now();
        if (fid === 'player') {
          fx?.onBurst?.(s, 'harvest');
          fx?.onFloat?.(s, `+1 POP (${s.pop})`, '#9ef08a', 1.12);
          fx?.onToast?.(fmt(L.toastGrowth, s.name, s.pop), 'emerald');
        }
        evaluateEurekas(state, fid, lang, fx, s);
      }
    } else if (fid === 'player' && s.foodStored < s.foodNeeded) {
      s.foodStored = s.foodNeeded;
      if (s.turnsAtLocation % 8 === 0) {
        fx?.onToast?.(fmt(L.toastPopCapped, s.name, popCap), 'info');
      }
    }

    // Organic territory border expansion (locked to radius 1 in Paleolithic!)
    if (f.era >= 1) {
      s.cultureStored += getSettlementCulturePerTurn(state, s);
      if (s.cultureStored >= s.cultureNeeded) {
        s.cultureStored -= s.cultureNeeded;
        s.cultureNeeded = Math.round(s.cultureNeeded * 1.48);
        expandBorders(state, s, lang, fx);
      }
    }

    // Production progress
    if (s.producing) {
      let prodGain = sy.prod;
      if (s.producing.kind === 'building' && BUILDINGS[s.producing.id as BuildingId].isWonder) {
        const wonderMult =
          1 + (f.sparks.includes('architecture') ? 0.15 : 0) + (f.sparks.includes('mathematics') ? 0.15 : 0);
        if (wonderMult > 1) prodGain = Math.ceil(prodGain * wonderMult);
      }
      s.producing.progress += prodGain;
      if (s.producing.progress >= s.producing.cost) {
        const done = s.producing;
        s.producing = null;
        if (done.kind === 'unit') {
          const uType = done.id as UnitType;
          const spawned = spawnUnitNear(state, s, uType);
          if (fid === 'player') {
            fx?.onSfx?.('found');
            fx?.onBurst?.(spawned, 'sparkle');
            fx?.onToast?.(
              fmt(L.toastTrained, s.name, getLocalizedUnitInfo(lang, f.presetId, uType).name),
              'emerald'
            );
          }
        } else {
          applyCompletedBuilding(state, s, done.id as BuildingId, lang, fx, done.targetHexKey);
        }
        promoteNextQueuedProduction(state, s);
      }
    } else if (Array.isArray(s.productionQueue) && s.productionQueue.length > 0) {
      promoteNextQueuedProduction(state, s);
    }
  }
}

function runRivalAI(state: GameState, fid: FactionId, lang: Language, fx?: VisualEffectsBus): void {
  const f = state.factions[fid];
  if (f.eliminated) return;

  // Dependencies are part of the whole research model: the AI picks a valid
  // per-turn research queue prioritizing missing era catalysts and branches.
  evaluateEurekas(state, fid, lang);
  normalizeResearch(f);
  if (!f.activeResearch) {
    const era = ERAS[f.era];
    const researched = f.sparks.filter((id) => SPARK_MAP[id].era === f.era).length;
    const catalyst = era.catalystSpark;
    const catalystOwned = !catalyst || f.sparks.includes(catalyst);
    const needed = researched < era.sparksRequiredToAdvance;
    const catalystPath =
      catalyst && !catalystOwned
        ? getTechPrerequisiteChain(catalyst).filter((id) => !f.sparks.includes(id))
        : [];
    const available = SPARKS.filter(
      (tech) => canQueueResearch(f, tech.id) && getMissingTechPrerequisites(f, tech.id).length === 0
    );
    const priority = (tech: SparkDef) => {
      if (catalystPath.includes(tech.id)) return 0;
      if (tech.id === catalyst) return 1;
      if (needed && tech.era === f.era) return 2;
      if (tech.era < f.era) return 3;
      return 4;
    };
    const next = [...available].sort(
      (a, b) =>
        priority(a) - priority(b) ||
        Number(b.isCatalyst ?? false) - Number(a.isCatalyst ?? false) ||
        Number(f.eurekas.includes(b.id)) - Number(f.eurekas.includes(a.id)) ||
        a.cost - b.cost
    )[0];
    if (next) {
      setActiveResearch(state, fid, next.id, lang, fx);
    }
  } else if (f.lore > 0) {
    applySciencePoints(state, fid, 0, lang, fx);
  }
  if (canAdvanceEra(f)) {
    advanceEra(state, fid, lang, fx);
  }

  // 2. Gentle diplomacy drift
  if (f.diplomacy === 'peace') {
    const aggro = DIFFICULTIES[state.config.difficulty].aiAggro;
    if (state.turn > 32 && f.relation < -15 && Math.random() < aggro * 0.08) {
      f.diplomacy = 'war';
      fx?.onToast?.(fmt(LOCALES[lang].toastWarDeclared, f.name), 'crimson');
    } else if (state.turn % 10 === 0 && Math.random() < aggro * 0.35) {
      f.relation = Math.max(-45, f.relation - 4);
    }
  }

  // 3. Pick smart settlement production respecting epoch caps
  const myUnits = state.units.filter((u) => u.ownerId === fid);
  const myCities = state.settlements.filter((s) => s.ownerId === fid);
  for (const s of myCities) {
    // Fire city strike if hostile nearby
    if (s.canStrike) fireCityStrike(state, s.id, lang, fx);
    if (s.producing) continue;

    const militaryCount = myUnits.filter((u) => UNITS[u.type].strength >= 12).length;
    const canPioneer = !getUnitTrainBlockReason(state, fid, 'pioneer');
    const canCaravan = !getUnitTrainBlockReason(state, fid, 'caravan') && Boolean(findTradePartnerPair(state, fid, s));
    const canArtisan = !getUnitTrainBlockReason(state, fid, 'artisan') && !myUnits.some((u) => u.type === 'artisan');

    if (canPioneer && myCities.length < getMaxSettlements(state, fid) && s.pop >= 2 && Math.random() < 0.7) {
      setSettlementProduction(state, s.id, 'unit', 'pioneer');
    } else if (canCaravan && Math.random() < 0.65) {
      setSettlementProduction(state, s.id, 'unit', 'caravan');
    } else if (militaryCount < myCities.length + 2) {
      const milOptions: UnitType[] = ['legionary', 'catapult', 'spearman', 'archer', 'hunter', 'forager'];
      const pick = milOptions.find((ut) => !getUnitTrainBlockReason(state, fid, ut));
      if (pick) setSettlementProduction(state, s.id, 'unit', pick);
    } else if (canArtisan && Math.random() < 0.5) {
      setSettlementProduction(state, s.id, 'unit', 'artisan');
    } else {
      const bOptions: BuildingId[] = [
        'wonder_library',
        'wonder_forum',
        'wonder_citadel',
        'academy',
        'aqueduct',
        'tablet_house',
        'foundry',
        'agora',
        'kiln',
        'carpenter',
        'canal',
        'kraal',
        'megalith',
        'granary',
        'palisade',
        'totem',
        'drying_rack',
      ];
      const pickB = bOptions.find((b) => !getBuildingBlockReason(state, s, b));
      if (pickB) setSettlementProduction(state, s.id, 'building', pickB);
      else {
        const fallback = TRAINABLE_UNITS.find((ut) => !getUnitTrainBlockReason(state, fid, ut));
        if (fallback) setSettlementProduction(state, s.id, 'unit', fallback);
      }
    }
  }

  // 4. Move AI units meaningfully
  const snapshot = state.units.filter((u) => u.ownerId === fid);
  for (const unit of snapshot) {
    if (!state.units.some((u) => u.id === unit.id)) continue;

    if (unit.type === 'caravan') {
      if (establishTradeRoute(state, unit.id, lang, fx)) continue;
    }

    if (unit.type === 'pioneer' || unit.type === 'migrant') {
      const check = canFoundAt(state, unit);
      const t = state.tiles[hexKey(unit.q, unit.r)];
      if (check.ok && (t.terrain === 'plains' || t.hasRiver || Math.random() < 0.35)) {
        foundSettlement(state, unit.id, lang, fx);
        continue;
      }
      const { reachable } = computeUnitReach(state, unit);
      const best = [...reachable.keys()]
        .map((k) => state.tiles[k])
        .filter((rt) => state.settlements.every((s) => hexDist(s, rt) >= 3))
        .sort((a, b) => (b.hasRiver ? 5 : 0) + (b.terrain === 'plains' ? 3 : 0) - ((a.hasRiver ? 5 : 0) + (a.terrain === 'plains' ? 3 : 0)))[0];
      if (best) moveUnit(state, unit.id, best, lang, fx);
      else {
        const all = [...reachable.keys()];
        if (all.length) {
          const randT = state.tiles[all[Math.floor(Math.random() * all.length)]];
          moveUnit(state, unit.id, randT, lang, fx);
        }
      }
      continue;
    }

    if (unit.type === 'artisan') {
      if (getAllowedImprovement(state, unit)) {
        buildImprovement(state, unit.id, lang, fx);
        continue;
      }
      const targetTile = state.tileKeys
        .map((k) => state.tiles[k])
        .find((t) => t.ownerId === fid && isPassableLand(t) && !t.improvement && !state.settlements.some((s) => s.q === t.q && s.r === t.r));
      if (targetTile) {
        const { reachable } = computeUnitReach(state, unit);
        const step = [...reachable.keys()]
          .map((k) => state.tiles[k])
          .sort((a, b) => hexDist(a, targetTile) - hexDist(b, targetTile))[0];
        if (step) moveUnit(state, unit.id, step, lang, fx);
      }
      continue;
    }

    const { reachable, attackableUnits, attackableSettlements } = computeUnitReach(state, unit);
    if (attackableUnits.size > 0 && unit.hp > unit.maxHp * 0.38) {
      const target = [...attackableUnits.values()].sort((a, b) => a.hp - b.hp)[0];
      attackUnit(state, unit.id, target.id, lang, fx);
      continue;
    }
    if (attackableSettlements.size > 0 && unit.hp > unit.maxHp * 0.48) {
      const key = [...attackableSettlements][0];
      const city = state.settlements.find((s) => hexKey(s.q, s.r) === key);
      if (city) {
        attackSettlement(state, unit.id, city.id, lang, fx);
        continue;
      }
    }

    // Opportunistic forage for Paleolithic rivals
    if (f.era === 0 && canForageTile(state, unit) && Math.random() < 0.45) {
      performForage(state, unit.id, lang, fx);
      continue;
    }

    // Move toward hostile target if at war, else patrol near homeland or hunt nearby relic/beast
    const enemies = state.units.filter((u) => isHostileTo(state, fid, u.ownerId));
    const patrolRange = 2 + getUnitVision(state, unit);
    const enemyCity = f.diplomacy === 'war' ? state.settlements.find((s) => s.ownerId === 'player') : undefined;
    const goal: HexCoord | undefined =
      enemyCity ??
      enemies.filter((e) => hexDist(e, unit) <= patrolRange).sort((a, b) => hexDist(a, unit) - hexDist(b, unit))[0];

    const opts = [...reachable.keys()].map((k) => state.tiles[k]);
    if (opts.length > 0) {
      if (goal) {
        opts.sort((a, b) => hexDist(a, goal) - hexDist(b, goal));
        moveUnit(state, unit.id, opts[0], lang, fx);
      } else {
        const home = myCities[0];
        const filtered = home ? opts.filter((o) => hexDist(o, home) <= 5) : opts;
        const pool = filtered.length > 0 ? filtered : opts;
        moveUnit(state, unit.id, pool[Math.floor(Math.random() * pool.length)], lang, fx);
      }
    }
  }
}

function runWildsAI(state: GameState, lang: Language, fx?: VisualEffectsBus): void {
  const aggro = DIFFICULTIES[state.config.difficulty].wildAggro;
  const maxWild = MAP_SIZES[state.config.mapSize].wildCount;
  const currentWilds = state.units.filter((u) => u.ownerId === 'wild');

  // Occasional organic wildlife / raider respawn out in unclaimed fringes
  if (state.turn % 9 === 0 && currentWilds.length < Math.max(3, maxWild - Math.floor(state.factions.player.era))) {
    const spots = state.tileKeys
      .map((k) => state.tiles[k])
      .filter(
        (t) =>
          isPassableLand(t) &&
          !t.ownerId &&
          t.vis !== 2 &&
          !state.units.some((u) => u.q === t.q && u.r === t.r) &&
          state.settlements.every((s) => hexDist(s, t) >= 3)
      );
    if (spots.length > 0) {
      const pick = spots[Math.floor(Math.random() * spots.length)];
      const kind: UnitType = state.factions.player.era >= 2 ? 'raider' : Math.random() < 0.5 ? 'wolf' : 'wild_mammoth';
      state.units.push({
        id: allocId(state, 'unit'),
        type: kind,
        ownerId: 'wild',
        q: pick.q,
        r: pick.r,
        hp: UNITS[kind].maxHp,
        maxHp: UNITS[kind].maxHp,
        moves: UNITS[kind].moves,
        maxMoves: UNITS[kind].moves,
        xp: 0,
        level: 1,
        fortified: false,
        autoExplore: false,
        charges: 0,
        acted: false,
        facing: Math.random() < 0.5 ? -1 : 1,
      });
    }
  }

  for (const w of [...state.units.filter((u) => u.ownerId === 'wild')]) {
    if (!state.units.some((u) => u.id === w.id)) continue;
    w.moves = w.maxMoves;
    w.acted = false;
    const { reachable, attackableUnits } = computeUnitReach(state, w);
    // Wild mammoths are proud/territorial (only strike if attacked/wounded or close with lower chance)
    const strikeChance = w.type === 'wild_mammoth' ? (w.hp < w.maxHp ? 0.9 : aggro * 0.28) : aggro * 0.72;
    if (attackableUnits.size > 0 && Math.random() < strikeChance) {
      const target = [...attackableUnits.values()].sort((a, b) => a.hp - b.hp)[0];
      // Protect migrating paleolithic hearth from unfair instant wipe on early turns
      if (target.ownerId === 'player' && target.type === 'migrant' && state.turn < 14) continue;
      attackUnit(state, w.id, target.id, lang, fx);
      continue;
    }
    const opts = [...reachable.keys()]
      .map((k) => state.tiles[k])
      .filter((t) => state.settlements.every((s) => hexDist(s, t) >= 2));
    if (opts.length > 0 && Math.random() < 0.55) {
      const pick = opts[Math.floor(Math.random() * opts.length)];
      moveUnit(state, w.id, pick, lang, fx);
    }
  }
}

export function checkVictoryOrDefeat(state: GameState, lang: Language, fx?: VisualEffectsBus): void {
  if (state.gameOver || state.endless) return;
  const player = state.factions.player;
  const pScore = computeScore(state, 'player');

  const finish = (victory: boolean, type: VictoryType, winnerName: string) => {
    state.gameOver = {
      victory,
      type,
      turn: state.turn,
      score: pScore,
      winnerName,
    };
    fx?.onSfx?.(victory ? 'victory' : 'defeat');
    if (victory) fx?.onFlash?.('#fff0b3', 0.45);
  };

  // Defeat: no camps/settlements AND no unit capable of founding one
  const hasCity = state.settlements.some((s) => s.ownerId === 'player');
  const hasFounder = state.units.some((u) => u.ownerId === 'player' && UNITS[u.type].canFound);
  if (!hasCity && !hasFounder) {
    const lead = (['rival_1', 'rival_2'] as FactionId[])
      .filter((r) => !state.factions[r].eliminated)
      .sort((a, b) => computeScore(state, b).total - computeScore(state, a).total)[0];
    finish(false, 'defeat', lead ? state.factions[lead].name : LOCALES[lang].units.wolf.name);
    return;
  }

  // Conquest Triumph: both rival tribes eliminated
  const rivalsAlive = (['rival_1', 'rival_2'] as FactionId[]).filter((r) => !state.factions[r].eliminated);
  if (rivalsAlive.length === 0) {
    finish(true, 'conquest', player.name);
    return;
  }

  // Wonder Triumph: build 2 Classical Wonders
  if (player.stats.wondersBuilt >= 2) {
    finish(true, 'wonder', player.name);
    return;
  }

  // Ascendant Golden Age Triumph: Philosophy + 3 connected cities
  if (player.sparks.includes('philosophy') && getConnectedCityCount(state, 'player') >= 3) {
    finish(true, 'ascendant', player.name);
    return;
  }

  // Turn 100 Grand Legacy Crown
  if (state.turn > state.maxTurns) {
    const standings = (['player', 'rival_1', 'rival_2'] as FactionId[])
      .filter((fid) => !state.factions[fid].eliminated)
      .map((fid) => ({ fid, score: computeScore(state, fid).total }))
      .sort((a, b) => b.score - a.score);
    const top = standings[0];
    const won = top.fid === 'player';
    finish(won, won ? 'crown' : 'defeat', state.factions[top.fid].name);
  }
}

export function endTurn(state: GameState, lang: Language, fx?: VisualEffectsBus): void {
  if (state.gameOver) return;

  // Execute economy & refresh for player
  runFactionTurnEconomy(state, 'player', lang, fx);

  // Slowly regenerate untouched wild richness globally
  for (const k of state.tileKeys) {
    const t = state.tiles[k];
    if (isPassableLand(t) && t.richness < 100) {
      const hasPaleoCampNear = state.settlements.some(
        (s) => state.factions[s.ownerId].era === 0 && hexDist(s, t) <= 1
      );
      if (!hasPaleoCampNear) {
        t.richness = Math.min(100, t.richness + 5);
      }
    }
  }

  // Run rival tribes & refresh their units first
  for (const rid of ['rival_1', 'rival_2'] as FactionId[]) {
    if (state.factions[rid].eliminated) continue;
    for (const u of state.units) {
      if (u.ownerId === rid) {
        u.moves = u.maxMoves;
        u.acted = false;
        if (u.fortified && u.hp < u.maxHp) u.hp = Math.min(u.maxHp, u.hp + 12);
      }
    }
    runFactionTurnEconomy(state, rid, lang, fx);
    runRivalAI(state, rid, lang, fx);
  }

  runWildsAI(state, lang, fx);

  // Advance calendar
  state.turn++;
  fx?.onSfx?.(state.factions.player.era >= 2 ? 'turn_late' : 'turn_early');

  // Refresh & gently heal player units (+herbalism field medicine)
  const herbalismBonus = state.factions.player.sparks.includes('herbalism') ? 6 : 0;
  for (const u of state.units) {
    if (u.ownerId !== 'player') continue;
    if (u.hp < u.maxHp) {
      const t = state.tiles[hexKey(u.q, u.r)];
      let heal = 0;
      if (u.fortified) {
        heal = (t?.ownerId === 'player' ? 18 : 11) + herbalismBonus;
      } else if (!u.acted && t?.ownerId === 'player') {
        heal = 8 + herbalismBonus;
      } else if (herbalismBonus > 0) {
        heal = herbalismBonus;
      }
      if (heal > 0) {
        u.hp = Math.min(u.maxHp, u.hp + heal);
        fx?.onFloat?.(u, `+${heal}`, '#7ef296', 0.9);
      }
    }
    u.moves = u.maxMoves;
    u.acted = false;
  }

  // Replan after rival turns and after each preceding march has taken its hex.
  recomputePlayerVisibility(state);
  for (const u of state.units) {
    if (u.ownerId !== 'player' || state.gameOver) continue;
    if (u.marchTo) advanceMarch(state, u, lang, fx);
    else if (u.autoExplore) stepAutoExploreUnit(state, u, lang, fx);
  }

  recomputePlayerVisibility(state);
  checkFirstContacts(state, lang, fx);
  evaluateEurekas(state, 'player', lang, fx);
  checkVictoryOrDefeat(state, lang, fx);
}

export function isUnitReadyForOrder(unit: Unit): boolean {
  return unit.ownerId === 'player' && unit.moves > 0 && !unit.fortified && !unit.autoExplore && !unit.marchTo;
}

export function getNextUnorderedUnit(state: GameState, fromUnitId?: string | null): Unit | null {
  const readyUnits = state.units.filter(isUnitReadyForOrder);
  if (readyUnits.length === 0) return null;
  const anchorId = fromUnitId ?? state.selectedUnitId;
  if (anchorId) {
    const allIdx = state.units.findIndex((u) => u.id === anchorId);
    if (allIdx >= 0) {
      for (let step = 1; step <= state.units.length; step++) {
        const candidate = state.units[(allIdx + step) % state.units.length];
        if (candidate.id !== anchorId && isUnitReadyForOrder(candidate)) {
          return candidate;
        }
      }
      return null;
    }
  }
  return readyUnits[0];
}

export function getNextAttentionTarget(state: GameState): { kind: 'unit'; unit: Unit } | { kind: 'settlement'; settlement: Settlement } | null {
  const readyUnits = state.units.filter(isUnitReadyForOrder);
  if (readyUnits.length > 0) {
    const curIdx = readyUnits.findIndex((u) => u.id === state.selectedUnitId);
    return { kind: 'unit', unit: readyUnits[(curIdx + 1) % readyUnits.length] };
  }
  const idleCity = state.settlements.find((s) => s.ownerId === 'player' && !s.producing);
  if (idleCity) {
    return { kind: 'settlement', settlement: idleCity };
  }
  return null;
}
