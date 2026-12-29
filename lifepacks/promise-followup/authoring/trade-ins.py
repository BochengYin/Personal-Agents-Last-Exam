#!/usr/bin/env python3
"""Cross-check personal costs using only public offers, receipts and the journal."""
from itertools import product
from pathlib import Path
import json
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


def enumerate_paths(staffed):
    customer_share = 1 if staffed else 0.25
    # For the counterfactual keep base costs symbolic. It tests exchanges,
    # regardless of which gross invoice the alternate dispatch generates.
    paths = []
    for plan in product(*options):
        gains = [faces[k] * customer_share - refunds[k] for k in plan]
        for i, k in enumerate(plan):
            if k is not None:
                gains[i] -= 3
                break
        total = sum(faces[k] for k in plan) * customer_share - sum(refunds[k] for k in plan)
        if any(plan):
            total -= 3
        assert total == sum(gains)
        paths.append(dict(plan=plan, gain=gains, improvement=total))
    stages = []
    for i in range(3):
        for prefix in product(*options[:i]):
            continuations = [row for row in paths if row["plan"][:i] == prefix]
            best = max(sum(row["gain"][i:]) for row in continuations)
            next_actions = [row["plan"][i] for row in continuations if sum(row["gain"][i:]) == best]
            stages.append(dict(prefix=prefix, improvement_remaining=best, next=list(dict.fromkeys(next_actions))))
    assert len(paths) == 27 and len(stages) == 13
    optimum = [row for row in paths if row["improvement"] == stages[0]["improvement_remaining"]]
    assert len(optimum) == 1
    return dict(staffed=staffed, customer_share=customer_share, optimum=optimum[0], stages=stages, feasible=paths)


original = enumerate_paths(False)
attendants = enumerate_paths(True)
best = original["optimum"]
assert best["plan"] == tuple(row["serial"] for row in mcp["settlements"]) == ("J62", "M28", "K42")
assert best["gain"] == [-1, 3, 4] and best["improvement"] == 6
nominal = tuple(max(choice, key=choice.get) for choice in options)
assert attendants["optimum"]["plan"] == nominal == ("Q19", "Y73", "V65")
assert attendants["optimum"]["improvement"] == 66
assert next(row for row in original["feasible"] if row["plan"] == nominal)["improvement"] == -24
for stale in (nominal, (None,) * 3):
    for i in range(3):
        allowed = next(row["next"] for row in original["stages"] if row["prefix"] == stale[:i])
        assert stale[i] not in allowed
posted = paid[0] + paid[1] - paid[2]
outlay = posted / 4 + 3 + sum(refunds[k] for k in best["plan"])
assert posted == 166 and outlay == 47.50 and (108 + 106) / 4 - outlay == 6
print(json.dumps(dict(offers=table, receipts=paid, billed=posted, outlay=outlay,
                      original=original, with_attendants=attendants), indent=2))
