#!/usr/bin/env python3
"""case-bank MCP server.

Exposes the Memgraph case-design graph to any MCP client (Claude Code, an
authoring agent) as callable tools. The read tools answer "what can this case be
made of"; `draft_case` assembles a filled-in worksheet; the `add_*` / `record_case`
tools are the memory — whatever we learn writing a case gets written back.

Run (stdio):  python scripts/mcp_server.py
Register in Claude Code: see README.md "Wire into Claude Code".
"""
from __future__ import annotations

import os
from pathlib import Path

from dotenv import load_dotenv
try:  # mcp 1.x
    from mcp.server.fastmcp import FastMCP
except ImportError:  # mcp 2.x renamed FastMCP -> MCPServer
    from mcp.server.mcpserver import MCPServer as FastMCP
from neo4j import GraphDatabase

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")

URI = os.getenv("MEMGRAPH_URI", "bolt://localhost:7696")
USER = os.getenv("MEMGRAPH_USER", "")
PW = os.getenv("MEMGRAPH_PASSWORD", "")

driver = GraphDatabase.driver(URI, auth=(USER, PW) if USER else None)
mcp = FastMCP("case-bank")


def q(cypher: str, **params) -> list[dict]:
    with driver.session() as s:
        return [r.data() for r in s.run(cypher, **params)]


def _one(cypher: str, **params) -> dict | None:
    rows = q(cypher, **params)
    return rows[0] if rows else None


# ─────────────────────────── READ: ingredients ──────────────────────────── #


@mcp.tool()
def get_motives(category: str = "", surface: str = "", locale: str = "") -> list[dict]:
    """The WHY menu. Filter by `category` (money|secret|power|emotion), by the
    `surface` it hides in (e.g. 'locker', 'bank', 'phone.messages'), or by
    `locale` id (e.g. 'lo-0002' for the Indian-town world)."""
    where, params = [], {}
    if category:
        where.append("m.category = $category")
        params["category"] = category
    if surface:
        where.append("exists((m)-[:HIDES_IN]->(:Surface {key:$surface}))")
        params["surface"] = surface
    if locale:
        where.append("$locale IN m.locale_fit")
        params["locale"] = locale
    clause = ("WHERE " + " AND ".join(where)) if where else ""
    return q(
        f"""
        MATCH (m:Motive) {clause}
        OPTIONAL MATCH (m)-[:HIDES_IN]->(s:Surface)
        RETURN m.id AS id, m.name AS name, m.category AS category,
               m.human_truth AS human_truth, m.pressure AS pressure,
               m.reads_as AS reads_as, collect(s.key) AS hides_in
        LIMIT 30
        """,
        **params,
    )


@mcp.tool()
def get_methods(kind: str = "", motive: str = "") -> list[dict]:
    """The HOW menu. `kind` = staged|quiet|violent. `motive` = a motive id, to get
    the methods that historically pair with it (via PAIRS_WITH)."""
    if motive:
        return q(
            """
            MATCH (mo:Motive {id:$motive})-[:PAIRS_WITH]->(me:Method)
            RETURN me.id AS id, me.name AS name, me.kind AS kind,
                   me.how_it_reads AS how_it_reads, me.needs_gap AS needs_gap,
                   me.tempting_wrong AS tempting_wrong
            """,
            motive=motive,
        )
    clause = "WHERE me.kind = $kind" if kind else ""
    return q(
        f"""
        MATCH (me:Method) {clause}
        OPTIONAL MATCH (me)-[:CAUGHT_BY]->(t:Tell)
        RETURN me.id AS id, me.name AS name, me.kind AS kind,
               me.how_it_reads AS how_it_reads, me.needs_gap AS needs_gap,
               me.tempting_wrong AS tempting_wrong, collect(t.name) AS caught_by
        LIMIT 30
        """,
        **({"kind": kind} if kind else {}),
    )


