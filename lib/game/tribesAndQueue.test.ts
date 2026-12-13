import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import {
  TRIBE_BUILDING_MODS,
  TRIBE_PRESETS,
  TRIBE_UNIT_MODS,
  getEffectiveBuildingDef,
  getEffectiveUnitDef,
} from './data';
import {
  MAX_PRODUCTION_QUEUE,
  attackUnit,
  buyWithGold,
  endTurn,
  enqueueSettlementProduction,
  establishTradeRoute,
  fireCityStrike,
  foundSettlement,
  getImprovementYieldDelta,
  getSettlementMaxPop,
  getSettlementYields,
  getTileImprovementChoice,
  getUnitCombatStrength,
  moveQueuedProduction,
  performForage,
  removeQueuedProduction,
  setSettlementProduction,
} from './engine';
import { findLandPath, getNeighbors, hexDist, hexKey } from './hex';
import { LOCALES, getLocalizedBuildingInfo, getLocalizedTribeName, getLocalizedUnitInfo } from './i18n';
import { generateWorld, getUnitVision } from './mapGen';
import type { Language, TribePresetId } from './types';

test('historical civilization names and localized labels across PL/DE/EN', () => {
  assert.equal(LOCALES.pl.tribes.sylvanii.name, 'Sumerowie');
  assert.equal(LOCALES.pl.tribes.solarii.name, 'Fenicjanie');
  assert.equal(LOCALES.pl.tribes.ferran.name, 'Barbarzyńcy');

  assert.equal(LOCALES.en.tribes.sylvanii.name, 'Sumerians');
  assert.equal(LOCALES.en.tribes.solarii.name, 'Phoenicians');
  assert.equal(LOCALES.en.tribes.ferran.name, 'Barbarians');

  assert.equal(LOCALES.de.tribes.sylvanii.name, 'Sumerer');
  assert.equal(LOCALES.de.tribes.solarii.name, 'Phönizier');
  assert.equal(LOCALES.de.tribes.ferran.name, 'Barbaren');

  for (const id of ['solarii', 'sylvanii', 'ferran'] as TribePresetId[]) {
    assert.ok(TRIBE_PRESETS[id].names.length >= 6);
    assert.equal(Object.keys(TRIBE_UNIT_MODS[id]).length, 2);
    assert.equal(Object.keys(TRIBE_BUILDING_MODS[id]).length, 2);
    for (const lang of ['pl', 'de', 'en'] as Language[]) {
      assert.ok(getLocalizedTribeName(lang, id).length > 0);
      for (const u of Object.keys(TRIBE_UNIT_MODS[id]) as (keyof (typeof TRIBE_UNIT_MODS)[typeof id])[]) {
        const info = getLocalizedUnitInfo(lang, id, u);
        assert.equal(info.isTribeUnique, true);
        assert.notEqual(info.name, LOCALES[lang].units[u].name);
      }
      for (const b of Object.keys(TRIBE_BUILDING_MODS[id]) as (keyof (typeof TRIBE_BUILDING_MODS)[typeof id])[]) {
        const info = getLocalizedBuildingInfo(lang, id, b);
        assert.equal(info.isTribeUnique, true);
        assert.notEqual(info.name, LOCALES[lang].buildings[b].name);
      }
    }
  }
});

