import type { BuildingId, GameState, HighScoreEntry, Language, SaveRecord, SaveSlotMeta } from './types';
import { MANUAL_SLOT_COUNT, MAX_HEX_BUILDINGS, SAVE_VERSION } from './data';

const PREFIX = 'aeternis_v1_';
const SAVE_INDEX_KEY = `${PREFIX}save_index`;
const SAVE_SLOT_PREFIX = `${PREFIX}slot_data_`;
const HIGHSCORE_KEY = `${PREFIX}highscores`;
const LANG_KEY = `${PREFIX}lang`;
const MUTE_KEY = `${PREFIX}muted`;
const YIELDS_KEY = `${PREFIX}show_yields`;

export function loadLanguage(): Language {
  try {
    const raw = localStorage.getItem(LANG_KEY);
    if (raw === 'pl' || raw === 'de' || raw === 'en') return raw;
  } catch {
    // ignore
  }
  return 'pl';
}

export function saveLanguage(lang: Language): void {
  try {
    localStorage.setItem(LANG_KEY, lang);
  } catch {
    // ignore
  }
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === '1';
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? '1' : '0');
  } catch {
    // ignore
  }
}

export function loadShowYields(): boolean {
  try {
    const raw = localStorage.getItem(YIELDS_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function saveShowYields(show: boolean): void {
  try {
    localStorage.setItem(YIELDS_KEY, show ? '1' : '0');
  } catch {
    // ignore
  }
}

export function listSaveSlots(): Record<string, SaveSlotMeta | null> {
  const result: Record<string, SaveSlotMeta | null> = { autosave: null };
  for (let i = 1; i <= MANUAL_SLOT_COUNT; i++) {
    result[`slot_${i}`] = null;
  }
  try {
    const raw = localStorage.getItem(SAVE_INDEX_KEY);
    if (!raw) return result;
    const parsed = JSON.parse(raw) as Record<string, SaveSlotMeta>;
    for (const key of Object.keys(result)) {
      if (parsed[key] && typeof parsed[key].turn === 'number') {
        result[key] = parsed[key];
      }
    }
  } catch {
    // ignore corrupted data
  }
  return result;
}

export function getLatestSaveMeta(): SaveSlotMeta | null {
  const slots = listSaveSlots();
  let latest: SaveSlotMeta | null = null;
  for (const meta of Object.values(slots)) {
    if (meta && (!latest || meta.savedAt > latest.savedAt)) {
      latest = meta;
    }
  }
  return latest;
}

export function saveToSlot(slotId: string, label: string, state: GameState, score: number): SaveSlotMeta | null {
  try {
    const savedAt = Date.now();
    const player = state.factions.player;
    const settlementCount = state.settlements.filter((s) => s.ownerId === 'player').length;
    const meta: SaveSlotMeta = {
      slotId,
      label: label.trim() || `${player.name} — ${state.turn}`,
      savedAt,
      turn: state.turn,
      maxTurns: state.maxTurns,
      era: player.era,
      score,
      tribeId: player.presetId,
      settlements: settlementCount,
      difficulty: state.config.difficulty,
      mapSize: state.config.mapSize,
    };

    const cleanTiles: GameState['tiles'] = {};
    for (const k of state.tileKeys) {
      const tileCopy = { ...state.tiles[k] };
      delete tileCopy.popAnim;
      cleanTiles[k] = tileCopy;
    }
    const cleanState: GameState = {
      ...state,
      version: SAVE_VERSION,
      tiles: cleanTiles,
      lastSavedAt: savedAt,
      activeDiplomacyFactionId: null,
    };

    const record: SaveRecord = { meta, state: cleanState };
    localStorage.setItem(SAVE_SLOT_PREFIX + slotId, JSON.stringify(record));

    const index = listSaveSlots();
    index[slotId] = meta;
    localStorage.setItem(SAVE_INDEX_KEY, JSON.stringify(index));
    return meta;
  } catch {
    return null;
  }
}

export function migrateGameState(state: GameState): GameState {
  const legacyNameMap: Record<string, string> = {
    Solarii: 'Fenicjanie',
    Sylvanii: 'Sumerowie',
    Ferran: 'Barbarzyńcy',
  };
  for (const f of Object.values(state.factions)) {
    if (f && legacyNameMap[f.name]) {
      f.name = legacyNameMap[f.name];
    }
    if (f) {
      if (f.activeResearch === undefined) f.activeResearch = null;
      if (!Array.isArray(f.researchQueue)) f.researchQueue = [];
      if (!f.researchProgress || typeof f.researchProgress !== 'object') f.researchProgress = {};
    }
  }
  const passable = (t: GameState['tiles'][string] | undefined) =>
    Boolean(t && t.terrain !== 'water' && t.terrain !== 'coast' && t.terrain !== 'mountain');

  for (const s of state.settlements ?? []) {
    if (!Array.isArray(s.productionQueue)) s.productionQueue = [];
    if (!Array.isArray(s.buildings)) s.buildings = [];

    const centerKey = `${s.q},${s.r}`;
    const cityTiles = (state.tileKeys ?? [])
      .map((k) => state.tiles[k])
      .filter((t) => t && t.settlementId === s.id && t.ownerId === s.ownerId && passable(t))
      .sort((a, b) => {
        if (a.key === centerKey) return -1;
        if (b.key === centerKey) return 1;
        const da = Math.abs(a.q - s.q) + Math.abs(a.q + a.r - s.q - s.r) + Math.abs(a.r - s.r);
        const db = Math.abs(b.q - s.q) + Math.abs(b.q + b.r - s.q - s.r) + Math.abs(b.r - s.r);
        return da - db;
      });

    const placed = new Set<BuildingId>();
    for (const t of cityTiles) {
      if (!Array.isArray(t.buildings)) continue;
      t.buildings = t.buildings.slice(0, MAX_HEX_BUILDINGS);
      for (const bId of t.buildings) placed.add(bId);
    }
    for (const bId of s.buildings) {
      if (placed.has(bId)) continue;
      const slot = cityTiles.find((t) => (t.buildings?.length ?? 0) < MAX_HEX_BUILDINGS);
      if (slot) {
        slot.buildings = [...(slot.buildings ?? []), bId];
        placed.add(bId);
      }
    }
    for (const bId of placed) {
      if (!s.buildings.includes(bId)) s.buildings.push(bId);
    }

    if (Array.isArray(s.workedTileKeys)) {
      const validNonCenter = new Set(
        (state.tileKeys ?? [])
          .map((k) => state.tiles[k])
          .filter((t) => t && t.settlementId === s.id && t.ownerId === s.ownerId && t.key !== centerKey)
          .map((t) => t.key)
      );
      const unique: string[] = [];
      for (const wk of s.workedTileKeys) {
        if (validNonCenter.has(wk) && !unique.includes(wk) && unique.length < s.pop) {
          unique.push(wk);
        }
      }
      s.workedTileKeys = unique;
    }
  }
  return state;
}

export function loadFromSlot(slotId: string): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_SLOT_PREFIX + slotId);
    if (!raw) return null;
    const record = JSON.parse(raw) as SaveRecord;
    if (!record?.state || !record.state.tiles || !record.state.factions?.player) return null;
    return migrateGameState(record.state);
  } catch {
    return null;
  }
}

export function deleteSaveSlot(slotId: string): void {
  try {
    localStorage.removeItem(SAVE_SLOT_PREFIX + slotId);
    const index = listSaveSlots();
    index[slotId] = null;
    localStorage.setItem(SAVE_INDEX_KEY, JSON.stringify(index));
  } catch {
    // ignore
  }
}

export function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = localStorage.getItem(HIGHSCORE_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw) as HighScoreEntry[];
    if (!Array.isArray(list)) return [];
    return list
      .filter((e) => e && typeof e.score === 'number')
      .sort((a, b) => b.score - a.score)
      .slice(0, 12);
  } catch {
    return [];
  }
}

export function addHighScore(entry: HighScoreEntry): HighScoreEntry[] {
  const existing = loadHighScores();
  const next = [...existing.filter((e) => e.id !== entry.id), entry]
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);
  try {
    localStorage.setItem(HIGHSCORE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}
