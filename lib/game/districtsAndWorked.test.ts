import { strict as assert } from 'node:assert';
import { existsSync } from 'node:fs';
import { test } from 'node:test';
import { artUrl } from './art';
import { sound } from './audio';
import { BUILDINGS, BUILDING_ORDER, MAX_HEX_BUILDINGS } from './data';
import {
  buildImprovement,
  buyWithGold,
  endTurn,
  enqueueSettlementProduction,
  getBuildingBlockReason,
  getBuildingPlacementBonus,
  getBuildingPlacementBonusDetails,
  getNextBorderExpansionPreview,
  getSettlementEligibleBuildingTiles,
  getSettlementWorkedTiles,
  getSettlementYields,
  renameSettlement,
  setSettlementProduction,
  syncSettlementWorkedTiles,
  toggleSettlementWorkedTile,
} from './engine';
import { FLAVOR } from './flavor';
import { hexKey } from './hex';
import { LOCALES } from './i18n';
import { generateWorld } from './mapGen';
import { migrateGameState } from './storage';
import type { BuildingId, Language } from './types';

test('new Neolithic tech-gated buildings exist across data, art, and PL/DE/EN locales with synergy bonuses', () => {
  const newNeolithic: { id: BuildingId; spark: string }[] = [
    { id: 'canal', spark: 'irrigation' },
    { id: 'kraal', spark: 'husbandry' },
    { id: 'carpenter', spark: 'carpentry' },
    { id: 'kiln', spark: 'bronze_work' },
  ];

  for (const { id, spark } of newNeolithic) {
    assert.equal(BUILDINGS[id].era, 1);
    assert.equal(BUILDINGS[id].requiredSpark, spark);
    assert.ok(BUILDING_ORDER.includes(id));
    assert.ok(artUrl(`building-${id}`).startsWith('/assets/aistudio/'));
    for (const lang of ['pl', 'de', 'en'] as Language[]) {
      assert.ok(LOCALES[lang].buildings[id].name.length > 0);
      assert.ok(LOCALES[lang].buildings[id].desc.length > 0);
      assert.ok(FLAVOR[lang].buildings[id].length > 0);
    }
  }

  const state = generateWorld({ seed: 201, difficulty: 'balanced', tribeId: 'sylvanii', mapSize: 'compact' });
  state.factions.player.era = 1;
  const city = state.settlements.find((s) => s.ownerId === 'player')!;

  // Blocked before unlocking the Neolithic spark
  state.factions.player.sparks = [];
  for (const { id } of newNeolithic) {
    assert.equal(getBuildingBlockReason(state, city, id), 'spark');
  }

  // Unlocked after researching their respective Neolithic sparks
  state.factions.player.sparks = ['irrigation', 'husbandry', 'carpentry', 'bronze_work'];
  for (const { id } of newNeolithic) {
    assert.equal(getBuildingBlockReason(state, city, id), null);
  }

  // Verify hex placement synergy bonuses
  const riverTile = { ...state.tiles[hexKey(city.q, city.r)], hasRiver: true };
  assert.equal(getBuildingPlacementBonus(riverTile, 'canal').food, 1);
  const pastureTile = { ...riverTile, improvement: 'pasture' as const };
  assert.equal(getBuildingPlacementBonus(pastureTile, 'kraal').food, 1);
  const forestTile = { ...riverTile, terrain: 'forest' as const };
  assert.equal(getBuildingPlacementBonus(forestTile, 'carpenter').prod, 1);
  const hillsTile = { ...riverTile, terrain: 'hills' as const };
  assert.equal(getBuildingPlacementBonus(hillsTile, 'kiln').prod, 1);
});

test('settlement works at most 1 non-center hex per population level and allows player hex selection', () => {
  const state = generateWorld({ seed: 202, difficulty: 'balanced', tribeId: 'solarii', mapSize: 'compact' });
  const city = state.settlements.find((s) => s.ownerId === 'player')!;
  const centerKey = hexKey(city.q, city.r);
  const eligibleNonCenter = getSettlementEligibleBuildingTiles(state, city).filter((t) => t.key !== centerKey);
  assert.ok(eligibleNonCenter.length >= 3, 'city should have at least 3 owned neighbor hexes');

  // Pop 1 => exactly 1 worked hex
  city.pop = 1;
  syncSettlementWorkedTiles(state, city, true);
  assert.equal(getSettlementWorkedTiles(state, city).length, 1);

  // Toggling an unworked hex swaps within pop=1 cap cleanly (never exceeds 1)
  const firstKey = getSettlementWorkedTiles(state, city)[0].key;
  const alt = eligibleNonCenter.find((t) => t.key !== firstKey)!;
  assert.equal(toggleSettlementWorkedTile(state, city.id, alt.key), true);
  assert.deepEqual(
    getSettlementWorkedTiles(state, city).map((t) => t.key),
    [alt.key]
  );

  // Center tile cannot be toggled into workedTileKeys
  assert.equal(toggleSettlementWorkedTile(state, city.id, centerKey), false);

  // Growing to Pop 2 => unlocks selecting 2 worked hexes
  city.pop = 2;
  syncSettlementWorkedTiles(state, city, true);
  assert.equal(getSettlementWorkedTiles(state, city).length, 2);

  // Yields respond immediately when swapping worked tiles
  const before = getSettlementWorkedTiles(state, city);
  const third = eligibleNonCenter.find((t) => !before.some((b) => b.key === t.key))!;
  assert.equal(toggleSettlementWorkedTile(state, city.id, third.key), true);
  assert.equal(getSettlementWorkedTiles(state, city).length, 2);
  assert.ok(getSettlementWorkedTiles(state, city).some((t) => t.key === third.key));
  const y = getSettlementYields(state, city);
  assert.ok(y.food >= 2 && y.prod >= 2);
});

