import {
  BUILDINGS,
  ERAS,
  SPARKS,
  SPARK_MAP,
  TRIBE_BUILDING_MODS,
  TRIBE_PRESETS,
  TRIBE_UNIT_MODS,
  UNITS,
} from '../data';
import { LOCALES, formatEraYear } from '../i18n';
import type {
  BuildingId,
  EraId,
  GameState,
  ImprovementType,
  Language,
  ResourceType,
  SparkId,
  TerrainType,
  TribePresetId,
  UnitType,
  Yields,
} from '../types';
import { BUILDING_EARLY_RECORDS } from './recordsBuildingsEarly';
import { BUILDING_LATE_RECORDS } from './recordsBuildingsLate';
import { ERA_AND_EARLY_TECH_RECORDS } from './recordsErasAndEarlyTech';
import { LATE_TECH_RECORDS } from './recordsLateTech';
import { NEW_TECH_RECORDS } from './recordsNewTech';
import { UNIT_AND_TRIBE_RECORDS } from './recordsUnitsAndTribes';
import { WORLD_RECORDS } from './recordsWorld';
import type {
  EncyclopediaCategory,
  EncyclopediaEntry,
  EncyclopediaIndexItem,
  EncyclopediaRecordBlueprint,
  EncyclopediaResolverInput,
  EncyclopediaStatRow,
} from './types';

export * from './types';

export const ALL_ENCYCLOPEDIA_RECORDS: EncyclopediaRecordBlueprint[] = [
  ...ERA_AND_EARLY_TECH_RECORDS,
  ...LATE_TECH_RECORDS,
  ...NEW_TECH_RECORDS,
  ...UNIT_AND_TRIBE_RECORDS,
  ...BUILDING_EARLY_RECORDS,
  ...BUILDING_LATE_RECORDS,
  ...WORLD_RECORDS,
];

const RECORD_MAP: Record<string, EncyclopediaRecordBlueprint> = Object.fromEntries(
  ALL_ENCYCLOPEDIA_RECORDS.map((r) => [r.entryId, r])
);

const STAT_LABELS: Record<
  Language,
  {
    era: string;
    costProd: string;
    costLore: string;
    costGold: string;
    yields: string;
    strength: string;
    ranged: string;
    hp: string;
    moves: string;
    vision: string;
    charges: string;
    defense: string;
    popCap: string;
    score: string;
    requires: string;
    eureka: string;
    territory: string;
    maxCities: string;
    maxPop: string;
    sparksNeeded: string;
    citiesRoster: string;
    tribeBonus: string;
    moveCost: string;
    impassable: string;
    waterTile: string;
    builtInGame: string;
    activeUnitsInGame: string;
    unlockedInGame: string;
    availableInGame: string;
    lockedInGame: string;
    eurekaActiveInGame: string;
    eraReachedInGame: string;
    eraUpcomingInGame: string;
    yourTribeInGame: string;
    rivalTribeInGame: string;
    metInGame: string;
    unmetInGame: string;
    none: string;
    food: string;
    prod: string;
    lore: string;
    gold: string;
    terrainKind: string;
    resourceKind: string;
    improvementKind: string;
    obsoleteEra: string;
    unlocks: string;
    wonderNote: string;
    cityStrikeNote: string;
  }
