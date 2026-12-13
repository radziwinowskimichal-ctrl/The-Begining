import { strict as assert } from 'node:assert';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { BUILDINGS, ERAS, SPARK_MAP, SPARKS, UNITS } from '../src/game/data';
import {
  advanceEra, buyWithGold, canAdvanceEra, computeScore, endTurn, evaluateEurekas,
  getGoldPrice, getSettlementYields, getSparkCost, getTileYields, getTechPrerequisites, packPaleolithicCamp,
  performForage, unlockSpark,
  canUnlockSpark, getMissingTechPrerequisites, getTechPrerequisiteChain, normalizeResearch,
} from '../src/game/engine';
import { FLAVOR } from '../src/game/flavor';
import { hexKey } from '../src/game/hex';
import { LOCALES } from '../src/game/i18n';
import { generateWorld, getUnitVision } from '../src/game/mapGen';
import type { EraId, SparkId } from '../src/game/types';
import { TUTORIAL } from '../src/game/tutorial';

function game(era: EraId = 0) {
  const state = generateWorld({ seed: 67, difficulty: 'balanced', tribeId: 'solarii', mapSize: 'standard' });
  const player = state.factions.player;
  state.endless = true;
  state.factions.rival_1.eliminated = state.factions.rival_2.eliminated = true;
  state.units = state.units.filter((u) => u.ownerId === 'player');
  state.settlements = state.settlements.filter((s) => s.ownerId === 'player');
  player.era = era;
  player.lore = 5000;
  const city = state.settlements[0];
  const center = state.tiles[hexKey(city.q, city.r)];
  const discover = (id: SparkId) => assert.ok(unlockSpark(state, 'player', id, 'pl'), id);
  const satisfy = (id: SparkId) => {
    for (const required of getTechPrerequisiteChain(id)) {
      if (!player.sparks.includes(required)) player.sparks.push(required);
    }
  };
  const own = (...ids: SparkId[]) => {
    for (const id of ids) {
      satisfy(id);
      if (!player.sparks.includes(id)) player.sparks.push(id);
    }
  };
  return { state, city, center, player, discover, satisfy, own };
}

test('six distinct illustrated technologies per era with complete translations', () => {
  assert.equal(new Set(SPARKS.map((s) => s.id)).size, 24);
  for (const era of ERAS) {
    const techs = SPARKS.filter((s) => s.era === era.id);
    assert.equal(techs.length, 6);
    assert.deepEqual(techs.filter((s) => s.isCatalyst).map((s) => s.id), era.catalystSpark ? [era.catalystSpark] : []);
    for (const { id } of techs) {
      assert.ok(existsSync(`src/assets/art/tech-${id}.webp`), id);
      for (const lang of ['pl', 'de', 'en'] as const) {
        const { name, effect, eureka } = LOCALES[lang].sparks[id];
        assert.ok(name && effect && eureka && FLAVOR[lang].sparks[id], `${lang}: ${id}`);
      }
    }
  }
});

test('a catalyst and a choice from its era still suffice, with earlier options retained', () => {
  const { state, discover, player } = game();
  assert.equal(unlockSpark(state, 'player', 'carpentry', 'en'), false);
  assert.equal(unlockSpark(state, 'player', 'iron_craft', 'en'), false);
  assert.equal(player.lore, 5000);
  discover('fire');
  discover('basketry');
  discover('grain');
  assert.equal(canAdvanceEra(player), true);
  assert.ok(advanceEra(state, 'player', 'pl'));
  assert.equal(unlockSpark(state, 'player', 'iron_craft', 'en'), false);
  discover('tracking');
  discover('flint');
  discover('megaliths');
  discover('pottery');
  discover('bronze_work');
  assert.equal(canAdvanceEra(player), true);
  assert.ok(advanceEra(state, 'player', 'pl'));
  discover('writing');
  discover('weights');
  discover('masonry');
  assert.equal(canAdvanceEra(player), true);
  assert.ok(advanceEra(state, 'player', 'pl'));
  assert.equal(player.era, 3);
  assert.equal(unlockSpark(state, 'player', 'iron_craft', 'en'), true);
  assert.equal(canAdvanceEra(player), false);
});

test('a rival saves for its missing catalyst rather than buying every cheaper technology', () => {
  const { state } = game();
  const rival = state.factions.rival_1;
  rival.eliminated = false;
  rival.sparks = ['fire', 'basketry', 'tracking'];
  rival.lore = SPARK_MAP.basketry.cost;
  endTurn(state, 'en');
  assert.equal(rival.sparks.includes('grain'), false);
  assert.equal(rival.era, 0);
  rival.lore = SPARK_MAP.grain.cost;
  endTurn(state, 'en');
  assert.equal(rival.era, 1);
  assert.ok(rival.sparks.includes('grain'));
});

