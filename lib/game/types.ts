export type Language = 'pl' | 'de' | 'en';

export type EraId = 0 | 1 | 2 | 3; // 0: Paleolithic, 1: Neolithic, 2: Bronze, 3: Classical

export type TerrainType = 'water' | 'coast' | 'plains' | 'forest' | 'hills' | 'mountain';

export type ResourceType =
  | 'mammoth'
  | 'berries'
  | 'wheat'
  | 'stone'
  | 'copper'
  | 'relic'
  | 'cattle';

export type ImprovementType = 'farm' | 'pasture' | 'quarry' | 'lumber' | 'camp_hearth';

export type UnitType =
  | 'forager'
  | 'hunter'
  | 'migrant'
  | 'artisan'
  | 'pioneer'
  | 'spearman'
  | 'archer'
  | 'caravan'
  | 'legionary'
  | 'catapult'
  | 'wolf'
  | 'wild_mammoth'
  | 'raider';

export type BuildingId =
  | 'totem'
  | 'drying_rack'
  | 'fire_pit'
  | 'basket_store'
  | 'flint_knapper'
  | 'smoke_lodge'
  | 'granary'
  | 'canal'
  | 'kraal'
  | 'megalith'
  | 'carpenter'
  | 'palisade'
  | 'kiln'
  | 'foundry'
  | 'agora'
  | 'tablet_house'
  | 'ramparts'
  | 'aqueduct'
  | 'academy'
  | 'wonder_library'
  | 'wonder_citadel'
  | 'wonder_forum';

export type TechBranchId = 'craft' | 'military' | 'nature' | 'knowledge';

export type SparkId =
  // Craft, Wheel & Commerce (10)
  | 'fire'
  | 'basketry'
  | 'carpentry'
  | 'wheel'
  | 'pottery'
  | 'kiln_glaze'
  | 'sailing'
  | 'weights'
  | 'coinage'
  | 'guilds'
  // Hunting, Arms & Fortification (10)
  | 'tracking'
  | 'flint'
  | 'bow'
  | 'leather_armor'
  | 'bronze_work'
  | 'masonry'
  | 'iron_craft'
  | 'swordsmithing'
  | 'architecture'
  | 'tactics'
  // Agriculture, Nature & Water (9)
  | 'hideworking'
  | 'herbalism'
  | 'grain'
  | 'husbandry'
  | 'irrigation'
  | 'calendar'
  | 'fermentation'
  | 'watermill'
  | 'agronomy'
  // Culture, Writing & Knowledge (9)
  | 'oral_tradition'
  | 'star_lore'
  | 'megaliths'
  | 'writing'
  | 'law_codes'
  | 'diplomacy_lore'
  | 'theatre'
  | 'mathematics'
  | 'philosophy';

export type TribePresetId = 'solarii' | 'sylvanii' | 'ferran';

export type MapSizeId = 'compact' | 'standard' | 'expansive';

export type DifficultyId = 'peaceful' | 'balanced' | 'fierce';

export type VictoryType = 'crown' | 'wonder' | 'ascendant' | 'conquest' | 'defeat';

export type FactionId = 'player' | 'rival_1' | 'rival_2' | 'wild';

export type DiplomacyStatus = 'unmet' | 'peace' | 'trade' | 'war';

export interface HexCoord {
  q: number;
  r: number;
}

export interface Tile {
  q: number;
  r: number;
  key: string;
  terrain: TerrainType;
  elevation: number;
  seed: number;
  resource?: ResourceType;
  improvement?: ImprovementType;
  /** Up to MAX_HEX_BUILDINGS (3) buildings constructed specifically on this hex */
  buildings?: BuildingId[];
  hasRoad: boolean;
  roadTier: number; // 1: dirt trail, 2: stone road
  /** Paleolithic wild foraging abundance: 0..100 */
  richness: number;
  /** River drawn on flat-top hex edges 0..5 */
  riverEdges: number[];
  hasRiver: boolean;
  ownerId?: FactionId;
  settlementId?: string;
  /** Visibility state from the player's perspective: 0 unseen, 1 shroud, 2 visible */
  vis: 0 | 1 | 2;
  /** Tree style flavor (0 oak, 1 pine) */
  forestKind: 0 | 1;
  /** Timestamp for subtle animated pop when claimed/improved */
  popAnim?: number;
}

