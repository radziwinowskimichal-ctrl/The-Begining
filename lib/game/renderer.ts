import type {
  CombatPreview,
  EraId,
  FactionId,
  FloatingText,
  GameState,
  HexCoord,
  Particle,
  Projectile,
  Settlement,
  Tile,
  Unit,
  UnitVisual,
} from './types';
import { BUILDINGS, getEffectiveUnitDef, UNITS } from './data';
import {
  type MarchStep,
  type OrderView,
  getNeighbors,
  HEX_DIRS,
  HEX_SIZE,
  HEX_Y_SCALE,
  hexCorner,
  hexDist,
  hexKey,
  hexToTopWorld,
  hexToWorld,
  isHostileTo,
  tileElevationPx,
} from './hex';
import { getTileYields, getUnitCombatStrength, getWorkedTileKeys, previewCombat } from './engine';
import { drawSprite, settlementArt } from './art';

const parchmentUrl = '/assets/aistudio/fog_0ff65b6b.webp';

const INK = '#2a1e17';
const INK_SOFT = '#594435';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetX: number;
  targetY: number;
  targetZoom: number;
  vx: number;
  vy: number;
  shake: number;
  flashColor: string;
  flashAlpha: number;
}

export class DioramaRenderer {
  private unitVisuals = new Map<string, UnitVisual>();
  private particles: Particle[] = [];
  private projectiles: Projectile[] = [];
  private floaters: FloatingText[] = [];
  private smokeTimer = 0;
  private parchment = typeof Image !== 'undefined' ? new Image() : null;
  private fog: CanvasPattern | null = null;
  private onAssetLoad?: () => void;
  private clouds: { x: number; y: number; r: number; speed: number; alpha: number }[] = [];

  constructor() {
    if (this.parchment) {
      this.parchment.onload = () => {
        this.fog = null;
        this.onAssetLoad?.();
      };
      this.parchment.src = parchmentUrl;
    }
    for (let i = 0; i < 8; i++) {
      this.clouds.push({
        x: ((i * 290) % 2400) - 400,
        y: ((i * 173) % 1300) - 250,
        r: 42 + (i % 4) * 18,
        speed: 8 + (i % 3) * 5,
        alpha: 0.04 + (i % 3) * 0.02,
      });
    }
  }

  public setOnAssetLoad(cb: (() => void) | undefined): void {
    this.onAssetLoad = cb;
  }

  public resetVisuals(): void {
    this.unitVisuals.clear();
    this.particles = [];
    this.projectiles = [];
    this.floaters = [];
  }

  public isAnimating(cam: CameraState): boolean {
    if (
      Math.abs(cam.x - cam.targetX) > 0.35 ||
      Math.abs(cam.y - cam.targetY) > 0.35 ||
      Math.abs(cam.zoom - cam.targetZoom) > 0.002 ||
      Math.abs(cam.vx) > 0.5 ||
      Math.abs(cam.vy) > 0.5 ||
      cam.shake > 0.1 ||
      cam.flashAlpha > 0.01
    ) {
      return true;
    }
    if (this.projectiles.length > 0 || this.floaters.length > 0) return true;
    for (const pt of this.particles) {
      if (pt.kind !== 'smoke') return true;
    }
    for (const vis of this.unitVisuals.values()) {
      if (
        vis.segT < 1 ||
        vis.pathQueue.length > 0 ||
        vis.hitFlash > 0 ||
        Math.abs(vis.lungeX) > 0.2 ||
        Math.abs(vis.lungeY) > 0.2
      ) {
        return true;
      }
    }
    return false;
  }

  public syncImmediate(state: GameState): void {
    const alive = new Set<string>();
    for (const u of state.units) {
      alive.add(u.id);
      const t = state.tiles[hexKey(u.q, u.r)];
      const p = t ? hexToTopWorld(t) : hexToWorld(u.q, u.r);
      this.unitVisuals.set(u.id, {
        x: p.x,
        y: p.y,
        pathQueue: [],
        segFromX: p.x,
        segFromY: p.y,
        segToX: p.x,
        segToY: p.y,
        segT: 1,
        lungeX: 0,
        lungeY: 0,
        hitFlash: 0,
        scaleX: 1,
        scaleY: 1,
        hopZ: 0,
        bobPhase: (u.q * 1.7 + u.r * 2.3) % (Math.PI * 2),
      });
    }
    for (const k of this.unitVisuals.keys()) {
      if (!alive.has(k)) this.unitVisuals.delete(k);
    }
  }

  private getOrCreateVisual(state: GameState, u: Unit): UnitVisual {
    let vis = this.unitVisuals.get(u.id);
    if (!vis) {
      const t = state.tiles[hexKey(u.q, u.r)];
      const p = t ? hexToTopWorld(t) : hexToWorld(u.q, u.r);
      vis = {
        x: p.x,
        y: p.y,
        pathQueue: [],
        segFromX: p.x,
        segFromY: p.y,
        segToX: p.x,
        segToY: p.y,
        segT: 1,
        lungeX: 0,
        lungeY: 0,
        hitFlash: 0,
        scaleX: 1.28,
        scaleY: 0.72,
        hopZ: 14,
        bobPhase: Math.random() * Math.PI * 2,
      };
      this.unitVisuals.set(u.id, vis);
    }
    return vis;
  }

  private coordToTop(state: GameState, c: HexCoord): { x: number; y: number } {
    const t = state.tiles[hexKey(c.q, c.r)];
    return t ? hexToTopWorld(t) : hexToWorld(c.q, c.r);
  }

  public queueUnitMove(state: GameState, unitId: string, coords: HexCoord[]): void {
    const u = state.units.find((x) => x.id === unitId);
    const vis = this.unitVisuals.get(unitId) ?? (u ? this.getOrCreateVisual(state, u) : undefined);
    if (!vis || coords.length === 0) return;
    const pts = coords.map((c) => this.coordToTop(state, c));
    vis.pathQueue.push(...pts);
    if (vis.segT >= 1 && vis.pathQueue.length > 0) {
      const next = vis.pathQueue.shift()!;
      vis.segFromX = vis.x;
      vis.segFromY = vis.y;
      vis.segToX = next.x;
      vis.segToY = next.y;
      vis.segT = 0;
    }
  }

  public triggerMeleeLunge(state: GameState, unitId: string, target: HexCoord, intensity = 1): void {
    const vis = this.unitVisuals.get(unitId);
    if (!vis) return;
    const tp = this.coordToTop(state, target);
    const dx = tp.x - vis.x;
    const dy = tp.y - vis.y;
    const len = Math.max(1, Math.hypot(dx, dy));
    vis.lungeX = (dx / len) * 26 * intensity;
    vis.lungeY = (dy / len) * 20 * intensity;
    vis.scaleX = 1.24;
    vis.scaleY = 0.82;
  }

  public triggerUnitHit(unitId: string): void {
    const vis = this.unitVisuals.get(unitId);
    if (!vis) return;
    vis.hitFlash = 0.24;
    vis.scaleX = 0.78;
    vis.scaleY = 1.26;
  }

  public spawnProjectile(state: GameState, from: HexCoord, to: HexCoord, kind: Projectile['kind']): void {
    const a = this.coordToTop(state, from);
    const b = this.coordToTop(state, to);
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    this.projectiles.push({
      fromX: a.x,
      fromY: a.y - 16,
      toX: b.x,
      toY: b.y - 12,
      t: 0,
      duration: Math.max(0.24, Math.min(0.46, dist / 460)),
      arcHeight: kind === 'boulder' ? 78 : 54,
      kind,
    });
  }

  public spawnFloat(state: GameState, coord: HexCoord, text: string, color = '#fff7d6', scale = 1): void {
    const p = this.coordToTop(state, coord);
    this.floaters.push({
      x: p.x + (Math.random() - 0.5) * 14,
      y: p.y - 30,
      vy: -34,
      text,
      color,
      life: 0,
      maxLife: 1.35,
      scale,
    });
  }