> = {
  pl: {
    era: 'Epoka',
    costProd: 'Koszt produkcji',
    costLore: 'Koszt wiedzy',
    costGold: 'Zakup za złoto',
    yields: 'Plony bazowe',
    strength: 'Siła walki',
    ranged: 'Ostrzał (zasięg)',
    hp: 'Wytrzymałość (HP)',
    moves: 'Punkty ruchu',
    vision: 'Zasięg wzroku',
    charges: 'Ładunki budowy',
    defense: 'Obrona osady',
    popCap: 'Limit populacji',
    score: 'Premia punktów',
    requires: 'Wymaga wcześniej',
    eureka: 'Warunek Eureki (-30%)',
    territory: 'Maks. promień granic',
    maxCities: 'Limit osad',
    maxPop: 'Maks. populacja miasta',
    sparksNeeded: 'Próg przejścia epoki',
    citiesRoster: 'Historyczne miasta',
    tribeBonus: 'Zdolność plemienna',
    moveCost: 'Koszt wejścia',
    impassable: 'Nieprzekraczalne dla jednostek',
    waterTile: 'Akwen wodny (niedostępny dla piechoty)',
    builtInGame: 'Zbudowano w Twoim imperium: {0} szt.',
    activeUnitsInGame: 'Aktywne w Twoim plemieniu: {0}',
    unlockedInGame: 'Odkryto w bieżącej kronice',
    availableInGame: 'Dostępna do odkrycia teraz',
    lockedInGame: 'Wymaga wcześniejszych odkryć',
    eurekaActiveInGame: 'Eureka aktywna (-30% kosztu)',
    eraReachedInGame: 'Epoka osiągnięta w tej grze',
    eraUpcomingInGame: 'Przyszła epoka do osiągnięcia',
    yourTribeInGame: 'Twoja obecna cywilizacja',
    rivalTribeInGame: 'Rywal na mapie',
    metInGame: 'nawiązano kontakt',
    unmetInGame: 'jeszcze nieodkryta',
    none: 'Brak',
    food: 'Żywności',
    prod: 'Produkcji',
    lore: 'Wiedzy',
    gold: 'Złota',
    terrainKind: 'Typ terenu',
    resourceKind: 'Zasób naturalny',
    improvementKind: 'Ulepszenie terenu',
    obsoleteEra: 'Zastępowana od epoki',
    unlocks: 'Odblokowuje',
    wonderNote: 'Cud Świata — możliwy do wzniesienia tylko raz na mapę.',
    cityStrikeNote: 'Umożliwia osadzie ostrzał dystansowy pobliskich wrogów.',
  },
  en: {
    era: 'Era',
    costProd: 'Production Cost',
    costLore: 'Lore Cost',
    costGold: 'Gold Purchase',
    yields: 'Base Yields',
    strength: 'Combat Strength',
    ranged: 'Ranged Attack (range)',
    hp: 'Hit Points (HP)',
    moves: 'Movement',
    vision: 'Sight Range',
    charges: 'Build Charges',
    defense: 'City Defense',
    popCap: 'Pop Cap Bonus',
    score: 'Score Bonus',
    requires: 'Prerequisites',
    eureka: 'Eureka Trigger (-30%)',
    territory: 'Max Territory Radius',
    maxCities: 'Settlement Cap',
    maxPop: 'Max City Population',
    sparksNeeded: 'Ascension Requirement',
    citiesRoster: 'Historical City List',
    tribeBonus: 'Civilization Trait',
    moveCost: 'Move Cost',
    impassable: 'Impassable terrain',
    waterTile: 'Open water (impassable to land units)',
    builtInGame: 'Built in your realm: {0}',
    activeUnitsInGame: 'Active in your forces: {0}',
    unlockedInGame: 'Discovered in current match',
    availableInGame: 'Available for discovery now',
    lockedInGame: 'Requires earlier discoveries',
    eurekaActiveInGame: 'Eureka active (-30% cost)',
    eraReachedInGame: 'Era reached in current chronicle',
    eraUpcomingInGame: 'Future era',
    yourTribeInGame: 'Your active civilization',
    rivalTribeInGame: 'Rival on map',
    metInGame: 'met',
    unmetInGame: 'unmet',
    none: 'None',
    food: 'Food',
    prod: 'Prod.',
    lore: 'Lore',
    gold: 'Gold',
    terrainKind: 'Terrain Type',
    resourceKind: 'Natural Resource',
    improvementKind: 'Tile Improvement',
    obsoleteEra: 'Obsolete in Era',
    unlocks: 'Unlocks',
    wonderNote: 'World Wonder — unique global project.',
    cityStrikeNote: 'Grants settlement ranged strike against nearby enemies.',
  },
  de: {
    era: 'Epoche',
    costProd: 'Produktionskosten',
    costLore: 'Wissenskosten',
    costGold: 'Goldkauf',
    yields: 'Grunderträge',
    strength: 'Kampfstärke',
    ranged: 'Fernkampf (Reichweite)',
    hp: 'Trefferpunkte (HP)',
    moves: 'Bewegung',
    vision: 'Sichtweite',
    charges: 'Bau-Ladungen',
    defense: 'Stadtverteidigung',
    popCap: 'Bevölkerungs-Limit',
    score: 'Punktebonus',
    requires: 'Voraussetzungen',
    eureka: 'Heureka-Auslöser (-30%)',
    territory: 'Max. Grenzradius',
    maxCities: 'Siedlungslimit',
    maxPop: 'Max. Stadtbevölkerung',
    sparksNeeded: 'Aufstiegsschwelle',
    citiesRoster: 'Historische Städte',
    tribeBonus: 'Zivilisationsmerkmal',
    moveCost: 'Bewegungskosten',
    impassable: 'Unpassierbares Gelände',
    waterTile: 'Offenes Wasser (für Landtruppen unpassierbar)',
    builtInGame: 'In deinem Reich gebaut: {0}',
    activeUnitsInGame: 'In deinen Streitkräften aktiv: {0}',
    unlockedInGame: 'In dieser Chronik entdeckt',
    availableInGame: 'Jetzt erforschbar',
    lockedInGame: 'Benötigt frühere Entdeckungen',
    eurekaActiveInGame: 'Heureka aktiv (-30% Kosten)',
    eraReachedInGame: 'Epoche bereits erreicht',
    eraUpcomingInGame: 'Zukünftige Epoche',
    yourTribeInGame: 'Deine aktuelle Zivilisation',
    rivalTribeInGame: 'Rivale auf der Karte',
    metInGame: 'bekannt',
    unmetInGame: 'unbekannt',
    none: 'Keine',
    food: 'Nahrung',
    prod: 'Prod.',
    lore: 'Wissen',
    gold: 'Gold',
    terrainKind: 'Geländetyp',
    resourceKind: 'Naturressource',
    improvementKind: 'Feldmodernisierung',
    obsoleteEra: 'Veraltet ab Epoche',
    unlocks: 'Schaltet frei',
    wonderNote: 'Weltwunder — weltweit einmaliges Bauprojekt.',
    cityStrikeNote: 'Ermöglicht der Siedlung Fernbeschuss auf nahe Feinde.',
  },
};

