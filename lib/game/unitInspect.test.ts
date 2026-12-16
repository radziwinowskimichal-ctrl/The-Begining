import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { hexKey } from './hex';
import { generateWorld } from './mapGen';
import {
  buildUnitInspectSummary,
  getUnitAnimProfile,
  getUnitXpThreshold,
  UNIT_MAX_LEVEL,
} from './unitInspect';

describe('unitInspect pure summary', () => {
  it('computes combat stats, terrain defense, XP progress, and tribe perks accurately', () => {
    const state = generateWorld({
      tribeId: 'ferran',
      mapSize: 'compact',
      difficulty: 'balanced',
      seed: 101,
    });

    const hunter = state.units.find((u) => u.ownerId === 'player' && u.type === 'hunter');
    assert.ok(hunter, 'player should start with a hunter');

    const tile = state.tiles[hexKey(hunter.q, hunter.r)];
    tile.terrain = 'hills';
    hunter.fortified = true;
    hunter.level = 2;
    hunter.xp = 28;

    const summary = buildUnitInspectSummary(state, hunter, 'pl');
    assert.equal(summary.unitId, hunter.id);
    assert.equal(summary.unitType, 'hunter');
    assert.equal(summary.isCombat, true);
    assert.equal(summary.isRanged, false);
    assert.equal(summary.defenseBonusPct, 60); // hills (+30%) + fortified (+30%)
    assert.equal(summary.xpToNext, getUnitXpThreshold(2)); // 56
    assert.equal(summary.xpPct, 50);
    assert.equal(summary.status, 'fortified');
    assert.equal(summary.animProfile, 'warrior');
    assert.equal(summary.isTribeUnique, true);
    assert.ok(summary.combatStrength > 0);
    assert.ok(summary.flavorQuote.length > 0);
  });

  it('computes ranged stats, Phoenician archer bonus, and max level XP', () => {
    const state = generateWorld({
      tribeId: 'solarii',
      mapSize: 'compact',
      difficulty: 'balanced',
      seed: 202,
    });

    const baseUnit = state.units.find((u) => u.ownerId === 'player')!;
    const archer = {
      ...baseUnit,
      id: 'u_test_archer',
      type: 'archer' as const,
      hp: 68,
      maxHp: 68,
      moves: 0,
      maxMoves: 2,
      level: UNIT_MAX_LEVEL,
      xp: 0,
      fortified: false,
      autoExplore: false,
      marchTo: undefined,
    };
    state.units.push(archer);
    state.tiles[hexKey(archer.q, archer.r)].terrain = 'plains';

    const summary = buildUnitInspectSummary(state, archer, 'en');
    assert.equal(summary.isRanged, true);
    assert.equal(summary.range, 2);
    assert.ok(summary.rangedStrength && summary.rangedStrength > summary.meleeStrength);
    assert.equal(summary.vision, 3); // base 2 + solarii visionDelta 1 on plains
    assert.equal(summary.xpToNext, 0);
    assert.equal(summary.xpPct, 100);
    assert.equal(summary.status, 'exhausted');
    assert.equal(summary.animProfile, 'ranged');
    assert.ok(summary.abilities.some((a) => a.includes('Vision')));
  });

  it('maps unit classes to expected animation profiles and includes charges for artisans', () => {
    const state = generateWorld({
      tribeId: 'sylvanii',
      mapSize: 'compact',
      difficulty: 'balanced',
      seed: 303,
    });

    const baseUnit = state.units.find((u) => u.ownerId === 'player')!;
    const artisan = {
      ...baseUnit,
      id: 'u_test_artisan',
      type: 'artisan' as const,
      hp: 45,
      maxHp: 45,
      moves: 3,
      maxMoves: 3,
      charges: 4,
      level: 1,
      xp: 0,
      fortified: false,
      autoExplore: false,
      marchTo: undefined,
    };
    state.units.push(artisan);

    const summary = buildUnitInspectSummary(state, artisan, 'pl');
    assert.equal(summary.isCombat, false);
    assert.equal(summary.charges, 4);
    assert.equal(summary.animProfile, 'artisan');
    assert.equal(getUnitAnimProfile('catapult'), 'siege');
    assert.equal(getUnitAnimProfile('wolf'), 'beast');
    assert.equal(getUnitAnimProfile('caravan'), 'caravan');
    assert.equal(getUnitAnimProfile('forager'), 'scout');
  });
});