export interface Unit {
  id: string;
  type: UnitType;
  ownerId: FactionId;
  q: number;
  r: number;
  hp: number;
  maxHp: number;
  moves: number;
  maxMoves: number;
  xp: number;
  level: number;
  fortified: boolean;
  autoExplore: boolean;
  /** Save only the destination. Rebuild turn stops when other units or roads change. */
  marchTo?: string;
  charges: number;
  acted: boolean;
  /** Carried camp stats when a Paleolithic camp packs up into a migrant band */
  packedPop?: number;
  packedFood?: number;
  packedName?: string;
  packedBuildings?: BuildingId[];
  facing: -1 | 1;
}

export interface ProductionItem {
  kind: 'unit' | 'building';
  id: UnitType | BuildingId;
  cost: number;
  progress: number;
  /** Chosen hex key inside the settlement for building projects */
  targetHexKey?: string;
}

export interface Settlement {
  id: string;
  name: string;
  ownerId: FactionId;
  q: number;
  r: number;
  pop: number;
  foodStored: number;
  foodNeeded: number;
  cultureStored: number;
  cultureNeeded: number;
  hp: number;
  maxHp: number;
  isCapital: boolean;
  canStrike: boolean;
  buildings: BuildingId[];
  /** Explicit non-center owned hex keys worked by citizens (max count === pop) */
  workedTileKeys?: string[];
  producing: ProductionItem | null;
  productionQueue?: ProductionItem[];
  turnsAtLocation: number;
  foundedTurn: number;
}

export interface TradeRoute {
  id: string;
  ownerId: FactionId;
  fromId: string;
  toId: string;
  path: HexCoord[];
  goldPerTurn: number;
  foodPerTurn: number;
  prodPerTurn: number;
  lorePerTurn?: number;
  progressOffset: number;
}

export interface TribeUnitMod {
  costDelta?: number;
  goldCostDelta?: number;
  maxHpDelta?: number;
  movesDelta?: number;
  strengthDelta?: number;
  rangedDelta?: number;
  visionDelta?: number;
  chargesDelta?: number;
  forageRiverOrPlainsBonus?: number;
  routeGoldBonus?: number;
  routeLoreBonus?: number;
  healOnKill?: number;
}

export interface TribeBuildingMod {
  costDelta?: number;
  goldCostDelta?: number;
  yieldsBonus?: Partial<Yields>;
  defenseBonusDelta?: number;
  popCapBonusDelta?: number;
  scoreBonusDelta?: number;
  culturePerTurnBonus?: number;
  cityStrikeBonus?: number;
}

export interface EurekaProgress {
  forageCount: number;
  huntCount: number;
  visitedStoneOrHill: boolean;
  foragedRiverOrPlains: boolean;
  farmsBuilt: number;
  relicsClaimed: number;
  quarriesBuilt: number;
  tilesMoved: number;
  metRival: boolean;
  routesCreated: number;
  combatWins: number;
  wondersBuilt: number;
}

export interface Faction {
  id: FactionId;
  name: string;
  presetId: TribePresetId;
  color: string;
  colorLight: string;
  colorDark: string;
  accent: string;
  era: EraId;
  lore: number;
  gold: number;
  sparks: SparkId[];
  eurekas: SparkId[];
  activeResearch?: SparkId | null;
  researchQueue?: SparkId[];
  researchProgress?: Partial<Record<SparkId, number>>;
  diplomacy: DiplomacyStatus;
  relation: number; // -100 .. 100 relative to player
  giftCooldown: number;
  isAI: boolean;
  eliminated: boolean;
  cityCounter: number;
  stats: EurekaProgress;
}

export interface ToastNotice {
  id: string;
  text: string;
  tone: 'gold' | 'emerald' | 'crimson' | 'info' | 'era';
  createdAt: number;
}

export interface ScoreBreakdown {
  settlements: number;
  eraAndSparks: number;
  territory: number;
  tradeAndGold: number;
  wondersAndGlory: number;
  total: number;
}

export interface GameConfig {
  tribeId: TribePresetId;
  mapSize: MapSizeId;
  difficulty: DifficultyId;
  seed?: number;
}