test('Sumerian unique units and buildings provide distinct bonuses', () => {
  const sumer = generateWorld({ seed: 101, difficulty: 'balanced', tribeId: 'sylvanii', mapSize: 'compact' });
  const other = generateWorld({ seed: 101, difficulty: 'balanced', tribeId: 'solarii', mapSize: 'compact' });
  sumer.endless = other.endless = true;

  assert.equal(getEffectiveUnitDef('sylvanii', 'forager').cost, getEffectiveUnitDef('solarii', 'forager').cost - 2);
  assert.equal(getEffectiveUnitDef('sylvanii', 'forager').moves, getEffectiveUnitDef('solarii', 'forager').moves + 1);
  assert.equal(getEffectiveUnitDef('sylvanii', 'artisan').charges, (getEffectiveUnitDef('solarii', 'artisan').charges ?? 0) + 1);

  const sCity = sumer.settlements.find((s) => s.ownerId === 'player')!;
  const oCity = other.settlements.find((s) => s.ownerId === 'player')!;
  sCity.buildings.push('granary', 'tablet_house');
  oCity.buildings.push('granary', 'tablet_house');

  assert.equal(getSettlementMaxPop(sumer, sCity), getSettlementMaxPop(other, oCity) + 1);
  const sy = getSettlementYields(sumer, sCity);
  const oy = getSettlementYields(other, oCity);
  assert.ok(sy.food >= oy.food + 2);
  assert.ok(sy.lore >= oy.lore + 2);
  assert.ok(sy.prod >= oy.prod + 1);

  const sForager = sumer.units.find((u) => u.ownerId === 'player' && u.type === 'forager')!;
  const oForager = other.units.find((u) => u.ownerId === 'player' && u.type === 'forager')!;
  const plainKey = sumer.tileKeys.find(
    (k) => sumer.tiles[k].terrain === 'plains' && sumer.tiles[k].richness >= 50 && !sumer.tiles[k].resource
  )!;
  const pt = sumer.tiles[plainKey];
  sForager.q = pt.q;
  sForager.r = pt.r;
  oForager.q = pt.q;
  oForager.r = pt.r;
  const sFoodBefore = sCity.foodStored;
  const oFoodBefore = oCity.foodStored;
  assert.equal(performForage(sumer, sForager.id, 'en'), true);
  assert.equal(performForage(other, oForager.id, 'en'), true);
  assert.equal(sCity.foodStored - sFoodBefore, oCity.foodStored - oFoodBefore + 2);
});

test('Phoenician unique units and buildings boost trade, archery, and gold/lore', () => {
  const phoen = generateWorld({ seed: 102, difficulty: 'balanced', tribeId: 'solarii', mapSize: 'compact' });
  const sumer = generateWorld({ seed: 102, difficulty: 'balanced', tribeId: 'sylvanii', mapSize: 'compact' });
  phoen.endless = sumer.endless = true;

  assert.equal(getEffectiveUnitDef('solarii', 'archer').ranged, (getEffectiveUnitDef('sylvanii', 'archer').ranged ?? 0) + 4);
  assert.equal(getUnitVision(phoen, { ...phoen.units[0], ownerId: 'player', type: 'archer' }), getUnitVision(sumer, { ...sumer.units[0], ownerId: 'player', type: 'archer' }) + 1);

  const pCity = phoen.settlements.find((s) => s.ownerId === 'player')!;
  const sCity = sumer.settlements.find((s) => s.ownerId === 'player')!;
  pCity.buildings.push('agora', 'foundry');
  sCity.buildings.push('agora', 'foundry');
  const py = getSettlementYields(phoen, pCity);
  const sy = getSettlementYields(sumer, sCity);
  assert.equal(py.gold - sy.gold, 6);
  assert.ok(py.lore > sy.lore);

  // Trade route bonus for Phoenician Caravan
  phoen.factions.player.era = 2;
  sumer.factions.player.era = 2;
  const landSpot = phoen.tileKeys
    .map((k) => phoen.tiles[k])
    .find(
      (t) =>
        (t.terrain === 'plains' || t.terrain === 'forest' || t.terrain === 'hills') &&
        !phoen.settlements.some((s) => hexDist(s, t) < 3) &&
        !sumer.settlements.some((s) => hexDist(s, t) < 3) &&
        findLandPath(phoen, pCity, t, true) &&
        findLandPath(sumer, sCity, t, true)
    )!;
  const founderP = { ...phoen.units[0], id: 'p_pio', ownerId: 'player' as const, type: 'pioneer' as const, q: landSpot.q, r: landSpot.r };
  const founderS = { ...sumer.units[0], id: 's_pio', ownerId: 'player' as const, type: 'pioneer' as const, q: landSpot.q, r: landSpot.r };
  phoen.units.push(founderP);
  sumer.units.push(founderS);
  assert.equal(foundSettlement(phoen, 'p_pio', 'en'), true);
  assert.equal(foundSettlement(sumer, 's_pio', 'en'), true);
  phoen.units.push({ ...phoen.units[0], id: 'p_car', ownerId: 'player', type: 'caravan', q: pCity.q, r: pCity.r });
  sumer.units.push({ ...sumer.units[0], id: 's_car', ownerId: 'player', type: 'caravan', q: sCity.q, r: sCity.r });
  assert.equal(establishTradeRoute(phoen, 'p_car', 'en'), true);
  assert.equal(establishTradeRoute(sumer, 's_car', 'en'), true);
  assert.equal(phoen.tradeRoutes[0].goldPerTurn - sumer.tradeRoutes[0].goldPerTurn, 3);
  assert.equal(phoen.tradeRoutes[0].lorePerTurn, 1);
  assert.equal(sumer.tradeRoutes[0].lorePerTurn, 0);
});

