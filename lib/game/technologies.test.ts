import { strict as assert } from 'node:assert';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { artUrl } from './art';
import { BUILDINGS, ERAS, SPARK_MAP, SPARKS, TECH_BRANCHES, UNITS } from './data';
import {
  advanceEra,
  applySciencePoints,
  buyWithGold,
  canAdvanceEra,
  canUnlockSpark,
  computeScore,
  endTurn,
  enqueueResearch,
  evaluateEurekas,
  formatTechTurns,
  getFactionIncome,
  getGoldPrice,
  getMissingTechPrerequisites,
  getSettlementMaxPop,
  getSettlementYields,
  getSparkCost,
  getTechPrerequisiteChain,
  getTechPrerequisites,
  getTechProgress,
  getTechTurnsEstimate,
  getTileYields,
  getUnitCombatStrength,
  getUnitTrainBlockReason,
  moveQueuedResearch,
  normalizeResearch,
  packPaleolithicCamp,
  performForage,
  removeQueuedResearch,
  setActiveResearch,
  unlockSpark,
} from './engine';
import { FLAVOR } from './flavor';
import { hexKey } from './hex';
import { LOCALES } from './i18n';
import { generateWorld, getUnitVision } from './mapGen';
import { TUTORIAL } from './tutorial';
import type { EraId, SparkId } from './types';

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

test('38 distinct illustrated technologies grouped in 4 thematic branches with complete translations', () => {
  assert.equal(new Set(SPARKS.map((s) => s.id)).size, 38);
  assert.deepEqual(
    TECH_BRANCHES.map((b) => [b.id, SPARKS.filter((s) => s.branch === b.id).length]),
    [
      ['craft', 10],
      ['military', 10],
      ['nature', 9],
      ['knowledge', 9],
    ]
  );

  for (const era of ERAS) {
    const techs = SPARKS.filter((s) => s.era === era.id);
    assert.ok(techs.length >= 9, `Era ${era.id} tech count`);
    assert.deepEqual(
      techs.filter((s) => s.isCatalyst).map((s) => s.id),
      era.catalystSpark ? [era.catalystSpark] : []
    );
    for (const { id } of techs) {
      assert.ok(existsSync(`public${artUrl(`tech-${id}`)}`), id);
      for (const lang of ['pl', 'de', 'en'] as const) {
        const { name, effect, eureka } = LOCALES[lang].sparks[id];
        assert.ok(name && effect && eureka && FLAVOR[lang].sparks[id], `${lang}: ${id}`);
        assert.ok(LOCALES[lang].techBranches[SPARK_MAP[id].branch], `${lang}: branch`);
      }
    }
  }
});

test('thematic non-linear branching paths include wheel->pottery and bow->swordsmithing->tactics', () => {
  const wheelChain = getTechPrerequisiteChain('pottery');
  assert.ok(wheelChain.includes('wheel'), 'pottery must branch from wheel');
  assert.ok(wheelChain.includes('basketry'), 'pottery merges basketry and wheel');

  const tacticsChain = getTechPrerequisiteChain('tactics');
  assert.ok(tacticsChain.includes('bow'));
  assert.ok(tacticsChain.includes('bronze_work'));
  assert.ok(tacticsChain.includes('iron_craft'));
  assert.ok(tacticsChain.includes('swordsmithing'));
  assert.ok(tacticsChain.includes('masonry'));
  assert.ok(tacticsChain.includes('architecture'));

  // Every tech's dependencies belong to its own thematic branch (self-contained thematic trees)
  for (const tech of SPARKS) {
    for (const req of tech.requires ?? []) {
      assert.equal(SPARK_MAP[req].branch, tech.branch, `${tech.id} -> ${req} should stay inside branch`);
    }
  }
});

