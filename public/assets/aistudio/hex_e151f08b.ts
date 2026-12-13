import type { FactionId, GameState, HexCoord, Tile, Unit } from './types';
import { UNITS } from './data';

export const HEX_SIZE = 54;
export const HEX_Y_SCALE = 0.76;
export const SQRT3 = Math.sqrt(3);

/**
 * Flat-top hex vertices: angle i = i * 60 deg (0..5)
 * Edge i runs from corner i to corner (i + 1) % 6.
 * Neighbor direction i is the exact neighbor sharing edge i!
 */
export const HEX_DIRS: HexCoord[] = [
  { q: 1, r: 0 },  // edge 0: 0° -> 60° (bottom-right)
  { q: 0, r: 1 },  // edge 1: 60° -> 120° (bottom)
  { q: -1, r: 1 }, // edge 2: 120° -> 180° (bottom-left)
  { q: -1, r: 0 }, // edge 3: 180° -> 240° (top-left)
  { q: 0, r: -1 }, // edge 4: 240° -> 300° (top)
  { q: 1, r: -1 }, // edge 5: 300° -> 360° (top-right)
];

export function hexKey(q: number, r: number): string {
  return `${q},${r}`;
}

export function offsetToAxial(col: number, row: number): HexCoord {
  const q = col;
  const r = row - ((col - (col & 1)) >> 1);
  return { q, r };
}

export function hexCorner(cx: number, cy: number, size: number, i: number, yScale = HEX_Y_SCALE): { x: number; y: number } {
  const angle = (Math.PI / 3) * i;
  return {
    x: cx + size * Math.cos(angle),
    y: cy + size * Math.sin(angle) * yScale,
  };
}

export function tileElevationPx(terrain: Tile['terrain']): number {
  switch (terrain) {
    case 'water':
      return -10;
    case 'coast':
      return -6;
    case 'plains':
      return 3;
    case 'forest':
      return 5;
    case 'hills':
      return 12;
    case 'mountain':
      return 16;
  }
}

export function hexToWorld(q: number, r: number): { x: number; y: number } {
  const x = HEX_SIZE * 1.5 * q;
  const y = HEX_SIZE * SQRT3 * (r + q / 2) * HEX_Y_SCALE;
  return { x, y };
}

export function hexToTopWorld(tile: Pick<Tile, 'q' | 'r' | 'terrain'>): { x: number; y: number } {
  const base = hexToWorld(tile.q, tile.r);
  return { x: base.x, y: base.y - tileElevationPx(tile.terrain) };
}

export function worldToHex(wx: number, wy: number): HexCoord {
  const unscaledY = wy / HEX_Y_SCALE;
  const fq = ((2 / 3) * wx) / HEX_SIZE;
  const fr = ((-1 / 3) * wx + (SQRT3 / 3) * unscaledY) / HEX_SIZE;
  const fs = -fq - fr;

  let rq = Math.round(fq);
  let rr = Math.round(fr);
  const rs = Math.round(fs);

  const dq = Math.abs(rq - fq);
  const dr = Math.abs(rr - fr);
  const ds = Math.abs(rs - fs);

  if (dq > dr && dq > ds) {
    rq = -rr - rs;
  } else if (dr > ds) {
    rr = -rq - rs;
  }
  return { q: rq, r: rr };
}

/** Accurate picking taking raised plateau height slightly into account */
export function pickTileAtWorld(state: GameState, wx: number, wy: number): Tile | null {
  const guess = worldToHex(wx, wy + 5);
  let best: Tile | null = null;
  let bestDist = Infinity;

  const candidates = [guess, ...getNeighbors(guess.q, guess.r)];
  for (const c of candidates) {
    const tile = state.tiles[hexKey(c.q, c.r)];
    if (!tile) continue;
    const top = hexToTopWorld(tile);
    const dx = wx - top.x;
    // Include the town nameplate in its touch target, even on raised terrain.
    if (tile.vis && Math.abs(dx) < 33 && Math.abs(wy - top.y - 26) < 10 &&
        state.settlements.some((s) => s.q === c.q && s.r === c.r)) return tile;
    const dy = (wy - top.y) / HEX_Y_SCALE;
    const d = Math.hypot(dx, dy);
    if (d <= HEX_SIZE * 0.96 && d < bestDist) {
      bestDist = d;
      best = tile;
    }
  }
  return best;
}

export function hexDist(a: HexCoord, b: HexCoord): number {
  return (Math.abs(a.q - b.q) + Math.abs(a.q + a.r - b.q - b.r) + Math.abs(a.r - b.r)) / 2;
}