test('buildings are placed on a chosen hex (max 3 buildings + 1 improvement per hex) and migrate cleanly', () => {
  const state = generateWorld({ seed: 203, difficulty: 'balanced', tribeId: 'ferran', mapSize: 'compact' });
  state.factions.player.era = 1;
  state.factions.player.sparks = ['hideworking', 'grain', 'pottery', 'irrigation', 'husbandry', 'carpentry', 'bronze_work'];
  state.factions.player.gold = 2000;

  const city = state.settlements.find((s) => s.ownerId === 'player')!;
  const centerKey = hexKey(city.q, city.r);
  const plainsRing = getSettlementEligibleBuildingTiles(state, city).find(
    (t) => t.key !== centerKey && !t.improvement && (t.terrain === 'plains' || t.terrain === 'forest' || t.terrain === 'hills')
  )!;

  // Build 1 tile improvement on that hex via Artisan
  state.units.push({
    id: 'test_artisan_district',
    type: 'artisan',
    ownerId: 'player',
    q: plainsRing.q,
    r: plainsRing.r,
    hp: 40,
    maxHp: 40,
    moves: 2,
    maxMoves: 2,
    xp: 0,
    level: 1,
    fortified: false,
    autoExplore: false,
    charges: 2,
    acted: false,
    facing: 1,
  });
  assert.equal(buildImprovement(state, 'test_artisan_district', 'pl'), true);
  assert.ok(plainsRing.improvement, 'tile should hold 1 improvement');

  // Place 3 buildings onto the exact same hex alongside its 1 improvement
  assert.equal(buyWithGold(state, city.id, 'building', 'kraal', 'pl', undefined, plainsRing.key), true);
  assert.equal(buyWithGold(state, city.id, 'building', 'granary', 'pl', undefined, plainsRing.key), true);
  assert.equal(buyWithGold(state, city.id, 'building', 'canal', 'pl', undefined, plainsRing.key), true);

  assert.equal(plainsRing.buildings?.length, MAX_HEX_BUILDINGS);
  assert.ok(plainsRing.improvement, 'improvement remains intact alongside 3 district buildings');

  // Attempting to assign a 4th building to the already 3/3 hex must fail
  assert.equal(setSettlementProduction(state, city.id, 'building', 'kiln', undefined, plainsRing.key), false);
  assert.equal(enqueueSettlementProduction(state, city.id, 'building', 'kiln', undefined, plainsRing.key), false);
  assert.equal(buyWithGold(state, city.id, 'building', 'kiln', 'pl', undefined, plainsRing.key), false);

  // Assigning to another owned hex in city territory succeeds
  const otherHex = getSettlementEligibleBuildingTiles(state, city).find(
    (t) => t.key !== plainsRing.key && (t.buildings?.length ?? 0) < MAX_HEX_BUILDINGS
  )!;
  assert.equal(setSettlementProduction(state, city.id, 'building', 'kiln', undefined, otherHex.key), true);
  assert.equal(city.producing?.targetHexKey, otherHex.key);

  // Legacy migration puts unassigned s.buildings into tile.buildings (max 3 per hex) and clamps workedTileKeys
  for (const t of getSettlementEligibleBuildingTiles(state, city)) {
    t.buildings = undefined;
  }
  city.buildings = ['drying_rack', 'granary', 'canal', 'kiln'];
  city.pop = 1;
  city.workedTileKeys = ['bad_key', plainsRing.key, otherHex.key];
  migrateGameState(state);

  const totalTileBuildings = getSettlementEligibleBuildingTiles(state, city).reduce(
    (sum, t) => sum + (t.buildings?.length ?? 0),
    0
  );
  assert.equal(totalTileBuildings, 4);
  assert.ok(
    getSettlementEligibleBuildingTiles(state, city).every((t) => (t.buildings?.length ?? 0) <= MAX_HEX_BUILDINGS)
  );
  assert.equal(city.workedTileKeys.length, 1);
});

