#!/usr/bin/env bash
#
# SIGNAL — Higgsfield asset generation.
# Generates image assets for the current cases and downloads them into
# assets/generated/ with the filenames the app's asset registry expects.
#
# Prereqs:
#   1. higgsfield CLI installed  (npm i -g @higgsfield/cli)
#   2. logged in                 (hf auth login)   <- session must be valid
#
# Models: portraits → nano_banana_2 (character/reference), scenes/evidence →
# gpt_image_2 (high-fidelity photoreal). resolution enum is 1k/2k/4k.
#
# Usage:
#   bash higgsfield/generate.sh            # generate everything
#   bash higgsfield/generate.sh sarah_mehta  # one item by name
#
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/assets/generated"
mkdir -p "$OUT"

# name | model | aspect_ratio | resolution | output_file | prompt
read -r -d '' ASSETS <<'EOF' || true
couple_beach|gpt_image_2|9:16|2k|couple_beach.png|A candid beach-holiday photo of a happy young couple smiling, warm golden-hour light, slightly grainy phone-camera snapshot, natural and realistic, vertical phone wallpaper
photo_three_people|gpt_image_2|4:3|2k|photo_three_people.png|A candid snapshot of three people standing outside a glass office building at dusk, one man and two women, subtly tense body language, natural phone-camera photo, realistic
sarah_mehta|nano_banana_2|3:4|2k|sarah_mehta.png|Photorealistic portrait of a 28 year old Indian woman, architect, soft friendly smile, office worker, last-known-photo style, slightly overexposed candid feel, plain neutral background
mark_harrison|nano_banana_2|3:4|2k|mark_harrison.png|Photorealistic portrait of a 35 year old man, business casual shirt, nervous tense expression with a faint sweat sheen, hard interrogation-room lighting, dark background, cinematic
priya_mehta|nano_banana_2|3:4|2k|priya_mehta.png|Photorealistic portrait of a 32 year old Indian woman, worried concerned expression, plain everyday clothes, soft indoor lighting, neutral background, cinematic
cctv_industrial|gpt_image_2|16:9|2k|cctv_industrial.png|A grainy black and white CCTV security camera still with a timestamp overlay, an industrial parking lot at night, a man in a jacket walking toward a parked car, low-resolution authentic surveillance look
EOF

generate_one () {
  local model="$1" aspect="$2" resolution="$3" outfile="$4" prompt="$5"
  echo "▸ $outfile  ($model $aspect $resolution)"
  local result url
  result="$(higgsfield generate create "$model" \
    --prompt "$prompt" \
    --aspect_ratio "$aspect" \
    --resolution "$resolution" \
    --wait 2>&1)"
  if [[ $? -ne 0 ]]; then
    echo "  ✗ generation failed:"; echo "$result" | sed 's/^/    /'; return 1
  fi
  url="$(echo "$result" | grep -oE 'https://[^ "]+' | head -1)"
  if [[ -z "$url" ]]; then
    echo "  ✗ no result URL. Raw:"; echo "$result" | sed 's/^/    /'; return 1
  fi
  if curl -fsSL "$url" -o "$OUT/$outfile"; then
    echo "  ✓ saved $outfile ($(du -h "$OUT/$outfile" | cut -f1))"
  else
    echo "  ✗ download failed from $url"; return 1
  fi
}

FILTER="${1:-}"
fail=0
while IFS='|' read -r name model aspect resolution outfile prompt; do
  [[ -z "${name:-}" ]] && continue
  if [[ -n "$FILTER" && "$FILTER" != "$name" ]]; then continue; fi
  generate_one "$model" "$aspect" "$resolution" "$outfile" "$prompt" || fail=$((fail+1))
done <<< "$ASSETS"

echo
echo "Finished with $fail failure(s). Files in assets/generated/."
