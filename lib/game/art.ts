import type { BuildingId, EraId, ResourceType, SparkId, UnitType } from './types';

type Landscape =
  | Exclude<ResourceType, 'relic'>
  | 'mountain'
  | 'hills'
  | 'pines'
  | 'oaks'
  | 'pine'
  | 'oak'
  | 'town'
  | 'polis'
  | 'farm'
  | 'lumber';

export type ArtId =
  | `tech-${SparkId}`
  | `era-${EraId}`
  | `building-${BuildingId | 'camp' | 'village'}`
  | `unit-${UnitType}`
  | `figure-${UnitType}`
  | `tile-${Landscape}`;

export const eraArt: ArtId[] = ['tech-fire', 'tech-grain', 'tech-wheel', 'building-academy'];
export const settlementArt: ArtId[] = ['building-camp', 'building-village', 'tile-town', 'tile-polis'];

const ART_URLS: Record<string, string> = {
  'building-academy': '/assets/aistudio/building-academy_5e30de67.webp',
  'building-agora': '/assets/aistudio/building-agora_15674a80.webp',
  'building-aqueduct': '/assets/aistudio/building-aqueduct_d6e9e693.webp',
  'building-basket_store': '/assets/aistudio/building-basket_store.webp',
  'building-camp': '/assets/aistudio/building-camp_9c652e7c.webp',
  'building-canal': '/assets/aistudio/building-canal.webp',
  'building-carpenter': '/assets/aistudio/building-carpenter.webp',
  'building-drying_rack': '/assets/aistudio/building-drying_rack_8fe66a3b.webp',
  'building-fire_pit': '/assets/aistudio/building-fire_pit.webp',
  'building-flint_knapper': '/assets/aistudio/building-flint_knapper.webp',
  'building-foundry': '/assets/aistudio/building-foundry_94f189c3.webp',
  'building-granary': '/assets/aistudio/building-granary_dcc73dba.webp',
  'building-kiln': '/assets/aistudio/building-kiln.webp',
  'building-kraal': '/assets/aistudio/building-kraal.webp',
  'building-megalith': '/assets/aistudio/building-megalith_39696537.webp',
  'building-palisade': '/assets/aistudio/building-palisade_4ddc9a7f.webp',
  'building-ramparts': '/assets/aistudio/building-ramparts_09f11a0f.webp',
  'building-smoke_lodge': '/assets/aistudio/building-smoke_lodge.webp',
  'building-tablet_house': '/assets/aistudio/building-tablet_house_4d7db033.webp',
  'building-totem': '/assets/aistudio/building-totem_eb36ba2a.webp',
  'building-village': '/assets/aistudio/building-village_b4240b78.webp',
  'building-wonder_citadel': '/assets/aistudio/building-wonder_citadel_46a95648.webp',
  'building-wonder_forum': '/assets/aistudio/building-wonder_forum_905ebded.webp',
  'building-wonder_library': '/assets/aistudio/building-wonder_library_819003d8.webp',
  'era-0': '/assets/aistudio/era-0_8533c3ff.webp',
  'era-1': '/assets/aistudio/era-1_5e861ee1.webp',
  'era-2': '/assets/aistudio/era-2_cd5ecd29.webp',
  'era-3': '/assets/aistudio/era-3_9885bf71.webp',
  'figure-archer': '/assets/aistudio/figure-archer_1912eca1.webp',
  'figure-artisan': '/assets/aistudio/figure-artisan_e7f072b5.webp',
  'figure-caravan': '/assets/aistudio/figure-caravan_33a9f04e.webp',
  'figure-catapult': '/assets/aistudio/figure-catapult_7fba641c.webp',
  'figure-forager': '/assets/aistudio/figure-forager_ddaaa55b.webp',
  'figure-hunter': '/assets/aistudio/figure-hunter_c042c560.webp',
  'figure-legionary': '/assets/aistudio/figure-legionary_fef75bc7.webp',
  'figure-migrant': '/assets/aistudio/figure-migrant_fab8ae06.webp',
  'figure-pioneer': '/assets/aistudio/figure-pioneer_84e392b4.webp',
  'figure-raider': '/assets/aistudio/figure-raider_bfbdf318.webp',
  'figure-spearman': '/assets/aistudio/figure-spearman_1caaa377.webp',
  'figure-wolf': '/assets/aistudio/figure-wolf_8b43f436.webp',
  'tech-agronomy': '/assets/aistudio/tech-agronomy.svg',
  'tech-architecture': '/assets/aistudio/tech-architecture_da7abeff.webp',
  'tech-basketry': '/assets/aistudio/tech-basketry_e46f375d.webp',
  'tech-bow': '/assets/aistudio/tech-bow.jpg',
  'tech-bronze_work': '/assets/aistudio/tech-bronze_work_39470e1c.webp',
  'tech-calendar': '/assets/aistudio/tech-calendar_d67fdcd2.webp',
  'tech-carpentry': '/assets/aistudio/tech-carpentry_0cfebab6.webp',
  'tech-coinage': '/assets/aistudio/tech-coinage_020dcfa7.webp',
  'tech-diplomacy_lore': '/assets/aistudio/tech-diplomacy_lore.svg',
  'tech-fermentation': '/assets/aistudio/tech-fermentation.svg',
  'tech-fire': '/assets/aistudio/tech-fire_160741fa.webp',
  'tech-flint': '/assets/aistudio/tech-flint_d5e1258d.webp',
  'tech-grain': '/assets/aistudio/tech-grain_f64cabdc.webp',
  'tech-guilds': '/assets/aistudio/tech-guilds.jpg',
  'tech-herbalism': '/assets/aistudio/tech-herbalism.svg',
  'tech-hideworking': '/assets/aistudio/tech-hideworking_6beb4875.webp',
  'tech-husbandry': '/assets/aistudio/tech-husbandry_9c28389e.webp',
  'tech-iron_craft': '/assets/aistudio/tech-iron_craft_a1c6771b.webp',
  'tech-irrigation': '/assets/aistudio/tech-irrigation_c75f6117.webp',
  'tech-kiln_glaze': '/assets/aistudio/tech-kiln_glaze.svg',
  'tech-law_codes': '/assets/aistudio/tech-law_codes.svg',
  'tech-leather_armor': '/assets/aistudio/tech-leather_armor.svg',
  'tech-masonry': '/assets/aistudio/tech-masonry_b5301f84.webp',
  'tech-mathematics': '/assets/aistudio/tech-mathematics.jpg',
  'tech-megaliths': '/assets/aistudio/tech-megaliths_ecd888d6.webp',
  'tech-oral_tradition': '/assets/aistudio/tech-oral_tradition.jpg',
  'tech-philosophy': '/assets/aistudio/tech-philosophy_be4a4ea2.webp',
  'tech-pottery': '/assets/aistudio/tech-pottery_dd6327e9.webp',
  'tech-sailing': '/assets/aistudio/tech-sailing_c10d70d4.webp',
  'tech-star_lore': '/assets/aistudio/tech-star_lore.svg',
  'tech-swordsmithing': '/assets/aistudio/tech-swordsmithing.jpg',
  'tech-tactics': '/assets/aistudio/tech-tactics.jpg',
  'tech-theatre': '/assets/aistudio/tech-theatre_e3a1491c.webp',
  'tech-tracking': '/assets/aistudio/tech-tracking_880925be.webp',
  'tech-watermill': '/assets/aistudio/tech-watermill_e536a987.webp',
  'tech-weights': '/assets/aistudio/tech-weights_ca343890.webp',
  'tech-wheel': '/assets/aistudio/tech-wheel_e17a94f3.webp',
  'tech-writing': '/assets/aistudio/tech-writing_4c32769f.webp',
  'tile-berries': '/assets/aistudio/tile-berries_e246cbaf.webp',
  'tile-cattle': '/assets/aistudio/tile-cattle_27adf3b6.webp',
  'tile-copper': '/assets/aistudio/tile-copper_28380004.webp',
  'tile-farm': '/assets/aistudio/tile-farm_e340e12d.webp',
  'tile-hills': '/assets/aistudio/tile-hills_83db51be.webp',
  'tile-lumber': '/assets/aistudio/tile-lumber_86bda58f.webp',
  'tile-mammoth': '/assets/aistudio/tile-mammoth_13292ba4.webp',
  'tile-mountain': '/assets/aistudio/tile-mountain_ccbb05ce.webp',
  'tile-oak': '/assets/aistudio/tile-oak_657cf649.webp',
  'tile-oaks': '/assets/aistudio/tile-oaks_d78ff249.webp',
  'tile-pine': '/assets/aistudio/tile-pine_cfc953fb.webp',
  'tile-pines': '/assets/aistudio/tile-pines_84e49b0e.webp',
  'tile-polis': '/assets/aistudio/tile-polis_a0d90fe3.webp',
  'tile-stone': '/assets/aistudio/tile-stone_ea034ce1.webp',
  'tile-town': '/assets/aistudio/tile-town_95f2bc52.webp',
  'tile-wheat': '/assets/aistudio/tile-wheat_7eec7938.webp',
  'unit-archer': '/assets/aistudio/unit-archer_8fe897e8.webp',
  'unit-artisan': '/assets/aistudio/unit-artisan_2a004c80.webp',
  'unit-caravan': '/assets/aistudio/unit-caravan_99de6523.webp',
  'unit-catapult': '/assets/aistudio/unit-catapult_7188684e.webp',
  'unit-forager': '/assets/aistudio/unit-forager_694324b5.webp',
  'unit-hunter': '/assets/aistudio/unit-hunter_5e4054d2.webp',
  'unit-legionary': '/assets/aistudio/unit-legionary_68281c1f.webp',
  'unit-migrant': '/assets/aistudio/unit-migrant_e6674bab.webp',
  'unit-pioneer': '/assets/aistudio/unit-pioneer_6700429a.webp',
  'unit-spearman': '/assets/aistudio/unit-spearman_95c71203.webp',
  'unit-wild_mammoth': '/assets/aistudio/unit-wild_mammoth_f8526a60.webp',
  'unit-wolf': '/assets/aistudio/unit-wolf_669491ef.webp',
};

