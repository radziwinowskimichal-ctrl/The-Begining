import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  BuildingId,
  EraId,
  FactionId,
  GameConfig,
  GameState,
  HexCoord,
  HighScoreEntry,
  Language,
  SaveSlotMeta,
  SparkId,
  ToastNotice,
  UnitType,
  VisualEffectsBus,
} from './game/types';
import {
  advanceEra,
  buyWithGold,
  computeScore,
  endTurn,
  evaluateEurekas,
  fireCityStrike,
  getNextAttentionTarget,
  normalizeResearch,
  packPaleolithicCamp,
  performDiplomacy,
  setSettlementProduction,
  unlockSpark,
} from './game/engine';
import {
  offsetToAxial,
  getMapWorldBounds,
  hexKey,
  hexToWorld,
  pickTileAtWorld,
} from './game/hex';
import { createBackdropState, generateWorld } from './game/mapGen';
import { CameraState, createInitialCamera, DioramaRenderer } from './game/renderer';
import {
  addHighScore,
  deleteSaveSlot,
  getLatestSaveMeta,
  listSaveSlots,
  loadFromSlot,
  loadHighScores,
  loadLanguage,
  loadMuted,
  loadShowYields,
  saveLanguage,
  saveMuted,
  saveShowYields,
  saveToSlot,
} from './game/storage';
import { sound } from './game/audio';
import { LOCALES } from './game/i18n';
import { ERAS } from './game/data';
import { useUnitOrders } from './useUnitOrders';
import './components/Orders.css';
import { MainMenu } from './components/MainMenu';
import { GameHUD } from './components/GameHUD';
import { TechModal } from './components/TechModal';
import { SaveLoadModal } from './components/SaveLoadModal';
import { HighScoresModal } from './components/HighScoresModal';
import { DiplomacyModal } from './components/DiplomacyModal';
import { PauseModal } from './components/PauseModal';
import { EraBanner } from './components/EraBanner';
import { EndGameModal } from './components/EndGameModal';
import { HoverTooltip } from './components/HoverTooltip';
import { TutorialModal } from './components/TutorialModal';

type OverlayKind = 'none' | 'tech' | 'saveload' | 'scores' | 'diplomacy' | 'pause' | 'tutorial';

const MIN_ZOOM = 0.56;
const MAX_ZOOM = 1.85;

