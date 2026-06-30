# SIGNAL — Build Context & Handoff

> Living handoff doc. Read this first when picking the project up on another
> machine. It records **what's been built, why, where it lives, and what's next.**
> Pair it with [DESIGN.md](DESIGN.md) (visual language) and [plan.txt](plan.txt)
> (original master plan).

## What Signal is
A noir **detective game** (Expo + React Native + Expo Router, Zustand state,
Gemini-powered interrogation, Higgsfield-generated art). You investigate a
victim's seized devices, reconstruct the night, interrogate suspects, and file a
reasoned verdict. Cases are **pure data** ([src/data/cases/](src/data/cases/)) —
authoring a new mystery means writing a typed object, no engine changes.

## Stack / where things live
- Screens: [app/(game)/](app/(game)/) (Expo Router). Routes registered in [app/_layout.tsx](app/_layout.tsx).
- Case schema (the contract for all content): [src/data/caseSchema.ts](src/data/caseSchema.ts)
- Cases: [src/data/cases/case_001.ts](src/data/cases/case_001.ts) (flagship), [case_daily.ts](src/data/cases/case_daily.ts)
- Engines (pure logic): scoring, clues, timeline, hints, achievements in [src/data/](src/data/)
- State (Zustand, persisted): [src/stores/](src/stores/)
- Components: [src/components/](src/components/)

---

## Major design decisions (the "why")

1. **The player must do the deduction — the game no longer does it for them.**
   The old loop auto-collected clues and filled a confidence bar. Now you assemble
   a verdict yourself: *culprit + method + motive + the evidence that proves it*,
   with wrong options as distractors. Being partly right (right person, wrong
   motive) is a real, gradeable outcome.

2. **Interrogation is a live in-character roleplay**, not scripted Q&A. The LLM
   plays the suspect, knows the scene (recorded interrogation, you are the
   detective), and has a **breaking point** — a guilty suspect confesses once
   every lie is broken. Scoring does **not** trust the LLM; lies count only when
   the player presents the evidence the case data says breaks them.

3. **Friction = realism.** Devices are earned, not handed over (passcode-locked
   phone, PIN-locked bank). Clues you have to *spot* (forensic magnifier) beat
   clues you tap.

4. **Engagement loop:** daily check-in → crack the phone → investigate → spend
   coins on hints → file verdict → earn coins/achievements/rank → return tomorrow.

---

## Systems built (status: all compile clean via `npx tsc --noEmit`)

### Deduction verdict
- Player fills in culprit/method/motive + cites proof. Red herrings hurt the score.
- Schema: `Deduction` on `Solution` ([caseSchema.ts](src/data/caseSchema.ts)).
- Engine: [src/data/scoring.ts](src/data/scoring.ts) (`computeResult` grades each axis).
- UI: [app/(game)/accusation.tsx](app/(game)/accusation.tsx) (fill-in-the-blank verdict),
  [app/(game)/result.tsx](app/(game)/result.tsx) (per-axis ✓/✗ review + breakdown).

### Interrogation roleplay
- Prompt + breaking point: [src/services/ai.ts](src/services/ai.ts) (Gemini; key is
  `EXPO_PUBLIC_GEMINI_API_KEY` — **must move behind a backend proxy before launch**).
- Scene opener + screen: [app/(game)/interrogation.tsx](app/(game)/interrogation.tsx).

### Case timeline (reconstruct the night)
- Events plot in order; undiscovered ones show as redacted gaps; testimony vs
  evidence **contradictions auto-highlight** in red.
- Schema: `TimelineEvent` + `timeline?` on the case. Engine: [src/data/timeline.ts](src/data/timeline.ts).
- Screen: [app/(game)/timeline.tsx](app/(game)/timeline.tsx). Entry: device hub.

### Signal Coins economy + hints + earn
- Currency in [src/stores/playerStore.ts](src/stores/playerStore.ts) (`COIN_REWARDS`, `HINT_COSTS`).
- Earn: +coins per clue (shown in clue toast), +coins on solve, daily check-in, achievements.
- Hints (spend coins) reveal *where to look* / *next timeline gap*: [src/data/hints.ts](src/data/hints.ts),
  [src/components/ui/HintButton.tsx](src/components/ui/HintButton.tsx).
- Earn screen w/ **simulated rewarded video** (swap for real AdMob): [app/(game)/coins.tsx](app/(game)/coins.tsx).

### Forensic photo examination (the standout interaction)
- Drag a **magnifying glass** over a photo to uncover hidden details (`hotspots`).
  Each find logs a clue + coins + unlocks "Eagle Eye".
- Schema: `Hotspot` on `Photo`. Component: [src/components/phone/apps/ForensicPhoto.tsx](src/components/phone/apps/ForensicPhoto.tsx),
  wired into [PhotosApp.tsx](src/components/phone/apps/PhotosApp.tsx).
- NOTE: hotspot coords in case_001 are **placeholder guesses** — re-tune once final art is in.

### Daily check-in reward
- 7-day escalating coin ladder, resets on a missed day, auto-modal on Home.
- Logic in [playerStore.ts](src/stores/playerStore.ts) (`DAILY_LADDER`, `claimDailyReward`).
- UI: [src/components/ui/DailyRewardModal.tsx](src/components/ui/DailyRewardModal.tsx).

### Persistence (AsyncStorage via Zustand `persist`)
- [src/stores/persist.ts](src/stores/persist.ts) adapter. Persisted: playerStore
  (coins/score/streak/achievements), caseStore (progress), gameStore (settings).
- Dep added: `@react-native-async-storage/async-storage`.

### Device friction — passcode-locked phone
- Swipe → keypad. Code is fair (hint points to on-screen info). case_001 code: `1210`
  (the date on the lock screen). Component: [src/components/phone/PasscodeScreen.tsx](src/components/phone/PasscodeScreen.tsx),
  wired in [FakePhone.tsx](src/components/phone/FakePhone.tsx). Schema: `passcode?`/`passcodeHint?` on `PhoneDevice`.
- (Bank already PIN-locks via `unlockClueId` — find the PIN note first.)

### Achievements + rank progression
- 7 achievements w/ coin bounties: [src/data/achievements.ts](src/data/achievements.ts) (`tryUnlock`, `achievementsFromResult`).
- Unlock points: result screen, magnifier, 7-day streak. Banner on result screen.
- Gallery: [app/(game)/achievements.tsx](app/(game)/achievements.tsx) (Home → RANKS tab).
- Rank XP bar on Home (`rankProgress` in playerStore).

---

## Known follow-ups / next steps (roughly prioritized)

**Go-live cluster (largest gap to a real release):**
- Backend + accounts (Supabase) — service stubbed in [src/services/supabase.ts](src/services/supabase.ts).
- Move the Gemini interrogation call behind a backend proxy (don't ship the API key).
- Real ads (AdMob rewarded) + IAP — Earn screen is structured for the drop-in.
- Leaderboard (rank by score/accuracy, NOT speed) + push notifications.

**Polish / depth:**
- Tune the economy (coins per clue vs hint cost) once cases are fully playable.
- Re-tune forensic hotspot coordinates to the final generated art.
- Atmosphere layer: ambient audio + film grain (`GrainOverlay` from DESIGN.md, unbuilt) + SFX pass.
- Give innocent suspects their own red-herring clues so verdict wrong-options have teeth.
- More cases (the real content treadmill — a good mystery is the expensive part).

## Running it
```bash
npm install
npx expo start
# Interrogation needs EXPO_PUBLIC_GEMINI_API_KEY in .env.local (dev only).
```
Typecheck: `npx tsc --noEmit` (kept green — keep it that way).
