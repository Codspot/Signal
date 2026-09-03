# SIGNAL — Case Authoring Brief

> **Hand this whole file to an agent (Claude or any LLM) to author one complete
> detective case.** It defines the game, the exact data schema, the fairness
> rules, and the two deliverables: (1) a `DetectiveCase` JSON object and (2) an
> **asset manifest** (image/video prompts) so characters + evidence can be
> generated afterward. Produce a *genuine, solvable mystery* — not filler.

---

## 1. What SIGNAL is

SIGNAL is a noir detective puzzle game. The player is a detective handed a
victim's seized devices. They:

1. Read a **case briefing** (victim + suspects + available evidence).
2. **Crack the locked devices** (phone passcode, bank PIN) using clues found in-world.
3. **Investigate** apps (Messages, Photos, Notes, Calls, Maps, Browser), **Bank**
   records, and **CCTV** — **holding** any suspicious item to *log it as evidence*.
4. **Interrogate** suspects in a live AI roleplay; the suspect lies, and the
   player exposes lies by **presenting the right evidence**.
5. Pin evidence on a **corkboard** and **connect** related clues.
6. File a **verdict**: *WHO (culprit) + HOW (method) + WHY (motive) + PROOF (evidence)*.

The whole case is **pure data** — the object below drives everything. A good case
is **fair** (every lock is solvable from in-world clues), **tight** (every clue
matters), and **genuine** (a real human story, real motive, real misdirection).

---

## 2. Design rules (READ — these make or break a case)

1. **The phone passcode MUST be derivable.** It is a 4-digit number that the
   player can deduce from something visible *before* unlocking — almost always
   the **victim's date of birth**, which you put in `victim.dob` (shown in the
   case file). Passcode = `DDMM` of the DOB (day then month). Example: DOB
   `07 March 1990` → passcode `0703`. The `passcodeHint` points to the case file.
2. **The bank PIN MUST be findable.** Put the PIN inside a phone **Note**
   (e.g. a "PINs" note), set `bank.pin` to it, and `bank.pinHint` points to the
   Note. The bank stays a redacted preview until the PIN is entered.
3. **Every `clueId` is unique and consistent.** A clue is created by putting an
   `isClue: true` + `clueId` + `clueText` on a Message/Photo/Note/Call/MapEntry/
   BankRecord/CctvFootage. Any id you reference in `solution.requiredClues`,
   `solution.bonusClues`, `deduction.provingClues`, `timeline[].clueId`,
   `suspect.alibiBreaker`, or `interrogation…lieExposedBy` **must exist** as a
   real clue somewhere in the devices. No dangling ids.
4. **Required clues are the spine.** `requiredClues` = the 3–5 clues that prove
   the case. The player can't get the best ending without them. `bonusClues` =
   optional extra detail (rewards thoroughness).
5. **Exactly one guilty suspect.** 1 guilty + 1–2 innocent. Give the innocents a
   *plausible motive but a real alibi* (`alibi`, optionally broken by a clue via
   `alibiBreaker` only for the guilty one) so wrong verdicts are tempting.
6. **Lies are exposed by evidence, never auto-detected.** Each lying
   interrogation question sets `isLie: true`, `lieExposedBy: <clueId>`, and a
   `lieReveal` (what the truth is). The game only credits the lie when the player
   has that clue. The AI suspect must NOT announce its own lies.
7. **The verdict must be reasoned, with distractors.** `deduction.methodOptions`
   and `motiveOptions` each include the correct one **plus believable wrong
   options**. `provingClues` are the load-bearing clues that prove method+motive.
8. **Timeline tells a story with a contradiction.** Include 5–9 `timeline`
   events. Some are established facts (no `clueId`); some unlock with a `clueId`.
   At least one suspect **testimony** (`claimBy`) should `contradicts` a
   hard evidence event (e.g. "I was home" vs a CCTV ping) — this is the catch.
9. **Tone:** noir, grounded, adult but not gratuitous. Real relationships, money,
   secrets, betrayal. Avoid cartoonish villainy.

---

## 3. The data schema (produce exactly this shape)

TypeScript source of truth: `src/data/caseSchema.ts`. Summary below.

