#!/usr/bin/env bash
#
# LAST ORDERS — per-case Higgsfield generation.
# Generates the 10 images (+ 1 optional CCTV video) for case_last_orders into
# cases/last_orders/assets/ with the exact names case.json expects.
#
# Prereqs:
#   higgsfield auth login   &&   higgsfield workspace set <id>
#
# Model:  nano_banana_2_lite (1 credit, 1k).  Portraits + scenes + CCTV.
#
# CLUE RULE: the two evidence images carry their clue *in the picture itself*,
# with NO text, NO markers, NO highlight — the player must notice it:
#   • evidence_bar_1255 : the owner ALIVE and ALONE in the closed bar
#                         (the app shows "12:55 AM" — proof he outlived the alibi)
#   • cctv_rear_entrance: the SAME man as suspect_karan entering the rear door
#                         (the app shows "1:03 AM" — proof Karan came back)
# No image contains text — timestamps/dates are drawn by the app UI, not baked in.
#
# CHARACTER CONSISTENCY: portraits generate first; the CCTV row passes
# suspect_karan.jpg back in as a face reference (--image) so the man on camera
# IS Karan. For a tighter match, train a Soul ID from his portrait first.
#
# Usage:
#   bash cases/last_orders/generate.sh                 # all 10 images
#   bash cases/last_orders/generate.sh suspect_karan   # just one
#   bash cases/last_orders/generate.sh --video         # the optional CCTV clip
#
set -uo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="$ROOT/assets"
mkdir -p "$OUT"

MODEL="nano_banana_2_lite"
RES="1k"
STYLE="noir, desaturated, high-contrast, film grain, muted palette with a single warm accent"
NOTEXT="No text, no letters, no labels, no captions, no numbers, no watermark, no borders."

# name | aspect | outfile | prompt
read -r -d '' ASSETS <<EOF || true
victim_rehan|3:4|victim_rehan.jpg|$STYLE. Head-and-shoulders portrait photograph of a 38 year old Indian man, bar owner, open-collar linen shirt, easy confident charm but tired eyes, faint stubble, warm light from one side with a hard shadow, looking at the camera. $NOTEXT
suspect_karan|3:4|suspect_karan.jpg|$STYLE. Head-and-shoulders portrait photograph of a 40 year old Indian man, expensive dark shirt and a gold wristwatch, a practised warm smile that does not reach the eyes, composed and controlled, hard side light, dark background, looking at the camera. $NOTEXT
suspect_meera|3:4|suspect_meera.jpg|$STYLE. Head-and-shoulders portrait photograph of a 34 year old Indian woman, chef's whites with the collar up, hair tied back, a proud defiant expression, flat kitchen strip-lighting, looking at the camera. $NOTEXT
wallpaper|9:16|wallpaper.jpg|$STYLE. Vertical phone wallpaper snapshot: warm neon glow over a dim wooden bar counter at night, a couple of empty stools, slightly grainy candid phone photo, cosy but lonely. $NOTEXT
evidence_bar_1255|4:3|evidence_bar_1255.jpg|$STYLE. A candid, slightly crooked phone photo taken inside a CLOSED bar late at night: chairs stacked upside-down on the tables, one warm light over the counter, a half-finished glass of whisky, and a lone middle-aged Indian man clearly ALIVE, standing at the bar mid-motion, the room completely empty except for him. Natural and grainy, like a real photo someone snapped. $NOTEXT
cctv_rear_entrance|16:9|cctv_rear_entrance.jpg|Grainy black-and-white CCTV security photo, static high angle looking down at a bar's narrow rear service door in a wet back-alley at night. The SAME man as the reference photo — a 40 year old Indian man in a dark shirt — is unlocking the door and stepping inside, his face just catching the light so he is recognisable. Low-resolution surveillance look, heavy sensor noise, sodium-light glare. $NOTEXT
cover|16:9|cover.jpg|$STYLE. Noir case-file cover art: a dim empty gastro-bar after hours, one warm light over the counter, an overturned bar stool at the top of a dark cellar stairwell, deep shadows, cinematic and ominous. $NOTEXT
photo_opening_night|4:3|photo_opening_night.jpg|A warm candid phone photo from a bar's opening night: three friends — two Indian men and an Indian woman — laughing and toasting behind a brand-new bar counter under string lights, genuinely happy, slightly grainy, nostalgic. $NOTEXT
photo_new_cocktail|4:3|photo_new_cocktail.jpg|A phone photo of a fancy craft cocktail with a smoking garnish on a dark bar counter, moody warm bar lighting, shallow depth of field, foodie snapshot. $NOTEXT
photo_cellar_stock|4:3|photo_cellar_stock.jpg|A phone photo looking down the rows of a dim wine-and-liquor cellar storeroom, wooden shelves of bottles and crates lit by one bare bulb, ordinary but faintly ominous. $NOTEXT
EOF

