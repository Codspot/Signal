#!/usr/bin/env python3
"""Smoke-test every case-bank MCP read tool against the live graph.

Run after `python scripts/loader.py`:  python scripts/test_tools.py
Exit 0 = every tool answered with data.
"""
from __future__ import annotations

import sys

import mcp_server as m

CHECKS = [
    ("get_motives", lambda: m.get_motives()),
    ("get_motives(money)", lambda: m.get_motives(category="money")),
    ("get_motives(surface=locker)", lambda: m.get_motives(surface="locker")),
    ("get_methods", lambda: m.get_methods()),
    ("get_methods(motive=mo-0001)", lambda: m.get_methods(motive="mo-0001")),
    ("get_tells", lambda: m.get_tells()),
    ("get_tells(surface=cctv)", lambda: m.get_tells(surface="cctv")),
    ("get_surfaces", lambda: m.get_surfaces()),
    ("get_clue_types(bank)", lambda: m.get_clue_types(surface="bank")),
    ("get_locks", lambda: m.get_locks()),
    ("get_suspect_roles(low)", lambda: m.get_suspect_roles(guilty_fit="low")),
    ("get_red_herrings", lambda: m.get_red_herrings()),
    ("get_twists", lambda: m.get_twists()),
    ("get_locales(india)", lambda: m.get_locales(world="india")),
    ("get_craft_rules(fair-play)", lambda: m.get_craft_rules(topic="fair-play")),
    ("get_archetypes(unused)", lambda: m.get_archetypes(status="unused")),
    ("expand_archetype(ar-0004)", lambda: m.expand_archetype("ar-0004")),
    ("shipped_cases", lambda: m.shipped_cases()),
    ("fresh_combos", lambda: m.fresh_combos()),
    ("draft_case(ar-0004)", lambda: m.draft_case("ar-0004", locale="lo-0002")),
]


def main() -> int:
    failed = 0
    for name, fn in CHECKS:
        try:
            out = fn()
            n = len(out) if isinstance(out, (list, str, dict)) else 0
            if not out:
                print(f"  EMPTY  {name}")
                failed += 1
            else:
                print(f"  ok     {name}  ({n})")
        except Exception as exc:  # noqa: BLE001 — this IS the smoke test
            print(f"  FAIL   {name}: {exc}")
            failed += 1
    print("\nall tools answered." if not failed else f"\n{failed} problem(s).")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