test('Civ 6 per-turn science allocation, fractional turn estimation, queue overflow, and Eureka completion', () => {
  const { state, player } = game(1);
  player.lore = 0;
  player.activeResearch = null;
  player.researchQueue = [];
  player.researchProgress = {};

  // Check exact Civ 6-like fractional estimate: cost 34 at +10 science/turn => 3.4 turns (3,4 PL)
  const basketryEst = getTechTurnsEstimate(player, 'basketry', 10);
  assert.ok(basketryEst);
  assert.equal(basketryEst.cost, 34);
  assert.equal(basketryEst.exact, 3.4);
  assert.equal(formatTechTurns(basketryEst.exact, 'en'), '3.4');
  assert.equal(formatTechTurns(basketryEst.exact, 'pl'), '3,4');
  assert.equal(formatTechTurns(3.5, 'en'), '3.5');
  assert.equal(formatTechTurns(3.5, 'pl'), '3,5');

  // Selecting pottery auto-queues its missing prerequisite chain cleanly: fire -> basketry / carpentry -> wheel -> pottery
  assert.ok(setActiveResearch(state, 'player', 'pottery', 'pl'));
  assert.equal(player.activeResearch, 'fire');
  assert.ok(player.researchQueue.includes('pottery'));
  assert.ok(player.researchQueue.indexOf('wheel') < player.researchQueue.indexOf('pottery'));

  // Invalid reorder that puts pottery ahead of wheel is rejected
  const wheelIdx = player.researchQueue.indexOf('wheel');
  const potteryIdx = player.researchQueue.indexOf('pottery');
  assert.ok(potteryIdx === wheelIdx + 1);
  assert.equal(moveQueuedResearch(state, 'player', potteryIdx, -1), false);

  // Investing 10 science per turn applies progress to activeResearch without stockpiling
  applySciencePoints(state, 'player', 10, 'pl');
  assert.equal(player.lore, 0);
  assert.equal(getTechProgress(player, 'fire'), 10);
  const fireLeft = getTechTurnsEstimate(player, 'fire', 10);
  assert.equal(fireLeft?.exact, 1.8);

  // Investing 25 carries 7 overflow science into the next queued technology
  const unlocked = applySciencePoints(state, 'player', 25, 'pl');
  assert.deepEqual(unlocked, ['fire']);
  assert.ok(player.sparks.includes('fire'));
  assert.ok(player.activeResearch !== null && player.activeResearch !== 'fire');
  assert.equal(getTechProgress(player, player.activeResearch), 7);
  assert.equal(player.lore, 0);

  // Enqueuing & removing clears dependents properly
  player.activeResearch = null;
  player.researchQueue = [];
  assert.ok(enqueueResearch(state, 'player', 'tracking', 'en'));
  assert.equal(player.activeResearch, 'tracking');
  assert.ok(enqueueResearch(state, 'player', 'flint', 'en'));
  assert.ok(enqueueResearch(state, 'player', 'bow', 'en'));
  assert.equal(player.researchQueue.length, 2);
  // Removing flint also drops bow which depends on it
  assert.ok(removeQueuedResearch(state, 'player', 0));
  assert.deepEqual(player.researchQueue, []);

  // Civ 6 Eureka rule: if active progress >= 70% discounted cost when Eureka triggers, complete immediately!
  player.sparks = ['fire', 'tracking', 'flint'];
  player.activeResearch = 'bow'; // cost 62 -> discounted 43
  player.researchProgress = { bow: 45 };
  player.stats.huntCount = 1;
  evaluateEurekas(state, 'player', 'en');
  assert.ok(player.eurekas.includes('bow'));
  assert.ok(player.sparks.includes('bow'));
  assert.equal(player.activeResearch, null);
});

test('a catalyst and choices from its era suffice, with earlier options retained', () => {
  const { state, discover, player } = game();
  assert.equal(unlockSpark(state, 'player', 'carpentry', 'en'), false);
  assert.equal(unlockSpark(state, 'player', 'iron_craft', 'en'), false);
  assert.equal(player.lore, 5000);
  discover('hideworking');
  discover('grain');
  discover('fire');
  assert.equal(canAdvanceEra(player), true);
  assert.ok(advanceEra(state, 'player', 'pl'));
  assert.equal(unlockSpark(state, 'player', 'iron_craft', 'en'), false);

  discover('tracking');
  discover('flint');
  discover('bow');
  discover('leather_armor');
  discover('bronze_work');
  assert.equal(canAdvanceEra(player), true);
  assert.ok(advanceEra(state, 'player', 'pl'));

  discover('masonry');
  discover('oral_tradition');
  discover('star_lore');
  discover('megaliths');
  discover('writing');
  assert.equal(canAdvanceEra(player), true);
  assert.ok(advanceEra(state, 'player', 'pl'));
  assert.equal(player.era, 3);
  assert.equal(unlockSpark(state, 'player', 'iron_craft', 'en'), true);
  assert.equal(canAdvanceEra(player), false);
});

