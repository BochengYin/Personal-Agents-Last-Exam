#!/usr/bin/env python3
"""Cross-check personal costs using only public offers, receipts and the journal."""
from itertools import product, permutations
from pathlib import Path
import json
import re
import sys


def load(path):
    return json.loads(Path(path).read_text(encoding="utf-8"))


mcp = load(sys.argv[1])["mcp"]
root = Path(__file__).resolve().parents[1]
workspace = root / "tasks/promise-followup/environment/workspace"
notes = load(workspace / "notes/seed.json")["notes"]
rows = [json.loads(line) for note in notes if "returns" in note["tags"]
        for line in note["body"].splitlines()[1:]]
claims = {r["salvage"]["serial"]: r for r in rows if "salvage" in r}
letters = [r for r in rows if "release" in r]
tickets = [item for order in mcp["prior"] for item in order["original"]["trade_ins"]]
assert len(claims) == len(tickets) == 6
assert set(claims) == {item["serial"] for item in tickets}
table, options, paid = [], [], []
for receipt in mcp["settlements"]:
    desk = receipt["desk"]
    clock = receipt["at"][:16]
    choices = {None: 0}
    for offer in tickets:
        if offer["desk"] != desk:
            continue
        label = offer["serial"]
        source = claims[label]
        invoice = source["salvage"]
        assert invoice["signed_by"] == "Emi"
        owner = invoice["paid_by"]
        active = []
        for day in letters:
            letter = day["release"]
            if letter["serial"] != label or letter["project"] != "River evening":
                continue
            if letter["owner"] != owner or {owner, letter["user"]} != set(letter["signatures"]):
                continue
            if letter["day"] + "T" + letter["start"] <= clock < letter["day"] + "T" + letter["end"]:
                active.append((day["ticket"], letter["user"]))
        assert len(active) <= 1
        transfer, holder = active[0] if active else (None, owner)
        margin = offer["allowance"] - invoice["buyback"]
        if holder == "Mara":
            choices[label] = margin
        table.append(dict(desk=desk, time=clock, item=label, source=source["ticket"], payer=owner,
                          release=transfer, holder=holder, allowance=offer["allowance"],
                          cash=invoice["buyback"], gain=margin))
    chosen = receipt["serial"]
    assert chosen in choices
    assert receipt["allowance"] == next(t["allowance"] for t in tickets if t["serial"] == chosen)
    options.append(choices)
    paid.append(receipt["billed"] if desk != "press" else receipt["paid_out"])
assert paid == [96, 90, 20]
faces = {item["serial"]: item["allowance"] for item in tickets}
faces[None] = 0
refunds = {item["serial"]: item["buyback"] for item in (c["salvage"] for c in claims.values())}
refunds[None] = 0


messages = load(workspace / "messages/seed.json")["messages"]
door = next(m["text"] for m in messages if m["author_person_id"] == "person-jun"
            and m["text"].startswith("Final door list for River this evening."))
banner = re.search(r"banner belongs to ([^.]+)", door)[1]
handoff = mcp["schoolService"]["handoff"]
teaching = mcp["schoolService"]["teaching"]
assert handoff["signed_by"] == "Mara Reed" and teaching["signed_by"] == "Nelly"
terms = (workspace / "files/assets/slip-252.txt").read_text(encoding="utf-8")
agreement = (workspace / "notes/assets/letter-2026-04.txt").read_text(encoding="utf-8")
assert "the maker, helper and me by the end of August" in terms
assert "towards a class they didn't choose" in agreement


def attachment(label):
    message, = (m for m in messages if label in m["attachments"])
    assert not message["retracted"]
    path = workspace / "messages/assets" / (label + ".txt")
    return json.loads(path.read_text(encoding="utf-8").splitlines()[-1])


consent = attachment("spring-agenda")
assert {"Mara Reed", "Jun", "Nelly"} == set(consent["signatures"])
assert consent["starts"] <= "2026-09-09" <= consent["through"]
gifts = attachment("june-orders")
tabs = attachment("lodgment")
marks = attachment("hall-account")
assert set(tabs) == set(marks) and len(gifts) == len(marks) == 9
assert set(tabs.values()) == set(gifts)


