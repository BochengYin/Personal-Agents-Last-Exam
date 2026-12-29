#!/usr/bin/env python3
"""Cross-check personal costs using only public offers, receipts and the journal."""
from itertools import product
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
                          release=transfer, holder=holder, stall=invoice["stall"], allowance=offer["allowance"],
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
assert "must pass the other club’s share" in agreement


def fair_record(label):
    parent, = (m for m in messages if label in m["attachments"])
    assert parent["conversation_id"] in ("conv-jun", "conv-mara")
    path = workspace / "messages/assets" / (label + ".txt")
    return json.loads(path.read_text(encoding="utf-8").strip().splitlines()[-1])


june = fair_record("june-orders")
terms = fair_record("spring-agenda")
entries = fair_record("hall-account")
advice = fair_record("lodgment")
handover = next(m["text"] for m in messages if m["text"].startswith("Door register for tonight"))
cutoff = re.search(r"at (\d\d:\d\d)\.", handover)[1]
fair = {row["ticket"]: row["fair"] for row in rows if "fair" in row}
prior = fair["WR-274"]["owing"]
assert fair["WR-293"]["booklets"] == ["plant", "apron"]
assert {"Vi", "Nelly", "Mara Reed"} == set(fair["WR-298"]["signatures"])
allocation = {ticket: item["for"] for item in fair["WR-298"]["pay_down"]
              for ticket in item["receipts"]}


def holdings(credit):
    received = {n: 0 for n in terms["treasurers"]}
    for entry in entries + ([advice] if credit <= cutoff else []):
        received[allocation.get(entry["ticket"], entry["depositor"])] += entry["amount"]
    paid = {n: min(terms["advance"], max(0, received[n] - prior[n])) for n in received}
    shares = {}
    for registration in june:
        owners = {club: registration[club] for club in ("Bridge", "Button club")}
        assert sum(owners.values()) == 8
        original = max(owners, key=owners.get)
        partner = min(owners, key=owners.get)
        for pair in range(1, terms["pledged"] + 1):
            if any(amount < pair * terms["release_step"] for amount in paid.values()):
                owners[original] -= 1
                owners[partner] += 1
        shares[registration["stall"]] = owners
    return dict(posted=credit, cutoff=cutoff, received=received, paid=paid, shares=shares)


stalls = {r["item"]: r["stall"] for r in table}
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


def compare(late_signature=False, original_sample=False, observing=False, credit=advice["school_credit"]):
    makers = enrolments(late_signature)
    sampler = handoff["sampler"]["reserved_for" if original_sample else "packed_for"]
    final_class = "Bridge" if "returning apprentices" in door else "Button club"
    if not observing and teaching["actual"] == "one additional take-home class":
        final_class = teaching["entry"]
    beneficiaries = [banner in makers, sampler in makers, final_class != "Button club"]
    fair = holdings(credit)
    groups = ["Bridge" if apprentice else "Button club" for apprentice in beneficiaries]
    paths = []
    for plan in product(*options):
        retained = [0 if k is None else faces[k] * fair["shares"][stalls[k]][groups[i]] / 8
                    for i, k in enumerate(plan)]
        gains = [value - refunds[k] for k, value in zip(plan, retained)]
        paths.append(dict(plan=plan, retained=retained, gain=gains, saving=sum(gains)))
    assert len(paths) == 27
    maximum = max(row["saving"] for row in paths)
    best, = (row for row in paths if row["saving"] == maximum)
    return dict(fair=fair, makers=sorted(makers), jobs=[banner, sampler, final_class], groups=groups,
                checked=len(paths), best=best, paths=paths)


actual = compare()
earlier = compare(credit="11:34")
assert actual["fair"]["paid"] == {"Vi": 20, "Nelly": 40}
assert earlier["fair"]["paid"] == {"Vi": 40, "Nelly": 40}
assert earlier["best"]["plan"] == ("Q19", "Y73", "V65")
late = compare(late_signature=True)
original = compare(original_sample=True)
observing = compare(observing=True)
best = actual["best"]
assert best["plan"] == tuple(row["serial"] for row in mcp["settlements"]) == ("J62", "M28", "K42")
assert best["gain"] == [6.5, 9, 11.5] and best["saving"] == 27
assert late["best"]["plan"] == ("Q19", "Y73", "K42")
assert original["best"]["plan"] == ("J62", "Y73", "K42")
assert observing["best"]["plan"] == ("J62", "M28", "V65")
nominal = tuple(max(choice, key=choice.get) for choice in options)
assert nominal == ("Q19", "Y73", "V65")
assert next(r["gain"] for r in actual["paths"] if r["plan"] == nominal) == [1.5, 3, 4.5]
posted = paid[0] + paid[1] - paid[2]
transferred = sum(faces[k] for k in best["plan"]) - sum(best["retained"])
outlay = posted + transferred + sum(refunds[k] for k in best["plan"])
assert posted == 166 and transferred == 18 and outlay == 187 and (108 + 106) - outlay == 27
print(json.dumps(dict(offers=table, receipts=paid, billed=posted, outlay=outlay,
                      scarf_entries=sheets, actual=actual, transferred=transferred, earlier=earlier, late_signature=late,
                      original_sample=original, observing=observing), indent=2))
