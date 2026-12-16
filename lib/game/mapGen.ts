import type {
  EurekaProgress,
  Faction,
  FactionId,
  GameConfig,
  GameState,
  HexCoord,
  ResourceType,
  Tile,
  TribePresetId,
  Unit,
} from './types';
import { DIFFICULTIES, getEffectiveUnitDef, MAP_SIZES, MAX_TURNS, SAVE_VERSION, TRIBE_PRESETS, UNITS } from './data';
import { findLandPath, getHexesInRange, getNeighbors, HEX_DIRS, hexDist, hexKey, isPassableLand, offsetToAxial } from './hex';

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2d(x: number, y: number, seed: number): number {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041)) | 0;
  h = (h ^ (h >>> 13)) | 0;
  h = Math.imul(h, 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function smoothNoise(x: number, y: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash2d(xi, yi, seed);
  const b = hash2d(xi + 1, yi, seed);
  const c = hash2d(xi, yi + 1, seed);
  const d = hash2d(xi + 1, yi + 1, seed);
  return a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v;
}

function fbm(x: number, y: number, seed: number): number {
  let val = 0;
  let amp = 0.56;
  let freq = 1;
  for (let i = 0; i < 3; i++) {
    val += smoothNoise(x * freq, y * freq, seed + i * 97) * amp;
    freq *= 2.05;
    amp *= 0.48;
  }
  return val;
}

export function emptyStats(): EurekaProgress {
  return {
    forageCount: 0,
    huntCount: 0,
    visitedStoneOrHill: false,
    foragedRiverOrPlains: false,
    farmsBuilt: 0,
    relicsClaimed: 0,
    quarriesBuilt: 0,
    tilesMoved: 0,
    metRival: false,
    routesCreated: 0,
    combatWins: 0,
    wondersBuilt: 0,
  };
}

function makeFaction(id: FactionId, presetId: TribePresetId, isAI: boolean, startLore: number): Faction {
  const p = TRIBE_PRESETS[presetId];
  return {
    id,
    name: p.id === 'solarii' ? 'Fenicjanie' : p.id === 'sylvanii' ? 'Sumerowie' : 'Barbarzyńcy',
    presetId,
    color: p.color,
    colorLight: p.colorLight,
    colorDark: p.colorDark,
    accent: p.accent,
    era: 0,
    lore: startLore,
    gold: id === 'player' ? 10 : 8,
    sparks: [],
    eurekas: [],
    activeResearch: null,
    researchQueue: [],
    researchProgress: {},
    diplomacy: id === 'player' ? 'peace' : 'unmet',
    relation: id === 'player' ? 100 : 12,
    giftCooldown: 0,
    isAI,
    eliminated: false,
    cityCounter: 0,
    stats: emptyStats(),
  };
}

export function nextCityName(faction: Faction): string {
  const bank = TRIBE_PRESETS[faction.presetId].names;
  const idx = faction.cityCounter++;
  if (idx < bank.length) return bank[idx];
  return `${bank[idx % bank.length]} ${Math.floor(idx / bank.length) + 1}`;
}

export function revealAround(state: GameState, center: HexCoord, radius: number): void {
  for (const c of getHexesInRange(center, radius)) {
    const t = state.tiles[hexKey(c.q, c.r)];
    if (t) t.vis = 2;
  }
}

export function getUnitVision(state: GameState, unit: Unit, tile = state.tiles[hexKey(unit.q, unit.r)]): number {
  const owner = state.factions[unit.ownerId];
  const def = getEffectiveUnitDef(owner?.id !== 'wild' ? owner?.presetId : undefined, unit.type);
  const tracks = def.canForage && owner?.sparks.includes('tracking');
  const stars = def.isCivilian && owner?.sparks.includes('star_lore');
  return def.vision + Number(tile?.terrain === 'hills') + (tracks ? 1 : 0) + (stars ? 1 : 0);
}

export function recomputePlayerVisibility(state: GameState): void {
  for (const k of state.tileKeys) {
    const t = state.tiles[k];
    if (t.vis === 2) t.vis = 1;
  }
  const player = state.factions.player;
  const campBonus = player.sparks.includes('fire') ? 1 : 0;

  for (const s of state.settlements) {
    if (s.ownerId !== 'player') continue;
    revealAround(state, s, 2 + campBonus);
  }
  for (const k of state.tileKeys) {
    const t = state.tiles[k];
    if (t.ownerId === 'player') {
      revealAround(state, t, 1);
    }
  }
  for (const u of state.units) {
    if (u.ownerId !== 'player') continue;
    revealAround(state, u, getUnitVision(state, u));
  }
}

function addRiverEdge(tiles: Record<string, Tile>, q: number, r: number, dir: number): void {
  const tile = tiles[hexKey(q, r)];
  if (tile) {
    if (!tile.riverEdges.includes(dir)) tile.riverEdges.push(dir);
    tile.hasRiver = true;
  }
  const nd = HEX_DIRS[dir];
  const opp = (dir + 3) % 6;
  const nTile = tiles[hexKey(q + nd.q, r + nd.r)];
  if (nTile) {
    if (!nTile.riverEdges.includes(opp)) nTile.riverEdges.push(opp);
    nTile.hasRiver = true;
  }
}

export function generateWorld(config: GameConfig): GameState {
  const seed = config.seed ?? Math.floor(Math.random() * 899999 + 100000);
  const rand = mulberry32(seed);
  const sizeDef = MAP_SIZES[config.mapSize];
  const diffDef = DIFFICULTIES[config.difficulty];
  const { width, height } = sizeDef;

  const tiles: Record<string, Tile> = {};
  const tileKeys: string[] = [];

  for (let col = 0; col < width; col++) {
    for (let row = 0; row < height; row++) {
      const { q, r } = offsetToAxial(col, row);
      const key = hexKey(q, r);
      const nx = (col / (width - 1)) * 2 - 1;
      const ny = (row / (height - 1)) * 2 - 1;
      // Organic wide island oval keeping generous scenic sea rim
      const edgeDist = Math.sqrt(nx * nx * 0.88 + ny * ny * 1.04);
      const elev = fbm(col * 0.28 + 3.1, row * 0.28 + 1.7, seed) - Math.pow(Math.max(0, edgeDist - 0.34), 1.88) * 0.96;
      const moist = fbm(col * 0.34 + 19.2, row * 0.34 + 7.4, seed + 409);

      let terrain: Tile['terrain'] = 'water';
      const isOuterBorder = col === 0 || row === 0 || col === width - 1 || row === height - 1;
      if (!isOuterBorder) {
        if (elev > 0.66) terrain = 'mountain';
        else if (elev > 0.49) terrain = 'hills';
        else if (elev > 0.21) terrain = moist > 0.49 ? 'forest' : 'plains';
      }

      const latFactor = Math.abs(ny);
      tiles[key] = {
        q,
        r,
        key,
        terrain,
        elevation: elev,
        seed: rand(),
        hasRoad: false,
        roadTier: 0,
        richness: terrain === 'plains' || terrain === 'forest' ? Math.round(78 + rand() * 22) : 65,
        riverEdges: [],
        hasRiver: false,
        vis: 0,
        forestKind: latFactor > 0.42 || rand() < 0.38 ? 1 : 0,
      };
      tileKeys.push(key);
    }
  }

  // Ensure a lush core so islands never turn tiny on an unlucky noise roll
  for (let col = Math.floor(width * 0.24); col <= Math.floor(width * 0.76); col++) {
    for (let row = Math.floor(height * 0.26); row <= Math.floor(height * 0.74); row++) {
      const { q, r } = offsetToAxial(col, row);
      const t = tiles[hexKey(q, r)];
      if (t && t.terrain === 'water' && rand() < 0.75) {
        t.terrain = rand() < 0.4 ? 'forest' : 'plains';
        t.elevation = 0.34;
        t.richness = Math.round(80 + rand() * 20);
      }
    }
  }

  // Assign coast ring around land tiles
  for (const key of tileKeys) {
    const t = tiles[key];
    if (t.terrain !== 'water') continue;
    const nearLand = getNeighbors(t.q, t.r).some((n) => {
      const nt = tiles[hexKey(n.q, n.r)];
      return nt && nt.terrain !== 'water' && nt.terrain !== 'coast';
    });
    if (nearLand) t.terrain = 'coast';
  }

  // Carve 2..3 picturesque winding hex-edge rivers from high ground to coast
  const highTiles = tileKeys
    .map((k) => tiles[k])
    .filter((t) => t.terrain === 'hills' || t.terrain === 'mountain');
  const riverTargetCount = config.mapSize === 'expansive' ? 4 : 3;
  for (let ri = 0; ri < riverTargetCount && highTiles.length > 0; ri++) {
    let cur = highTiles[Math.floor(rand() * highTiles.length)];
    const visited = new Set<string>([cur.key]);
    for (let step = 0; step < 9; step++) {
      let bestDir = -1;
      let bestScore = Infinity;
      for (let d = 0; d < 6; d++) {
        const nc = { q: cur.q + HEX_DIRS[d].q, r: cur.r + HEX_DIRS[d].r };
        const nt = tiles[hexKey(nc.q, nc.r)];
        if (!nt || visited.has(nt.key)) continue;
        const score = nt.elevation + (nt.terrain === 'coast' ? -0.8 : 0) + rand() * 0.14;
        if (score < bestScore) {
          bestScore = score;
          bestDir = d;
        }
      }
      if (bestDir < 0) break;
      const sideEdge = (bestDir + (rand() < 0.5 ? 1 : 5)) % 6;
      addRiverEdge(tiles, cur.q, cur.r, sideEdge);
      const next = tiles[hexKey(cur.q + HEX_DIRS[bestDir].q, cur.r + HEX_DIRS[bestDir].r)];
      if (!next || next.terrain === 'coast' || next.terrain === 'water') break;
      addRiverEdge(tiles, cur.q, cur.r, bestDir);
      cur = next;
      visited.add(cur.key);
    }
  }

  // Gather largest connected passable landmass
  const visitedLand = new Set<string>();
  let mainLand: Tile[] = [];
  for (const key of tileKeys) {
    const start = tiles[key];
    if (!isPassableLand(start) || visitedLand.has(key)) continue;
    const comp: Tile[] = [];
    const queue: Tile[] = [start];
    visitedLand.add(key);
    while (queue.length > 0) {
      const c = queue.shift()!;
      comp.push(c);
      for (const n of getNeighbors(c.q, c.r)) {
        const nt = tiles[hexKey(n.q, n.r)];
        if (nt && isPassableLand(nt) && !visitedLand.has(nt.key)) {
          visitedLand.add(nt.key);
          queue.push(nt);
        }
      }
    }
    if (comp.length > mainLand.length) mainLand = comp;
  }

  // Place balanced organic natural resources across land tiles
  for (const t of mainLand) {
    const roll = rand();
    let res: ResourceType | undefined;
    if (t.terrain === 'plains') {
      if (roll < 0.14) res = 'wheat';
      else if (roll < 0.25) res = 'mammoth';
      else if (roll < 0.30) res = 'berries';
    } else if (t.terrain === 'forest') {
      if (roll < 0.20) res = 'berries';
      else if (roll < 0.28) res = 'mammoth';
    } else if (t.terrain === 'hills') {
      if (roll < 0.22) res = 'stone';
      else if (roll < 0.37) res = 'copper';
    }
    if (res) {
      t.resource = res;
      t.richness = 100;
    }
  }

  // Score candidate starting positions (prefer cozy meadow near river, variety, and central-ish balance)
  const scoreStart = (t: Tile): number => {
    if (t.terrain !== 'plains') return -999;
    let sc = t.hasRiver ? 22 : 0;
    if (t.resource) sc += 4;
    const ring = getNeighbors(t.q, t.r);
    let pass = 0;
    let hasHills = false;
    let hasForest = false;
    for (const n of ring) {
      const nt = tiles[hexKey(n.q, n.r)];
      if (!isPassableLand(nt)) continue;
      pass++;
      if (nt.terrain === 'hills') hasHills = true;
      if (nt.terrain === 'forest') hasForest = true;
      if (nt.resource && nt.resource !== 'relic') sc += 6;
      if (nt.hasRiver) sc += 3;
    }
    if (pass < 4) return -999;
    sc += pass * 3 + (hasHills ? 8 : 0) + (hasForest ? 8 : 0) + rand() * 5;
    return sc;
  };

  const sortedCandidates = [...mainLand].sort((a, b) => scoreStart(b) - scoreStart(a));
  const starts: Tile[] = [];
  const minSep = config.mapSize === 'compact' ? 5 : config.mapSize === 'standard' ? 6 : 8;

  for (const cand of sortedCandidates) {
    if (starts.every((s) => hexDist(s, cand) >= minSep)) {
      starts.push(cand);
      if (starts.length === 3) break;
    }
  }
  while (starts.length < 3 && sortedCandidates.length > 0) {
    const fallback = sortedCandidates.find((c) => !starts.includes(c) && starts.every((s) => hexDist(s, c) >= 4));
    if (!fallback) break;
    starts.push(fallback);
  }

  // Guarantee lush memorable Paleolithic neighborhood right beside player start
  const playerStart = starts[0] ?? mainLand[0];
  playerStart.terrain = 'plains';
  playerStart.resource = undefined;
  playerStart.richness = 100;
  const pNeighbors = getNeighbors(playerStart.q, playerStart.r)
    .map((n) => tiles[hexKey(n.q, n.r)])
    .filter(isPassableLand);
  if (pNeighbors.length >= 3) {
    if (!pNeighbors.some((n) => n.resource === 'berries' || n.resource === 'wheat')) {
      pNeighbors[0].resource = 'berries';
      pNeighbors[0].richness = 100;
    }
    if (!pNeighbors.some((n) => n.resource === 'mammoth')) {
      const open = pNeighbors.find((n) => !n.resource) ?? pNeighbors[1];
      open.terrain = 'plains';
      open.resource = 'mammoth';
      open.richness = 100;
    }
    if (!pNeighbors.some((n) => n.terrain === 'hills')) {
      const open = pNeighbors.find((n) => !n.resource) ?? pNeighbors[2];
      open.terrain = 'hills';
      open.resource = 'stone';
    }
  }

  // Place gleaming Ancient Relics at enticing scouting distance (2..3 hexes away for early delight + rest spread wide)
  const relicTiles = mainLand
    .filter((t) => !t.resource && starts.every((s) => hexDist(s, t) >= 2))
    .sort(() => rand() - 0.5);
  // Guarantee 1 relic within 2..3 hexes of player start
  const nearRelic = relicTiles.find((t) => hexDist(t, playerStart) >= 2 && hexDist(t, playerStart) <= 3);
  if (nearRelic) nearRelic.resource = 'relic';
  let placedRelics = nearRelic ? 1 : 0;
  for (const t of relicTiles) {
    if (placedRelics >= sizeDef.relicCount) break;
    if (t.resource) continue;
    const tooCloseRelic = mainLand.some((o) => o.resource === 'relic' && hexDist(o, t) < 3);
    if (tooCloseRelic) continue;
    t.resource = 'relic';
    placedRelics++;
  }

  // Build factions
  const allPresets: TribePresetId[] = ['solarii', 'sylvanii', 'ferran'];
  const otherPresets = allPresets.filter((p) => p !== config.tribeId);
  const factions: Record<FactionId, Faction> = {
    player: makeFaction('player', config.tribeId, false, diffDef.startLore),
    rival_1: makeFaction('rival_1', otherPresets[0], true, 0),
    rival_2: makeFaction('rival_2', otherPresets[1], true, 0),
    wild: {
      id: 'wild',
      name: 'Wilds',
      presetId: 'ferran',
      color: '#a33a32',
      colorLight: '#d96a60',
      colorDark: '#5e1a15',
      accent: '#f7cfc8',
      era: 0,
      lore: 0,
      gold: 0,
      sparks: [],
      eurekas: [],
      activeResearch: null,
      researchQueue: [],
      researchProgress: {},
      diplomacy: 'war',
      relation: -100,
      giftCooldown: 0,
      isAI: true,
      eliminated: false,
      cityCounter: 0,
      stats: emptyStats(),
    },
  };

  let nextId = 1;
  const uid = (prefix: string) => `${prefix}_${nextId++}`;

  const state: GameState = {
    version: SAVE_VERSION,
    seed,
    config: { ...config, seed },
    width,
    height,
    turn: 1,
    maxTurns: MAX_TURNS,
    endless: false,
    tiles,
    tileKeys,
    factions,
    units: [],
    settlements: [],
    tradeRoutes: [],
    selectedHexKey: null,
    selectedUnitId: null,
    selectedSettlementId: null,
    activeDiplomacyFactionId: null,
    pendingEraBanner: null,
    gameOver: null,
    nextEntityId: 1,
    tutorialStep: 0,
    battlesWonPlayer: 0,
  };

  const spawnOrder: FactionId[] = ['player', 'rival_1', 'rival_2'];
  spawnOrder.forEach((fid, idx) => {
    const startTile = starts[idx];
    if (!startTile) {
      factions[fid].eliminated = true;
      return;
    }
    const sid = uid('set');
    const name = nextCityName(factions[fid]);
    startTile.resource = undefined;
    startTile.ownerId = fid;
    startTile.settlementId = sid;
    for (const n of getNeighbors(startTile.q, startTile.r)) {
      const nt = tiles[hexKey(n.q, n.r)];
      if (nt && nt.terrain !== 'water' && !nt.ownerId) {
        nt.ownerId = fid;
      }
      if (nt && nt.ownerId === fid) {
        nt.settlementId = sid;
      }
    }

    state.settlements.push({
      id: sid,
      name,
      ownerId: fid,
      q: startTile.q,
      r: startTile.r,
      pop: 1,
      foodStored: 0,
      foodNeeded: 18,
      cultureStored: 0,
      cultureNeeded: 16,
      hp: 80,
      maxHp: 80,
      isCapital: true,
      canStrike: false,
      buildings: [],
      producing: null,
      productionQueue: [],
      turnsAtLocation: 0,
      foundedTurn: 1,
    });

    // Spawn starting nomadic Paleolithic bands beside camp
    const freeAdj = getNeighbors(startTile.q, startTile.r)
      .map((n) => tiles[hexKey(n.q, n.r)])
      .filter((nt) => isPassableLand(nt) && !state.units.some((u) => u.q === nt.q && u.r === nt.r));

    const foragerTile = freeAdj[0] ?? startTile;
    const foragerDef = getEffectiveUnitDef(factions[fid].presetId, 'forager');
    const foragerId = uid('unit');
    state.units.push({
      id: foragerId,
      type: 'forager',
      ownerId: fid,
      q: foragerTile.q,
      r: foragerTile.r,
      hp: foragerDef.maxHp,
      maxHp: foragerDef.maxHp,
      moves: foragerDef.moves,
      maxMoves: foragerDef.moves,
      xp: 0,
      level: 1,
      fortified: false,
      autoExplore: false,
      charges: foragerDef.charges ?? 0,
      acted: false,
      facing: 1,
    });

    if (fid === 'player' && freeAdj[1]) {
      const hunterDef = getEffectiveUnitDef(factions[fid].presetId, 'hunter');
      state.units.push({
        id: uid('unit'),
        type: 'hunter',
        ownerId: fid,
        q: freeAdj[1].q,
        r: freeAdj[1].r,
        hp: hunterDef.maxHp,
        maxHp: hunterDef.maxHp,
        moves: hunterDef.moves,
        maxMoves: hunterDef.moves,
        xp: 0,
        level: 1,
        fortified: false,
        autoExplore: false,
        charges: 0,
        acted: false,
        facing: -1,
      });
    }

    if (fid === 'player') {
      state.selectedUnitId = foragerId;
      state.selectedHexKey = foragerTile.key;
    }
  });

  // Spawn roaming Paleolithic wildlife (wolves + majestic huntable wild mammoths)
  const wildCandidates = mainLand
    .filter(
      (t) =>
        starts.every((s) => hexDist(s, t) >= 3) &&
        !state.units.some((u) => u.q === t.q && u.r === t.r)
    )
    .sort(() => rand() - 0.5);

  for (let i = 0; i < Math.min(sizeDef.wildCount, wildCandidates.length); i++) {
    const wt = wildCandidates[i];
    const kind = i % 2 === 0 ? 'wild_mammoth' : 'wolf';
    state.units.push({
      id: uid('unit'),
      type: kind,
      ownerId: 'wild',
      q: wt.q,
      r: wt.r,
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
      facing: rand() < 0.5 ? -1 : 1,
    });
  }

  state.nextEntityId = nextId;
  recomputePlayerVisibility(state);
  return state;
}

/** Creates an illuminated, fully visible scenic miniature diorama rendered behind the Main Menu */
export function createBackdropState(): GameState {
  const state = generateWorld({
    tribeId: 'solarii',
    mapSize: 'compact',
    difficulty: 'balanced',
    seed: 202607,
  });

  // Reveal whole picturesque sunlit island
  for (const k of state.tileKeys) {
    state.tiles[k].vis = 2;
  }

  // Advance diorama factions visibly so players glimpse the rich organic evolution right on the start screen
  state.factions.player.era = 2;
  state.factions.rival_1.era = 1;
  state.factions.rival_2.era = 0;

  const cap = state.settlements.find((s) => s.ownerId === 'player');
  if (cap) {
    cap.pop = 6;
    cap.buildings = ['granary', 'canal', 'carpenter', 'kiln', 'megalith', 'agora', 'palisade'];
    // Expand nice lush ring with farms/pasture/quarry and buildings distributed onto distinct district hexes
    const capRing: typeof state.tiles[string][] = [];
    for (const c of getHexesInRange(cap, 2)) {
      const t = state.tiles[hexKey(c.q, c.r)];
      if (!t || t.terrain === 'water' || t.terrain === 'coast' || t.terrain === 'mountain') continue;
      if (hexDist(c, cap) <= 1) {
        t.ownerId = 'player';
        t.settlementId = cap.id;
        if (t.key !== hexKey(cap.q, cap.r)) {
          if (t.terrain === 'plains') t.improvement = t.resource === 'mammoth' ? 'pasture' : 'farm';
          else if (t.terrain === 'hills') t.improvement = 'quarry';
          else if (t.terrain === 'forest') t.improvement = 'lumber';
          capRing.push(t);
        }
      }
    }
    const capCenter = state.tiles[hexKey(cap.q, cap.r)];
    if (capCenter) capCenter.buildings = ['granary', 'agora'];
    if (capRing[0]) capRing[0].buildings = ['canal', 'carpenter'];
    if (capRing[1]) capRing[1].buildings = ['kiln', 'palisade'];
    if (capRing[2]) capRing[2].buildings = ['megalith'];
    cap.workedTileKeys = capRing.slice(0, cap.pop).map((t) => t.key);

    // Add a charming satellite hamlet connected by a paved stone trade route with animated ox-cart!
    const partnerTile = state.tileKeys
      .map((k) => state.tiles[k])
      .find(
        (t) =>
          isPassableLand(t) &&
          !t.ownerId &&
          hexDist(t, cap) >= 4 &&
          hexDist(t, cap) <= 5 &&
          state.settlements.every((s) => hexDist(s, t) >= 4)
      );
    if (partnerTile) {
      const subId = 'backdrop_sub';
      partnerTile.ownerId = 'player';
      partnerTile.settlementId = subId;
      partnerTile.buildings = ['granary'];
      const subRing: typeof state.tiles[string][] = [];
      for (const n of getNeighbors(partnerTile.q, partnerTile.r)) {
        const nt = state.tiles[hexKey(n.q, n.r)];
        if (nt && nt.terrain !== 'water' && !nt.ownerId) {
          nt.ownerId = 'player';
          nt.settlementId = subId;
          if (isPassableLand(nt)) subRing.push(nt);
        }
      }
      if (subRing[0]) subRing[0].buildings = ['foundry', 'carpenter'];
      state.settlements.push({
        id: subId,
        name: 'Sydon',
        ownerId: 'player',
        q: partnerTile.q,
        r: partnerTile.r,
        pop: 4,
        foodStored: 6,
        foodNeeded: 20,
        cultureStored: 4,
        cultureNeeded: 24,
        hp: 100,
        maxHp: 100,
        isCapital: false,
        canStrike: false,
        buildings: ['granary', 'foundry', 'carpenter'],
        workedTileKeys: subRing.slice(0, 4).map((t) => t.key),
        producing: { kind: 'building', id: 'kiln', cost: 42, progress: 26, targetHexKey: subRing[1]?.key ?? partnerTile.key },
        productionQueue: [],
        turnsAtLocation: 18,
        foundedTurn: 12,
      });

      const road = findLandPath(state, cap, partnerTile);
      if (road && road.length >= 2) {
        for (const c of road) {
          const rt = state.tiles[hexKey(c.q, c.r)];
          if (rt) {
            rt.hasRoad = true;
            rt.roadTier = 2;
          }
        }
        state.tradeRoutes.push({
          id: 'backdrop_route',
          ownerId: 'player',
          fromId: cap.id,
          toId: subId,
          path: road,
          goldPerTurn: 5,
          foodPerTurn: 2,
          prodPerTurn: 1,
          progressOffset: 0.25,
        });
      }
    }
  }

  // Deselect so start backdrop stays clean & unobstructed
  state.selectedHexKey = null;
  state.selectedUnitId = null;
  state.selectedSettlementId = null;
  return state;
}