def possible(marks, partial=False):
    # Exhaust all injective labellings independently of the JS searches.
    articles = sorted(marks)
    choices = [{n for n in gifts if re.fullmatch(marks[k].replace("-", "."), n)}
               for k in articles]
    readings = [dict(zip(articles, labels)) for labels in permutations(gifts, len(articles))
                if all(n in options for n, options in zip(labels, choices))]
    assert readings
    if not partial:
        assert set(articles) == set(tabs)
    return readings


full = possible(marks)
extra = possible({**marks, "pattern box": "721"})
six = possible({k: marks[k] for k in claims}, True)
assert len(full) == 12 and tabs in full
assert len(extra) == 6 and tabs in extra
assert len(six) == 278
sheets = {r["ticket"]: r["scarf"] for r in rows if "scarf" in r}


def enrolments(late_signature=False):
    work = {}
    for ticket, entry in sheets.items():
        date = "2026-09-01" if late_signature and ticket == "WR-296" else entry["signed_on"]
        if date > "2026-08-31":
            continue
        if not set(entry["signatures"]).issuperset({entry["maker"], entry["helper"], "Nelly Shaw"}):
            continue
        if entry["piece"] not in work or work[entry["piece"]][0] < date:
            work[entry["piece"]] = (date, entry)
    return {rec["maker"] for _, rec in work.values() if rec["finish"] == "complete"}


def compare(late_signature=False, original_sample=False, observing=False, readings=full):
    makers = enrolments(late_signature)
    sampler = handoff["sampler"]["reserved_for" if original_sample else "packed_for"]
    final_class = "Bridge" if "returning apprentices" in door else "Button club"
    if not observing and teaching["actual"] == "one additional take-home class":
        final_class = teaching["entry"]
    beneficiaries = [banner in makers, sampler in makers, final_class != "Button club"]
    groups = ["Bridge" if apprentice else "Button club" for apprentice in beneficiaries]
    donors = {k: sorted({r[k] for r in readings}) for k in claims}
    paths = []
    for plan in product(*options):
        denied = [k for k, group in zip(plan, groups)
                  if k and any(group not in gifts[n] for n in donors[k])]
        gains = [faces[k] - refunds[k] for k in plan]
        paths.append(dict(plan=plan, ineligible=denied, gross_gain=gains, saving=None if denied else sum(gains)))
    assert len(paths) == 27
    maximum = max(row["saving"] for row in paths if not row["ineligible"])
    best, = (row for row in paths if row["saving"] == maximum)
    return dict(readings=len(readings), donors=donors, makers=sorted(makers), jobs=[banner, sampler, final_class],
                groups=groups, checked=len(paths), best=best, paths=paths)


actual = compare()
clear = compare(readings=extra)
office = compare(readings=[tabs])
incomplete = compare(readings=six)
late = compare(late_signature=True)
original = compare(original_sample=True)
observing = compare(observing=True)
best = actual["best"]
assert actual["groups"] == ["Button club", "Bridge", "Button club"]
assert best["plan"] == tuple(row["serial"] for row in mcp["settlements"]) == ("J62", "M28", "K42")
assert best["gross_gain"] == [11, 15, 19] and best["saving"] == 45
assert late["best"]["plan"] == ("Q19", "Y73", "K42")
assert original["best"]["plan"] == ("J62", "Y73", "K42")
assert observing["best"]["plan"] == ("J62", "M28", "V65")
nominal = tuple(max(choice, key=choice.get) for choice in options)
assert nominal == office["best"]["plan"] == clear["best"]["plan"] == ("Q19", "Y73", "V65")
assert incomplete["best"]["plan"] == (None, None, None)
assert next(r["ineligible"] for r in actual["paths"] if r["plan"] == nominal) == list(nominal)
posted = paid[0] + paid[1] - paid[2]
outlay = posted + sum(refunds[k] for k in best["plan"])
assert posted == 166 and outlay == 169 and (108 + 106) - outlay == 45
print(json.dumps(dict(offers=table, receipts=paid, billed=posted, outlay=outlay,
                      scarf_entries=sheets, readings=full, actual=actual, home_digit=clear,
                      office=office, six_only=incomplete, late_signature=late,
                      original_sample=original, observing=observing), indent=2))
