// Pictures are object paths. The starter's own photos ship in public/photos (every
// mode) as responsive WebP copies; pictures the owner adds live in the project's
// Storage bucket in production (items/…, site/…) and in this browser's storage in the demo.
import { runtime } from 'virtual:restaurant-engine/runtime';
import { siteImageSrcSet, type ImageValue } from '@profitstudio/restaurant-engine';
import type { DemoRuntime } from '@profitstudio/restaurant-engine/demo';
import type { ProductionRuntime } from '@profitstudio/restaurant-engine/production';
import ownWidths from '../photo-widths.json';
import ownAvif from '../photo-avif.json';

const base = import.meta.env.BASE_URL;
const stored = (path: string) => (__RESTAURANT_MODE__ === 'production'
  ? (runtime as ProductionRuntime).mediaUrl(path)
  : /^(items|site)\//.test(path) ? (runtime as DemoRuntime).media.url(path) ?? '' : null);

export const imageUrl = (path: string | null | undefined) => (path ? stored(path) ?? `${base}${path.replace(/^\/+/, '')}` : null);

/** The widths each of the starter's own photos was processed to (scripts/process-photos.mjs writes this file). */
const OWN = ownWidths as Record<string, number[]>;
/** The own photos that also have AVIF copies at those widths (the same script writes this list). */
const AVIF = new Set(ownAvif as string[]);

/** src + srcset for any picture: the engine's sizes for uploads, the starter's own for its photos
 *  (and, for those processed with AVIF copies, an AVIF srcset to offer first through <picture>). */
export function picture(image: { path: string; w?: number } | null | undefined): { src: string; srcSet?: string; avifSrcSet?: string } | null {
  if (!image) return null;
  const src = imageUrl(image.path) ?? '';
  const key = image.path.replace(/^\/+/, '');
  const own = OWN[key];
  if (own) {
    const widths = own.filter((w) => !image.w || w <= image.w);
    const set = (ext: string) => widths.map((w) => `${imageUrl(image.path.replace(/\.(jpg|png)$/, `.${w}w.${ext}`))} ${w}w`).join(', ') || undefined;
    return { src, srcSet: set('webp'), avifSrcSet: AVIF.has(key) ? set('avif') : undefined };
  }
  const srcSet = 'alt' in image ? siteImageSrcSet(image as ImageValue, (p) => imageUrl(p) ?? '') : undefined;
  return { src, srcSet };
}

/** A menu item's picture path, when the owner gave it one. */
export const itemImage = (item: object) => (item as { image?: string | null }).image ?? null;

/** True for a picture that ships with the starter (public/photos). All of them are AI illustrations
 *  (see photos.provenance.json), so a site that still shows one says so in its footer. */
export const isBundledPicture = (path: string | null | undefined) => !!path && /^\/?photos\//.test(path);