export function App() {
  const [lang, setLang] = useState<Language>(() => loadLanguage());
  const [muted, setMuted] = useState<boolean>(() => {
    const m = loadMuted();
    sound.setMuted(m);
    return m;
  });
  const [screen, setScreen] = useState<'menu' | 'playing'>('menu');
  const [overlay, setOverlay] = useState<OverlayKind>('none');
  const [lastConfig, setLastConfig] = useState<GameConfig>({
    tribeId: 'solarii',
    mapSize: 'standard',
    difficulty: 'balanced',
  });
  const [saveSlots, setSaveSlots] = useState<Record<string, SaveSlotMeta | null>>(() => listSaveSlots());
  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => loadHighScores());
  const [highlightScoreId, setHighlightScoreId] = useState<string | undefined>(undefined);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [uiTick, setUiTick] = useState(0);
  const [setup, setSetup] = useState(false);
  const [bookEra, setBookEra] = useState<EraId>(0);
  const [unitPopup, setUnitPopup] = useState<{ x: number; y: number } | null>(null);
  const [showYields, setShowYields] = useState<boolean>(() => loadShowYields());
  const [tooltipTileKey, setTooltipTileKey] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<DioramaRenderer | null>(null);
  if (!rendererRef.current) rendererRef.current = new DioramaRenderer();

  const backdropStateRef = useRef<GameState | null>(null);
  if (!backdropStateRef.current) backdropStateRef.current = createBackdropState();

  const gameStateRef = useRef<GameState | null>(null);
  const camRef = useRef<CameraState>(createInitialCamera(backdropStateRef.current));
  const keysDownRef = useRef<Set<string>>(new Set());
  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    moved: false,
    lastTime: 0,
    vx: 0,
    vy: 0,
    pinchDist: 0,
    pinchMidX: 0,
    pinchMidY: 0,
  });

  const langRef = useRef(lang);
  langRef.current = lang;
  const screenRef = useRef(screen);
  screenRef.current = screen;
  const overlayRef = useRef(overlay);
  overlayRef.current = overlay;
  const showYieldsRef = useRef(showYields);
  showYieldsRef.current = showYields;

  const bumpUI = useCallback(() => {
    setUiTick((n) => n + 1);
  }, []);

  const refreshSaves = useCallback(() => {
    setSaveSlots(listSaveSlots());
  }, []);

  const pushToast = useCallback((text: string, tone: ToastNotice['tone'] = 'info') => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-4), { id, text, tone, createdAt: Date.now() }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3400);
  }, []);

  // Keep <title> and <html lang> cleanly synced with active locale
  useEffect(() => {
    const L = LOCALES[lang];
    document.documentElement.lang = lang;
    document.title = L.subtitle;
  }, [lang]);

  const handleChangeLang = useCallback((next: Language) => {
    sound.play('click');
    setLang(next);
    saveLanguage(next);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sound.setMuted(next);
      saveMuted(next);
      if (!next) sound.play('click');
      return next;
    });
  }, []);

  const handleToggleYields = useCallback(() => {
    sound.play('click');
    setShowYields((prev) => {
      const next = !prev;
      saveShowYields(next);
      return next;
    });
  }, []);

  const clampCamera = useCallback((state: GameState, cam: CameraState) => {
    const b = getMapWorldBounds(state);
    if (cam.targetX < b.minX || cam.targetX > b.maxX || Math.abs(cam.vx) < 0.5) cam.vx = 0;
    if (cam.targetY < b.minY || cam.targetY > b.maxY || Math.abs(cam.vy) < 0.5) cam.vy = 0;
    cam.targetX = Math.max(b.minX, Math.min(b.maxX, cam.targetX));
    cam.targetY = Math.max(b.minY, Math.min(b.maxY, cam.targetY));
    cam.targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.targetZoom));
  }, []);

  const focusCoord = useCallback(
    (coord: HexCoord) => {
      const st = gameStateRef.current;
      if (!st) return;
      const p = hexToWorld(coord.q, coord.r);
      camRef.current.targetX = p.x;
      camRef.current.targetY = p.y;
      camRef.current.vx = 0;
      camRef.current.vy = 0;
      clampCamera(st, camRef.current);
    },
    [clampCamera]
  );

  // Build bridge connecting simulation mutations to juicy canvas animations & SFX
  const fxBus = useMemo<VisualEffectsBus>(
    () => ({
      onUnitMove: (unitId, coords) => {
        const st = gameStateRef.current;
        if (st && rendererRef.current) rendererRef.current.queueUnitMove(st, unitId, coords);
      },
      onMeleeAttack: (attackerId, targetCoord, intensity) => {
        const st = gameStateRef.current;
        if (st && rendererRef.current) rendererRef.current.triggerMeleeLunge(st, attackerId, targetCoord, intensity);
      },
      onProjectile: (from, to, kind) => {
        const st = gameStateRef.current;
        if (st && rendererRef.current) rendererRef.current.spawnProjectile(st, from, to, kind);
      },
      onUnitHit: (unitId) => {
        rendererRef.current?.triggerUnitHit(unitId);
      },
      onBurst: (coord, kind) => {
        const st = gameStateRef.current;
        if (st && rendererRef.current) rendererRef.current.spawnBurst(st, coord, kind);
      },
      onFloat: (coord, text, color, scale) => {
        const st = gameStateRef.current;
        if (st && rendererRef.current) rendererRef.current.spawnFloat(st, coord, text, color, scale);
      },
      onShake: (amount) => {
        camRef.current.shake = Math.min(16, Math.max(camRef.current.shake, amount));
      },
      onFlash: (color, alpha) => {
        camRef.current.flashColor = color;
        camRef.current.flashAlpha = alpha;
      },
      onFocus: (coord) => focusCoord(coord),
      onSfx: (name) => sound.play(name),
      onToast: (text, tone) => pushToast(text, tone),
    }),
    [focusCoord, pushToast]
  );

  const recordGameOverScoreIfNeeded = useCallback((st: GameState) => {
    if (!st.gameOver || st.gameOver.recordedScoreId) return;
    const entryId = `hs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    st.gameOver.recordedScoreId = entryId;
    const pf = st.factions.player;
    const entry: HighScoreEntry = {
      id: entryId,
      name: pf.name,
      tribeId: pf.presetId,
      score: st.gameOver.score.total,
      era: pf.era,
      turn: st.gameOver.turn,
      victoryType: st.gameOver.type,
      victory: st.gameOver.victory,
      difficulty: st.config.difficulty,
      mapSize: st.config.mapSize,
      date: Date.now(),
    };
    setHighScores(addHighScore(entry));
    setHighlightScoreId(entryId);
  }, []);

  const syncAfterMutation = useCallback(() => {
    const st = gameStateRef.current;
    if (!st) return;
    if (st.activeDiplomacyFactionId && overlayRef.current === 'none' && !st.pendingEraBanner) {
      setOverlay('diplomacy');
      st.activeDiplomacyFactionId = null;
    }
    recordGameOverScoreIfNeeded(st);
    bumpUI();
  }, [bumpUI, recordGameOverScoreIfNeeded]);

  const startNewGame = useCallback(
    (config: GameConfig) => {
      sound.play('found');
      const fresh = generateWorld({ ...config, seed: undefined });
      evaluateEurekas(fresh, 'player', langRef.current);
      gameStateRef.current = fresh;
      setLastConfig({ tribeId: config.tribeId, mapSize: config.mapSize, difficulty: config.difficulty });
      rendererRef.current?.resetVisuals();
      rendererRef.current?.syncImmediate(fresh);
      camRef.current = createInitialCamera(fresh);
      setToasts([]);
      setOverlay('none');
      setHighlightScoreId(undefined);
      setScreen('playing');
      setSetup(false);
      // Immediately create initial autosave so Continue reflects newest campaign
      saveToSlot('autosave', LOCALES[langRef.current].autosave, fresh, computeScore(fresh, 'player').total);
      refreshSaves();
      bumpUI();
    },
    [bumpUI, refreshSaves]
  );

  const handleLoadSlot = useCallback(
    (slotId: string) => {
      const loaded = loadFromSlot(slotId);
      if (!loaded) {
        sound.play('error');
        return;
      }
      sound.play('select');
      // Old saves may predate prerequisites. Restore their missing links for
      // every tribe before recalculating research or AI choices.
      Object.values(loaded.factions).forEach(normalizeResearch);
      evaluateEurekas(loaded, 'player', langRef.current);
      gameStateRef.current = loaded;
      setLastConfig({
        tribeId: loaded.config.tribeId,
        mapSize: loaded.config.mapSize,
        difficulty: loaded.config.difficulty,
      });
      rendererRef.current?.resetVisuals();
      rendererRef.current?.syncImmediate(loaded);
      camRef.current = createInitialCamera(loaded);
      setOverlay('none');
      setScreen('playing');
      setSetup(false);
      pushToast(LOCALES[langRef.current].loadedOk, 'emerald');
      bumpUI();
    },
    [bumpUI, pushToast]
  );

  const handleContinue = useCallback(() => {
    const latest = getLatestSaveMeta();
    if (latest) handleLoadSlot(latest.slotId);
  }, [handleLoadSlot]);

  const handleSaveSlot = useCallback(
    (slotId: string, label: string) => {
      const st = gameStateRef.current;
      if (!st) return;
      const saved = saveToSlot(slotId, label, st, computeScore(st, 'player').total);
      if (saved) {
        sound.play('spark');
        refreshSaves();
        pushToast(LOCALES[langRef.current].savedOk, 'gold');
      } else {
        sound.play('error');
      }
    },
    [pushToast, refreshSaves]
  );

  const handleDeleteSlot = useCallback(
    (slotId: string) => {
      sound.play('click');
      deleteSaveSlot(slotId);
      refreshSaves();
    },
    [refreshSaves]
  );

  const handleForceEndTurn = useCallback(() => {
    const st = gameStateRef.current;
    if (!st || st.gameOver) return;
    endTurn(st, langRef.current, fxBus);
    if (!st.gameOver) {
      saveToSlot('autosave', LOCALES[langRef.current].autosave, st, computeScore(st, 'player').total);
      refreshSaves();
    }
    syncAfterMutation();
  }, [fxBus, refreshSaves, syncAfterMutation]);

  const focusNextAttention = useCallback((): boolean => {
    const st = gameStateRef.current;
    if (!st) return false;
    const next = getNextAttentionTarget(st);
    if (!next) return false;
    sound.play('select');
    if (next.kind === 'unit') {
      st.selectedUnitId = next.unit.id;
      st.selectedSettlementId = null;
      st.selectedHexKey = hexKey(next.unit.q, next.unit.r);
      focusCoord(next.unit);
    } else {
      st.selectedSettlementId = next.settlement.id;
      st.selectedUnitId = null;
      st.selectedHexKey = hexKey(next.settlement.q, next.settlement.r);
      focusCoord(next.settlement);
    }
    bumpUI();
    return true;
  }, [bumpUI, focusCoord]);

  const handlePrimaryTurnButton = useCallback(() => {
    if (!focusNextAttention()) {
      handleForceEndTurn();
    }
  }, [focusNextAttention, handleForceEndTurn]);

  const handleFocusHome = useCallback(() => {
    const st = gameStateRef.current;
    if (!st) return;
    const cap =
      st.settlements.find((s) => s.ownerId === 'player' && s.isCapital) ??
      st.settlements.find((s) => s.ownerId === 'player') ??
      st.units.find((u) => u.ownerId === 'player');
    if (cap) {
      sound.play('click');
      focusCoord(cap);
    }
  }, [focusCoord]);

  const activeGame = screen === 'playing' ? gameStateRef.current : null;
  const { view: orders, hoveredKey: hoveredKeyRef, hover, reset: resetOrders, command, commit } =
    useUnitOrders(activeGame, uiTick, lang, fxBus, syncAfterMutation, focusNextAttention);

  useEffect(() => {
    resetOrders();
  }, [activeGame, activeGame?.selectedUnitId, activeGame?.turn, overlay, resetOrders]);

  useEffect(() => {
    setUnitPopup(null);
    setTooltipTileKey(null);
  }, [activeGame, activeGame?.turn, overlay]);

  const screenToWorld = useCallback((clientX: number, clientY: number): { x: number; y: number } => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const cam = camRef.current;
    return {
      x: (clientX - rect.left - rect.width * 0.5) / cam.zoom + cam.x,
      y: (clientY - rect.top - rect.height * 0.5) / cam.zoom + cam.y,
    };
  }, []);

  const handleHexInteract = useCallback(
    (clientX: number, clientY: number, context = false) => {
      const st = gameStateRef.current;
      if (!st || screenRef.current !== 'playing' || overlayRef.current !== 'none' || st.pendingEraBanner || st.gameOver) {
        return;
      }
      const w = screenToWorld(clientX, clientY);
      const tile = pickTileAtWorld(st, w.x, w.y);
      setUnitPopup(null);
      if (orders.current?.mode) {
        commit(tile?.key ?? null);
        return;
      }

      // Outside an explicit command, both buttons and taps only inspect the map.
      if (!tile || tile.vis === 0) {
        st.selectedUnitId = null;
        st.selectedSettlementId = null;
        st.selectedHexKey = null;
        bumpUI();
        return;
      }
      const key = tile.key;
      const unitHere = st.units.find(
        (u) => u.q === tile.q && u.r === tile.r && (u.ownerId === 'player' || tile.vis === 2)
      );
      const cityHere = st.settlements.find((s) => s.q === tile.q && s.r === tile.r);

      if (context && unitHere?.ownerId === 'player') {
        setUnitPopup({ x: clientX, y: clientY });
      }

      // The nameplate and garrison share one tile. Right click always chooses the unit.
      if (!context && unitHere && cityHere && unitHere.ownerId === 'player' && cityHere.ownerId === 'player') {
        if (st.selectedUnitId === unitHere.id) {
          st.selectedUnitId = null;
          st.selectedSettlementId = cityHere.id;
        } else {
          st.selectedSettlementId = null;
          st.selectedUnitId = unitHere.id;
        }
        st.selectedHexKey = key;
        sound.play('select');
        bumpUI();
        return;
      }

      if (unitHere && unitHere.ownerId === 'player') {
        st.selectedUnitId = unitHere.id;
        st.selectedSettlementId = null;
        st.selectedHexKey = key;
        sound.play('select');
      } else if (cityHere && cityHere.ownerId === 'player') {
        st.selectedSettlementId = cityHere.id;
        st.selectedUnitId = null;
        st.selectedHexKey = key;
        sound.play('select');
      } else {
        st.selectedUnitId = unitHere ? unitHere.id : null;
        st.selectedSettlementId = cityHere ? cityHere.id : null;
        st.selectedHexKey = key;
        sound.play('click');
      }
      bumpUI();
    },
    [bumpUI, orders, commit, screenToWorld]
  );

  // Unified pointer & pinch-zoom controls on canvas
  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0 || !activeGame || overlay !== 'none') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const d = dragRef.current;
    if (pointersRef.current.size === 1) {
      if (orders.current?.mode) {
        const w = screenToWorld(e.clientX, e.clientY);
        hover(pickTileAtWorld(activeGame, w.x, w.y)?.key ?? null);
      }
      d.active = true;
      d.startX = e.clientX;
      d.startY = e.clientY;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.moved = false;
      d.lastTime = performance.now();
      d.vx = d.vy = 0;
      camRef.current.vx = 0;
      camRef.current.vy = 0;
      camRef.current.targetX = camRef.current.x;
      camRef.current.targetY = camRef.current.y;
      camRef.current.targetZoom = camRef.current.zoom;
    } else if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      d.moved = true;
      d.vx = d.vy = 0;
      hover(null);
      d.pinchDist = Math.hypot(b.x - a.x, b.y - a.y);
      d.pinchMidX = (a.x + b.x) * 0.5;
      d.pinchMidY = (a.y + b.y) * 0.5;
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = gameStateRef.current;
    if (screenRef.current !== 'playing' || !st) return;

    if (pointersRef.current.has(e.pointerId)) {
      pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    const d = dragRef.current;
    const cam = camRef.current;

    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
      // Keep the route under the pinch midpoint instead of zooming around the screen center.
      const anchor = screenToWorld(d.pinchMidX, d.pinchMidY);
      const rect = e.currentTarget.getBoundingClientRect();
      if (d.pinchDist > 8) {
        const scale = dist / d.pinchDist;
        cam.targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.zoom * scale));
      }
      cam.targetX = anchor.x - (midX - rect.left - rect.width / 2) / cam.targetZoom;
      cam.targetY = anchor.y - (midY - rect.top - rect.height / 2) / cam.targetZoom;
      d.pinchDist = dist;
      d.pinchMidX = midX;
      d.pinchMidY = midY;
      clampCamera(st, cam);
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.zoom = cam.targetZoom;
      return;
    }

    if (d.active) {
      const dx = e.clientX - d.lastX;
      const dy = e.clientY - d.lastY;
      if (!d.moved && Math.hypot(e.clientX - d.startX, e.clientY - d.startY) <= 7) return;
      d.moved = true;
      if (unitPopup) setUnitPopup(null);
      setTooltipTileKey((prev) => (prev === null ? prev : null));
      hover(null);
      const now = performance.now();
      const dt = Math.max(0.008, (now - d.lastTime) / 1000);
      cam.targetX = cam.x - dx / cam.zoom;
      cam.targetY = cam.y - dy / cam.zoom;
      d.vx = Math.min(840, Math.max(-840, -dx * 0.28 / cam.zoom / dt));
      d.vy = Math.min(840, Math.max(-840, -dy * 0.28 / cam.zoom / dt));
      d.lastTime = now;
      clampCamera(st, cam);
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
    } else if (e.pointerType === 'mouse' && overlayRef.current === 'none') {
      const w = screenToWorld(e.clientX, e.clientY);
      const tile = pickTileAtWorld(st, w.x, w.y);
      hover(tile && tile.vis > 0 ? tile.key : null);
      const nextTip = tile && (tile.vis > 0 || e.clientY > 74) ? tile.key : null;
      setTooltipTileKey((prev) => (prev === nextTip ? prev : nextTip));
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const had = pointersRef.current.has(e.pointerId);
    pointersRef.current.delete(e.pointerId);
    const d = dragRef.current;
    if (had && pointersRef.current.size === 1) {
      const [remaining] = pointersRef.current.values();
      d.lastX = remaining.x;
      d.lastY = remaining.y;
      d.lastTime = performance.now();
      d.moved = true;
    }
    if (had && pointersRef.current.size === 0) {
      if (d.active && !d.moved && e.type === 'pointerup') {
        handleHexInteract(e.clientX, e.clientY);
      } else if (d.moved && e.type === 'pointerup' && performance.now() - d.lastTime < 75) {
        camRef.current.vx = d.vx;
        camRef.current.vy = d.vy;
      }
      d.active = false;
    }
  };

  const onWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    const st = gameStateRef.current;
    if (screenRef.current !== 'playing' || overlayRef.current !== 'none' || !st) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    setUnitPopup(null);
    setTooltipTileKey((prev) => (prev === null ? prev : null));
    const cam = camRef.current;
    const beforeX = (e.clientX - rect.left - rect.width * 0.5) / cam.targetZoom + cam.targetX;
    const beforeY = (e.clientY - rect.top - rect.height * 0.5) / cam.targetZoom + cam.targetY;
    const factor = e.deltaY < 0 ? 1.13 : 0.88;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.targetZoom * factor));
    cam.targetZoom = nextZoom;
    cam.targetX = beforeX - (e.clientX - rect.left - rect.width * 0.5) / nextZoom;
    cam.targetY = beforeY - (e.clientY - rect.top - rect.height * 0.5) / nextZoom;
    clampCamera(st, cam);
  };

  // Keyboard shortcuts & smooth held pan keys
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') setOverlay('none');
        return;
      }

      const k = e.key.toLowerCase();
      if (!e.ctrlKey && !e.metaKey) keysDownRef.current.add(k);
      if (e.repeat && !k.startsWith('arrow')) return;

      if (screenRef.current !== 'playing') {
        if (e.key === 'Escape') {
          if (overlayRef.current !== 'none') setOverlay('none');
          else setSetup(false);
        }
        return;
      }

      const st = gameStateRef.current;
      if (!st) return;

      setUnitPopup(null);
      if (st.pendingEraBanner !== null) {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
          e.preventDefault();
          sound.play('click');
          st.pendingEraBanner = null;
          syncAfterMutation();
        }
        return;
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        sound.play('click');
        if (overlayRef.current !== 'none') {
          setOverlay('none');
        } else if (orders.current?.mode) {
          resetOrders();
        } else if (st.selectedUnitId || st.selectedSettlementId || st.selectedHexKey) {
          st.selectedUnitId = null;
          st.selectedSettlementId = null;
          st.selectedHexKey = null;
          bumpUI();
        } else {
          setOverlay('pause');
        }
        return;
      }

      if (st.gameOver) return;

      if (k === 'm') {
        handleToggleMute();
        return;
      }
      if (k === 'y') {
        handleToggleYields();
        return;
      }
      if (k === 't') {
        e.preventDefault();
        sound.play('click');
        setOverlay((cur) => (cur === 'tech' ? 'none' : 'tech'));
        return;
      }
      if (k === 's' && (e.ctrlKey || e.metaKey || overlayRef.current === 'saveload')) {
        e.preventDefault();
        sound.play('click');
        refreshSaves();
        setOverlay((cur) => (cur === 'saveload' ? 'none' : 'saveload'));
        return;
      }

      if (overlayRef.current !== 'none') return;

      if (orders.current?.mode && k.startsWith('arrow')) {
        e.preventDefault();
        keysDownRef.current.delete(k);
        const origin = st.tiles[hoveredKeyRef.current ?? st.selectedHexKey ?? ''];
        if (!origin) return;
        const row = origin.r + Math.floor(origin.q / 2);
        const dest = offsetToAxial(origin.q + Number(k === 'arrowright') - Number(k === 'arrowleft'),
          row + Number(k === 'arrowdown') - Number(k === 'arrowup'));
        const key = hexKey(dest.q, dest.r);
        if (st.tiles[key]?.vis) {
          hover(key);
          focusCoord(dest);
        }
      } else if (e.key === 'Tab' || e.key === '.') {
        e.preventDefault();
        resetOrders();
        focusNextAttention();
      } else if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (e.shiftKey) handleForceEndTurn();
        else if (orders.current?.mode) commit(hoveredKeyRef.current);
        else handlePrimaryTurnButton();
      } else if (k === 'h' || e.key === 'Home') {
        handleFocusHome();
      } else if (k === 'g') {
        command('move');
      } else if (k === 'r') {
        command('attack');
      } else if (k === 'x') {
        command('stop');
      } else if (k === '1') {
        command('special');
      } else if (k === '2' || k === 'f') {
        command('fortify');
      } else if (k === '3' || k === 'e') {
        command('explore');
      } else if (k === '4') {
        command('skip');
      } else if (e.key === '+' || e.key === '=') {
        camRef.current.targetZoom = Math.min(MAX_ZOOM, camRef.current.targetZoom * 1.18);
      } else if (e.key === '-') {
        camRef.current.targetZoom = Math.max(MIN_ZOOM, camRef.current.targetZoom * 0.84);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      keysDownRef.current.clear();
      pointersRef.current.clear();
      dragRef.current.active = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [
    bumpUI,
    focusNextAttention,
    fxBus,
    handleFocusHome,
    handleForceEndTurn,
    handlePrimaryTurnButton,
    handleToggleMute,
    handleToggleYields,
    orders,
    hoveredKeyRef,
    hover,
    focusCoord,
    resetOrders,
    command,
    commit,
    refreshSaves,
    syncAfterMutation,
  ]);

  // Silky 60fps canvas animation loop
  useEffect(() => {
    if (screen === 'menu' && !setup) return;
    let rafId = 0;
    let lastTs = performance.now();

    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const timeSec = ts / 1000;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      } else if (overlayRef.current === 'pause') {
        return;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const renderer = rendererRef.current!;
      const cam = camRef.current;
      const isMenu = screenRef.current === 'menu';
      const activeState = isMenu ? backdropStateRef.current! : gameStateRef.current!;

      if (isMenu) {
        const cap = activeState.settlements.find((s) => s.ownerId === 'player');
        const center = cap ? hexToWorld(cap.q, cap.r) : { x: 450, y: 260 };
        cam.targetX = center.x + Math.sin(timeSec * 0.16) * 115;
        cam.targetY = center.y + Math.cos(timeSec * 0.12) * 48;
        cam.targetZoom = w < 640 ? 0.84 : 1.08;
      } else if (overlayRef.current === 'none' && !activeState.pendingEraBanner) {
        const keys = keysDownRef.current;
        let mx = 0;
        let my = 0;
        if (keys.has('w') || keys.has('arrowup')) my -= 1;
        if (keys.has('s') || keys.has('arrowdown')) my += 1;
        if (keys.has('a') || keys.has('arrowleft')) mx -= 1;
        if (keys.has('d') || keys.has('arrowright')) mx += 1;
        if (mx !== 0 || my !== 0) {
          const len = Math.hypot(mx, my);
          const speed = 520 / cam.zoom;
          cam.targetX += (mx / len) * speed * dt;
          cam.targetY += (my / len) * speed * dt;
          clampCamera(activeState, cam);
        }
      }

      renderer.update(activeState, dt, cam);
      if (cam.vx || cam.vy) clampCamera(activeState, cam);
      renderer.render(ctx, w, h, activeState, cam, hoveredKeyRef.current, timeSec, isMenu, orders.current, showYieldsRef.current);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [clampCamera, screen, setup, orders, hoveredKeyRef]);

  const latestSave = useMemo(() => getLatestSaveMeta(), [saveSlots]);
  const L = LOCALES[lang];
  const palette = ERAS[activeGame?.factions.player.era ?? 2];

  return (
    <div className="relative w-full h-full overflow-hidden" style={{
      background: `radial-gradient(circle at 16% 12%, #fff5cc33, transparent 72vmax), linear-gradient(155deg, ${palette.seaTop}, ${palette.seaBottom})`,
    }}>
      <canvas
        ref={canvasRef}
        className={`block w-full h-full touch-none active:cursor-grabbing ${orders.current?.mode ? 'cursor-crosshair' : 'cursor-grab'}`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={() => {
          hover(null);
          setTooltipTileKey(null);
        }}
        onWheel={onWheel}
        onContextMenu={(e) => {
          e.preventDefault();
          if (!pointersRef.current.size) handleHexInteract(e.clientX, e.clientY, true);
        }}
      />

      <div className="absolute inset-0 pointer-events-none" aria-hidden="true" style={{
        background: `radial-gradient(circle, transparent 34vmin, #1a140e38 78vmax), ${palette.warmTint}`,
      }} />

      {screen === 'menu' && (
        <MainMenu
          lang={lang}
          muted={muted}
          setup={setup}
          onSetup={(next) => {
            sound.play('click');
            setSetup(next);
          }}
          onBrowseEra={(era) => {
            setBookEra(era);
            sound.play('select');
            setOverlay('tech');
          }}
          latestSave={latestSave}
          defaultConfig={lastConfig}
          onChangeLang={handleChangeLang}
          onToggleMute={handleToggleMute}
          onContinue={handleContinue}
          onStartNew={startNewGame}
          onOpenLoad={() => {
            sound.play('click');
            refreshSaves();
            setOverlay('saveload');
          }}
          onOpenTutorial={() => {
            sound.play('click');
            setOverlay('tutorial');
          }}
          onOpenScores={() => {
            sound.play('click');
            setHighScores(loadHighScores());
            setOverlay('scores');
          }}
        />
      )}

      {screen === 'playing' && activeGame && (
        <GameHUD
          state={activeGame}
          lang={lang}
          muted={muted}
          toasts={toasts}
          onOpenTech={() => {
            sound.play('click');
            setOverlay('tech');
          }}
          onOpenDiplomacy={() => {
            sound.play('click');
            setOverlay('diplomacy');
          }}
          onOpenSave={() => {
            sound.play('click');
            refreshSaves();
            setOverlay('saveload');
          }}
          onOpenPause={() => {
            sound.play('click');
            setOverlay('pause');
          }}
          onToggleMute={handleToggleMute}
          onFocusHome={handleFocusHome}
          onDismissTutorial={() => {
            activeGame.tutorialStep = 4;
            sound.play('click');
            bumpUI();
          }}
          onSelectUnitOnTile={(unitId) => {
            activeGame.selectedUnitId = unitId;
            activeGame.selectedSettlementId = null;
            sound.play('select');
            bumpUI();
          }}
          onSelectCityOnTile={(cityId) => {
            setUnitPopup(null);
            activeGame.selectedSettlementId = cityId;
            activeGame.selectedUnitId = null;
            sound.play('select');
            bumpUI();
          }}
          onClearSelection={() => {
            setUnitPopup(null);
            activeGame.selectedUnitId = null;
            activeGame.selectedSettlementId = null;
            activeGame.selectedHexKey = null;
            sound.play('click');
            bumpUI();
          }}
          orders={orders.current}
          unitPopup={unitPopup}
          onUnitAction={(action) => {
            setUnitPopup(null);
            command(action);
          }}
          onPackCamp={(cityId) => {
            packPaleolithicCamp(activeGame, cityId, lang, fxBus);
            syncAfterMutation();
          }}
          onCityStrike={(cityId) => {
            fireCityStrike(activeGame, cityId, lang, fxBus);
            syncAfterMutation();
          }}
          onSetProduction={(cityId: string, kind: 'unit' | 'building', id: UnitType | BuildingId) => {
            setSettlementProduction(activeGame, cityId, kind, id, fxBus);
            bumpUI();
          }}
          onBuyWithGold={(cityId: string, kind: 'unit' | 'building', id: UnitType | BuildingId) => {
            buyWithGold(activeGame, cityId, kind, id, lang, fxBus);
            syncAfterMutation();
          }}
          onPrimaryTurnButton={() => {
            setUnitPopup(null);
            resetOrders();
            handlePrimaryTurnButton();
          }}
          onForceEndTurn={handleForceEndTurn}
          showYields={showYields}
          onToggleYields={handleToggleYields}
          onZoomIn={() => {
            sound.play('click');
            camRef.current.targetZoom = Math.min(MAX_ZOOM, camRef.current.targetZoom * 1.2);
          }}
          onZoomOut={() => {
            sound.play('click');
            camRef.current.targetZoom = Math.max(MIN_ZOOM, camRef.current.targetZoom * 0.82);
          }}
        />
      )}

      {screen === 'menu' && overlay === 'tutorial' && (
        <TutorialModal
          lang={lang}
          onClose={() => { sound.play('click'); setOverlay('none'); }}
          onStart={() => { sound.play('found'); setOverlay('none'); setSetup(true); }}
        />
      )}

      {screen === 'menu' && overlay === 'tech' && (
        <TechModal lang={lang} initialEra={bookEra} onClose={() => setOverlay('none')} />
      )}

      {/* Eras & Sparks modal */}
      {screen === 'playing' && activeGame && overlay === 'tech' && (
        <TechModal
          state={activeGame}
          lang={lang}
          onUnlockSpark={(id: SparkId) => {
            unlockSpark(activeGame, 'player', id, lang, fxBus);
            if (activeGame.gameOver) setOverlay('none');
            syncAfterMutation();
          }}
          onAdvanceEra={() => {
            if (advanceEra(activeGame, 'player', lang, fxBus)) {
              setOverlay('none');
              syncAfterMutation();
            }
          }}
          onClose={() => {
            sound.play('click');
            setOverlay('none');
          }}
        />
      )}

      {/* Diplomacy modal */}
      {screen === 'playing' && activeGame && overlay === 'diplomacy' && (
        <DiplomacyModal
          state={activeGame}
          lang={lang}
          onAction={(rivalId: FactionId, action) => {
            performDiplomacy(activeGame, rivalId, action, lang, fxBus);
            syncAfterMutation();
          }}
          onClose={() => {
            sound.play('click');
            setOverlay('none');
          }}
        />
      )}

      {/* Save / Load Chronicle slots */}
      {overlay === 'saveload' && (
        <SaveLoadModal
          lang={lang}
          canSave={screen === 'playing' && Boolean(activeGame)}
          defaultLabel={
            activeGame
              ? `${activeGame.factions.player.name} • ${L.eras[activeGame.factions.player.era].name} (${L.turnShort}${activeGame.turn})`
              : ''
          }
          slots={saveSlots}
          onSave={handleSaveSlot}
          onLoad={handleLoadSlot}
          onDelete={handleDeleteSlot}
          onClose={() => {
            sound.play('click');
            setOverlay('none');
          }}
        />
      )}

      {/* High Scores leaderboard */}
      {overlay === 'scores' && (
        <HighScoresModal
          lang={lang}
          scores={highScores}
          highlightId={highlightScoreId}
          onClose={() => {
            sound.play('click');
            setOverlay('none');
          }}
        />
      )}

      {/* Pause menu */}
      {screen === 'playing' && overlay === 'pause' && (
        <PauseModal
          lang={lang}
          muted={muted}
          onChangeLang={handleChangeLang}
          onToggleMute={handleToggleMute}
          onResume={() => {
            sound.play('click');
            setOverlay('none');
          }}
          onOpenSaveLoad={() => {
            sound.play('click');
            refreshSaves();
            setOverlay('saveload');
          }}
          onOpenScores={() => {
            sound.play('click');
            setHighScores(loadHighScores());
            setOverlay('scores');
          }}
          onRestart={() => startNewGame(lastConfig)}
          onMainMenu={() => {
            sound.play('click');
            if (activeGame && !activeGame.gameOver) {
              saveToSlot('autosave', L.autosave, activeGame, computeScore(activeGame, 'player').total);
              refreshSaves();
            }
            rendererRef.current?.resetVisuals();
            camRef.current = createInitialCamera(backdropStateRef.current!);
            setOverlay('none');
            setScreen('menu');
          }}
        />
      )}

      {/* Epoch Ascension celebration overlay */}
      {screen === 'playing' && activeGame && activeGame.pendingEraBanner !== null && (
        <EraBanner
          era={activeGame.pendingEraBanner}
          lang={lang}
          onDismiss={() => {
            sound.play('click');
            activeGame.pendingEraBanner = null;
            syncAfterMutation();
          }}
        />
      )}

      {/* Rich cursor-following parchment tooltip (map hexes + UI elements) */}
      <HoverTooltip
        state={activeGame}
        tileKey={tooltipTileKey}
        lang={lang}
        revision={uiTick}
        allowMapTip={
          screen === 'playing' &&
          overlay === 'none' &&
          !unitPopup &&
          !activeGame?.pendingEraBanner &&
          !activeGame?.gameOver
        }
      />

      {/* Victory / Defeat finale */}
      {screen === 'playing' && activeGame && activeGame.gameOver && overlay === 'none' && (
        <EndGameModal
          state={activeGame}
          lang={lang}
          onRestart={() => startNewGame(lastConfig)}
          onEndless={() => {
            sound.play('era_up');
            activeGame.endless = true;
            activeGame.gameOver = null;
            bumpUI();
          }}
          onOpenScores={() => {
            sound.play('click');
            setHighScores(loadHighScores());
            setOverlay('scores');
          }}
          onMainMenu={() => {
            sound.play('click');
            rendererRef.current?.resetVisuals();
            camRef.current = createInitialCamera(backdropStateRef.current!);
            setOverlay('none');
            setScreen('menu');
          }}
        />
      )}
    </div>
  );
}

export default App;
