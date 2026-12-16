import type {
  BuildingId,
  DifficultyId,
  DiplomacyStatus,
  EraId,
  ImprovementType,
  Language,
  MapSizeId,
  ResourceType,
  SparkId,
  TechBranchId,
  TerrainType,
  TribePresetId,
  UnitType,
  VictoryType,
} from './types';
import { ERAS } from './data';

interface LocaleDict {
  title: string;
  subtitle: string;
  continueGame: string;
  newGame: string;
  loadGame: string;
  saveGame: string;
  saveLoad: string;
  highScores: string;
  resume: string;
  restart: string;
  mainMenu: string;
  close: string;
  cancel: string;
  back: string;
  startJourney: string;
  pauseTitle: string;
  endlessContinue: string;
  turn: string;
  turnShort: string;
  score: string;
  eraLabel: string;
  erasAndSparks: string;
  diplomacy: string;
  nextTurn: string;
  nextUnit: string;
  cityOrder: string;
  endTurnHint: string;
  mute: string;
  unmute: string;
  chooseTribe: string;
  mapSize: string;
  difficulty: string;
  autosave: string;
  emptySlot: string;
  slotLabel: string;
  saveHere: string;
  overwrite: string;
  load: string;
  delete: string;
  savedOk: string;
  loadedOk: string;
  saveNamePlaceholder: string;
  noHighScores: string;
  rank: string;
  tribe: string;
  outcome: string;
  date: string;
  victoryTitle: string;
  defeatTitle: string;
  winnerWas: string;
  scoreBreakdown: string;
  sbSettlements: string;
  sbEra: string;
  sbTerritory: string;
  sbTrade: string;
  sbWonders: string;
  sbTotal: string;
  organicRules: string;
  maxSettlements: string;
  maxPop: string;
  campMobile: string;
  campFixed: string;
  roadsUnlocked: string;
  roadsLocked: string;
  depletionActive: string;
  depletionNone: string;
  advanceEra: string;
  ascendReady: string;
  ascendLocked: string;
  oneMoreDiscovery: string;
  unlocked: string;
  igniteSpark: string;
  needLore: string;
  eurekaDone: string;
  eurekaLabel: string;
  catalystBadge: string;
  currentEra: string;
  eraReached: string;
  continueBtn: string;
  technologies: string;
  techTree: string;
  techTreeHint: string;
  selectTech: string;
  prerequisites: string;
  noPrerequisites: string;
  missingPrerequisites: string;
  techBranches: Record<TechBranchId, { name: string; desc: string }>;
  allBranchesTab: string;
  researchQueueTitle: string;
  activeResearchLabel: string;
  chooseResearchLabel: string;
  startResearchBtn: string;
  addToResearchQueue: string;
  inResearchQueueBadge: string;
  researchingNowBadge: string;
  queuedResearchHint: string;
  turnsProgressFmt: string;
  sciencePerTurnLabel: string;
  queueEmptyHint: string;
  autoQueueChainHint: string;
  buildingCodex: string;
  encyclopedia: string;
  encyclopediaTitle: string;
  encyclopediaSubtitle: string;
  encyclopediaSearchPlaceholder: string;
  encyclopediaAllCategory: string;
  encyclopediaCategories: {
    eras: string;
    technologies: string;
    units: string;
    buildings: string;
    world: string;
    tribes: string;
  };
  encyclopediaNoResults: string;
  encyclopediaClearFilter: string;
  encyclopediaBackToIndex: string;
  encyclopediaBackHistory: string;
  encyclopediaStatsLabel: string;
  encyclopediaSynergyLabel: string;
  encyclopediaEssayLabel: string;
  encyclopediaFactsLabel: string;
  encyclopediaRelatedLabel: string;
  encyclopediaInGameStatus: string;
  openInEncyclopedia: string;
  encyclopediaEntriesCount: string;
  tutorial: string;
  tutorialTitle: string;
  tutorialNext: string;
  tutorialBack: string;
  tutorialStart: string;
  browseEra: string;
  unitsTab: string;
  buildingsTab: string;
  wondersBadge: string;
  producing: string;
  chooseProduction: string;
  productionQueue: string;
  addToQueue: string;
  confirmClose: string;
  moveUp: string;
  moveDown: string;
  removeFromQueue: string;
  queuedBadge: string;
  tribeUniqueBadge: string;
  tribeModsSection: string;
  workedHexesTitle: string;
  workedCapHint: string;
  workedActive: string;
  workedInactive: string;
  buildHexTitle: string;
  centerHexLabel: string;
  hexSlotsLabel: string;
  hexImpLabel: string;
  hexFullLabel: string;
  pickHexOnMap: string;
  synergyBonusLabel: string;
  constructionInProgress: string;
  exitCityView: string;
  renameCity: string;
  saveName: string;
  cityViewCitizens: string;
  placeOnMapTitle: string;
  placeModeSet: string;
  placeModeQueue: string;
  placeModeBuy: string;
  placeClickHexHint: string;
  placeNoBonus: string;
  placeHexFullWarn: string;
  placeNotOwnedWarn: string;
  clickHexToWorkHint: string;
  noBonusPill: string;
  synergyReasons: {
    mammoth: string;
    cattlePasture: string;
    berriesWheatFarm: string;
    wheatFarm: string;
    river: string;
    forest: string;
    forestLumber: string;
    hills: string;
    hillsStoneQuarry: string;
    hillsCopperQuarry: string;
    copper: string;
    stoneRelic: string;
    relic: string;
    mountain: string;
    mountainRelic: string;
    riverCoastRoad: string;
  };
  buildingSynergies: Partial<Record<BuildingId, string>>;
  borderExpandTitle: string;
  borderExpandIn: string;
  borderExpandLocked: string;
  borderExpandMaxed: string;
  borderExpandNextTooltip: string;
  territoryOf: string;
  citiesBarTitle: string;
  citiesListLabel: string;
  citiesIdleCount: string;
  centerOnUnit: string;
  inspectUnit: string;
  unitVision: string;
  unitTerrainDef: string;
  unitExperience: string;
  unitStatus: string;
  unitAbilities: string;
  unitStatusReady: string;
  unitStatusExhausted: string;
  unitMaxLevel: string;
  unitRange: string;
  unitTapToAnimate: string;
  unitAnimateAction: string;
  unitPerkForageBonus: string;
  unitPerkHealOnKill: string;
  idle: string;
  buyWithGold: string;
  built: string;
  requiresSpark: string;
  requiresEra: string;
  capReached: string;
  wonderClaimed: string;
  yields: string;
  food: string;
  prod: string;
  lore: string;
  gold: string;
  richness: string;
  hp: string;
  moves: string;
  strength: string;
  ranged: string;
  charges: string;
  level: string;
  defense: string;
  fortified: string;
  territoryCapTooltip: string;
  settlementTiers: Record<EraId, string>;
  unitOrders: string;
  actMove: string;
  actAttack: string;
  actImprove: string;
  pickMove: string;
  pickAttack: string;
  noPath: string;
  unexplored: string;
  arriving: string;
  routeBlocked: string;
  routeComplete: string;
  marching: string;
  stopMarch: string;
  redirect: string;
  zoomIn: string;
  zoomOut: string;
  toggleYields: string;
  workedTile: string;
  moveCost: string;
  impassable: string;
  riverLabel: string;
  roadTrail: string;
  roadStone: string;
  fogTitle: string;
  shroudLabel: string;
  wildOwner: string;
  yourTribe: string;
  ownerLabel: string;
  turnsToAfford: string;
  actForage: string;
  actPackCamp: string;
  actFoundCamp: string;
  actFoundCity: string;
  actFarm: string;
  actPasture: string;
  actQuarry: string;
  actLumber: string;
  actTradeRoute: string;
  actFortify: string;
  actAutoExplore: string;
  actStopAuto: string;
  actCityStrike: string;
  actSkip: string;
  actHome: string;
  noValidTradeTarget: string;
  tooCloseToCity: string;
  cantFoundHere: string;
  tileDepleted: string;
  packedCampInfo: string;
  willClaimTile: string;
  tileAlreadyImproved: string;
  enemyTerritoryBlocked: string;
  noMovesOrCharges: string;
  cantImproveHere: string;
  artYieldSummary: string;
  noRivalsMet: string;
  relation: string;
  offerPeace: string;
  signTrade: string;
  sendGift: string;
  declareWar: string;
  dipStatus: Record<DiplomacyStatus, string>;
  dipGreeting: Record<DiplomacyStatus, string>;
  tradePactBonus: string;
  controlsTitle: string;
  ctrlPan: string;
  ctrlZoom: string;
  ctrlNext: string;
  ctrlMove: string;
  ctrlStop: string;
  ctrlTurn: string;
  ctrlSave: string;
  ctrlYields: string;
  ctrlTech: string;
  hints: [string, string, string, string];
  toastAutosaved: string;
  toastNewEra: string;
  toastEureka: string;
  toastSpark: string;
  toastRelicLore: string;
  toastRelicFood: string;
  toastRelicGold: string;
  toastFounded: string;
  toastCampPacked: string;
  toastBorderPop: string;
  toastGrowth: string;
  toastPopCapped: string;
  toastDepletedWarn: string;
  toastTradeOpen: string;
  toastBuilt: string;
  toastWonderBuilt: string;
  toastTrained: string;
  toastRivalMet: string;
  toastMammothTrophy: string;
  toastCityCaptured: string;
  toastWarDeclared: string;
  toastPeaceSigned: string;
  toastTradeSigned: string;
  toastGiftSent: string;
  toastRivalEra: string;
  toastNotEnoughGold: string;
  toastCityStruck: string;
  floatEureka: string;
  floatRelic: string;
  floatPromoted: string;
  floatCampMoved: string;
  floatDepleted: string;
  eras: Record<EraId, { name: string; tagline: string; changes: string[] }>;
  sparks: Record<SparkId, { name: string; effect: string; eureka: string }>;
  units: Record<UnitType, { name: string; role: string }>;
  buildings: Record<BuildingId, { name: string; desc: string }>;
  tribeUnits: Partial<Record<TribePresetId, Partial<Record<UnitType, { name: string; role: string }>>>>;
  tribeBuildings: Partial<Record<TribePresetId, Partial<Record<BuildingId, { name: string; desc: string }>>>>;
  terrains: Record<TerrainType, string>;
  resources: Record<ResourceType, string>;
  improvements: Record<ImprovementType, string>;
  tribes: Record<TribePresetId, { name: string; bonus: string }>;
  mapSizes: Record<MapSizeId, { name: string; desc: string }>;
  difficulties: Record<DifficultyId, { name: string; desc: string }>;
  victories: Record<VictoryType, string>;
}

