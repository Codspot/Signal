# SIGNAL — Visual Design Plan

A noir **detective game**, not a subscription app. Every screen should feel like
you're working a real case file: gritty, cinematic, tactile, readable.

## 1. Design system (the bible — keep consistent everywhere)

**Palette**
- Base near-black `#0A0A0F`; surfaces `#141419` / `#1F1F24`; hairline borders `#26262E`
- Accent burnt-orange `#FF6B35` (used sparingly — CTAs, rank, active state)
- Manila case-file paper `#D4C9A8` (border `#C2B694`, ink `#2B2B2B`) — for "physical file" cards
- Evidence stamps: red `#DC2626` (DAILY/breakthrough), yellow `#EAB308` (in progress), blue `#3B82F6` (cold case)

**Type**
- Display: **Oswald** — condensed, UPPERCASE, wide letter-spacing → titles, stamps, buttons
- Body/labels: **Courier Prime** — typewriter mono → metadata, timestamps, case numbers

**Texture & motifs**
- Subtle film-grain overlay on dark areas
- Manila paper texture + redaction lines on case-file cards
- Evidence photos: **grayscale + high contrast**, framed by a thin white inset border
- Rubber stamps: rotated ~‑12°, bordered, uppercase

**Components (signature set)**
1. Manila case-file hero card (file tab + stamp + paper)
2. Evidence-folder list card (framed grayscale photo + stamp status)
3. Rubber-stamp status tag
4. Fake-phone device shell (realistic, photoreal apps inside)

## 2. Screens (direction)

| Screen | Direction |
|---|---|
| **Home** | **Case-forward dashboard, NOT profile-led.** Compact top bar (small badge avatar + name + orange rank, alert/settings icons). Hero = manila DAILY CASE file (tab, red stamp, countdown, BEGIN). Then "CASE ARCHIVES" list of evidence-folder cards with framed photos + stamp status. Slim bottom tab bar. |
| **Case Briefing** | A dossier: case # header, victim mugshot-style photo, suspects as person-of-interest cards, evidence-source chips, sticky BEGIN. |
| **Device Hub** | A desk of seized devices — phone / bank / cctv / interrogate / evidence as tactile tiles, clue counter, ACCUSE. |
| **Fake Phone** | The star. Photoreal device shell. Realistic Lock screen + Messages (iMessage-style), Photos, Maps (real map look), Calls, Safari. Must feel like holding her phone. Clue taps logged via a discreet toast. |
| **Evidence Board** | Dark corkboard, pinned manila cards, red string connections, glowing BREAKTHROUGH. |
| **Interrogation** | Top: cinematic grayscale suspect portrait + REC badge + name. Bottom: transcript (orange you / dark them, red-outlined exposed lies), evidence chips, free-text box. No "AI" label. |
| **Accusation** | Case-strength meter, person-of-interest line-up, blood-red ACCUSE. |
| **Result** | Verdict stamp (SOLVED / COLD / WRONG), Detective Score card (shareable), the truth, score breakdown. |

## 3. Build order
1. Load Oswald + Courier Prime; apply type + palette tokens app-wide.
2. Home redesign (compact header + manila daily-case + evidence-folder list).
3. Reusable bits: `Stamp`, `CaseFileCard`, `EvidencePhoto` (grayscale+frame), `GrainOverlay`.
4. Roll the system through Briefing → Device Hub → Evidence → Interrogation → Result.
5. Fake Phone realism pass (per-app: Messages, Maps, Photos, Calls, Safari).

## 4. Notes
- Concept renders for Home / Phone / Interrogation / Evidence generated via Higgsfield to lock the look before coding.
- Real interactive Google Maps later needs `react-native-maps` + a Maps key + a dev build; we nail the realistic *look* first.