test('Barbarian unique units and fortifications boost strength, kill-healing, and city strike', () => {
  const barb = generateWorld({ seed: 103, difficulty: 'balanced', tribeId: 'ferran', mapSize: 'compact' });
  const sumer = generateWorld({ seed: 103, difficulty: 'balanced', tribeId: 'sylvanii', mapSize: 'compact' });
  barb.endless = sumer.endless = true;

  const bCity = barb.settlements.find((s) => s.ownerId === 'player')!;
  const sCity = sumer.settlements.find((s) => s.ownerId === 'player')!;
  bCity.buildings.push('palisade', 'ramparts');
  sCity.buildings.push('palisade', 'ramparts');
  bCity.canStrike = true;
  sCity.canStrike = true;

  const targetCoord = getNeighbors(bCity.q, bCity.r).find((c) => barb.tiles[hexKey(c.q, c.r)])!;
  barb.units.push({
    id: 'test_wolf_b',
    type: 'wolf',
    ownerId: 'wild',
    q: targetCoord.q,
    r: targetCoord.r,
    hp: 60,
    maxHp: 60,
    moves: 2,
    maxMoves: 2,
    xp: 0,
    level: 1,
    fortified: false,
    autoExplore: false,
    charges: 0,
    acted: false,
    facing: 1,
  });
  sumer.units.push({
    id: 'test_wolf_s',
    type: 'wolf',
    ownerId: 'wild',
    q: targetCoord.q,
    r: targetCoord.r,
    hp: 60,
    maxHp: 60,
    moves: 2,
    maxMoves: 2,
    xp: 0,
    level: 1,
    fortified: false,
    autoExplore: false,
    charges: 0,
    acted: false,
    facing: 1,
  });

  assert.equal(fireCityStrike(barb, bCity.id, 'en'), true);
  assert.equal(fireCityStrike(sumer, sCity.id, 'en'), true);
  const dmgB = 60 - (barb.units.find((u) => u.id === 'test_wolf_b')?.hp ?? 0);
  const dmgS = 60 - (sumer.units.find((u) => u.id === 'test_wolf_s')?.hp ?? 0);
  assert.equal(dmgB - dmgS, 16);

  // Spearman strength & heal-on-kill
  barb.factions.player.era = 2;
  barb.factions.player.sparks.push('bronze');
  barb.factions.player.gold = 500;
  assert.equal(buyWithGold(barb, bCity.id, 'unit', 'spearman', 'en'), true);
  const spear = barb.units.find((u) => u.ownerId === 'player' && u.type === 'spearman')!;
  assert.equal(spear.maxHp, 105);
  assert.ok(getUnitCombatStrength(barb, spear) > 20);
  spear.hp = 60;
  const preySpot = getNeighbors(spear.q, spear.r).find(
    (c) => {
      const t = barb.tiles[hexKey(c.q, c.r)];
      return t && t.terrain !== 'water' && t.terrain !== 'mountain' && !barb.units.some((u) => u.q === c.q && u.r === c.r);
    }
  )!;
  barb.units.push({
    id: 'weak_wolf',
    type: 'wolf',
    ownerId: 'wild',
    q: preySpot.q,
    r: preySpot.r,
    hp: 3,
    maxHp: 22,
    moves: 2,
    maxMoves: 2,
    xp: 0,
    level: 1,
    fortified: false,
    autoExplore: false,
    charges: 0,
    acted: false,
    facing: 1,
  });
  assert.equal(attackUnit(barb, spear.id, 'weak_wolf', 'en'), true);
  assert.ok(spear.hp >= 69 && spear.hp <= spear.maxHp);
});