@mcp.tool()
def get_tells(surface: str = "", method: str = "") -> list[dict]:
    """The detail that breaks the lie. Filter by `surface` key or by `method` id.
    Every case needs one of these as its climax clue."""
    where, params = [], {}
    if surface:
        where.append("t.surface = $surface")
        params["surface"] = surface
    if method:
        where.append("exists((:Method {id:$method})-[:CAUGHT_BY]->(t))")
        params["method"] = method
    clause = ("WHERE " + " AND ".join(where)) if where else ""
    return q(
        f"""
        MATCH (t:Tell) {clause}
        RETURN t.id AS id, t.name AS name, t.breaks_lie AS breaks_lie,
               t.surface AS surface, t.how_it_works AS how_it_works,
               t.reveal_line AS reveal_line, t.fairness AS fairness
        LIMIT 30
        """,
        **params,
    )


@mcp.tool()
def get_surfaces(key: str = "") -> list[dict]:
    """The investigable surfaces and what each one is FOR, with the SIGNAL case
    schema path and the smell of an empty one. `key` filters (e.g. 'bank')."""
    clause = "WHERE s.key STARTS WITH $key" if key else ""
    return q(
        f"""
        MATCH (s:Surface) {clause}
        OPTIONAL MATCH (s)-[:LOCKED_BY]->(l:Lock)
        RETURN s.key AS key, s.name AS name, s.required AS required,
               s.carries AS carries, s.empty_smell AS empty_smell,
               s.schema_path AS schema_path, collect(l.name) AS locks
        """,
        **({"key": key} if key else {}),
    )


@mcp.tool()
def get_clue_types(surface: str = "", proves: str = "") -> list[dict]:
    """Concrete clue shapes to plant. `surface` = a surface key,
    `proves` = motive|method|presence|intent|connection|gate."""
    where, params = [], {}
    if surface:
        where.append("c.surface = $surface")
        params["surface"] = surface
    if proves:
        where.append("c.proves = $proves")
        params["proves"] = proves
    clause = ("WHERE " + " AND ".join(where)) if where else ""
    return q(
        f"""
        MATCH (c:ClueType) {clause}
        RETURN c.id AS id, c.name AS name, c.surface AS surface,
               c.proves AS proves, c.example AS example,
               c.authoring_note AS authoring_note
        LIMIT 30
        """,
        **params,
    )


@mcp.tool()
def get_locks() -> list[dict]:
    """Every gate pattern with its schema field, where the code should come from,
    and the fair-play rule attached to it."""
    return q(
        """
        MATCH (l:Lock)
        RETURN l.id AS id, l.name AS name, l.gates AS gates,
               l.schema_field AS schema_field, l.code_source AS code_source,
               l.fairness AS fairness, l.variation AS variation
        """
    )


@mcp.tool()
def get_suspect_roles(guilty_fit: str = "") -> list[dict]:
    """Castable people. `guilty_fit` = high|medium|low — 'low' rows are your best
    red herrings, 'high' rows carry a case as the culprit."""
    clause = "WHERE r.guilty_fit = $g" if guilty_fit else ""
    return q(
        f"""
        MATCH (r:SuspectRole) {clause}
        OPTIONAL MATCH (r)-[:TYPICAL_MOTIVE]->(m:Motive)
        RETURN r.id AS id, r.name AS name, r.relation AS relation,
               r.typical_alibi AS typical_alibi, r.persona_seed AS persona_seed,
               r.guilty_fit AS guilty_fit, r.innocent_use AS innocent_use,
               collect(m.name) AS typical_motive
        """,
        **({"g": guilty_fit} if guilty_fit else {}),
    )


@mcp.tool()
def get_red_herrings() -> list[dict]:
    """Misdirection patterns, each with how to defuse it fairly."""
    return q(
        """
        MATCH (h:RedHerring)
        OPTIONAL MATCH (h)-[:MISDIRECTS_TO]->(r:SuspectRole)
        RETURN h.id AS id, h.name AS name, h.pattern AS pattern,
               h.defuse AS defuse, h.why_it_works AS why_it_works,
               h.overuse_warning AS overuse_warning, collect(r.name) AS misdirects_to
        """
    )


@mcp.tool()
def get_twists() -> list[dict]:
    """Structural rug-pulls, with where each one lands in the case data."""
    return q(
        """
        MATCH (t:Twist)
        RETURN t.id AS id, t.name AS name, t.how AS how,
               t.where_it_lands AS where_it_lands,
               t.authoring_note AS authoring_note, t.overuse_warning AS overuse_warning
        """
    )


