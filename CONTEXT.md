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

### Photo examination — real manual pinch-zoom (NOT a magnifier)
- Tap a photo → a true Photos-style viewer: full image (`contain`), **pinch to
  zoom, pan only while zoomed (clamped — no free canvas), double-tap to toggle**.
  The player inspects details themselves; **nothing auto-detects**. Hold the photo
  → log it as evidence; "Eagle Eye" unlocks on first log.
- Component: [ForensicPhoto.tsx](src/components/phone/apps/ForensicPhoto.tsx)
  (rewritten from the old drag-magnifier auto-detect + the later cover/marker
  version), used by [PhotosApp.tsx](src/components/phone/apps/PhotosApp.tsx).
- `Hotspot` still exists on `Photo` but the viewer no longer renders markers —
  re-add as image-rect-mapped overlays later if per-detail logging is wanted.

### Daily check-in reward
- 7-day escalating coin ladder, resets on a missed day, auto-modal on Home.
- Logic in [playerStore.ts](src/stores/playerStore.ts) (`DAILY_LADDER`, `claimDailyReward`).
- UI: [src/components/ui/DailyRewardModal.tsx](src/components/ui/DailyRewardModal.tsx).

### Persistence (AsyncStorage via Zustand `persist`)
- [src/stores/persist.ts](src/stores/persist.ts) adapter. Persisted: playerStore
  (coins/score/streak/achievements), caseStore (progress), gameStore (settings).
- Dep added: `@react-native-async-storage/async-storage`.

### Device friction — passcode-locked phone
- Swipe → keypad. Code is fair and **discoverable through investigation**: the
  case briefing shows the victim's **D.O.B** (`victim.dob`, "12 October 1993"),
  and people use their birthday as a passcode → 12 Oct → `1210` (day then month).
  The keypad hint points to the case file. Schema: `passcode?`, `passcodeHint?`,
  `lockDate?` on `PhoneDevice`; `dob?` on `Victim`. (`lockMemory` cue still
  supported but unused — the DOB route replaced the "best day" caption.)
  Components: [PasscodeScreen.tsx](src/components/phone/PasscodeScreen.tsx),
  [LockScreen.tsx](src/components/phone/LockScreen.tsx), [case/[id].tsx](app/(game)/case/[id].tsx) (DOB field), wired in [FakePhone.tsx](src/components/phone/FakePhone.tsx).
- **Evidence board** ([EvidenceBoard.tsx](src/components/evidence/EvidenceBoard.tsx), [ClueCard.tsx](src/components/evidence/ClueCard.tsx)):
  pannable/pinchable corkboard. **Tap a card → detail modal** (label, source,
  image + FULL SCREEN). **Drag a string out of the red pin → drop on another card
  to connect** (hit-tested in canvas space). Linking two `requiredClues` = a
  BREAKTHROUGH. Live string drawn with Skia.
### Interrogation — no auto lie-detector
- The suspect roleplays *around the storyline* and **never flags its own lies**;
  the "LIE DETECTED" stamp is gone — the detective must spot contradictions.
  Lies still count internally only when the player presents the exact breaking
  evidence (`exposedClueId`, never surfaced in the reply). [ai.ts](src/services/ai.ts), [interrogation.tsx](app/(game)/interrogation.tsx).
- **Bank**: now its own PIN keypad over a **redacted statement preview** (not an
  empty locked state). PIN is found in a phone note. Schema: `pin?`/`pinHint?`
  on `BankDevice` (case_001: `4471`). [device/bank.tsx](app/(game)/device/bank.tsx).
- **CCTV**: fullscreen review with **pinch-zoom + pan + double-tap reset** and a
  **CAPTURE FRAME → EVIDENCE** button (logs the frame). Real play/pause lands when
  footage is generated video (Higgsfield). [device/cctv.tsx](app/(game)/device/cctv.tsx).

### Achievements + rank progression
- 7 achievements w/ coin bounties: [src/data/achievements.ts](src/data/achievements.ts) (`tryUnlock`, `achievementsFromResult`).
- Unlock points: result screen, magnifier, 7-day streak. Banner on result screen.
- Gallery: [app/(game)/achievements.tsx](app/(game)/achievements.tsx) (Home → RANKS tab).
- Rank XP bar on Home (`rankProgress` in playerStore).

