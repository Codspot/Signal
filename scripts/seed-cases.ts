// @ts-nocheck
/**
 * Seed the bundled cases into Supabase `public.cases` (published).
 * Run once after creating the project + running supabase/schema.sql:
 *
 *   SUPABASE_URL=https://xxxx.supabase.co \
 *   SUPABASE_SERVICE_KEY=<service_role secret> \
 *   npx tsx scripts/seed-cases.ts
 *
 * The service_role key is from Dashboard → Project Settings → API. It is a
 * server-side secret — never put it in the app or commit it.
 */
import { BUNDLED_CASES } from '../src/data/cases';

(async () => {
  const URL = process.env.SUPABASE_URL;
  const KEY = process.env.SUPABASE_SERVICE_KEY;
  if (!URL || !KEY) {
    console.error('Set SUPABASE_URL and SUPABASE_SERVICE_KEY env vars.');
    process.exit(1);
  }

  const rows = BUNDLED_CASES.map((c, i) => ({
    id: c.id,
    slug: c.id,
    data: c,
    is_daily: !!c.dailyCase,
    published: true,
    release_date: c.releaseDate ?? null,
    sort: i,
  }));

  const res = await fetch(`${URL}/rest/v1/cases`, {
    method: 'POST',
    headers: {
      apikey: KEY,
      Authorization: `Bearer ${KEY}`,
      'Content-Type': 'application/json',
      Prefer: 'resolution=merge-duplicates,return=minimal',
    },
    body: JSON.stringify(rows),
  });

  console.log(`HTTP ${res.status}`);
  if (!res.ok) console.error(await res.text());
  else console.log(`✓ Upserted ${rows.length} cases.`);
})();
