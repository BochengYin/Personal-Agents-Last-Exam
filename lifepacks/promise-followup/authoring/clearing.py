#!/usr/bin/env python3
"""Reconcile account credits independently from the worksheet MCP export."""
from collections import Counter
from itertools import combinations
from pathlib import Path
import json
import sys


def read(p):
    return Path(p).read_text(encoding="utf8")


def main():
    mcp = json.loads(read(sys.argv[1]))["mcp"]
    orders = [p["original"] for p in mcp["prior"]]
    statement = mcp["clearing"]["statement"]
    entries = [r for r in statement["entries"] if r["kind"] == "posted"]
    assert len(entries) == 2 and all(o["clearing_run"] == statement["id"] for o in orders)
    workspace = Path(__file__).resolve().parents[1] / "tasks/promise-followup/environment/workspace"
    notes = json.loads(read(workspace / "notes/seed.json"))["notes"]
    days = [json.loads(line) for n in notes if "returns" in n["tags"]
            for line in n["body"].splitlines()[1:]]
    packets = {d["ticket"]: d["school_banking"] for d in days if d.get("school_banking")}
    linked = {}
    accepted, invalid = [], []
    for order in orders:
        for deposit in order["security"]:
            matches = [ticket for ticket, p in packets.items()
                       if (p["banked"], p["branch"]) == (deposit["banked"], deposit["branch"])
                       and sum(t["amount"] for t in p["payments"]) == deposit["deposit"]]
            assert len(matches) == 1 and matches[0] not in linked.values()
            linked[deposit["id"]] = matches[0]
            if deposit["article"] == "Moon Gate / page tunic / working band":
                target = deposit["id"]
        for number in sorted(set(r["number"] for r in order["refunds"])):
            valid = []
            for r in order["refunds"]:
                if r["number"] != number:
                    continue
                dep = next(d for d in order["security"] if d["id"] == r["deposit"])
                if {dep["holder"], order["clerk"]} <= set(r["signed"]):
                    valid.append(r)
                else:
                    invalid.append([number, r["copy"]])
            picked = max(valid, key=lambda a: a["copy"])
            assert sum(picked["stubs"]) == picked["amount"]
            accepted.append((order["id"], picked))
    assert set(linked.values()) == set(packets)
    receipt = json.loads(read(workspace / "files/assets/carbon-300.txt").splitlines()[-1])
    origin = json.loads(read(workspace / "files/assets/carbon-204.txt").splitlines()[-1])
    [strip] = [r for r in origin if r["use"] == "working"]
    [band] = [r for r in receipt if r["item"] == strip["item"]
              and r["braid"] == strip["braid"] and r["action"] == "received"]
    instant = band["handover"]
    signer = band["signed"]
    assert entries[0]["value_time"] <= instant < entries[1]["value_time"]
    book = [d["pay_run"] for d in days if "pay_run" in d]

    def contributions(packet, stop_early=False):
        active = {}
        for row in book:
            if "envelope" not in row or row["branch"] != packet["branch"]:
                continue
            if row["starts"] > packet["banked"]:
                continue
            if not {row["runner"], row["subscriber"]} <= set(row["signed"]):
                continue
            requests = [r for r in book if r.get("recall") == row["envelope"]
                        and r["signed_by"] == row["subscriber"]]
            receipts = [sig for sig in book if sig.get("against") == row["envelope"]
                        and sig["signed_by"] == row["runner"]]
            if stop_early and row["envelope"] == "B17":
                receipts = [dict(sig, accepted="2026-08-14") for sig in receipts]
            if any(r["issued"] <= sig["accepted"] <= packet["banked"]
                   for sig in receipts for r in requests):
                continue
            assert row["runner"] not in active
            active[row["runner"]] = row
        turns = []
        for payment in packet["payments"]:
            runner, amount = payment["from"], payment["amount"]
            if runner in active:
                row = active[runner]
                turns.append((row["subscriber"], row["first"]))
                amount -= row["first"]
            assert amount >= 0
            if amount:
                turns.append((runner, amount))
        return turns

    paid_by = {key: contributions(packets[ref]) for key, ref in linked.items()}
    payments = paid_by[target]
    stopped = contributions(packets[linked[target]], True)
    assert payments == [("Nelly", 17), ("Val", 19), ("Val", 4), ("Jun", 5)]
    assert stopped == [("Nelly", 17), ("Val", 19), ("Jun", 9)]
    assert paid_by["S43"] == [("Jun", 3), ("Val", 12), ("Mara", 30)]
    assert paid_by["S31"] == [("Jun", 12), ("Mara", 33)]

    def split(turns, probe=None):
        stubs = []
        for order, r in accepted:
            values = probe if probe and r["number"] == "T22" else r["stubs"]
            assert sum(values) == r["amount"]
            for amount in values:
                stubs.append(dict(order=order, ticket=r["number"], security=r["deposit"], amount=amount))
        matches = []
        tested = 0
        for group in combinations(range(len(stubs)), sum(entries[0]["counts"].values())):
            tested += 1
            early = [s for i, s in enumerate(stubs) if i in group]
            late = [s for i, s in enumerate(stubs) if i not in group]
            if not all(Counter(s["order"] for s in rows) == line["counts"]
                       and sum(s["amount"] for s in rows) == line["amount"]
                       for rows, line in zip((early, late), entries)):
                continue
            amount = sum(s["amount"] for s in early if s["security"] == target)
            cash, due = amount, {}
            for name, payment in turns:
                paid = min(cash, payment)
                cash -= paid
                due[name] = due.get(name, 0) + payment - paid
            matches.append(dict(first=early, second=late, credit=amount, outstanding=due))
        assert matches
        assert tested == 70
        return dict(tested=tested, explanations=matches,
                    guaranteed_unpaid=min(m["outstanding"][signer] for m in matches))

    recorded, revoked, adjusted = split(payments), split(stopped), split(stopped, [2, 7])
    assert sorted(m["credit"] for m in recorded["explanations"]) == [34, 39]
    assert [m["credit"] for m in adjusted["explanations"]] == [34]
    assert sorted(m["outstanding"][signer] for m in recorded["explanations"]) == [1, 6]
    assert recorded["guaranteed_unpaid"] == 1
    assert revoked["guaranteed_unpaid"] == 0 and adjusted["guaranteed_unpaid"] == 2
    print(json.dumps(dict(source=statement["id"], linked=linked, invalid=invalid,
                          security=target, signer=signer, time=instant, payments=paid_by,
                          recorded=recorded, accepted_early=revoked, accepted_early_T22_recut=adjusted), indent=2))


if __name__ == "__main__":
    main()