export interface GameState {
  version: number;
  seed: number;
  config: GameConfig;
  width: number;
  height: number;
  turn: number;
  maxTurns: number;
  endless: boolean;
  tiles: Record<string, Tile>;
  tileKeys: string[];
  factions: Record<FactionId, Faction>;
  units: Unit[];
  settlements: Settlement[];
  tradeRoutes: TradeRoute[];
  selectedHexKey: string | null;
  selectedUnitId: string | null;
  selectedSettlementId: string | null;
  activeDiplomacyFactionId: FactionId | null;
  pendingEraBanner: EraId | null;
  gameOver: {
    victory: boolean;
    type: VictoryType;
    turn: number;
    score: ScoreBreakdown;
    winnerName: string;
    recordedScoreId?: string;
  } | null;
  nextEntityId: number;
  tutorialStep: number; // 0..3 subtle early prompt, 4 done
  battlesWonPlayer: number;
  lastSavedAt?: number;
}

export interface Yields {
  food: number;
  prod: number;
  lore: number;
  gold: number;
}

export interface SaveSlotMeta {
  slotId: string; // 'autosave' | 'slot_1' .. 'slot_5'
  label: string;
  savedAt: number;
  turn: number;
  maxTurns: number;
  era: EraId;
  score: number;
  tribeId: TribePresetId;
  settlements: number;
  difficulty: DifficultyId;
  mapSize: MapSizeId;
}

export interface SaveRecord {
  meta: SaveSlotMeta;
  state: GameState;
}

export interface HighScoreEntry {
  id: string;
  name: string;
  tribeId: TribePresetId;
  score: number;
  era: EraId;
  turn: number;
  victoryType: VictoryType;
  victory: boolean;
  difficulty: DifficultyId;
  mapSize: MapSizeId;
  date: number;
}

/* Visual-only animation structs kept outside saved GameState */
export interface UnitVisual {
  x: number;
  y: number;
  pathQueue: { x: number; y: number }[];
  segFromX: number;
  segFromY: number;
  segToX: number;
  segToY: number;
  segT: number;
  lungeX: number;
  lungeY: number;
  hitFlash: number;
  scaleX: number;
  scaleY: number;
  hopZ: number;
  bobPhase: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  endSize: number;
  color: string;
  stroke?: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'circle' | 'smoke' | 'spark' | 'ring' | 'confetti' | 'star' | 'leaf';
  rot: number;
  vrot: number;
}

export interface Projectile {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  t: number;
  duration: number;
  arcHeight: number;
  kind: 'arrow' | 'boulder' | 'spear';
}

export interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface CombatPreview {
  attackerDamage: number;
  defenderDamage: number;
  defenseBonusPct: number;
  willKill: boolean;
}

export interface VisualEffectsBus {
  onUnitMove?: (unitId: string, coords: HexCoord[]) => void;
  onMeleeAttack?: (attackerId: string, targetCoord: HexCoord, intensity?: number) => void;
  onProjectile?: (from: HexCoord, to: HexCoord, kind: 'arrow' | 'boulder' | 'spear') => void;
  onUnitHit?: (unitId: string, damage: number, coord: HexCoord) => void;
  onTileHit?: (coord: HexCoord, damage: number) => void;
  onBurst?: (coord: HexCoord, kind: 'dust' | 'sparkle' | 'combat' | 'found' | 'harvest' | 'era' | 'blood') => void;
  onFloat?: (coord: HexCoord, text: string, color?: string, scale?: number) => void;
  onShake?: (amount: number) => void;
  onFlash?: (color: string, alpha: number) => void;
  onFocus?: (coord: HexCoord) => void;
  onSfx?: (sound: SoundName) => void;
  onToast?: (text: string, tone: ToastNotice['tone']) => void;
}

export type SoundName =
  | 'click'
  | 'select'
  | 'move'
  | 'forage'
  | 'build'
  | 'found'
  | 'pack'
  | 'attack_melee'
  | 'attack_bow'
  | 'attack_siege'
  | 'hit'
  | 'kill'
  | 'relic'
  | 'eureka'
  | 'spark'
  | 'border'
  | 'trade'
  | 'turn_early'
  | 'turn_late'
  | 'era_up'
  | 'victory'
  | 'defeat'
  | 'error'
  | 'diplomacy';