export function artUrl(id: ArtId): string {
  if (id === 'figure-wild_mammoth') id = 'tile-mammoth';
  if (id === 'unit-raider') id = 'figure-raider';
  return ART_URLS[id] ?? '/assets/aistudio/tech-fire_160741fa.webp';
}

const sprites = new Map<ArtId, HTMLImageElement>();
const artLoadListeners = new Set<() => void>();

export function subscribeArtLoad(cb: () => void): () => void {
  artLoadListeners.add(cb);
  return () => {
    artLoadListeners.delete(cb);
  };
}

function notifyArtLoaded(): void {
  for (const cb of artLoadListeners) {
    try {
      cb();
    } catch {
      // ignore listener errors
    }
  }
}

/** Anchor the feet of every unit or building at (x, y), preserving the silhouette. */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  id: ArtId,
  x: number,
  y: number,
  width: number,
  height = width
) {
  if (typeof Image === 'undefined') return;
  let image = sprites.get(id);
  if (!image) {
    image = new Image();
    image.addEventListener('load', notifyArtLoaded);
    image.addEventListener('error', notifyArtLoaded);
    image.src = artUrl(id);
    sprites.set(id, image);
  }
  if (!image.naturalWidth) return;
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  ctx.drawImage(image, x - w / 2, y - h, w, h);
}