test('Paleolithic tech-gated buildings are balanced, localized, illustrated, and gated behind Era 0 sparks', () => {
  const newPaleolithic: { id: BuildingId; spark: string }[] = [
    { id: 'fire_pit', spark: 'fire' },
    { id: 'basket_store', spark: 'basketry' },
    { id: 'flint_knapper', spark: 'flint' },
    { id: 'smoke_lodge', spark: 'hideworking' },
  ];

  for (const { id, spark } of newPaleolithic) {
    const def = BUILDINGS[id];
    assert.equal(def.era, 0);
    assert.equal(def.requiredSpark, spark);
    assert.ok(def.cost >= BUILDINGS.totem.cost && def.cost <= 28, `${id} cost should sit cleanly between starter Era 0 and Neolithic`);
    assert.ok(def.cost < BUILDINGS.granary.cost, `${id} should be cheaper than Neolithic buildings`);
    assert.ok(BUILDING_ORDER.includes(id));
    assert.ok(existsSync(`public${artUrl(`building-${id}`)}`), `sprite missing for ${id}`);
    for (const lang of ['pl', 'de', 'en'] as Language[]) {
      assert.ok(LOCALES[lang].buildings[id].name.length > 0);
      assert.ok(LOCALES[lang].buildings[id].desc.length > 0);
      assert.ok(FLAVOR[lang].buildings[id].length > 0);
    }
  }

  const state = generateWorld({ seed: 204, difficulty: 'balanced', tribeId: 'sylvanii', mapSize: 'compact' });
  const city = state.settlements.find((s) => s.ownerId === 'player')!;
  assert.equal(state.factions.player.era, 0);

  state.factions.player.sparks = [];
  for (const { id } of newPaleolithic) {
    assert.equal(getBuildingBlockReason(state, city, id), 'spark');
  }

  state.factions.player.sparks = ['fire', 'basketry', 'flint', 'hideworking'];
  for (const { id } of newPaleolithic) {
    assert.equal(getBuildingBlockReason(state, city, id), null);
  }

  const centerTile = state.tiles[hexKey(city.q, city.r)];
  assert.equal(getBuildingPlacementBonus({ ...centerTile, hasRiver: true }, 'fire_pit').food, 1);
  assert.equal(getBuildingPlacementBonus({ ...centerTile, resource: 'berries' }, 'basket_store').food, 1);
  assert.equal(getBuildingPlacementBonus({ ...centerTile, terrain: 'hills' }, 'flint_knapper').prod, 1);
  assert.equal(getBuildingPlacementBonus({ ...centerTile, resource: 'mammoth' }, 'smoke_lodge').food, 1);
});

test('border expansion preview accurately predicts locked Era 0 and exact turns + hex in Era 1+', () => {
  const state = generateWorld({ seed: 205, difficulty: 'balanced', tribeId: 'solarii', mapSize: 'compact' });
  state.endless = true;
  state.factions.rival_1.eliminated = true;
  state.factions.rival_2.eliminated = true;
  const city = state.settlements.find((s) => s.ownerId === 'player')!;

  const era0Preview = getNextBorderExpansionPreview(state, city, 'pl');
  assert.equal(era0Preview.lockedByEra, true);
  assert.equal(era0Preview.turnsLeft, null);

  state.factions.player.era = 1;
  city.cultureStored = 0;
  city.cultureNeeded = 20;

  const preview = getNextBorderExpansionPreview(state, city, 'pl');
  assert.equal(preview.lockedByEra, false);
  assert.ok(preview.tile, 'Neolithic settlement should have an unowned candidate hex');
  assert.ok(preview.turnsLeft && preview.turnsLeft >= 1);
  assert.ok(preview.targetLabel && preview.targetLabel.length > 0);

  const predictedKey = preview.tile!.key;
  const predictedTurns = preview.turnsLeft!;
  assert.equal(state.tiles[predictedKey].ownerId, undefined);

  for (let i = 0; i < predictedTurns; i++) {
    endTurn(state, 'pl');
  }

  assert.equal(state.tiles[predictedKey].ownerId, 'player');
  assert.equal(state.tiles[predictedKey].settlementId, city.id);
});

test('sound engine tracks menu and gameplay music scenes cleanly', () => {
  sound.setMuted(false);
  sound.setMusicScene('menu', 0);
  assert.equal(sound.getMusicState().scene, 'menu');

  sound.setMusicScene('playing', 2);
  assert.equal(sound.getMusicState().scene, 'playing');
  assert.equal(sound.getMusicState().era, 2);

  sound.setMuted(true);
  assert.equal(sound.getMusicState().muted, true);
  sound.setMuted(false);
  sound.setMusicScene('none', 0);
});

