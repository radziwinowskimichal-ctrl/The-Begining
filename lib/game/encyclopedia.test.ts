import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { artUrl } from './art';
import { BUILDINGS, ERAS, SPARKS, TRIBE_PRESETS, UNITS } from './data';
import {
  ALL_ENCYCLOPEDIA_RECORDS,
  filterEncyclopediaItems,
  getEncyclopediaEntry,
  getEncyclopediaIndex,
  getRelatedIndexItems,
  makeEntryId,
} from './encyclopedia';
import { generateWorld } from './mapGen';
import type { ImprovementType, Language, ResourceType, TerrainType } from './types';

const ALL_TERRAINS: TerrainType[] = ['water', 'coast', 'plains', 'forest', 'hills', 'mountain'];
const ALL_RESOURCES: ResourceType[] = ['mammoth', 'berries', 'wheat', 'stone', 'copper', 'relic', 'cattle'];
const ALL_IMPROVEMENTS: ImprovementType[] = ['farm', 'pasture', 'quarry', 'lumber', 'camp_hearth'];

test('encyclopedia covers 100% of eras, technologies, units, buildings, world hexes, and tribes', () => {
  const expectedIds = new Set<string>();

  for (const era of ERAS) expectedIds.add(makeEntryId({ category: 'eras', id: era.id }));
  for (const spark of SPARKS) expectedIds.add(makeEntryId({ category: 'technologies', id: spark.id }));
  for (const unit of Object.values(UNITS)) expectedIds.add(makeEntryId({ category: 'units', id: unit.type }));
  for (const building of Object.values(BUILDINGS)) {
    expectedIds.add(makeEntryId({ category: 'buildings', id: building.id }));
  }
  for (const terrain of ALL_TERRAINS) expectedIds.add(makeEntryId({ category: 'world', kind: 'terrain', id: terrain }));
  for (const resource of ALL_RESOURCES) {
    expectedIds.add(makeEntryId({ category: 'world', kind: 'resource', id: resource }));
  }
  for (const imp of ALL_IMPROVEMENTS) expectedIds.add(makeEntryId({ category: 'world', kind: 'improvement', id: imp }));
  for (const tribeId of Object.keys(TRIBE_PRESETS) as (keyof typeof TRIBE_PRESETS)[]) {
    expectedIds.add(makeEntryId({ category: 'tribes', id: tribeId }));
  }

  assert.equal(expectedIds.size, 98);
  assert.equal(ALL_ENCYCLOPEDIA_RECORDS.length, 98);

  const actualIds = new Set(ALL_ENCYCLOPEDIA_RECORDS.map((r) => r.entryId));
  assert.equal(actualIds.size, ALL_ENCYCLOPEDIA_RECORDS.length, 'entryId values must be unique');

  for (const id of expectedIds) {
    assert.ok(actualIds.has(id), `Missing encyclopedia entry for ${id}`);
  }
});

test('every encyclopedia record has full scholarly content in pl/en/de, valid cross-links, and real art assets', () => {
  const validIds = new Set(ALL_ENCYCLOPEDIA_RECORDS.map((r) => r.entryId));
  const fallbackUrl = artUrl('tech-fire');

  for (const rec of ALL_ENCYCLOPEDIA_RECORDS) {
    assert.ok(rec.relatedIds.length >= 2, `${rec.entryId} should have at least 2 related entries`);
    for (const rel of rec.relatedIds) {
      assert.ok(validIds.has(rel), `${rec.entryId} references unknown relatedId ${rel}`);
      assert.notEqual(rel, rec.entryId, `${rec.entryId} should not link to itself`);
    }

    const resolvedPrimaryUrl = artUrl(rec.art);
    if (rec.art !== 'tech-fire') {
      assert.notEqual(resolvedPrimaryUrl, fallbackUrl, `${rec.entryId} art ${rec.art} fell back to tech-fire`);
    }
    const primaryFile = path.join(process.cwd(), 'public', resolvedPrimaryUrl);
    assert.ok(fs.existsSync(primaryFile), `Missing image asset on disk for ${rec.entryId}: ${primaryFile}`);

    if (rec.secondaryArt) {
      const resolvedSecUrl = artUrl(rec.secondaryArt);
      if (rec.secondaryArt !== 'tech-fire') {
        assert.notEqual(
          resolvedSecUrl,
          fallbackUrl,
          `${rec.entryId} secondaryArt ${rec.secondaryArt} fell back to tech-fire`
        );
      }
      const secFile = path.join(process.cwd(), 'public', resolvedSecUrl);
      assert.ok(fs.existsSync(secFile), `Missing secondary image asset for ${rec.entryId}: ${secFile}`);
    }

    for (const lang of ['pl', 'en', 'de'] as Language[]) {
      const article = rec[lang];
      assert.ok(article.dating.trim().length > 3, `${rec.entryId}.${lang} missing dating`);
      assert.ok(article.discipline.trim().length > 3, `${rec.entryId}.${lang} missing discipline`);
      assert.ok(article.lead.trim().length > 40, `${rec.entryId}.${lang} lead too short`);
      assert.ok(article.figureCaption.trim().length > 10, `${rec.entryId}.${lang} caption too short`);
      assert.ok(article.paragraphs.length >= 2, `${rec.entryId}.${lang} needs at least 2 paragraphs`);
      assert.ok(article.scientificFacts.length >= 3, `${rec.entryId}.${lang} needs at least 3 scientific facts`);
    }
  }
});

test('encyclopedia search, category filtering, cross-links, and live chronicle status work across languages', () => {
  const plIndex = getEncyclopediaIndex('pl');
  assert.equal(plIndex.length, 98);

  const erasOnly = filterEncyclopediaItems(plIndex, 'eras', '');
  assert.equal(erasOnly.length, 4);

  const worldOnly = filterEncyclopediaItems(plIndex, 'world', '');
  assert.equal(worldOnly.length, 18);

  const bronociceHits = filterEncyclopediaItems(plIndex, 'all', 'Bronocic');
  assert.ok(
    bronociceHits.some((item) => item.entryId === 'tech:wheel'),
    'Searching scientific fact keyword "Bronocic" should surface tech:wheel'
  );

  const gobekliHits = filterEncyclopediaItems(plIndex, 'technologies', 'Göbekli');
  assert.ok(
    gobekliHits.some((item) => item.entryId === 'tech:megaliths'),
    'Filtering technologies by "Göbekli" should match tech:megaliths'
  );

  const game = generateWorld({ tribeId: 'sylvanii', mapSize: 'standard', difficulty: 'balanced', seed: 1001 });
  const fireEntry = getEncyclopediaEntry('tech:fire', { state: game, lang: 'pl' });
  assert.ok(fireEntry);
  assert.ok(fireEntry.mechanics.length >= 3);
  assert.ok(fireEntry.synergies.length >= 2);
  assert.ok(fireEntry.gameStatus && fireEntry.gameStatus.length > 0);

  const dryingEntry = getEncyclopediaEntry('building:drying_rack', { state: game, lang: 'pl' });
  assert.ok(dryingEntry);
  assert.ok(
    dryingEntry.synergies.some((s) => s.toLowerCase().includes('mamut')),
    'Drying rack encyclopedia entry should surface mammoth synergy'
  );

  const related = getRelatedIndexItems(fireEntry.relatedIds, 'en');
  assert.equal(related.length, fireEntry.relatedIds.length);
  assert.ok(related.every((r) => r.title.length > 0));
});
