# Case-Bank Schema

Everything is JSONL (one JSON object per line) so it works as a graph, as RAG
context, or as a plain menu you read yourself. `data/` is the source of truth —
edit there, then `python scripts/validate.py && python scripts/loader.py`.

Every row needs a globally unique `id`. The validator checks that every
cross-reference (`motive`, `method`, `tell`, `surfaces`, …) actually resolves.

## Files

| file | label | what it holds |
|---|---|---|
| `motives.jsonl` | `:Motive` | the WHY, where it hides, how it reads on a device |
| `methods.jsonl` | `:Method` | the HOW, what it leaves behind, its tempting wrong answers |
| `tells.jsonl` | `:Tell` | the detail that breaks the lie + the reveal line |
| `clue_types.jsonl` | `:ClueType` | concrete clue shapes to plant, per surface |
| `surfaces.jsonl` | `:Surface` | phone/apps/bank/cctv/locker/interrogation/timeline/verdict |
| `locks.jsonl` | `:Lock` | passcode, bank PIN, locker combination, evidence-gated question |
| `suspect_roles.jsonl` | `:SuspectRole` | castable people + persona seeds |
| `red_herrings.jsonl` | `:RedHerring` | misdirection patterns + how to defuse them fairly |
| `twists.jsonl` | `:Twist` | structural rug-pulls and where they land in the data |
| `locales.jsonl` | `:Locale` | worlds: names, currency, texture, art notes |
| `craft_rules.jsonl` | `:CraftRule` | the rules a case must obey to play fair |
| `puzzles.jsonl` | `:Puzzle` | what the player DOES to earn a clue, + `schema_support` |
| `chains.jsonl` | `:Chain` | nested locks: ordered `steps`, `depth`, `payoff` |
| `dossiers.jsonl` | `:Dossier` | files on the suspects and the victim |
| `deductions.jsonl` | `:Deduction` | observation → inference, Sherlock-style |
| `corpus_deductions.jsonl` | `:CanonDeduction` | mined Doyle deduction moments (generated) |
| `corpus_hooks.jsonl` | `:CanonHook` | mined story openings (generated) |
| `corpus_diction.jsonl` | `:CanonDiction` | mined "strangeness" register (generated) |
| `archetypes.jsonl` | `:Archetype` | whole plot skeletons wiring all of the above |
| `cases.jsonl` | `:Case` | cases we shipped, so we stop repeating ourselves |
| `links.jsonl` | edges | free-form `{from, rel, to, note}` |

## Relationships

```
(Archetype)-[:USES_MOTIVE]->(Motive)      (Archetype)-[:USES_METHOD]->(Method)
(Archetype)-[:CAUGHT_BY]->(Tell)          (Archetype)-[:USES_SURFACE]->(Surface)
(Archetype)-[:CASTS]->(SuspectRole)       (Archetype)-[:MISDIRECTS_WITH]->(RedHerring)
(Archetype)-[:HAS_TWIST]->(Twist)         (Archetype)-[:FITS_LOCALE]->(Locale)
(Motive)-[:HIDES_IN]->(Surface)           (Method)-[:LEAVES]->(ClueType)
(Method)-[:CAUGHT_BY]->(Tell)             (Tell)-[:SURFACES_ON]->(Surface)
(ClueType)-[:SURFACES_ON]->(Surface)      (Surface)-[:LOCKED_BY]->(Lock)
(Lock)-[:GATES]->(Surface)                (SuspectRole)-[:TYPICAL_MOTIVE]->(Motive)
(RedHerring)-[:MISDIRECTS_TO]->(SuspectRole)
(Case)-[:FOLLOWS]->(Archetype) + USES_MOTIVE / USES_METHOD / CAUGHT_BY /
       SET_IN / USES_SURFACE / CASTS / CULPRIT_IS / HAS_TWIST
(Chain)-[:USES_PUZZLE]->(Puzzle)          (Chain)-[:USES_SURFACE]->(Surface)
(Puzzle|Dossier|Deduction)-[:SURFACES_ON]->(Surface)
(Archetype|Case)-[:USES_CHAIN]->(Chain)
free:  PAIRS_WITH · COUNTERS · REFRAMES · NEEDS · GOVERNS   (links.jsonl)
```

## Row shapes