# Face references for identity consistency: any image where a character REappears
# passes that character's portrait back in (--image), so it's the same person.
# The three portraits are generated first and are the canonical faces.
declare -A REF=(
  [cctv_rear_entrance]="$OUT/suspect_karan.jpg"
  [evidence_bar_1255]="$OUT/victim_rehan.jpg"
  [photo_opening_night]="$OUT/victim_rehan.jpg $OUT/suspect_karan.jpg $OUT/suspect_meera.jpg"
)

generate_one () {
  local name="$1" aspect="$2" outfile="$3" prompt="$4"
  echo "▸ $outfile  ($MODEL $aspect $RES)"
  local ref_arg=()
  if [[ -n "${REF[$name]:-}" ]]; then
    for f in ${REF[$name]}; do
      [[ -f "$f" ]] && { ref_arg+=(--image "$f"); echo "  ↳ ref: ${f##*/}"; }
    done
  fi
  local result url
  result="$(higgsfield generate create "$MODEL" \
    --prompt "$prompt" --aspect_ratio "$aspect" --resolution "$RES" \
    "${ref_arg[@]}" --wait 2>&1)" || { echo "  ✗ failed:"; echo "$result" | sed 's/^/    /'; return 1; }
  url="$(echo "$result" | grep -oE 'https://[^ "]+' | head -1)"
  [[ -z "$url" ]] && { echo "  ✗ no result URL:"; echo "$result" | sed 's/^/    /'; return 1; }
  curl -fsSL "$url" -o "$OUT/$outfile" && echo "  ✓ saved $outfile" || { echo "  ✗ download failed"; return 1; }
}

# optional: the CCTV as a 5s clip (no baked text — the app shows the timestamp)
generate_video () {
  echo "▸ cctv_rear_entrance.mp4 (video · seedance_2_0)"
  local start=()
  [[ -f "$OUT/cctv_rear_entrance.jpg" ]] && start=(--start-image "$OUT/cctv_rear_entrance.jpg")
  local result url
  result="$(higgsfield generate create seedance_2_0 \
    --prompt "Grainy black-and-white CCTV footage, static ceiling camera on a bar's rear service door in a wet night alley; a man in a dark shirt walks up, unlocks the door and steps inside; low-resolution surveillance noise and flicker, no text overlay" \
    --aspect_ratio 16:9 --duration 5 "${start[@]}" --wait 2>&1)" || { echo "$result" | sed 's/^/    /'; return 1; }
  url="$(echo "$result" | grep -oE 'https://[^ "]+' | head -1)"
  [[ -n "$url" ]] && curl -fsSL "$url" -o "$OUT/cctv_rear_entrance.mp4" && echo "  ✓ saved cctv_rear_entrance.mp4"
}

FILTER="${1:-}"
if [[ "$FILTER" == "--video" ]]; then generate_video; exit $?; fi

fail=0
while IFS='|' read -r name aspect outfile prompt; do
  [[ -z "${name:-}" ]] && continue
  [[ -n "$FILTER" && "$FILTER" != "$name" ]] && continue
  generate_one "$name" "$aspect" "$outfile" "$prompt" || fail=$((fail+1))
done <<< "$ASSETS"

echo; echo "Done ($fail failure(s)). Files in $OUT — upload to Supabase Storage case-assets/case_last_orders/."
