#!/usr/bin/env python3
"""Load the case-bank JSONL into Memgraph.

Memgraph speaks Bolt, so the neo4j driver works. Index syntax is
`CREATE INDEX ON :Label(prop)` (no named constraints), and auth is off for a
local bank.

Graph model
-----------
  (:Motive)      the WHY, with where it hides and how it reads
  (:Method)      the HOW, with what it leaves behind
  (:Tell)        the detail that breaks the lie
  (:ClueType)    a concrete clue shape, tied to a surface
  (:Surface)     an investigable device/app (maps to the SIGNAL case schema)
  (:Lock)        a gate (passcode / PIN / combination / evidence-gated question)
  (:SuspectRole) a castable person archetype
  (:RedHerring)  a misdirection pattern
  (:Twist)       a structural rug-pull
  (:Locale)      the world: names, currency, texture, art notes
  (:CraftRule)   how to write a case that plays fair
  (:Archetype)   a whole plot skeleton wiring the above together
  (:Case)        a case we actually shipped (so we can avoid repeating ourselves)

  (Archetype)-[:USES_MOTIVE|USES_METHOD|CAUGHT_BY|USES_SURFACE|CASTS
              |MISDIRECTS_WITH|HAS_TWIST|SET_IN]->(...)
  (Motive)-[:HIDES_IN]->(Surface)     (Method)-[:LEAVES]->(ClueType)
  (Tell)-[:SURFACES_ON]->(Surface)    (Tell)-[:USES_CLUE]->(ClueType)
  (ClueType)-[:SURFACES_ON]->(Surface)
  (Lock)-[:GATES]->(Surface)          (SuspectRole)-[:TYPICAL_MOTIVE]->(Motive)
  (RedHerring)-[:MISDIRECTS_TO]->(SuspectRole)   (Twist)-[:REQUIRES]->(any)
  (Case)-[:FOLLOWS]->(Archetype) + the same USES_* edges

Idempotent: MERGE everywhere, so re-running updates instead of duplicating.
Run:  python scripts/loader.py
"""
from __future__ import annotations

import json
import os
from pathlib import Path

from dotenv import load_dotenv
from neo4j import GraphDatabase

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
load_dotenv(ROOT / ".env")

URI = os.getenv("MEMGRAPH_URI", "bolt://localhost:7696")
USER = os.getenv("MEMGRAPH_USER", "")
PW = os.getenv("MEMGRAPH_PASSWORD", "")

# file -> label. Every row is MERGEd on its id and gets all its own fields.
FILES = {
    "motives.jsonl": "Motive",
    "methods.jsonl": "Method",
    "tells.jsonl": "Tell",
    "clue_types.jsonl": "ClueType",
    "surfaces.jsonl": "Surface",
    "locks.jsonl": "Lock",
    "suspect_roles.jsonl": "SuspectRole",
    "red_herrings.jsonl": "RedHerring",
    "twists.jsonl": "Twist",
    "locales.jsonl": "Locale",
    "craft_rules.jsonl": "CraftRule",
    "archetypes.jsonl": "Archetype",
    "cases.jsonl": "Case",
    "puzzles.jsonl": "Puzzle",
    "chains.jsonl": "Chain",
    "dossiers.jsonl": "Dossier",
    "deductions.jsonl": "Deduction",
    # mined from the Doyle canon by scripts/ingest_sherlock.py (optional)
    "corpus_deductions.jsonl": "CanonDeduction",
    "corpus_hooks.jsonl": "CanonHook",
    "corpus_diction.jsonl": "CanonDiction",
}