const PL: LocaleDict = {
  title: 'AETERNIS',
  subtitle: 'Kroniki Epok',
  continueGame: 'Kontynuuj',
  newGame: 'Nowa Gra',
  loadGame: 'Wczytaj Grę',
  saveGame: 'Zapisz Grę',
  saveLoad: 'Zapisy Kroniki',
  highScores: 'Tablica Rekordów',
  resume: 'Wznów Grę',
  restart: 'Zagraj Ponownie',
  mainMenu: 'Menu Główne',
  close: 'Zamknij',
  cancel: 'Anuluj',
  back: 'Wróć',
  startJourney: 'Rozpocznij Epokę',
  pauseTitle: 'Pauza',
  endlessContinue: 'Graj Dalej (Bez Limitu)',
  turn: 'Tura',
  turnShort: 'T',
  score: 'Wynik',
  eraLabel: 'Epoka',
  erasAndSparks: 'Epoki i Odkrycia',
  diplomacy: 'Dyplomacja',
  nextTurn: 'Następna Tura',
  nextUnit: 'Jednostka',
  cityOrder: 'Rozkaz',
  endTurnHint: 'Zakończ turę',
  mute: 'Wycisz dźwięk',
  unmute: 'Włącz dźwięk',
  chooseTribe: 'Wybierz Plemię',
  mapSize: 'Rozmiar Świata',
  difficulty: 'Poziom Trudności',
  autosave: 'Autozapis',
  emptySlot: 'Pusty slot kroniki',
  slotLabel: 'Kronika',
  saveHere: 'Zapisz',
  overwrite: 'Nadpisz',
  load: 'Wczytaj',
  delete: 'Usuń',
  savedOk: 'Zapisano kronikę!',
  loadedOk: 'Wczytano kronikę!',
  saveNamePlaceholder: 'Nazwa zapisu...',
  noHighScores: 'Brak ukończonych kronik. Poprowadź lud przez wieki!',
  rank: '#',
  tribe: 'Plemię',
  outcome: 'Zakończenie',
  date: 'Data',
  victoryTitle: 'Wieczna Chwała!',
  defeatTitle: 'Zmierzch Plemienia',
  winnerWas: 'Zwycięzca',
  scoreBreakdown: 'Podsumowanie Dziedzictwa',
  sbSettlements: 'Osady i Populacja',
  sbEra: 'Epoka i Odkrycia',
  sbTerritory: 'Ziemie i Ulepszenia',
  sbTrade: 'Szlaki i Złoto',
  sbWonders: 'Cuda i Triumfy',
  sbTotal: 'Łączny Wynik',
  organicRules: 'Prawa Epoki',
  maxSettlements: 'Limit osad',
  maxPop: 'Maks. populacja',
  campMobile: 'Mobilne obozowisko',
  campFixed: 'Stałe osadnictwo',
  roadsUnlocked: 'Drogi i karawany',
  roadsLocked: 'Brak sieci dróg',
  depletionActive: 'Dzikie zasoby wyczerpują się',
  depletionNone: 'Zrównoważone rolnictwo',
  advanceEra: 'Wejdź w nową epokę',
  ascendReady: 'Nowa Epoka!',
  ascendLocked: 'Do awansu: {0} i dowolna inna technologia tej epoki.',
  oneMoreDiscovery: 'Odkryj jeszcze jedną technologię bieżącej epoki.',
  unlocked: 'Odkryto',
  igniteSpark: 'Odkryj',
  needLore: 'Brak wiedzy',
  eurekaDone: 'Eureka! -30% kosztu',
  eurekaLabel: 'Eureka',
  catalystBadge: 'Katalizator',
  currentEra: 'Obecna',
  eraReached: 'Nadeszła nowa era!',
  continueBtn: 'Kontynuuj podróż',
  technologies: 'Technologie',
  techTree: 'Drzewa Technologii',
  techTreeHint: 'Punkty wiedzy są inwestowane co turę w aktywne badanie, a nadwyżka przechodzi do kolejki edukacji. Rozwój dzieli się na 4 rozgałęzione drzewa tematyczne — np. Koło odblokowuje Garncarstwo, a Łuk prowadzi ku Mieczom i Taktyce.',
  selectTech: 'Wybierz technologię, aby zobaczyć szczegóły.',
  prerequisites: 'Wymagane wcześniej',
  noPrerequisites: 'Technologia startowa',
  missingPrerequisites: 'Brakuje wcześniejszych odkryć',
  techBranches: {
    craft: { name: 'Rzemiosło i Koło', desc: 'Ogień, plecionki, ciesielstwo, koło, garncarstwo i handel' },
    military: { name: 'Łowy i Oręż', desc: 'Tropienie, krzemień, łuk, brąz, żelazo, miecze i taktyka' },
    nature: { name: 'Przyroda i Woda', desc: 'Ziołolecznictwo, ziarno, irygacja, browarnictwo i agronomia' },
    knowledge: { name: 'Kultura i Nauka', desc: 'Tradycja ustna, gwiazdy, pismo, prawo, matematyka i filozofia' },
  },
  allBranchesTab: 'Wszystkie drzewka',
  researchQueueTitle: 'Kolejka edukacji',
  activeResearchLabel: 'Aktywne badanie',
  chooseResearchLabel: 'Wybierz badanie',
  startResearchBtn: 'Badaj teraz',
  addToResearchQueue: '+ Kolejka',
  inResearchQueueBadge: 'Kolejka #{0}',
  researchingNowBadge: 'W badaniu',
  queuedResearchHint: 'Szacowany czas przy obecnym przyroście wiedzy',
  turnsProgressFmt: '~{0} t.',
  sciencePerTurnLabel: '+{0} / turę',
  queueEmptyHint: 'Kolejka jest pusta. Kliknij technologię, aby dodać ją do planu badań.',
  autoQueueChainHint: 'Brakujące ogniwa zostaną dodane przed celem: {0}',
  buildingCodex: 'Katalog budowli',
  encyclopedia: 'Encyklopedia',
  encyclopediaTitle: 'Encyklopedia Naukowa i Historyczna',
  encyclopediaSubtitle: 'Technologie, jednostki, budowle, heksy i cywilizacje w świetle współczesnej archeologii',
  encyclopediaSearchPlaceholder: 'Szukaj hasła, epoki, faktu...',
  encyclopediaAllCategory: 'Wszystkie',
  encyclopediaCategories: {
    eras: 'Epoki',
    technologies: 'Technologie',
    units: 'Jednostki',
    buildings: 'Budowle',
    world: 'Świat i Heksy',
    tribes: 'Cywilizacje',
  },
  encyclopediaNoResults: 'Brak haseł spełniających wybrane kryteria wyszukiwania.',
  encyclopediaClearFilter: 'Wyczyść filtr',
  encyclopediaBackToIndex: 'Spis treści',
  encyclopediaBackHistory: 'Poprzednie hasło',
  encyclopediaStatsLabel: 'Parametry w grze',
  encyclopediaSynergyLabel: 'Synergie i zasady',
  encyclopediaEssayLabel: 'Kontekst historyczny i konsensus naukowy',
  encyclopediaFactsLabel: 'Ciekawostki i dowody archeologiczne',
  encyclopediaRelatedLabel: 'Powiązane hasła',
  encyclopediaInGameStatus: 'Status w bieżącej kronice',
  openInEncyclopedia: 'Otwórz w Encyklopedii',
  encyclopediaEntriesCount: '{0} haseł',
  tutorial: 'Samouczek',
  tutorialTitle: 'Jak zagrać w AETERNIS',
  tutorialNext: 'Dalej',
  tutorialBack: 'Wstecz',
  tutorialStart: 'Zacznij grę',
  browseEra: 'Poznaj epokę',
  unitsTab: 'Jednostki',
  buildingsTab: 'Budowle',
  wondersBadge: 'Cud',
  producing: 'W budowie',
  chooseProduction: 'Wybierz projekt',
  productionQueue: 'Kolejka budowy',
  addToQueue: 'Dodaj do kolejki',
  confirmClose: 'Zatwierdź i zamknij',
  moveUp: 'Przesuń wyżej',
  moveDown: 'Przesuń niżej',
  removeFromQueue: 'Usuń z kolejki',
  queuedBadge: 'W kolejce',
  tribeUniqueBadge: 'Unikat plemienia',
  tribeModsSection: 'Unikalne jednostki i budowle plemienia',
  workedHexesTitle: 'Eksploatowane heksy',
  workedCapHint: '1 heks na każdy poziom miasta',
  workedActive: 'Eksploatowane',
  workedInactive: 'Wolne',
  buildHexTitle: 'Dzielnica budowy',
  centerHexLabel: 'Centrum',
  hexSlotsLabel: 'Budynki {0}/3',
  hexImpLabel: 'Ulepszenie',
  hexFullLabel: 'Limit 3/3 budynków na heksie',
  pickHexOnMap: 'Wskaż na mapie',
  synergyBonusLabel: 'Premia pola',
  constructionInProgress: 'W budowie tutaj',
  exitCityView: 'Wróć do mapy',
  renameCity: 'Zmień nazwę miasta',
  saveName: 'Zapisz nazwę',
  cityViewCitizens: 'Obywatele i plony',
  placeOnMapTitle: 'Wybierz heks w granicach miasta',
  placeModeSet: 'Budowa',
  placeModeQueue: 'Kolejka',
  placeModeBuy: 'Zakup złotem',
  placeClickHexHint: 'Kliknij podświetlony heks na mapie, aby wybudować tutaj',
  placeNoBonus: 'Brak premii terenowej na tym polu',
  placeHexFullWarn: 'Limit 3/3 budowli na tym heksie jest pełny',
  placeNotOwnedWarn: 'Wybierz heks w granicach tego miasta',
  clickHexToWorkHint: 'Klikaj heksy miasta na mapie, aby przypisać obywateli (1 heks / 1 pop.)',
  noBonusPill: 'Wolne',
  synergyReasons: {
    mammoth: 'Stado mamutów',
    cattlePasture: 'Bydło lub Pastwisko',
    berriesWheatFarm: 'Jagody, Zboże lub Farma',
    wheatFarm: 'Dzikie zboże lub Farma',
    river: 'Nad rzeką',
    forest: 'Puszcza',
    forestLumber: 'Puszcza lub Tartak',
    hills: 'Wzgórza',
    hillsStoneQuarry: 'Wzgórza, Kamień lub Kamieniołom',
    hillsCopperQuarry: 'Wzgórza, Miedź lub Kamieniołom',
    copper: 'Ruda miedzi',
    stoneRelic: 'Kamień lub Starożytny relikt',
    relic: 'Starożytny relikt',
    mountain: 'Góry',
    mountainRelic: 'Góry lub Relikt',
    riverCoastRoad: 'Rzeka, Wybrzeże lub Droga',
  },
  buildingSynergies: {
    totem: '+2 Wiedzy (Relikt) / +1 Wiedzy (Puszcza lub Góry)',
    drying_rack: '+2 Żywn. (Mamuty) / +1 Żywn. (Bydło lub Pastwisko)',
    fire_pit: '+1 Żywn. (Puszcza lub Rzeka)',
    basket_store: '+1 Żywn. (Jagody, Zboże lub Farma)',
    flint_knapper: '+1 Prod. (Wzgórza, Kamień lub Kamieniołom)',
    smoke_lodge: '+1 Żywn. (Mamuty, Bydło lub Pastwisko)',
    granary: '+1 Żywn. (Zboże lub Farma)',
    canal: '+1 Żywn. (Rzeka)',
    kraal: '+1 Żywn. (Pastwisko, Bydło lub Mamuty)',
    megalith: '+1 Wiedzy (Kamień lub Relikt)',
    carpenter: '+1 Prod. (Puszcza lub Tartak)',
    palisade: '+1 Prod. (Wzgórza)',
    kiln: '+1 Prod. (Wzgórza, Miedź lub Kamieniołom)',
    foundry: '+2 Prod. (Miedź) / +1 Prod. (Wzgórza lub Kamieniołom)',
    agora: '+2 Złota (Rzeka, Wybrzeże lub Droga)',
    tablet_house: '+1 Wiedzy (Kamień lub Relikt)',
    ramparts: '+1 Prod. (Wzgórza)',
    aqueduct: '+2 Żywn. (Rzeka) / +1 Żywn. +1 Prod. (Wzgórza)',
    academy: '+2 Wiedzy (Góry lub Relikt)',
  },
  borderExpandTitle: 'Rozrost granic',
  borderExpandIn: 'za {0}T → {1}',
  borderExpandLocked: 'Od epoki: Neolit',
  borderExpandMaxed: 'Zasięg granic pełny',
  borderExpandNextTooltip: 'Następne pole granic: {0} (za {1}T)',
  territoryOf: 'Terytorium: {0} ({1})',
  citiesBarTitle: 'Produkcja osad',
  citiesListLabel: 'Miasta',
  citiesIdleCount: '{0} bezczynne',
  centerOnUnit: 'Wyśrodkuj na jednostce',
  inspectUnit: 'Podgląd jednostki',
  unitVision: 'Zasięg wzroku',
  unitTerrainDef: 'Obrona terenu',
  unitExperience: 'Doświadczenie',
  unitStatus: 'Status',
  unitAbilities: 'Zdolności',
  unitStatusReady: 'Gotowa do rozkazu',
  unitStatusExhausted: 'Brak ruchów',
  unitMaxLevel: 'Maks. poziom',
  unitRange: 'Zasięg ataku',
  unitTapToAnimate: 'Dotknij postać, aby wykonała ruch',
  unitAnimateAction: 'Pozdrów / Pokaż ruch',
  unitPerkForageBonus: '+{0} Żywn. przy rzece i na łąkach',
  unitPerkHealOnKill: '+{0} PŻ za pokonanie wroga',
  idle: 'Bezczynne',
  buyWithGold: 'Kup',
  built: 'Zbudowano',
  requiresSpark: 'Wymaga',
  requiresEra: 'Od epoki',
  capReached: 'Limit epoki',
  wonderClaimed: 'Wybudowany',
  yields: 'Plony',
  food: 'Żywność',
  prod: 'Produkcja',
  lore: 'Wiedza',
  gold: 'Bursztyn / Złoto',
  richness: 'Zasobność łowisk',
  hp: 'Zdrowie',
  moves: 'Ruch',
  strength: 'Siła',
  ranged: 'Dystans',
  charges: 'Ładunki',
  level: 'Poz.',
  defense: 'Obrona',
  fortified: 'Ufortyfik.',
  territoryCapTooltip: 'Liczba osad ograniczona obecną epoką. Awansuj epokę, by rosnąć organicznie.',
  settlementTiers: {
    0: 'Obozowisko',
    1: 'Osada',
    2: 'Gród',
    3: 'Polis',
  },
  unitOrders: 'Rozkazy jednostki',
  actMove: 'Ruch',
  actAttack: 'Atak',
  actImprove: 'Ulepsz',
  pickMove: 'Wskaż cel. Liczby na szlaku oznaczają tury.',
  pickAttack: 'Wybierz cel zaznaczony na czerwono.',
  noPath: 'Nie można dotrzeć na to pole.',
  unexplored: 'Wybierz odkryte pole lądowe.',
  arriving: 'Pola: {0}  /  Podróż: {1} tur',
  routeBlocked: '{0}: droga zablokowana. Marsz przerwany.',
  routeComplete: '{0}: cel osiągnięty!',
  marching: 'W marszu',
  stopMarch: 'Przerwij marsz',
  redirect: 'Zmień cel',
  zoomIn: 'Przybliż',
  zoomOut: 'Oddal',
  toggleYields: 'Ikony plonów',
  workedTile: 'Uprawiane pole',
  moveCost: 'Koszt ruchu',
  impassable: 'Nieprzekraczalne',
  riverLabel: 'Rzeka (+1 żywn.)',
  roadTrail: 'Udeptany trakt',
  roadStone: 'Kamienna droga',
  fogTitle: 'Nieznane ziemie',
  shroudLabel: 'Poza wzrokiem',
  wildOwner: 'Dzicz',
  yourTribe: 'Twoje plemię',
  ownerLabel: 'Władanie',
  turnsToAfford: 'za ~{0}T',
  actForage: 'Zbieraj',
  actPackCamp: 'Zwiń obóz',
  actFoundCamp: 'Rozbij obóz',
  actFoundCity: 'Załóż osadę',
  actFarm: 'Farma',
  actPasture: 'Pastwisko',
  actQuarry: 'Kamieniołom',
  actLumber: 'Tartak',
  actTradeRoute: 'Otwórz szlak',
  actFortify: 'Ufortyfikuj',
  actAutoExplore: 'Zwiad',
  actStopAuto: 'Stop zwiadu',
  actCityStrike: 'Ostrzał',
  actSkip: 'Czekaj',
  actHome: 'Stolica',
  noValidTradeTarget: 'Potrzebujesz 2 niepołączonych osad',
  tooCloseToCity: 'Za blisko innej osady',
  cantFoundHere: 'Nie można osiedlić się tutaj',
  tileDepleted: 'Ten teren jest już ogołocony — poczekaj lub wędruj!',
  packedCampInfo: 'Przenosi populację i budowle obozu na nowe łowiska',
  willClaimTile: 'Włączy pole do granic najbliższej osady',
  tileAlreadyImproved: 'To pole ma już ulepszenie',
  enemyTerritoryBlocked: 'Terytorium obcego plemienia',
  noMovesOrCharges: 'Brak ruchu lub ładunków w tej turze',
  cantImproveHere: 'Na tym polu nie można postawić ulepszenia',
  artYieldSummary: 'Zysk z budowy:',
  noRivalsMet: 'Nie napotkano jeszcze innych plemion. Wysyłaj zwiadowców poza mgłę.',
  relation: 'Relacje',
  offerPeace: 'Zawrzyj pokój',
  signTrade: 'Pakt handlowy',
  sendGift: 'Wyślij dar (25)',
  declareWar: 'Wypowiedz wojnę',
  dipStatus: {
    unmet: 'Nieznane',
    peace: 'Pokój',
    trade: 'Handel',
    war: 'Wojna',
  },
  dipGreeting: {
    unmet: 'Wędrowcy na horyzoncie...',
    peace: 'Niech nasze ogniska płoną spokojnie po obu stronach rzeki.',
    trade: 'Nasze karawany mnożą mądrość i dostatek obu ludów.',
    war: 'Nasze włócznie rozstrzygną, kto przetrwa w kronikach!',
  },
  tradePactBonus: '+2 Wiedzy i +3 Złota / turę dla obu stron',
  controlsTitle: 'Sterowanie',
  ctrlPan: 'WASD, strzałki lub przeciąganie: kamera',
  ctrlZoom: 'Kółko, gest dwoma palcami lub + / -: zbliżenie',
  ctrlNext: 'PPM: menu jednostki, Tab: następna jednostka',
  ctrlMove: 'G: ruch, R: atak, strzałki i Enter: wybór celu',
  ctrlStop: 'Esc: anuluj wybór celu, X: przerwij marsz',
  ctrlTurn: 'Spacja: rozkazy, Shift+Enter: zakończ turę',
  ctrlSave: 'Ctrl+S: zapisy, H: stolica',
  ctrlYields: 'Y: pokaż lub ukryj ikony plonów na mapie',
  ctrlTech: 'T: epoki, Esc: zamknij menu lub włącz pauzę',
  hints: [
    'Wybierz „Ruch” i wskaż cel. Marsz może potrwać kilka tur.',
    'Użyj „Zbieraj”, by zdobyć żywność i wiedzę. Szukaj też świecących reliktów.',
    'Otwórz panel Epok u góry (T), gdy zbierzesz wiedzę na pierwsze iskry cywilizacji.',
    'Gdy zasobność przy obozie spadnie, kliknij obozowisko i wybierz „Zwiń obóz”, by przenieść lud na żyźniejsze ziemie!',
  ],
  toastAutosaved: 'Wykonano autozapis',
  toastNewEra: 'Wkroczono w nową epokę: {0}!',
  toastEureka: 'EUREKA! {0} (-30% kosztu)',
  toastSpark: 'Odkryto: {0}!',
  toastRelicLore: 'Starożytna jaskinia! +{0} Wiedzy',
  toastRelicFood: 'Obfita dolina! +{0} Żywności',
  toastRelicGold: 'Skarb bursztynu! +{0} Złota',
  toastFounded: 'Założono: {0}!',
  toastCampPacked: 'Obóz zwinięty — poprowadź lud na nowe ziemie!',
  toastBorderPop: '{0} poszerza swoje granice',
  toastGrowth: '{0} osiąga populację {1}!',
  toastPopCapped: '{0} osiągnęło limit epoki ({1}). Odkryj następną epokę!',
  toastDepletedWarn: 'Łowiska wokół {0} słabną — rozważ migrację obozu.',
  toastTradeOpen: 'Otwarto szlak handlowy: {0} ↔ {1}!',
  toastBuilt: '{0}: ukończono {1}!',
  toastWonderBuilt: 'CUD ŚWIATA! {0} wzniosło: {1}!',
  toastTrained: '{0}: gotowa jednostka — {1}',
  toastRivalMet: 'Spotkano plemię: {0}!',
  toastMammothTrophy: 'Wielkie łowy! +{0} Żywności, +{1} Wiedzy',
  toastCityCaptured: 'Zdobyto {0}!',
  toastWarDeclared: 'Wojna z plemieniem {0}!',
  toastPeaceSigned: 'Podpisano pokój z {0}.',
  toastTradeSigned: 'Pakt handlowy z {0}!',
  toastGiftSent: 'Wysłano dary do {0} (+25 relacji).',
  toastRivalEra: '{0} wkracza w epokę: {1}.',
  toastNotEnoughGold: 'Za mało złota!',
  toastCityStruck: '{0} ostrzeliwuje wroga za {1}!',
  floatEureka: 'EUREKA!',
  floatRelic: 'RELIKT!',
  floatPromoted: 'AWANS ★',
  floatCampMoved: 'NOWY OBÓZ!',
  floatDepleted: 'Ubogo',
  eras: {
    0: {
      name: 'Paleolit',
      tagline: 'Ogień, łowy i wędrówka za stadami',
      changes: ['1 mobilne obozowisko (maks. pop. 2)', 'Zasoby wokół obozu powoli się wyczerpują', 'Zbieractwo i łowy budzą pierwsze iskry wiedzy'],
    },
    1: {
      name: 'Neolit',
      tagline: 'Pierwsze korzenie, ziarno i święte kamienie',
      changes: ['Obozowisko zamienia się w stałą Osadę', 'Limit rośnie do 2 osad (maks. pop. 5)', 'Odblokowano Rzemieślnika, Pioniera, farmy i megality'],
    },
    2: {
      name: 'Epoka Brązu',
      tagline: 'Warowne grody, koło i karawany',
      changes: ['Osady rozkwitają w potężne Grody', 'Limit rośnie do 4 grodów (maks. pop. 8)', 'Odblokowano drogi, Karawany, Włóczników i Łuczników'],
    },
    3: {
      name: 'Antyk',
      tagline: 'Marmurowe polis, prawo i cuda świata',
      changes: ['Grody przeistaczają się w monumentalne Polis', 'Ekspansja aż do 8 miast (maks. pop. 14)', 'Odblokowano Gwardzistów, Katapulty i 3 Cuda Świata'],
    },
  },
  sparks: {
    fire: { name: 'Opanowanie Ognia', effect: 'Odblokowuje Ognisko Obozowe, +1 Wiedzy/turę i +1 zasięgu widzenia', eureka: 'Zbierz zasoby lub upoluj zwierzynę 2 razy' },
    basketry: { name: 'Plecionkarstwo', effect: 'Odblokowuje Skład Plecionek; zbieranie daje +2 żywności i zużywa 22 zamiast 34 pkt.', eureka: 'Zbierz zasoby 4 razy' },
    carpentry: { name: 'Ciesielstwo', effect: 'Odblokowuje Warsztat Ciesielski (+3 Prod., +1 Złota), +1 ładunek Rzemieślnika i +1 Prod. z tartaków.', eureka: 'Miej tartak na swoim terytorium' },
    wheel: { name: 'Koło i Trakty', effect: '+2 Złota ze szlaków, +1 ruchu Karawan, +1 Prod. z kamieniołomów • otwiera Garncarstwo', eureka: 'Przejdź łącznie 18 pól jednostkami' },
    pottery: { name: 'Garncarstwo', effect: 'Odblokowuje Spichlerz (+3 Żywności, +1 limitu pop.) i prowadzi do wypału oraz miar', eureka: 'Zbuduj pierwszą Farmę' },
    kiln_glaze: { name: 'Szkliwienie i Wypał', effect: '+1 Wiedzy w osadzie z piecem lub spichlerzem, +25 pkt za miasto', eureka: 'Wybuduj Piec Dymarski lub Spichlerz' },
    sailing: { name: 'Żegluga przybrzeżna', effect: '+2 żywności i +2 złota z każdego pola wybrzeża.', eureka: 'Obejmij granicami 2 pola wybrzeża' },
    weights: { name: 'Wagi i miary', effect: '+2 do produkcji i +1 wiedzy w każdej osadzie na szlaku handlowym.', eureka: 'Otwórz szlak handlowy karawaną' },
    coinage: { name: 'Mennictwo', effect: 'Zakup jednostek i budowli kosztuje o 20% mniej złota.', eureka: 'Zgromadź 150 złota' },
    guilds: { name: 'Cechy Rzemieślnicze', effect: '+2 Produkcji i +1 Złota w mieście z warsztatem lub odlewnią, +1 ładunek Rzemieślnika', eureka: 'Posiadaj Warsztat Ciesielski i Piec Dymarski lub Odlewnię' },
    tracking: { name: 'Tropienie', effect: 'Zbieracze i łowcy widzą o 1 pole dalej.', eureka: 'Pokonaj jednostkami łącznie 6 pól' },
    flint: { name: 'Obróbka Krzemienia', effect: 'Odblokowuje Krzemieniarza, +4 siły dla Łowców i Zbieraczy', eureka: 'Wejdź na wzgórza lub złoże kamienia' },
    bow: { name: 'Łuk Refleksyjny', effect: 'Odblokowuje Łuczników (ostrzał z 2 pól) i +2 siły dystansowej jednostek', eureka: 'Wyszkol Łowcę lub wygraj starcie bojowe' },
    leather_armor: { name: 'Pancerz Skórzany', effect: '+15 maks. PŻ jednostek bojowych i +10 PŻ osad', eureka: 'Zbuduj Suszarnię lub Wędzarnię Skór' },
    bronze_work: { name: 'Wytop Brązu', effect: 'Odblokowuje Piec Dymarski (+2 Prod., +2 Wiedzy), +1 Prod. ze wzgórz • otwiera Epokę Brązu', eureka: 'Zbuduj Kamieniołom' },
    masonry: { name: 'Prawo i Murarstwo', effect: '+30 HP osad • otwiera Antyk', eureka: 'Posiadaj 2 osady lub utwórz szlak handlowy' },
    iron_craft: { name: 'Kowalstwo Żelaza', effect: '+4 siły wszystkich jednostek walczących i prowadzi do wykuwania mieczy', eureka: 'Wygraj 3 starcia bojowe' },
    swordsmithing: { name: 'Wykuwanie Mieczy', effect: 'Odblokowuje Gwardzistów (ciężka piechota) oraz +5 siły wszystkich oddziałów', eureka: 'Posiadaj Odlewnię Brązu lub Włóczników' },
    architecture: { name: 'Architektura', effect: 'Odblokowuje Katapultę, +15% tempa budowy Cudów', eureka: 'Osiągnij populację 6 w mieście' },
    tactics: { name: 'Taktyka i Falanga', effect: '+1 ruchu dla wojska, +5 siły ostrzału osad i +45 pkt przewagi militarnej', eureka: 'Osiągnij poziom 2 jednostką bojową lub wygraj 5 starć' },
    hideworking: { name: 'Wyprawianie skór', effect: 'Odblokowuje Wędzarnię Skór i +1 pkt ruchu dla wędrownego ogniska i pionierów.', eureka: 'Zbuduj suszarnię skór' },
    herbalism: { name: 'Ziołolecznictwo', effect: '+1 Żywności ze złóż jagód i +6 PŻ leczenia własnych jednostek w każdej turze', eureka: 'Zbierz zasoby 2 razy lub wejdź do puszczy' },
    grain: { name: 'Siew Dzikich Zbóż', effect: '+1 Żywności w centrum osady • otwiera Neolit', eureka: 'Zbieraj żywność nad rzeką lub na łące' },
    husbandry: { name: 'Hodowla zwierząt', effect: 'Odblokowuje Zagrodę Pasterską (+2 Żywn., +2 Złota) oraz wzmacnia pastwiska.', eureka: 'Miej pastwisko na swoim terytorium' },
    irrigation: { name: 'Nawadnianie', effect: 'Odblokowuje Kanał Irygacyjny (+2 Żywn., +1 Prod.) oraz +2 żywności z farm.', eureka: 'Zbuduj 2 farmy' },
    fermentation: { name: 'Fermentacja i Zapas', effect: '+1 Żywności i +2 Złota w każdej osadzie ze Spichlerzem lub Zagrodą', eureka: 'Posiadaj Spichlerz lub Zagrodę Pasterską' },
    calendar: { name: 'Kalendarz słoneczny', effect: '+1 do produkcji z każdej farmy i +2 żywności ze spichlerza.', eureka: 'Osiągnij 5 mieszkańców w jednej osadzie' },
    watermill: { name: 'Młyny wodne', effect: '+4 do produkcji w miastach nad rzeką lub z akweduktem.', eureka: 'Zbuduj akwedukt' },
    agronomy: { name: 'Agronomia i Płodozmian', effect: '+1 Żywn. i +1 Prod. z każdej farmy i pastwiska oraz +1 limitu pop. miast', eureka: 'Osiągnij populację 6 w mieście lub zbuduj 3 farmy' },
    oral_tradition: { name: 'Tradycja Ustna', effect: '+1 Wiedzy i +1 kultury granic/turę w centrum każdej osady', eureka: 'Wybuduj Totem Ogniska lub odkryj Relikt' },
    star_lore: { name: 'Astronomia Łowców', effect: '+1 Wiedzy z pól Gór i +1 zasięgu widzenia jednostek cywilnych', eureka: 'Odkryj pole Gór lub przemierz 10 pól' },
    megaliths: { name: 'Kult Megalitów', effect: 'Odblokowuje Krąg Megalityczny (+3 Wiedzy)', eureka: 'Osiągnij pop. 3 lub odkryj Relikt' },
    writing: { name: 'Pismo Klinowe', effect: 'Odblokowuje Dom Tabliczek (+4 Wiedzy)', eureka: 'Poznaj inne plemię lub wznieś Megalit' },
    law_codes: { name: 'Kodeksy Praw', effect: '+15 PŻ osad, +2 kultury granic/turę i +1 Złota w każdej osadzie', eureka: 'Posiadaj 2 osady lub populację 5 w jednym mieście' },
    diplomacy_lore: { name: 'Sztuka Dyplomacji', effect: '+15 relacji ze spotkanymi plemionami i +3 Złota/turę za każdy Pakt Handlowy', eureka: 'Poznaj inne plemię' },
    theatre: { name: 'Teatr', effect: '+35 punktów za każde miasto i +3 kultury na turę do rozwoju jego granic.', eureka: 'Zbuduj akademię' },
    mathematics: { name: 'Matematyka i Geometria', effect: '+2 Wiedzy w miastach z Akademią lub Domem Tabliczek i +15% tempa budowy Cudów', eureka: 'Zbuduj Akademię lub odkryj 10 technologii' },
    philosophy: { name: 'Filozofia Złotego Wieku', effect: '+150 pkt • z 3 połączonymi miastami daje Triumf!', eureka: 'Ukończ Cud Świata lub zdobądź 8 odkryć' },
  },
  units: {
    forager: { name: 'Zbieracze', role: 'Zwiad i zbieranie dzikiej żywności' },
    hunter: { name: 'Łowcy', role: 'Polowania na bestie i wczesna obrona' },
    migrant: { name: 'Wędrowne Ognisko', role: 'Rozbija przeniesiony obóz na nowym polu' },
    artisan: { name: 'Rzemieślnik', role: 'Buduje farmy, pastwiska, tartaki i kamieniołomy' },
    pioneer: { name: 'Pionier', role: 'Zakłada nową stałą osadę' },
    spearman: { name: 'Włócznicy', role: 'Wytrzymała piechota z brązu' },
    archer: { name: 'Łucznicy', role: 'Ostrzał z odległości 2 pól' },
    caravan: { name: 'Karawana', role: 'Tworzy drogę i stały szlak handlowy' },
    legionary: { name: 'Gwardziści', role: 'Elitarna ciężka piechota antyku' },
    catapult: { name: 'Katapulta', role: 'Machina oblężnicza o potężnym zasięgu' },
    wolf: { name: 'Wataha Wilków', role: 'Dzikie drapieżniki' },
    wild_mammoth: { name: 'Dziki Mamut', role: 'Potężna zwierzyna — bogate trofeum!' },
    raider: { name: 'Łupieżcy', role: 'Wrodzy rabusie pogranicza' },
  },
  buildings: {
    totem: { name: 'Totem Ogniska', desc: '+2 Wiedzy na turę' },
    drying_rack: { name: 'Suszarnia Skór', desc: '+2 Żywności, +1 Produkcji' },
    fire_pit: { name: 'Ognisko Obozowe', desc: '+1 Żywn., +1 Prod., +1 Wiedzy, +10 HP (+1 Żywn. w lesie/nad rzeką)' },
    basket_store: { name: 'Skład Plecionek', desc: '+2 Żywności, +1 Złota (+1 Żywn. przy jagodach/zbożu)' },
    flint_knapper: { name: 'Krzemieniarz', desc: '+2 Produkcji, +1 Wiedzy (+1 Prod. na wzgórzach/kamieniu)' },
    smoke_lodge: { name: 'Wędzarnia Skór', desc: '+1 Żywn., +1 Prod., +2 Złota, +15 HP (+1 Żywn. przy stadach)' },
    granary: { name: 'Spichlerz', desc: '+3 Żywności, +1 limitu populacji' },
    canal: { name: 'Kanał Irygacyjny', desc: '+2 Żywności, +1 Prod. (+1 Żywn. nad rzeką)' },
    kraal: { name: 'Zagroda Pasterska', desc: '+2 Żywności, +2 Złota (+1 Żywn. przy stadach/pastwisku)' },
    megalith: { name: 'Krąg Megalityczny', desc: '+3 Wiedzy, szybszy wzrost granic' },
    carpenter: { name: 'Warsztat Ciesielski', desc: '+3 Produkcji, +1 Złota (+1 Prod. w lesie/przy tartaku)' },
    palisade: { name: 'Palisada', desc: '+35 HP i możliwość ostrzału wrogów' },
    kiln: { name: 'Piec Dymarski', desc: '+2 Produkcji, +2 Wiedzy (+1 Prod. na wzgórzach/miedzi/kamieniołomie)' },
    foundry: { name: 'Odlewnia Brązu', desc: '+4 Produkcji na turę' },
    agora: { name: 'Targowisko', desc: '+5 Złota, +1 Żywności' },
    tablet_house: { name: 'Dom Tabliczek', desc: '+4 Wiedzy na turę' },
    ramparts: { name: 'Wały Obronne', desc: '+60 HP, +1 Produkcji, ostrzał' },
    aqueduct: { name: 'Akwedukt', desc: '+5 Żywności, +2 Prod., +3 limitu pop.' },
    academy: { name: 'Akademia', desc: '+6 Wiedzy, +2 Złota' },
    wonder_library: { name: 'Wielka Biblioteka', desc: 'Cud: +10 Wiedzy, +4 Złota, +220 pkt' },
    wonder_citadel: { name: 'Cytadela Słońca', desc: 'Cud: +10 Prod., +80 HP, +220 pkt' },
    wonder_forum: { name: 'Wielkie Forum', desc: 'Cud: +14 Złota, +6 Żywności, +220 pkt' },
  },
  tribeUnits: {
    sylvanii: {
      forager: { name: 'Zbieracze znad Eufratu', role: '+1 ruchu, -2 kosztu, +2 żywności nad rzeką lub łąką' },
      artisan: { name: 'Sumeryjski Ceglarz', role: '+1 ładunek i +1 ruchu przy stawianiu ulepszeń' },
    },
    solarii: {
      caravan: { name: 'Kupcy Tyru', role: '+1 ruchu, +3 Złota i +1 Wiedzy z każdego szlaku' },
      archer: { name: 'Łucznicy z Byblos', role: '+4 siły ostrzału i +1 zasięgu widzenia' },
    },
    ferran: {
      hunter: { name: 'Leśni Tropiciele', role: '+1 siły i +1 ruchu w ostępach' },
      spearman: { name: 'Tarczownicy Plemion', role: '+15 HP, +3 siły, leczy +10 HP po pokonaniu wroga' },
    },
  },
  tribeBuildings: {
    sylvanii: {
      granary: { name: 'Spichlerz Zigguratu', desc: '+5 Żywności, +2 limitu populacji, -2 kosztu' },
      tablet_house: { name: 'Edubba (Dom Tabliczek)', desc: '+6 Wiedzy, +1 Produkcji, +2 kultury granic/turę' },
    },
    solarii: {
      agora: { name: 'Portowy Suk Tyru', desc: '+9 Złota, +2 Żywności, +1 Wiedzy na turę' },
      foundry: { name: 'Warsztat Purpury i Brązu', desc: '+5 Produkcji, +2 Złota na turę' },
    },
    ferran: {
      palisade: { name: 'Kolczasty Częstokół', desc: '+60 HP, +2 Produkcji, +6 obrażeń ostrzału' },
      ramparts: { name: 'Ostrokół Wodzów', desc: '+90 HP, +3 Produkcji, +10 obrażeń ostrzału' },
    },
  },
  terrains: {
    water: 'Głębokie morze',
    coast: 'Wybrzeże',
    plains: 'Łąki',
    forest: 'Puszcza',
    hills: 'Wzgórza',
    mountain: 'Góry',
  },
  resources: {
    mammoth: 'Stado mamutów',
    berries: 'Dzikie jagody',
    wheat: 'Dzikie zboże',
    stone: 'Krzemień i kamień',
    copper: 'Ruda miedzi',
    relic: 'Starożytny relikt',
    cattle: 'Stada bydła',
  },
  improvements: {
    farm: 'Farma',
    pasture: 'Pastwisko',
    quarry: 'Kamieniołom',
    lumber: 'Tartak',
    camp_hearth: 'Ognisko',
  },
  tribes: {
    solarii: { name: 'Fenicjanie', bonus: '+1 Wiedzy/turę • kupieckie Karawany i Łucznicy z Byblos, bogatszy Suk i Odlewnie' },
    sylvanii: { name: 'Sumerowie', bonus: '+1 Żywności w stolicy • zwinni Zbieracze i Ceglarze, Spichlerze Zigguratu i Edubba' },
    ferran: { name: 'Barbarzyńcy', bonus: '+1 Prod. i +3 siły • waleczni Tropiciele i Tarczownicy, groźny Częstokół i Ostrokół' },
  },
  mapSizes: {
    compact: { name: 'Archipelag', desc: '14×10 • wartkie starcie' },
    standard: { name: 'Kontynent', desc: '17×12 • zalecany balans' },
    expansive: { name: 'Wielkie Ziemie', desc: '21×14 • szeroka ekspansja' },
  },
  difficulties: {
    peaceful: { name: 'Spokojny', desc: 'Łagodna natura, więcej wiedzy' },
    balanced: { name: 'Wódz', desc: 'Zrównoważeni rywale' },
    fierce: { name: 'Zdobywca', desc: 'Ambitne, waleczne plemiona' },
  },
  victories: {
    crown: 'Korona Dziedzictwa',
    wonder: 'Triumf Cudów',
    ascendant: 'Złoty Wiek',
    conquest: 'Triumf Podboju',
    defeat: 'Upadek',
  },
};

