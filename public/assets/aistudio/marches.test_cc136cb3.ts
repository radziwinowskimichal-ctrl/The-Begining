import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { cancelOrders, endTurn, getNextAttentionTarget, orderMarch } from '../src/game/engine';
import { hexKey, planRoutes } from '../src/game/hex';
import { generateWorld } from '../src/game/mapGen';
import { loadFromSlot, saveToSlot } from '../src/game/storage';
import type { TerrainType } from '../src/game/types';

function corridor(...terrain: TerrainType[]) {
  const state = generateWorld({ seed: 537, difficulty: 'balanced', mapSize: 'standard', tribeId: 'solarii' });
  const unit = state.units.find((u) => u.id === state.selectedUnitId)!;
  state.units = [unit];
  state.endless = true;
  state.factions.rival_1.eliminated = state.factions.rival_2.eliminated = true;
  state.settlements = [];
  unit.q = unit.r = 0;
  state.selectedHexKey = '0,0';
  for (const tile of Object.values(state.tiles)) {
    tile.vis = 2;
    tile.resource = tile.ownerId = tile.settlementId = undefined;
    tile.terrain = 'water';
  }
  state.tiles['0,0'].terrain = 'plains';
  terrain.forEach((kind, i) => { state.tiles[hexKey(i + 1, 0)].terrain = kind; });
  return { state, unit };
}

test('preview is read-only and turn numbers match the route after a save/load', () => {
  const { state, unit } = corridor('plains', 'hills', 'forest', 'plains', 'plains');
  const road = state.tiles['4,0'];
  road.hasRoad = true;
  road.roadTier = 2;
  const steps = planRoutes(state, unit).get('5,0')!;
  assert.deepEqual(steps.map((s) => s.turn), [1, 2, 3, 3, 4]);
  // Journey numbers are turns of travel, not the calendar year.
  assert.deepEqual(steps.map((s) => s.journey), [1, 2, 3, 3, 4]);
  assert.equal(steps.at(-1)!.journey, 4);
  assert.equal(unit.q, 0);
  assert.equal(unit.moves, 2);
  unit.autoExplore = true;
  assert.ok(orderMarch(state, unit.id, '5,0', 'pl'));
  assert.equal(unit.autoExplore, false);
  assert.equal(unit.q, 1);
  assert.equal(unit.moves, 1);
  assert.equal(getNextAttentionTarget(state), null);
  const slots = new Map<string, string>();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: (key: string) => slots.get(key),
    setItem: (key: string, value: string) => slots.set(key, value),
  } });
  try {
    assert.ok(saveToSlot('slot_1', 'Journey', state, 0));
    const loaded = loadFromSlot('slot_1')!;
    const savedUnit = loaded.units[0];
    assert.equal(savedUnit.marchTo, '5,0');
    for (const q of [2, 4, 5]) {
      endTurn(loaded, 'pl');
      assert.equal(savedUnit.q, q);
      assert.equal(loaded.selectedHexKey, hexKey(q, 0));
    }
    assert.equal(savedUnit.marchTo, undefined);
    assert.equal(savedUnit.moves, 1);
    assert.equal(loaded.factions.player.stats.tilesMoved, 5);
    assert.equal(getNextAttentionTarget(loaded)?.kind, 'unit');
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
});

test('a longer road can arrive earlier than a short path across hills', () => {
  const { state, unit } = corridor('hills', 'forest', 'plains');
  for (const key of ['0,1', '1,1', '2,1', '3,0']) {
    Object.assign(state.tiles[key], { terrain: 'plains', hasRoad: true, roadTier: 2 });
  }
  const path = planRoutes(state, unit).get('3,0')!;
  assert.equal(path.length, 4);
  assert.ok(orderMarch(state, unit.id, '3,0', 'en'));
  assert.equal(unit.q, 3);
  assert.equal(unit.moves, 0);
  assert.equal(unit.marchTo, undefined);
});

test('orders cannot cross water, mountains, unexplored tiles or other units', () => {
  const { state, unit } = corridor('plains', 'mountain', 'plains');
  assert.equal(orderMarch(state, unit.id, '3,0', 'de'), false);
  const tile = state.tiles['2,0'];
  tile.terrain = 'coast';
  assert.equal(orderMarch(state, unit.id, '3,0', 'de'), false);
  tile.terrain = 'plains';
  tile.vis = 0;
  assert.equal(orderMarch(state, unit.id, '3,0', 'de'), false);
  tile.vis = 2;
  state.units.push({ ...unit, id: 'other', q: 2, ownerId: 'rival_2' });
  assert.equal(orderMarch(state, unit.id, '3,0', 'de'), false);
  assert.equal(orderMarch(state, unit.id, '2,0', 'de'), false);
  assert.equal(unit.moves, 2);
  assert.equal(unit.q, 0);
});

test('a newly occupied path is rerouted without hijacking selection', () => {
  const { state, unit } = corridor('plains', 'plains', 'plains', 'plains', 'plains');
  assert.ok(orderMarch(state, unit.id, '5,0', 'en'));
  state.tiles['2,1'].terrain = state.tiles['3,1'].terrain = 'plains';
  state.units.push({ ...unit, id: 'blocker', q: 3, marchTo: undefined });
  state.selectedHexKey = '3,0';
  state.selectedUnitId = 'blocker';
  endTurn(state, 'en');
  assert.equal(unit.r, 1);
  assert.equal(state.selectedHexKey, '3,0');
  endTurn(state, 'en');
  assert.equal(unit.q, 5);
  assert.equal(unit.marchTo, undefined);
});

test('a blocked destination stops the unit and hands back its turn', () => {
  const { state, unit } = corridor('plains', 'plains', 'plains');
  orderMarch(state, unit.id, '3,0', 'en');
  state.units.push({ ...unit, id: 'new-blocker', q: 3, marchTo: undefined });
  endTurn(state, 'en');
  assert.equal(unit.marchTo, undefined);
  assert.equal(unit.q, 2);
  assert.equal(unit.moves, 2);
});

test('spent units can plan, retarget, and cancel without gaining free movement', () => {
  const { state, unit } = corridor('plains', 'plains', 'plains', 'plains');
  unit.moves = 0;
  orderMarch(state, unit.id, '4,0', 'pl');
  assert.equal(unit.q, 0);
  assert.ok(orderMarch(state, unit.id, '3,0', 'pl'));
  endTurn(state, 'pl');
  assert.equal(unit.q, 2);
  assert.equal(unit.marchTo, '3,0');
  cancelOrders(unit);
  assert.equal(unit.moves, 0);
  endTurn(state, 'pl');
  assert.equal(unit.q, 2);
});

test('a march displays real travel turns and never absolute calendar dates', () => {
  const { state, unit } = corridor('plains', 'plains', 'plains', 'plains', 'plains');
  state.turn = 37;
  const ready = planRoutes(state, unit).get('5,0')!;
  assert.deepEqual(ready.map((step) => step.journey), [1, 1, 2, 2, 3]);
  assert.deepEqual(ready.map((step) => step.turn), [37, 37, 38, 38, 39]);
  unit.moves = 0;
  const tired = planRoutes(state, unit).get('5,0')!;
  assert.deepEqual(tired.map((step) => step.journey), [1, 1, 2, 2, 3]);
  assert.deepEqual(tired.map((step) => step.turn), [38, 38, 39, 39, 40]);
  orderMarch(state, unit.id, '5,0', 'pl');
  assert.equal(unit.marchTo, '5,0');
  const remaining = planRoutes(state, { ...unit, moves: 0 }).get('5,0')!;
  assert.equal(remaining.at(-1)!.journey, 3);
});