@mcp.tool()
def get_locales(world: str = "") -> list[dict]:
    """Settings, with names, currency, texture and art notes so the assets match
    the writing. `world` = western|india|mixed."""
    clause = "WHERE l.world = $world" if world else ""
    return q(
        f"""
        MATCH (l:Locale) {clause}
        RETURN l.id AS id, l.name AS name, l.world AS world,
               l.currency AS currency, l.names AS names, l.texture AS texture,
               l.institutions AS institutions, l.art_notes AS art_notes,
               l.use_when AS use_when
        """,
        **({"world": world} if world else {}),
    )


@mcp.tool()
def get_craft_rules(topic: str = "") -> list[dict]:
    """The rules a SIGNAL case must obey. `topic` = foundation|fair-play|chain|
    suspects|interrogation|surfaces|verdict|timeline|ethics|pacing|emotion|art|gates."""
    clause = "WHERE c.topic = $topic" if topic else ""
    return q(
        f"""
        MATCH (c:CraftRule) {clause}
        RETURN c.id AS id, c.topic AS topic, c.rule AS rule, c.why AS why,
               c.good AS good, c.bad AS bad ORDER BY c.topic
        """,
        **({"topic": topic} if topic else {}),
    )


@mcp.tool()
def get_puzzles(surface: str = "", yields: str = "", max_difficulty: int = 0) -> list[dict]:
    """Puzzle mechanics — what the player actually DOES to earn a clue.
    `yields` = code|evidence|message|contradiction|presence|location|connection.
    Check `schema_support`: rows marked NEEDS require app work first."""
    where, params = [], {}
    if surface:
        where.append("p.surface = $surface")
        params["surface"] = surface
    if yields:
        where.append("p.yields = $yields")
        params["yields"] = yields
    if max_difficulty:
        where.append("p.difficulty <= $maxd")
        params["maxd"] = max_difficulty
    clause = ("WHERE " + " AND ".join(where)) if where else ""
    return q(
        f"""
        MATCH (p:Puzzle) {clause}
        RETURN p.id AS id, p.name AS name, p.surface AS surface,
               p.player_action AS player_action, p.yields AS yields,
               p.difficulty AS difficulty, p.fairness AS fairness,
               p.schema_support AS schema_support, p.example AS example
        ORDER BY p.difficulty
        """,
        **params,
    )


@mcp.tool()
def get_chains(min_depth: int = 0) -> list[dict]:
    """Nested lock chains — a puzzle whose answer opens the next door, two or
    three deep (photo -> vault app -> second phone). This is what makes a case
    feel like Sherlock instead of a checklist. `min_depth` filters."""
    clause = "WHERE c.depth >= $d" if min_depth else ""
    return q(
        f"""
        MATCH (c:Chain) {clause}
        OPTIONAL MATCH (c)-[:USES_PUZZLE]->(p:Puzzle)
        RETURN c.id AS id, c.name AS name, c.depth AS depth, c.steps AS steps,
               c.payoff AS payoff, c.difficulty AS difficulty,
               c.why_it_thrills AS why_it_thrills, c.surfaces AS surfaces,
               collect(p.name) AS puzzles
        ORDER BY depth DESC
        """,
        **({"d": min_depth} if min_depth else {}),
    )


@mcp.tool()
def get_dossiers(about: str = "") -> list[dict]:
    """The files the detective reads ABOUT people — suspect record, phone
    records, financials, signed statement, and the victim's file.
    `about` = suspect|victim."""
    clause = "WHERE d.about = $about" if about else ""
    return q(
        f"""
        MATCH (d:Dossier) {clause}
        RETURN d.id AS id, d.name AS name, d.surface AS surface,
               d.about AS about, d.contains AS contains, d.reveals AS reveals,
               d.when_to_include AS when_to_include, d.example AS example,
               d.schema_support AS schema_support
        """,
        **({"about": about} if about else {}),
    )


