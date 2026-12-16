import type { ArtId } from '../art';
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
} from '../types';

export type EncyclopediaCategory =
  | 'eras'
  | 'technologies'
  | 'units'
  | 'buildings'
  | 'world'
  | 'tribes';

export type EncyclopediaWorldKind = 'terrain' | 'resource' | 'improvement';

export type EncyclopediaRef =
  | { category: 'eras'; id: EraId }
  | { category: 'technologies'; id: SparkId }
  | { category: 'units'; id: UnitType }
  | { category: 'buildings'; id: BuildingId }
  | { category: 'world'; kind: 'terrain'; id: TerrainType }
  | { category: 'world'; kind: 'resource'; id: ResourceType }
  | { category: 'world'; kind: 'improvement'; id: ImprovementType }
  | { category: 'tribes'; id: TribePresetId };

export interface EncyclopediaLocaleArticle {
  dating: string;
  discipline: string;
  lead: string;
  paragraphs: string[];
  scientificFacts: string[];
  figureCaption: string;
}

export interface EncyclopediaRecordBlueprint {
  entryId: string;
  category: EncyclopediaCategory;
  worldKind?: EncyclopediaWorldKind;
  era?: EraId;
  art: ArtId;
  secondaryArt?: ArtId;
  relatedIds: string[];
  pl: EncyclopediaLocaleArticle;
  en: EncyclopediaLocaleArticle;
  de: EncyclopediaLocaleArticle;
}

export interface EncyclopediaStatRow {
  label: string;
  value: string;
}

export interface EncyclopediaEntry {
  entryId: string;
  category: EncyclopediaCategory;
  worldKind?: EncyclopediaWorldKind;
  era?: EraId;
  title: string;
  subtitle: string;
  categoryLabel: string;
  dating: string;
  discipline: string;
  art: ArtId;
  secondaryArt?: ArtId;
  figureCaption: string;
  lead: string;
  paragraphs: string[];
  scientificFacts: string[];
  mechanics: EncyclopediaStatRow[];
  synergies: string[];
  gameStatus?: string;
  relatedIds: string[];
}

export interface EncyclopediaIndexItem {
  entryId: string;
  category: EncyclopediaCategory;
  worldKind?: EncyclopediaWorldKind;
  era?: EraId;
  title: string;
  kicker: string;
  art: ArtId;
  searchBlob: string;
}

export function makeEntryId(ref: EncyclopediaRef): string {
  switch (ref.category) {
    case 'eras':
      return `era:${ref.id}`;
    case 'technologies':
      return `tech:${ref.id}`;
    case 'units':
      return `unit:${ref.id}`;
    case 'buildings':
      return `building:${ref.id}`;
    case 'world':
      return `${ref.kind}:${ref.id}`;
    case 'tribes':
      return `tribe:${ref.id}`;
  }
}

export type EncyclopediaResolverInput = {
  state?: GameState | null;
  lang: Language;
};
