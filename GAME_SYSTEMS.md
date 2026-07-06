# SIGNAL — Game Systems & Case-Design Reference

> **What the game has, how each part works, and how to weave them into a
> gripping, un-leavable case.** This is the *design* companion to
> [CASE_AUTHORING.md](CASE_AUTHORING.md) (which is the exact JSON schema + output
> contract). Read this to understand the toolbox; read that to write the data.

---

## 1. The player's journey (the loop you're designing for)

1. **Briefing** — the player sees the victim, the suspects (scrollable, any number),
   the available evidence surfaces, the **case reward** (up to X coins), and the
   victim's **date of birth** (this is a *tool* — see Gates).
2. **Device hub** — a **case-progress bar** ("KEY LEADS 2/5") drives them to keep
   digging. They open each surface.
3. **Investigate** — they read everything and **HOLD** anything suspicious to log
   it to the evidence board (tap = open, hold = collect; this is the core verb).
4. **Crack gates** — locked surfaces (phone, bank, locker) require a code the
   player must *deduce from clues* found elsewhere.
5. **Corkboard** — they pin evidence and **drag string from the red pin** to
   connect related clues. Linking the *key* clues triggers a **BREAKTHROUGH**.
6. **Interrogate** — they question suspects (free canned questions + AI), and
   **present evidence** to catch lies — before the **lawyer arrives** (timer).
7. **Verdict** — they file *WHO + HOW + WHY + PROOF*. Perfect verdict = jackpot.
8. **Result** — newspaper reveal, coin payout, rank-up.

**Your job as author:** make every step pull the player to the next one. The
progress bar, the locked doors, the "you're onto something" beats, and the lawyer
timer are all pressure you get for free — *design clues that feed that pressure.*

---

## 2. Investigable surfaces (where clues live)

Every surface is **optional** — pick which ones a case uses. A clue is created by
putting `isClue: true` + a unique `clueId` + `clueText` on any item below. The
`clueText` is the detective's one-line takeaway shown when logged.

### 📱 The phone (the richest surface)
The victim's real-feeling iPhone. Apps you can fill:
- **Messages** — threads with contacts; each message can be a clue. *Best for:*
  threats, secret affairs, meeting plans, arguments, the last conversation.
- **Photos** — a gallery; tap → **pinch-zoom viewer**; hold → log. *Best for:* a
  face that shouldn't be there, a location, a receipt, a bruise, a document photo.
- **Notes** — the victim's notes. **PINs/passwords are hidden here** (see Gates).
  *Best for:* passwords, a hit-list, a confession draft, a to-do that reveals intent.
- **Call log** — incoming/outgoing/missed with times. *Best for:* a 3 a.m. call,
  a blocked number, a call to the culprit minutes before death.
- **Maps** — saved/visited locations with times. *Best for:* a place they
  shouldn't have been, a rendezvous, a burial spot.
- **Browser history** — searched URLs. *Best for:* "how to disappear", divorce
  lawyers, a poison, a competitor — intent the player infers.

### 🏦 Bank records
A statement with transactions (credits/debits, dates, locations). **PIN-locked**
(the PIN is in a phone note). *Best for:* hush money, a life-insurance payout, a
gambling hole, a payment to a hitman, a withdrawal at the wrong time/place. Flag
the smoking-gun transaction as the clue.

### 📹 CCTV footage
A grainy still (or video) with a location + timestamp; **fullscreen zoom + capture
frame → evidence**. *Best for:* placing a suspect at the scene, breaking an alibi
("I was home") with a badge swipe / a face / a car / a timestamp.

### 🔐 The locker (the victim's personal safe)
A **combination-locked** locker holding the victim's **precious documents** — a
will, an insurance policy, a sealed letter, a deed, cash, a second phone.
*Best for:* the case's most damning material — the *why*. The combination is a
clue found elsewhere (an engraving, a note, a date).

> **More surfaces** (hidden phone vault, laptop, diary, trash, car) can be added
> the same way — ask and they get a viewer + a hub tile.

---

## 3. Gates (locks) — friction that MUST be fair

A locked surface is only satisfying if the player can *deduce* the code from the
world. Never invent an arbitrary number.

| Gate | Code source | How the player cracks it |
|------|-------------|--------------------------|
| **Phone passcode** | The **victim's D.O.B** (shown in the briefing) | "People use their birthday" → enter `DDMM` of the DOB. e.g. 07 March 1990 → `0703`. |
| **Bank PIN** | Written in a **phone Note** ("PINs: 4413") | Read the note first, then enter it. |
| **Locker combination** | A clue elsewhere (note, engraving, a meaningful date) | Find it, then dial it. |

**Design rule:** a gate is a *mini-puzzle*. The clue that opens it should itself
be discoverable and thematic (a birthday on a wallpaper memory, an anniversary
date engraved on a ring, a PIN in a "don't forget" note). Wrong entries **shake +
buzz**; there's an optional in-game hint (costs nothing but a tap) so no one gets
hard-stuck.

---

## 4. The clue system

- **Required clues** (`solution.requiredClues`, 3–5): the spine. The player can't
  earn the best ending without them. These prove WHO/HOW/WHY.
- **Bonus clues** (`solution.bonusClues`): reward thoroughness; optional colour.
- Logging a clue = **coins + a stamp animation + a coin burst**. Finding clues is
  the main way to earn.
- Clues become **cards on the corkboard**; the player connects them.