test('foraging and vision improve without changing the one-camp limit', () => {
  const { state, city, player, own } = game();
  const [forager, hunter] = state.units;
  const tile = state.tiles[hexKey(forager.q, forager.r)];
  Object.assign(tile, { terrain: 'plains', resource: 'berries', richness: 100, hasRiver: false });
  const vision = state.units.map((u) => getUnitVision(state, u));
  own('tracking');
  assert.equal(getUnitVision(state, forager), vision[0] + 1);
  assert.equal(getUnitVision(state, hunter), vision[1] + 1);
  own('basketry');
  assert.ok(performForage(state, forager.id, 'de'));
  assert.equal(city.foodStored, 9);
  assert.equal(tile.richness, 78);
  own('hideworking');
  assert.ok(packPaleolithicCamp(state, city.id, 'pl'));
  const migrant = state.units.find((u) => u.type === 'migrant')!;
  assert.equal(migrant.moves, UNITS.migrant.moves + 1);
  assert.equal(getUnitVision(state, migrant, tile), UNITS.migrant.vision);
  assert.equal(ERAS[player.era].maxSettlements, 1);
});

test('agrarian technologies stack on the correct improvements and coast only', () => {
  const { center, player, own } = game(2);
  const farm = { ...center, terrain: 'plains' as const, improvement: 'farm' as const, hasRiver: false };
  own('irrigation', 'calendar', 'husbandry', 'carpentry', 'sailing');
  assert.deepEqual(getTileYields(farm, player), { food: 6, prod: 1, lore: 0, gold: 0 });
  assert.deepEqual(getTileYields({ ...farm, improvement: 'pasture' }, player), { food: 3, prod: 3, lore: 0, gold: 2 });
  assert.equal(getTileYields({ ...farm, terrain: 'forest', improvement: 'lumber' }, player).prod, 5);
  assert.deepEqual(getTileYields({ ...center, terrain: 'coast' }, player), { food: 3, prod: 0, lore: 0, gold: 3 });
  assert.deepEqual(getTileYields({ ...center, terrain: 'water' }, player), { food: 0, prod: 0, lore: 0, gold: 0 });
});

test('existing and newly recruited artisans and pioneers receive their bonus just once', () => {
  const { state, city, player, satisfy, discover } = game(1);
  player.gold = 500;
  const buy = (id: 'artisan' | 'pioneer') => {
    assert.ok(buyWithGold(state, city.id, 'unit', id, 'en'));
    return state.units[state.units.length - 1];
  };
  const artisan = buy('artisan');
  artisan.charges = 1;
  const pioneer = buy('pioneer');
  pioneer.moves = 0;
  satisfy('hideworking');
  discover('hideworking');
  assert.equal(pioneer.moves, 0);
  assert.equal(pioneer.maxMoves, 3);
  endTurn(state, 'en');
  assert.equal(pioneer.moves, 3);
  satisfy('carpentry');
  discover('carpentry');
  assert.equal(unlockSpark(state, 'player', 'carpentry', 'pl'), false);
  assert.equal(artisan.charges, 2);
  assert.equal(buy('artisan').charges, 4);
});

test('one bonus per connected settlement and per mill site, not per route or water source', () => {
  const { state, city, center, satisfy, player } = game(3);
  city.buildings.push('granary', 'aqueduct');
  center.hasRiver = true;
  state.tradeRoutes = ['a', 'b'].map((id) => ({
    id, fromId: city.id, toId: id, ownerId: 'player', path: [], goldPerTurn: 4,
    foodPerTurn: 2, prodPerTurn: 1, progressOffset: 0,
  }));
  satisfy('watermill');
  satisfy('weights');
  satisfy('calendar');
  const before = getSettlementYields(state, city);
  player.sparks.push('watermill', 'weights', 'calendar');
  const after = getSettlementYields(state, city);
  assert.equal(after.prod, before.prod + 6);
  assert.equal(after.lore, before.lore + 1);
  assert.equal(after.food, before.food + 2);
  center.hasRiver = false;
  assert.equal(getSettlementYields(state, city).prod, after.prod);
  state.tradeRoutes = [];
  assert.equal(getSettlementYields(state, city).lore, before.lore);
});

test('coinage changes displayed and charged prices, but cannot buy wonders', () => {
  const { state, player, city, own } = game(3);
  own('coinage');
  const price = getGoldPrice(player, BUILDINGS.academy.goldCost)!;
  assert.equal(price, 141);
  player.gold = price;
  assert.ok(buyWithGold(state, city.id, 'building', 'academy', 'en'));
  assert.equal(player.gold, 0);
  player.gold = 1000;
  assert.ok(buyWithGold(state, city.id, 'unit', 'artisan', 'en'));
  assert.equal(player.gold, 946);
  assert.equal(buyWithGold(state, city.id, 'building', 'wonder_library', 'en'), false);
});

test('theatre rewards cities and expands borders without speeding up research', () => {
  const { state, city, player, satisfy } = game(3);
  satisfy('theatre');
  const before = computeScore(state, 'player');
  const lore = getSettlementYields(state, city).lore;
  player.sparks.push('theatre');
  assert.equal(computeScore(state, 'player').total, before.total + 32 + 35);
  endTurn(state, 'en');
  assert.equal(city.cultureStored, Math.max(2, lore) + 3);
  assert.equal(getSettlementYields(state, city).lore, lore);
});

