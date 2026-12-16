'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  Crosshair,
  Eye,
  Footprints,
  Hammer,
  Heart,
  LocateFixed,
  MapPin,
  Shield,
  Sparkles,
  Star,
  Swords,
  X,
} from 'lucide-react';
import { artUrl } from '@/lib/game/art';
import { LOCALES } from '@/lib/game/i18n';
import type { GameState, Language, TerrainType, Unit } from '@/lib/game/types';
import { buildUnitInspectSummary, type UnitAnimProfile } from '@/lib/game/unitInspect';

interface UnitInspectModalProps {
  state: GameState;
  unit: Unit;
  lang: Language;
  onCenterOnUnit: (unitId: string) => void;
  onOpenEncyclopedia?: (entryId: string) => void;
  onPlayFlourishSfx?: () => void;
  onClose: () => void;
}

interface StageParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  life: number;
  maxLife: number;
  color: string;
  kind: 'mote' | 'spark' | 'dust';
}

interface BiomePalette {
  skyTop: string;
  skyMid: string;
  skyLow: string;
  hillFar: string;
  hillNear: string;
  groundTop: string;
  groundRim: string;
  moteColor: string;
  grassColor: string;
}

const BIOME_PALETTES: Record<TerrainType, BiomePalette> = {
  plains: {
    skyTop: '#d7ebfa',
    skyMid: '#f6eccf',
    skyLow: '#f6dfb2',
    hillFar: '#9fb886',
    hillNear: '#799c5e',
    groundTop: '#8bb05c',
    groundRim: '#5c773d',
    moteColor: '#fff5b8',
    grassColor: '#4c7032',
  },
  forest: {
    skyTop: '#9fc7b5',
    skyMid: '#d9ebd3',
    skyLow: '#c5dbb0',
    hillFar: '#4c7758',
    hillNear: '#325a41',
    groundTop: '#567c46',
    groundRim: '#324d2b',
    moteColor: '#e7f8a9',
    grassColor: '#254328',
  },
  hills: {
    skyTop: '#cbe0f2',
    skyMid: '#f4dfb8',
    skyLow: '#e8c48b',
    hillFar: '#a8875f',
    hillNear: '#8b6a44',
    groundTop: '#a68755',
    groundRim: '#6d5232',
    moteColor: '#ffe7ad',
    grassColor: '#6d5b34',
  },
  mountain: {
    skyTop: '#adc6df',
    skyMid: '#dce6ef',
    skyLow: '#d7c8b6',
    hillFar: '#798594',
    hillNear: '#5e6876',
    groundTop: '#8f897e',
    groundRim: '#58534d',
    moteColor: '#ffffff',
    grassColor: '#5c5852',
  },
  coast: {
    skyTop: '#b7dff8',
    skyMid: '#e8f3ef',
    skyLow: '#f6e4bc',
    hillFar: '#7ca7b6',
    hillNear: '#598fa5',
    groundTop: '#d7bc83',
    groundRim: '#9b7f4c',
    moteColor: '#fff9d8',
    grassColor: '#7a8a52',
  },
  water: {
    skyTop: '#9dc9eb',
    skyMid: '#d5ecf5',
    skyLow: '#b8dce8',
    hillFar: '#598da8',
    hillNear: '#3d7191',
    groundTop: '#4e85a3',
    groundRim: '#2e5770',
    moteColor: '#e8f9ff',
    grassColor: '#376780',
  },
};

