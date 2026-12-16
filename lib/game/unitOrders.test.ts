import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  cancelOrders,
  fortifyUnit,
  foundSettlement,
  getNextUnorderedUnit,
  isUnitReadyForOrder,
  orderMarch,
  performForage,
  toggleAutoExplore,
} from './engine';
import { hexDist, hexKey, planRoutes } from './hex';
import { generateWorld } from './mapGen';

test('getNextUnorderedUnit cycles to the next ready unit and returns null when none remain', () => {
  const state = generateWorld({ seed: 202, difficulty: 'balanced', tribeId: 'sylvanii', mapSize: 'compact' });
  state.endless = true;

  const playerUnits = state.units.filter((u) => u.ownerId === 'player');
  assert.ok(playerUnits.length >= 2);
  const first = playerUnits[0];
  const second = playerUnits[1];

  state.selectedUnitId = first.id;
  assert.equal(isUnitReadyForOrder(first), true);
  assert.equal(isUnitReadyForOrder(second), true);

  // Ordering first via fortify should move focus to second
  fortifyUnit(first);
  assert.equal(isUnitReadyForOrder(first), false);
  const nextAfterFirst = getNextUnorderedUnit(state, first.id);
  assert.equal(nextAfterFirst?.id, second.id);

  // Ordering remaining units leaves no unordered units -> returns null
  for (const u of playerUnits.slice(1)) {
    fortifyUnit(u);
  }
  assert.equal(getNextUnorderedUnit(state, second.id), null);
});

test('getNextUnorderedUnit skips the anchor unit after stop/cancelOrders and advances across march/explore/founding', () => {
  const state = generateWorld({ seed: 303, difficulty: 'balanced', tribeId: 'solarii', mapSize: 'compact' });
  state.endless = true;

  const playerUnits = state.units.filter((u) => u.ownerId === 'player');
  assert.ok(playerUnits.length >= 2);
  const u0 = playerUnits[0];
  const u1 = playerUnits[1];

  // Marching makes u0 no longer ready for order -> selects u1
  const routes = planRoutes(state, u0);
  const stepDest = [...routes.entries()].find(([, steps]) => steps.length >= 1)?.[0];
  assert.ok(stepDest);
  assert.equal(orderMarch(state, u0.id, stepDest, 'pl'), true);
  assert.equal(getNextUnorderedUnit(state, u0.id)?.id, u1.id);

  // If u1 still has moves and gets stopped while only u1 is ready, getNextUnorderedUnit excludes u1 so window closes
  for (const u of playerUnits) {
    if (u.id !== u1.id) u.moves = 0;
  }
  u1.marchTo = stepDest;
  cancelOrders(u1);
  assert.equal(isUnitReadyForOrder(u1), true);
  assert.equal(getNextUnorderedUnit(state, u1.id), null);

  // When another unit IS ready, stopping u1 advances cleanly to that other unit
  u0.moves = u0.maxMoves;
  delete u0.marchTo;
  assert.equal(getNextUnorderedUnit(state, u1.id)?.id, u0.id);

  // Auto-explore marks u0 ordered -> returns u1
  toggleAutoExplore(state, u0, 'pl');
  assert.equal(isUnitReadyForOrder(u0), false);
  assert.equal(getNextUnorderedUnit(state, u0.id)?.id, u1.id);

  // Founding / consuming a unit still selects remaining unordered unit cleanly
  const pioneer = state.units.find((u) => u.ownerId === 'player' && u.type === 'forager');
  if (pioneer) {
    const t = state.tiles[hexKey(pioneer.q, pioneer.r)];
    if (t && t.richness >= 30) {
      pioneer.moves = pioneer.maxMoves;
      delete pioneer.marchTo;
      pioneer.autoExplore = false;
      pioneer.fortified = false;
      performForage(state, pioneer.id, 'pl');
      assert.equal(isUnitReadyForOrder(pioneer), false);
    }
  }

  // Consuming a migrant by founding a settlement advances without referencing the removed unit
  const founder = state.units.find((u) => u.ownerId === 'player' && u.type === 'migrant');
  if (founder) {
    const farTile = state.tileKeys
      .map((k) => state.tiles[k])
      .find((t) => t.terrain === 'plains' && state.settlements.every((s) => hexDist(s, t) >= 4));
    if (farTile) {
      founder.q = farTile.q;
      founder.r = farTile.r;
      assert.equal(foundSettlement(state, founder.id, 'en'), true);
      const next = getNextUnorderedUnit(state, founder.id);
      if (next) assert.notEqual(next.id, founder.id);
    }
  }
});