const DE: LocaleDict = {
  title: 'AETERNIS',
  subtitle: 'Chroniken der Zeitalter',
  continueGame: 'Fortsetzen',
  newGame: 'Neues Spiel',
  loadGame: 'Spiel laden',
  saveGame: 'Speichern',
  saveLoad: 'Chronik-Speicher',
  highScores: 'Bestenliste',
  resume: 'Weiterspielen',
  restart: 'Neu starten',
  mainMenu: 'Hauptmenü',
  close: 'Schließen',
  cancel: 'Abbrechen',
  back: 'Zurück',
  startJourney: 'Zeitalter beginnen',
  pauseTitle: 'Pause',
  endlessContinue: 'Endlos weiterspielen',
  turn: 'Runde',
  turnShort: 'R',
  score: 'Punkte',
  eraLabel: 'Epoche',
  erasAndSparks: 'Epochen & Funken',
  diplomacy: 'Diplomatie',
  nextTurn: 'Nächste Runde',
  nextUnit: 'Einheit',
  cityOrder: 'Befehl',
  endTurnHint: 'Runde beenden',
  mute: 'Ton aus',
  unmute: 'Ton an',
  chooseTribe: 'Stamm wählen',
  mapSize: 'Weltgröße',
  difficulty: 'Schwierigkeit',
  autosave: 'Autosave',
  emptySlot: 'Freier Speicherplatz',
  slotLabel: 'Chronik',
  saveHere: 'Speichern',
  overwrite: 'Überschreiben',
  load: 'Laden',
  delete: 'Löschen',
  savedOk: 'Chronik gespeichert!',
  loadedOk: 'Chronik geladen!',
  saveNamePlaceholder: 'Speichername...',
  noHighScores: 'Noch keine Chroniken vollendet. Führe dein Volk durch die Zeit!',
  rank: '#',
  tribe: 'Stamm',
  outcome: 'Ausgang',
  date: 'Datum',
  victoryTitle: 'Ewiger Ruhm!',
  defeatTitle: 'Dämmerung des Stammes',
  winnerWas: 'Sieger',
  scoreBreakdown: 'Vermächtnis-Wertung',
  sbSettlements: 'Siedlungen & Volk',
  sbEra: 'Epoche & Wissen',
  sbTerritory: 'Land & Ausbauten',
  sbTrade: 'Handel & Gold',
  sbWonders: 'Wunder & Ruhm',
  sbTotal: 'Gesamtpunkte',
  organicRules: 'Gesetze der Epoche',
  maxSettlements: 'Siedlungslimit',
  maxPop: 'Max. Bevölkerung',
  campMobile: 'Mobiles Lager',
  campFixed: 'Feste Siedlungen',
  roadsUnlocked: 'Straßen & Karawanen',
  roadsLocked: 'Noch kein Straßennetz',
  depletionActive: 'Wildgründe erschöpfen sich',
  depletionNone: 'Nachhaltiger Ackerbau',
  advanceEra: 'Neue Epoche einläuten',
  ascendReady: 'Neue Epoche!',
  ascendLocked: 'Für den Aufstieg: {0} und eine weitere Technologie dieser Epoche.',
  oneMoreDiscovery: 'Erforsche eine weitere Technologie der aktuellen Epoche.',
  unlocked: 'Entdeckt',
  igniteSpark: 'Entdecken',
  needLore: 'Zu wenig Wissen',
  eurekaDone: 'Heureka! -30% Kosten',
  eurekaLabel: 'Heureka',
  catalystBadge: 'Katalysator',
  currentEra: 'Aktiv',
  eraReached: 'Ein neues Zeitalter bricht an!',
  continueBtn: 'Reise fortsetzen',
  technologies: 'Technologien',
  techTree: 'Technologiebäume',
  techTreeHint: 'Wissenspunkte fließen jede Runde in deine aktive Forschung; Überschüsse wandern in die Bildungsschleife. Vier thematische Zweige: z. B. Rad → Töpferei und Bogen → Eisenschmiede → Schwertschmiedekunst.',
  selectTech: 'Wähle eine Technologie für Details.',
  prerequisites: 'Benötigt vorher',
  noPrerequisites: 'Starttechnologie',
  missingPrerequisites: 'Frühere Entdeckungen fehlen',
  techBranches: {
    craft: { name: 'Handwerk & Rad', desc: 'Feuer, Flechterei, Zimmerei, Rad, Töpferei & Handel' },
    military: { name: 'Jagd & Waffen', desc: 'Spurenlesen, Feuerstein, Bogen, Bronze, Eisen, Schwerter & Taktik' },
    nature: { name: 'Natur & Wasser', desc: 'Kräuterkunde, Saatgut, Bewässerung, Brauwesen & Agronomie' },
    knowledge: { name: 'Kultur & Wissen', desc: 'Erzählkunst, Sterne, Schrift, Gesetz, Mathematik & Philosophie' },
  },
  allBranchesTab: 'Alle Zweige',
  researchQueueTitle: 'Bildungsschleife',
  activeResearchLabel: 'Aktive Forschung',
  chooseResearchLabel: 'Forschung wählen',
  startResearchBtn: 'Jetzt forschen',
  addToResearchQueue: '+ Schleife',
  inResearchQueueBadge: 'Schleife #{0}',
  researchingNowBadge: 'Aktiv',
  queuedResearchHint: 'Restdauer beim aktuellen Wissensertrag',
  turnsProgressFmt: '~{0} R.',
  sciencePerTurnLabel: '+{0} / Runde',
  queueEmptyHint: 'Keine Schleife aktiv. Wähle eine Technologie für deinen Forschungsplan.',
  autoQueueChainHint: 'Fehlende Vorstufen werden automatisch davor gesetzt: {0}',
  buildingCodex: 'Gebäudekatalog',
  encyclopedia: 'Enzyklopädie',
  encyclopediaTitle: 'Historisch-Wissenschaftliche Enzyklopädie',
  encyclopediaSubtitle: 'Technologien, Einheiten, Bauten, Geländefelder & Kulturen nach aktuellem Forschungsstand',
  encyclopediaSearchPlaceholder: 'Eintrag, Epoche oder Fakt suchen...',
  encyclopediaAllCategory: 'Alle',
  encyclopediaCategories: {
    eras: 'Epochen',
    technologies: 'Technologien',
    units: 'Einheiten',
    buildings: 'Bauten',
    world: 'Welt & Felder',
    tribes: 'Zivilisationen',
  },
  encyclopediaNoResults: 'Keine Einträge für diese Suche gefunden.',
  encyclopediaClearFilter: 'Filter zurücksetzen',
  encyclopediaBackToIndex: 'Verzeichnis',
  encyclopediaBackHistory: 'Vorheriger Eintrag',
  encyclopediaStatsLabel: 'Spielwerte',
  encyclopediaSynergyLabel: 'Synergien & Regeln',
  encyclopediaEssayLabel: 'Historischer Kontext & Forschungskonsens',
  encyclopediaFactsLabel: 'Archäologische Fakten & Kuriosa',
  encyclopediaRelatedLabel: 'Verwandte Einträge',
  encyclopediaInGameStatus: 'Status in laufender Chronik',
  openInEncyclopedia: 'In Enzyklopädie öffnen',
  encyclopediaEntriesCount: '{0} Einträge',
  tutorial: 'Tutorial',
  tutorialTitle: 'So spielst du AETERNIS',
  tutorialNext: 'Weiter',
  tutorialBack: 'Zurück',
  tutorialStart: 'Spiel starten',
  browseEra: 'Epoche erkunden',
  unitsTab: 'Einheiten',
  buildingsTab: 'Bauten',
  wondersBadge: 'Wunder',
  producing: 'In Arbeit',
  chooseProduction: 'Projekt wählen',
  productionQueue: 'Bauschleife',
  addToQueue: 'Zur Schleife hinzufügen',
  confirmClose: 'Bestätigen & schließen',
  moveUp: 'Nach oben',
  moveDown: 'Nach unten',
  removeFromQueue: 'Aus Schleife entfernen',
  queuedBadge: 'In Schleife',
  tribeUniqueBadge: 'Volksbonus',
  tribeModsSection: 'Einzigartige Einheiten & Bauten',
  workedHexesTitle: 'Bewirtschaftete Felder',
  workedCapHint: '1 Feld pro Stadtstufe',
  workedActive: 'Aktiv',
  workedInactive: 'Frei',
  buildHexTitle: 'Baufeld',
  centerHexLabel: 'Zentrum',
  hexSlotsLabel: 'Bauten {0}/3',
  hexImpLabel: 'Ausbau',
  hexFullLabel: 'Feld voll (3/3 Bauten)',
  pickHexOnMap: 'Auf Karte wählen',
  synergyBonusLabel: 'Feldbonus',
  constructionInProgress: 'Hier im Bau',
  exitCityView: 'Zur Karte',
  renameCity: 'Stadt umbenennen',
  saveName: 'Namen speichern',
  cityViewCitizens: 'Bürger & Erträge',
  placeOnMapTitle: 'Wähle ein Stadtfeld auf der Karte',
  placeModeSet: 'Bau',
  placeModeQueue: 'Schleife',
  placeModeBuy: 'Goldkauf',
  placeClickHexHint: 'Klicke ein markiertes Stadtfeld auf der Karte, um dort zu bauen',
  placeNoBonus: 'Kein Geländebonus auf diesem Feld',
  placeHexFullWarn: 'Dieses Feld hat bereits 3/3 Bauten',
  placeNotOwnedWarn: 'Wähle ein Feld innerhalb dieser Stadt',
  clickHexToWorkHint: 'Klicke Stadtfelder auf der Karte, um Bürger zuzuweisen (1 Feld je Bev.)',
  noBonusPill: 'Frei',
  synergyReasons: {
    mammoth: 'Mammutherde',
    cattlePasture: 'Rinder oder Weide',
    berriesWheatFarm: 'Beeren, Wildkorn oder Hof',
    wheatFarm: 'Wildkorn oder Hof',
    river: 'Am Fluss',
    forest: 'Urwald',
    forestLumber: 'Urwald oder Sägewerk',
    hills: 'Hügel',
    hillsStoneQuarry: 'Hügel, Stein oder Steinbruch',
    hillsCopperQuarry: 'Hügel, Kupfer oder Steinbruch',
    copper: 'Kupfererz',
    stoneRelic: 'Stein oder Relikt',
    relic: 'Uraltes Relikt',
    mountain: 'Gebirge',
    mountainRelic: 'Gebirge oder Relikt',
    riverCoastRoad: 'Fluss, Küste oder Straße',
  },
  buildingSynergies: {
    totem: '+2 Wissen (Relikt) / +1 Wissen (Urwald oder Gebirge)',
    drying_rack: '+2 Nahr. (Mammut) / +1 Nahr. (Rinder oder Weide)',
    fire_pit: '+1 Nahr. (Urwald oder Fluss)',
    basket_store: '+1 Nahr. (Beeren, Korn oder Hof)',
    flint_knapper: '+1 Prod. (Hügel, Stein oder Bruch)',
    smoke_lodge: '+1 Nahr. (Mammut, Rinder oder Weide)',
    granary: '+1 Nahr. (Wildkorn oder Hof)',
    canal: '+1 Nahr. (Fluss)',
    kraal: '+1 Nahr. (Weide, Rinder oder Mammut)',
    megalith: '+1 Wissen (Stein oder Relikt)',
    carpenter: '+1 Prod. (Urwald oder Sägewerk)',
    palisade: '+1 Prod. (Hügel)',
    kiln: '+1 Prod. (Hügel, Kupfer oder Bruch)',
    foundry: '+2 Prod. (Kupfer) / +1 Prod. (Hügel oder Bruch)',
    agora: '+2 Gold (Fluss, Küste oder Straße)',
    tablet_house: '+1 Wissen (Stein oder Relikt)',
    ramparts: '+1 Prod. (Hügel)',
    aqueduct: '+2 Nahr. (Fluss) / +1 Nahr. +1 Prod. (Hügel)',
    academy: '+2 Wissen (Gebirge oder Relikt)',
  },
  borderExpandTitle: 'Grenzwachstum',
  borderExpandIn: 'in {0}R → {1}',
  borderExpandLocked: 'Ab Epoche: Jungsteinzeit',
  borderExpandMaxed: 'Reichweite voll',
  borderExpandNextTooltip: 'Nächstes Grenzfeld: {0} (in {1}R)',
  territoryOf: 'Gebiet: {0} ({1})',
  citiesBarTitle: 'Stadtproduktion',
  citiesListLabel: 'Städte',
  citiesIdleCount: '{0} untätig',
  centerOnUnit: 'Auf Einheit zentrieren',
  inspectUnit: 'Einheiten-Vorschau',
  unitVision: 'Sichtweite',
  unitTerrainDef: 'Geländeschutz',
  unitExperience: 'Erfahrung',
  unitStatus: 'Status',
  unitAbilities: 'Fähigkeiten',
  unitStatusReady: 'Einsatzbereit',
  unitStatusExhausted: 'Keine Züge',
  unitMaxLevel: 'Max. Stufe',
  unitRange: 'Reichweite',
  unitTapToAnimate: 'Figur antippen für Bewegung',
  unitAnimateAction: 'Aktion zeigen',
  unitPerkForageBonus: '+{0} Nahrung an Fluss & Ebene',
  unitPerkHealOnKill: '+{0} LP pro Sieg',
  idle: 'Untätig',
  buyWithGold: 'Kaufen',
  built: 'Erbaut',
  requiresSpark: 'Benötigt',
  requiresEra: 'Ab Epoche',
  capReached: 'Epochenlimit',
  wonderClaimed: 'Bereits erbaut',
  yields: 'Erträge',
  food: 'Nahrung',
  prod: 'Produktion',
  lore: 'Wissen',
  gold: 'Bernstein / Gold',
  richness: 'Wildreichtum',
  hp: 'Leben',
  moves: 'Züge',
  strength: 'Stärke',
  ranged: 'Fernkampf',
  charges: 'Ladungen',
  level: 'St.',
  defense: 'Schutz',
  fortified: 'Verschanzt',
  territoryCapTooltip: 'Siedlungszahl durch die aktuelle Epoche begrenzt. Steige organisch auf.',
  settlementTiers: {
    0: 'Lagerplatz',
    1: 'Dorf',
    2: 'Stadt',
    3: 'Metropole',
  },
  unitOrders: 'Einheitenbefehle',
  actMove: 'Bewegen',
  actAttack: 'Angriff',
  actImprove: 'Ausbauen',
  pickMove: 'Ziel wählen. Die Zahlen zeigen die Ankunftsrunden.',
  pickAttack: 'Wähle ein rot markiertes Ziel.',
  noPath: 'Dieses Feld ist nicht erreichbar.',
  unexplored: 'Wähle ein erkundetes Landfeld.',
  arriving: 'Felder: {0}  /  Reise: {1} Runden',
  routeBlocked: '{0}: Weg versperrt. Marsch abgebrochen.',
  routeComplete: '{0}: Ziel erreicht!',
  marching: 'Unterwegs',
  stopMarch: 'Marsch stoppen',
  redirect: 'Neues Ziel',
  zoomIn: 'Vergrößern',
  zoomOut: 'Verkleinern',
  toggleYields: 'Ertragssymbole',
  workedTile: 'Bewirtschaftet',
  moveCost: 'Bewegungskosten',
  impassable: 'Unpassierbar',
  riverLabel: 'Fluss (+1 Nahrung)',
  roadTrail: 'Trampelpfad',
  roadStone: 'Steinstraße',
  fogTitle: 'Unbekanntes Land',
  shroudLabel: 'Außer Sicht',
  wildOwner: 'Wildnis',
  yourTribe: 'Dein Stamm',
  ownerLabel: 'Gebiet',
  turnsToAfford: 'in ~{0}R',
  actForage: 'Sammeln',
  actPackCamp: 'Lager abbrechen',
  actFoundCamp: 'Lager aufschlagen',
  actFoundCity: 'Siedlung gründen',
  actFarm: 'Hof',
  actPasture: 'Weide',
  actQuarry: 'Steinbruch',
  actLumber: 'Sägewerk',
  actTradeRoute: 'Handelsroute',
  actFortify: 'Verschanzen',
  actAutoExplore: 'Erkunden',
  actStopAuto: 'Stopp',
  actCityStrike: 'Beschuss',
  actSkip: 'Warten',
  actHome: 'Heimat',
  noValidTradeTarget: '2 unverbundene Siedlungen nötig',
  tooCloseToCity: 'Zu nah an einer Siedlung',
  cantFoundHere: 'Hier nicht bebaubar',
  tileDepleted: 'Dieses Land ist erschöpft — warte oder ziehe weiter!',
  packedCampInfo: 'Nimmt Bevölkerung & Bauten mit zu frischen Gründen',
  willClaimTile: 'Schließt das Feld der nächsten Siedlung an',
  tileAlreadyImproved: 'Feld bereits ausgebaut',
  enemyTerritoryBlocked: 'Fremdes Gebiet',
  noMovesOrCharges: 'Keine Züge oder Ladungen mehr',
  cantImproveHere: 'Hier kein Ausbau möglich',
  artYieldSummary: 'Ertragszuwachs:',
  noRivalsMet: 'Noch keine anderen Stämme entdeckt. Erkunde den Nebel.',
  relation: 'Beziehung',
  offerPeace: 'Frieden schließen',
  signTrade: 'Handelspakt',
  sendGift: 'Geschenk (25)',
  declareWar: 'Krieg erklären',
  dipStatus: {
    unmet: 'Unbekannt',
    peace: 'Frieden',
    trade: 'Handel',
    war: 'Krieg',
  },
  dipGreeting: {
    unmet: 'Wanderer am Horizont...',
    peace: 'Mögen unsere Feuer friedlich an beiden Ufern brennen.',
    trade: 'Unsere Karawanen mehren Weisheit und Wohlstand.',
    war: 'Unsere Speere entscheiden, wessen Name bleibt!',
  },
  tradePactBonus: '+2 Wissen & +3 Gold / Runde für beide Seiten',
  controlsTitle: 'Steuerung',
  ctrlPan: 'WASD, Pfeile oder Ziehen: Kamera',
  ctrlZoom: 'Mausrad, zwei Finger oder + / -: Zoom',
  ctrlNext: 'Rechtsklick: Einheitenmenü, Tab: nächste Einheit',
  ctrlMove: 'G: Bewegen, R: Angriff, Pfeile und Enter: Zielwahl',
  ctrlStop: 'Esc: Zielwahl abbrechen, X: Marsch stoppen',
  ctrlTurn: 'Leertaste: Befehle, Shift+Enter: Runde beenden',
  ctrlSave: 'Ctrl+S: Speichern, H: Hauptstadt',
  ctrlYields: 'Y: Ertragssymbole auf der Karte umschalten',
  ctrlTech: 'T: Epochen, Esc: Menü schließen oder Pause',
  hints: [
    'Wähle „Bewegen“ und ein Ziel, auch für mehrere Runden.',
    'Nutze „Sammeln“ für Nahrung und Wissen. Suche auch nach leuchtenden Relikten.',
    'Öffne oben das Epochen-Menü (T), sobald genug Wissen für deinen ersten Funken bereitliegt.',
    'Sinkt der Wildreichtum am Lager, klicke es an und wähle „Lager abbrechen“, um weiterzuziehen!',
  ],
  toastAutosaved: 'Automatisch gespeichert',
  toastNewEra: 'Neue Epoche erreicht: {0}!',
  toastEureka: 'HEUREKA! {0} (-30% Kosten)',
  toastSpark: 'Entdeckt: {0}!',
  toastRelicLore: 'Alte Höhle! +{0} Wissen',
  toastRelicFood: 'Reiches Tal! +{0} Nahrung',
  toastRelicGold: 'Bernsteinfund! +{0} Gold',
  toastFounded: 'Gegründet: {0}!',
  toastCampPacked: 'Lager abgebrochen — führe dein Volk weiter!',
  toastBorderPop: '{0} erweitert seine Grenzen',
  toastGrowth: '{0} wächst auf Bevölkerung {1}!',
  toastPopCapped: '{0} hat das Epochenlimit ({1}) erreicht!',
  toastDepletedWarn: 'Gründe um {0} schwinden — erwäge einen Umzug.',
  toastTradeOpen: 'Handelsroute eröffnet: {0} ↔ {1}!',
  toastBuilt: '{0}: {1} fertiggestellt!',
  toastWonderBuilt: 'WELTWUNDER! {0} erbaute: {1}!',
  toastTrained: '{0}: bereit — {1}',
  toastRivalMet: 'Stamm getroffen: {0}!',
  toastMammothTrophy: 'Große Jagd! +{0} Nahrung, +{1} Wissen',
  toastCityCaptured: '{0} erobert!',
  toastWarDeclared: 'Krieg mit Stamm {0}!',
  toastPeaceSigned: 'Frieden mit {0} geschlossen.',
  toastTradeSigned: 'Handelspakt mit {0}!',
  toastGiftSent: 'Geschenk an {0} gesandt (+25).',
  toastRivalEra: '{0} betritt die Epoche: {1}.',
  toastNotEnoughGold: 'Nicht genug Gold!',
  toastCityStruck: '{0} trifft Feind für {1}!',
  floatEureka: 'HEUREKA!',
  floatRelic: 'RELIKT!',
  floatPromoted: 'RANG ★',
  floatCampMoved: 'NEUES LAGER!',
  floatDepleted: 'Karg',
  eras: {
    0: {
      name: 'Altsteinzeit',
      tagline: 'Feuer, Jagd und das Wandern mit den Herden',
      changes: ['1 mobiles Lager (max. Bev. 2)', 'Wilde Gründe erschöpfen sich langsam', 'Sammeln & Jagen wecken erste Funken'],
    },
    1: {
      name: 'Jungsteinzeit',
      tagline: 'Erste Wurzeln, Saatgut und heilige Steine',
      changes: ['Dein Lager wächst zu einem festen Dorf', 'Limit steigt auf 2 Dörfer (max. Bev. 5)', 'Handwerker, Pionier, Höfe & Megalithen'],
    },
    2: {
      name: 'Bronzezeit',
      tagline: 'Wehrhafte Städte, Räder und Karawanen',
      changes: ['Dörfer blühen zu stolzen Städten auf', 'Limit steigt auf 4 Städte (max. Bev. 8)', 'Straßen, Karawanen, Speerträger & Schützen'],
    },
    3: {
      name: 'Antike',
      tagline: 'Marmor-Metropolen, Recht und Weltwunder',
      changes: ['Städte erheben sich zu großen Metropolen', 'Expansion bis zu 8 Städte (max. Bev. 14)', 'Gardisten, Katapulte & 3 Weltwunder'],
    },
  },
  sparks: {
    fire: { name: 'Beherrschung des Feuers', effect: 'Schaltet Lagerfeuergrube frei, +1 Wissen/Runde & +1 Sichtweite', eureka: 'Sammle oder jage 2-mal' },
    basketry: { name: 'Korbflechterei', effect: 'Schaltet Korbspeicher frei; Sammeln bringt +2 Nahrung & braucht 22 statt 34 Wildreichtum.', eureka: 'Sammle 4-mal Vorräte' },
    carpentry: { name: 'Zimmerei', effect: 'Schaltet Zimmerei frei (+3 Prod., +1 Gold), +1 Ladung & stärkere Sägewerke.', eureka: 'Besitze ein Sägewerk auf deinem Gebiet' },
    wheel: { name: 'Rad & Wege', effect: '+2 Gold pro Route, +1 Zug für Karawanen, +1 Prod. in Steinbrüchen • öffnet Töpferei', eureka: 'Bewege Einheiten 18 Felder weit' },
    pottery: { name: 'Töpferei', effect: 'Schaltet Kornspeicher frei (+3 Nahrung, +1 Bev.) und führt zu Brand & Maßen', eureka: 'Errichte deinen ersten Hof' },
    kiln_glaze: { name: 'Glasur & Brand', effect: '+1 Wissen je Stadt mit Ofen oder Kornspeicher, +25 Punkte je Stadt', eureka: 'Errichte einen Rennofen oder Kornspeicher' },
    sailing: { name: 'Küstenschifffahrt', effect: '+2 Nahrung und +2 Gold je Küstenfeld.', eureka: 'Besitze 2 Küstenfelder' },
    weights: { name: 'Maße und Gewichte', effect: '+2 Produktion und +1 Wissen je Siedlung mit Handelsroute.', eureka: 'Eröffne eine Route mit einer Karawane' },
    coinage: { name: 'Münzprägung', effect: 'Einheiten und Gebäude kosten beim Kauf 20% weniger Gold.', eureka: 'Spare 150 Gold an' },
    guilds: { name: 'Handwerksgilden', effect: '+2 Prod. und +1 Gold je Stadt mit Zimmerei/Gießerei, +1 Handwerker-Ladung', eureka: 'Besitze eine Zimmerei sowie Ofen oder Gießerei' },
    tracking: { name: 'Spurenlesen', effect: 'Sammler und Jäger sehen 1 Feld weiter.', eureka: 'Bewege Einheiten insgesamt 6 Felder weit' },
    flint: { name: 'Feuersteinkunst', effect: 'Schaltet Feuersteinschmiede frei & +4 Stärke für Jäger/Sammler', eureka: 'Betritt Hügel oder Steinvorkommen' },
    bow: { name: 'Reflexbogen', effect: 'Schaltet Bogenschützen frei & +2 Fernkampfstärke für alle Schützen', eureka: 'Rekrutiere einen Jäger oder siege im Gefecht' },
    leather_armor: { name: 'Lederrüstung', effect: '+15 max. LP für Kampfeinheiten & +10 Stadt-LP', eureka: 'Errichte ein Trockengestell oder eine Räucherhütte' },
    bronze_work: { name: 'Bronzeguss', effect: 'Schaltet Rennofen frei (+2 Prod., +2 Wissen), +1 Prod. auf Hügeln • öffnet Bronzezeit', eureka: 'Errichte einen Steinbruch' },
    masonry: { name: 'Recht & Mauerbau', effect: '+30 Siedlungs-LP • öffnet Antike', eureka: 'Besitze 2 Siedlungen oder 1 Handelsroute' },
    iron_craft: { name: 'Eisenschmiede', effect: '+4 Stärke für alle Kampfeinheiten; öffnet Schwertschmiedekunst', eureka: 'Gewinne 3 Gefechte' },
    swordsmithing: { name: 'Schwertschmiedekunst', effect: 'Schaltet Gardisten frei & verleiht +5 Stärke für alle Kampfeinheiten', eureka: 'Besitze eine Bronzegießerei oder Speerkämpfer' },
    architecture: { name: 'Architektur', effect: 'Schaltet Katapult frei, +15% Wunderbau', eureka: 'Erreiche Bevölkerung 6 in einer Stadt' },
    tactics: { name: 'Taktik & Phalanx', effect: '+1 Bewegung für Kampfeinheiten, +5 Stadtbeschuss & +45 Militärpunkte', eureka: 'Erreiche Stufe 2 mit einer Einheit oder gewinne 5 Kämpfe' },
    hideworking: { name: 'Fellverarbeitung', effect: 'Schaltet Räucherhütte frei & +1 Zug für Wanderfeuer und Pioniere.', eureka: 'Errichte ein Trockengestell' },
    herbalism: { name: 'Kräuterkunde', effect: '+1 Nahrung auf Beerenfeldern & +6 LP Heilung pro Runde für eigene Einheiten', eureka: 'Sammle 2-mal oder betritt einen Urwald' },
    grain: { name: 'Wildkorn-Saat', effect: '+1 Nahrung im Zentrum • öffnet Jungsteinzeit', eureka: 'Sammle an einem Fluss oder auf Wiesen' },
    husbandry: { name: 'Viehzucht', effect: 'Schaltet Hirtenkraal frei (+2 Nahr., +2 Gold) und stärkt Weiden.', eureka: 'Besitze eine Weide auf deinem Gebiet' },
    irrigation: { name: 'Bewässerung', effect: 'Schaltet Bewässerungskanal frei (+2 Nahr., +1 Prod.) und stärkt Höfe.', eureka: 'Errichte 2 Bauernhöfe' },
    fermentation: { name: 'Gärung & Vorrat', effect: '+1 Nahrung & +2 Gold je Siedlung mit Kornspeicher oder Kraal', eureka: 'Besitze einen Kornspeicher oder Hirtenkraal' },
    calendar: { name: 'Sonnenkalender', effect: '+1 Produktion je Bauernhof und +2 Nahrung je Kornspeicher.', eureka: 'Erreiche 5 Einwohner in einer Siedlung' },
    watermill: { name: 'Wassermühlen', effect: '+4 Produktion in Städten am Fluss oder mit Aquädukt.', eureka: 'Errichte ein Aquädukt' },
    agronomy: { name: 'Agronomie & Fruchtfolge', effect: '+1 Nahrung & +1 Prod. je Hof und Weide sowie +1 Bev.-Limit', eureka: 'Erreiche Stadtgröße 6 oder baue 3 Höfe' },
    oral_tradition: { name: 'Mündliche Überlieferung', effect: '+1 Wissen & +1 Grenzkultur pro Runde in jeder Siedlung', eureka: 'Errichte ein Feuertotem oder finde ein Relikt' },
    star_lore: { name: 'Sternenkunde', effect: '+1 Wissen auf Gebirgsfeldern & +1 Sichtweite für zivile Einheiten', eureka: 'Entdecke ein Gebirge oder ziehe 10 Felder' },
    megaliths: { name: 'Megalithkult', effect: 'Schaltet Steinkreis frei (+3 Wissen)', eureka: 'Erreiche Bev. 3 oder finde ein Relikt' },
    writing: { name: 'Keilschrift', effect: 'Schaltet Tafelhaus frei (+4 Wissen)', eureka: 'Triff einen Stamm oder baue Steinkreis' },
    law_codes: { name: 'Gesetzeskodizes', effect: '+15 Stadt-LP, +2 Grenzkultur/Runde & +1 Gold je Stadt', eureka: 'Besitze 2 Siedlungen oder 5 Einwohner in einer Stadt' },
    diplomacy_lore: { name: 'Staatskunst & Diplomatie', effect: '+15 Beziehung bei bekannten Stämmen & +3 Gold/Runde je Handelspakt', eureka: 'Triff einen anderen Stamm' },
    theatre: { name: 'Theater', effect: '+35 Punkte je Stadt und +3 Kultur pro Runde für die Ausweitung ihrer Grenzen.', eureka: 'Errichte eine Akademie' },
    mathematics: { name: 'Mathematik & Geometrie', effect: '+2 Wissen in Städten mit Akademie/Tafelhaus & +15% Wundertempo', eureka: 'Errichte eine Akademie oder 10 Technologien' },
    philosophy: { name: 'Goldene Philosophie', effect: '+150 Pkt • mit 3 verbundenen Städten: Sieg!', eureka: 'Vollende ein Wunder oder 8 Entdeckungen' },
  },
  units: {
    forager: { name: 'Sammler', role: 'Erkundung & wilde Nahrung sammeln' },
    hunter: { name: 'Jäger', role: 'Wildjagd & früher Schutz' },
    migrant: { name: 'Wanderfeuer', role: 'Schlägt das Lager neu auf' },
    artisan: { name: 'Handwerker', role: 'Baut Höfe, Weiden, Sägewerke & Brüche' },
    pioneer: { name: 'Pionier', role: 'Gründet eine neue feste Siedlung' },
    spearman: { name: 'Speerkämpfer', role: 'Robuste Bronze-Infanterie' },
    archer: { name: 'Bogenschützen', role: 'Fernangriff über 2 Felder' },
    caravan: { name: 'Karawane', role: 'Knüpft Straßen & Handelsrouten' },
    legionary: { name: 'Gardisten', role: 'Schwere Elite-Infanterie der Antike' },
    catapult: { name: 'Katapult', role: 'Belagerungswaffe mit hoher Reichweite' },
    wolf: { name: 'Wolfsrudel', role: 'Wilde Raubtiere' },
    wild_mammoth: { name: 'Wildes Mammut', role: 'Mächtige Beute — reiche Trophäe!' },
    raider: { name: 'Plünderer', role: 'Feindliche Grenzräuber' },
  },
  buildings: {
    totem: { name: 'Feuertotem', desc: '+2 Wissen pro Runde' },
    drying_rack: { name: 'Trockengestell', desc: '+2 Nahrung, +1 Produktion' },
    fire_pit: { name: 'Lagerfeuergrube', desc: '+1 Nahr., +1 Prod., +1 Wissen, +10 LP (+1 Nahr. an Fluss/Wald)' },
    basket_store: { name: 'Korbspeicher', desc: '+2 Nahrung, +1 Gold (+1 Nahr. bei Beeren/Getreide)' },
    flint_knapper: { name: 'Feuersteinschmiede', desc: '+2 Produktion, +1 Wissen (+1 Prod. auf Hügel/Stein)' },
    smoke_lodge: { name: 'Räucherhütte', desc: '+1 Nahr., +1 Prod., +2 Gold, +15 LP (+1 Nahr. bei Herden)' },
    granary: { name: 'Kornspeicher', desc: '+3 Nahrung, +1 Bev.-Limit' },
    canal: { name: 'Bewässerungskanal', desc: '+2 Nahrung, +1 Prod. (+1 Nahr. am Fluss)' },
    kraal: { name: 'Hirtenkraal', desc: '+2 Nahrung, +2 Gold (+1 Nahr. bei Vieh/Weide)' },
    megalith: { name: 'Steinkreis', desc: '+3 Wissen, schnellere Grenzen' },
    carpenter: { name: 'Zimmerei', desc: '+3 Produktion, +1 Gold (+1 Prod. bei Wald/Sägewerk)' },
    palisade: { name: 'Palisade', desc: '+35 LP & Stadtbeschuss' },
    kiln: { name: 'Rennofen', desc: '+2 Produktion, +2 Wissen (+1 Prod. auf Hügeln/Kupfer/Bruch)' },
    foundry: { name: 'Bronzegießerei', desc: '+4 Produktion pro Runde' },
    agora: { name: 'Marktplatz', desc: '+5 Gold, +1 Nahrung' },
    tablet_house: { name: 'Tafelhaus', desc: '+4 Wissen pro Runde' },
    ramparts: { name: 'Schutzwälle', desc: '+60 LP, +1 Prod., Beschuss' },
    aqueduct: { name: 'Aquädukt', desc: '+5 Nahrung, +2 Prod., +3 Bev.-Limit' },
    academy: { name: 'Akademie', desc: '+6 Wissen, +2 Gold' },
    wonder_library: { name: 'Große Bibliothek', desc: 'Wunder: +10 Wissen, +4 Gold, +220 Pkt' },
    wonder_citadel: { name: 'Sonnenzitadelle', desc: 'Wunder: +10 Prod., +80 LP, +220 Pkt' },
    wonder_forum: { name: 'Großes Forum', desc: 'Wunder: +14 Gold, +6 Nahrung, +220 Pkt' },
  },
  tribeUnits: {
    sylvanii: {
      forager: { name: 'Euphrat-Sammler', role: '+1 Zug, -2 Kosten, +2 Nahrung an Fluss oder Wiese' },
      artisan: { name: 'Sumerischer Baumeister', role: '+1 Ladung und +1 Bewegung beim Ausbau' },
    },
    solarii: {
      caravan: { name: 'Händler von Tyros', role: '+1 Zug, +3 Gold & +1 Wissen je Handelsroute' },
      archer: { name: 'Bogenschützen von Byblos', role: '+4 Fernkampfstärke und +1 Sichtweite' },
    },
    ferran: {
      hunter: { name: 'Wilde Fährtenleser', role: '+1 Stärke und +1 Bewegung' },
      spearman: { name: 'Schildträger', role: '+15 LP, +3 Stärke, heilt +10 LP bei Sieg' },
    },
  },
  tribeBuildings: {
    sylvanii: {
      granary: { name: 'Zikkurat-Speicher', desc: '+5 Nahrung, +2 Bev.-Limit, -2 Kosten' },
      tablet_house: { name: 'Edubba (Tafelhaus)', desc: '+6 Wissen, +1 Prod., +2 Grenzkultur/Runde' },
    },
    solarii: {
      agora: { name: 'Hafenmarkt von Tyros', desc: '+9 Gold, +2 Nahrung, +1 Wissen' },
      foundry: { name: 'Purpur- & Bronzewerk', desc: '+5 Produktion, +2 Gold pro Runde' },
    },
    ferran: {
      palisade: { name: 'Stachel-Palisade', desc: '+60 LP, +2 Prod., +6 Stadtbeschuss' },
      ramparts: { name: 'Wallburg der Häuptlinge', desc: '+90 LP, +3 Prod., +10 Stadtbeschuss' },
    },
  },
  terrains: {
    water: 'Tiefsee',
    coast: 'Küste',
    plains: 'Wiesen',
    forest: 'Urwald',
    hills: 'Hügel',
    mountain: 'Gebirge',
  },
  resources: {
    mammoth: 'Mammutherde',
    berries: 'Waldbeeren',
    wheat: 'Wildkorn',
    stone: 'Feuerstein',
    copper: 'Kupfererz',
    relic: 'Uraltes Relikt',
    cattle: 'Rinderherde',
  },
  improvements: {
    farm: 'Bauernhof',
    pasture: 'Weide',
    quarry: 'Steinbruch',
    lumber: 'Sägewerk',
    camp_hearth: 'Lagerfeuer',
  },
  tribes: {
    solarii: { name: 'Phönizier', bonus: '+1 Wissen/Runde • starke Karawanen & Schützen, reichere Märkte & Gießereien' },
    sylvanii: { name: 'Sumerer', bonus: '+1 Nahrung (Hauptstadt) • flinke Sammler & Baumeister, reiche Speicher & Edubba' },
    ferran: { name: 'Barbaren', bonus: '+1 Prod. & +3 Stärke • zähe Fährtenleser & Schildträger, tödliche Palisaden & Wälle' },
  },
  mapSizes: {
    compact: { name: 'Archipel', desc: '14×10 • flottes Duell' },
    standard: { name: 'Kontinent', desc: '17×12 • empfohlene Balance' },
    expansive: { name: 'Großes Land', desc: '21×14 • weite Expansion' },
  },
  difficulties: {
    peaceful: { name: 'Friedlich', desc: 'Milde Natur, mehr Startwissen' },
    balanced: { name: 'Häuptling', desc: 'Ausgewogene Rivalen' },
    fierce: { name: 'Eroberer', desc: 'Ehrgeizige, starke Stämme' },
  },
  victories: {
    crown: 'Krone des Erbes',
    wonder: 'Wunder-Triumph',
    ascendant: 'Goldenes Zeitalter',
    conquest: 'Eroberungssieg',
    defeat: 'Niederlage',
  },
};