test('all new Eureka discounts are earned once, charged correctly and never unlock a future era', () => {
  const { state, city, player, discover, satisfy } = game();
  const ids: SparkId[] = ['tracking', 'basketry', 'hideworking', 'irrigation', 'carpentry', 'husbandry',
    'sailing', 'weights', 'calendar', 'coinage', 'watermill', 'theatre'];
  Object.assign(player.stats, { tilesMoved: 6, forageCount: 4, farmsBuilt: 2, routesCreated: 1 });
  city.buildings.push('drying_rack', 'aqueduct', 'academy');
  city.pop = 5;
  player.gold = 150;
  const owned = Object.values(state.tiles).filter((t) => t.ownerId === 'player');
  owned[0].improvement = 'lumber';
  owned[1].improvement = 'pasture';
  owned[2].terrain = owned[3].terrain = 'coast';
  evaluateEurekas(state, 'player', 'pl');
  evaluateEurekas(state, 'player', 'pl');
  assert.equal(unlockSpark(state, 'player', 'theatre', 'pl'), false);
  player.era = 3;
  for (const id of ids) {
    // Each technology gets a clean prerequisite chain so an earlier branch
    // cannot accidentally already contain the technology being tested.
    player.sparks = [...getTechPrerequisiteChain(id)];
    satisfy(id);
    assert.equal(player.eurekas.filter((x) => x === id).length, 1);
    const cost = Math.round(SPARK_MAP[id].cost * 0.7);
    assert.equal(getSparkCost(player, id), cost);
    player.lore = cost - 1;
    assert.equal(unlockSpark(state, 'player', id, 'en'), false);
    player.lore++;
    discover(id);
    assert.equal(player.lore, 0);
  }
});

test('the horizontal research graph is acyclic, complete and every later era depends on an earlier one', () => {
  const ids = new Set(SPARKS.map((tech) => tech.id));
  assert.equal(ids.size, 24);
  for (const tech of SPARKS) {
    const chain = getTechPrerequisiteChain(tech.id);
    assert.ok(chain.every((id) => ids.has(id) && SPARK_MAP[id].era <= tech.era), tech.id);
    assert.equal(chain.filter((id) => id === tech.id).length, 0, tech.id);
    if (tech.era > 0) {
      assert.ok(chain.some((id) => SPARK_MAP[id].era < tech.era), `${tech.id} must depend on an earlier era`);
    }
    if (tech.id === 'iron_craft') assert.ok(chain.includes('bronze_work'));
  }
  assert.equal(SPARK_MAP.philosophy.requires?.length, 2);
});

test('unlockSpark rejects a modern technology without its ancient prerequisite', () => {
  const { state, player } = game(3);
  const prerequisites = getTechPrerequisiteChain('iron_craft').filter((id) => id !== 'bronze_work');
  player.sparks = prerequisites;
  player.lore = 5000;
  assert.deepEqual(getMissingTechPrerequisites(player, 'iron_craft'), ['bronze_work']);
  assert.equal(canUnlockSpark(player, 'iron_craft'), false);
  assert.equal(unlockSpark(state, 'player', 'iron_craft', 'pl'), false);
  player.sparks.push('bronze_work');
  assert.equal(canUnlockSpark(player, 'iron_craft'), true);
  assert.equal(unlockSpark(state, 'player', 'iron_craft', 'pl'), true);
});

test('loading an old save repairs its missing prerequisite links for every tribe', () => {
  const { state } = game(3);
  const veteran = state.factions.rival_1;
  veteran.sparks = ['iron_craft', 'theatre'];
  veteran.era = 3;
  normalizeResearch(veteran);
  for (const id of veteran.sparks) {
    for (const prereq of getTechPrerequisites(id)) assert.ok(veteran.sparks.includes(prereq), `${id} <- ${prereq}`);
  }
  assert.ok(veteran.sparks.includes('bronze_work'));
  assert.ok(veteran.sparks.includes('calendar'));
  const spy = new Set(veteran.sparks);
  normalizeResearch(veteran);
  assert.deepEqual(veteran.sparks, [...spy]);
});

test('rival AI never researches a technology before its prerequisites', () => {
  const { state } = game(3);
  const rival = state.factions.rival_1;
  rival.eliminated = false;
  rival.era = 3;
  rival.lore = 5000;
  rival.sparks = ['fire', 'basketry', 'grain', 'pottery', 'megaliths', 'bronze_work'];
  for (let i = 0; i < 10; i++) endTurn(state, 'en');
  for (const id of rival.sparks) {
    for (const prerequisite of getTechPrerequisites(id)) assert.ok(rival.sparks.includes(prerequisite), `${id} <- ${prerequisite}`);
  }
});

test('the tutorial is short and translated into all three languages', () => {
  for (const lang of ['pl', 'de', 'en'] as const) {
    assert.equal(TUTORIAL[lang].length, 6);
    for (const step of TUTORIAL[lang]) {
      assert.ok(step.title && step.body && step.tip && step.art);
    }
    assert.ok(LOCALES[lang].tutorial && LOCALES[lang].tutorialTitle && LOCALES[lang].techTree);
  }
});