export function getNeighbors(q: number, r: number): HexCoord[] {
  return HEX_DIRS.map((d) => ({ q: q + d.q, r: r + d.r }));
}

export function getHexesInRange(center: HexCoord, radius: number): HexCoord[] {
  const res: HexCoord[] = [];
  for (let dq = -radius; dq <= radius; dq++) {
    const rMin = Math.max(-radius, -dq - radius);
    const rMax = Math.min(radius, -dq + radius);
    for (let dr = rMin; dr <= rMax; dr++) {
      res.push({ q: center.q + dq, r: center.r + dr });
    }
  }
  return res;
}

export function isPassableLand(tile: Tile | undefined): tile is Tile {
  if (!tile) return false;
  return tile.terrain !== 'water' && tile.terrain !== 'coast' && tile.terrain !== 'mountain';
}

export function tileMoveCost(tile: Tile): number {
  if (!isPassableLand(tile)) return 999;
  if (tile.hasRoad) return tile.roadTier >= 2 ? 0.5 : 0.75;
  if (tile.terrain === 'hills') return 2;
  if (tile.terrain === 'forest') return 1.5;
  return 1;
}

export function isHostileTo(state: GameState, a: FactionId, b: FactionId): boolean {
  if (a === b) return false;
  if (a === 'wild' || b === 'wild') return true;
  if (a === 'player') return state.factions[b]?.diplomacy === 'war';
  if (b === 'player') return state.factions[a]?.diplomacy === 'war';
  return false; // rivals mostly pressure expansion and occasionally clash with wilds
}

export interface MarchStep extends HexCoord {
  /** Absolute calendar turn on which this step is taken (used by the simulation). */
  turn: number;
  /** 1-based journey turn from the present, shown to the player. */
  journey: number;
  remaining: number;
}

export type MarchRoutes = Map<string, MarchStep[]>;
export type OrderMode = 'move' | 'attack' | null;

// Earliest turn wins, then most movement left. A cheap path split across two
// turns must never beat a route which actually reaches the target this turn.
export function planRoutes(state: GameState, unit: Unit, multiTurn = true): MarchRoutes {
  const routes: MarchRoutes = new Map();
  if (unit.maxMoves <= 0 || (!multiTurn && unit.moves <= 0)) return routes;

  const blocked = new Set<string>();
  for (const other of state.units) {
    if (other.id === unit.id) continue;
    const key = hexKey(other.q, other.r);
    // Don't give away the position of a roaming unit behind the shroud.
    if (multiTurn && unit.ownerId === 'player' && state.tiles[key]?.vis !== 2) continue;
    blocked.add(key);
  }
  for (const city of state.settlements) {
    if (city.ownerId !== unit.ownerId) blocked.add(hexKey(city.q, city.r));
  }

  const start = hexKey(unit.q, unit.r);
  blocked.add(start);
  const first = { q: unit.q, r: unit.r, turn: state.turn, journey: 0, remaining: unit.moves };
  const queue = [first];
  const compare = (a: MarchStep, b: MarchStep) => a.turn - b.turn || b.remaining - a.remaining;

  while (queue.length) {
    queue.sort(compare);
    const cur = queue.shift()!;
    const path = routes.get(hexKey(cur.q, cur.r)) ?? [];
    if (path.length && cur !== path[path.length - 1]) continue;
    for (const n of getNeighbors(cur.q, cur.r)) {
      const key = hexKey(n.q, n.r);
      const tile = state.tiles[key];
      if (!isPassableLand(tile) || blocked.has(key)) continue;
      if (multiTurn && unit.ownerId === 'player' && tile.vis === 0) continue;

      // Only a full turn's budget can cap the price of a difficult tile.
      // Splitting one order into several clicks cannot make hills cheaper.
      const price = Math.min(unit.maxMoves, tileMoveCost(tile));
      const wait = cur.remaining < price;
      if (wait && !multiTurn) continue;
      const remaining = (wait ? unit.maxMoves : cur.remaining) - price;
      const nextTurn = cur.turn + Number(wait);
      // A journey turn is a real turn in which the unit moves. It is not the
      // calendar turn, so it always starts at 1 and never shows dates.
      const journey = nextTurn === cur.turn ? Math.max(1, cur.journey) : cur.journey + 1;
      const step = { ...n, turn: nextTurn, journey, remaining: remaining < 0.5 ? 0 : remaining };
      const prev = routes.get(key);
      if (prev) {
        const diff = compare(step, prev[prev.length - 1]);
        if (diff > 0 || (diff === 0 && prev.length <= path.length + 1)) continue;
      }
      routes.set(key, [...path, step]);
      queue.push(step);
    }
  }
  return routes;
}