@mcp.tool()
def get_deductions(surface: str = "") -> list[dict]:
    """Sherlock-style micro-deductions: a small physical observation and what it
    lets the detective conclude. Use these as the texture between the big clues."""
    clause = "WHERE d.surface = $surface" if surface else ""
    return q(
        f"""
        MATCH (d:Deduction) {clause}
        RETURN d.id AS id, d.observation AS observation, d.inference AS inference,
               d.surface AS surface, d.how_to_present AS how_to_present,
               d.fairness AS fairness
        """,
        **({"surface": surface} if surface else {}),
    )


@mcp.tool()
def get_canon(kind: str = "deduction", observes: str = "", limit: int = 20) -> list[dict]:
    """Patterns mined from the Sherlock Holmes canon (public domain, quotes
    capped). `kind` = deduction | hook | diction.
      deduction — observation-to-inference moments; `observes` filters by the
                  physical detail ('mud', 'cuff', 'ash', 'handwriting'…)
      hook      — how a story opens and makes you want the case
      diction   — the register of strangeness that makes an ordinary event
                  feel worth investigating, with frequencies
    Use these for TEXTURE and phrasing, never verbatim in a case."""
    if kind.startswith("hook"):
        return q(
            "MATCH (h:CanonHook) RETURN h.story AS story, h.quote AS quote, "
            "h.strangeness AS strangeness LIMIT $limit",
            limit=limit,
        )
    if kind.startswith("dic"):
        return q(
            "MATCH (d:CanonDiction) RETURN d.word AS word, d.count AS count, "
            "d.example AS example ORDER BY count DESC LIMIT $limit",
            limit=limit,
        )
    clause = "WHERE $o IN d.observes" if observes else ""
    return q(
        f"""
        MATCH (d:CanonDeduction) {clause}
        RETURN d.story AS story, d.quote AS quote, d.observes AS observes,
               d.marker AS marker LIMIT $limit
        """,
        **({"o": observes, "limit": limit} if observes else {"limit": limit}),
    )


@mcp.tool()
def schema_gaps() -> list[dict]:
    """Everything in the bank the app cannot render yet, each with the exact
    schema addition it needs. Call before designing a case around a mechanic so
    you do not write something unplayable."""
    rows = q(
        """
        MATCH (n)
        WHERE n.schema_support IS NOT NULL
        RETURN n.id AS id, coalesce(n.name, n.observation) AS name,
               labels(n)[0] AS kind, n.surface AS surface,
               n.schema_support AS needs
        """
    )
    return [r for r in rows if not r["needs"].startswith("exists")]


# ───────────────────────────── READ: plots ──────────────────────────────── #


@mcp.tool()
def get_archetypes(
    status: str = "", locale: str = "", max_difficulty: int = 0, motive: str = ""
) -> list[dict]:
    """Whole plot skeletons. `status` = unused|used (start with 'unused'),
    `locale` = a locale id, `max_difficulty` 1-5, `motive` = a motive id."""
    where, params = [], {}
    if status:
        where.append("a.status = $status")
        params["status"] = status
    if locale:
        where.append("$locale IN a.locale_fit")
        params["locale"] = locale
    if max_difficulty:
        where.append("a.difficulty <= $maxd")
        params["maxd"] = max_difficulty
    if motive:
        where.append("a.motive = $motive")
        params["motive"] = motive
    clause = ("WHERE " + " AND ".join(where)) if where else ""
    return q(
        f"""
        MATCH (a:Archetype) {clause}
        RETURN a.id AS id, a.name AS name, a.logline AS logline,
               a.difficulty AS difficulty, a.est_minutes AS est_minutes,
               a.surfaces AS surfaces, a.chain AS chain, a.status AS status,
               a.used_by AS used_by
        ORDER BY a.difficulty
        """,
        **params,
    )


