#!/usr/bin/env python3
"""FastAPI graph server for the case-bank 3D UI.

Same shape as the lyric-bank / coalwren APIs: nodes+links JSON for
react-force-graph-3d, label counts, and search.

In docker: Dockerfile.api (container port 8000 -> host 8006).
"""
from __future__ import annotations

import os

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from neo4j import GraphDatabase

URI = os.getenv("MEMGRAPH_URI", "bolt://localhost:7696")
USER = os.getenv("MEMGRAPH_USER", "")
PW = os.getenv("MEMGRAPH_PASSWORD", "")

app = FastAPI(title="SIGNAL Case Bank API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

driver = GraphDatabase.driver(URI, auth=(USER, PW) if USER else None)

LABEL_COLORS = {
    # plot layer
    "Archetype": "#ff6b35",
    "Case": "#ffd166",
    "Twist": "#f472b6",
    "Chain": "#fb923c",
    # the why / how / caught
    "Motive": "#ef4444",
    "Method": "#fb7185",
    "Tell": "#22d3ee",
    # material layer
    "Surface": "#60a5fa",
    "ClueType": "#38bdf8",
    "Lock": "#a78bfa",
    "Puzzle": "#c084fc",
    "Dossier": "#2dd4bf",
    "Deduction": "#e879f9",
    # mined Doyle canon
    "CanonDeduction": "#d4c9a8",
    "CanonHook": "#b8ad8c",
    "CanonDiction": "#9c9270",
    # people layer
    "SuspectRole": "#4ade80",
    "RedHerring": "#84cc16",
    # world + craft
    "Locale": "#fbbf24",
    "CraftRule": "#94a3b8",
}

TITLE_PROP = {
    "Archetype": "name",
    "Case": "title",
    "Twist": "name",
    "Chain": "name",
    "Puzzle": "name",
    "Dossier": "name",
    "Deduction": "observation",
    "CanonDeduction": "story",
    "CanonHook": "story",
    "CanonDiction": "word",
    "Motive": "name",
    "Method": "name",
    "Tell": "name",
    "Surface": "name",
    "ClueType": "name",
    "Lock": "name",
    "SuspectRole": "name",
    "RedHerring": "name",
    "Locale": "name",
    "CraftRule": "topic",
}


def _node_payload(node) -> dict:
    labels = list(node.labels)
    label = labels[0] if labels else "Unknown"
    props = dict(node)
    return {
        "id": node.element_id,
        "label": label,
        "name": props.get(TITLE_PROP.get(label, "id")) or props.get("id") or label,
        "color": LABEL_COLORS.get(label, "#888888"),
        "props": props,
    }


@app.get("/health")
def health() -> dict:
    try:
        driver.verify_connectivity()
        return {"ok": True, "uri": URI}
    except Exception as exc:  # noqa: BLE001 — surfaced to the UI as-is
        return {"ok": False, "error": str(exc)}


@app.get("/graph")
def graph(label: str | None = Query(None), limit: int = Query(2000, le=8000)) -> dict:
    where = f"WHERE '{label}' IN labels(n) OR '{label}' IN labels(m)" if label else ""
    nodes: dict[str, dict] = {}
    links: list[dict] = []
    with driver.session() as s:
        for rec in s.run(f"MATCH (n)-[r]->(m) {where} RETURN n, r, m LIMIT {limit}"):
            n, r, m = rec["n"], rec["r"], rec["m"]
            for node in (n, m):
                p = _node_payload(node)
                nodes[p["id"]] = p
            links.append(
                {
                    "source": n.element_id,
                    "target": m.element_id,
                    "type": r.type,
                    "note": dict(r).get("note", ""),
                }
            )

        # Craft rules are deliberately unlinked reference rows — without this
        # second pass the UI would hide a whole layer of the bank.
        orphan_where = f"AND '{label}' IN labels(n)" if label else ""
        for rec in s.run(
            f"MATCH (n) WHERE degree(n) = 0 {orphan_where} RETURN n LIMIT {limit}"
        ):
            p = _node_payload(rec["n"])
            nodes[p["id"]] = p

    return {"nodes": list(nodes.values()), "links": links}


@app.get("/labels")
def labels() -> dict:
    out = {}
    with driver.session() as s:
        for lbl in LABEL_COLORS:
            n = s.run(f"MATCH (x:{lbl}) RETURN count(x) AS n").single()["n"]
            if n:
                out[lbl] = {"count": n, "color": LABEL_COLORS[lbl]}
    return out


@app.get("/search")
def search(q: str = Query(..., min_length=2), limit: int = 50) -> dict:
    cypher = """
        MATCH (n)
        WHERE toLower(coalesce(n.name,''))        CONTAINS toLower($q)
           OR toLower(coalesce(n.title,''))       CONTAINS toLower($q)
           OR toLower(coalesce(n.logline,''))     CONTAINS toLower($q)
           OR toLower(coalesce(n.rule,''))        CONTAINS toLower($q)
           OR toLower(coalesce(n.human_truth,'')) CONTAINS toLower($q)
           OR toLower(coalesce(n.how_it_reads,''))CONTAINS toLower($q)
           OR toLower(coalesce(n.pattern,''))     CONTAINS toLower($q)
           OR toLower(coalesce(n.texture,''))     CONTAINS toLower($q)
           OR toLower(coalesce(n.observation,'')) CONTAINS toLower($q)
           OR toLower(coalesce(n.player_action,''))CONTAINS toLower($q)
           OR toLower(coalesce(n.quote,''))       CONTAINS toLower($q)
        RETURN n LIMIT $limit
    """
    with driver.session() as s:
        return {
            "results": [_node_payload(rec["n"]) for rec in s.run(cypher, q=q, limit=limit)]
        }
