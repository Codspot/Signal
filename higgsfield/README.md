# Higgsfield asset generation

Generates the imagery used by SIGNAL (phone wallpaper, evidence photos, suspect
portraits, CCTV stills) and downloads them into `assets/generated/`.

## One-time setup

```bash
npm install -g @higgsfield/cli   # already installed on this machine
hf auth login                    # opens a browser; needed when the session expires
hf account status                # confirm you're in and have credits
```

## Generate

```bash
# everything
bash higgsfield/generate.sh

# just one asset (names: couple_beach, photo_three_people,
# sarah_mehta, mark_harrison, priya_mehta, cctv_industrial)
bash higgsfield/generate.sh couple_beach
```

## Wire generated images into the app

Generated files land in `assets/generated/`. Metro needs static `require()`s, so
add each one to `src/assets/registry.ts`, keyed by the path used in the case data:

```ts
const ASSETS = {
  'scenes/couple_beach.png': require('../../assets/generated/couple_beach.png'),
  'evidence/photo_three_people.png': require('../../assets/generated/photo_three_people.png'),
};
```

The phone wallpaper and Photos-app evidence pick these up automatically; until an
asset is registered the UI shows a styled placeholder, so the app always builds.

Models/prompts live in `generate.sh` (image model: `nano_banana_2`). Audio and
character "Soul ID" voices come in a later phase — see `plan.txt` Part 5.