test('a rival AI queues and invests per-turn science along its missing catalyst path', () => {
  const { state } = game();
  const rival = state.factions.rival_1;
  rival.eliminated = false;
  rival.sparks = ['fire', 'basketry', 'hideworking'];
  rival.lore = 0;
  rival.activeResearch = null;
  rival.researchQueue = [];
  rival.researchProgress = {};

  endTurn(state, 'en');
  assert.equal(rival.activeResearch, 'grain');
  assert.ok((rival.researchProgress.grain ?? 0) > 0);
  assert.equal(rival.era, 0);

  rival.lore = SPARK_MAP.grain.cost;
  endTurn(state, 'en');
  assert.ok(rival.sparks.includes('grain'));
  assert.equal(rival.era, 1);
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

test('new technologies provide distinct unit, yield, city, and diplomatic bonuses', () => {
  const { state, city, center, player, satisfy, discover, own } = game(3);
  player.sparks = [];
  player.eurekas = [];

  // Unit training requirements: bow unlocks archer, swordsmithing unlocks legionary
  assert.ok(getUnitTrainBlockReason(state, 'player', 'archer'));
  own('bow');
  assert.equal(getUnitTrainBlockReason(state, 'player', 'archer'), null);
  assert.ok(getUnitTrainBlockReason(state, 'player', 'legionary'));

  // Combat & mobility bonuses from bow, leather_armor, swordsmithing, tactics
  const [forager, hunter] = state.units;
  const hunterHpBefore = hunter.maxHp;
  const hunterMovesBefore = hunter.maxMoves;
  const hunterAtk = getUnitCombatStrength(state, hunter);
  assert.ok(hunterAtk > UNITS.hunter.strength); // includes bow (+3) and flint (+4)
  satisfy('leather_armor');
  discover('leather_armor');
  satisfy('tactics');
  discover('tactics');
  assert.equal(hunter.maxHp, hunterHpBefore + 15);
  assert.equal(hunter.maxMoves, hunterMovesBefore + 1);
  assert.equal(getUnitTrainBlockReason(state, 'player', 'legionary'), null);

  // Star lore gives +1 vision to civilians & +1 lore on mountains (1 base + 1 = 2)
  own('star_lore');
  assert.equal(getTileYields({ ...center, terrain: 'mountain', resource: undefined, improvement: undefined }, player).lore, 2);

  // Herbalism gives +1 food on berries & +6 passive healing/turn (2 plains + 2 berries + 1 herbalism = 5)
  own('herbalism');
  assert.equal(getTileYields({ ...center, terrain: 'plains', resource: 'berries', improvement: undefined, hasRiver: false }, player).food, 5);
  forager.hp = 20;
  endTurn(state, 'en');
  assert.ok(forager.hp >= 26);

  // Agronomy adds +1 pop cap and +1 food on farms & pastures
  const baseCap = ERAS[player.era].maxPop;
  own('agronomy');
  assert.equal(getTileYields({ ...center, terrain: 'plains', resource: undefined, improvement: 'farm', hasRiver: false }, player).food, 7);
  assert.equal(getSettlementMaxPop(state, city), baseCap + 1);

  // Oral tradition, law_codes, kiln_glaze, fermentation, guilds, mathematics boost settlement yields
  city.buildings.push('granary', 'tablet_house', 'kraal');
  const syBefore = getSettlementYields(state, city);
  own('oral_tradition', 'law_codes', 'kiln_glaze', 'fermentation', 'guilds', 'mathematics');
  const syAfter = getSettlementYields(state, city);
  assert.ok(syAfter.lore > syBefore.lore);
  assert.ok(syAfter.gold > syBefore.gold);
  assert.ok(syAfter.food > syBefore.food);
  assert.ok(syAfter.prod > syBefore.prod);

  // Diplomacy lore grants +2 lore per active trade pact
  state.factions.rival_1.eliminated = false;
  state.factions.rival_1.diplomacy = 'trade';
  const incBefore = getFactionIncome(state, 'player').lore;
  own('diplomacy_lore');
  const incAfter = getFactionIncome(state, 'player').lore;
  assert.equal(incAfter, incBefore + 2);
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
    id,
    fromId: city.id,
    toId: id,
    ownerId: 'player',
    path: [],
    goldPerTurn: 4,
    foodPerTurn: 2,
    prodPerTurn: 1,
    progressOffset: 0,
  }));
  satisfy('fermentation');
  satisfy('weights');
  player.sparks.push('fermentation');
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

test('Eureka discounts are earned once, charged correctly, and never unlock a future era', () => {
  const { state, city, player, discover, satisfy } = game();
  const ids: SparkId[] = [
    'tracking',
    'basketry',
    'hideworking',
    'irrigation',
    'carpentry',
    'husbandry',
    'sailing',
    'weights',
    'calendar',
    'coinage',
    'watermill',
    'theatre',
  ];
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

test('the thematic research graphs are acyclic, complete and every later era depends on an earlier one', () => {
  const ids = new Set(SPARKS.map((tech) => tech.id));
  assert.equal(ids.size, 38);
  for (const tech of SPARKS) {
    const chain = getTechPrerequisiteChain(tech.id);
    assert.ok(chain.every((id) => ids.has(id) && SPARK_MAP[id].era <= tech.era), tech.id);
    assert.equal(chain.filter((id) => id === tech.id).length, 0, tech.id);
    if (tech.era > 0) {
      assert.ok(chain.some((id) => SPARK_MAP[id].era < tech.era), `${tech.id} must depend on an earlier era`);
    }
    if (tech.id === 'iron_craft') assert.ok(chain.includes('bronze_work'));
    if (tech.id === 'pottery') assert.ok(chain.includes('wheel'));
    if (tech.id === 'swordsmithing') assert.ok(chain.includes('bow'));
  }
  assert.equal(SPARK_MAP.philosophy.requires?.length, 3);
});

test('unlockSpark rejects a modern technology without its prerequisite', () => {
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
  assert.ok(veteran.sparks.includes('bow'));
  assert.ok(veteran.sparks.includes('writing'));
  assert.ok(veteran.sparks.includes('megaliths'));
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
  rival.sparks = ['fire', 'basketry', 'hideworking', 'grain', 'carpentry', 'wheel', 'pottery'];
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
