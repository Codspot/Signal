# Case-Bank

The **case-design brain** for SIGNAL. Same build as `suno.ai/lyric-bank`: a
**Memgraph** graph of design knowledge, exposed over **MCP** so an agent can both
read the craft and write back what it learns — plus a **3D React browser** to
look at it.

Where lyric-bank holds rhyme families and songwriting craft, this holds the
ingredients of a detective case: **motives, methods, the tell that breaks the
lie, surfaces, locks, suspect roles, red herrings, twists, locales, craft rules**
— and **archetypes** that wire them into whole plot skeletons.

It also tracks the cases we already shipped, so the next one does not repeat a
motive/method pair by accident.

Everything here is *design vocabulary*, not case text. The finished case JSON
still lives in `cases/<id>/case.json` and `src/data/cases/`, shaped by
`src/data/caseSchema.ts` — every `Surface` row carries its `schema_path` so the
two stay wired together.

## Layout

```
case-bank/
├─ data/                       # the source of truth (edit these, then reload)
│  ├─ motives.jsonl            # the WHY
│  ├─ methods.jsonl            # the HOW
│  ├─ tells.jsonl              # the detail that breaks the lie
│  ├─ clue_types.jsonl         # concrete clue shapes per surface
│  ├─ surfaces.jsonl           # phone/bank/cctv/locker/... + case-schema paths
│  ├─ locks.jsonl              # passcode / PIN / combination / evidence gates
│  ├─ suspect_roles.jsonl      # castable people + persona seeds
│  ├─ red_herrings.jsonl       # misdirection + how to defuse it fairly
│  ├─ twists.jsonl             # structural rug-pulls
│  ├─ locales.jsonl            # worlds: names, currency, texture, art notes
│  ├─ craft_rules.jsonl        # the rules a case must obey
│  ├─ puzzles.jsonl            # what the player DOES to earn a clue
│  ├─ chains.jsonl             # nested locks: a door behind a door
│  ├─ dossiers.jsonl           # the files on the suspects and the victim
│  ├─ deductions.jsonl         # Sherlock-style micro-deductions
│  ├─ corpus_*.jsonl           # mined from the Doyle canon (generated)
│  ├─ archetypes.jsonl         # whole plot skeletons
│  ├─ cases.jsonl              # what we already shipped
│  └─ links.jsonl              # free-form edges (PAIRS_WITH, COUNTERS…)
├─ scripts/
│  ├─ validate.py              # schema + every cross-reference resolves
│  ├─ loader.py                # JSONL → Memgraph (idempotent MERGE)
│  ├─ ingest_sherlock.py       # Doyle canon → deduction/hook/diction patterns
│  ├─ api.py                   # FastAPI graph server for the 3D UI
│  ├─ mcp_server.py            # MCP: read tools + draft_case + write-back memory
│  └─ test_tools.py            # smoke-test every MCP read tool
├─ ui/                         # React + react-force-graph-3d browser
├─ docs/SCHEMA.md              # field reference
├─ docker-compose.yml          # Memgraph + Memgraph Lab + API
└─ requirements.txt
```

## Quick start

```bash
cd case-bank
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env
docker compose up -d            # memgraph :7696 · lab :3007 · api :8006

python scripts/validate.py      # always run before loading
python scripts/ingest_sherlock.py  # optional: mine the Doyle canon (once)
python scripts/loader.py        # populate the graph
python scripts/test_tools.py    # verify every MCP tool still answers

cd ui && npm install && npm run dev   # 3D graph at http://localhost:5177
```

Ports are shifted so this never clashes with coalwren-bank (7688/3001/8000),
phonk-lab (7692/3003/8002) or lyric-bank (7694/3005/8004).

| what | where |
|------|-------|
| 3D case graph (ours) | http://localhost:5177 |
| Memgraph Lab (query console) | http://localhost:3007 |
| Graph API | http://localhost:8006 |

In Lab, try:
```cypher
MATCH (a:Archetype {status:'unused'})-[r]->(n) RETURN * LIMIT 60
```

## What the bank knows

Beyond the who/how/why, three layers exist to keep cases from feeling like
checklists:

- **Puzzles + chains** (`get_puzzles`, `get_chains`) — the door-behind-a-door.
  A number hidden in a gallery photo opens a vault app disguised as a calculator;
  the vault holds the locker key; the locker holds the second phone. Max three
  doors deep, and every door must be visible before it opens.
- **Dossiers** (`get_dossiers`) — the files on the *suspects*, not just the
  victim: signed statement, phone records with tower locations, financials,
  prior record. The statement is what a later clue breaks.
- **The Doyle canon** (`get_canon`) — 74 observation→inference moments, 60 story
  openings and the frequency of Doyle's "strangeness" register, mined by
  `ingest_sherlock.py` from the public-domain canon. Use it for texture and for
  how a case is *pitched*, never verbatim.

`schema_gaps()` lists everything the app cannot render yet, each with the exact
schema addition it needs — call it before designing around a mechanic.

### Sources

- [sherlock-holmes-complete-collection](https://www.kaggle.com/datasets/bengiefigueroa/sherlock-holmes-complete-collection)
  — 4 novels + 56 stories as plain text. This is the one `ingest_sherlock.py` uses.
- `burhanuddinmakra/sherlock-homes` is the same canon as a scanned PDF — nothing
  the text set does not already give us, so it is not ingested.
- The `grapeseed/sherlockgpt` notebook is a fine-tuning demo, not data.

## Designing a case with it

1. `shipped_cases()` — see what is burned already.
2. `get_archetypes(status="unused")` — or `fresh_combos()` for an unused
   motive x method pair to build a new archetype from.
3. `expand_archetype("ar-0004")` — the full recipe: motive, method, the tell,
   surfaces, cast, red herrings, twist, locale.
4. `draft_case("ar-0004", locale="lo-0002")` — a filled-in
   [CASE_DESIGN.md](../CASE_DESIGN.md) worksheet with the fair-play requirements
   already attached. **Write THE TRUTH paragraph into it yourself** (craft rule
   `cr-0001`) — the bank scaffolds, it does not write the case.
5. Expand into JSON per [CASE_AUTHORING.md](../CASE_AUTHORING.md), then
   `npx tsx scripts/validate-cases.ts` from the repo root.
6. `record_case(...)` — write it back so the archetype flips to `used` and the
   next design avoids it.

Anything learned along the way (a motive that played well, a tell that felt
cheap, a rule you had to invent) goes back in via `add_motive`, `add_tell`,
`add_craft_rule`, `add_archetype`, `link`. That write-back is the point of the
bank — it is memory, not a static document.

## Wire into Claude Code

```bash
claude mcp add case-bank -- /home/lenovo/Documents/OWN/SIGNAL/case-bank/.venv/bin/python \
  /home/lenovo/Documents/OWN/SIGNAL/case-bank/scripts/mcp_server.py
```

Memgraph must be running (`docker compose up -d`) for the tools to answer.

## Relationship to the docs

- [CASE_DESIGN.md](../CASE_DESIGN.md) — the human worksheet. `draft_case` fills it.
- [CASE_AUTHORING.md](../CASE_AUTHORING.md) — the exact JSON output.
- [GAME_SYSTEMS.md](../GAME_SYSTEMS.md) — how each system behaves in game.
- `src/data/caseSchema.ts` — the types. `surfaces.jsonl` carries the paths into it.

The bank is the layer above those: it holds the *choices* worth making before
any JSON exists, and remembers which ones we already spent.