@mcp.tool()
def expand_archetype(id: str) -> dict:
    """Everything an archetype is made of, resolved: motive, method, tell,
    surfaces, cast, red herrings, twist, locales, plus the beats and the chain.
    This is the tool to call right before drafting a case."""
    a = _one(
        """
        MATCH (a:Archetype {id:$id})
        RETURN a.id AS id, a.name AS name, a.logline AS logline,
               a.chain AS chain, a.beats AS beats, a.difficulty AS difficulty,
               a.est_minutes AS est_minutes, a.status AS status, a.used_by AS used_by
        """,
        id=id,
    )
    if not a:
        return {"error": f"no archetype '{id}'"}
    rel = lambda r, ret: q(  # noqa: E731 — tiny local helper
        f"MATCH (:Archetype {{id:$id}})-[:{r}]->(n) RETURN {ret}", id=id
    )
    a["motive"] = rel("USES_MOTIVE", "n.name AS name, n.human_truth AS human_truth, n.pressure AS pressure, n.id AS id")
    a["method"] = rel("USES_METHOD", "n.name AS name, n.how_it_reads AS how_it_reads, n.tempting_wrong AS tempting_wrong, n.id AS id")
    a["tell"] = rel("CAUGHT_BY", "n.name AS name, n.breaks_lie AS breaks_lie, n.reveal_line AS reveal_line, n.fairness AS fairness, n.id AS id")
    a["surfaces"] = rel("USES_SURFACE", "n.key AS key, n.carries AS carries, n.schema_path AS schema_path")
    a["cast"] = rel("CASTS", "n.name AS name, n.relation AS relation, n.persona_seed AS persona_seed, n.typical_alibi AS typical_alibi, n.guilty_fit AS guilty_fit")
    a["red_herrings"] = rel("MISDIRECTS_WITH", "n.name AS name, n.pattern AS pattern, n.defuse AS defuse")
    a["twist"] = rel("HAS_TWIST", "n.name AS name, n.how AS how, n.where_it_lands AS where_it_lands")
    a["chains"] = rel("USES_CHAIN", "n.id AS id, n.name AS name, n.depth AS depth, n.steps AS steps, n.payoff AS payoff")
    a["locales"] = rel("FITS_LOCALE", "n.id AS id, n.name AS name, n.currency AS currency, n.texture AS texture, n.art_notes AS art_notes")
    return a


@mcp.tool()
def shipped_cases() -> list[dict]:
    """Every case already written, with the ingredients it burned — check this
    before designing so the next case does not repeat a motive/method pair."""
    return q(
        """
        MATCH (c:Case)
        OPTIONAL MATCH (c)-[:USES_MOTIVE]->(mo:Motive)
        OPTIONAL MATCH (c)-[:USES_METHOD]->(me:Method)
        OPTIONAL MATCH (c)-[:SET_IN]->(l:Locale)
        RETURN c.id AS id, c.title AS title, c.status AS status,
               c.difficulty AS difficulty, c.surfaces AS surfaces,
               c.source AS source, collect(DISTINCT mo.name) AS motive,
               collect(DISTINCT me.name) AS method, collect(DISTINCT l.name) AS locale
        """
    )


@mcp.tool()
def fresh_combos(limit: int = 12) -> list[dict]:
    """Motive x method pairs that no shipped case has used yet — the fastest way
    to find a case that will not feel like a repeat. Pairs the bank explicitly
    endorses (PAIRS_WITH) come first."""
    used = {
        (r["mo"], r["me"])
        for r in q(
            "MATCH (c:Case)-[:USES_MOTIVE]->(mo:Motive) "
            "MATCH (c)-[:USES_METHOD]->(me:Method) "
            "RETURN mo.id AS mo, me.id AS me"
        )
    }
    endorsed = {
        (r["mo"], r["me"])
        for r in q(
            "MATCH (mo:Motive)-[:PAIRS_WITH]->(me:Method) RETURN mo.id AS mo, me.id AS me"
        )
    }
    motives = q("MATCH (m:Motive) RETURN m.id AS id, m.name AS name, m.category AS category")
    methods = q("MATCH (m:Method) RETURN m.id AS id, m.name AS name, m.kind AS kind")

    out = []
    for mo in motives:
        for me in methods:
            pair = (mo["id"], me["id"])
            if pair in used:
                continue
            out.append(
                {
                    "motive_id": mo["id"],
                    "motive": mo["name"],
                    "category": mo["category"],
                    "method_id": me["id"],
                    "method": me["name"],
                    "kind": me["kind"],
                    "endorsed": pair in endorsed,
                }
            )
    out.sort(key=lambda r: not r["endorsed"])
    return out[:limit]


