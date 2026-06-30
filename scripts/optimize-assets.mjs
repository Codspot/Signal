// Downscale + compress the raw Higgsfield 2k PNGs into app-sized JPGs.
// Run: node scripts/optimize-assets.mjs
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import path from 'node:path';

const SRC = 'assets/generated';
const OUT = 'assets/generated/opt';
mkdirSync(OUT, { recursive: true });

// file | target width (height auto, preserves aspect)
const JOBS = [
  ['sarah_mehta.png', 720],
  ['mark_harrison.png', 720],
  ['priya_mehta.png', 720],
  ['photo_three_people.png', 1080],
  ['cctv_industrial.png', 1280],
  ['couple_beach.png', 900], // optional — skipped if missing
];

for (const [file, width] of JOBS) {
  const inPath = path.join(SRC, file);
  const outPath = path.join(OUT, file.replace(/\.png$/, '.jpg'));
  try {
    const info = await sharp(inPath)
      .resize({ width, withoutEnlargement: true })
      .jpeg({ quality: 82, mozjpeg: true })
      .toFile(outPath);
    console.log(`✓ ${outPath}  ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)}KB`);
  } catch (e) {
    console.log(`– skip ${file} (${e.message.split('\n')[0]})`);
  }
}
