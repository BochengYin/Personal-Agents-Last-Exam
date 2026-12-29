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
assert paid == [95, 101, 14]
orders = [entry["original"] for entry in mcp["prior"]]
assert all(set(r["storage"]["signed"]) == {"Mara", "Emi"} for r in orders)


def balance(used, unsigned):
    result = 0
    for order in orders:
        storage = order["storage"]
        if storage["account"] != "Mara" or order["id"] == unsigned:
            continue
        kept = sum(offer["serial"] not in used for offer in order["trade_ins"])
        result += storage["by_items_kept"][kept]
    return result


def enumerate_paths(unsigned=None):
    paths = []
    for plan in product(*options):
        gains = [available[pick] for available, pick in zip(options, plan)]
        account = [balance(plan[:i], unsigned) for i in range(4)]
        net = [gain + account[i + 1] - account[i] for i, gain in enumerate(gains)]
        paths.append(dict(plan=plan, hire=108 - net[0], dispatch=106 - net[1],
                          proceeds=mcp["personal"]["maximum"] + net[2],
                          batch_payment=account, gain=net, improvement=sum(net)))
    # Compute a complete list of optimal actions for every possible actual
    # prefix. Sunk exchanges can never be undone by later transactions.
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
    return dict(unsigned=unsigned, optimum=optimum[0], stages=stages, feasible=paths)


original = enumerate_paths()
unsigned = enumerate_paths("EB-817")
best = original["optimum"]
assert best["plan"] == tuple(row["serial"] for row in mcp["settlements"]) == ("Q19", "Y73", "V65")
assert [best[k] for k in ("hire", "dispatch", "proceeds", "improvement")] == [107, 104, 148, 8]
standalone = tuple(max(choice, key=choice.get) for choice in options)
assert unsigned["optimum"]["plan"] == standalone == ("J62", "M28", "K42")
assert unsigned["optimum"]["improvement"] == 18
assert next(row for row in original["feasible"] if row["plan"] == standalone)["improvement"] == -1
for stale in (standalone, (None,) * 3):
    for i in range(3):
        permitted = next(row["next"] for row in original["stages"] if row["prefix"] == stale[:i])
        assert stale[i] not in permitted
print(json.dumps(dict(offers=table, receipts=paid, original=original, missing_signature=unsigned), indent=2))
