import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { UnitAction } from '@/components/UnitMenu';
import { getEffectiveUnitDef } from '@/lib/game/data';
import {
  attackSettlement,
  attackUnit,
  buildImprovement,
  cancelOrders,
  establishTradeRoute,
  fortifyUnit,
  foundSettlement,
  orderMarch,
  performForage,
  toggleAutoExplore,
} from '@/lib/game/engine';
import { attackTargets, hexKey, planRoutes, type MarchRoutes, type OrderMode, type OrderView } from '@/lib/game/hex';
import { LOCALES } from '@/lib/game/i18n';
import type { GameState, Language, VisualEffectsBus } from '@/lib/game/types';

function selectedUnit(state: GameState | null) {
  return state?.units.find((u) => u.id === state.selectedUnitId && u.ownerId === 'player');
}

export function useUnitOrders(
  state: GameState | null,
  revision: number,
  lang: Language,
  fx: VisualEffectsBus,
  onChange: () => void,
  afterOrder: (orderedUnitId?: string) => void
) {
  // Only confirmed destinations belong in a save. Targeting and hover are local UI state.
  const [mode, setMode] = useState<OrderMode>(null);
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const hoveredKey = useRef<string | null>(null);
  const viewRef = useRef<OrderView | null>(null);
  const modeRef = useRef<OrderMode>(null);
  const unit = selectedUnit(state);

  // The simulation is mutable. Rebuild routes on a game action, never per animation frame.
  const options = useMemo(() => {
    void revision;
    if (!state || !unit) return null;
    // An existing order won't take another step until the next turn, even
    // if a road opens mid-turn. A new destination uses the current balance.
    const routes: MarchRoutes =
      mode === 'move'
        ? planRoutes(state, unit)
        : unit.marchTo
        ? planRoutes(state, { ...unit, moves: 0 })
        : new Map();
    return { targets: attackTargets(state, unit), routes };
  }, [state, unit, revision, mode]);

  const key = mode === 'move' ? previewKey : unit?.marchTo;
  const view = useMemo<OrderView | null>(
    () => (options ? { mode, ...options, path: key ? options.routes.get(key) : undefined } : null),
    [options, mode, key]
  );

  useLayoutEffect(() => {
    viewRef.current = view;
    modeRef.current = mode;
  }, [view, mode]);

  const hover = useCallback((nextKey: string | null) => {
    if (hoveredKey.current === nextKey) return;
    hoveredKey.current = nextKey;
    if (modeRef.current === 'move') setPreviewKey(nextKey);
  }, []);

  const reset = useCallback(() => {
    setMode(null);
    setPreviewKey(null);
    hoveredKey.current = null;
  }, []);

  const command = useCallback(
    (action: UnitAction) => {
      const u = selectedUnit(state);
      if (!state || !u || state.gameOver) return;
      if (action === 'cancel' || action === viewRef.current?.mode) {
        fx.onSfx?.('click');
        reset();
        return;
      }
      if (action === 'attack' || action === 'move') {
        const targets = viewRef.current?.targets;
        if (action === 'attack' && (!targets || (!targets.attackableUnits.size && !targets.attackableSettlements.size))) {
          return;
        }
        setMode(action);
        setPreviewKey(hoveredKey.current);
        fx.onSfx?.('select');
        return;
      }
      reset();
      let executed = false;
      if (action === 'stop') {
        cancelOrders(u);
        fx.onSfx?.('click');
        executed = true;
      } else if (!u.marchTo) {
        const def = getEffectiveUnitDef(state.factions[u.ownerId]?.presetId, u.type);
        if (action === 'special') {
          if (def.canFound) executed = foundSettlement(state, u.id, lang, fx);
          else if (def.canImprove) executed = buildImprovement(state, u.id, lang, fx);
          else if (def.canTrade) executed = establishTradeRoute(state, u.id, lang, fx);
          else if (def.canForage && u.moves > 0) executed = performForage(state, u.id, lang, fx);
        } else if (action === 'fortify' && u.moves > 0) {
          fortifyUnit(u, fx);
          executed = true;
        } else if (action === 'explore' && !def.canFound && !def.canTrade) {
          toggleAutoExplore(state, u, lang, fx);
          executed = true;
        } else if (action === 'skip' && u.moves > 0) {
          cancelOrders(u);
          u.moves = 0;
          fx.onSfx?.('click');
          executed = true;
        }
      }
      if (executed) {
        afterOrder(u.id);
        return;
      }
      onChange();
    },
    [state, lang, fx, reset, onChange, afterOrder]
  );

  const commit = useCallback(
    (targetKey: string | null) => {
      const u = selectedUnit(state);
      const order = viewRef.current;
      if (!state || !u || !order?.mode || state.gameOver) return;
      if (targetKey === hexKey(u.q, u.r)) {
        reset();
        return;
      }
      const L = LOCALES[lang];
      const tile = targetKey && state.tiles[targetKey];
      let accepted = false;
      if (tile && tile.vis > 0) {
        if (order.mode === 'move') {
          accepted = orderMarch(state, u.id, tile.key, lang, fx);
        } else {
          const enemy = order.targets.attackableUnits.get(tile.key);
          if (enemy) accepted = attackUnit(state, u.id, enemy.id, lang, fx);
          else if (order.targets.attackableSettlements.has(tile.key) && tile.settlementId) {
            accepted = attackSettlement(state, u.id, tile.settlementId, lang, fx);
          }
        }
      }
      if (!accepted) {
        fx.onSfx?.('error');
        fx.onToast?.(order.mode === 'attack' ? L.pickAttack : !tile || !tile.vis ? L.unexplored : L.noPath, 'crimson');
        return;
      }
      reset();
      afterOrder(u.id);
    },
    [state, lang, fx, reset, afterOrder]
  );

  return { view, viewRef, hoveredKey, hover, reset, command, commit };
}
