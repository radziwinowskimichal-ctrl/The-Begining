import type { BuildingId, EraId, ResourceType, SparkId, UnitType } from './types';

type Landscape = Exclude<ResourceType, 'relic'> | 'mountain' | 'hills' | 'pines' | 'oaks'
  | 'pine' | 'oak' | 'town' | 'polis' | 'farm' | 'lumber';

export type ArtId = `tech-${SparkId}` | `era-${EraId}` | `building-${BuildingId | 'camp' | 'village'}`
  | `unit-${UnitType}` | `figure-${UnitType}` | `tile-${Landscape}`;

export const eraArt: ArtId[] = ['tech-fire', 'tech-grain', 'tech-wheel', 'building-academy'];
export const settlementArt: ArtId[] = ['building-camp', 'building-village', 'tile-town', 'tile-polis'];

const images = import.meta.glob<string>('../assets/art/*.webp', { eager: true, import: 'default' });

export function artUrl(id: ArtId) {
  if (id === 'figure-wild_mammoth') id = 'tile-mammoth';
  if (id === 'unit-raider') id = 'figure-raider';
  return images[`../assets/art/${id}.webp`];
}

const sprites = new Map<ArtId, HTMLImageElement>();

/** Anchor the feet of every unit or building at (x, y), preserving the silhouette. */
export function drawSprite(
  ctx: CanvasRenderingContext2D, id: ArtId, x: number, y: number, width: number, height = width
) {
  let image = sprites.get(id);
  if (!image) {
    image = new Image();
    image.src = artUrl(id);
    sprites.set(id, image);
  }
  if (!image.naturalWidth) return;
  const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  ctx.drawImage(image, x - w / 2, y - h, w, h);
}