export function attackTargets(state: GameState, unit: Unit) {
  const attackableUnits = new Map<string, Unit>();
  const attackableSettlements = new Set<string>();
  const def = UNITS[unit.type];
  if (unit.moves > 0 && !unit.acted && (def.strength || def.ranged)) {
    const inRange = (target: HexCoord & {ownerId: FactionId}) => {
      const distance = hexDist(unit, target);
      return distance > 0 && distance <= (def.range ?? 1) &&
        isHostileTo(state, unit.ownerId, target.ownerId) &&
        (unit.ownerId !== 'player' || state.tiles[hexKey(target.q, target.r)]?.vis === 2);
    };
    for (const other of state.units) {
      if (inRange(other)) attackableUnits.set(hexKey(other.q, other.r), other);
    }
    for (const city of state.settlements) {
      const key = hexKey(city.q, city.r);
      if (inRange(city) && !attackableUnits.has(key)) attackableSettlements.add(key);
    }
  }
  return { attackableUnits, attackableSettlements };
}

export function computeUnitReach(state: GameState, unit: Unit) {
  return { reachable: planRoutes(state, unit, false), ...attackTargets(state, unit) };
}

export interface OrderView {
  mode: OrderMode;
  routes: MarchRoutes;
  path?: MarchStep[];
  targets: ReturnType<typeof attackTargets>;
}

/** General land A* for roads, trade routes, auto-explore & AI goals */
export function findLandPath(
  state: GameState,
  from: HexCoord,
  to: HexCoord,
  preferRoads = true,
  avoidOccupiedBy?: FactionId
): HexCoord[] | null {
  const startKey = hexKey(from.q, from.r);
  const goalKey = hexKey(to.q, to.r);
  if (startKey === goalKey) return [from];

  const occupied = new Set<string>();
  if (avoidOccupiedBy) {
    for (const u of state.units) {
      const k = hexKey(u.q, u.r);
      if (k !== goalKey && k !== startKey && u.ownerId === avoidOccupiedBy) {
        occupied.add(k);
      }
    }
  }

  const gScore = new Map<string, number>([[startKey, 0]]);
  const fScore = new Map<string, number>([[startKey, hexDist(from, to)]]);
  const cameFrom = new Map<string, HexCoord>();
  const open: HexCoord[] = [from];
  const openSet = new Set<string>([startKey]);

  let guard = 0;
  while (open.length > 0 && guard++ < 600) {
    open.sort((a, b) => (fScore.get(hexKey(a.q, a.r)) ?? Infinity) - (fScore.get(hexKey(b.q, b.r)) ?? Infinity));
    const cur = open.shift()!;
    const curKey = hexKey(cur.q, cur.r);
    openSet.delete(curKey);

    if (curKey === goalKey) {
      const path: HexCoord[] = [cur];
      let trace: HexCoord | undefined = cur;
      while (trace && cameFrom.has(hexKey(trace.q, trace.r))) {
        trace = cameFrom.get(hexKey(trace.q, trace.r))!;
        path.unshift(trace);
      }
      return path;
    }

    for (const n of getNeighbors(cur.q, cur.r)) {
      const nKey = hexKey(n.q, n.r);
      const tile = state.tiles[nKey];
      if (!isPassableLand(tile)) continue;
      if (occupied.has(nKey)) continue;
      const step = preferRoads && tile.hasRoad ? 0.45 : tile.terrain === 'hills' ? 1.7 : tile.terrain === 'forest' ? 1.3 : 1;
      const tentative = (gScore.get(curKey) ?? Infinity) + step;
      if (tentative < (gScore.get(nKey) ?? Infinity)) {
        cameFrom.set(nKey, cur);
        gScore.set(nKey, tentative);
        fScore.set(nKey, tentative + hexDist(n, to));
        if (!openSet.has(nKey)) {
          open.push(n);
          openSet.add(nKey);
        }
      }
    }
  }
  return null;
}

export function getMapWorldBounds(state: GameState): { minX: number; maxX: number; minY: number; maxY: number } {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const key of state.tileKeys) {
    const t = state.tiles[key];
    const p = hexToWorld(t.q, t.r);
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  return {
    minX: minX - HEX_SIZE * 1.4,
    maxX: maxX + HEX_SIZE * 1.4,
    minY: minY - HEX_SIZE * 1.3,
    maxY: maxY + HEX_SIZE * 1.6,
  };
}