function formatYields(y: Partial<Yields>, lang: Language): string {
  const S = STAT_LABELS[lang];
  const parts: string[] = [];
  if (y.food) parts.push(`+${y.food} ${S.food}`);
  if (y.prod) parts.push(`+${y.prod} ${S.prod}`);
  if (y.lore) parts.push(`+${y.lore} ${S.lore}`);
  if (y.gold) parts.push(`+${y.gold} ${S.gold}`);
  return parts.length > 0 ? parts.join(' • ') : S.none;
}

function getWorldTitleAndSubtitle(
  bp: EncyclopediaRecordBlueprint,
  lang: Language
): { title: string; subtitle: string; worldKindLabel: string } {
  const L = LOCALES[lang];
  const S = STAT_LABELS[lang];
  const [, rawId] = bp.entryId.split(':');
  if (bp.worldKind === 'terrain') {
    const id = rawId as TerrainType;
    return {
      title: L.terrains[id],
      subtitle: S.terrainKind,
      worldKindLabel: S.terrainKind,
    };
  }
  if (bp.worldKind === 'resource') {
    const id = rawId as ResourceType;
    return {
      title: L.resources[id],
      subtitle: S.resourceKind,
      worldKindLabel: S.resourceKind,
    };
  }
  const id = rawId as ImprovementType;
  return {
    title: L.improvements[id],
    subtitle: S.improvementKind,
    worldKindLabel: S.improvementKind,
  };
}