test('settlement multi-item build queue adds, reorders, removes, and auto-promotes', () => {
  const state = generateWorld({ seed: 104, difficulty: 'balanced', tribeId: 'sylvanii', mapSize: 'compact' });
  state.endless = true;
  state.factions.player.era = 1;
  const city = state.settlements.find((s) => s.ownerId === 'player')!;
  city.buildings = [];
  city.producing = null;
  city.productionQueue = [];

  // First enqueue promotes immediately into producing
  assert.equal(enqueueSettlementProduction(state, city.id, 'building', 'palisade'), true);
  assert.equal(city.producing?.id, 'palisade');
  assert.equal(city.productionQueue.length, 0);

  // Subsequent enqueues push into queue; duplicate buildings blocked
  assert.equal(enqueueSettlementProduction(state, city.id, 'building', 'palisade'), false);
  assert.equal(enqueueSettlementProduction(state, city.id, 'building', 'drying_rack'), true);
  assert.equal(enqueueSettlementProduction(state, city.id, 'unit', 'forager'), true);
  assert.equal(enqueueSettlementProduction(state, city.id, 'unit', 'hunter'), true);
  assert.equal(city.productionQueue.length, 3);

  // Reorder queued items
  assert.equal(moveQueuedProduction(state, city.id, 2, -1), true);
  assert.deepEqual(
    city.productionQueue.map((q) => q.id),
    ['drying_rack', 'hunter', 'forager']
  );

  // Remove middle queued item
  assert.equal(removeQueuedProduction(state, city.id, 1), true);
  assert.deepEqual(
    city.productionQueue.map((q) => q.id),
    ['drying_rack', 'forager']
  );

  // Gold buyout of active project promotes next queued item automatically
  state.factions.player.gold = 500;
  assert.equal(buyWithGold(state, city.id, 'building', 'palisade', 'en'), true);
  assert.ok(city.buildings.includes('palisade'));
  assert.equal(city.producing?.id, 'drying_rack');
  assert.deepEqual(
    city.productionQueue.map((q) => q.id),
    ['forager']
  );

  // Completing active project during endTurn promotes next item
  city.producing!.progress = city.producing!.cost - 1;
  endTurn(state, 'en');
  assert.ok(city.buildings.includes('drying_rack'));
  assert.equal(city.producing?.id, 'forager');

  // Set production replaces active cleanly and deduplicates building from queue
  assert.equal(enqueueSettlementProduction(state, city.id, 'unit', 'hunter'), true);
  assert.equal(setSettlementProduction(state, city.id, 'unit', 'forager'), true);

  // Queue capacity capped at MAX_PRODUCTION_QUEUE
  city.productionQueue = [];
  for (let i = 0; i < MAX_PRODUCTION_QUEUE; i++) {
    assert.equal(enqueueSettlementProduction(state, city.id, 'unit', 'forager'), true);
  }
  assert.equal(enqueueSettlementProduction(state, city.id, 'unit', 'forager'), false);
});

test('Artisan improvement helper predicts exact yield additions', () => {
  const state = generateWorld({ seed: 105, difficulty: 'balanced', tribeId: 'sylvanii', mapSize: 'compact' });
  const player = state.factions.player;
  player.era = 1;
  const plain = state.tileKeys
    .map((k) => state.tiles[k])
    .find((t) => t.terrain === 'plains' && !t.resource && !t.improvement && !state.settlements.some((s) => s.q === t.q && s.r === t.r))!;
  const hill = state.tileKeys
    .map((k) => state.tiles[k])
    .find((t) => t.terrain === 'hills' && !t.resource && !t.improvement && !state.settlements.some((s) => s.q === t.q && s.r === t.r))!;

  const pImp = getTileImprovementChoice(plain);
  const hImp = getTileImprovementChoice(hill);
  assert.equal(pImp, 'farm');
  assert.equal(hImp, 'quarry');
  const pDelta = getImprovementYieldDelta(plain, pImp!, player);
  const hDelta = getImprovementYieldDelta(hill, hImp!, player);
  assert.ok(pDelta.food >= 2);
  assert.ok(hDelta.prod >= 2);

  const alreadyImproved = { ...plain, improvement: pImp };
  const repeatDelta = getImprovementYieldDelta(alreadyImproved, pImp!, player);
  assert.equal(repeatDelta.food, pDelta.food);
});
