/**
 * Publish the bundled cases to the SIGNAL backend.
 *
 * Run once the backend is up (see backend/README.md):
 *
 *   API_URL=http://localhost:4100 \
 *   ADMIN_KEY=<the backend's ADMIN_KEY> \
 *   npx tsx scripts/seed-cases.ts
 *
 * Idempotent: re-running updates each case in place.
 */
import { BUNDLED_CASES } from '../src/data/cases';

async function main() {
  const API = (process.env.API_URL ?? 'http://localhost:4100').replace(/\/$/, '');
  const KEY = process.env.ADMIN_KEY;
  if (!KEY) {
    console.error('Set ADMIN_KEY (it must match the backend\'s ADMIN_KEY).');
    process.exit(1);
  }

  let failed = 0;
  for (const [i, c] of BUNDLED_CASES.entries()) {
    const res = await fetch(`${API}/api/cases`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-admin-key': KEY },
      body: JSON.stringify({
        id: c.id,
        data: c,
        is_daily: c.dailyCase,
        published: true,
        release_date: c.releaseDate || undefined,
        sort: i,
      }),
    });
    if (res.ok) {
      console.log(`  ✓ ${c.id} — ${c.title}`);
    } else {
      failed++;
      console.error(`  ✗ ${c.id} → ${res.status} ${(await res.text()).slice(0, 200)}`);
    }
  }

  console.log(`\n${BUNDLED_CASES.length - failed}/${BUNDLED_CASES.length} case(s) published to ${API}`);
  if (failed) process.exit(1);
}

void main();
