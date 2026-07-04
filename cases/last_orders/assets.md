# LAST ORDERS — Asset Manifest

Case id: `case_last_orders`. Every asset referenced in `case.json` is listed here.

**Global style guide:** noir, desaturated, high-contrast, film-grain, muted palette
with a single warm accent (bar neon / sodium streetlight). Portraits read like
evidence/ID photos. CCTV = grainy B/W with a timestamp overlay. Keep the three
faces visually distinct.

**Setting:** *Meridian*, a Bandra (Mumbai) gastro-bar. Present-day, late night.

| name | type | aspect | prompt |
|------|------|--------|--------|
| `victim_rehan.jpg` | portrait | 3:4 | Noir desaturated ID-style portrait of Rehan Dsouza, a 38-year-old Indian man, bar owner — open-collar linen shirt, easy confident charm with tired eyes, faint stubble, warm bar-light from one side, hard shadow on the other, film grain. |
| `suspect_karan.jpg` | portrait | 3:4 | Noir desaturated ID-style portrait of Karan Shetty, a 40-year-old Indian man, business partner — expensive dark shirt, gold watch, a practised warm smile that doesn't reach the eyes, composed and controlled, hard side light, dark background, film grain. |
| `suspect_meera.jpg` | portrait | 3:4 | Noir desaturated ID-style portrait of Meera Fernandes, a 34-year-old Indian woman, head chef — chef's whites collar, hair tied back, proud defiant jaw, still angry, a small burn scar on the forearm, flat kitchen strip-light, film grain. |
| `wallpaper.jpg` | phone wallpaper | 9:16 | Vertical phone-wallpaper snapshot: the warm neon 'MERIDIAN' bar sign glowing over a dim wooden bar counter at night, a couple of empty stools, slightly grainy candid phone photo, cosy but lonely. |
| `evidence_bar_1255.jpg` | evidence photo | 4:3 | A candid phone photo taken inside a closed bar at night — chairs up on tables, one warm light over the counter, a half-finished drink, a man's reflection faint in the back mirror, timestamp feel, grainy and real. |
| `cctv_rear_entrance.jpg` | cctv still | 16:9 | Grainy black-and-white CCTV still with a timestamp overlay (SUN 01:03), a bar's narrow rear service door in a wet back-alley at night, a man in a dark jacket unlocking and stepping inside, low-resolution surveillance look, sodium-light glare. |
| `cover.jpg` | cover | 16:9 | Noir case-file cover art: a dim empty gastro-bar after hours, one warm light over the counter, an overturned bar stool at the top of a dark cellar stairwell, deep shadows, single warm accent, cinematic and ominous. |

## Decoy photos (NO clue — misdirection)

These sit in the Photos app with the real evidence photo so the clue isn't a
giveaway. The player must look, and can waste a red-herring citation on them.
They carry no `clueId` in `case.json`.

| name | type | aspect | prompt |
|------|------|--------|--------|
| `photo_opening_night.jpg` | decoy photo | 4:3 | Warm candid phone photo from the bar's opening night — Rehan, Karan and Meera laughing and toasting behind a new counter under string lights, genuinely happy, grainy, nostalgic. (Emotional misdirection: they *were* close.) |
| `photo_new_cocktail.jpg` | decoy photo | 4:3 | Phone photo of a craft cocktail with a smoking garnish on a dark bar counter, blurred chalkboard menu behind, moody warm light, foodie snapshot. |
| `photo_cellar_stock.jpg` | decoy photo | 4:3 | Phone photo down the rows of a dim wine-and-liquor cellar storeroom, shelves of bottles and crates, one bare bulb, ordinary but faintly ominous. (Near the death scene — tempting, but nothing.) |

## Optional video (CCTV as motion, per the CLI's video model)
The CCTV screen supports a video `file`. To ship the rear-door clip as motion
instead of a still, generate this and use its URL for `cctv.footage[0].file`:

| name | type | aspect | duration | prompt |
|------|------|--------|----------|--------|
| `cctv_rear_entrance.mp4` | cctv video | 16:9 | 5s | Grainy black-and-white CCTV footage, static ceiling camera, timestamp overlay (SUN 01:03), a bar's rear service door in a wet night alley; a man in a dark jacket walks up, unlocks the door and steps inside; low-resolution surveillance noise and flicker. |

## Pipeline (per CASE_AUTHORING.md §8)
1. Generate every asset above in the noir style (Higgsfield: portraits →
   `nano_banana_2`, scenes/evidence/CCTV → `gpt_image_2`, video → the CLI's
   video model).
2. Upload to Supabase Storage: `case-assets/case_last_orders/<name>` (public bucket).
3. In `case.json`, replace each bare asset name with its public URL:
   `https://<project>.supabase.co/storage/v1/object/public/case-assets/case_last_orders/<name>`
4. Upsert the row into the `cases` table: `id='case_last_orders'`, `data=<the JSON>`,
   `published=true`, `sort=1` (and `is_daily=false`).