const EN: LocaleDict = {
  title: 'AETERNIS',
  subtitle: 'Chronicles of Eras',
  continueGame: 'Continue',
  newGame: 'New Game',
  loadGame: 'Load Game',
  saveGame: 'Save Game',
  saveLoad: 'Chronicle Saves',
  highScores: 'High Scores',
  resume: 'Resume',
  restart: 'Play Again',
  mainMenu: 'Main Menu',
  close: 'Close',
  cancel: 'Cancel',
  back: 'Back',
  startJourney: 'Begin the Age',
  pauseTitle: 'Paused',
  endlessContinue: 'Continue Endless',
  turn: 'Turn',
  turnShort: 'T',
  score: 'Score',
  eraLabel: 'Era',
  erasAndSparks: 'Eras & Sparks',
  diplomacy: 'Diplomacy',
  nextTurn: 'Next Turn',
  nextUnit: 'Next Unit',
  cityOrder: 'Order',
  endTurnHint: 'End turn',
  mute: 'Mute audio',
  unmute: 'Unmute audio',
  chooseTribe: 'Choose Tribe',
  mapSize: 'World Size',
  difficulty: 'Difficulty',
  autosave: 'Autosave',
  emptySlot: 'Empty chronicle slot',
  slotLabel: 'Chronicle',
  saveHere: 'Save',
  overwrite: 'Overwrite',
  load: 'Load',
  delete: 'Delete',
  savedOk: 'Chronicle saved!',
  loadedOk: 'Chronicle loaded!',
  saveNamePlaceholder: 'Save name...',
  noHighScores: 'No completed chronicles yet. Guide your people across the ages!',
  rank: '#',
  tribe: 'Tribe',
  outcome: 'Outcome',
  date: 'Date',
  victoryTitle: 'Eternal Glory!',
  defeatTitle: 'Twilight of the Tribe',
  winnerWas: 'Victor',
  scoreBreakdown: 'Legacy Breakdown',
  sbSettlements: 'Settlements & Pop',
  sbEra: 'Era & Discoveries',
  sbTerritory: 'Lands & Improvements',
  sbTrade: 'Trade & Gold',
  sbWonders: 'Wonders & Triumphs',
  sbTotal: 'Total Score',
  organicRules: 'Era Laws',
  maxSettlements: 'Settlement cap',
  maxPop: 'Max population',
  campMobile: 'Mobile Hearth Camp',
  campFixed: 'Permanent settlements',
  roadsUnlocked: 'Roads & caravans',
  roadsLocked: 'No road network yet',
  depletionActive: 'Wild foraging depletes',
  depletionNone: 'Sustainable farming',
  advanceEra: 'Ascend to Next Era',
  ascendReady: 'New Era!',
  ascendLocked: 'To advance: {0} and any other technology from this era.',
  oneMoreDiscovery: 'Discover one more technology from the current era.',
  unlocked: 'Discovered',
  igniteSpark: 'Discover',
  needLore: 'Need Lore',
  eurekaDone: 'Eureka! -30% cost',
  eurekaLabel: 'Eureka',
  catalystBadge: 'Catalyst',
  currentEra: 'Current',
  eraReached: 'A new era dawns!',
  continueBtn: 'Continue Journey',
  technologies: 'Technologies',
  techTree: 'Technology Trees',
  techTreeHint: 'Science is invested every turn into your active research, carrying overflow into your Education Queue. Research branches across 4 thematic trees — e.g. Wheel unlocks Pottery, while Bow leads to Iron & Swordsmithing.',
  selectTech: 'Select a technology to see its details.',
  prerequisites: 'Requires first',
  noPrerequisites: 'Starting technology',
  missingPrerequisites: 'Missing earlier discoveries',
  techBranches: {
    craft: { name: 'Craft & Wheel', desc: 'Fire, basketry, carpentry, the wheel, pottery, and trade' },
    military: { name: 'Arms & Warfare', desc: 'Tracking, flint, bow, bronze, iron, swordsmithing, and tactics' },
    nature: { name: 'Nature & Harvest', desc: 'Herbalism, grain, irrigation, fermentation, and agronomy' },
    knowledge: { name: 'Culture & Lore', desc: 'Oral lore, stargazing, writing, laws, mathematics, and philosophy' },
  },
  allBranchesTab: 'All Trees',
  researchQueueTitle: 'Education Queue',
  activeResearchLabel: 'Active Research',
  chooseResearchLabel: 'Choose Research',
  startResearchBtn: 'Research Now',
  addToResearchQueue: '+ Queue',
  inResearchQueueBadge: 'Queue #{0}',
  researchingNowBadge: 'Researching',
  queuedResearchHint: 'Estimated turns at current science output',
  turnsProgressFmt: '~{0}T',
  sciencePerTurnLabel: '+{0} / turn',
  queueEmptyHint: 'Education queue is empty. Pick technologies to plan ahead.',
  autoQueueChainHint: 'Missing prerequisites will be queued first: {0}',
  buildingCodex: 'Building Codex',
  encyclopedia: 'Encyclopedia',
  encyclopediaTitle: 'Scientific & Historical Encyclopedia',
  encyclopediaSubtitle: 'Technologies, units, buildings, hexes & civilizations grounded in modern archaeological consensus',
  encyclopediaSearchPlaceholder: 'Search entries, eras, artifacts...',
  encyclopediaAllCategory: 'All',
  encyclopediaCategories: {
    eras: 'Eras',
    technologies: 'Technologies',
    units: 'Units',
    buildings: 'Buildings',
    world: 'World & Hexes',
    tribes: 'Civilizations',
  },
  encyclopediaNoResults: 'No entries match your current filter.',
  encyclopediaClearFilter: 'Clear filter',
  encyclopediaBackToIndex: 'Table of Contents',
  encyclopediaBackHistory: 'Previous entry',
  encyclopediaStatsLabel: 'In-Game Parameters',
  encyclopediaSynergyLabel: 'Synergies & Rules',
  encyclopediaEssayLabel: 'Historical Context & Scientific Consensus',
  encyclopediaFactsLabel: 'Archaeological Facts & Curiosities',
  encyclopediaRelatedLabel: 'Related Entries',
  encyclopediaInGameStatus: 'Active Chronicle Status',
  openInEncyclopedia: 'Open in Encyclopedia',
  encyclopediaEntriesCount: '{0} entries',
  tutorial: 'Tutorial',
  tutorialTitle: 'How to play AETERNIS',
  tutorialNext: 'Next',
  tutorialBack: 'Back',
  tutorialStart: 'Start the game',
  browseEra: 'Explore era',
  unitsTab: 'Units',
  buildingsTab: 'Buildings',
  wondersBadge: 'Wonder',
  producing: 'Building',
  chooseProduction: 'Choose project',
  productionQueue: 'Build queue',
  addToQueue: 'Add to queue',
  confirmClose: 'Confirm & close',
  moveUp: 'Move up',
  moveDown: 'Move down',
  removeFromQueue: 'Remove from queue',
  queuedBadge: 'Queued',
  tribeUniqueBadge: 'Tribe Unique',
  tribeModsSection: 'Unique Tribe Upgrades',
  workedHexesTitle: 'Worked hexes',
  workedCapHint: '1 hex per city population level',
  workedActive: 'Worked',
  workedInactive: 'Idle hex',
  buildHexTitle: 'Build hex',
  centerHexLabel: 'Center',
  hexSlotsLabel: 'Buildings {0}/3',
  hexImpLabel: 'Improvement',
  hexFullLabel: 'Hex full (3/3 buildings)',
  pickHexOnMap: 'Pick on map',
  synergyBonusLabel: 'Hex bonus',
  constructionInProgress: 'Building here',
  exitCityView: 'Back to Map',
  renameCity: 'Rename city',
  saveName: 'Save name',
  cityViewCitizens: 'Citizens & Yields',
  placeOnMapTitle: 'Choose a hex inside city borders',
  placeModeSet: 'Build',
  placeModeQueue: 'Queue',
  placeModeBuy: 'Gold buy',
  placeClickHexHint: 'Click a highlighted hex on the map to build here',
  placeNoBonus: 'No terrain bonus on this hex',
  placeHexFullWarn: 'This hex already holds 3/3 buildings',
  placeNotOwnedWarn: 'Pick a hex owned by this city',
  clickHexToWorkHint: 'Click city hexes on the map to assign citizens (1 hex per pop)',
  noBonusPill: 'Open',
  synergyReasons: {
    mammoth: 'Mammoth Herd',
    cattlePasture: 'Cattle or Pasture',
    berriesWheatFarm: 'Berries, Grain or Farm',
    wheatFarm: 'Wild Grain or Farm',
    river: 'By River',
    forest: 'Forest',
    forestLumber: 'Forest or Lumber Mill',
    hills: 'Hills',
    hillsStoneQuarry: 'Hills, Stone or Quarry',
    hillsCopperQuarry: 'Hills, Copper or Quarry',
    copper: 'Copper Ore',
    stoneRelic: 'Stone or Ancient Relic',
    relic: 'Ancient Relic',
    mountain: 'Mountains',
    mountainRelic: 'Mountains or Relic',
    riverCoastRoad: 'River, Coast or Road',
  },
  buildingSynergies: {
    totem: '+2 Lore (Relic) / +1 Lore (Forest or Mountains)',
    drying_rack: '+2 Food (Mammoth) / +1 Food (Cattle or Pasture)',
    fire_pit: '+1 Food (Forest or River)',
    basket_store: '+1 Food (Berries, Grain or Farm)',
    flint_knapper: '+1 Prod (Hills, Stone or Quarry)',
    smoke_lodge: '+1 Food (Mammoth, Cattle or Pasture)',
    granary: '+1 Food (Grain or Farm)',
    canal: '+1 Food (River)',
    kraal: '+1 Food (Pasture, Cattle or Mammoth)',
    megalith: '+1 Lore (Stone or Relic)',
    carpenter: '+1 Prod (Forest or Lumber Mill)',
    palisade: '+1 Prod (Hills)',
    kiln: '+1 Prod (Hills, Copper or Quarry)',
    foundry: '+2 Prod (Copper) / +1 Prod (Hills or Quarry)',
    agora: '+2 Gold (River, Coast or Road)',
    tablet_house: '+1 Lore (Stone or Relic)',
    ramparts: '+1 Prod (Hills)',
    aqueduct: '+2 Food (River) / +1 Food +1 Prod (Hills)',
    academy: '+2 Lore (Mountains or Relic)',
  },
  borderExpandTitle: 'Border growth',
  borderExpandIn: 'in {0}T → {1}',
  borderExpandLocked: 'From era: Neolithic',
  borderExpandMaxed: 'Max border reach',
  borderExpandNextTooltip: 'Next border hex: {0} (in {1}T)',
  territoryOf: 'Territory: {0} ({1})',
  citiesBarTitle: 'City production',
  citiesListLabel: 'Cities',
  citiesIdleCount: '{0} idle',
  centerOnUnit: 'Center on unit',
  inspectUnit: 'Inspect unit',
  unitVision: 'Vision',
  unitTerrainDef: 'Terrain defense',
  unitExperience: 'Experience',
  unitStatus: 'Status',
  unitAbilities: 'Abilities',
  unitStatusReady: 'Ready for orders',
  unitStatusExhausted: 'No moves left',
  unitMaxLevel: 'Max level',
  unitRange: 'Attack range',
  unitTapToAnimate: 'Tap figure for idle action',
  unitAnimateAction: 'Trigger motion',
  unitPerkForageBonus: '+{0} Food on plains & rivers',
  unitPerkHealOnKill: '+{0} HP on kill',
  idle: 'Idle',
  buyWithGold: 'Buy',
  built: 'Built',
  requiresSpark: 'Requires',
  requiresEra: 'From era',
  capReached: 'Era cap',
  wonderClaimed: 'Claimed',
  yields: 'Yields',
  food: 'Food',
  prod: 'Production',
  lore: 'Lore',
  gold: 'Amber / Gold',
  richness: 'Wild richness',
  hp: 'Health',
  moves: 'Moves',
  strength: 'Strength',
  ranged: 'Ranged',
  charges: 'Charges',
  level: 'Lv.',
  defense: 'Defense',
  fortified: 'Fortified',
  territoryCapTooltip: 'Settlement count is limited by your current Era. Advance to grow organically.',
  settlementTiers: {
    0: 'Hearth Camp',
    1: 'Village',
    2: 'Town',
    3: 'Metropolis',
  },
  unitOrders: 'Unit orders',
  actMove: 'Move',
  actAttack: 'Attack',
  actImprove: 'Improve',
  pickMove: 'Choose a destination. Numbers show arrival turns.',
  pickAttack: 'Choose a target marked in red.',
  noPath: 'This tile is unreachable.',
  unexplored: 'Choose an explored land tile.',
  arriving: 'Tiles: {0}  /  Travel: {1} turns',
  routeBlocked: '{0}: path blocked. March stopped.',
  routeComplete: '{0}: destination reached!',
  marching: 'Marching',
  stopMarch: 'Stop march',
  redirect: 'Retarget',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  toggleYields: 'Yield icons',
  workedTile: 'Worked tile',
  moveCost: 'Move cost',
  impassable: 'Impassable',
  riverLabel: 'River (+1 Food)',
  roadTrail: 'Dirt trail',
  roadStone: 'Stone road',
  fogTitle: 'Uncharted Lands',
  shroudLabel: 'Out of sight',
  wildOwner: 'The Wilds',
  yourTribe: 'Your tribe',
  ownerLabel: 'Territory',
  turnsToAfford: 'in ~{0}T',
  actForage: 'Forage',
  actPackCamp: 'Pack Camp',
  actFoundCamp: 'Pitch Camp',
  actFoundCity: 'Found Village',
  actFarm: 'Farm',
  actPasture: 'Pasture',
  actQuarry: 'Quarry',
  actLumber: 'Lumber Mill',
  actTradeRoute: 'Open Route',
  actFortify: 'Fortify',
  actAutoExplore: 'Explore',
  actStopAuto: 'Stop',
  actCityStrike: 'Volley',
  actSkip: 'Wait',
  actHome: 'Capital',
  noValidTradeTarget: 'Need 2 unconnected settlements',
  tooCloseToCity: 'Too close to another settlement',
  cantFoundHere: 'Cannot settle here',
  tileDepleted: 'This land is stripped bare — rest or migrate!',
  packedCampInfo: 'Carries camp pop & buildings to greener grounds',
  willClaimTile: 'Claims tile into nearest settlement borders',
  tileAlreadyImproved: 'This tile is already improved',
  enemyTerritoryBlocked: 'Foreign territory',
  noMovesOrCharges: 'No moves or charges left this turn',
  cantImproveHere: 'Cannot build an improvement on this terrain',
  artYieldSummary: 'Yield gain:',
  noRivalsMet: 'No other tribes encountered yet. Explore beyond the clouds.',
  relation: 'Relation',
  offerPeace: 'Make Peace',
  signTrade: 'Trade Pact',
  sendGift: 'Send Gift (25)',
  declareWar: 'Declare War',
  dipStatus: {
    unmet: 'Unmet',
    peace: 'Peace',
    trade: 'Trade',
    war: 'War',
  },
  dipGreeting: {
    unmet: 'Wanderers on the horizon...',
    peace: 'May our hearth fires burn warmly on both riverbanks.',
    trade: 'Our caravans multiply wisdom and plenty for us both.',
    war: 'Our spears will decide who endures in chronicle!',
  },
  tradePactBonus: '+2 Lore & +3 Gold / turn for both tribes',
  controlsTitle: 'Controls',
  ctrlPan: 'WASD, arrows or drag: pan camera',
  ctrlZoom: 'Wheel, pinch or + / -: zoom',
  ctrlNext: 'Right-click: unit menu, Tab: next ready unit',
  ctrlMove: 'G: move, R: attack, arrows and Enter: select target',
  ctrlStop: 'Esc: cancel targeting, X: stop march',
  ctrlTurn: 'Space: orders, Shift+Enter: end turn',
  ctrlSave: 'Ctrl+S: saves, H: capital',
  ctrlYields: 'Y: toggle yield icons on the map',
  ctrlTech: 'T: eras, Esc: close menu or pause',
  hints: [
    'Select “Move” and a destination. Long marches take several turns.',
    'Use “Forage” to collect food and lore. Look for glowing relics, too.',
    'Open the Eras panel at the top (T) once you earn enough Lore for your first spark.',
    'When richness near your camp fades, select the camp and “Pack Camp” to migrate to fresh rivers!',
  ],
  toastAutosaved: 'Game autosaved',
  toastNewEra: 'Entered a new era: {0}!',
  toastEureka: 'EUREKA! {0} (-30% cost)',
  toastSpark: 'Discovered: {0}!',
  toastRelicLore: 'Painted cave found! +{0} Lore',
  toastRelicFood: 'Lush valley found! +{0} Food',
  toastRelicGold: 'Amber cache found! +{0} Gold',
  toastFounded: 'Founded: {0}!',
  toastCampPacked: 'Camp packed — lead your band to greener lands!',
  toastBorderPop: '{0} expands its borders',
  toastGrowth: '{0} grows to population {1}!',
  toastPopCapped: '{0} hit the era pop cap ({1}). Advance to grow!',
  toastDepletedWarn: 'Foraging near {0} is waning — consider migrating.',
  toastTradeOpen: 'Trade route opened: {0} ↔ {1}!',
  toastBuilt: '{0}: completed {1}!',
  toastWonderBuilt: 'WORLD WONDER! {0} raised {1}!',
  toastTrained: '{0}: {1} ready',
  toastRivalMet: 'Encountered tribe: {0}!',
  toastMammothTrophy: 'Grand hunt! +{0} Food, +{1} Lore',
  toastCityCaptured: 'Captured {0}!',
  toastWarDeclared: 'War declared with {0}!',
  toastPeaceSigned: 'Peace treaty signed with {0}.',
  toastTradeSigned: 'Trade pact signed with {0}!',
  toastGiftSent: 'Sent gift to {0} (+25 relation).',
  toastRivalEra: '{0} advances into the {1}.',
  toastNotEnoughGold: 'Not enough gold!',
  toastCityStruck: '{0} volleys enemy for {1}!',
  floatEureka: 'EUREKA!',
  floatRelic: 'RELIC!',
  floatPromoted: 'RANK ★',
  floatCampMoved: 'NEW CAMP!',
  floatDepleted: 'Barren',
  eras: {
    0: {
      name: 'Paleolithic',
      tagline: 'Fire, hunting, and roaming with the herds',
      changes: ['1 mobile Hearth Camp (max pop 2)', 'Wild foraging slowly depletes near camp', 'Foraging & hunting ignite early sparks'],
    },
    1: {
      name: 'Neolithic',
      tagline: 'First roots, wild grain, and standing stones',
      changes: ['Camp blossoms into a permanent Village', 'Cap rises to 2 villages (max pop 5)', 'Unlocks Artisan, Pioneer, Farms & Megaliths'],
    },
    2: {
      name: 'Bronze Age',
      tagline: 'Walled towns, wheels, and trade caravans',
      changes: ['Villages grow into fortified Towns', 'Cap rises to 4 towns (max pop 8)', 'Unlocks roads, Caravans, Spearmen & Archers'],
    },
    3: {
      name: 'Classical Age',
      tagline: 'Marble metropolises, law, and world wonders',
      changes: ['Towns rise into radiant Metropolises', 'Expand up to 8 cities (max pop 14)', 'Unlocks Legionaries, Catapults & 3 Wonders'],
    },
  },
  sparks: {
    fire: { name: 'Control of Fire', effect: 'Unlocks Hearth Fire Pit, +1 Lore/turn & +1 camp vision range', eureka: 'Forage or hunt 2 times' },
    basketry: { name: 'Basketry', effect: 'Unlocks Basket Store; foraging gives +2 Food & uses 22 richness instead of 34.', eureka: 'Forage 4 times' },
    carpentry: { name: 'Carpentry', effect: 'Unlocks Carpenter Shop (+3 Prod, +1 Gold), +1 Artisan charge & boosts Lumber Mills.', eureka: 'Have a Lumber Mill in your territory' },
    wheel: { name: 'Wheel & Roads', effect: '+2 Gold per route, +1 Caravan move, +1 Quarry Prod • leads to Pottery', eureka: 'Travel 18 hexes total' },
    pottery: { name: 'Pottery', effect: 'Unlocks Granary (+3 Food, +1 pop cap) and opens kiln firing & trade weights', eureka: 'Build your first Farm' },
    kiln_glaze: { name: 'Kiln Glazing', effect: '+1 Lore per settlement with a Kiln or Granary, +25 score per city', eureka: 'Build a Smelting Kiln or Granary' },
    sailing: { name: 'Coastal Sailing', effect: '+2 Food and +2 Gold per coastal hex.', eureka: 'Control 2 coastal hexes' },
    weights: { name: 'Weights and Measures', effect: '+2 Production and +1 Lore per settlement connected to a trade route.', eureka: 'Open a trade route with a Caravan' },
    coinage: { name: 'Coinage', effect: 'Buying units and buildings costs 20% less Gold.', eureka: 'Save up 150 Gold' },
    guilds: { name: 'Craft Guilds', effect: '+2 Prod & +1 Gold per city with Carpenter or Foundry, +1 Artisan charge', eureka: 'Have a Carpenter Shop plus Kiln or Foundry' },
    tracking: { name: 'Tracking', effect: 'Foragers and Hunters see 1 hex farther.', eureka: 'Travel 6 hexes across all units' },
    flint: { name: 'Flint Knapping', effect: 'Unlocks Flint Workshop & +4 strength for Hunters/Foragers', eureka: 'Step onto hills or stone outcrop' },
    bow: { name: 'Recurve Bow', effect: 'Unlocks Archers (2-hex ranged volley) & +2 ranged strength', eureka: 'Train a Hunter or win a battle' },
    leather_armor: { name: 'Leather Armor', effect: '+15 max HP for combat units & +10 settlement HP', eureka: 'Build a Drying Rack or Smokehouse Lodge' },
    bronze_work: { name: 'Bronze Smelting', effect: 'Unlocks Pottery Kiln (+2 Prod, +2 Lore), +1 Prod on hills • opens Bronze Age', eureka: 'Build a Quarry' },
    masonry: { name: 'Civic Law & Masonry', effect: '+30 settlement HP • opens Classical Age', eureka: 'Hold 2 settlements or open 1 route' },
    iron_craft: { name: 'Iron Forging', effect: '+4 strength for all combat units; opens Swordsmithing', eureka: 'Win 3 battles' },
    swordsmithing: { name: 'Swordsmithing', effect: 'Unlocks Legionary (heavy infantry) & +5 strength for all combat units', eureka: 'Build a Bronze Foundry or train a Spearman' },
    architecture: { name: 'Architecture', effect: 'Unlocks Catapult, +15% Wonder speed', eureka: 'Reach pop 6 in a city' },
    tactics: { name: 'Phalanx Tactics', effect: '+1 combat unit move, +5 city volley damage & +45 martial score', eureka: 'Promote a unit to level 2 or win 5 battles' },
    hideworking: { name: 'Hideworking', effect: 'Unlocks Smokehouse Lodge & +1 move for Migrating Hearths and Pioneers.', eureka: 'Build a Drying Rack' },
    herbalism: { name: 'Herbalism', effect: '+1 Food on Berry tiles & +6 HP/turn passive healing for friendly units', eureka: 'Forage 2 times or enter a Forest' },
    grain: { name: 'Wild Grain Sowing', effect: '+1 Food in camp center • opens Neolithic', eureka: 'Forage beside a river or plains' },
    husbandry: { name: 'Animal Husbandry', effect: 'Unlocks Herder Kraal (+2 Food, +2 Gold) and boosts Pastures.', eureka: 'Have a Pasture in your territory' },
    irrigation: { name: 'Irrigation', effect: 'Unlocks Irrigation Canal (+2 Food, +1 Prod) and +2 Food per Farm.', eureka: 'Build 2 Farms' },
    fermentation: { name: 'Fermentation', effect: '+1 Food & +2 Gold per settlement with a Granary or Kraal', eureka: 'Build a Granary or Herder Kraal' },
    calendar: { name: 'Solar Calendar', effect: '+1 Production per Farm and +2 Food per Granary.', eureka: 'Reach 5 people in one settlement' },
    watermill: { name: 'Watermills', effect: '+4 Production in cities beside a river or with an Aqueduct.', eureka: 'Build an Aqueduct' },
    agronomy: { name: 'Agronomy & Crop Rotation', effect: '+1 Food & +1 Prod per Farm and Pasture, plus +1 city pop cap', eureka: 'Reach pop 6 in a city or build 3 Farms' },
    oral_tradition: { name: 'Oral Tradition', effect: '+1 Lore & +1 border culture/turn per settlement', eureka: 'Build a Hearth Totem or claim a Relic' },
    star_lore: { name: 'Stargazing', effect: '+1 Lore on Mountain hexes & +1 vision range for civilian units', eureka: 'Reveal a Mountain hex or move 10 tiles' },
    megaliths: { name: 'Megalithic Lore', effect: 'Unlocks Megalith Circle (+3 Lore)', eureka: 'Reach pop 3 or claim a Relic' },
    writing: { name: 'Cuneiform Writing', effect: 'Unlocks Tablet House (+4 Lore)', eureka: 'Meet a tribe or build a Megalith' },
    law_codes: { name: 'Law Codes', effect: '+15 settlement HP, +2 border culture/turn & +1 Gold per city', eureka: 'Hold 2 settlements or reach pop 5 in a city' },
    diplomacy_lore: { name: 'Statecraft & Diplomacy', effect: '+15 relation with met tribes & +3 Gold/turn per Trade Pact', eureka: 'Meet another tribe' },
    theatre: { name: 'Theatre', effect: '+35 points per city and +3 Culture per turn towards expanding its borders.', eureka: 'Build an Academy' },
    mathematics: { name: 'Mathematics & Geometry', effect: '+2 Lore in cities with an Academy or Tablet House & +15% Wonder speed', eureka: 'Build an Academy or discover 10 sparks' },
    philosophy: { name: 'Golden Philosophy', effect: '+150 pts • with 3 linked cities: Triumph!', eureka: 'Complete a Wonder or 8 sparks' },
  },
  units: {
    forager: { name: 'Foragers', role: 'Scouts & wild food harvesters' },
    hunter: { name: 'Hunter', role: 'Big-game hunting & early defense' },
    migrant: { name: 'Migrating Hearth', role: 'Re-pitches packed camp on new land' },
    artisan: { name: 'Artisan', role: 'Builds farms, pastures, mills & quarries' },
    pioneer: { name: 'Pioneer', role: 'Founds a new permanent settlement' },
    spearman: { name: 'Spearman', role: 'Sturdy bronze frontline infantry' },
    archer: { name: 'Archer', role: 'Ranged volley up to 2 hexes' },
    caravan: { name: 'Caravan', role: 'Paves roads & permanent trade routes' },
    legionary: { name: 'Legionary', role: 'Elite Classical heavy infantry' },
    catapult: { name: 'Catapult', role: 'Heavy ranged siege engine' },
    wolf: { name: 'Wolf Pack', role: 'Roaming wild predators' },
    wild_mammoth: { name: 'Wild Mammoth', role: 'Mighty beast — rich trophy!' },
    raider: { name: 'Raiders', role: 'Hostile border marauders' },
  },
  buildings: {
    totem: { name: 'Hearth Totem', desc: '+2 Lore per turn' },
    drying_rack: { name: 'Drying Rack', desc: '+2 Food, +1 Production' },
    fire_pit: { name: 'Hearth Fire Pit', desc: '+1 Food, +1 Prod, +1 Lore, +10 HP (+1 Food on forest/river)' },
    basket_store: { name: 'Basket Store', desc: '+2 Food, +1 Gold (+1 Food on berries/wheat)' },
    flint_knapper: { name: 'Flint Workshop', desc: '+2 Prod, +1 Lore (+1 Prod on hills/stone)' },
    smoke_lodge: { name: 'Smokehouse Lodge', desc: '+1 Food, +1 Prod, +2 Gold, +15 HP (+1 Food on herds)' },
    granary: { name: 'Granary', desc: '+3 Food, +1 pop cap' },
    canal: { name: 'Irrigation Canal', desc: '+2 Food, +1 Prod (+1 Food on river)' },
    kraal: { name: 'Herder Kraal', desc: '+2 Food, +2 Gold (+1 Food on cattle/pasture)' },
    megalith: { name: 'Megalith Circle', desc: '+3 Lore, faster border growth' },
    carpenter: { name: 'Carpenter Shop', desc: '+3 Prod, +1 Gold (+1 Prod on forest/mill)' },
    palisade: { name: 'Palisade', desc: '+35 HP & city volley attack' },
    kiln: { name: 'Smelting Kiln', desc: '+2 Prod, +2 Lore (+1 Prod on hills/copper/quarry)' },
    foundry: { name: 'Bronze Foundry', desc: '+4 Production per turn' },
    agora: { name: 'Market Agora', desc: '+5 Gold, +1 Food' },
    tablet_house: { name: 'Tablet House', desc: '+4 Lore per turn' },
    ramparts: { name: 'Stone Ramparts', desc: '+60 HP, +1 Prod, city volley' },
    aqueduct: { name: 'Aqueduct', desc: '+5 Food, +2 Prod, +3 pop cap' },
    academy: { name: 'Academy', desc: '+6 Lore, +2 Gold' },
    wonder_library: { name: 'Great Library', desc: 'Wonder: +10 Lore, +4 Gold, +220 pts' },
    wonder_citadel: { name: 'Sun Citadel', desc: 'Wonder: +10 Prod, +80 HP, +220 pts' },
    wonder_forum: { name: 'Grand Forum', desc: 'Wonder: +14 Gold, +6 Food, +220 pts' },
  },
  tribeUnits: {
    sylvanii: {
      forager: { name: 'Euphrates Foragers', role: '+1 move, -2 cost, +2 Food on river or plains' },
      artisan: { name: 'Sumerian Bricklayer', role: '+1 charge and +1 move when improving tiles' },
    },
    solarii: {
      caravan: { name: 'Tyrian Caravans', role: '+1 move, +3 Gold & +1 Lore per trade route' },
      archer: { name: 'Byblos Archers', role: '+4 ranged strength and +1 vision range' },
    },
    ferran: {
      hunter: { name: 'Wildwood Stalkers', role: '+1 strength and +1 move' },
      spearman: { name: 'Tribal Shieldbearers', role: '+15 HP, +3 strength, heals +10 HP on kill' },
    },
  },
  tribeBuildings: {
    sylvanii: {
      granary: { name: 'Ziggurat Granary', desc: '+5 Food, +2 pop cap, -2 cost' },
      tablet_house: { name: 'Edubba Tablet House', desc: '+6 Lore, +1 Prod, +2 border culture/turn' },
    },
    solarii: {
      agora: { name: 'Tyrian Bazaar', desc: '+9 Gold, +2 Food, +1 Lore per turn' },
      foundry: { name: 'Tyrian Purple Foundry', desc: '+5 Production, +2 Gold per turn' },
    },
    ferran: {
      palisade: { name: 'Spiked Palisade', desc: '+60 HP, +2 Prod, +6 city volley' },
      ramparts: { name: 'Warlord Ramparts', desc: '+90 HP, +3 Prod, +10 city volley' },
    },
  },
  terrains: {
    water: 'Deep Sea',
    coast: 'Coastline',
    plains: 'Meadows',
    forest: 'Forest',
    hills: 'Hills',
    mountain: 'Mountains',
  },
  resources: {
    mammoth: 'Mammoth Herd',
    berries: 'Wild Berries',
    wheat: 'Wild Grain',
    stone: 'Flint & Stone',
    copper: 'Copper Ore',
    relic: 'Ancient Relic',
    cattle: 'Cattle Herd',
  },
  improvements: {
    farm: 'Farm',
    pasture: 'Pasture',
    quarry: 'Quarry',
    lumber: 'Lumber Mill',
    camp_hearth: 'Hearth',
  },
  tribes: {
    solarii: { name: 'Phoenicians', bonus: '+1 Lore/turn • swift Caravans & Byblos Archers, richer Bazaars & Foundries' },
    sylvanii: { name: 'Sumerians', bonus: '+1 capital Food • swift Foragers & Bricklayers, Ziggurat Granary & Edubba' },
    ferran: { name: 'Barbarians', bonus: '+1 Prod & +3 strength • fierce Stalkers & Shieldbearers, deadly Palisades & Ramparts' },
  },
  mapSizes: {
    compact: { name: 'Archipelago', desc: '14×10 • brisk skirmish' },
    standard: { name: 'Continent', desc: '17×12 • recommended balance' },
    expansive: { name: 'Great Lands', desc: '21×14 • wide frontier' },
  },
  difficulties: {
    peaceful: { name: 'Peaceful', desc: 'Gentle wilds, bonus start lore' },
    balanced: { name: 'Chieftain', desc: 'Balanced rival tribes' },
    fierce: { name: 'Warlord', desc: 'Ambitious, fierce rivals' },
  },
  victories: {
    crown: 'Legacy Crown',
    wonder: 'Wonder Triumph',
    ascendant: 'Golden Age',
    conquest: 'Conquest Triumph',
    defeat: 'Fallen',
  },
};