function resolveMeta(
  bp: EncyclopediaRecordBlueprint,
  lang: Language
): { title: string; subtitle: string; kicker: string; categoryLabel: string } {
  const L = LOCALES[lang];
  const catLabel = L.encyclopediaCategories[bp.category];
  const [prefix, rawId] = bp.entryId.split(':');

  if (prefix === 'era') {
    const eraId = Number(rawId) as EraId;
    const def = ERAS[eraId];
    return {
      title: L.eras[eraId].name,
      subtitle: L.eras[eraId].tagline,
      kicker: `${catLabel} • ${formatEraYear(eraId, def.turnSpanStart, lang)}`,
      categoryLabel: catLabel,
    };
  }
  if (prefix === 'tech') {
    const id = rawId as SparkId;
    const def = SPARK_MAP[id];
    return {
      title: L.sparks[id].name,
      subtitle: L.sparks[id].effect,
      kicker: `${L.eras[def.era].name}${def.isCatalyst ? ` • ${L.catalystBadge}` : ''}`,
      categoryLabel: catLabel,
    };
  }
  if (prefix === 'unit') {
    const id = rawId as UnitType;
    const def = UNITS[id];
    return {
      title: L.units[id].name,
      subtitle: L.units[id].role,
      kicker: `${catLabel} • ${L.eras[def.era].name}`,
      categoryLabel: catLabel,
    };
  }
  if (prefix === 'building') {
    const id = rawId as BuildingId;
    const def = BUILDINGS[id];
    return {
      title: L.buildings[id].name,
      subtitle: L.buildings[id].desc,
      kicker: `${def.isWonder ? L.wondersBadge : catLabel} • ${L.eras[def.era].name}`,
      categoryLabel: catLabel,
    };
  }
  if (prefix === 'tribe') {
    const id = rawId as TribePresetId;
    return {
      title: L.tribes[id].name,
      subtitle: L.tribes[id].bonus,
      kicker: catLabel,
      categoryLabel: catLabel,
    };
  }

  const world = getWorldTitleAndSubtitle(bp, lang);
  return {
    title: world.title,
    subtitle: world.subtitle,
    kicker: world.worldKindLabel,
    categoryLabel: catLabel,
  };
}