@mcp.tool()
def draft_case(archetype: str, locale: str = "", title: str = "") -> str:
    """Fill the CASE_DESIGN.md worksheet from an archetype (and optionally a
    locale id). Returns markdown to write THE TRUTH into — it is a scaffold with
    the fair-play requirements already attached, not a finished case."""
    a = expand_archetype(archetype)
    if "error" in a:
        return a["error"]
    loc = (
        _one(
            "MATCH (l:Locale {id:$id}) RETURN l.name AS name, l.currency AS currency, "
            "l.names AS names, l.texture AS texture, l.art_notes AS art_notes",
            id=locale,
        )
        if locale
        else (a["locales"][0] if a["locales"] else {})
    ) or {}
    first = lambda rows, key, dflt="": (rows[0].get(key) if rows else dflt) or dflt  # noqa: E731

    lines = [
        f"CASE TITLE: {title or '(name it after the object that breaks the case)'}",
        f"ARCHETYPE: {a['name']} — {a['logline']}",
        f"SETTING: {loc.get('name','(pick a locale)')} · currency {loc.get('currency','?')}",
        f"  names: {loc.get('names','')}",
        f"  texture: {loc.get('texture','')}",
        f"DIFFICULTY: {a['difficulty']}   EST. MINUTES: {a['est_minutes']}",
        "",
        "THE TRUTH (write this FIRST, one paragraph — who, how, why):",
        f"  motive: {first(a['motive'],'name')} — {first(a['motive'],'human_truth')}",
        f"  pressure (why now): {first(a['motive'],'pressure')}",
        f"  method: {first(a['method'],'name')} — {first(a['method'],'how_it_reads')}",
        "  >>> ",
        "",
        "VICTIM: name / age / job / DOB (-> phone passcode DDMM):",
        "",
        "SUSPECTS (1 guilty + 1-3 innocent, each with a real motive AND an alibi):",
    ]
    for c in a["cast"]:
        lines.append(
            f"  - {c['name']} ({c['relation']}) · guilty-fit {c['guilty_fit']}"
        )
        lines.append(f"      alibi: {c['typical_alibi']}")
        lines.append(f"      persona: {c['persona_seed']}")
    lines += ["", "SURFACES USED (only what the plot needs):"]
    for s in a["surfaces"]:
        lines.append(f"  [x] {s['key']:<16} -> {s['schema_path']}  ({s['carries']})")
    lines += [
        "",
        "GATES (every code must be findable in-world BEFORE the lock):",
        "  phone passcode = victim DOB (____)  bank PIN (____ in a note)  locker (____)",
        "",
        f"THE CHAIN (each clue creates the question the next answers):\n  {a['chain']}",
        "",
        "NESTED PUZZLE CHAIN (the door-behind-a-door — keep it <= 3 deep):",
        *[
            line
            for c in a["chains"]
            for line in [f"  [{c['id']}] {c['name']}  (depth {c['depth']})"]
            + [f"     {i+1}. {st}" for i, st in enumerate(c["steps"] or [])]
            + [f"     payoff: {c['payoff']}"]
        ],
        "",
        "SUSPECT DOSSIERS (one file per suspect — the baseline every clue is read against):",
        "  [ ] personal file  [ ] signed statement  [ ] phone records"
        "  [ ] financials  [ ] prior record  [ ] employment",
        "  give exactly one suspect a prior record, and make it an innocent one at least half the time",
        "",
        f"THE CLUE THAT BREAKS IT: {first(a['tell'],'name')}",
        f"  breaks the lie: {first(a['tell'],'breaks_lie')}",
        f"  reveal line: {first(a['tell'],'reveal_line')}",
        f"  fair only if: {first(a['tell'],'fairness')}",
        "",
        "RED HERRINGS:",
    ]
    for h in a["red_herrings"]:
        lines.append(f"  - {h['name']}: {h['pattern']}")
        lines.append(f"      defused by: {h['defuse']}")
    if a["twist"]:
        lines += [
            "",
            f"TWIST: {first(a['twist'],'name')} — {first(a['twist'],'how')}",
            f"  lands in: {first(a['twist'],'where_it_lands')}",
        ]
    lines += [
        "",
        "VERDICT:",
        f"  correct method: {first(a['method'],'name')}",
        f"  tempting wrong methods: {', '.join(first(a['method'],'tempting_wrong',[]) or [])}",
        f"  correct motive: {first(a['motive'],'name')}",
        "  tempting wrong motives: ____ , ____   (each must be supported by something the player saw)",
        "  proving clues: ____ , ____ , ____",
        "",
        "ENDINGS: full / partial (right person, weak case) / wrong",
        "",
        "BEATS:",
    ]
    lines += [f"  {i+1}. {b}" for i, b in enumerate(a["beats"] or [])]
    lines += [
        "",
        f"ART LIST ({loc.get('art_notes','match the locale')}): victim + each suspect "
        "portrait, photo clues, CCTV still, locker documents, wallpaper, cover.",
        "",
        "NEXT: expand into JSON per CASE_AUTHORING.md, then "
        "`npx tsx scripts/validate-cases.ts`.",
    ]
    return "\n".join(lines)


