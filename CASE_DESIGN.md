# SIGNAL — Case Design Worksheet

> **Pick your ingredients, shape a plot, fill in the blanks.** This is the
> practical menu + template. Deeper "how each system works" lives in
> [GAME_SYSTEMS.md](GAME_SYSTEMS.md); the exact JSON output lives in
> [CASE_AUTHORING.md](CASE_AUTHORING.md).

---

## 1. The ingredient menu — what you can put in a case

You do **NOT** use everything in every case. Pick what the *story* needs. A phone
+ suspects + a verdict is the minimum; add 1–3 more surfaces that carry the plot.

| Ingredient | What it is | Required? | Great for |
|---|---|---|---|
| 📱 **Phone** | Victim's phone (Messages, Photos, Notes, Calls, Maps, Browser) | ✅ almost always | The emotional core — threats, affairs, the last words, secrets |
| — Messages | Chat threads | optional app | A threat, a lover, a meeting set for that night |
| — Photos | Gallery (pinch-zoom) | optional app | A face that shouldn't be there, a receipt, a document |
| — Notes | Personal notes | optional app | **Hides PINs/passwords**, a hit-list, a confession draft |
| — Call log | Calls in/out/missed | optional app | A 3 a.m. call, a call to the killer minutes before death |
| — Maps | Saved/visited places | optional app | A place they shouldn't have been |
| — Browser | Search history | optional app | Intent ("how to disappear", a poison, a divorce lawyer) |
| 🏦 **Bank** | PIN-locked statement | optional | Hush money, insurance payout, a debt, a payment to a hitman |
| 📹 **CCTV** | Timestamped footage (zoom + capture) | optional | Breaking an alibi — placing a suspect at the scene |
| 🔐 **Locker / Vault** | Combination-locked personal safe | optional | The *why* — a will, insurance, a sealed letter, cash, a 2nd phone |
| 🕵️ **Suspects** | 1 guilty + 1–3 innocent | ✅ required | The human drama; each interrogable |
| 💬 **Interrogation** | Canned Q&A + AI + lies + lawyer timer | ✅ required | Catching the lie; the confession |
| 🧩 **Verdict** | WHO / HOW / WHY / PROOF | ✅ required | The payoff; red herrings make it a real choice |

**Locks you can set:** phone passcode (= victim's **DOB**), bank PIN (in a **note**),
locker combination (a **clue** elsewhere). Each lock = a mini-puzzle; make the code
*findable*.

---

## 2. How many ingredients? (don't force all of them)

Rule of thumb: **phone + suspects + verdict**, then **1–3 surfaces** that the plot
actually uses. Example recipes:

- **Intimate/domestic case:** Phone (Messages + Photos + Notes) + Bank. *(affair,
  insurance money — no CCTV needed.)*
- **Alibi-breaker case:** Phone (Calls + Maps) + CCTV. *(he said he was home; the
  camera says otherwise.)*
- **Inheritance/secrets case:** Phone (Messages) + **Locker** (the will + a letter)
  + Bank. *(the vault holds the motive.)*
- **Full-scale flagship:** Phone (all apps) + Bank + CCTV + Locker. *(save this for
  a big, twisty case — don't make every case this heavy.)*

More surfaces ≠ better. A tight 3-surface case with a clean breadcrumb chain beats
a bloated one. Empty apps are worse than absent ones.

---

## 3. Turning REAL cases into YOUR cases

Real crimes are the best source of *shape* — a believable motive, a clever method,
a genuine twist. But:

> ⚠️ **Fictionalize everything.** Change names, places, dates, jobs, and details.
> Never name or depict a real person, victim, or defendant — that's defamation and
> a store-policy problem. Take the *pattern*, invent the *people*.

**How to adapt:** read a real case → extract the **3 beats** (the secret, the
method, the tell that caught them) → rebuild it with new characters and map each
beat onto our systems:
- The *secret/motive* → hide it in the **locker** or **bank**.
- The *method* → your `methodOptions` (correct + tempting wrong ones).
- The *tell that caught them* → the **clue that breaks their lie** in interrogation.

Good real-world *shapes* to mine (fictionalized): staged accidents for insurance,
a double life exposed by a phone, a business partner cooking the books, a
poisoning disguised as illness, an alibi undone by a timestamp.

---

## 4. Setting & locale (your instinct is right)

- **Default to a broad, urban-noir setting** (a nameless big city, Western-ish
  names) for the widest audience. Most cases can live here.
- **Do fully-Indian cases** (names, places, cultural detail, festivals, family
  dynamics, local institutions) when you want to speak directly to Indian players
  — they'll feel *seen*, and the texture is rich (joint families, dowry pressure,
  property disputes, arranged-marriage tensions make excellent motives).
- **Keep a case internally consistent.** Don't mix a Western victim with Indian
  suspects unless the story is *about* that (e.g. an NRI returning home). Names,
  places, money (₹ vs $), and idioms should match the world.
- Tag each case's world in your notes so the art (portraits, signage, currency on
  the bank statement) matches — a ₹ statement in a "London" case breaks immersion.