---

### Game feel / atmosphere (v1 juice — built)
- **Film grain + vignette** drawn over every screen: [GrainOverlay.tsx](src/components/ui/GrainOverlay.tsx)
  (Skia Turbulence + radial gradient, static/cheap, pointerEvents none), mounted in [app/_layout.tsx](app/_layout.tsx).
- **Screen transitions**: `slide_from_right` default; `fade` for index/devices/result.
- **Case-solved reveal**: newspaper headline card ("THE CITY SIGNAL" masthead +
  outcome headline) + verdict stamp **slam** (spring ZoomIn) + outcome haptic
  (success/warning/error). [result.tsx](app/(game)/result.tsx).
- TODO (needs assets): **audio** — no sound lib installed yet. Add `expo-audio` +
  a small SFX/ambient set (unlock, message ping, pin, stamp slam, breakthrough,
  noir loop), then a `useSound` hook gated by `gameStore` settings.

### Accounts + cloud state (built)
- **Auth**: email magic-**code** (OTP) — [auth.tsx](src/services/auth.tsx) + [AuthScreen.tsx](src/components/auth/AuthScreen.tsx),
  gated in [app/_layout.tsx](app/_layout.tsx) (`Gate`). "Continue offline" escape. API client: [api.ts](src/services/api.ts).
  ⚠️ Requires the Magic Link email template to include `{{ .Token }}` (so a 6-digit code is sent).
- **Per-user cloud state** ([CloudSync.tsx](src/services/CloudSync.tsx)): on login seeds cloud from
  local for a new account else hydrates local from cloud; debounced push of global
  stats (`profiles`) + active-case progress (`case_progress`); restores a case's
  board + unlocks when it becomes active.
- **Persistent unlocks**: `case_progress.unlocked_devices` → [caseStore](src/stores/caseStore.ts) `unlocked`/`unlockDevice`/`isUnlocked`;
  [FakePhone.tsx](src/components/phone/FakePhone.tsx) + [bank.tsx](app/(game)/device/bank.tsx) skip the passcode/PIN once cracked.
- **Profile page** ([profile.tsx](app/(game)/profile.tsx)): avatar upload to the backend (`POST /api/profile/avatar`)
  `avatars` bucket (expo-image-picker + base64-arraybuffer), editable name/username,
  stats, sign out. Entry: Home header avatar + PROFILE tab.
- Schema ([backend/prisma/schema.prisma](backend/prisma/schema.prisma)): `users`, `profiles`,
  `case_progress`, `cases`, `refresh_tokens`, `daily_leaderboard`. Ownership is enforced
  in the controllers (JWT → `userId`) rather than by RLS. Old deps removed:
  `react-native-url-polyfill`, `expo-image-picker`, `base64-arraybuffer`.

### Ads (built, SDK-ready)
- [ads.ts](src/services/ads.ts): rewarded + interstitial via `react-native-google-mobile-ads`
  when present (dev build), **simulated success in Expo Go**, typed result with a
  **"No ads available"** (`no_ad`) path. Wired into [coins.tsx](app/(game)/coins.tsx) with error UI.
  To go live: `expo install react-native-google-mobile-ads`, add plugin + AdMob IDs, dev build, swap TestIds.

## Known follow-ups / next steps (roughly prioritized)

**Go-live cluster (largest gap to a real release):**
- Backend + accounts — **own NestJS backend, live** ([backend/](backend/), see [backend/README.md](backend/README.md)). Client: [api.ts](src/services/api.ts) (tokens + auto-refresh), [auth.tsx](src/services/auth.tsx), [CloudSync.tsx](src/services/CloudSync.tsx), [cases.ts](src/services/cases.ts). Cases load from the backend via [casesStore.ts](src/stores/casesStore.ts) with bundled fallback; seed via [scripts/seed-cases.ts](scripts/seed-cases.ts). Deployed at `45.129.87.209:4100`; set `EXPO_PUBLIC_API_URL`. TODO: TLS/domain before release, then push + release flow.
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