**Design rule:** every required clue should feel *earned* — behind a lock, buried
in a long thread, spotted by zooming a photo, or won by breaking a lie. If a clue
is just sitting on the home screen, it's not a clue, it's set dressing.

---

## 5. Interrogation (the drama engine)

Each suspect is fully interrogable. Two modes, both feel live:
- **Canned questions** (free, no AI cost) — you author `interrogation[suspectId].questions`.
  The suspect "thinks" then answers. Use these for the backbone Q&A.
- **Free-text** (AI) — the player types anything; the AI plays the suspect using
  your `persona`, `guilty`, `motive`, `alibi`, and the list of lies.

### Lies & evidence
- Mark a question `isLie: true`, set `lieExposedBy: <clueId>` and `lieReveal`.
- The suspect **lies smoothly and NEVER tells** the player it's a lie.
- The lie only "breaks" when the player **presents the exact evidence** that
  contradicts it. The AI is told to crack *only* on that evidence.
- A **guilty** suspect who has had *every* lie broken and keeps getting pressed
  will finally **confess** — make it earned.

### The lawyer timer (pressure + monetization, framed in-world)
- Each interview has a **countdown window**. When it ends, *"the suspect's lawyer
  arrives — 'That's enough, Detective.'"* and free-text locks.
- The player can spend coins to **"hold off counsel"** (+2 min). It's a story
  beat, not a paywall.
- Transcripts **persist** — they can leave and resume.

**Design rule:** give each suspect a *distinct voice* (`persona`), a *plausible
motive even if innocent*, and at least one lie the player can only break with a
specific clue. That's what makes accusing feel like a real judgement call.

---

## 6. The corkboard (deduction made physical)

- Cards are pinned; the player **drags a string from the red pin** to link two.
- Linking two **required** clues = **BREAKTHROUGH** (haptic + banner).
- Tapping a card opens a detail modal (image fullscreen, and remove-a-link).

**Design rule:** the required clues should form an obvious *chain* once found
("threat → meeting → CCTV places him there → bank shows the payoff"). The
breakthrough is the player *feeling* the case click together.

---

## 7. The verdict & scoring

The player files four things (`solution.deduction`):
- **WHO** — the culprit (right/wrong).
- **HOW** — the method, chosen from `methodOptions` (author 1 correct + ≥2
  believable wrong ones).
- **WHY** — the motive, from `motiveOptions` (same).
- **PROOF** — they cite the clues (`provingClues`). Citing **red herrings** hurts.

Outcomes: **full** (perfect verdict → jackpot coins + rank), **partial** (right
culprit, weak case), **wrong** (named the wrong person). Each has its own ending
line you write (`endingFull` / `endingPartial` / `endingWrong`).

**Design rule:** make the wrong method/motive options *tempting* — a red herring
suspect with a real grudge, a plausible-but-wrong method. If the answer is
obvious, there's no deduction.

---

## 8. Economy & pacing (coins as a design lever)

- **Earn:** clues (+15), bonus clues (+25), solving (up to +300 for a perfect
  verdict), daily check-in, rewarded video (+50). Investigation pays best.
- **Spend:** hold-off-the-lawyer (interrogation time), hints.
- The briefing shows **"up to X 🪙"** so the payout is a visible carrot.

**Design rule:** a longer/harder case should be worth more (`estimatedTime`,
`difficulty`, and the reward the player sees). Coins are the pull that makes the
next case irresistible.

---

## 9. What was removed / not present
- **Timeline** feature is gone — do **not** design around a timeline screen.
  (You can still order events narratively via messages/CCTV timestamps.)
- **No auto "lie detected"** — the player must notice contradictions themselves.

---

## 10. How to design an un-leavable case (the method)

1. **Start with the truth.** Who did it, how, and *why* (a real human motive:
   money, love, fear, shame). Write the one-paragraph true story first.
2. **Hide the why in the locker or the bank.** The most damning material is
   behind a gate, so opening it is a payoff.
3. **Plant a breadcrumb chain.** Clue A hints at clue B hints at clue C. Each
   discovery *creates a question* the next clue answers. That's the hook — the
   player can't stop because they *need to know the next thing*.
4. **Make the passcode derivable** (DOB in the file) and put the bank PIN in a
   note, so the gates are solvable but not free.
5. **Give suspects lies that only specific evidence breaks.** The player must
   *do the work* to catch them. Give the innocent(s) a real motive + a solid
   alibi so the accusation is a genuine call.
6. **Set the required clues as the spine** and make sure they form a satisfying
   corkboard chain (→ breakthrough).
7. **Write tempting wrong method/motive options.** Misdirection = depth.
8. **Escalate.** The last clue should be the gut-punch (the will naming the heir,
   the CCTV frame, the hush-money transfer).
9. **Write all three endings** with emotional payoff.
10. **Run the validator** (`npx tsx scripts/validate-cases.ts`) — it proves the
    case is solvable and every clue id is real before it ships.

---

## 11. Asset checklist per case
- Victim portrait, one portrait per suspect (consistent noir style).
- Photos for photo-clues; a CCTV still; document images for the locker; a phone
  wallpaper; a cover image.
- Style: **noir, desaturated, high-contrast, film-grain, one warm accent.**
- See [CASE_AUTHORING.md §5](CASE_AUTHORING.md) for the exact asset-manifest format.

---

**In one line:** *give the player a locked door, a breadcrumb that opens it, a
liar on the other side, and a reason they can't put the phone down until they know
the truth.* Everything in this file is a lever to do exactly that.