  public spawnBurst(
    state: GameState,
    coord: HexCoord,
    kind: 'dust' | 'sparkle' | 'combat' | 'found' | 'harvest' | 'era' | 'blood'
  ): void {
    const p = this.coordToTop(state, coord);
    if (kind === 'found' || kind === 'era') {
      this.particles.push({
        x: p.x,
        y: p.y,
        vx: 0,
        vy: 0,
        size: 10,
        endSize: kind === 'era' ? 115 : 68,
        color: kind === 'era' ? '#ffe066' : '#fff3c4',
        stroke: kind === 'era' ? '#f59f00' : INK,
        alpha: 0.9,
        life: 0,
        maxLife: kind === 'era' ? 0.9 : 0.58,
        gravity: 0,
        kind: 'ring',
        rot: 0,
        vrot: 0,
      });
    }

    const count = kind === 'era' ? 30 : kind === 'found' ? 18 : kind === 'combat' ? 14 : kind === 'sparkle' ? 14 : 9;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.55;
      const spd = kind === 'era' ? 55 + Math.random() * 130 : 28 + Math.random() * 82;
      if (kind === 'dust') {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 16,
          y: p.y + 4,
          vx: Math.cos(ang) * spd * 0.55,
          vy: Math.sin(ang) * spd * 0.32 - 14,
          size: 5 + Math.random() * 5,
          endSize: 12,
          color: '#efe1c4',
          stroke: '#8a7356',
          alpha: 0.85,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25,
          gravity: -12,
          kind: 'smoke',
          rot: 0,
          vrot: 0,
        });
      } else if (kind === 'combat' || kind === 'blood') {
        const colors = ['#fff3b0', '#ff922b', '#ff5947'];
        this.particles.push({
          x: p.x,
          y: p.y - 12,
          vx: Math.cos(ang) * spd * 1.25,
          vy: Math.sin(ang) * spd * 0.9 - 30,
          size: 4 + Math.random() * 4,
          endSize: 0.5,
          color: colors[i % colors.length],
          stroke: INK,
          alpha: 1,
          life: 0,
          maxLife: 0.34 + Math.random() * 0.18,
          gravity: 165,
          kind: i % 3 === 0 ? 'star' : 'spark',
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 10,
        });
      } else if (kind === 'harvest') {
        const colors = ['#8ce99a', '#ffd43b', '#51cf66', '#fff3bf'];
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 20,
          y: p.y - 6,
          vx: Math.cos(ang) * spd * 0.7,
          vy: -38 - Math.random() * 48,
          size: 5 + Math.random() * 3,
          endSize: 2,
          color: colors[i % colors.length],
          stroke: INK,
          alpha: 1,
          life: 0,
          maxLife: 0.65 + Math.random() * 0.3,
          gravity: 65,
          kind: 'leaf',
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 7,
        });
      } else {
        const colors =
          kind === 'era'
            ? ['#ffd43b', '#ff8787', '#74c0fc', '#8ce99a', '#fff9db']
            : ['#ffe066', '#a5d8ff', '#fff9db'];
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * 18,
          y: p.y - 10,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd * 0.65 - (kind === 'era' ? 78 : 44),
          size: kind === 'era' ? 6 + Math.random() * 4 : 4.5 + Math.random() * 3,
          endSize: 1.5,
          color: colors[i % colors.length],
          stroke: INK,
          alpha: 1,
          life: 0,
          maxLife: kind === 'era' ? 1.15 + Math.random() * 0.55 : 0.68 + Math.random() * 0.25,
          gravity: kind === 'era' ? 95 : 35,
          kind: kind === 'era' ? 'confetti' : 'star',
          rot: Math.random() * 6,
          vrot: (Math.random() - 0.5) * 9,
        });
      }
    }
  }

  public update(state: GameState, dt: number, cam: CameraState): void {
    const clampedDt = Math.min(0.05, dt);

    // Smooth camera interpolation + inertia
    cam.targetX += cam.vx * clampedDt;
    cam.targetY += cam.vy * clampedDt;
    cam.vx *= Math.pow(0.0008, clampedDt);
    cam.vy *= Math.pow(0.0008, clampedDt);

    const lerp = 1 - Math.pow(0.00004, clampedDt);
    cam.x += (cam.targetX - cam.x) * lerp;
    cam.y += (cam.targetY - cam.y) * lerp;
    cam.zoom += (cam.targetZoom - cam.zoom) * lerp;

    cam.shake = Math.max(0, cam.shake - clampedDt * 28);
    cam.flashAlpha = Math.max(0, cam.flashAlpha - clampedDt * 1.1);

    // Drift sunlit ocean clouds
    for (const c of this.clouds) {
      c.x += c.speed * clampedDt;
      if (c.x > 2100) c.x = -500;
    }

    // Update unit visual interpolation
    const aliveIds = new Set<string>();
    for (const u of state.units) {
      aliveIds.add(u.id);
      const vis = this.getOrCreateVisual(state, u);
      const tilePos = this.coordToTop(state, u);

      if (vis.segT < 1) {
        vis.segT += clampedDt / 0.135;
        if (vis.segT >= 1) {
          vis.x = vis.segToX;
          vis.y = vis.segToY;
          vis.hopZ = 0;
          vis.scaleX = 1.18;
          vis.scaleY = 0.84;
          if (vis.pathQueue.length > 0) {
            const next = vis.pathQueue.shift()!;
            vis.segFromX = vis.x;
            vis.segFromY = vis.y;
            vis.segToX = next.x;
            vis.segToY = next.y;
            vis.segT = 0;
          } else {
            vis.segT = 1;
          }
        } else {
          const ease = 1 - Math.pow(1 - vis.segT, 2.2);
          vis.x = vis.segFromX + (vis.segToX - vis.segFromX) * ease;
          vis.y = vis.segFromY + (vis.segToY - vis.segFromY) * ease;
          vis.hopZ = Math.sin(vis.segT * Math.PI) * 16;
        }
      } else if (vis.pathQueue.length === 0) {
        const snap = 1 - Math.pow(0.0002, clampedDt);
        vis.x += (tilePos.x - vis.x) * snap;
        vis.y += (tilePos.y - vis.y) * snap;
        vis.hopZ *= Math.pow(0.001, clampedDt);
      }

      const spring = 1 - Math.pow(0.0001, clampedDt);
      vis.lungeX *= Math.pow(0.00008, clampedDt);
      vis.lungeY *= Math.pow(0.00008, clampedDt);
      vis.scaleX += (1 - vis.scaleX) * spring;
      vis.scaleY += (1 - vis.scaleY) * spring;
      vis.hitFlash = Math.max(0, vis.hitFlash - clampedDt);
    }
    for (const id of this.unitVisuals.keys()) {
      if (!aliveIds.has(id)) this.unitVisuals.delete(id);
    }

    // Gentle rising cozy campfire / chimney smoke puffs from visible settlements
    this.smokeTimer += clampedDt;
    if (this.smokeTimer >= 0.34) {
      this.smokeTimer = 0;
      for (const s of state.settlements) {
        const t = state.tiles[hexKey(s.q, s.r)];
        if (!t || t.vis !== 2) continue;
        const p = hexToTopWorld(t);
        const era = state.factions[s.ownerId].era;
        const garrison = state.units.some((u) => u.q === s.q && u.r === s.r);
        this.particles.push({
          x: p.x + (garrison ? -19 : era === 0 ? -7 : -8 + Math.random() * 16),
          y: p.y - (era === 0 ? 8 : era === 1 ? 22 : 28),
          vx: garrison ? -3 : 5 + Math.random() * 5,
          vy: -14 - Math.random() * 8,
          size: 3.2,
          endSize: 9.5,
          color: era === 0 ? '#f4ead8' : '#f7f1e6',
          stroke: '#8a7a68',
          alpha: 0.62,
          life: 0,
          maxLife: 1.7,
          gravity: -2,
          kind: 'smoke',
          rot: 0,
          vrot: 0,
        });
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += clampedDt;
      if (pt.life >= pt.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * clampedDt;
      pt.x += pt.vx * clampedDt;
      pt.y += pt.vy * clampedDt;
      pt.rot += pt.vrot * clampedDt;
    }

    // Update projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.t += clampedDt / pr.duration;
      if (pr.t >= 1) this.projectiles.splice(i, 1);
    }

    // Update floaters
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const fl = this.floaters[i];
      fl.life += clampedDt;
      if (fl.life >= fl.maxLife) {
        this.floaters.splice(i, 1);
        continue;
      }
      fl.y += fl.vy * clampedDt;
      fl.vy *= Math.pow(0.28, clampedDt);
    }
  }

  public render(
    ctx: CanvasRenderingContext2D,
    viewW: number,
    viewH: number,
    state: GameState,
    cam: CameraState,
    hoveredKey: string | null,
    timeSec: number,
    isBackdrop = false,
    orders?: OrderView | null,
    showYields = true
  ): void {
    ctx.clearRect(0, 0, viewW, viewH);

    // Subtle vintage cartographic rhumb arcs
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 247, 224, 0.08)';
    ctx.lineWidth = 1.25;
    const cxScreen = viewW * 0.5;
    const cyScreen = viewH * 0.52;
    for (const r of [240, 420, 620]) {
      ctx.beginPath();
      ctx.arc(cxScreen, cyScreen, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    const shakeX = cam.shake > 0 ? (Math.random() - 0.5) * 2 * cam.shake : 0;
    const shakeY = cam.shake > 0 ? (Math.random() - 0.5) * 2 * cam.shake : 0;

    ctx.save();
    ctx.translate(viewW * 0.5 + shakeX, viewH * 0.5 + shakeY);
    ctx.scale(cam.zoom, cam.zoom);
    ctx.translate(-cam.x, -cam.y);

    // Compute visible world padding rectangle for fast culling
    const halfW = (viewW * 0.5) / cam.zoom + HEX_SIZE * 2.6;
    const halfH = (viewH * 0.5) / cam.zoom + HEX_SIZE * 2.8;
    const minVisX = cam.x - halfW;
    const maxVisX = cam.x + halfW;
    const minVisY = cam.y - halfH;
    const maxVisY = cam.y + halfH;

    // Sort visible tiles top-to-bottom for authentic 2.5D painter's overlap
    const visibleTiles: Tile[] = [];
    for (const k of state.tileKeys) {
      const t = state.tiles[k];
      const p = hexToWorld(t.q, t.r);
      if (p.x < minVisX || p.x > maxVisX || p.y < minVisY || p.y > maxVisY) continue;
      visibleTiles.push(t);
    }
    visibleTiles.sort((a, b) => {
      const ya = a.r + a.q * 0.5;
      const yb = b.r + b.q * 0.5;
      return ya - yb || a.q - b.q;
    });

    // 1. Base ocean backdrop (for menu diorama) or full parchment canvas (for active fog of war)
    if (isBackdrop) {
      this.drawSeaWaves(ctx, minVisX, maxVisX, minVisY, maxVisY, timeSec);
    } else {
      const fogFill = this.ensureFogPattern(ctx) ?? '#e2d1ae';
      ctx.fillStyle = fogFill;
      ctx.fillRect(minVisX - 80, minVisY - 80, maxVisX - minVisX + 160, maxVisY - minVisY + 160);
    }

    // Precompute selected unit reach & lookups
    const selectedUnit =
      !isBackdrop && state.selectedUnitId
        ? state.units.find((u) => u.id === state.selectedUnitId && u.ownerId === 'player') ?? null
        : null;
    const targets = orders?.mode === 'attack' ? orders.targets : null;

    const settlementByKey = new Map<string, Settlement>();
    for (const s of state.settlements) {
      settlementByKey.set(hexKey(s.q, s.r), s);
    }

    const nowMs = performance.now();
    const playerEra = state.factions.player.era;

    // 2. Draw extruded hex plateau terrain bases + shoreline foam (guarded against hidden water)
    for (const t of visibleTiles) {
      if (!isBackdrop && t.vis === 0) continue;
      this.drawHexBase(ctx, state, t, playerEra, timeSec, nowMs, isBackdrop);
    }

    // Subtle shimmering waves clipped exclusively to explored deep water
    if (!isBackdrop) {
      const hasExploredWater = visibleTiles.some((t) => t.vis > 0 && t.terrain === 'water');
      if (hasExploredWater) {
        ctx.save();
        ctx.beginPath();
        for (const t of visibleTiles) {
          if (t.vis === 0 || t.terrain !== 'water') continue;
          const top = hexToTopWorld(t);
          for (let i = 0; i < 6; i++) {
            const p = hexCorner(top.x, top.y, HEX_SIZE, i, HEX_Y_SCALE);
            if (i === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          }
          ctx.closePath();
        }
        ctx.clip();
        this.drawSeaWaves(ctx, minVisX, maxVisX, minVisY, maxVisY, timeSec);
        ctx.restore();
      }
    }

    // 3. Draw rivers and roads smoothly on top of hex surfaces
    for (const t of visibleTiles) {
      if (!isBackdrop && t.vis === 0) continue;
      if (t.riverEdges.length > 0) this.drawRivers(ctx, t, timeSec);
      if (t.hasRoad) this.drawRoad(ctx, state, t);
    }

    // 4. Organic faction territory border ribbons
    this.drawTerritoryBorders(ctx, state, visibleTiles);

    // 5. Reachable / Attackable tactical highlight glows
    if (orders?.mode && selectedUnit) {
      this.drawReachHighlights(ctx, state, orders, timeSec);
    }

    // Selected & hovered hex frames
    if (!isBackdrop && hoveredKey) {
      const ht = state.tiles[hoveredKey];
      if (ht && ht.vis > 0) {
        const invalid = orders?.mode === 'move' && !orders.routes.has(hoveredKey);
        this.drawHexOutline(ctx, ht, invalid ? '#ff8866' : '#fff9ca', 2.8, HEX_SIZE - 4);
      }
    }
    if (!isBackdrop && state.selectedHexKey) {
      const st = state.tiles[state.selectedHexKey];
      if (st && st.vis > 0) this.drawHexOutline(ctx, st, '#ffe066', 4, HEX_SIZE - 5);
    }

    // 6. Animated trade caravans peacefully hauling cargo along stone roads
    this.drawTradeCaravans(ctx, state, timeSec);

    const occupied = new Set(
      state.units.filter((u) => state.tiles[hexKey(u.q, u.r)]?.vis === 2).map((u) => hexKey(u.q, u.r))
    );
    // Keep scenery to the sides of occupied tiles so the moving piece is readable.
    for (const t of visibleTiles) {
      if (!isBackdrop && t.vis === 0) continue;
      const city = settlementByKey.get(t.key);
      if (city) {
        this.drawSettlement(ctx, state, t, city, timeSec, occupied.has(t.key));
      } else {
        const busy = occupied.has(t.key);
        this.drawTerrainProps(ctx, t, timeSec, busy);
        if (t.improvement) this.drawImprovement(ctx, t, timeSec, busy);
        if (t.resource && !['farm', 'lumber'].includes(t.improvement ?? '')) this.drawResource(ctx, t, timeSec, busy);
      }
      // Subtle cool parchment veil over previously scouted shroud hexes
      if (!isBackdrop && t.vis === 1) {
        this.fillHexTop(ctx, t, 'rgba(54, 46, 36, 0.34)');
      }
    }

    // 7b. Post-terrain Fog of War mask + soft cartographic cloud fringe along explored frontier
    if (!isBackdrop) {
      this.drawFogBoundary(ctx, state, visibleTiles);
    }

    // 8. Numbered turn stops for both proposed and already accepted routes
    if (selectedUnit && orders?.path?.length) {
      this.drawPathPreview(ctx, state, selectedUnit, orders.path, timeSec, cam.zoom);
    }
    let combatPreviewTarget: { tile: Tile; preview: CombatPreview } | null = null;
    if (selectedUnit && targets && hoveredKey) {
      const enemy = targets.attackableUnits.get(hoveredKey);
      if (enemy) {
        const et = state.tiles[hoveredKey];
        if (et) combatPreviewTarget = { tile: et, preview: previewCombat(state, selectedUnit, enemy) };
      } else if (targets.attackableSettlements.has(hoveredKey)) {
        const city = settlementByKey.get(hoveredKey);
        const ct = state.tiles[hoveredKey];
        if (city && ct) {
          const atkOwner = state.factions[selectedUnit.ownerId];
          const uDef = getEffectiveUnitDef(atkOwner?.id !== 'wild' ? atkOwner?.presetId : undefined, selectedUnit.type);
          const isRanged = Boolean(uDef.ranged && uDef.range && uDef.range > 1);
          const rawAtk = getUnitCombatStrength(state, selectedUnit, isRanged);
          const estAtk = Math.max(
            8,
            Math.round(rawAtk * 1.15 * (selectedUnit.type === 'catapult' ? 1.55 : 1))
          );
          const estRet = isRanged ? 0 : Math.max(6, Math.round(10 + state.factions[city.ownerId].era * 4));
          combatPreviewTarget = {
            tile: ct,
            preview: {
              attackerDamage: estRet,
              defenderDamage: estAtk,
              defenseBonusPct: 0,
              willKill: !isRanged && estAtk >= city.hp,
            },
          };
        }
      }
    }

    // 9. Depth-sorted cel-shaded unit figurines
    const visibleUnits = state.units.filter((u) => {
      if (u.ownerId === 'player' || isBackdrop) return true;
      const t = state.tiles[hexKey(u.q, u.r)];
      return t?.vis === 2;
    });
    visibleUnits.sort((a, b) => {
      const va = this.getOrCreateVisual(state, a);
      const vb = this.getOrCreateVisual(state, b);
      return va.y - vb.y;
    });
    for (const u of visibleUnits) {
      const vis = this.getOrCreateVisual(state, u);
      const isSelected = !isBackdrop && u.id === state.selectedUnitId;
      this.drawUnit(ctx, state, u, vis, isSelected, timeSec, isBackdrop);
    }

    // 10. Civ-style hex yield icons drawn above units so occupied tiles stay readable
    if (showYields && !isBackdrop) {
      const worked = getWorkedTileKeys(state, 'player');
      this.drawTileYields(ctx, state, visibleTiles, settlementByKey, occupied, worked, cam.zoom);
    }

    // 11. Floating settlement nameplate banners (above fog fringe for crisp legibility)
    for (const s of state.settlements) {
      const t = state.tiles[hexKey(s.q, s.r)];
      if (!t || t.vis === 0) continue;
      if (!isBackdrop && t.vis < 1) continue;
      const isSel = !isBackdrop && state.selectedSettlementId === s.id;
      const hasEnemyInRange =
        !isBackdrop &&
        s.ownerId === 'player' &&
        s.canStrike &&
        state.units.some((u) => isHostileTo(state, 'player', u.ownerId) && hexDist(s, u) <= 2);
      this.drawSettlementBanner(ctx, state, t, s, isSel, hasEnemyInRange, isBackdrop);
    }

    // 12. Combat preview badge floating crisp over hovered enemy
    if (combatPreviewTarget) {
      this.drawCombatPreviewPill(ctx, combatPreviewTarget.tile, combatPreviewTarget.preview);
    }

    // 13. Parabolic projectiles, juicy cel particles & drifting value floaters
    this.drawProjectiles(ctx);
    this.drawParticles(ctx);
    this.drawFloaters(ctx);

    // 14. Wispy high-altitude translucent decorative clouds drifting softly across the diorama
    for (const c of this.clouds) {
      ctx.save();
      ctx.fillStyle = `rgba(255, 252, 240, ${c.alpha})`;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.arc(c.x + c.r * 0.72, c.y + c.r * 0.14, c.r * 0.72, 0, Math.PI * 2);
      ctx.arc(c.x - c.r * 0.68, c.y + c.r * 0.2, c.r * 0.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // Epoch Ascension / Victory bright warm pulse flash
    if (cam.flashAlpha > 0.005) {
      ctx.save();
      ctx.globalAlpha = cam.flashAlpha;
      ctx.fillStyle = cam.flashColor;
      ctx.fillRect(0, 0, viewW, viewH);
      ctx.restore();
    }
  }

  private drawSeaWaves(
    ctx: CanvasRenderingContext2D,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    timeSec: number
  ): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(235, 250, 255, 0.2)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    const stepX = 115;
    const stepY = 76;
    const sx = Math.floor(minX / stepX) * stepX;
    const sy = Math.floor(minY / stepY) * stepY;
    for (let y = sy; y <= maxY; y += stepY) {
      for (let x = sx; x <= maxX; x += stepX) {
        const ox = ((Math.abs(y / stepY) % 2) * stepX) * 0.5 + Math.sin(timeSec * 0.9 + y * 0.02 + x * 0.01) * 9;
        ctx.beginPath();
        ctx.moveTo(x + ox, y);
        ctx.quadraticCurveTo(x + ox + 11, y - 4, x + ox + 22, y);
        ctx.quadraticCurveTo(x + ox + 33, y + 4, x + ox + 42, y - 1);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private hexPath(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number): void {
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const pt = hexCorner(cx, cy, radius, i, HEX_Y_SCALE);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    ctx.closePath();
  }

  private fillHexTop(ctx: CanvasRenderingContext2D, t: Tile, fill: string): void {
    const top = hexToTopWorld(t);
    this.hexPath(ctx, top.x, top.y, HEX_SIZE - 0.3);
    ctx.fillStyle = fill;
    ctx.fill();
  }

  private drawHexOutline(ctx: CanvasRenderingContext2D, t: Tile, color: string, width: number, radius: number): void {
    const top = hexToTopWorld(t);
    ctx.save();
    this.hexPath(ctx, top.x, top.y, radius);
    ctx.strokeStyle = INK;
    ctx.lineWidth = width + 2.5;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.restore();
  }

  private getTileColors(
    t: Tile,
    playerEra: EraId
  ): { top: string; hi: string; shade: string; cliffA: string; cliffB: string; cliffC: string } {
    const v = t.seed;
    if (t.terrain === 'water') {
      return {
        top: v > 0.5 ? '#357e91' : '#317688',
        hi: '#4a98ab',
        shade: '#276273',
        cliffA: '#235564',
        cliffB: '#1d4956',
        cliffC: '#173b46',
      };
    }
    if (t.terrain === 'coast') {
      return {
        top: v > 0.5 ? '#58aebc' : '#50a6b5',
        hi: '#7cccd6',
        shade: '#3f8f9e',
        cliffA: '#2c6c7b',
        cliffB: '#255d6b',
        cliffC: '#1f4e5a',
      };
    }
    if (t.terrain === 'plains') {
      const dry = playerEra === 0 && t.richness < 50;
      if (dry) {
        return {
          top: '#c4b86a',
          hi: '#dcd28c',
          shade: '#a99c50',
          cliffA: '#c89b62',
          cliffB: '#9e7342',
          cliffC: '#7b552c',
        };
      }
      return {
        top: v > 0.55 ? '#8fc65d' : '#84bd52',
        hi: '#b2dc7d',
        shade: '#6fa642',
        cliffA: '#c99b63',
        cliffB: '#a17341',
        cliffC: '#7d562d',
      };
    }
    if (t.terrain === 'forest') {
      return {
        top: v > 0.5 ? '#6ba74d' : '#619d45',
        hi: '#88bf68',
        shade: '#4f8338',
        cliffA: '#b58754',
        cliffB: '#8e6438',
        cliffC: '#6c4926',
      };
    }
    if (t.terrain === 'hills') {
      return {
        top: v > 0.5 ? '#b9ab63' : '#aeb05d',
        hi: '#d5ca86',
        shade: '#978d4a',
        cliffA: '#a88c6c',
        cliffB: '#856c50',
        cliffC: '#65503a',
      };
    }
    return {
      top: '#9598a0',
      hi: '#b5b8c0',
      shade: '#757983',
      cliffA: '#7d7f89',
      cliffB: '#62646e',
      cliffC: '#4a4c55',
    };
  }

  private drawHexBase(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    t: Tile,
    playerEra: EraId,
    timeSec: number,
    nowMs: number,
    isBackdrop = false
  ): void {
    const base = hexToWorld(t.q, t.r);
    let elev = tileElevationPx(t.terrain);
    if (t.popAnim) {
      const elapsed = (nowMs - t.popAnim) / 360;
      if (elapsed < 1) {
        elev += Math.sin(elapsed * Math.PI) * 7;
      } else {
        t.popAnim = undefined;
      }
    }

    const cx = base.x;
    const cy = base.y - elev;
    const cols = this.getTileColors(t, playerEra);
    const isLand = t.terrain !== 'water' && t.terrain !== 'coast';

    const depth = isLand ? elev + 16 : 8;
    const cliffColors = [cols.cliffC, cols.cliffB, cols.cliffA];
    if (isLand) {
      for (let edge = 0; edge < 3; edge++) {
        const p0 = hexCorner(cx, cy, HEX_SIZE, edge, HEX_Y_SCALE);
        const p1 = hexCorner(cx, cy, HEX_SIZE, edge + 1, HEX_Y_SCALE);
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.lineTo(p1.x, p1.y + depth);
        ctx.lineTo(p0.x, p0.y + depth);
        ctx.closePath();
        ctx.fillStyle = cliffColors[edge];
        ctx.fill();
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y + 5.5);
        ctx.lineTo(p1.x, p1.y + 5.5);
        ctx.strokeStyle = 'rgba(255, 240, 210, 0.22)';
        ctx.lineWidth = 1.6;
        ctx.stroke();
      }

      const foamOffset = 2.5 + Math.sin(timeSec * 2.2 + t.q * 0.9 + t.r * 1.1) * 1.7;
      for (let edge = 0; edge < 3; edge++) {
        const nd = HEX_DIRS[edge];
        const nt = state.tiles[hexKey(t.q + nd.q, t.r + nd.r)];
        if (nt && (isBackdrop || nt.vis > 0) && (nt.terrain === 'coast' || nt.terrain === 'water')) {
          const p0 = hexCorner(cx, cy + depth - 1, HEX_SIZE + foamOffset, edge, HEX_Y_SCALE);
          const p1 = hexCorner(cx, cy + depth - 1, HEX_SIZE + foamOffset, edge + 1, HEX_Y_SCALE);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.strokeStyle = 'rgba(244, 253, 255, 0.72)';
          ctx.lineWidth = 3.2;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }
    }

    this.hexPath(ctx, cx, cy, HEX_SIZE);
    ctx.fillStyle = cols.top;
    ctx.fill();

    if (isLand) {
      ctx.beginPath();
      const c2 = hexCorner(cx, cy, HEX_SIZE - 2.2, 2, HEX_Y_SCALE);
      const c3 = hexCorner(cx, cy, HEX_SIZE - 2.2, 3, HEX_Y_SCALE);
      const c4 = hexCorner(cx, cy, HEX_SIZE - 2.2, 4, HEX_Y_SCALE);
      const c5 = hexCorner(cx, cy, HEX_SIZE - 2.2, 5, HEX_Y_SCALE);
      ctx.moveTo(c2.x, c2.y);
      ctx.lineTo(c3.x, c3.y);
      ctx.lineTo(c4.x, c4.y);
      ctx.lineTo(c5.x, c5.y);
      ctx.strokeStyle = cols.hi;
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();

      ctx.beginPath();
      const c0 = hexCorner(cx, cy, HEX_SIZE - 2, 0, HEX_Y_SCALE);
      const c1 = hexCorner(cx, cy, HEX_SIZE - 2, 1, HEX_Y_SCALE);
      ctx.moveTo(c0.x, c0.y);
      ctx.lineTo(c1.x, c1.y);
      ctx.lineTo(c2.x, c2.y);
      ctx.strokeStyle = cols.shade;
      ctx.lineWidth = 2.8;
      ctx.stroke();
    } else if (t.terrain === 'coast' && t.seed > 0.35) {
      const shimmer = Math.sin(timeSec * 1.9 + t.seed * 12) * 3;
      ctx.beginPath();
      ctx.moveTo(cx - 12 + shimmer, cy);
      ctx.quadraticCurveTo(cx + shimmer, cy - 3.5, cx + 12 + shimmer, cy);
      ctx.strokeStyle = 'rgba(240, 253, 255, 0.36)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }

    this.hexPath(ctx, cx, cy, HEX_SIZE);
    ctx.strokeStyle = isLand ? 'rgba(42, 30, 23, 0.56)' : 'rgba(29, 73, 86, 0.25)';
    ctx.lineWidth = isLand ? 1.55 : 0.9;
    ctx.stroke();

    if (isLand && t.ownerId) {
      const owner = state.factions[t.ownerId];
      if (owner && owner.era >= 1) {
        this.hexPath(ctx, cx, cy, HEX_SIZE - 1);
        ctx.fillStyle = owner.color + '1a';
        ctx.fill();
      }
    }
  }

  private drawRivers(ctx: CanvasRenderingContext2D, t: Tile, timeSec: number): void {
    const top = hexToTopWorld(t);
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const edge of t.riverEdges) {
      const p0 = hexCorner(top.x, top.y, HEX_SIZE - 1.2, edge, HEX_Y_SCALE);
      const p1 = hexCorner(top.x, top.y, HEX_SIZE - 1.2, (edge + 1) % 6, HEX_Y_SCALE);
      const mx = (p0.x + p1.x) * 0.5 + (top.x - (p0.x + p1.x) * 0.5) * 0.1;
      const my = (p0.y + p1.y) * 0.5 + (top.y - (p0.y + p1.y) * 0.5) * 0.1;

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.quadraticCurveTo(mx, my, p1.x, p1.y);
      ctx.strokeStyle = '#255a6e';
      ctx.lineWidth = 9.5;
      ctx.stroke();

      ctx.strokeStyle = '#5cc7df';
      ctx.lineWidth = 6.2;
      ctx.stroke();

      ctx.setLineDash([7, 9]);
      ctx.lineDashOffset = -timeSec * 16;
      ctx.strokeStyle = 'rgba(235, 253, 255, 0.72)';
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  private drawRoad(ctx: CanvasRenderingContext2D, state: GameState, t: Tile): void {
    const top = hexToTopWorld(t);
    ctx.save();
    ctx.lineCap = 'round';
    const stone = t.roadTier >= 2;
    for (const n of getNeighbors(t.q, t.r)) {
      const nt = state.tiles[hexKey(n.q, n.r)];
      if (!nt || !nt.hasRoad || nt.vis === 0) continue;
      const nTop = hexToTopWorld(nt);
      const mx = (top.x + nTop.x) * 0.5;
      const my = (top.y + nTop.y) * 0.5;

      ctx.beginPath();
      ctx.moveTo(top.x, top.y);
      ctx.lineTo(mx, my);
      if (stone) {
        ctx.strokeStyle = INK_SOFT;
        ctx.lineWidth = 10.5;
        ctx.stroke();
        ctx.strokeStyle = '#e8dcc2';
        ctx.lineWidth = 6.8;
        ctx.stroke();
        ctx.setLineDash([4, 6]);
        ctx.strokeStyle = '#c4b18e';
        ctx.lineWidth = 2.8;
        ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = '#8b6840';
        ctx.lineWidth = 6.5;
        ctx.stroke();
        ctx.strokeStyle = '#d1b07d';
        ctx.lineWidth = 3.6;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawTerritoryBorders(ctx: CanvasRenderingContext2D, state: GameState, tiles: Tile[]): void {
    ctx.save();
    ctx.lineCap = 'round';
    for (const t of tiles) {
      if (!t.ownerId || t.vis === 0) continue;
      const f = state.factions[t.ownerId];
      if (!f) continue;
      const top = hexToTopWorld(t);
      const isNomadic = f.era === 0;
      for (let d = 0; d < 6; d++) {
        const nd = HEX_DIRS[d];
        const nt = state.tiles[hexKey(t.q + nd.q, t.r + nd.r)];
        if (nt?.ownerId === t.ownerId) continue;
        const p0 = hexCorner(top.x, top.y, HEX_SIZE - 4.2, d, HEX_Y_SCALE);
        const p1 = hexCorner(top.x, top.y, HEX_SIZE - 4.2, (d + 1) % 6, HEX_Y_SCALE);

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        if (isNomadic) {
          ctx.setLineDash([6, 6]);
          ctx.strokeStyle = INK;
          ctx.lineWidth = 4.6;
          ctx.stroke();
          ctx.strokeStyle = f.colorLight;
          ctx.lineWidth = 2.6;
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          ctx.strokeStyle = INK;
          ctx.lineWidth = 6.2;
          ctx.stroke();
          ctx.strokeStyle = f.color;
          ctx.lineWidth = 3.8;
          ctx.stroke();
        }
      }
    }
    ctx.restore();
  }

  private drawReachHighlights(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    orders: OrderView,
    timeSec: number
  ): void {
    const pulse = 0.55 + Math.sin(timeSec * 4.8) * 0.22;
    ctx.save();
    if (orders.mode === 'move') {
      for (const [key, path] of orders.routes) {
        const t = state.tiles[key];
        const top = hexToTopWorld(t);
        const now = path[path.length - 1].turn === state.turn;
        this.hexPath(ctx, top.x, top.y, HEX_SIZE - 5.5);
        ctx.fillStyle = now ? `rgba(80, 225, 251, ${0.16 + pulse * 0.18})` : 'rgba(251,228,160,0.07)';
        ctx.fill();
        ctx.lineWidth = now ? 4 : 1.5;
        ctx.strokeStyle = now ? '#175461' : 'rgba(255,249,204,0.65)';
        ctx.stroke();
        if (now) {
          ctx.lineWidth = 2.2;
          ctx.strokeStyle = '#a1ffff';
          ctx.stroke();
        }
      }
      ctx.restore();
      return;
    }
    const { attackableUnits, attackableSettlements } = orders.targets;
    for (const key of [...attackableUnits.keys(), ...attackableSettlements]) {
      const t = state.tiles[key];
      if (!t) continue;
      const top = hexToTopWorld(t);
      this.hexPath(ctx, top.x, top.y, HEX_SIZE - 4.5);
      ctx.fillStyle = `rgba(225, 68, 52, ${0.28 + pulse * 0.16})`;
      ctx.fill();
      ctx.strokeStyle = '#ff5242';
      ctx.lineWidth = 3.6;
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawPathPreview(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    unit: Unit,
    path: MarchStep[],
    time: number,
    zoom: number
  ): void {
    let prev = this.coordToTop(state, unit);
    const scale = Math.max(0.86, 1 / zoom);
    ctx.save();
    ctx.lineCap = 'round';
    const stops: { x: number; y: number; journey: number }[] = [];
    for (let i = 0; i < path.length; i++) {
      const step = path[i];
      const pos = this.coordToTop(state, step);
      const today = step.turn === state.turn;
      ctx.beginPath();
      ctx.moveTo(prev.x, prev.y);
      ctx.lineTo(pos.x, pos.y);
      ctx.lineWidth = 7 * scale;
      ctx.strokeStyle = '#1b302e';
      ctx.stroke();
      ctx.strokeStyle = today ? '#ffdb59' : '#fafff3';
      ctx.lineWidth = 3.7 * scale;
      ctx.setLineDash([7 * scale, 8 * scale]);
      ctx.lineDashOffset = -time * 28 * scale;
      ctx.stroke();
      ctx.setLineDash([]);
      if (path[i + 1]?.journey !== step.journey) stops.push({ ...pos, journey: step.journey });
      prev = pos;
    }
    this.drawHexOutline(
      ctx,
      state.tiles[hexKey(path[path.length - 1].q, path[path.length - 1].r)],
      '#ffdf62',
      3,
      HEX_SIZE - 5
    );
    for (const stop of stops) {
      const goal = stop === stops[stops.length - 1];
      ctx.save();
      ctx.translate(stop.x, stop.y);
      ctx.scale(scale, scale);
      if (goal) {
        ctx.lineWidth = 2;
        ctx.strokeStyle = INK;
        ctx.fillStyle = '#ffbc35';
        ctx.beginPath();
        ctx.moveTo(0, -10);
        ctx.lineTo(0, -33);
        ctx.lineTo(18, -28 + Math.sin(time * 4) * 2);
        ctx.lineTo(0, -21);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.arc(0, 0, goal ? 13 : 11.5, 0, Math.PI * 2);
      ctx.fillStyle = goal ? '#ffda6c' : '#164b56';
      ctx.fill();
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.strokeStyle = '#fff1c7';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = goal ? INK : '#fff9de';
      ctx.font = '900 13px "Nunito Variable", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(stop.journey), 0, 1, 20);
      ctx.restore();
    }
    ctx.restore();
  }

  private drawTerrainProps(ctx: CanvasRenderingContext2D, t: Tile, timeSec: number, busy: boolean): void {
    const { x, y } = hexToTopWorld(t);
    const s = t.seed;

    if (t.terrain === 'plains' && !t.improvement) {
      const sway = Math.sin(timeSec * 2.1 + t.q + t.r) * 1.6;
      const spots = [
        { ox: -16 + s * 6, oy: -6 },
        { ox: 12 - s * 4, oy: 7 },
        { ox: -4, oy: 12 },
      ];
      ctx.save();
      ctx.strokeStyle = t.richness < 50 ? '#8c7f3b' : '#4a7a2e';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      for (const sp of spots) {
        const bx = x + sp.ox;
        const by = y + sp.oy;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx - 3 + sway, by - 6);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + 1 + sway, by - 7.5);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + 4 + sway, by - 5.5);
        ctx.stroke();
      }
      if (s > 0.42 && t.richness >= 50) {
        ctx.fillStyle = s > 0.72 ? '#fff4b8' : '#fffdf7';
        ctx.beginPath();
        ctx.arc(x - 12, y + 6, 2.1, 0, Math.PI * 2);
        ctx.arc(x + 16, y - 5, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    } else if (t.terrain === 'forest') {
      ctx.save();
      ctx.translate(x, y);
      ctx.transform(1, 0, Math.sin(timeSec * 1.45 + s * 12) * 0.026, 1, 0, 0);
      const tree = t.forestKind ? 'tile-pine' : 'tile-oak';
      if (busy || t.improvement || t.resource || t.hasRoad) {
        drawSprite(ctx, tree, -22, 4, 36, 39);
        if (!busy || !t.resource) drawSprite(ctx, tree, 22, 6, 32, 32);
      } else {
        drawSprite(ctx, t.forestKind ? 'tile-pines' : 'tile-oaks', 0, 18, 76, 53 + s * 6);
        if (s > 0.5) drawSprite(ctx, tree, -19, 20, 29, 30);
      }
      ctx.restore();
    } else if (t.terrain === 'hills') {
      const small = busy || t.resource || t.improvement;
      drawSprite(ctx, 'tile-hills', x - (small ? 13 : 0), y + (small ? 7 : 14), small ? 48 : 71, small ? 31 : 43);
    } else if (t.terrain === 'mountain') {
      drawSprite(ctx, 'tile-mountain', x, y + 22, 85, 70 + s * 6);
    }
  }

  private drawResource(ctx: CanvasRenderingContext2D, t: Tile, timeSec: number, busy: boolean): void {
    if (!t.resource) return;
    const { x, y } = hexToTopWorld(t);
    const wave = Math.sin(timeSec * 2.6 + t.seed * 11);
    ctx.save();
    ctx.translate(x + (busy ? 25 : t.terrain === 'hills' ? 9 : 0), y + (busy ? 3 : 14));
    if (t.resource === 'relic') {
      const glow = ctx.createRadialGradient(0, -16, 2, 0, -16, 29);
      glow.addColorStop(0, '#bcffff');
      glow.addColorStop(1, 'rgba(105,239,255,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-30, -45, 60, 60);
      drawSprite(ctx, 'tech-megaliths', 0, 0, 34, 42);
      for (let i = 0; i < 3; i++) {
        const angle = timeSec * 2.1 + i * 2.1;
        ctx.fillStyle = '#fffc9e';
        ctx.beginPath();
        ctx.arc(Math.cos(angle) * 19, -19 + Math.sin(angle) * 7 + wave, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const animal = t.resource === 'mammoth' || t.resource === 'cattle';
      const mineral = t.resource === 'stone' || t.resource === 'copper';
      const w = busy ? 23 : animal ? 43 : mineral ? 35 : 37;
      if (!mineral) ctx.transform(1, 0, wave * (animal ? 0.018 : 0.055), 1 + wave * 0.024, 0, 0);
      drawSprite(ctx, `tile-${t.resource}`, 0, 0, w, w);
      if (mineral && wave > 0.65) {
        const r = (wave - 0.65) * 15;
        ctx.strokeStyle = '#fffad1';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-r - 3, -16);
        ctx.lineTo(r - 3, -16);
        ctx.moveTo(-3, -16 - r);
        ctx.lineTo(-3, -16 + r);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawImprovement(ctx: CanvasRenderingContext2D, t: Tile, timeSec: number, busy: boolean): void {
    const { x, y } = hexToTopWorld(t);
    ctx.save();
    ctx.translate(x, y);
    if (t.improvement === 'farm' || t.improvement === 'lumber') {
      drawSprite(ctx, `tile-${t.improvement}`, busy ? -18 : 0, busy ? 7 : 18, busy ? 40 : 60, 48);
    } else if (t.improvement === 'pasture') {
      ctx.strokeStyle = '#754b28';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.ellipse(0, 2, 24, 15, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#c48f56';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 6]);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (t.improvement === 'quarry') {
      ctx.fillStyle = '#d4cab6';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.roundRect(-20, -4, 40, 17, 5);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#704927';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-14, 4);
      ctx.lineTo(-14, -16);
      ctx.lineTo(4, -22);
      ctx.stroke();
      ctx.strokeStyle = '#ede0c8';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(4, -22);
      ctx.lineTo(4, -9 + Math.sin(timeSec * 2) * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawSettlement(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    t: Tile,
    s: Settlement,
    time: number,
    garrison: boolean
  ): void {
    const f = state.factions[s.ownerId];
    const { x, y } = hexToTopWorld(t);
    const wonder = s.buildings.find((id) => BUILDINGS[id].isWonder);
    const size = Math.min(72, 43 + f.era * 4 + Math.sqrt(s.pop) * 4);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = 'rgba(67,45,16,.28)';
    ctx.beginPath();
    ctx.ellipse(0, 8, size * 0.58, size * 0.22, 0, 0, 2 * Math.PI);
    ctx.fill();
    if (s.buildings.some((id) => BUILDINGS[id].defenseBonus)) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#62492e';
      ctx.stroke();
      ctx.lineWidth = 2.6;
      ctx.strokeStyle = f.era < 2 ? '#cf9e61' : '#fff2c6';
      ctx.setLineDash([6, 2]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (garrison) {
      ctx.translate(-12, -4);
      ctx.scale(0.83, 0.83);
    }
    this.drawBannerFlag(ctx, size * 0.34, -size * 0.36, f.color, Math.sin(time * 3.5 + s.q) * 2);
    if (f.era === 0 && s.pop > 1) drawSprite(ctx, 'building-camp', -17, 4, 31);
    if (f.era === 1 && s.pop > 2) drawSprite(ctx, 'building-village', 18, 6, 32);
    drawSprite(ctx, wonder ? `building-${wonder}` : settlementArt[f.era], 0, 17, size, size - 2);
    const sides = s.buildings.filter((id) => id !== wonder).slice(-2);
    sides.forEach((id, i) => {
      drawSprite(ctx, `building-${id}`, i === 0 ? 22 : -24, 14, 28, 33);
    });
    if (f.era === 0 || wonder) {
      const flicker = 1.4 * Math.sin(time * 11 + t.seed * 3) + 0.7 * Math.sin(time * 21);
      const gx = f.era === 0 ? -7 : 0;
      const gy = f.era === 0 ? 6 : 14 - size;
      const halo = ctx.createRadialGradient(gx, gy, 1, gx, gy, 13 + flicker);
      halo.addColorStop(0, '#fffac2');
      halo.addColorStop(0.3, 'rgba(255,186,36,.63)');
      halo.addColorStop(1, 'rgba(252,76,14,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(gx - 16, gy - 16, 32, 32);
    }
    ctx.restore();
  }

  private drawBannerFlag(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, wave: number): void {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y - 16);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - 16);
    ctx.quadraticCurveTo(x + 7, y - 18 + wave, x + 14, y - 13 + wave * 0.6);
    ctx.quadraticCurveTo(x + 7, y - 10 + wave, x, y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawSettlementBanner(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    t: Tile,
    s: Settlement,
    isSelected: boolean,
    hasEnemyStrike: boolean,
    isBackdrop: boolean
  ): void {
    const f = state.factions[s.ownerId];
    const { x, y } = hexToTopWorld(t);
    const by = y + 26;

    ctx.save();
    ctx.font = '800 11.5px "Nunito Variable", system-ui, sans-serif';
    const textW = ctx.measureText(s.name).width;
    const pillW = Math.max(66, textW + 36);
    const pillH = 20;

    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(x - pillW * 0.5, by - pillH * 0.5 + 2.5, pillW, pillH, 11);
    ctx.fill();

    ctx.fillStyle = isSelected ? '#fff5cc' : '#faf0da';
    ctx.strokeStyle = isSelected ? '#f59f00' : hasEnemyStrike ? '#e03e36' : INK;
    ctx.lineWidth = isSelected || hasEnemyStrike ? 2.6 : 2;
    ctx.beginPath();
    ctx.roundRect(x - pillW * 0.5, by - pillH * 0.5, pillW, pillH, 11);
    ctx.fill();
    ctx.stroke();

    const mx = x - pillW * 0.5 + 11.5;
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(mx, by, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const growPct = Math.min(1, s.foodStored / Math.max(1, s.foodNeeded));
    if (growPct > 0.02) {
      ctx.strokeStyle = '#a9f59d';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(mx, by, 7.6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * growPct);
      ctx.stroke();
    }

    ctx.fillStyle = '#fffdf8';
    ctx.font = '900 11px "Nunito Variable", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(s.pop), mx, by + 0.5);

    ctx.fillStyle = INK;
    ctx.font = '800 11.5px "Nunito Variable", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(s.name, mx + 14, by + 0.5);

    if (s.isCapital) {
      ctx.fillStyle = '#f7be38';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(mx, by - 10, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    if (s.hp < s.maxHp) {
      const bw = pillW - 14;
      const pct = Math.max(0, s.hp / s.maxHp);
      ctx.fillStyle = INK;
      ctx.fillRect(x - bw * 0.5, by + pillH * 0.5 + 2, bw, 4.5);
      ctx.fillStyle = pct > 0.45 ? '#51cf66' : '#ff5947';
      ctx.fillRect(x - bw * 0.5 + 1, by + pillH * 0.5 + 3, (bw - 2) * pct, 2.5);
    } else if (!isBackdrop && s.ownerId === 'player' && s.producing) {
      const bw = pillW - 18;
      const pct = Math.min(1, s.producing.progress / Math.max(1, s.producing.cost));
      ctx.fillStyle = INK;
      ctx.fillRect(x - bw * 0.5, by + pillH * 0.5 + 2, bw, 4);
      ctx.fillStyle =
        s.producing.kind === 'building' && BUILDINGS[s.producing.id as keyof typeof BUILDINGS].isWonder
          ? '#ffd43b'
          : '#f09c38';
      ctx.fillRect(x - bw * 0.5 + 1, by + pillH * 0.5 + 3, (bw - 2) * pct, 2);
    }
    ctx.restore();
  }

  private drawTradeCaravans(ctx: CanvasRenderingContext2D, state: GameState, timeSec: number): void {
    for (const tr of state.tradeRoutes) {
      if (tr.path.length < 2) continue;
      const cycle = (timeSec * 0.14 + tr.progressOffset) % 2;
      const u = cycle <= 1 ? cycle : 2 - cycle;
      const scaled = u * (tr.path.length - 1);
      const idx = Math.min(tr.path.length - 2, Math.floor(scaled));
      const frac = scaled - idx;
      const a = this.coordToTop(state, tr.path[idx]);
      const b = this.coordToTop(state, tr.path[idx + 1]);
      const tA = state.tiles[hexKey(tr.path[idx].q, tr.path[idx].r)];
      if (tA && tA.vis !== 2) continue;
      const x = a.x + (b.x - a.x) * frac;
      const y = a.y + (b.y - a.y) * frac + Math.abs(Math.sin(timeSec * 12)) * -1.4;

      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = 'rgba(42,30,23,0.28)';
      ctx.beginPath();
      ctx.ellipse(0, 4, 9, 3.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff6df';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, -1, 6.2, Math.PI, 0);
      ctx.lineTo(6.2, 2.5);
      ctx.lineTo(-6.2, 2.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#8b572a';
      ctx.fillRect(-7, 1.5, 14, 2.5);
      ctx.fillStyle = '#ffd43b';
      ctx.beginPath();
      ctx.arc(0, -5, 1.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  private drawUnit(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    u: Unit,
    vis: UnitVisual,
    isSelected: boolean,
    timeSec: number,
    isBackdrop: boolean
  ): void {
    const f = state.factions[u.ownerId];
    const ready = !isBackdrop && u.ownerId === 'player' && u.moves > 0 && !u.fortified && !u.marchTo && !u.autoExplore;
    const idleBounce = ready
      ? Math.abs(Math.sin(timeSec * 3.8 + vis.bobPhase)) * 3.6
      : Math.sin(timeSec * 1.8 + vis.bobPhase) * 0.7;
    const garrison = state.settlements.some((s) => s.q === u.q && s.r === u.r);
    const underBanner = state.settlements.some((s) => s.q === u.q && s.r === u.r - 1);
    const ux = vis.x + vis.lungeX + (garrison ? 13 : 0);
    const groundY = vis.y + vis.lungeY + (underBanner ? 17 : 11);
    const uy = groundY - vis.hopZ - idleBounce;
    const height = (isSelected ? 47 : 43) - (underBanner ? 5 : 0);
    const width = u.type === 'wild_mammoth' ? 55 : 44;

    ctx.save();
    ctx.fillStyle = 'rgba(30, 20, 14, 0.34)';
    ctx.beginPath();
    ctx.ellipse(ux, groundY + 2, 17 - vis.hopZ * 0.18, 7.5 - vis.hopZ * 0.08, 0, 0, Math.PI * 2);
    ctx.fill();

    const spent = !isBackdrop && u.ownerId === 'player' && u.moves <= 0 && !ready;

    ctx.beginPath();
    ctx.ellipse(ux, groundY, 17, 7.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = isSelected ? '#ffe066' : ready ? f.colorLight : spent ? '#8d7f6e' : f.color;
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = isSelected ? 2.6 : 1.9;
    ctx.stroke();

    if (ready && !isSelected) {
      const rp = 16 + Math.sin(timeSec * 5 + vis.bobPhase) * 3;
      ctx.strokeStyle = 'rgba(255, 240, 158, 0.78)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(ux, groundY, rp, rp * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.save();
    ctx.translate(ux, uy + 2);
    ctx.scale(vis.scaleX * u.facing, vis.scaleY);
    if (spent && !isSelected) ctx.globalAlpha = 0.88;
    drawSprite(ctx, `figure-${u.type}`, 0, 0, width, height);
    ctx.restore();

    if (vis.hitFlash > 0) {
      const k = Math.min(1, vis.hitFlash / 0.24);
      const rOut = 12 + (1 - k) * 18;
      const rIn = rOut * 0.42;
      ctx.save();
      ctx.translate(ux, uy - 12);
      ctx.rotate(k * 0.6);
      ctx.globalAlpha = k * 0.92;
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const ang = (Math.PI * 2 * i) / 12;
        const rad = i % 2 === 0 ? rOut : rIn;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fillStyle = '#fff9d6';
      ctx.fill();
      ctx.strokeStyle = '#ff922b';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.restore();
    }

    if (u.fortified) {
      ctx.fillStyle = '#dce8f5';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ux + 12, uy - 24);
      ctx.lineTo(ux + 19, uy - 22);
      ctx.lineTo(ux + 18, uy - 14);
      ctx.lineTo(ux + 12, uy - 10.5);
      ctx.lineTo(ux + 6, uy - 14);
      ctx.lineTo(ux + 5, uy - 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    if (u.charges > 0 && u.type === 'artisan') {
      for (let i = 0; i < u.charges; i++) {
        ctx.fillStyle = '#ffe066';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(ux - 18, uy - 24 + i * 7.2, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (u.level > 1) {
      ctx.fillStyle = '#ffd43b';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1;
      for (let i = 0; i < u.level - 1; i++) {
        const sx = ux - (u.level - 2) * 4.2 + i * 8.4;
        ctx.beginPath();
        ctx.arc(sx, underBanner ? uy - height + 2 : uy - height - 8, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (!isBackdrop && (u.hp < u.maxHp || u.ownerId !== 'player' || isSelected)) {
      const bw = 28;
      const pct = Math.max(0, u.hp / u.maxHp);
      const barY = underBanner ? uy - height - 2 : uy - height - 4;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.roundRect(ux - bw * 0.5, barY, bw, 5.6, 2.8);
      ctx.fill();
      ctx.fillStyle =
        u.ownerId === 'player'
          ? pct > 0.45
            ? '#57d46c'
            : '#ff922b'
          : u.ownerId === 'wild'
          ? '#e8524a'
          : f.colorLight;
      ctx.beginPath();
      ctx.roundRect(ux - bw * 0.5 + 1.2, barY + 1.2, Math.max(0, (bw - 2.4) * pct), 3.2, 1.6);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawTileYields(
    ctx: CanvasRenderingContext2D,
    state: GameState,
    tiles: Tile[],
    settlementByKey: Map<string, Settlement>,
    occupied: Set<string>,
    worked: Set<string>,
    zoom: number
  ): void {
    const player = state.factions.player;
    const scale = Math.min(1.22, Math.max(0.88, 0.96 / Math.sqrt(zoom)));
    const pillH = 12.6;
    const gap = 2.2;

    ctx.save();
    ctx.font = '900 9.2px "Nunito Variable", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (const t of tiles) {
      if (t.vis === 0 || settlementByKey.has(t.key)) continue;
      const y = getTileYields(t, player);
      const entries: { kind: 0 | 1 | 2 | 3; val: number }[] = [];
      if (y.food > 0) entries.push({ kind: 0, val: y.food });
      if (y.prod > 0) entries.push({ kind: 1, val: y.prod });
      if (y.lore > 0) entries.push({ kind: 2, val: y.lore });
      if (y.gold > 0) entries.push({ kind: 3, val: y.gold });
      if (entries.length === 0) continue;

      const top = hexToTopWorld(t);
      const hasUnit = occupied.has(t.key);
      const underBanner = hasUnit && settlementByKey.has(hexKey(t.q, t.r - 1));
      const isWorked = worked.has(t.key);

      const anchorY = top.y + (underBanner ? 28.5 : hasUnit ? 26.5 : 24);
      const widths = entries.map((e) => (e.val >= 10 ? 23.5 : 19.6));
      const totalW = widths.reduce((sum, w) => sum + w, 0) + gap * (entries.length - 1);

      ctx.save();
      ctx.globalAlpha = t.vis === 1 ? 0.72 : 0.96;
      ctx.translate(top.x, anchorY);
      ctx.scale(scale, scale);

      if (isWorked) {
        ctx.fillStyle = 'rgba(255, 232, 138, 0.34)';
        ctx.beginPath();
        ctx.roundRect(-totalW * 0.5 - 2.4, -pillH * 0.5 - 2.1, totalW + 4.8, pillH + 4.2, 8.5);
        ctx.fill();
      }

      let cursorX = -totalW * 0.5;
      for (let i = 0; i < entries.length; i++) {
        const { kind, val } = entries[i];
        const w = widths[i];
        const rich = val >= 4;

        ctx.fillStyle = kind === 0 ? '#1f5e2e' : kind === 1 ? '#7d4010' : kind === 2 ? '#1a4d7d' : '#755008';
        ctx.strokeStyle = rich ? '#ffe066' : isWorked ? '#f2c95c' : INK;
        ctx.lineWidth = rich ? 1.55 : 1.3;
        ctx.beginPath();
        ctx.roundRect(cursorX, -pillH * 0.5, w, pillH, pillH * 0.5);
        ctx.fill();
        ctx.stroke();

        const ix = cursorX + 6.1;
        this.drawYieldGlyph(ctx, kind, ix, 0);

        ctx.fillStyle = '#fffdf5';
        ctx.fillText(String(val), cursorX + w - (val >= 10 ? 7.4 : 6.1), 0.55);

        cursorX += w + gap;
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private drawYieldGlyph(ctx: CanvasRenderingContext2D, kind: 0 | 1 | 2 | 3, x: number, y: number): void {
    ctx.save();
    ctx.translate(x, y);
    if (kind === 0) {
      ctx.fillStyle = '#7ef068';
      ctx.beginPath();
      ctx.moveTo(-2.8, 2.6);
      ctx.quadraticCurveTo(-3.2, -2.6, 2.9, -2.9);
      ctx.quadraticCurveTo(3.1, 2.8, -2.8, 2.6);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#1f5e2e';
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      ctx.moveTo(-2.4, 2.3);
      ctx.quadraticCurveTo(0, 0.2, 1.8, -1.8);
      ctx.stroke();
      ctx.fillStyle = '#cfffb8';
      ctx.beginPath();
      ctx.arc(-0.6, -0.9, 0.85, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 1) {
      ctx.strokeStyle = '#ffdca2';
      ctx.lineWidth = 1.45;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-2.3, 3.1);
      ctx.lineTo(0.8, -1.1);
      ctx.stroke();
      ctx.fillStyle = '#ffb84d';
      ctx.save();
      ctx.translate(0.9, -1.2);
      ctx.rotate(0.58);
      ctx.fillRect(-3, -1.55, 6, 3.1);
      ctx.restore();
    } else if (kind === 2) {
      ctx.fillStyle = '#76d8ff';
      ctx.beginPath();
      ctx.moveTo(0, -3.9);
      ctx.quadraticCurveTo(0.4, -0.6, 3.6, 0);
      ctx.quadraticCurveTo(0.4, 0.6, 0, 3.9);
      ctx.quadraticCurveTo(-0.4, 0.6, -3.6, 0);
      ctx.quadraticCurveTo(-0.4, -0.6, 0, -3.9);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f0fbff';
      ctx.beginPath();
      ctx.arc(0, 0, 0.95, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#ffd84d';
      ctx.beginPath();
      ctx.arc(0, 0, 3.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff5b8';
      ctx.beginPath();
      ctx.arc(-0.8, -0.8, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private ensureFogPattern(ctx: CanvasRenderingContext2D): CanvasPattern | null {
    if (!this.fog && this.parchment?.naturalWidth) {
      const patCanvas = document.createElement('canvas');
      patCanvas.width = 225;
      patCanvas.height = 225;
      const pCtx = patCanvas.getContext('2d');
      if (pCtx) {
        pCtx.drawImage(this.parchment, 0, 0, 225, 225);
        this.fog = ctx.createPattern(patCanvas, 'repeat');
      } else {
        this.fog = ctx.createPattern(this.parchment, 'repeat');
      }
    }
    return this.fog;
  }

  private drawFogBoundary(ctx: CanvasRenderingContext2D, state: GameState, tiles: Tile[]): void {
    const fogFill = this.ensureFogPattern(ctx) ?? '#e2d1ae';
    ctx.save();

    // 1. Re-mask uncharted tiles above terrain so southern cliff overhangs and tall mountain/tree tips never leak into fog
    ctx.beginPath();
    let hasFogTile = false;
    for (const tile of tiles) {
      if (tile.vis !== 0) continue;
      hasFogTile = true;
      const { x, y } = hexToWorld(tile.q, tile.r);
      for (let i = 0; i < 6; i++) {
        const p = hexCorner(x, y + 6, HEX_SIZE + 3.5, i, HEX_Y_SCALE);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
    }
    if (hasFogTile) {
      ctx.fillStyle = fogFill;
      ctx.fill();
    }

    // 2. Soft illustrated cloud puffs along the frontier between explored land/sea and fog or map rim
    const puffOffsets = [0.22, 0.5, 0.78];
    for (const tile of tiles) {
      if (tile.vis === 0) continue;
      const top = hexToTopWorld(tile);
      for (let d = 0; d < 6; d++) {
        const nd = HEX_DIRS[d];
        const nt = state.tiles[hexKey(tile.q + nd.q, tile.r + nd.r)];
        if (nt && nt.vis > 0) continue;

        const p0 = hexCorner(top.x, top.y, HEX_SIZE + 1, d, HEX_Y_SCALE);
        const p1 = hexCorner(top.x, top.y, HEX_SIZE + 1, (d + 1) % 6, HEX_Y_SCALE);
        const mx = (p0.x + p1.x) * 0.5;
        const my = (p0.y + p1.y) * 0.5;
        const outLen = Math.hypot(mx - top.x, my - top.y) || 1;
        const ox = (mx - top.x) / outLen;
        const oy = (my - top.y) / outLen;

        for (let pi = 0; pi < puffOffsets.length; pi++) {
          const u = puffOffsets[pi];
          const seed = Math.abs(Math.sin(tile.q * 12.7 + tile.r * 31.3 + d * 7.1 + pi * 5.3));
          const px = p0.x + (p1.x - p0.x) * u + ox * (5 + seed * 4);
          const py = p0.y + (p1.y - p0.y) * u + oy * (5 + seed * 4);
          const rx = 14 + seed * 7;
          const ry = rx * HEX_Y_SCALE;

          ctx.fillStyle = 'rgba(226, 209, 174, 0.88)';
          ctx.beginPath();
          ctx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = 'rgba(244, 234, 210, 0.56)';
          ctx.beginPath();
          ctx.ellipse(px - 2, py - 2, rx * 0.68, ry * 0.68, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  private drawCombatPreviewPill(ctx: CanvasRenderingContext2D, tile: Tile, prev: CombatPreview): void {
    const p = hexToTopWorld(tile);
    const label = prev.willKill
      ? `-${prev.defenderDamage} ★`
      : prev.attackerDamage > 0
      ? `-${prev.defenderDamage} / -${prev.attackerDamage}`
      : `-${prev.defenderDamage}`;
    ctx.save();
    ctx.font = '900 12px "Nunito Variable", system-ui, sans-serif';
    const w = ctx.measureText(label).width + 20;
    const bx = p.x - w * 0.5;
    const by = p.y - 73;
    ctx.fillStyle = prev.willKill ? '#d9483b' : '#2a1e17';
    ctx.strokeStyle = '#fff5d6';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, w, 24, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fffaf0';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, p.x, by + 12.5);
    ctx.restore();
  }

  private drawProjectiles(ctx: CanvasRenderingContext2D): void {
    for (const pr of this.projectiles) {
      const t = pr.t;
      const x = pr.fromX + (pr.toX - pr.fromX) * t;
      const y = pr.fromY + (pr.toY - pr.fromY) * t - Math.sin(t * Math.PI) * pr.arcHeight;
      const ptPrev = Math.max(0, t - 0.08);
      const px = pr.fromX + (pr.toX - pr.fromX) * ptPrev;
      const py = pr.fromY + (pr.toY - pr.fromY) * ptPrev - Math.sin(ptPrev * Math.PI) * pr.arcHeight;
      const ang = Math.atan2(y - py, x - px);

      ctx.save();
      ctx.strokeStyle = 'rgba(255, 248, 224, 0.72)';
      ctx.lineWidth = pr.kind === 'boulder' ? 5 : 2.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(x, y);
      ctx.stroke();

      ctx.translate(x, y);
      ctx.rotate(ang);
      if (pr.kind === 'boulder') {
        ctx.fillStyle = '#adb5bd';
        ctx.strokeStyle = INK;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ff922b';
        ctx.beginPath();
        ctx.arc(-5, 0, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = INK;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-9, 0);
        ctx.lineTo(8, 0);
        ctx.stroke();
        ctx.fillStyle = '#fff5cc';
        ctx.beginPath();
        ctx.moveTo(11, 0);
        ctx.lineTo(5, -3.5);
        ctx.lineTo(5, 3.5);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D): void {
    for (const pt of this.particles) {
      const k = pt.life / pt.maxLife;
      const size = pt.size + (pt.endSize - pt.size) * k;
      ctx.save();
      ctx.globalAlpha = pt.alpha * (1 - k);
      ctx.translate(pt.x, pt.y);
      ctx.rotate(pt.rot);
      if (pt.kind === 'ring') {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = Math.max(1.5, 6 * (1 - k));
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * HEX_Y_SCALE, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (pt.kind === 'confetti' || pt.kind === 'leaf') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, size, size * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        if (pt.stroke) {
          ctx.strokeStyle = pt.stroke;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      } else if (pt.kind === 'star') {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.moveTo(0, -size * 1.4);
        ctx.lineTo(size * 0.45, -size * 0.45);
        ctx.lineTo(size * 1.4, 0);
        ctx.lineTo(size * 0.45, size * 0.45);
        ctx.lineTo(0, size * 1.4);
        ctx.lineTo(-size * 0.45, size * 0.45);
        ctx.lineTo(-size * 1.4, 0);
        ctx.lineTo(-size * 0.45, -size * 0.45);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(0.5, size), 0, Math.PI * 2);
        ctx.fill();
        if (pt.stroke && pt.kind !== 'smoke') {
          ctx.strokeStyle = pt.stroke;
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }

  private drawFloaters(ctx: CanvasRenderingContext2D): void {
    for (const fl of this.floaters) {
      const k = fl.life / fl.maxLife;
      const pop = k < 0.16 ? 0.65 + (k / 0.16) * 0.52 : 1.05;
      ctx.save();
      ctx.globalAlpha = k > 0.68 ? (1 - k) / 0.32 : 1;
      ctx.translate(fl.x, fl.y);
      ctx.scale(fl.scale * pop, fl.scale * pop);
      ctx.font = '900 13.5px "Nunito Variable", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.lineJoin = 'round';
      ctx.strokeText(fl.text, 0, 0);
      ctx.fillStyle = fl.color;
      ctx.fillText(fl.text, 0, 0);
      ctx.restore();
    }
  }
}

export function createInitialCamera(state: GameState): CameraState {
  const home = state.settlements.find((s) => s.ownerId === 'player') ?? state.units.find((u) => u.ownerId === 'player');
  const selection = state.selectedHexKey && state.tiles[state.selectedHexKey];
  const center = selection && state.lastSavedAt ? selection : home;
  const focus = center ? hexToWorld(center.q, center.r) : { x: 420, y: 260 };
  const viewW = typeof window !== 'undefined' ? window.innerWidth : 1280;
  const viewH = typeof window !== 'undefined' ? window.innerHeight : 720;
  const zoom = Math.min(1.58, Math.max(1, Math.min(viewW / 755, viewH / 515)));
  return {
    x: focus.x,
    y: focus.y,
    zoom,
    targetX: focus.x,
    targetY: focus.y,
    targetZoom: zoom,
    vx: 0,
    vy: 0,
    shake: 0,
    flashColor: '#fff0b3',
    flashAlpha: 0,
  };
}

export function getUnitDisplayInfo(type: Unit['type']): { strength: number; ranged?: number } {
  const d = UNITS[type];
  return { strength: d.strength, ranged: d.ranged };
}

export function getFactionDisplayColor(state: GameState, fid: FactionId): string {
  return state.factions[fid]?.color ?? '#999';
}