test('settlement can be renamed with trimming, whitespace collapsing, length cap, and blank guard', () => {
  const state = generateWorld({ seed: 206, difficulty: 'balanced', tribeId: 'sylvanii', mapSize: 'compact' });
  const city = state.settlements.find((s) => s.ownerId === 'player')!;
  const originalName = city.name;

  assert.equal(renameSettlement(state, city.id, '   '), false);
  assert.equal(city.name, originalName);

  assert.equal(renameSettlement(state, city.id, '  Nowe   Ur  '), true);
  assert.equal(city.name, 'Nowe Ur');

  assert.equal(renameSettlement(state, city.id, 'BardzoDlugaNazwaMiastaKtoraPrzekraczaLimit28'), true);
  assert.equal(city.name.length, 28);
  assert.equal(renameSettlement(state, 'missing_city', 'Test'), false);
});

test('expanded Civ 6 building placement synergies return localized details and apply to settlement yields', () => {
  const state = generateWorld({ seed: 207, difficulty: 'balanced', tribeId: 'solarii', mapSize: 'compact' });
  state.factions.player.era = 2;
  state.factions.player.gold = 2500;
  const city = state.settlements.find((s) => s.ownerId === 'player')!;
  const baseTile = state.tiles[hexKey(city.q, city.r)];

  const dryingMammoth = getBuildingPlacementBonusDetails({ ...baseTile, resource: 'mammoth' }, 'drying_rack', 'pl');
  assert.equal(dryingMammoth.bonus.food, 2);
  assert.ok(dryingMammoth.reasons.includes(LOCALES.pl.synergyReasons.mammoth));

  const dryingPasture = getBuildingPlacementBonusDetails({ ...baseTile, improvement: 'pasture' }, 'drying_rack', 'en');
  assert.equal(dryingPasture.bonus.food, 1);
  assert.ok(dryingPasture.reasons.includes(LOCALES.en.synergyReasons.cattlePasture));

  assert.equal(getBuildingPlacementBonus({ ...baseTile, resource: 'relic' }, 'totem').lore, 2);
  assert.equal(getBuildingPlacementBonus({ ...baseTile, resource: 'wheat' }, 'granary').food, 1);
  assert.equal(getBuildingPlacementBonus({ ...baseTile, resource: 'stone' }, 'megalith').lore, 1);
  assert.equal(getBuildingPlacementBonus({ ...baseTile, resource: 'copper' }, 'foundry').prod, 2);
  assert.equal(getBuildingPlacementBonus({ ...baseTile, hasRoad: true }, 'agora').gold, 2);
  assert.equal(getBuildingPlacementBonus({ ...baseTile, hasRiver: true }, 'aqueduct').food, 2);
  assert.equal(getBuildingPlacementBonus({ ...baseTile, terrain: 'mountain' }, 'academy').lore, 2);
  assert.equal(getBuildingPlacementBonus({ ...baseTile, terrain: 'hills' }, 'palisade').prod, 1);
  assert.equal(getBuildingPlacementBonus({ ...baseTile, terrain: 'hills' }, 'ramparts').prod, 1);

  const bonusBuildings: BuildingId[] = [
    'drying_rack', 'totem', 'fire_pit', 'basket_store', 'flint_knapper', 'smoke_lodge',
    'granary', 'canal', 'kraal', 'megalith', 'carpenter', 'palisade', 'kiln',
    'tablet_house', 'foundry', 'agora', 'ramparts', 'aqueduct', 'academy',
  ];
  for (const lang of ['pl', 'de', 'en'] as Language[]) {
    for (const bId of bonusBuildings) {
      assert.ok((LOCALES[lang].buildingSynergies[bId] ?? '').length > 0, `${lang}.buildingSynergies.${bId} missing`);
    }
  }

  // Building drying_rack on a mammoth hex adds both base food and the +2 mammoth placement synergy
  const mammothTarget = getSettlementEligibleBuildingTiles(state, city)[0];
  mammothTarget.resource = undefined;
  const beforeYields = getSettlementYields(state, city);
  mammothTarget.resource = 'mammoth';
  assert.equal(setSettlementProduction(state, city.id, 'building', 'drying_rack', undefined, mammothTarget.key), true);
  assert.ok(city.producing);
  city.producing!.progress = BUILDINGS.drying_rack.cost;
  endTurn(state, 'pl');
  assert.ok(city.buildings.includes('drying_rack'));
  assert.ok(mammothTarget.buildings?.includes('drying_rack'));
  const afterYields = getSettlementYields(state, city);
  assert.ok(afterYields.food >= beforeYields.food + BUILDINGS.drying_rack.yields.food! + 2);
});