```ts
DetectiveCase {
  id: string                 // kebab/snake, unique e.g. "case_night_shift"
  title: string              // e.g. "THE NIGHT SHIFT"
  subtitle: string           // one-line hook
  cover?: string             // asset path/URL for the cover thumbnail
  difficulty: number         // 1–5 stars
  estimatedTime: number      // minutes, e.g. 25
  dailyCase: boolean         // false unless it's the daily
  releaseDate: string        // "YYYY-MM-DD"

  characters: {
    victim: {
      name: string; age: number; occupation: string;
      photo: string;         // asset path/URL (portrait)
      dob?: string;          // e.g. "07 March 1990" — SOURCE OF THE PASSCODE
      voiceId?: string;
    }
    suspects: [{
      id: string;            // e.g. "adrian_cole"
      name: string; relation: string;   // relation to victim
      photo: string;         // portrait asset
      guilty: boolean;       // exactly one true
      motive: string;        // their apparent/real motive (short)
      alibi: string;         // what they claim
      alibiBreaker?: string; // clueId that breaks it (usually only the guilty)
      persona?: string;      // AI brief: demeanor, tells, how they talk
      voiceId?: string;
    }]
  }

  devices: {
    phone?: {
      owner: string;         // victim name
      locked: true;
      passcode: string;      // "DDMM" from victim.dob
      passcodeHint: string;  // points to the case file / birthday
      wallpaper?: string;    // asset path/URL
      lockDate?: string;     // e.g. "Tuesday, 12 October" (today; cosmetic)
      apps: {
        messages?: [{ contact: string; thread: [{ sender, text, time, isClue?, clueId?, clueText? }] }]
        photos?:   [{ file, date, isClue?, clueId?, clueText? }]   // file = asset path/URL
        notes?:    [{ title, body, date, isClue?, clueId?, clueText? }]  // PIN lives here
        callLog?:  [{ name, type:'incoming'|'outgoing'|'missed', time, duration?, isClue?, clueId?, clueText? }]
        maps?:     [{ savedLocation, savedTime, isClue?, clueId?, clueText? }]
        browserHistory?: [{ url, date, isClue?, clueId?, clueText? }]
      }
    }
    bank?: {
      locked: true;
      pin: string;           // 4 digits, stored in a phone Note
      pinHint: string;       // "saved in a note on her phone"
      records: [{ description, amount, date, time?, location?, isClue?, clueId?, clueText? }]
      // amount: negative = debit, positive = credit. Flag the smoking-gun record as a clue.
    }
    cctv?: {
      footage: [{ file, location, timestamp, isClue?, clueId?, clueText? }]  // file = image OR video URL
    }
    locker?: {                 // the victim's PERSONAL locker/safe (precious documents)
      locked?: true; pin?: string; pinHint?: string;   // combination found in-world
      items: [{ name, tag?, image?, description, isClue?, clueId?, clueText? }]
      // e.g. a will, an insurance policy, a sealed letter, cash, a deed, a second phone
    }
  }
  // Every device is OPTIONAL — pick which props a case uses. More prop types
  // (hidden phone vault, laptop, diary, trash, car…) can be added the same way.

  interrogation: {            // keyed by suspect.id
    [suspectId]: {
      opening: string;        // suspect's first line when sat down
      questions: [{
        id: string; text: string;       // a question the player can ask
        answer: string;                  // the suspect's scripted answer
        isLie?: boolean;
        lieExposedBy?: string;           // clueId that breaks this lie
        lieReveal?: string;              // the truth, revealed when exposed
      }]
    }
  }

  timeline?: [{
    id: string; order: number; time: string; label: string;
    place?: string; source?: string;     // "CCTV" | "BANK" | "TESTIMONY" | ...
    clueId?: string;                      // omit = established fact; set = unlocks with clue
    claimBy?: string;                     // suspectId → rendered as a claim
    contradicts?: string;                 // id of an event it conflicts with
  }]

  solution: {
    culprit: string;          // the guilty suspect.id
    requiredClues: string[];  // 3–5 clueIds that prove it
    bonusClues: string[];     // optional extra clueIds
    deduction: {
      methodOptions: [{ id, label }]; correctMethod: string;  // id
      motiveOptions: [{ id, label }]; correctMotive: string;  // id
      provingClues: string[]; // clueIds that prove method+motive
    }
    endingFull: string;       // narration when fully solved
    endingPartial: string;    // right culprit, weak proof
    endingWrong: string;      // wrong culprit
  }

  scoring: {
    basePoints: number; timeBonus: number; clueBonus: number;
    liesCaughtBonus: number; wrongAccusationPenalty: number;
    methodBonus?: number; motiveBonus?: number; redHerringPenalty?: number;
  }
}
```

**Sensible default scoring:** `{ basePoints: 1000, timeBonus: 0, clueBonus: 50,
liesCaughtBonus: 100, wrongAccusationPenalty: 400, methodBonus: 300,
motiveBonus: 300, redHerringPenalty: 75 }`.

---

## 4. Asset references

Every `photo` / `file` / `wallpaper` / `cover` is a **path or URL** the app
loads. For a backend-served case, use a **public URL** the phone can reach:

```
https://<your-api-host>/uploads/case-assets/<caseId>/<name>.jpg
```

Pick clear `<name>`s now (e.g. `victim_elena.jpg`, `suspect_adrian.jpg`,
`evidence_pyxis_log.jpg`, `cctv_stairwell.jpg`, `wallpaper.jpg`, `cover.jpg`).
The story is written first with these names; the images are generated next.

---

## 5. Deliverables (what the authoring agent must output)

**A) The `DetectiveCase` object** — valid against §3, obeying every rule in §2.
Output it as JSON (or a `.ts` `export default`). Run the validity checklist (§6).

**B) An asset manifest** — a table the image/video step will use. One row per
asset:

| name | type | aspect | prompt |
|------|------|--------|--------|
| victim_elena.jpg | portrait | 3:4 | "Noir, desaturated, somber ID-style portrait of a 34-year-old ER nurse, tired eyes, hospital lanyard, hard side light, film grain" |
| suspect_adrian.jpg | portrait | 3:4 | "…attending physician, composed but guarded…" |
| evidence_pyxis_log.jpg | document/photo | 4:3 | "Close photo of a medication dispensing cabinet log printout with highlighted discrepancies…" |
| cctv_stairwell.jpg | cctv still | 16:9 | "Grainy black-and-white security camera still of a concrete hospital stairwell at 2 AM, timestamp overlay, two blurred figures…" |
| wallpaper.jpg | phone wallpaper | 9:16 | "…personal phone wallpaper photo…" |
| cover.jpg | cover | 16:9 | "Noir case-file cover art…" |

Style guide for all art: **noir, desaturated, high-contrast, film-grain, muted
palette with a single warm accent.** Portraits = evidence/ID feel. CCTV = grainy
B/W with timestamp. Keep characters visually distinct.

---

## 6. Validity checklist (the agent must self-verify before finishing)

- [ ] Exactly **one** suspect has `guilty: true`; it equals `solution.culprit`.
- [ ] `victim.dob` is set and `phone.passcode` = its `DDMM`. `passcodeHint` points to it.
- [ ] `bank.pin` value appears verbatim inside a phone **Note**; `pinHint` points there.
- [ ] Every id in `requiredClues`, `bonusClues`, `provingClues`, every
      `timeline[].clueId`, every `lieExposedBy`, and `alibiBreaker` **exists** as
      a real `clueId` on some device item.
- [ ] `requiredClues` has 3–5 ids and genuinely proves WHO/HOW/WHY.
- [ ] `methodOptions`/`motiveOptions` each contain the correct id **plus** ≥2
      plausible wrong options; `correctMethod`/`correctMotive` match.
- [ ] Each guilty-suspect lie has `isLie`, `lieExposedBy` (a real clue), `lieReveal`.
- [ ] ≥1 timeline `claimBy` event `contradicts` a hard-evidence event.
- [ ] Every asset referenced in the JSON has a row in the asset manifest.
- [ ] The case is solvable start-to-finish with only in-world information.

---

## 7. Tiny worked fragment (shape reference only — write your own, richer)

