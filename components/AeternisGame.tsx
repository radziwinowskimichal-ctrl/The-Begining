'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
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
} from '@/lib/game/types';
import {
  advanceEra,
  buyWithGold,
  computeScore,
  endTurn,
  enqueueResearch,
  enqueueSettlementProduction,
  evaluateEurekas,
  fireCityStrike,
  getNextAttentionTarget,
  getNextUnorderedUnit,
  moveQueuedProduction,
  moveQueuedResearch,
  normalizeResearch,
  packPaleolithicCamp,
  performDiplomacy,
  removeQueuedProduction,
  removeQueuedResearch,
  renameSettlement,
  setActiveResearch,
  setSettlementProduction,
  toggleSettlementWorkedTile,
  unlockSpark,
} from '@/lib/game/engine';
import { canPlaceBuildingOnTile } from '@/lib/game/engine';
import {
  getMapWorldBounds,
  hexKey,
  hexToWorld,
  offsetToAxial,
  pickTileAtWorld,
} from '@/lib/game/hex';
import { createBackdropState, generateWorld } from '@/lib/game/mapGen';
import { CameraState, createInitialCamera, DioramaRenderer } from '@/lib/game/renderer';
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
} from '@/lib/game/storage';
import { sound } from '@/lib/game/audio';
import { subscribeArtLoad } from '@/lib/game/art';
import { LOCALES } from '@/lib/game/i18n';
import { ERAS } from '@/lib/game/data';
import { useUnitOrders } from '@/hooks/useUnitOrders';
import { MainMenu } from './MainMenu';
import { GameHUD } from './GameHUD';
import { TechModal } from './TechModal';
import { SaveLoadModal } from './SaveLoadModal';
import { HighScoresModal } from './HighScoresModal';
import { DiplomacyModal } from './DiplomacyModal';
import { PauseModal } from './PauseModal';
import { EraBanner } from './EraBanner';
import { EndGameModal } from './EndGameModal';
import { HoverTooltip } from './HoverTooltip';
import { TutorialModal } from './TutorialModal';
import { UnitInspectModal } from './UnitInspectModal';
import { EncyclopediaModal } from './EncyclopediaModal';

type OverlayKind = 'none' | 'tech' | 'saveload' | 'scores' | 'diplomacy' | 'pause' | 'tutorial';

export interface PendingBuildingPlacement {
  cityId: string;
  buildingId: BuildingId;
  mode: 'set' | 'queue' | 'buy';
}

const MIN_ZOOM = 0.56;
const MAX_ZOOM = 1.85;