export const LOCALES: Record<Language, LocaleDict> = {
  pl: PL,
  de: DE,
  en: EN,
};

export function getLocalizedUnitInfo(
  lang: Language,
  tribeId: TribePresetId | undefined,
  type: UnitType
): { name: string; role: string; isTribeUnique: boolean } {
  const L = LOCALES[lang];
  const custom = tribeId ? L.tribeUnits[tribeId]?.[type] : undefined;
  if (custom) return { ...custom, isTribeUnique: true };
  return { ...L.units[type], isTribeUnique: false };
}

export function getLocalizedBuildingInfo(
  lang: Language,
  tribeId: TribePresetId | undefined,
  id: BuildingId
): { name: string; desc: string; isTribeUnique: boolean } {
  const L = LOCALES[lang];
  const custom = tribeId ? L.tribeBuildings[tribeId]?.[id] : undefined;
  if (custom) return { ...custom, isTribeUnique: true };
  return { ...L.buildings[id], isTribeUnique: false };
}

export function getLocalizedTribeName(lang: Language, tribeId: TribePresetId | undefined, fallback?: string): string {
  if (tribeId && LOCALES[lang].tribes[tribeId]) {
    return LOCALES[lang].tribes[tribeId].name;
  }
  return fallback ?? '';
}

export function fmt(template: string, ...args: (string | number)[]): string {
  return template.replace(/\{(\d+)\}/g, (_, i) => String(args[Number(i)] ?? ''));
}

