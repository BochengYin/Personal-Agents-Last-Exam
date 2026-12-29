#!/usr/bin/env python3
"""Reconcile account credits independently from the worksheet MCP export."""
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

    def contributions(packet, later=False):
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
            if requests:
                [certificate] = [c for c in mcp["school"] if c["id"] == row["envelope"]
                                 and c["instruction"] == row["branch"]]
                accepted_at = [r["signed_at"] for r in certificate["records"]
                               if r["action"] == "received recall" and r["signed_by"] == row["runner"]]
                if later and row["envelope"] == "B17":
                    assert accepted_at == ["2026-08-14"]
                    accepted_at = ["2026-08-15"]
                if any(r["issued"] <= day <= packet["banked"] for day in accepted_at for r in requests):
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
    delayed = contributions(packets[linked[target]], True)
    assert delayed == [("Nelly", 17), ("Val", 19), ("Val", 4), ("Jun", 5)]
    assert payments == [("Nelly", 17), ("Val", 19), ("Jun", 9)]
    assert paid_by["S43"] == [("Jun", 3), ("Val", 12), ("Mara", 30)]
    assert paid_by["S31"] == [("Jun", 12), ("Mara", 33)]
    credited = 0
    seen = set()
    refunds = {r["number"]: r for _, r in accepted}
    for entry in entries:
        total = 0
        for number in entry["releases"]:
            assert number not in seen
            seen.add(number)
            refund = refunds[number]
            total += refund["amount"]
            if refund["deposit"] == target and entry["value_time"] <= instant:
                credited += refund["amount"]
        assert total == entry["amount"]
    assert seen == set(refunds) and credited == 39

    def balance(turns):
        cash, due = credited, {}
        for name, payment in turns:
            paid = min(cash, payment)
            cash -= paid
            due[name] = due.get(name, 0) + payment - paid
        return due

    actual, shifted = balance(payments), balance(delayed)
    assert actual == {"Nelly": 0, "Val": 0, "Jun": 6}
    assert shifted == {"Nelly": 0, "Val": 1, "Jun": 5}
    print(json.dumps(dict(source=statement["id"], linked=linked, invalid=invalid, certified=mcp["school"],
                          security=target, signer=signer, time=instant, payments=paid_by,
                          received=credited, recorded=actual, signed_next_day=shifted), indent=2))


if __name__ == "__main__":
    main()
