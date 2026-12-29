#!/usr/bin/env python3
"""Reconcile account credits independently from the worksheet MCP export."""
from pathlib import Path
from itertools import combinations, product
import re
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

    def contributions(packet, earlier=False):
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
                if earlier and row["envelope"] == "B17":
                    assert accepted_at == ["2026-08-15"]
                    accepted_at = ["2026-08-14"]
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
    prior = contributions(packets[linked[target]], True)
    assert payments == [("Nelly", 17), ("Val", 19), ("Mara", 4), ("Jun", 5)]
    assert prior == [("Nelly", 17), ("Val", 19), ("Jun", 9)]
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

    protocol = read(workspace / "notes/assets/letter-2026-07.txt")
    assert "oldest earnings first" in protocol and "whole stamps" in protocol
    assert "every split allowed" in read(workspace / "notes/assets/letter-2026-08.txt")
    policy = read(workspace / "files/assets/slip-216.txt")
    station = re.search(r"(\w+) runs this station", policy)[1]
    shift = read(workspace / "files/assets/slip-276.txt")
    when = re.search(r"The clasp was finished at (..:..)", shift)[1]
    arm = re.search(r"binding the armhole at (..:..)", shift)[1]
    signed, other, start = re.search(
        r"Signed out by \w+ at (..:..) on Friday, accepted by (\w+) at (..:..)", shift).groups()
    back = re.search(r"Signed back by both at (..:..)", shift)[1]
    stub = read(workspace / "files/assets/slip-288.txt")
    assert "one stamp from each of us" in stub and f"Received and signed {station} and {other}" in stub
    assert "workers’ receipts for shared purchases" in protocol
    receipts = sorted((d["at"], d["ticket"], d["cash_out"]) for d in days if "cash_out" in d)
    assert receipts[-1][2]["for"] == "B17" and receipts[-1][2]["dollars"] == payments[2][1]
    book_id = receipts[-1][2]["book"]
    values = {d["ticket"]: d["piecework"] for d in days if d.get("piecework", {}).get("book") == book_id}
    times = {d["ticket"]: d["at"] for d in days if d["ticket"] in values}
    # Form each day's full set independently and join by disjointness.
    candidates = [[pair for pair in combinations(sorted(values), row["stamps"])
                   if all(times[k] <= at for k in pair)
                   and sum(values[k]["earned"] for k in pair) == row["dollars"]]
                  for at, _, row in receipts]
    assert [row["for"] for _, _, row in receipts] == ["apron hire", "glove fitting", "B17"]
    def reconcile(signed_in, use_stub=True):
        def person(k):
            day = times[k][:10]
            hour = {"bind armhole": arm, "replace clasp": when}.get(values[k]["work"], times[k][11:16])
            relief = (("2026-08-07", max(signed, signed_in)) < (day, hour) < ("2026-08-11", back))
            return other if relief else station
        records = []
        for draws in product(*candidates):
            if len(set().union(*draws)) != sum(map(len, draws)):
                continue
            if use_stub and len(set(map(person, draws[1]))) != 2:
                continue
            actual = [(person(k), values[k]["earned"]) for k in sorted(draws[-1], key=times.get)]
            owed = balance(payments[:2]+actual+payments[3:])
            assert sum(owed.values()) == 6
            records.append(dict(draws=draws, contributors=actual, due=owed))
        assert len(records) == len({r["draws"] for r in records})
        minima = {name:min(r["due"][name] for r in records) for name in ("Val", "Jun", "Nelly")}
        return dict(records=records, minima=minima, signer_proved=minima[signer]>0)

    live = reconcile(start)
    late = reconcile("16:50")
    skip = reconcile(start, False)
    assert len(live["records"]) == 6 and len(late["records"]) == len(skip["records"]) == 9
    assert all(r["due"] == dict(Val=1, Jun=5, Nelly=0) for r in live["records"])
    assert sum(r["contributors"] == [("Jun", 2), ("Val", 2)] for r in live["records"]) == 4
    assert sum(r["contributors"] == [("Val", 2), ("Val", 2)] for r in live["records"]) == 2
    assert live["signer_proved"] and not late["signer_proved"] and not skip["signer_proved"]
    assert sum(r["due"]["Val"] == 0 for r in late["records"]) == 3
    [witness] = [r for r in skip["records"] if not r["due"]["Val"]]
    assert witness["draws"][-1] == ("WR-268", "WR-270")
    assert balance(prior) == dict(Val=0,Jun=6,Nelly=0)
    assert balance(payments) == dict(Val=0,Mara=1,Jun=5,Nelly=0)
    print(json.dumps(dict(source=statement["id"], linked=linked, invalid=invalid, certified=mcp["school"],
                          security=target, signer=signer, time=instant, nominal=paid_by,
                          received=credited, book=book_id, relief=start, completed=when,
                          actual=live, later_acceptance=late, ignoring_shared_receipt=skip,
                          excluded_witness=witness, ledger_only=balance(payments),
                          prior_recall=balance(prior)), indent=2))


if __name__ == "__main__":
    main()