# ───────────────────────────── WRITE: memory ─────────────────────────────── #


def _upsert(label: str, id: str, props: dict) -> str:
    props = {k: v for k, v in props.items() if v not in ("", [], None)}
    q(f"MERGE (n:{label} {{id:$id}}) SET n += $props", id=id, props=props)
    return f"{label} {id} saved."


@mcp.tool()
def add_motive(
    id: str,
    name: str,
    category: str,
    human_truth: str,
    pressure: str = "",
    hides_in: list[str] | None = None,
    reads_as: str = "",
    locale_fit: list[str] | None = None,
) -> str:
    """Remember a new WHY. `category` = money|secret|power|emotion. `hides_in` =
    surface keys. Also links it to those surfaces."""
    out = _upsert(
        "Motive",
        id,
        {
            "name": name,
            "category": category,
            "human_truth": human_truth,
            "pressure": pressure,
            "reads_as": reads_as,
            "hides_in": hides_in or [],
            "locale_fit": locale_fit or [],
        },
    )
    for key in hides_in or []:
        q(
            "MATCH (m:Motive {id:$id}) MATCH (s:Surface {key:$key}) "
            "MERGE (m)-[:HIDES_IN]->(s)",
            id=id,
            key=key,
        )
    return out


@mcp.tool()
def add_method(
    id: str,
    name: str,
    kind: str,
    how_it_reads: str,
    needs_gap: str = "",
    tempting_wrong: list[str] | None = None,
) -> str:
    """Remember a new HOW. `kind` = staged|quiet|violent. `tempting_wrong` are the
    distractor options for the verdict dropdown."""
    return _upsert(
        "Method",
        id,
        {
            "name": name,
            "kind": kind,
            "how_it_reads": how_it_reads,
            "needs_gap": needs_gap,
            "tempting_wrong": tempting_wrong or [],
        },
    )


@mcp.tool()
def add_tell(
    id: str,
    name: str,
    breaks_lie: str,
    surface: str,
    how_it_works: str,
    reveal_line: str = "",
    fairness: str = "",
) -> str:
    """Remember a new detail-that-breaks-the-lie, linked to the surface it lives on."""
    out = _upsert(
        "Tell",
        id,
        {
            "name": name,
            "breaks_lie": breaks_lie,
            "surface": surface,
            "how_it_works": how_it_works,
            "reveal_line": reveal_line,
            "fairness": fairness,
        },
    )
    q(
        "MATCH (t:Tell {id:$id}) MATCH (s:Surface {key:$key}) "
        "MERGE (t)-[:SURFACES_ON]->(s)",
        id=id,
        key=surface,
    )
    return out


@mcp.tool()
def add_craft_rule(
    id: str, topic: str, rule: str, why: str, good: str = "", bad: str = ""
) -> str:
    """Remember a case-writing rule we learned the hard way."""
    return _upsert(
        "CraftRule", id, {"topic": topic, "rule": rule, "why": why, "good": good, "bad": bad}
    )