**A simple portfolio plan:** a mix — mostly broad/Western noir for reach, a strong
thread of authentic Indian cases for connection. Let the daily rotation surface both.

---

## 5. The fill-in worksheet (copy this per case)

```
CASE TITLE:
SETTING/LOCALE:            (e.g. "unnamed coastal city, Western" | "Pune, India")
CASE NUMBER:               (any 3-digit)
DIFFICULTY (1–5):          EST. MINUTES:

THE TRUTH (write it first, one paragraph):
  Who did it, how, and WHY (a real human motive) —

VICTIM:
  Name / age / job / DOB (→ passcode DDMM):

SUSPECTS (1 guilty + 1–3 innocent):
  1) name / relation / GUILTY? / motive / alibi / voice(persona) / lie(s)
  2) …
  (Give each innocent a real motive + a solid alibi so accusing is a real choice.)

SURFACES USED (tick only what the plot needs):
  [ ] Phone — apps: [ ]Messages [ ]Photos [ ]Notes [ ]Calls [ ]Maps [ ]Browser
  [ ] Bank (PIN in note: ____)
  [ ] CCTV
  [ ] Locker (combination: ____ , found where: ____)

GATES:
  Phone passcode = DOB (____)   Bank PIN (____, in note: ____)   Locker (____)

THE CLUE BREADCRUMB CHAIN (each clue creates the question the next answers):
  A → B → C → D  (which are the 3–5 REQUIRED clues that prove WHO/HOW/WHY?)

INTERROGATION LIES (each: the lie → the clue that breaks it → the reveal):
  -

VERDICT:
  Correct method: ____   +2 tempting wrong methods: ____ , ____
  Correct motive: ____   +2 tempting wrong motives: ____ , ____
  Proving clues: ____

ENDINGS:
  Full (perfect):
  Partial (right person, weak case):
  Wrong (wrong person):

ART LIST: victim + each suspect portrait, photo clues, CCTV still, locker docs,
  wallpaper, cover — noir style, matching the locale.
```

---

## 6. Two quick concepts (fictional, for inspiration)

**A) "LAST ORDERS" — Western urban noir** *(the shipping case)*
Bar owner found dead. Phone (Messages + Photos) + Bank + CCTV. A business partner
skimming cash; the CCTV timestamp breaks his "I locked up and left" lie; the bank
shows the missing money. No locker needed.

**B) "THE INHERITANCE" — Indian, Pune** *(concept)*
A widow dies days before signing a new will. Phone (Messages) + **Locker** (the old
will + a lawyer's letter) + Bank (a large transfer to a nephew). Suspects: the
nephew (guilty — motive: cut from the new will), the devoted maid (innocent, but
was owed months of pay → red herring), the estranged son (innocent, alibi: out of
town, CCTV-confirmed). The locker combination is the widow's **wedding date**,
engraved on a photo frame in the gallery. The confession comes after the will +
the transfer break his lies, minutes before his lawyer arrives.

---

**Workflow:** pick ingredients here → write the truth + fill the worksheet →
expand into the JSON via [CASE_AUTHORING.md](CASE_AUTHORING.md) → run
`npx tsx scripts/validate-cases.ts` → I generate the art + publish.