```jsonc
{
  "id": "case_night_shift",
  "title": "THE NIGHT SHIFT",
  "subtitle": "An ER nurse falls three floors. The cameras saw more than one shadow.",
  "difficulty": 3, "estimatedTime": 25, "dailyCase": false, "releaseDate": "2026-07-15",
  "characters": {
    "victim": { "name": "Elena Voss", "age": 34, "occupation": "ER Nurse",
                "dob": "07 March 1990", "photo": ".../victim_elena.jpg" },
    "suspects": [
      { "id": "adrian_cole", "name": "Dr. Adrian Cole", "relation": "Attending physician",
        "guilty": true, "motive": "Silence her before she reported his drug diversion",
        "alibi": "Says he was in the on-call room all night",
        "alibiBreaker": "cctv_badge_swipe", "photo": ".../suspect_adrian.jpg",
        "persona": "Calm, articulate, controls the room; gets clipped and corrects himself when cornered." }
      /* + 1–2 innocent suspects with real alibis */
    ]
  },
  "devices": {
    "phone": { "owner": "Elena Voss", "locked": true, "passcode": "0703",
      "passcodeHint": "People use their own birthday. Hers is in the case file — day then month.",
      "apps": {
        "messages": [{ "contact": "A.", "thread": [
          { "sender": "Elena", "text": "I know what you're pulling from the Pyxis. We talk tonight.", "time": "Tue 1:32 AM",
            "isClue": true, "clueId": "msg_threat", "clueText": "Elena confronted 'A.' about diverted meds, hours before she died." },
          { "sender": "A.", "text": "Stairwell B. 2 AM. Don't make this worse.", "time": "Tue 1:40 AM",
            "isClue": true, "clueId": "msg_meet", "clueText": "'A.' set a 2 AM meeting in Stairwell B — the scene." }
        ]}],
        "notes": [{ "title": "PINs", "body": "Bank: 4413\nLocker: 22", "date": "Jan 3",
            "isClue": true, "clueId": "note_pins", "clueText": "Elena kept her bank PIN (4413) in a note." }]
      }
    },
    "bank": { "locked": true, "pin": "4413", "pinHint": "She saved her PINs in a phone note.",
      "records": [{ "description": "Transfer from A. COLE", "amount": 5000, "date": "Sun", "location": "—",
          "isClue": true, "clueId": "bank_transfer", "clueText": "Adrian Cole sent Elena $5,000 two days before she died — hush money." }]
    },
    "cctv": { "footage": [{ "file": ".../cctv_stairwell.jpg", "location": "Stairwell B · L3", "timestamp": "Tue 2:05 AM",
        "isClue": true, "clueId": "cctv_badge_swipe", "clueText": "Adrian's badge opened the L3 stairwell door at 2:05 AM — he was there." }] }
  },
  "interrogation": {
    "adrian_cole": { "opening": "Detective. Long night for both of us, I imagine.",
      "questions": [
        { "id": "q_where", "text": "Where were you at 2 AM?", "answer": "On-call room. I never left.",
          "isLie": true, "lieExposedBy": "cctv_badge_swipe", "lieReveal": "His badge opened Stairwell B at 2:05 AM." },
        { "id": "q_elena", "text": "What was your relationship with Elena?", "answer": "Colleagues. Nothing more.",
          "isLie": true, "lieExposedBy": "bank_transfer", "lieReveal": "He'd wired her $5,000 days earlier." }
      ]
    }
  },
  "timeline": [
    { "id": "t_msg", "order": 1, "time": "Tue 1:40 AM", "label": "'A.' sets a 2 AM meeting in Stairwell B", "source": "MESSAGES", "clueId": "msg_meet" },
    { "id": "t_claim", "order": 2, "time": "Tue 2:00 AM", "label": "Adrian: 'I was in the on-call room'", "claimBy": "adrian_cole", "source": "TESTIMONY", "contradicts": "t_swipe" },
    { "id": "t_swipe", "order": 3, "time": "Tue 2:05 AM", "label": "Adrian's badge opens Stairwell B (L3)", "source": "CCTV", "clueId": "cctv_badge_swipe" },
    { "id": "t_fall", "order": 4, "time": "Tue 2:15 AM", "label": "Elena falls three floors", "source": "FORENSICS" }
  ],
  "solution": {
    "culprit": "adrian_cole",
    "requiredClues": ["msg_meet", "cctv_badge_swipe", "bank_transfer"],
    "bonusClues": ["msg_threat", "note_pins"],
    "deduction": {
      "methodOptions": [{ "id": "m_push", "label": "Pushed her down the stairwell" }, { "id": "m_poison", "label": "Sedated and staged a fall" }, { "id": "m_none", "label": "She fell by accident" }],
      "correctMethod": "m_push",
      "motiveOptions": [{ "id": "mo_report", "label": "To stop her reporting his drug diversion" }, { "id": "mo_affair", "label": "Jealousy over a failing affair" }, { "id": "mo_money", "label": "A debt he couldn't repay" }],
      "correctMotive": "mo_report",
      "provingClues": ["msg_meet", "cctv_badge_swipe", "bank_transfer"]
    },
    "endingFull": "Cole met her in Stairwell B to bury the diversion — and buried her instead. The badge log and the transfer hang it on him.",
    "endingPartial": "You named Cole, but without the badge log and the transfer the DA calls it thin.",
    "endingWrong": "The real killer kept his white coat — and his secret."
  },
  "scoring": { "basePoints": 1000, "timeBonus": 0, "clueBonus": 50, "liesCaughtBonus": 100, "wrongAccusationPenalty": 400, "methodBonus": 300, "motiveBonus": 300, "redHerringPenalty": 75 }
}
```

---

## 8. After the story exists

1. Generate every asset in the manifest (noir style guide, §5).
2. Host them somewhere the phone can reach (or bundle them under `cases/<caseId>/assets/`).
3. Replace the asset names in the JSON with their public URLs.
4. Publish it: `API_URL=… ADMIN_KEY=… npx tsx scripts/seed-cases.ts` (POST /api/cases).

(The engineer/automation handles steps 2–4; the authoring agent only produces
the **JSON** and the **asset manifest**.)