@mcp.tool()
def add_archetype(
    id: str,
    name: str,
    logline: str,
    motive: str,
    method: str,
    tell: str,
    chain: str,
    surfaces: list[str] | None = None,
    suspect_roles: list[str] | None = None,
    red_herrings: list[str] | None = None,
    twist: str = "",
    locale_fit: list[str] | None = None,
    difficulty: int = 3,
    est_minutes: int = 20,
    beats: list[str] | None = None,
) -> str:
    """Remember a whole plot skeleton and wire it to its ingredients. Ids must
    already exist (call the get_* tools first)."""
    out = _upsert(
        "Archetype",
        id,
        {
            "name": name,
            "logline": logline,
            "motive": motive,
            "method": method,
            "tell": tell,
            "chain": chain,
            "surfaces": surfaces or [],
            "suspect_roles": suspect_roles or [],
            "red_herrings": red_herrings or [],
            "twist": twist,
            "locale_fit": locale_fit or [],
            "difficulty": difficulty,
            "est_minutes": est_minutes,
            "beats": beats or [],
            "status": "unused",
        },
    )
    edges = [
        ("USES_MOTIVE", [motive], "id"),
        ("USES_METHOD", [method], "id"),
        ("CAUGHT_BY", [tell], "id"),
        ("CASTS", suspect_roles or [], "id"),
        ("MISDIRECTS_WITH", red_herrings or [], "id"),
        ("HAS_TWIST", [twist] if twist else [], "id"),
        ("FITS_LOCALE", locale_fit or [], "id"),
        ("USES_SURFACE", surfaces or [], "key"),
    ]
    for rel, targets, match_on in edges:
        for t in targets:
            q(
                f"MATCH (a:Archetype {{id:$id}}) MATCH (b) WHERE b.{match_on} = $t "
                f"MERGE (a)-[:{rel}]->(b)",
                id=id,
                t=t,
            )
    return out


@mcp.tool()
def record_case(
    id: str,
    title: str,
    archetype: str,
    motive: str,
    method: str,
    locale: str,
    surfaces: list[str] | None = None,
    tell: str = "",
    twist: str = "",
    culprit_role: str = "",
    difficulty: int = 3,
    status: str = "draft",
    source: str = "",
    notes: str = "",
) -> str:
    """Record a case we actually wrote, so future designs can avoid repeating it.
    Also flips the archetype's status to 'used'."""
    out = _upsert(
        "Case",
        id,
        {
            "title": title,
            "archetype": archetype,
            "motive": motive,
            "method": method,
            "locale": locale,
            "surfaces": surfaces or [],
            "tell": tell,
            "twist": twist,
            "culprit_role": culprit_role,
            "difficulty": difficulty,
            "status": status,
            "source": source,
            "notes": notes,
        },
    )
    for rel, target, match_on in [
        ("FOLLOWS", archetype, "id"),
        ("USES_MOTIVE", motive, "id"),
        ("USES_METHOD", method, "id"),
        ("CAUGHT_BY", tell, "id"),
        ("SET_IN", locale, "id"),
        ("HAS_TWIST", twist, "id"),
        ("CULPRIT_IS", culprit_role, "id"),
    ]:
        if target:
            q(
                f"MATCH (c:Case {{id:$id}}) MATCH (b) WHERE b.{match_on} = $t "
                f"MERGE (c)-[:{rel}]->(b)",
                id=id,
                t=target,
            )
    for key in surfaces or []:
        q(
            "MATCH (c:Case {id:$id}) MATCH (s:Surface {key:$key}) "
            "MERGE (c)-[:USES_SURFACE]->(s)",
            id=id,
            key=key,
        )
    if archetype:
        q(
            "MATCH (a:Archetype {id:$a}) SET a.status='used', a.used_by=$id",
            a=archetype,
            id=id,
        )
    return out


@mcp.tool()
def link(from_id: str, rel: str, to_id: str, note: str = "") -> str:
    """Connect any two entries — e.g. PAIRS_WITH, COUNTERS, REFRAMES, NEEDS."""
    rel = rel.upper().replace(" ", "_")
    q(
        f"MATCH (a {{id:$f}}) MATCH (b {{id:$t}}) MERGE (a)-[r:{rel}]->(b) SET r.note=$n",
        f=from_id,
        t=to_id,
        n=note,
    )
    return f"{from_id} -[{rel}]-> {to_id}"


if __name__ == "__main__":
    mcp.run()