export function formatEraYear(era: EraId, turn: number, lang: Language): string {
  const def = ERAS[era];
  const progress = Math.max(
    0,
    Math.min(1, (turn - def.turnSpanStart) / Math.max(1, def.turnSpanEnd - def.turnSpanStart))
  );
  let year = Math.round(def.startYear + (def.endYear - def.startYear) * progress);
  if (turn > 100) {
    year = 450 + (turn - 100) * 15;
  }
  const abs = Math.abs(year);
  const rounded = abs >= 3000 ? Math.round(abs / 100) * 100 : abs >= 500 ? Math.round(abs / 25) * 25 : abs;
  const formatted =
    lang === 'pl'
      ? rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
      : lang === 'de'
      ? rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
      : rounded.toLocaleString('en-US');

  if (year < 0) {
    return lang === 'pl' ? `${formatted} p.n.e.` : lang === 'de' ? `${formatted} v. Chr.` : `${formatted} BCE`;
  }
  return lang === 'pl' ? `${formatted} n.e.` : lang === 'de' ? `${formatted} n. Chr.` : `${formatted} CE`;
}

export function formatDateTime(ts: number, lang: Language): string {
  const locale = lang === 'pl' ? 'pl-PL' : lang === 'de' ? 'de-DE' : 'en-GB';
  try {
    return new Intl.DateTimeFormat(locale, {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}