function buildMechanicsAndSynergies(
  bp: EncyclopediaRecordBlueprint,
  lang: Language,
  state?: GameState | null
): { mechanics: EncyclopediaStatRow[]; synergies: string[]; gameStatus?: string } {
  const L = LOCALES[lang];
  const S = STAT_LABELS[lang];
  const [prefix, rawId] = bp.entryId.split(':');
  const mechanics: EncyclopediaStatRow[] = [];
  const synergies: string[] = [];
  let gameStatus: string | undefined;

  const human = state ? state.factions.player ?? Object.values(state.factions).find((f) => !f.isAI) : undefined;

  if (prefix === 'era') {
    const eraId = Number(rawId) as EraId;
    const def = ERAS[eraId];
    mechanics.push(
      { label: S.maxCities, value: String(def.maxSettlements) },
      { label: S.maxPop, value: String(def.maxPop) },
      { label: S.territory, value: String(def.territoryMaxRadius) },
      {
        label: S.sparksNeeded,
        value: def.catalystSpark
          ? `${L.sparks[def.catalystSpark].name} + 1`
          : `${def.sparksRequiredToAdvance}`,
      }
    );
    for (const c of L.eras[eraId].changes) {
      synergies.push(c);
    }
    if (human) {
      gameStatus = human.era >= eraId ? S.eraReachedInGame : S.eraUpcomingInGame;
    }
  } else if (prefix === 'tech') {
    const id = rawId as SparkId;
    const def = SPARK_MAP[id];
    mechanics.push(
      { label: S.era, value: L.eras[def.era].name },
      { label: S.costLore, value: String(def.cost) },
      {
        label: S.requires,
        value:
          def.requires && def.requires.length > 0
            ? def.requires.map((req) => L.sparks[req].name).join(' + ')
            : L.noPrerequisites,
      },
      { label: S.eureka, value: L.sparks[id].eureka }
    );
    synergies.push(L.sparks[id].effect);

    const unlockedBuildings = Object.values(BUILDINGS)
      .filter((b) => b.requiredSpark === id)
      .map((b) => L.buildings[b.id].name);
    const unlockedUnits = Object.values(UNITS)
      .filter((u) => u.requiredSpark === id)
      .map((u) => L.units[u.type].name);
    const leadsTo = SPARKS.filter((s) => s.requires?.includes(id)).map((s) => L.sparks[s.id].name);

    if (unlockedBuildings.length > 0 || unlockedUnits.length > 0) {
      synergies.push(`${S.unlocks}: ${[...unlockedBuildings, ...unlockedUnits].join(', ')}`);
    }
    if (leadsTo.length > 0) {
      synergies.push(`→ ${leadsTo.join(', ')}`);
    }

    if (human) {
      if (human.sparks.includes(id)) {
        gameStatus = S.unlockedInGame;
      } else {
        const prereqOk = !def.requires || def.requires.every((r) => human.sparks.includes(r));
        const eurekaActive = human.eurekas.includes(id);
        gameStatus = [
          prereqOk && human.era >= def.era ? S.availableInGame : S.lockedInGame,
          eurekaActive ? S.eurekaActiveInGame : '',
        ]
          .filter(Boolean)
          .join(' • ');
      }
    }
  } else if (prefix === 'unit') {
    const type = rawId as UnitType;
    const def = UNITS[type];
    mechanics.push(
      { label: S.era, value: L.eras[def.era].name },
      { label: S.hp, value: String(def.maxHp) },
      { label: S.moves, value: String(def.moves) },
      { label: S.vision, value: String(def.vision) }
    );
    if (!def.isWild && def.cost < 900) {
      mechanics.push({ label: S.costProd, value: String(def.cost) });
    }
    if (def.goldCost !== undefined) {
      mechanics.push({ label: S.costGold, value: String(def.goldCost) });
    }
    if (def.strength > 0) {
      mechanics.push({ label: S.strength, value: String(def.strength) });
    }
    if (def.ranged !== undefined) {
      mechanics.push({ label: S.ranged, value: `${def.ranged} (${def.range ?? 2})` });
    }
    if (def.charges !== undefined) {
      mechanics.push({ label: S.charges, value: String(def.charges) });
    }
    if (def.requiredSpark) {
      mechanics.push({ label: S.requires, value: L.sparks[def.requiredSpark].name });
    }
    if (def.obsoleteEra !== undefined) {
      mechanics.push({ label: S.obsoleteEra, value: L.eras[def.obsoleteEra].name });
    }

    for (const tribeId of ['sylvanii', 'solarii', 'ferran'] as TribePresetId[]) {
      const mod = TRIBE_UNIT_MODS[tribeId]?.[type];
      const custom = L.tribeUnits[tribeId]?.[type];
      if (mod && custom) {
        synergies.push(`${L.tribes[tribeId].name}: ${custom.name} — ${custom.role}`);
      }
    }

    if (human && state) {
      const count = Object.values(state.units).filter((u) => u.ownerId === human.id && u.type === type).length;
      if (count > 0) {
        gameStatus = S.activeUnitsInGame.replace('{0}', String(count));
      }
    }
  } else if (prefix === 'building') {
    const id = rawId as BuildingId;
    const def = BUILDINGS[id];
    mechanics.push(
      { label: S.era, value: L.eras[def.era].name },
      { label: S.costProd, value: String(def.cost) }
    );
    if (def.goldCost !== undefined) {
      mechanics.push({ label: S.costGold, value: String(def.goldCost) });
    }
    if (Object.keys(def.yields).length > 0) {
      mechanics.push({ label: S.yields, value: formatYields(def.yields, lang) });
    }
    if (def.defenseBonus) {
      mechanics.push({ label: S.defense, value: `+${def.defenseBonus} HP` });
    }
    if (def.popCapBonus) {
      mechanics.push({ label: S.popCap, value: `+${def.popCapBonus}` });
    }
    if (def.scoreBonus) {
      mechanics.push({ label: S.score, value: `+${def.scoreBonus}` });
    }
    if (def.requiredSpark) {
      mechanics.push({ label: S.requires, value: L.sparks[def.requiredSpark].name });
    }

    const syn = L.buildingSynergies[id];
    if (syn) synergies.push(syn);
    if (def.canCityStrike) synergies.push(S.cityStrikeNote);
    if (def.isWonder) synergies.push(S.wonderNote);

    for (const tribeId of ['sylvanii', 'solarii', 'ferran'] as TribePresetId[]) {
      const mod = TRIBE_BUILDING_MODS[tribeId]?.[id];
      const custom = L.tribeBuildings[tribeId]?.[id];
      if (mod && custom) {
        synergies.push(`${L.tribes[tribeId].name}: ${custom.name} — ${custom.desc}`);
      }
    }

    if (human && state) {
      const builtCount = Object.values(state.settlements)
        .filter((s) => s.ownerId === human.id)
        .reduce((acc, s) => acc + (s.buildings.includes(id) ? 1 : 0), 0);
      gameStatus = S.builtInGame.replace('{0}', String(builtCount));
    }
  } else if (prefix === 'tribe') {
    const id = rawId as TribePresetId;
    mechanics.push(
      { label: S.tribeBonus, value: L.tribes[id].bonus },
      { label: S.citiesRoster, value: TRIBE_PRESETS[id].names.join(', ') }
    );
    const tu = L.tribeUnits[id] ?? {};
    for (const u of Object.values(tu)) {
      if (u) synergies.push(`${u.name}: ${u.role}`);
    }
    const tb = L.tribeBuildings[id] ?? {};
    for (const b of Object.values(tb)) {
      if (b) synergies.push(`${b.name}: ${b.desc}`);
    }

    if (state) {
      const fac = Object.values(state.factions).find((f) => f.presetId === id);
      if (fac) {
        if (!fac.isAI) {
          gameStatus = S.yourTribeInGame;
        } else {
          const met = fac.diplomacy !== 'unmet' ? S.metInGame : S.unmetInGame;
          gameStatus = `${S.rivalTribeInGame} (${met})`;
        }
      }
    }
  } else if (prefix === 'terrain') {
    const id = rawId as TerrainType;
    if (id === 'plains') {
      mechanics.push(
        { label: S.yields, value: formatYields({ food: 2 }, lang) },
        { label: S.moveCost, value: '1' }
      );
    } else if (id === 'forest') {
      mechanics.push(
        { label: S.yields, value: formatYields({ food: 1, prod: 2 }, lang) },
        { label: S.moveCost, value: '2' }
      );
      synergies.push(
        `${L.buildings.totem.name}, ${L.buildings.fire_pit.name}, ${L.buildings.carpenter.name}`
      );
    } else if (id === 'hills') {
      mechanics.push(
        { label: S.yields, value: formatYields({ prod: 2 }, lang) },
        { label: S.moveCost, value: '2' }
      );
      synergies.push(`+${L.sparks.bronze_work.name}: +1 ${S.prod}`);
    } else if (id === 'mountain') {
      mechanics.push(
        { label: S.yields, value: formatYields({ lore: 1 }, lang) },
        { label: S.moveCost, value: S.impassable }
      );
      synergies.push(`${L.buildings.totem.name}, ${L.buildings.academy.name}`);
    } else if (id === 'coast') {
      mechanics.push(
        { label: S.yields, value: formatYields({ food: 1, gold: 1 }, lang) },
        { label: S.moveCost, value: S.waterTile }
      );
      synergies.push(`+${L.sparks.sailing.name}: +2 ${S.food}, +2 ${S.gold}`);
    } else if (id === 'water') {
      mechanics.push(
        { label: S.yields, value: S.none },
        { label: S.moveCost, value: S.waterTile }
      );
    }
  } else if (prefix === 'resource') {
    const id = rawId as ResourceType;
    const bonusMap: Record<ResourceType, Partial<Yields>> = {
      mammoth: { food: 2, prod: 1 },
      berries: { food: 2 },
      wheat: { food: 2 },
      cattle: { food: 2, prod: 1, gold: 1 },
      stone: { prod: 2 },
      copper: { prod: 1, gold: 2 },
      relic: { lore: 2 },
    };
    mechanics.push({ label: S.yields, value: formatYields(bonusMap[id], lang) });
    if (id === 'mammoth') {
      synergies.push(`${L.buildings.drying_rack.name}: +2 ${S.food}`, `${L.buildings.smoke_lodge.name} / ${L.buildings.kraal.name}: +1 ${S.food}`);
    } else if (id === 'berries' || id === 'wheat') {
      synergies.push(`${L.buildings.basket_store.name}: +1 ${S.food}`);
      if (id === 'wheat') synergies.push(`${L.buildings.granary.name}: +1 ${S.food}`);
    } else if (id === 'cattle') {
      synergies.push(`${L.buildings.drying_rack.name} / ${L.buildings.smoke_lodge.name} / ${L.buildings.kraal.name}: +1 ${S.food}`);
    } else if (id === 'stone') {
      synergies.push(`${L.buildings.flint_knapper.name}: +1 ${S.prod}`, `${L.buildings.megalith.name} / ${L.buildings.tablet_house.name}: +1 ${S.lore}`);
    } else if (id === 'copper') {
      synergies.push(`${L.buildings.foundry.name}: +2 ${S.prod}`, `${L.buildings.kiln.name}: +1 ${S.prod}`);
    } else if (id === 'relic') {
      synergies.push(`${L.buildings.totem.name} / ${L.buildings.academy.name}: +2 ${S.lore}`, `${L.buildings.megalith.name} / ${L.buildings.tablet_house.name}: +1 ${S.lore}`);
    }
  } else if (prefix === 'improvement') {
    const id = rawId as ImprovementType;
    if (id === 'farm') {
      mechanics.push({ label: S.yields, value: formatYields({ food: 2 }, lang) });
      synergies.push(
        `${L.riverLabel}`,
        `${L.sparks.irrigation.name}: +2 ${S.food}`,
        `${L.sparks.calendar.name}: +1 ${S.prod}`
      );
    } else if (id === 'pasture') {
      mechanics.push({ label: S.yields, value: formatYields({ food: 1, prod: 2 }, lang) });
      synergies.push(`${L.sparks.husbandry.name}: +1 ${S.prod}, +2 ${S.gold}`);
    } else if (id === 'quarry') {
      mechanics.push({ label: S.yields, value: formatYields({ prod: 2, gold: 1 }, lang) });
      synergies.push(`${L.buildings.foundry.name} / ${L.buildings.kiln.name} / ${L.buildings.flint_knapper.name}: +1 ${S.prod}`);
    } else if (id === 'lumber') {
      mechanics.push({ label: S.yields, value: formatYields({ prod: 2 }, lang) });
      synergies.push(`${L.sparks.carpentry.name}: +1 ${S.prod}`, `${L.buildings.carpenter.name}: +1 ${S.prod}`);
    } else if (id === 'camp_hearth') {
      mechanics.push({ label: S.era, value: L.eras[0].name });
      synergies.push(L.campMobile, L.packedCampInfo);
    }
  }

  return { mechanics, synergies, gameStatus };
}

