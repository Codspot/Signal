import type { ImageSourcePropType } from 'react-native';

/**
 * Maps a case's logical asset path (e.g. "scenes/couple_beach.png") to a bundled
 * image. Metro needs static require() calls, so generated Higgsfield assets get
 * added here by hand once they're dropped into assets/generated/.
 *
 * Until an asset exists, getAsset() returns null and components fall back to a
 * stylized placeholder — so the app always builds, with or without real art.
 */
const ASSETS: Record<string, ImageSourcePropType> = {
  'characters/sarah_mehta.png': require('../../assets/generated/opt/sarah_mehta.jpg'),
  'characters/mark_harrison.png': require('../../assets/generated/opt/mark_harrison.jpg'),
  'characters/priya_mehta.png': require('../../assets/generated/opt/priya_mehta.jpg'),
  'evidence/photo_three_people.png': require('../../assets/generated/opt/photo_three_people.jpg'),
  'evidence/cctv_industrial.png': require('../../assets/generated/opt/cctv_industrial.jpg'),
  'scenes/couple_beach.png': require('../../assets/generated/opt/couple_beach.jpg'),
  'cover/the_quiet_house': require('../../assets/generated/opt/cover_quiet_house.jpg'),
  'cover/the_last_message': require('../../assets/generated/opt/cover_last_message.jpg'),

  // ── LAST ORDERS (test case) — keys match the bare filenames in
  // cases/last_orders/case.json. Remove with the bundled test case. ──
  'victim_rehan.jpg': require('../../cases/last_orders/assets/victim_rehan.jpg'),
  'suspect_karan.jpg': require('../../cases/last_orders/assets/suspect_karan.jpg'),
  'suspect_meera.jpg': require('../../cases/last_orders/assets/suspect_meera.jpg'),
  'wallpaper.jpg': require('../../cases/last_orders/assets/wallpaper.jpg'),
  'cover.jpg': require('../../cases/last_orders/assets/cover.jpg'),
  'evidence_bar_1255.jpg': require('../../cases/last_orders/assets/evidence_bar_1255.jpg'),
  'cctv_rear_entrance.jpg': require('../../cases/last_orders/assets/cctv_rear_entrance.jpg'),
  'photo_opening_night.jpg': require('../../cases/last_orders/assets/photo_opening_night.jpg'),
  'photo_new_cocktail.jpg': require('../../cases/last_orders/assets/photo_new_cocktail.jpg'),
  'photo_cellar_stock.jpg': require('../../cases/last_orders/assets/photo_cellar_stock.jpg'),
};

export function getAsset(path?: string): ImageSourcePropType | null {
  if (!path) return null;
  // Backend cases may reference remote image URLs directly.
  if (path.startsWith('http://') || path.startsWith('https://')) return { uri: path };
  return ASSETS[path] ?? null;
}

export function hasAsset(path?: string): boolean {
  return !!path && path in ASSETS;
}
