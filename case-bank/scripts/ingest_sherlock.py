#!/usr/bin/env python3
"""Mine the Sherlock Holmes canon into case-craft intelligence.

Source: kaggle.com/datasets/bengiefigueroa/sherlock-holmes-complete-collection
(4 novels + 56 short stories). The zip downloads without a Kaggle key.
Doyle's canon is public domain.

We do NOT store the stories. This is a craft bank, so we keep only what teaches
us to write a case — three derived files:

  data/corpus_deductions.jsonl  observation -> inference moments (short quotes)
  data/corpus_hooks.jsonl       how a case is opened: the first pull
  data/corpus_diction.jsonl     the register of strangeness Doyle uses to
                                make an ordinary event feel worth investigating

Quotes are capped at QUOTE_MAX characters and tagged with their story, so the
bank stays a pattern library rather than a copy of the text.

Run:  python scripts/ingest_sherlock.py     (then: python scripts/loader.py)
"""
from __future__ import annotations

import json
import re
import urllib.request
import zipfile
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
CACHE = ROOT / ".cache" / "sherlock.zip"
URL = (
    "https://www.kaggle.com/api/v1/datasets/download/"
    "bengiefigueroa/sherlock-holmes-complete-collection"
)

QUOTE_MAX = 280          # never store more than a couple of sentences
MAX_DEDUCTIONS = 200     # curated signal, not a dump
PER_STORY_DEDUCTIONS = 6

# Holmes states an inference in a handful of recognisable ways.
INFERENCE = re.compile(
    r"\b(I (?:observe|perceive|deduce|infer|conclude|gather|read|see) "
    r"|it is (?:evident|obvious|clear|plain)"
    r"|it was (?:evident|obvious|clear|plain)"
    r"|you have been|you had been|he has been|she has been"
    r"|which (?:tells|told|shows|showed|proves|proved) (?:me|us)"
    r"|from which I|that is why I|therefore|hence I|clearly"
    r"|must have been|evidently|obviously|it follows|no doubt that|proves that"
    r"|I knew (?:at once|then|that)|at a glance|tells its own)\b",
    re.I,
)

# ...and an inference is only interesting to us when it hangs off a physical
# detail. This is the whole lesson: deduction is observation plus consequence.
DETAIL = re.compile(
    r"\b(mud|clay|dust|stain|splash|boot|shoe|sole|trouser|cuff|sleeve|glove|hat"
    r"|watch|chain|pocket|callosit\w+|callus|nail|finger|thumb|wrist|tan|sunburn"
    r"|tobacco|ash|cigar|pipe|ink|handwriting|postmark|envelope|paper|type"
    r"|scratch|mark|dent|scar|wound|blood|footprint|track|wheel|hoof|window"
    r"|lock|key|door|lamp|candle|smell|odour|dog|horse|hair|dress|ring|watch-chain)\b",
    re.I,
)

# The register that turns "a man died" into "a case worth taking".
STRANGENESS = [
    "singular", "curious", "remarkable", "extraordinary", "peculiar", "grotesque",
    "outre", "outré", "bizarre", "sinister", "inexplicable", "unaccountable",
    "monstrous", "fantastic", "whimsical", "abnormal", "unique", "startling",
    "sensational", "atrocious", "dreadful", "commonplace", "featureless",
]

SENT = re.compile(r"(?<=[.!?])\s+(?=[A-Z\"'“])")


def fetch() -> zipfile.ZipFile:
    if not CACHE.exists():
        CACHE.parent.mkdir(parents=True, exist_ok=True)
        print(f"downloading {URL} …")
        urllib.request.urlretrieve(URL, CACHE)
    return zipfile.ZipFile(CACHE)


def clean(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def stories(zf: zipfile.ZipFile) -> list[tuple[str, str]]:
    out = []
    for name in zf.namelist():
        if not name.endswith(".txt"):
            continue
        title = Path(name).stem
        out.append((title, zf.read(name).decode("utf-8", "ignore")))
    return sorted(out)


def mine_deductions(title: str, text: str) -> list[dict]:
    hits = []
    for para in text.split("\n\n"):
        para = clean(para)
        if not (60 < len(para) < 1200):
            continue
        for sent in SENT.split(para):
            sent = sent.strip(' "“”')
            if not (45 <= len(sent) <= QUOTE_MAX):
                continue
            if not (INFERENCE.search(sent) and DETAIL.search(sent)):
                continue
            details = sorted({d.group(0).lower() for d in DETAIL.finditer(sent)})
            hits.append(
                {
                    "story": title,
                    "quote": sent,
                    "observes": details,
                    "marker": INFERENCE.search(sent).group(0).strip().lower(),
                }
            )
    # Prefer the ones that hang off the most physical detail.
    hits.sort(key=lambda h: (-len(h["observes"]), len(h["quote"])))
    return hits[:PER_STORY_DEDUCTIONS]


def mine_hook(title: str, text: str) -> dict | None:
    """The first pull — how Doyle makes you want the case before any body."""
    paras = [clean(p) for p in text.split("\n\n")]
    paras = [p for p in paras if len(p) > 120 and not p.isupper()]
    if not paras:
        return None
    opening = paras[0]
    sents = SENT.split(opening)
    quote = " ".join(sents[:2])[:QUOTE_MAX]
    flavour = sorted({w for w in STRANGENESS if w in opening.lower()})
    return {
        "story": title,
        "quote": quote,
        "strangeness": flavour,
        "kind": "opening",
    }


def mine_diction(all_text: str) -> list[dict]:
    low = all_text.lower()
    rows = []
    for word in STRANGENESS:
        n = len(re.findall(rf"\b{re.escape(word)}\b", low))
        if n < 3:
            continue
        m = re.search(rf"[^.!?]*\b{re.escape(word)}\b[^.!?]*[.!?]", all_text, re.I)
        rows.append(
            {
                "word": word,
                "count": n,
                "example": clean(m.group(0))[:QUOTE_MAX] if m else "",
            }
        )
    rows.sort(key=lambda r: -r["count"])
    return rows


def write(name: str, rows: list[dict], prefix: str, extra: dict) -> None:
    path = DATA / name
    with path.open("w", encoding="utf-8") as f:
        for i, row in enumerate(rows, 1):
            f.write(
                json.dumps({"id": f"{prefix}-{i:04d}", **row, **extra}, ensure_ascii=False)
                + "\n"
            )
    print(f"  {path.name}: {len(rows)} rows")


def main() -> None:
    zf = fetch()
    docs = stories(zf)
    print(f"{len(docs)} texts")

    deductions, hooks, blob = [], [], []
    for title, text in docs:
        deductions += mine_deductions(title, text)
        hook = mine_hook(title, text)
        if hook:
            hooks.append(hook)
        blob.append(text)

    deductions.sort(key=lambda h: (-len(h["observes"]), h["story"]))
    deductions = deductions[:MAX_DEDUCTIONS]

    src = {"source": "doyle-canon", "public_domain": True}
    write("corpus_deductions.jsonl", deductions, "cd", src)
    write("corpus_hooks.jsonl", hooks, "hk", src)
    write("corpus_diction.jsonl", mine_diction("\n".join(blob)), "dc", src)


if __name__ == "__main__":
    main()