export function getEncyclopediaIndex(lang: Language): EncyclopediaIndexItem[] {
  return ALL_ENCYCLOPEDIA_RECORDS.map((bp) => {
    const meta = resolveMeta(bp, lang);
    const article = bp[lang];
    const searchBlob = [
      meta.title,
      meta.subtitle,
      meta.kicker,
      article.dating,
      article.discipline,
      article.lead,
      ...article.paragraphs,
      ...article.scientificFacts,
    ]
      .join(' ')
      .toLowerCase();

    return {
      entryId: bp.entryId,
      category: bp.category,
      worldKind: bp.worldKind,
      era: bp.era,
      title: meta.title,
      kicker: meta.kicker,
      art: bp.art,
      searchBlob,
    };
  });
}

export function filterEncyclopediaItems(
  items: EncyclopediaIndexItem[],
  category: EncyclopediaCategory | 'all',
  query: string
): EncyclopediaIndexItem[] {
  const normalized = query.trim().toLowerCase();
  const tokens = normalized.length > 0 ? normalized.split(/\s+/) : [];
  return items.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (tokens.length === 0) return true;
    return tokens.every((tok) => item.searchBlob.includes(tok));
  });
}

export function getEncyclopediaEntry(
  entryId: string,
  { state, lang }: EncyclopediaResolverInput
): EncyclopediaEntry | null {
  const bp = RECORD_MAP[entryId];
  if (!bp) return null;

  const meta = resolveMeta(bp, lang);
  const article = bp[lang];
  const { mechanics, synergies, gameStatus } = buildMechanicsAndSynergies(bp, lang, state);

  return {
    entryId: bp.entryId,
    category: bp.category,
    worldKind: bp.worldKind,
    era: bp.era,
    title: meta.title,
    subtitle: meta.subtitle,
    categoryLabel: meta.categoryLabel,
    dating: article.dating,
    discipline: article.discipline,
    art: bp.art,
    secondaryArt: bp.secondaryArt,
    figureCaption: article.figureCaption,
    lead: article.lead,
    paragraphs: article.paragraphs,
    scientificFacts: article.scientificFacts,
    mechanics,
    synergies,
    gameStatus,
    relatedIds: bp.relatedIds.filter((id) => Boolean(RECORD_MAP[id])),
  };
}

export function getRelatedIndexItems(relatedIds: string[], lang: Language): EncyclopediaIndexItem[] {
  const indexMap = new Map(getEncyclopediaIndex(lang).map((item) => [item.entryId, item]));
  const result: EncyclopediaIndexItem[] = [];
  for (const id of relatedIds) {
    const item = indexMap.get(id);
    if (item) result.push(item);
  }
  return result;
}