function drawStarGlint(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  alpha: number,
  color: string
) {
  if (alpha <= 0.02 || radius <= 0.5) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : radius * 0.3;
    const a = (i * Math.PI) / 4;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

interface DioramaStageProps {
  unitType: Unit['type'];
  terrain: TerrainType;
  hasRiver: boolean;
  hasSettlement: boolean;
  tribeAccent: string;
  animProfile: UnitAnimProfile;
  ariaLabel: string;
  tapHint: string;
  flourishTrigger: number;
  onTriggerFlourish: () => void;
}

function UnitDioramaStage({
  unitType,
  terrain,
  hasRiver,
  hasSettlement,
  tribeAccent,
  animProfile,
  ariaLabel,
  tapHint,
  flourishTrigger,
  onTriggerFlourish,
}: DioramaStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const spriteRef = useRef<HTMLImageElement | null>(null);
  const flourishStateRef = useRef<{ startedAt: number; kind: 'flourish' | 'glance' }>({
    startedAt: -10,
    kind: 'glance',
  });
  const burstQueueRef = useRef<number>(0);

  // Queue interactive flourish when user clicks/taps the stage
  useEffect(() => {
    if (flourishTrigger > 0) {
      flourishStateRef.current = { startedAt: performance.now() / 1000, kind: 'flourish' };
      burstQueueRef.current += 1;
    }
  }, [flourishTrigger]);

  // Preload crisp full-body unit figurine (with bust fallback if needed)
  useEffect(() => {
    let active = true;
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      if (active) spriteRef.current = img;
    };
    img.onerror = () => {
      if (!active) return;
      const fallback = new Image();
      fallback.onload = () => {
        if (active) spriteRef.current = fallback;
      };
      fallback.src = artUrl(`unit-${unitType}`);
    };
    img.src = artUrl(`figure-${unitType}`);
    return () => {
      active = false;
    };
  }, [unitType]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const palette = BIOME_PALETTES[terrain] ?? BIOME_PALETTES.plains;
    const particles: StageParticle[] = Array.from({ length: 14 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41) % 85) / 100,
      vx: (0.012 + (i % 4) * 0.006) * (i % 2 === 0 ? 1 : -0.6),
      vy: -0.008 - (i % 3) * 0.005,
      size: 1.5 + (i % 3) * 0.9,
      alpha: 0.35 + (i % 4) * 0.14,
      life: (i * 0.7) % 4,
      maxLife: 4,
      color: palette.moteColor,
      kind: 'mote',
    }));

    let rafId = 0;
    let cssW = 240;
    let cssH = 210;
    let lastTime = performance.now() / 1000;
    let nextAutoActionAt = lastTime + 1.35;
    let autoStep = 0;

    const syncSize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;
      cssW = rect.width;
      cssH = rect.height;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    syncSize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncSize) : null;
    ro?.observe(canvas);

    const spawnBurst = (cx: number, cy: number, kind: 'flourish' | 'glance') => {
      const count = kind === 'flourish' ? 11 : 5;
      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = kind === 'flourish' ? 28 + Math.random() * 44 : 14 + Math.random() * 20;
        const isSpark = i % 2 === 0;
        particles.push({
          x: cx + (Math.random() - 0.5) * 18,
          y: isSpark ? cy - 26 - Math.random() * 40 : cy + 4,
          vx: Math.cos(angle) * speed,
          vy: isSpark ? -20 - Math.random() * 35 : -10 - Math.random() * 18,
          size: isSpark ? 2.4 + Math.random() * 2.4 : 3.2 + Math.random() * 3.5,
          alpha: 0.92,
          life: 0,
          maxLife: isSpark ? 0.65 + Math.random() * 0.35 : 0.55 + Math.random() * 0.25,
          color: isSpark ? '#ffe47a' : '#f1dec0',
          kind: isSpark ? 'spark' : 'dust',
        });
      }
    };

    const drawFrame = (nowMs: number) => {
      const t = nowMs / 1000;
      const dt = Math.min(0.05, Math.max(0.001, t - lastTime));
      lastTime = t;

      const w = cssW;
      const h = cssH;
      const cx = w * 0.5;
      const groundY = h * 0.72;

      // Trigger periodic lively idle motions (look toward player / signature gesture)
      if (!reducedMotion && t >= nextAutoActionAt) {
        const nextKind: 'flourish' | 'glance' = autoStep % 2 === 0 ? 'glance' : 'flourish';
        autoStep += 1;
        flourishStateRef.current = { startedAt: t, kind: nextKind };
        spawnBurst(cx, groundY, nextKind);
        nextAutoActionAt = t + (nextKind === 'glance' ? 2.8 : 3.5);
      }

      if (burstQueueRef.current > 0) {
        burstQueueRef.current = 0;
        spawnBurst(cx, groundY, 'flourish');
      }

      // 1. Painted Sky Backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
      skyGrad.addColorStop(0, palette.skyTop);
      skyGrad.addColorStop(0.56, palette.skyMid);
      skyGrad.addColorStop(1, palette.skyLow);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, h);

      // Soft warm sun glow behind unit
      const sunGrad = ctx.createRadialGradient(cx, h * 0.36, 8, cx, h * 0.38, Math.max(w, h) * 0.55);
      sunGrad.addColorStop(0, 'rgba(255, 249, 214, 0.78)');
      sunGrad.addColorStop(0.45, 'rgba(255, 232, 168, 0.22)');
      sunGrad.addColorStop(1, 'rgba(255, 232, 168, 0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, w, h);

      // Subtle drifting clouds
      const drift = reducedMotion ? 0 : Math.sin(t * 0.25) * 9;
      ctx.fillStyle = 'rgba(255, 252, 240, 0.45)';
      ctx.beginPath();
      ctx.ellipse(w * 0.24 + drift, h * 0.21, 34, 10, 0, 0, Math.PI * 2);
      ctx.ellipse(w * 0.78 - drift * 0.7, h * 0.17, 28, 8.5, 0, 0, Math.PI * 2);
      ctx.fill();

      // 2. Layered Midground Hills / Mountains / Forest Silhouettes
      ctx.fillStyle = palette.hillFar;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.62);
      if (terrain === 'mountain') {
        ctx.lineTo(w * 0.22, h * 0.34);
        ctx.lineTo(w * 0.46, h * 0.56);
        ctx.lineTo(w * 0.73, h * 0.28);
        ctx.lineTo(w, h * 0.55);
      } else {
        ctx.quadraticCurveTo(w * 0.28, h * 0.48, w * 0.54, h * 0.58);
        ctx.quadraticCurveTo(w * 0.8, h * 0.64, w, h * 0.52);
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = palette.hillNear;
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(0, h * 0.71);
      ctx.quadraticCurveTo(w * 0.35, h * 0.61, w * 0.66, h * 0.69);
      ctx.quadraticCurveTo(w * 0.86, h * 0.73, w, h * 0.65);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // Forest background tree canopies
      if (terrain === 'forest') {
        ctx.fillStyle = '#284a33';
        const trees = [
          [w * 0.14, h * 0.64, 24],
          [w * 0.25, h * 0.66, 19],
          [w * 0.8, h * 0.63, 25],
          [w * 0.9, h * 0.67, 18],
        ];
        for (const [tx, ty, tr] of trees) {
          const sway = reducedMotion ? 0 : Math.sin(t * 1.4 + tx * 0.05) * 1.6;
          ctx.beginPath();
          ctx.arc(tx + sway, ty - tr * 0.55, tr, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Optional river shimmer ribbon
      if (hasRiver || terrain === 'coast') {
        ctx.save();
        ctx.fillStyle = 'rgba(72, 152, 196, 0.55)';
        ctx.beginPath();
        ctx.moveTo(0, h * 0.75);
        ctx.quadraticCurveTo(w * 0.45, h * 0.7, w, h * 0.76);
        ctx.lineTo(w, h * 0.83);
        ctx.quadraticCurveTo(w * 0.45, h * 0.78, 0, h * 0.82);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // Optional subtle distant settlement tent/banner silhouette
      if (hasSettlement) {
        ctx.save();
        ctx.fillStyle = 'rgba(72, 48, 28, 0.34)';
        ctx.beginPath();
        ctx.moveTo(w * 0.11, h * 0.67);
        ctx.lineTo(w * 0.18, h * 0.56);
        ctx.lineTo(w * 0.25, h * 0.67);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 3. Heroes III–style Raised Terrain Pedestal Mound
      ctx.fillStyle = palette.groundRim;
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 12, w * 0.42, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      const groundGrad = ctx.createRadialGradient(cx, groundY - 4, 8, cx, groundY + 6, w * 0.42);
      groundGrad.addColorStop(0, palette.groundTop);
      groundGrad.addColorStop(1, palette.groundRim);
      ctx.fillStyle = groundGrad;
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 4, w * 0.41, 20, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle faction brass/emblem ring on the pedestal
      const actionElapsed = t - flourishStateRef.current.startedAt;
      const actionDuration = flourishStateRef.current.kind === 'flourish' ? 0.92 : 1.05;
      const inAction = !reducedMotion && actionElapsed >= 0 && actionElapsed < actionDuration;
      const p = inAction ? actionElapsed / actionDuration : 0;

      ctx.save();
      ctx.strokeStyle = tribeAccent;
      ctx.lineWidth = 2.2;
      ctx.globalAlpha = inAction ? 0.55 + Math.sin(p * Math.PI) * 0.35 : 0.48;
      ctx.beginPath();
      ctx.ellipse(cx, groundY + 3, w * 0.27, 11.5, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Expanding tap ripple ring during interactive flourish
      if (inAction && flourishStateRef.current.kind === 'flourish') {
        ctx.strokeStyle = '#ffe58c';
        ctx.lineWidth = 2;
        ctx.globalAlpha = (1 - p) * 0.72;
        ctx.beginPath();
        ctx.ellipse(cx, groundY + 3, w * (0.24 + p * 0.18), 10 + p * 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();

      // 4. Compute Expressive Character Idle + Gaze-at-Player + Class Flourish Transform
      let offsetX = 0;
      let offsetY = 0;
      let scaleX = 1;
      let scaleY = 1;
      let rot = 0;
      let glintAlpha = 0;

      if (!reducedMotion) {
        // Base organic breathing & subtle sway
        const breath = Math.sin(t * 2.6);
        const sway = Math.sin(t * 1.35);
        scaleY = 1 + breath * 0.024;
        scaleX = 1 - breath * 0.015;
        offsetX = sway * 2.2;
        rot = sway * 0.022;

        if (inAction) {
          if (flourishStateRef.current.kind === 'glance') {
            // Turns toward player, perks up with a friendly/alert hop & subtle lean-in
            const hop = Math.sin(p * Math.PI);
            const lookCurve = Math.sin(p * Math.PI * 2);
            const swivel = p < 0.18
              ? 1 - (p / 0.18) * 0.24
              : p < 0.78
              ? 0.76 + Math.sin(((p - 0.18) / 0.6) * Math.PI) * 0.32
              : 0.76 + ((p - 0.78) / 0.22) * 0.24;
            scaleX *= swivel * (p > 0.22 && p < 0.76 ? -1 : 1);
            scaleY *= 1 + hop * 0.045;
            offsetY -= hop * 7.5;
            rot += lookCurve * 0.055;
            glintAlpha = Math.sin(p * Math.PI) * 0.9;
          } else {
            // Class-specific interactive flourish!
            const sinP = Math.sin(p * Math.PI);
            switch (animProfile) {
              case 'warrior': {
                // Crouch gather -> heroic forward weapon lunge & salute hop
                if (p < 0.25) {
                  const q = p / 0.25;
                  scaleY *= 1 - q * 0.09;
                  scaleX *= 1 + q * 0.06;
                  offsetX -= q * 6;
                  rot -= q * 0.07;
                } else if (p < 0.68) {
                  const q = (p - 0.25) / 0.43;
                  const arc = Math.sin(q * Math.PI);
                  offsetX += -6 + arc * 18;
                  offsetY -= arc * 15;
                  scaleY *= 1 + arc * 0.07;
                  rot += arc * 0.13;
                  glintAlpha = arc;
                } else {
                  const q = (p - 0.68) / 0.32;
                  const settle = Math.sin(q * Math.PI);
                  scaleY *= 1 - settle * 0.05;
                  scaleX *= 1 + settle * 0.04;
                }
                break;
              }
              case 'ranged': {
                // Draw back -> hold aim -> snappy bow release bounce
                if (p < 0.45) {
                  const q = p / 0.45;
                  offsetX -= q * 9;
                  rot -= q * 0.08;
                  scaleX *= 1 - q * 0.05;
                  scaleY *= 1 + q * 0.03;
                } else {
                  const q = (p - 0.45) / 0.55;
                  const snap = Math.sin(q * Math.PI);
                  offsetX += -9 * (1 - q) + snap * 10;
                  offsetY -= snap * 9;
                  rot += snap * 0.09;
                  glintAlpha = snap;
                }
                break;
              }
              case 'siege': {
                // Heavy timber creak rock-back and springy release
                const rock = Math.sin(p * Math.PI * 2);
                offsetX += rock * 5;
                offsetY -= Math.abs(Math.sin(p * Math.PI)) * 5;
                rot += rock * 0.075;
                scaleY *= 1 + sinP * 0.04;
                glintAlpha = sinP * 0.75;
                break;
              }
              case 'artisan': {
                // Double rhythmic crafting swing & proud hop
                const beat = Math.abs(Math.sin(p * Math.PI * 2));
                offsetY -= beat * 10;
                rot += Math.sin(p * Math.PI * 2) * 0.11;
                scaleY *= 1 + beat * 0.05;
                glintAlpha = sinP;
                break;
              }
              case 'caravan': {
                // Buoyant stride bounce & merchant flourish
                const bounce = Math.abs(Math.sin(p * Math.PI * 2));
                offsetX += Math.sin(p * Math.PI) * 8;
                offsetY -= bounce * 8;
                rot += Math.sin(p * Math.PI * 2) * 0.05;
                glintAlpha = sinP;
                break;
              }
              case 'beast': {
                // Prowl crouch then fierce pounce hop
                if (p < 0.3) {
                  const q = p / 0.3;
                  scaleY *= 1 - q * 0.13;
                  scaleX *= 1 + q * 0.09;
                  offsetY += q * 3;
                } else {
                  const q = (p - 0.3) / 0.7;
                  const arc = Math.sin(q * Math.PI);
                  offsetY -= arc * 16;
                  offsetX += arc * 11;
                  rot += Math.sin(q * Math.PI * 2) * 0.09;
                  glintAlpha = arc * 0.85;
                }
                break;
              }
              case 'scout':
              default: {
                // Joyful double-hop greeting & look toward player
                const doubleHop = Math.abs(Math.sin(p * Math.PI * 2));
                offsetY -= doubleHop * 12;
                rot += Math.sin(p * Math.PI * 2) * 0.09;
                scaleY *= 1 + doubleHop * 0.05;
                glintAlpha = sinP;
                break;
              }
            }
          }
        }
      }

      // 5. Dynamic Contact Shadow beneath the Unit
      const liftRatio = Math.max(0, Math.min(1, -offsetY / 24));
      const shadowRx = Math.min(w * 0.22, 46) * (1 - liftRatio * 0.28);
      const shadowRy = 9.5 * (1 - liftRatio * 0.28);
      ctx.save();
      ctx.fillStyle = `rgba(38, 24, 12, ${0.34 - liftRatio * 0.12})`;
      ctx.beginPath();
      ctx.ellipse(cx + offsetX * 0.85, groundY + 3, shadowRx, shadowRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 6. Draw Full-Body Unit Figurine Sprite
      const sprite = spriteRef.current;
      const maxSpriteH = h * 0.68;
      const maxSpriteW = w * 0.66;
      if (sprite && sprite.complete && sprite.naturalWidth > 0) {
        const aspect = sprite.naturalWidth / sprite.naturalHeight;
        let drawH = maxSpriteH;
        let drawW = drawH * aspect;
        if (drawW > maxSpriteW) {
          drawW = maxSpriteW;
          drawH = drawW / aspect;
        }
        ctx.save();
        ctx.translate(cx + offsetX, groundY + 4 + offsetY);
        ctx.rotate(rot);
        ctx.scale(scaleX, scaleY);
        ctx.drawImage(sprite, -drawW * 0.5, -drawH, drawW, drawH);
        ctx.restore();

        // Subtle golden eye-catch / weapon glint when unit looks at player or flourishes
        if (glintAlpha > 0.05) {
          drawStarGlint(
            ctx,
            cx + offsetX + drawW * 0.22,
            groundY - drawH * 0.72 + offsetY,
            8 + glintAlpha * 4,
            glintAlpha * 0.9,
            '#fff4a8'
          );
        }
      }

      // 7. Foreground Swaying Grass Tufts
      ctx.save();
      ctx.strokeStyle = palette.grassColor;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      const tufts = [
        [cx - w * 0.31, groundY + 8],
        [cx - w * 0.24, groundY + 13],
        [cx + w * 0.26, groundY + 11],
        [cx + w * 0.33, groundY + 7],
      ];
      for (let i = 0; i < tufts.length; i++) {
        const [gx, gy] = tufts[i];
        const bend = reducedMotion ? 0 : Math.sin(t * 2.2 + i * 1.4) * 3.2;
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.quadraticCurveTo(gx + bend * 0.6, gy - 7, gx + bend, gy - 12);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(gx + 4, gy + 1);
        ctx.quadraticCurveTo(gx + 5 + bend * 0.5, gy - 5, gx + 7 + bend, gy - 9);
        ctx.stroke();
      }
      ctx.restore();

      // 8. Ambient & Action Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const pt = particles[i];
        if (pt.kind === 'mote') {
          if (!reducedMotion) {
            pt.x = (pt.x + pt.vx * dt + 1) % 1;
            pt.y = (pt.y + pt.vy * dt + 1) % 1;
          }
          const pulse = 0.55 + 0.45 * Math.sin(t * 2.1 + i);
          ctx.fillStyle = pt.color;
          ctx.globalAlpha = pt.alpha * pulse;
          ctx.beginPath();
          ctx.arc(pt.x * w, pt.y * h * 0.85, pt.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        } else {
          pt.life += dt;
          if (pt.life >= pt.maxLife) {
            particles.splice(i, 1);
            continue;
          }
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.vy += pt.kind === 'dust' ? 18 * dt : 24 * dt;
          const fade = 1 - pt.life / pt.maxLife;
          if (pt.kind === 'spark') {
            drawStarGlint(ctx, pt.x, pt.y, pt.size * 1.4, fade * pt.alpha, pt.color);
          } else {
            ctx.fillStyle = pt.color;
            ctx.globalAlpha = fade * 0.55;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size * (1 + (1 - fade) * 0.6), 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }
        }
      }

      // Inner warm vignette edge for Heroes III portrait-box depth
      const vig = ctx.createRadialGradient(cx, h * 0.52, Math.min(w, h) * 0.34, cx, h * 0.52, Math.max(w, h) * 0.72);
      vig.addColorStop(0, 'rgba(34, 21, 11, 0)');
      vig.addColorStop(1, 'rgba(34, 21, 11, 0.32)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      if (!reducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);
    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [terrain, hasRiver, hasSettlement, tribeAccent, animProfile, unitType]);

  return (
    <button
      type="button"
      onClick={onTriggerFlourish}
      aria-label={ariaLabel}
      data-testid="unit-inspect-stage"
      className="unit-inspect-stage-btn group"
    >
      <canvas ref={canvasRef} className="unit-inspect-canvas" />
      <span className="unit-inspect-stage-hint" aria-hidden="true">
        <Sparkles size={12} />
        <span>{tapHint}</span>
      </span>
    </button>
  );
}

export function UnitInspectModal({
  state,
  unit,
  lang,
  onCenterOnUnit,
  onOpenEncyclopedia,
  onPlayFlourishSfx,
  onClose,
}: UnitInspectModalProps) {
  const L = LOCALES[lang];
  const [flourishCount, setFlourishCount] = useState(0);

  const summary = useMemo(
    () => buildUnitInspectSummary(state, unit, lang),
    [state, unit, lang]
  );

  const handleTriggerFlourish = useCallback(() => {
    setFlourishCount((c) => c + 1);
    onPlayFlourishSfx?.();
  }, [onPlayFlourishSfx]);

  const hpBarColor =
    summary.hpPct > 60 ? '#3f9c48' : summary.hpPct > 30 ? '#d98f22' : '#c93c31';

  return (
    <div
      className="unit-inspect-backdrop"
      role="presentation"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      data-testid="unit-inspect-backdrop"
    >
      <section
        className="cel-panel unit-inspect-modal animate-cel-pop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="unit-inspect-title"
        data-testid="unit-inspect-modal"
      >
        <header className="unit-inspect-header">
          <div className="min-w-0 flex-1">
            <h2 id="unit-inspect-title" className="unit-inspect-title truncate">
              {summary.name}
            </h2>
            <p className="unit-inspect-subtitle">
              <span>{summary.tribeName}</span>
              <span aria-hidden="true">·</span>
              <span>{summary.eraName}</span>
              {summary.isTribeUnique && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="unit-inspect-unique-text">{L.tribeUniqueBadge}</span>
                </>
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="unit-inspect-close"
            aria-label={L.close}
            data-testid="unit-inspect-close"
          >
            <X size={20} />
          </button>
        </header>

        <div className="unit-inspect-body">
          <div className="unit-inspect-stage-col">
            <div className="unit-inspect-stage-frame" style={{ borderColor: '#3a2414' }}>
              <UnitDioramaStage
                unitType={summary.unitType}
                terrain={summary.terrain}
                hasRiver={summary.hasRiver}
                hasSettlement={Boolean(summary.inSettlementName)}
                tribeAccent={summary.tribeAccent}
                animProfile={summary.animProfile}
                ariaLabel={`${summary.name} — ${L.unitAnimateAction}`}
                tapHint={L.unitTapToAnimate}
                flourishTrigger={flourishCount}
                onTriggerFlourish={handleTriggerFlourish}
              />
            </div>

            <div className="unit-inspect-vitals">
              <div className="unit-inspect-vital-row">
                <span className="inline-flex items-center gap-1.5 font-extrabold text-[#472d18]">
                  <Heart size={14} fill="#d35542" stroke="#7d2e1b" />
                  <span>{L.hp}</span>
                </span>
                <span className="font-black text-[#2a1e17] tabular-nums">
                  {summary.hp} / {summary.maxHp}
                </span>
              </div>
              <div className="unit-inspect-bar-track" aria-hidden="true">
                <div
                  className="unit-inspect-bar-fill"
                  style={{ width: `${summary.hpPct}%`, backgroundColor: hpBarColor }}
                />
              </div>

              {summary.isCombat && (
                <div className="unit-inspect-level-row">
                  <span className="text-[11.5px] font-extrabold text-[#5c3f24]">
                    {L.level} {summary.level}
                  </span>
                  <span className="inline-flex items-center gap-0.5" aria-label={`${L.level} ${summary.level}/${summary.maxLevel}`}>
                    {Array.from({ length: summary.maxLevel }, (_, idx) => {
                      const active = idx < summary.level;
                      return (
                        <Star
                          key={idx}
                          size={13}
                          className={active ? 'text-[#c98410]' : 'text-[#c9b48e]'}
                          fill={active ? '#f6bd38' : 'none'}
                        />
                      );
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="unit-inspect-details-col">
            <p className="unit-inspect-role">{summary.role}</p>

            <dl className="unit-inspect-ledger tabular-nums">
              {summary.isCombat && (
                <div className="unit-inspect-stat-row">
                  <dt>
                    {summary.isRanged ? <Crosshair size={15} className="text-[#8f381b]" /> : <Swords size={15} className="text-[#8f381b]" />}
                    <span>{summary.isRanged ? L.ranged : L.strength}</span>
                  </dt>
                  <dd>
                    {summary.combatStrength}
                    {summary.isRanged && summary.range ? ` · ${L.unitRange} ${summary.range}` : ''}
                  </dd>
                </div>
              )}

              <div className="unit-inspect-stat-row">
                <dt>
                  <Footprints size={15} className="text-[#2f6f58]" />
                  <span>{L.moves}</span>
                </dt>
                <dd>
                  {summary.moves} / {summary.maxMoves}
                </dd>
              </div>

              <div className="unit-inspect-stat-row">
                <dt>
                  <Eye size={15} className="text-[#2b6296]" />
                  <span>{L.unitVision}</span>
                </dt>
                <dd>{summary.vision}</dd>
              </div>

              <div className="unit-inspect-stat-row">
                <dt>
                  <Shield size={15} className="text-[#5e5245]" />
                  <span>{L.unitTerrainDef}</span>
                </dt>
                <dd>
                  {summary.defenseBonusPct > 0 ? `+${summary.defenseBonusPct}%` : '0%'}
                </dd>
              </div>

              {summary.charges !== null && (
                <div className="unit-inspect-stat-row">
                  <dt>
                    <Hammer size={15} className="text-[#8a541a]" />
                    <span>{L.charges}</span>
                  </dt>
                  <dd>{summary.charges}</dd>
                </div>
              )}

              {summary.isCombat && (
                <div className="unit-inspect-stat-row unit-inspect-stat-row-wide">
                  <dt>
                    <Star size={15} className="text-[#b57410]" />
                    <span>{L.unitExperience}</span>
                  </dt>
                  <dd>
                    {summary.xpToNext > 0
                      ? `${summary.xp} / ${summary.xpToNext} XP`
                      : L.unitMaxLevel}
                  </dd>
                </div>
              )}

              <div className="unit-inspect-stat-row unit-inspect-stat-row-wide">
                <dt>
                  <MapPin size={15} className="text-[#78532e]" />
                  <span>{L.unitStatus}</span>
                </dt>
                <dd className="text-right">
                  {summary.statusLabel}
                  <span className="block text-[11px] font-bold text-[#6e5235]">
                    {summary.inSettlementName ?? summary.terrainLabel}
                    {summary.resourceLabel ? ` · ${summary.resourceLabel}` : ''}
                  </span>
                </dd>
              </div>
            </dl>

            {summary.abilities.length > 0 && (
              <div className="unit-inspect-abilities">
                <div className="unit-inspect-section-label">{L.unitAbilities}</div>
                <p className="unit-inspect-abilities-list">
                  {summary.abilities.join(' · ')}
                </p>
              </div>
            )}

            <blockquote className="unit-inspect-quote">
              {summary.flavorQuote}
            </blockquote>
          </div>
        </div>

        <footer className="unit-inspect-footer">
          {onOpenEncyclopedia && (
            <button
              type="button"
              onClick={() => onOpenEncyclopedia(`unit:${summary.unitType}`)}
              className="cel-btn unit-inspect-action-btn unit-inspect-wiki-btn"
              title={L.openInEncyclopedia}
              aria-label={L.openInEncyclopedia}
              data-testid="unit-inspect-encyclopedia"
            >
              <BookMarked size={17} />
              <span className="hidden sm:inline">{L.encyclopedia}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onCenterOnUnit(summary.unitId)}
            className="cel-btn cel-btn-gold unit-inspect-action-btn"
            data-testid="unit-inspect-center"
          >
            <LocateFixed size={17} />
            <span>{L.centerOnUnit}</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cel-btn unit-inspect-action-btn"
            data-testid="unit-inspect-done"
          >
            <span>{L.close}</span>
          </button>
        </footer>
      </section>
    </div>
  );
}