### motives.jsonl
```json
{
  "id": "mo-0001",
  "name": "insurance payout",
  "category": "money",                    // money | secret | power | emotion
  "human_truth": "They are worth more dead than alive…",
  "pressure": "why it had to happen THIS week",
  "hides_in": ["bank", "locker", "phone.browser"],   // surface keys
  "reads_as": "what the player actually sees on the device",
  "locale_fit": ["western-noir", "india-metro"],
  "tags": ["classic", "fair"]
}
```

### methods.jsonl
```json
{
  "id": "me-0001",
  "name": "staged accident (fall)",
  "kind": "staged",                        // staged | quiet | violent
  "how_it_reads": "The scene says clumsy; the body says pushed.",
  "leaves": ["ct-0004", "ct-0009"],        // ClueType ids
  "needs_gap": "what access/time the killer required",
  "tempting_wrong": ["accidental fall", "heart attack"],  // verdict distractors
  "tells": ["te-0001"]                     // Tell ids that catch this method
}
```

### tells.jsonl
```json
{
  "id": "te-0001",
  "name": "timestamp contradiction",
  "breaks_lie": "'I left before it happened.'",
  "surface": "cctv",                       // surface key
  "clue_type": "ct-0011",
  "how_it_works": "Footage puts them at the door after they claim to have gone.",
  "reveal_line": "The camera says you were still there at 11:52.",
  "fairness": "what must be collectible for this to be fair"
}
```

### surfaces.jsonl
`key` is the join point everything else references, and `schema_path` maps it
onto the real SIGNAL case JSON (`src/data/caseSchema.ts`).
```json
{
  "id": "sf-0008", "key": "bank", "name": "Bank statement",
  "schema_path": "devices.bank", "required": "optional",
  "carries": "Hush money, a payout, a debt cleared, a hire fee.",
  "empty_smell": "Three transactions, one of them red.",
  "lock": "lk-0002"
}
```

### archetypes.jsonl
A whole plot skeleton. `chain` is the breadcrumb chain (craft rule cr-0003) and
`status` flips to `used` when `record_case` is called.
```json
{
  "id": "ar-0004", "name": "the will that was never signed",
  "logline": "A widow dies four days before signing a new will…",
  "motive": "mo-0002", "method": "me-0010", "tell": "te-0014",
  "surfaces": ["phone.messages", "locker", "bank"],
  "suspect_roles": ["sr-0010", "sr-0006"], "red_herrings": ["rh-0004"],
  "twist": "tw-0004", "locale_fit": ["lo-0002"],
  "difficulty": 4, "est_minutes": 25,
  "chain": "engraving gives the combination → the old will → the cancelled notary call",
  "beats": ["The appointment was for Friday", "…"],
  "status": "unused", "used_by": ""
}
```

### cases.jsonl
One row per case that exists in the game, pointing back at the real file.
```json
{
  "id": "last_orders", "title": "LAST ORDERS", "archetype": "ar-0001",
  "motive": "mo-0003", "method": "me-0001", "tell": "te-0001",
  "locale": "lo-0001", "surfaces": ["phone", "bank", "cctv"],
  "culprit_role": "sr-0002", "difficulty": 3, "status": "shipped",
  "source": "cases/last_orders/case.json"
}
```

### puzzles.jsonl / chains.jsonl
```json
{"id":"pz-0002","name":"the vault app","surface":"phone.vault",
 "player_action":"A locked app on the home screen…","yields":"code",
 "difficulty":2,"fairness":"The vault must be visible from the start.",
 "schema_support":"NEEDS — a vault app: {locked, pin, pinHint, items[]}"}

{"id":"ch-0001","name":"photo → vault → the second phone","depth":3,
 "puzzles":["pz-0001","pz-0002"],"surfaces":["phone.photos","phone.vault"],
 "steps":["A gallery photo hides a number…","That number opens the vault…"],
 "payoff":"The player earns the motive instead of being handed it."}
```
`schema_support` starting with `NEEDS` or `partial` means the app cannot render
it yet — `schema_gaps()` collects exactly those rows.

### corpus_*.jsonl (generated)
Written by `scripts/ingest_sherlock.py`; safe to delete and regenerate. Quotes
are capped at 280 characters and carry `{"source":"doyle-canon",
"public_domain":true}`. These are the only rows in the bank quoting an external
text, and they exist to teach phrasing — never to be pasted into a case.

## Hard rules
1. Every `id` is globally unique across all files.
2. Every reference must resolve — `validate.py` fails the load otherwise.
3. Surface references use the `key` (`bank`, `phone.notes`), never the `sf-` id.
4. Anything mined from a real crime is stored as a *pattern only* — no real
   names, dates, or places (craft rule `cr-0010`).