export function AeternisGame() {
  const [lang, setLang] = useState<Language>('pl');
  const [muted, setMuted] = useState<boolean>(false);
  const [screen, setScreen] = useState<'menu' | 'playing'>('menu');
  const [overlay, setOverlay] = useState<OverlayKind>('none');
  const [lastConfig, setLastConfig] = useState<GameConfig>({
    tribeId: 'solarii',
    mapSize: 'standard',
    difficulty: 'balanced',
  });
  const [saveSlots, setSaveSlots] = useState<Record<string, SaveSlotMeta | null>>({});
  const [highScores, setHighScores] = useState<HighScoreEntry[]>([]);
  const [highlightScoreId, setHighlightScoreId] = useState<string | undefined>(undefined);
  const [toasts, setToasts] = useState<ToastNotice[]>([]);
  const [uiTick, setUiTick] = useState(0);
  const [setup, setSetup] = useState(false);
  const [bookEra, setBookEra] = useState<EraId>(0);
  const [unitPopup, setUnitPopup] = useState<{ x: number; y: number } | null>(null);
  const [showYields, setShowYields] = useState<boolean>(true);
  const [tooltipTileKey, setTooltipTileKey] = useState<string | null>(null);
  const [pendingPlacement, setPendingPlacement] = useState<PendingBuildingPlacement | null>(null);
  const [inspectedUnitId, setInspectedUnitId] = useState<string | null>(null);
  const [encyclopediaOpen, setEncyclopediaOpen] = useState(false);
  const [encyclopediaEntryId, setEncyclopediaEntryId] = useState<string | null>(null);
  const [encyclopediaSeq, setEncyclopediaSeq] = useState(0);
  const [gameState, setGameState] = useState<GameState | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rendererRef = useRef<DioramaRenderer | null>(null);
  const backdropStateRef = useRef<GameState | null>(null);
  const gameStateRef = useRef<GameState | null>(null);
  const camRef = useRef<CameraState | null>(null);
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
  const screenRef = useRef(screen);
  const overlayRef = useRef(overlay);
  const showYieldsRef = useRef(showYields);
  const pendingPlacementRef = useRef<PendingBuildingPlacement | null>(pendingPlacement);
  const inspectedUnitIdRef = useRef<string | null>(inspectedUnitId);
  const encyclopediaOpenRef = useRef<boolean>(encyclopediaOpen);
  const forceRepaintRef = useRef<boolean>(false);

  useLayoutEffect(() => {
    langRef.current = lang;
    screenRef.current = screen;
    overlayRef.current = overlay;
    showYieldsRef.current = showYields;
    pendingPlacementRef.current = pendingPlacement;
    inspectedUnitIdRef.current = inspectedUnitId;
    encyclopediaOpenRef.current = encyclopediaOpen;
    forceRepaintRef.current = true;
  }, [lang, screen, overlay, showYields, pendingPlacement, inspectedUnitId, encyclopediaOpen]);

  const openEncyclopedia = useCallback((entryId?: string | null) => {
    sound.play('click');
    setEncyclopediaEntryId(entryId ?? null);
    setEncyclopediaSeq((n) => n + 1);
    setEncyclopediaOpen(true);
  }, []);

  const getRenderer = useCallback(() => {
    if (!rendererRef.current) rendererRef.current = new DioramaRenderer();
    return rendererRef.current;
  }, []);

  const getBackdrop = useCallback(() => {
    if (!backdropStateRef.current) backdropStateRef.current = createBackdropState();
    return backdropStateRef.current;
  }, []);

  const getCam = useCallback(() => {
    if (!camRef.current) camRef.current = createInitialCamera(getBackdrop());
    return camRef.current;
  }, [getBackdrop]);

  const bumpUI = useCallback(() => {
    forceRepaintRef.current = true;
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

  // Sync <title>, <html lang>, and <body data-state>
  useEffect(() => {
    const L = LOCALES[lang];
    document.documentElement.lang = lang;
    document.title = L.subtitle;
  }, [lang]);

  useEffect(() => {
    document.body.dataset.state = screen === 'playing' ? 'playing' : setup ? 'setup' : 'title';
  }, [screen, setup]);

  const playerEraForMusic: EraId = screen === 'playing' ? (gameState?.factions.player.era ?? 0) : 0;

  useEffect(() => {
    sound.setMusicScene(screen === 'menu' ? 'menu' : 'playing', playerEraForMusic);
  }, [screen, playerEraForMusic]);

  useEffect(() => {
    const unlockAudio = () => sound.unlock();
    const onVisibility = () => sound.setVisibilityHidden(document.hidden);
    window.addEventListener('pointerdown', unlockAudio, { passive: true });
    window.addEventListener('keydown', unlockAudio, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pointerdown', unlockAudio);
      window.removeEventListener('keydown', unlockAudio);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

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
      if (!next) {
        sound.unlock();
        sound.play('click');
      }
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
      const cam = getCam();
      const p = hexToWorld(coord.q, coord.r);
      cam.targetX = p.x;
      cam.targetY = p.y;
      cam.vx = 0;
      cam.vy = 0;
      clampCamera(st, cam);
      forceRepaintRef.current = true;
    },
    [clampCamera, getCam]
  );

  const focusCityView = useCallback(
    (coord: HexCoord) => {
      const st = gameStateRef.current;
      if (!st) return;
      const cam = getCam();
      const p = hexToWorld(coord.q, coord.r);
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
      const desktopDrawer = vw >= 900;
      const idealZoom = desktopDrawer ? 1.38 : vw >= 640 ? 1.16 : 0.94;
      cam.targetZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, idealZoom));
      cam.targetX = p.x + (desktopDrawer ? 165 / cam.targetZoom : 0);
      cam.targetY = p.y + (desktopDrawer ? 12 / cam.targetZoom : 115 / cam.targetZoom);
      cam.vx = 0;
      cam.vy = 0;
      clampCamera(st, cam);
      forceRepaintRef.current = true;
    },
    [clampCamera, getCam]
  );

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
        const cam = getCam();
        cam.shake = Math.min(16, Math.max(cam.shake, amount));
      },
      onFlash: (color, alpha) => {
        const cam = getCam();
        cam.flashColor = color;
        cam.flashAlpha = alpha;
      },
      onFocus: (coord) => focusCoord(coord),
      onSfx: (name) => sound.play(name),
      onToast: (text, tone) => pushToast(text, tone),
    }),
    [focusCoord, getCam, pushToast]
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
      setGameState(fresh);
      setLastConfig({ tribeId: config.tribeId, mapSize: config.mapSize, difficulty: config.difficulty });
      const renderer = getRenderer();
      renderer.resetVisuals();
      renderer.syncImmediate(fresh);
      camRef.current = createInitialCamera(fresh);
      setToasts([]);
      setOverlay('none');
      setHighlightScoreId(undefined);
      setUnitPopup(null);
      setTooltipTileKey(null);
      setPendingPlacement(null);
      setInspectedUnitId(null);
      setScreen('playing');
      setSetup(false);
      saveToSlot('autosave', LOCALES[langRef.current].autosave, fresh, computeScore(fresh, 'player').total);
      refreshSaves();
      bumpUI();
    },
    [bumpUI, getRenderer, refreshSaves]
  );

  // Hydrate localStorage settings & saved campaigns on client mount (plus optional ?autostart=1)
  useEffect(() => {
    const id = window.setTimeout(() => {
      const storedLang = loadLanguage();
      const storedMuted = loadMuted();
      const storedYields = loadShowYields();
      langRef.current = storedLang;
      sound.setMuted(storedMuted);
      setLang(storedLang);
      setMuted(storedMuted);
      setShowYields(storedYields);
      setSaveSlots(listSaveSlots());
      setHighScores(loadHighScores());
      if (new URLSearchParams(window.location.search).get('autostart') === '1') {
        startNewGame({ tribeId: 'solarii', mapSize: 'standard', difficulty: 'balanced' });
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, [startNewGame]);

  const handleLoadSlot = useCallback(
    (slotId: string) => {
      const loaded = loadFromSlot(slotId);
      if (!loaded) {
        sound.play('error');
        return;
      }
      sound.play('select');
      Object.values(loaded.factions).forEach(normalizeResearch);
      evaluateEurekas(loaded, 'player', langRef.current);
      gameStateRef.current = loaded;
      setGameState(loaded);
      setLastConfig({
        tribeId: loaded.config.tribeId,
        mapSize: loaded.config.mapSize,
        difficulty: loaded.config.difficulty,
      });
      const renderer = getRenderer();
      renderer.resetVisuals();
      renderer.syncImmediate(loaded);
      camRef.current = createInitialCamera(loaded);
      setOverlay('none');
      setUnitPopup(null);
      setTooltipTileKey(null);
      setPendingPlacement(null);
      setScreen('playing');
      setSetup(false);
      pushToast(LOCALES[langRef.current].loadedOk, 'emerald');
      bumpUI();
    },
    [bumpUI, getRenderer, pushToast]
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
    setUnitPopup(null);
    setTooltipTileKey(null);
    setPendingPlacement(null);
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
    setPendingPlacement(null);
    if (next.kind === 'unit') {
      st.selectedUnitId = next.unit.id;
      st.selectedSettlementId = null;
      st.selectedHexKey = hexKey(next.unit.q, next.unit.r);
      focusCoord(next.unit);
    } else {
      st.selectedSettlementId = next.settlement.id;
      st.selectedUnitId = null;
      st.selectedHexKey = hexKey(next.settlement.q, next.settlement.r);
      focusCityView(next.settlement);
    }
    bumpUI();
    return true;
  }, [bumpUI, focusCityView, focusCoord]);

  const focusNextUnitAfterOrder = useCallback(
    (orderedUnitId?: string): void => {
      const st = gameStateRef.current;
      if (!st) return;
      setUnitPopup(null);
      setTooltipTileKey(null);
      setPendingPlacement(null);
      const nextUnit = getNextUnorderedUnit(st, orderedUnitId);
      st.selectedSettlementId = null;
      if (nextUnit) {
        st.selectedUnitId = nextUnit.id;
        st.selectedHexKey = hexKey(nextUnit.q, nextUnit.r);
        sound.play('select');
        focusCoord(nextUnit);
      } else {
        st.selectedUnitId = null;
        st.selectedHexKey = null;
      }
      syncAfterMutation();
    },
    [focusCoord, syncAfterMutation]
  );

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

  const activeGame = screen === 'playing' ? gameState : null;
  const {
    view: ordersView,
    viewRef: orders,
    hoveredKey: hoveredKeyRef,
    hover,
    reset: resetOrders,
    command,
    commit,
  } = useUnitOrders(activeGame, uiTick, lang, fxBus, syncAfterMutation, focusNextUnitAfterOrder);

  const openOverlay = useCallback(
    (next: OverlayKind) => {
      setUnitPopup(null);
      setTooltipTileKey(null);
      setPendingPlacement(null);
      setInspectedUnitId(null);
      resetOrders();
      setOverlay(next);
    },
    [resetOrders]
  );

  const screenToWorld = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const cam = getCam();
      return {
        x: (clientX - rect.left - rect.width * 0.5) / cam.zoom + cam.x,
        y: (clientY - rect.top - rect.height * 0.5) / cam.zoom + cam.y,
      };
    },
    [getCam]
  );

  const executeBuildingPlacementAtHex = useCallback(
    (placement: PendingBuildingPlacement, tileKey: string): boolean => {
      const st = gameStateRef.current;
      if (!st) return false;
      const city = st.settlements.find((s) => s.id === placement.cityId && s.ownerId === 'player');
      if (!city) {
        setPendingPlacement(null);
        return false;
      }
      const tile = st.tiles[tileKey];
      const excludeProducing = placement.mode !== 'queue';
      if (!tile || tile.vis === 0 || tile.settlementId !== city.id || tile.ownerId !== 'player') {
        sound.play('error');
        pushToast(LOCALES[langRef.current].placeNotOwnedWarn, 'crimson');
        return false;
      }
      if (!canPlaceBuildingOnTile(st, city, tile.key, excludeProducing)) {
        sound.play('error');
        pushToast(LOCALES[langRef.current].placeHexFullWarn, 'crimson');
        return false;
      }

      let ok = false;
      if (placement.mode === 'set') {
        ok = setSettlementProduction(st, city.id, 'building', placement.buildingId, fxBus, tile.key);
      } else if (placement.mode === 'queue') {
        ok = enqueueSettlementProduction(st, city.id, 'building', placement.buildingId, fxBus, tile.key);
      } else {
        ok = buyWithGold(st, city.id, 'building', placement.buildingId, langRef.current, fxBus, tile.key);
      }
      if (!ok) return false;

      setPendingPlacement(null);
      fxBus.onBurst?.(tile, 'sparkle');
      syncAfterMutation();
      return true;
    },
    [fxBus, pushToast, syncAfterMutation]
  );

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

      const activePlacement = pendingPlacementRef.current;
      if (activePlacement && st.selectedSettlementId === activePlacement.cityId) {
        if (context || !tile || tile.vis === 0) {
          setPendingPlacement(null);
          sound.play('click');
          bumpUI();
          return;
        }
        executeBuildingPlacementAtHex(activePlacement, tile.key);
        return;
      }

      const activeCityView = st.selectedSettlementId
        ? st.settlements.find((s) => s.id === st.selectedSettlementId && s.ownerId === 'player') ?? null
        : null;

      if (activeCityView && !context && tile && tile.vis > 0) {
        const centerKey = hexKey(activeCityView.q, activeCityView.r);
        if (tile.settlementId === activeCityView.id && tile.ownerId === 'player') {
          if (tile.key !== centerKey) {
            toggleSettlementWorkedTile(st, activeCityView.id, tile.key, fxBus);
            bumpUI();
          }
          return;
        }
        const otherPlayerCity = st.settlements.find((s) => s.ownerId === 'player' && s.q === tile.q && s.r === tile.r);
        if (otherPlayerCity) {
          setPendingPlacement(null);
          st.selectedSettlementId = otherPlayerCity.id;
          st.selectedUnitId = null;
          st.selectedHexKey = tile.key;
          focusCityView(otherPlayerCity);
          sound.play('select');
          bumpUI();
          return;
        }
        // Clicking outside this city exits City View cleanly back to strategic map
        setPendingPlacement(null);
        st.selectedSettlementId = null;
        st.selectedHexKey = tile.key;
        const unitOutside = st.units.find((u) => u.q === tile.q && u.r === tile.r && (u.ownerId === 'player' || tile.vis === 2));
        st.selectedUnitId = unitOutside ? unitOutside.id : null;
        sound.play(unitOutside?.ownerId === 'player' ? 'select' : 'click');
        bumpUI();
        return;
      }

      if (!tile || tile.vis === 0) {
        setPendingPlacement(null);
        st.selectedUnitId = null;
        st.selectedSettlementId = null;
        st.selectedHexKey = null;
        resetOrders();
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

      if (!context && unitHere && cityHere && unitHere.ownerId === 'player' && cityHere.ownerId === 'player') {
        if (st.selectedUnitId === unitHere.id) {
          st.selectedUnitId = null;
          st.selectedSettlementId = cityHere.id;
          focusCityView(cityHere);
        } else {
          st.selectedSettlementId = null;
          st.selectedUnitId = unitHere.id;
        }
        setPendingPlacement(null);
        st.selectedHexKey = key;
        resetOrders();
        sound.play('select');
        bumpUI();
        return;
      }

      if (unitHere && unitHere.ownerId === 'player') {
        setPendingPlacement(null);
        st.selectedUnitId = unitHere.id;
        st.selectedSettlementId = null;
        st.selectedHexKey = key;
        sound.play('select');
      } else if (cityHere && cityHere.ownerId === 'player') {
        setPendingPlacement(null);
        st.selectedSettlementId = cityHere.id;
        st.selectedUnitId = null;
        st.selectedHexKey = key;
        focusCityView(cityHere);
        sound.play('select');
      } else {
        setPendingPlacement(null);
        st.selectedUnitId = unitHere ? unitHere.id : null;
        st.selectedSettlementId = cityHere ? cityHere.id : null;
        st.selectedHexKey = key;
        sound.play('click');
      }
      resetOrders();
      bumpUI();
    },
    [bumpUI, commit, executeBuildingPlacementAtHex, focusCityView, fxBus, orders, resetOrders, screenToWorld]
  );

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const st = gameStateRef.current;
    if (e.button !== 0 || screen !== 'playing' || !st || overlay !== 'none') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    const d = dragRef.current;
    const cam = getCam();
    if (pointersRef.current.size === 1) {
      if (orders.current?.mode) {
        const w = screenToWorld(e.clientX, e.clientY);
        hover(pickTileAtWorld(st, w.x, w.y)?.key ?? null);
      }
      d.active = true;
      d.startX = e.clientX;
      d.startY = e.clientY;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.moved = false;
      d.lastTime = performance.now();
      d.vx = d.vy = 0;
      cam.vx = 0;
      cam.vy = 0;
      cam.targetX = cam.x;
      cam.targetY = cam.y;
      cam.targetZoom = cam.zoom;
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
    const cam = getCam();

    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const midX = (a.x + b.x) * 0.5;
      const midY = (a.y + b.y) * 0.5;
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
      d.vx = Math.min(840, Math.max(-840, (-dx * 0.28) / cam.zoom / dt));
      d.vy = Math.min(840, Math.max(-840, (-dy * 0.28) / cam.zoom / dt));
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
      const cam = getCam();
      if (d.active && !d.moved && e.type === 'pointerup') {
        handleHexInteract(e.clientX, e.clientY);
      } else if (d.moved && e.type === 'pointerup' && performance.now() - d.lastTime < 75) {
        cam.vx = d.vx;
        cam.vy = d.vy;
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
    const cam = getCam();
    const beforeX = (e.clientX - rect.left - rect.width * 0.5) / cam.targetZoom + cam.targetX;
    const beforeY = (e.clientY - rect.top - rect.height * 0.5) / cam.targetZoom + cam.targetY;
    const factor = e.deltaY < 0 ? 1.13 : 0.88;
    const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, cam.targetZoom * factor));
    cam.targetZoom = nextZoom;
    cam.targetX = beforeX - (e.clientX - rect.left - rect.width * 0.5) / nextZoom;
    cam.targetY = beforeY - (e.clientY - rect.top - rect.height * 0.5) / nextZoom;
    clampCamera(st, cam);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        if (e.key === 'Escape') {
          if (encyclopediaOpenRef.current) setEncyclopediaOpen(false);
          else openOverlay('none');
        }
        return;
      }

      const k = e.key.toLowerCase();
      if (!e.ctrlKey && !e.metaKey) keysDownRef.current.add(k);
      if (e.repeat && !k.startsWith('arrow')) return;

      if (screenRef.current !== 'playing') {
        if (e.key === 'Escape') {
          if (encyclopediaOpenRef.current) setEncyclopediaOpen(false);
          else if (overlayRef.current !== 'none') openOverlay('none');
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
        if (encyclopediaOpenRef.current) {
          setEncyclopediaOpen(false);
        } else if (inspectedUnitIdRef.current) {
          setInspectedUnitId(null);
        } else if (overlayRef.current !== 'none') {
          openOverlay('none');
        } else if (pendingPlacementRef.current) {
          setPendingPlacement(null);
          bumpUI();
        } else if (orders.current?.mode) {
          resetOrders();
        } else if (st.selectedUnitId || st.selectedSettlementId || st.selectedHexKey) {
          st.selectedUnitId = null;
          st.selectedSettlementId = null;
          st.selectedHexKey = null;
          bumpUI();
        } else {
          openOverlay('pause');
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
        openOverlay(overlayRef.current === 'tech' ? 'none' : 'tech');
        return;
      }
      if (k === 's' && (e.ctrlKey || e.metaKey || overlayRef.current === 'saveload')) {
        e.preventDefault();
        sound.play('click');
        refreshSaves();
        openOverlay(overlayRef.current === 'saveload' ? 'none' : 'saveload');
        return;
      }

      if (overlayRef.current !== 'none') return;

      const cam = getCam();
      if (orders.current?.mode && k.startsWith('arrow')) {
        e.preventDefault();
        keysDownRef.current.delete(k);
        const origin = st.tiles[hoveredKeyRef.current ?? st.selectedHexKey ?? ''];
        if (!origin) return;
        const row = origin.r + Math.floor(origin.q / 2);
        const dest = offsetToAxial(
          origin.q + Number(k === 'arrowright') - Number(k === 'arrowleft'),
          row + Number(k === 'arrowdown') - Number(k === 'arrowup')
        );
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
        cam.targetZoom = Math.min(MAX_ZOOM, cam.targetZoom * 1.18);
      } else if (e.key === '-') {
        cam.targetZoom = Math.max(MIN_ZOOM, cam.targetZoom * 0.84);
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
    command,
    commit,
    focusCoord,
    focusNextAttention,
    getCam,
    handleFocusHome,
    handleForceEndTurn,
    handlePrimaryTurnButton,
    handleToggleMute,
    handleToggleYields,
    hover,
    hoveredKeyRef,
    openOverlay,
    orders,
    refreshSaves,
    resetOrders,
    syncAfterMutation,
  ]);

  useEffect(() => {
    if (screen === 'menu' && !setup) return;
    let rafId = 0;
    let lastTs = performance.now();
    let hasDrawnOnce = false;
    forceRepaintRef.current = true;
    const triggerRepaint = () => {
      forceRepaintRef.current = true;
    };
    const activeRenderer = getRenderer();
    activeRenderer.setOnAssetLoad(triggerRepaint);
    const unsubArt = subscribeArtLoad(triggerRepaint);

    const frame = (ts: number) => {
      rafId = requestAnimationFrame(frame);
      if (document.hidden) {
        lastTs = ts;
        return;
      }
      const canvas = canvasRef.current;
      if (!canvas) return;

      const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      const timeSec = ts / 1000;

      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      const sizeChanged =
        canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr);
      if (sizeChanged) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      } else if (
        hasDrawnOnce &&
        (overlayRef.current !== 'none' || encyclopediaOpenRef.current || Boolean(inspectedUnitIdRef.current)) &&
        !forceRepaintRef.current
      ) {
        return;
      }
      forceRepaintRef.current = false;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const renderer = getRenderer();
      const cam = getCam();
      const isMenu = screenRef.current === 'menu';
      const activeState = isMenu ? getBackdrop() : gameStateRef.current;
      if (!activeState) return;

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
      const selCityView =
        !isMenu && activeState.selectedSettlementId
          ? activeState.settlements.find((s) => s.id === activeState.selectedSettlementId && s.ownerId === 'player') ?? null
          : null;
      const activePlacementForRender =
        selCityView && pendingPlacementRef.current?.cityId === selCityView.id
          ? pendingPlacementRef.current
          : null;

      renderer.render(
        ctx,
        w,
        h,
        activeState,
        cam,
        hoveredKeyRef.current,
        timeSec,
        isMenu,
        orders.current,
        showYieldsRef.current,
        langRef.current,
        selCityView
          ? {
              settlementId: selCityView.id,
              placingBuildingId: activePlacementForRender?.buildingId ?? null,
              placingExcludeProducing: activePlacementForRender?.mode !== 'queue',
            }
          : null
      );
      hasDrawnOnce = true;
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      unsubArt();
      activeRenderer.setOnAssetLoad(undefined);
    };
  }, [clampCamera, getBackdrop, getCam, getRenderer, hoveredKeyRef, orders, screen, setup]);

  const latestSave = useMemo(() => {
    let latest: SaveSlotMeta | null = null;
    for (const meta of Object.values(saveSlots)) {
      if (meta && (!latest || meta.savedAt > latest.savedAt)) {
        latest = meta;
      }
    }
    return latest;
  }, [saveSlots]);

  const inspectedUnit =
    screen === 'playing' && activeGame && overlay === 'none' && inspectedUnitId
      ? activeGame.units.find((u) => u.id === inspectedUnitId) ?? null
      : null;

  const handleCenterInspectedUnit = useCallback(
    (unitId: string) => {
      const st = gameStateRef.current;
      const target = st?.units.find((u) => u.id === unitId);
      if (target) focusCoord(target);
      sound.play('click');
      setInspectedUnitId(null);
    },
    [focusCoord]
  );

  const L = LOCALES[lang];
  const palette = ERAS[activeGame?.factions.player.era ?? 2];

  return (
    <div
      className="relative w-full h-full overflow-hidden"
      style={{
        background: `radial-gradient(circle at 16% 12%, #fff5cc33, transparent 72vmax), linear-gradient(155deg, ${palette.seaTop}, ${palette.seaBottom})`,
      }}
    >
      <canvas
        ref={canvasRef}
        data-testid="game-canvas"
        className={`block w-full h-full touch-none active:cursor-grabbing ${ordersView?.mode || pendingPlacement ? 'cursor-crosshair' : 'cursor-grab'}`}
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

      <div
        className="absolute inset-0 pointer-events-none"
        aria-hidden="true"
        style={{
          background: `radial-gradient(circle, transparent 34vmin, #1a140e38 78vmax), ${palette.warmTint}`,
        }}
      />

      <AnimatePresence mode="wait">
        {screen === 'menu' ? (
          <motion.div
            key="menu"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="contents"
          >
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
                openOverlay('tech');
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
                openOverlay('saveload');
              }}
              onOpenTutorial={() => {
                sound.play('click');
                openOverlay('tutorial');
              }}
              onOpenScores={() => {
                sound.play('click');
                setHighScores(loadHighScores());
                openOverlay('scores');
              }}
              onOpenEncyclopedia={() => openEncyclopedia()}
            />
          </motion.div>
        ) : (
          activeGame && (
            <motion.div
              key="playing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="contents"
            >
              <GameHUD
                state={activeGame}
                lang={lang}
                muted={muted}
                toasts={toasts}
                onOpenTech={() => {
                  sound.play('click');
                  openOverlay('tech');
                }}
                onOpenDiplomacy={() => {
                  sound.play('click');
                  openOverlay('diplomacy');
                }}
                onOpenEncyclopedia={() => openEncyclopedia()}
                onOpenSave={() => {
                  sound.play('click');
                  refreshSaves();
                  openOverlay('saveload');
                }}
                onOpenPause={() => {
                  sound.play('click');
                  openOverlay('pause');
                }}
                onToggleMute={handleToggleMute}
                onFocusHome={handleFocusHome}
                onDismissTutorial={() => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  st.tutorialStep = 4;
                  sound.play('click');
                  bumpUI();
                }}
                onSelectUnitOnTile={(unitId) => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  const unit = st.units.find((u) => u.id === unitId);
                  setPendingPlacement(null);
                  st.selectedUnitId = unitId;
                  st.selectedSettlementId = null;
                  if (unit) {
                    st.selectedHexKey = hexKey(unit.q, unit.r);
                    focusCoord(unit);
                  }
                  resetOrders();
                  sound.play('select');
                  bumpUI();
                }}
                onFocusUnit={(unitId) => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  const unit = st.units.find((u) => u.id === unitId);
                  if (!unit) return;
                  setUnitPopup(null);
                  setTooltipTileKey(null);
                  focusCoord(unit);
                  setInspectedUnitId(unit.id);
                  sound.play('select');
                }}
                onSelectCityOnTile={(cityId) => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  const city = st.settlements.find((c) => c.id === cityId);
                  setUnitPopup(null);
                  setPendingPlacement(null);
                  st.selectedSettlementId = cityId;
                  st.selectedUnitId = null;
                  if (city) {
                    st.selectedHexKey = hexKey(city.q, city.r);
                    focusCityView(city);
                  }
                  resetOrders();
                  sound.play('select');
                  bumpUI();
                }}
                onClearSelection={() => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  setUnitPopup(null);
                  setPendingPlacement(null);
                  st.selectedUnitId = null;
                  st.selectedSettlementId = null;
                  st.selectedHexKey = null;
                  resetOrders();
                  sound.play('click');
                  bumpUI();
                }}
                orders={ordersView}
                unitPopup={unitPopup}
                pendingPlacement={pendingPlacement}
                onStartBuildingPlacement={(cityId, buildingId, mode) => {
                  const cur = pendingPlacementRef.current;
                  if (cur && cur.cityId === cityId && cur.buildingId === buildingId && cur.mode === mode) {
                    setPendingPlacement(null);
                    sound.play('click');
                  } else {
                    setPendingPlacement({ cityId, buildingId, mode });
                    sound.play('select');
                  }
                  bumpUI();
                }}
                onCancelBuildingPlacement={() => {
                  setPendingPlacement(null);
                  sound.play('click');
                  bumpUI();
                }}
                onPlaceBuildingAtHex={(tileKey) => {
                  const cur = pendingPlacementRef.current;
                  if (cur) executeBuildingPlacementAtHex(cur, tileKey);
                }}
                onRenameCity={(cityId, newName) => {
                  const st = gameStateRef.current;
                  if (!st) return false;
                  const ok = renameSettlement(st, cityId, newName, fxBus);
                  if (ok) syncAfterMutation();
                  return ok;
                }}
                onUnitAction={(action) => {
                  setUnitPopup(null);
                  setInspectedUnitId(null);
                  command(action);
                }}
                onPackCamp={(cityId) => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  setPendingPlacement(null);
                  packPaleolithicCamp(st, cityId, lang, fxBus);
                  syncAfterMutation();
                }}
                onCityStrike={(cityId) => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  fireCityStrike(st, cityId, lang, fxBus);
                  syncAfterMutation();
                }}
                onToggleWorkedTile={(cityId, tileKey) => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  toggleSettlementWorkedTile(st, cityId, tileKey, fxBus);
                  bumpUI();
                }}
                onFocusCity={(cityId) => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  const city = st.settlements.find((c) => c.id === cityId);
                  if (!city) return;
                  setUnitPopup(null);
                  setPendingPlacement(null);
                  st.selectedSettlementId = city.id;
                  st.selectedUnitId = null;
                  st.selectedHexKey = hexKey(city.q, city.r);
                  resetOrders();
                  focusCityView(city);
                  sound.play('select');
                  bumpUI();
                }}
                onSetProduction={(cityId: string, kind: 'unit' | 'building', id: UnitType | BuildingId, targetHexKey?: string) => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  setPendingPlacement(null);
                  setSettlementProduction(st, cityId, kind, id, fxBus, targetHexKey);
                  bumpUI();
                }}
                onEnqueueProduction={(cityId: string, kind: 'unit' | 'building', id: UnitType | BuildingId, targetHexKey?: string) => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  setPendingPlacement(null);
                  enqueueSettlementProduction(st, cityId, kind, id, fxBus, targetHexKey);
                  bumpUI();
                }}
                onRemoveQueued={(cityId: string, index: number) => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  removeQueuedProduction(st, cityId, index, fxBus);
                  bumpUI();
                }}
                onMoveQueued={(cityId: string, index: number, delta: -1 | 1) => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  moveQueuedProduction(st, cityId, index, delta, fxBus);
                  bumpUI();
                }}
                onConfirmProduction={() => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  setPendingPlacement(null);
                  st.selectedSettlementId = null;
                  st.selectedHexKey = null;
                  sound.play('click');
                  bumpUI();
                }}
                onBuyWithGold={(cityId: string, kind: 'unit' | 'building', id: UnitType | BuildingId, targetHexKey?: string) => {
                  const st = gameStateRef.current;
                  if (!st) return;
                  setPendingPlacement(null);
                  buyWithGold(st, cityId, kind, id, lang, fxBus, targetHexKey);
                  syncAfterMutation();
                }}
                onPrimaryTurnButton={() => {
                  setUnitPopup(null);
                  setPendingPlacement(null);
                  setInspectedUnitId(null);
                  resetOrders();
                  handlePrimaryTurnButton();
                }}
                onForceEndTurn={() => {
                  setInspectedUnitId(null);
                  handleForceEndTurn();
                }}
                showYields={showYields}
                onToggleYields={handleToggleYields}
                onZoomIn={() => {
                  sound.play('click');
                  const cam = getCam();
                  cam.targetZoom = Math.min(MAX_ZOOM, cam.targetZoom * 1.2);
                }}
                onZoomOut={() => {
                  sound.play('click');
                  const cam = getCam();
                  cam.targetZoom = Math.max(MIN_ZOOM, cam.targetZoom * 0.82);
                }}
              />
            </motion.div>
          )
        )}
      </AnimatePresence>

      {screen === 'menu' && overlay === 'tutorial' && (
        <TutorialModal
          lang={lang}
          onClose={() => {
            sound.play('click');
            openOverlay('none');
          }}
          onStart={() => {
            sound.play('found');
            openOverlay('none');
            setSetup(true);
          }}
        />
      )}

      {screen === 'menu' && overlay === 'tech' && (
        <TechModal
          lang={lang}
          initialEra={bookEra}
          onOpenEncyclopedia={(entryId) => openEncyclopedia(entryId)}
          onClose={() => openOverlay('none')}
        />
      )}

      {screen === 'playing' && activeGame && overlay === 'tech' && (
        <TechModal
          state={activeGame}
          lang={lang}
          onOpenEncyclopedia={(entryId) => openEncyclopedia(entryId)}
          onUnlockSpark={(id: SparkId) => {
            const st = gameStateRef.current;
            if (!st) return;
            unlockSpark(st, 'player', id, lang, fxBus);
            if (st.gameOver) openOverlay('none');
            syncAfterMutation();
          }}
          onSetResearch={(id: SparkId) => {
            const st = gameStateRef.current;
            if (!st) return;
            setActiveResearch(st, 'player', id, lang, fxBus);
            if (st.gameOver) openOverlay('none');
            syncAfterMutation();
          }}
          onEnqueueResearch={(id: SparkId) => {
            const st = gameStateRef.current;
            if (!st) return;
            enqueueResearch(st, 'player', id, lang, fxBus);
            if (st.gameOver) openOverlay('none');
            syncAfterMutation();
          }}
          onRemoveResearch={(index: number) => {
            const st = gameStateRef.current;
            if (!st) return;
            removeQueuedResearch(st, 'player', index, fxBus);
            syncAfterMutation();
          }}
          onMoveResearch={(index: number, delta: -1 | 1) => {
            const st = gameStateRef.current;
            if (!st) return;
            moveQueuedResearch(st, 'player', index, delta, fxBus);
            syncAfterMutation();
          }}
          onAdvanceEra={() => {
            const st = gameStateRef.current;
            if (!st) return;
            if (advanceEra(st, 'player', lang, fxBus)) {
              openOverlay('none');
              syncAfterMutation();
            }
          }}
          onClose={() => {
            sound.play('click');
            openOverlay('none');
          }}
        />
      )}

      {screen === 'playing' && activeGame && overlay === 'diplomacy' && (
        <DiplomacyModal
          state={activeGame}
          lang={lang}
          onAction={(rivalId: FactionId, action) => {
            const st = gameStateRef.current;
            if (!st) return;
            performDiplomacy(st, rivalId, action, lang, fxBus);
            syncAfterMutation();
          }}
          onClose={() => {
            sound.play('click');
            openOverlay('none');
          }}
        />
      )}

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
            openOverlay('none');
          }}
        />
      )}

      {overlay === 'scores' && (
        <HighScoresModal
          lang={lang}
          scores={highScores}
          highlightId={highlightScoreId}
          onClose={() => {
            sound.play('click');
            openOverlay('none');
          }}
        />
      )}

      {screen === 'playing' && overlay === 'pause' && (
        <PauseModal
          lang={lang}
          muted={muted}
          onChangeLang={handleChangeLang}
          onToggleMute={handleToggleMute}
          onResume={() => {
            sound.play('click');
            openOverlay('none');
          }}
          onOpenSaveLoad={() => {
            sound.play('click');
            refreshSaves();
            openOverlay('saveload');
          }}
          onOpenEncyclopedia={() => {
            openOverlay('none');
            openEncyclopedia();
          }}
          onOpenScores={() => {
            sound.play('click');
            setHighScores(loadHighScores());
            openOverlay('scores');
          }}
          onRestart={() => startNewGame(lastConfig)}
          onMainMenu={() => {
            sound.play('click');
            const st = gameStateRef.current;
            if (st && !st.gameOver) {
              saveToSlot('autosave', L.autosave, st, computeScore(st, 'player').total);
              refreshSaves();
            }
            rendererRef.current?.resetVisuals();
            camRef.current = createInitialCamera(getBackdrop());
            openOverlay('none');
            setScreen('menu');
          }}
        />
      )}

      {screen === 'playing' && activeGame && activeGame.pendingEraBanner !== null && (
        <EraBanner
          era={activeGame.pendingEraBanner}
          lang={lang}
          onDismiss={() => {
            const st = gameStateRef.current;
            if (!st) return;
            sound.play('click');
            st.pendingEraBanner = null;
            syncAfterMutation();
          }}
        />
      )}

      {activeGame && inspectedUnit && (
        <UnitInspectModal
          key={inspectedUnit.id}
          state={activeGame}
          unit={inspectedUnit}
          lang={lang}
          onCenterOnUnit={handleCenterInspectedUnit}
          onOpenEncyclopedia={(entryId) => openEncyclopedia(entryId)}
          onPlayFlourishSfx={() => sound.play('select')}
          onClose={() => {
            sound.play('click');
            setInspectedUnitId(null);
          }}
        />
      )}

      {encyclopediaOpen && (
        <EncyclopediaModal
          key={encyclopediaSeq}
          open={encyclopediaOpen}
          initialEntryId={encyclopediaEntryId}
          state={screen === 'playing' ? activeGame : null}
          lang={lang}
          onClose={() => {
            sound.play('click');
            setEncyclopediaOpen(false);
          }}
        />
      )}

      <HoverTooltip
        state={activeGame}
        tileKey={tooltipTileKey}
        lang={lang}
        revision={uiTick}
        allowMapTip={
          screen === 'playing' &&
          overlay === 'none' &&
          !encyclopediaOpen &&
          !inspectedUnitId &&
          !unitPopup &&
          !activeGame?.pendingEraBanner &&
          !activeGame?.gameOver
        }
        placingCityId={
          pendingPlacement && activeGame?.selectedSettlementId === pendingPlacement.cityId
            ? pendingPlacement.cityId
            : null
        }
        placingBuildingId={
          pendingPlacement && activeGame?.selectedSettlementId === pendingPlacement.cityId
            ? pendingPlacement.buildingId
            : null
        }
        placingMode={
          pendingPlacement && activeGame?.selectedSettlementId === pendingPlacement.cityId
            ? pendingPlacement.mode
            : null
        }
      />

      {screen === 'playing' && activeGame && activeGame.gameOver && overlay === 'none' && (
        <EndGameModal
          state={activeGame}
          lang={lang}
          onRestart={() => startNewGame(lastConfig)}
          onEndless={() => {
            const st = gameStateRef.current;
            if (!st) return;
            sound.play('era_up');
            st.endless = true;
            st.gameOver = null;
            bumpUI();
          }}
          onOpenScores={() => {
            sound.play('click');
            setHighScores(loadHighScores());
            openOverlay('scores');
          }}
          onMainMenu={() => {
            sound.play('click');
            rendererRef.current?.resetVisuals();
            camRef.current = createInitialCamera(getBackdrop());
            openOverlay('none');
            setScreen('menu');
          }}
        />
      )}
    </div>
  );
}