# (source file, field on the row, relationship, how to match the target)
#   "id"  -> target node matched on .id (any label)
#   "key" -> target node matched on .key (Surface)
EDGES = [
    ("motives.jsonl", "hides_in", "HIDES_IN", "key"),
    ("methods.jsonl", "leaves", "LEAVES", "id"),
    ("methods.jsonl", "tells", "CAUGHT_BY", "id"),
    ("tells.jsonl", "surface", "SURFACES_ON", "key"),
    ("tells.jsonl", "clue_type", "USES_CLUE", "id"),
    ("clue_types.jsonl", "surface", "SURFACES_ON", "key"),
    ("surfaces.jsonl", "lock", "LOCKED_BY", "id"),
    ("locks.jsonl", "gates", "GATES", "key"),
    ("suspect_roles.jsonl", "typical_motive", "TYPICAL_MOTIVE", "id"),
    ("red_herrings.jsonl", "misdirects_to", "MISDIRECTS_TO", "id"),
    ("twists.jsonl", "requires", "REQUIRES", "id"),
    ("archetypes.jsonl", "motive", "USES_MOTIVE", "id"),
    ("archetypes.jsonl", "method", "USES_METHOD", "id"),
    ("archetypes.jsonl", "tell", "CAUGHT_BY", "id"),
    ("archetypes.jsonl", "surfaces", "USES_SURFACE", "key"),
    ("archetypes.jsonl", "suspect_roles", "CASTS", "id"),
    ("archetypes.jsonl", "red_herrings", "MISDIRECTS_WITH", "id"),
    ("archetypes.jsonl", "twist", "HAS_TWIST", "id"),
    ("archetypes.jsonl", "locale_fit", "FITS_LOCALE", "id"),
    ("cases.jsonl", "archetype", "FOLLOWS", "id"),
    ("cases.jsonl", "motive", "USES_MOTIVE", "id"),
    ("cases.jsonl", "method", "USES_METHOD", "id"),
    ("cases.jsonl", "tell", "CAUGHT_BY", "id"),
    ("cases.jsonl", "locale", "SET_IN", "id"),
    ("cases.jsonl", "surfaces", "USES_SURFACE", "key"),
    ("cases.jsonl", "suspect_roles", "CASTS", "id"),
    ("cases.jsonl", "culprit_role", "CULPRIT_IS", "id"),
    ("cases.jsonl", "twist", "HAS_TWIST", "id"),
    ("puzzles.jsonl", "surface", "SURFACES_ON", "key"),
    ("chains.jsonl", "puzzles", "USES_PUZZLE", "id"),
    ("chains.jsonl", "surfaces", "USES_SURFACE", "key"),
    ("dossiers.jsonl", "surface", "SURFACES_ON", "key"),
    ("deductions.jsonl", "surface", "SURFACES_ON", "key"),
    ("archetypes.jsonl", "chains", "USES_CHAIN", "id"),
    ("cases.jsonl", "chains", "USES_CHAIN", "id"),
]


def read_jsonl(name: str) -> list[dict]:
    path = DATA / name
    if not path.exists():
        return []
    return [
        json.loads(line)
        for line in path.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]


def load(session) -> tuple[int, int]:
    for label in set(FILES.values()):
        session.run(f"CREATE INDEX ON :{label}(id)")
    session.run("CREATE INDEX ON :Surface(key)")

    # ── nodes ───────────────────────────────────────────────────────────────
    nodes = 0
    for fname, label in FILES.items():
        for row in read_jsonl(fname):
            # Memgraph stores lists fine; drop empty strings so the UI's detail
            # panel does not render blank rows.
            props = {k: v for k, v in row.items() if v not in ("", [], None)}
            session.run(
                f"MERGE (n:{label} {{id:$id}}) SET n += $props",
                id=row["id"],
                props=props,
            )
            nodes += 1

    # ── edges declared as fields on a row ───────────────────────────────────
    edges = 0
    for fname, field, rel, match_on in EDGES:
        for row in read_jsonl(fname):
            targets = row.get(field) or []
            if isinstance(targets, str):
                targets = [targets]
            for target in targets:
                if not target:
                    continue
                res = session.run(
                    f"""
                    MATCH (a {{id:$aid}})
                    MATCH (b) WHERE b.{match_on} = $target
                    MERGE (a)-[:{rel}]->(b)
                    RETURN 1 AS ok
                    """,
                    aid=row["id"],
                    target=target,
                )
                if res.data():
                    edges += 1

    # ── free-form edges (links.jsonl) ───────────────────────────────────────
    for link in read_jsonl("links.jsonl"):
        rel = link["rel"].upper().replace(" ", "_")
        res = session.run(
            f"""
            MATCH (a {{id:$from}})
            MATCH (b {{id:$to}})
            MERGE (a)-[r:{rel}]->(b)
            SET r.note = $note
            RETURN 1 AS ok
            """,
            **{"from": link["from"], "to": link["to"], "note": link.get("note", "")},
        )
        if res.data():
            edges += 1

    return nodes, edges


if __name__ == "__main__":
    driver = GraphDatabase.driver(URI, auth=(USER, PW) if USER else None)
    with driver.session() as s:
        n, e = load(s)
    print(f"Loaded {n} nodes and {e} relationships into {URI}")
