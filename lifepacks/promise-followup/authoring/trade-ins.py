#!/usr/bin/env python3
"""Cross-check personal costs using only public offers, receipts and the journal."""
from itertools import combinations, product, permutations
from collections import Counter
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
assert len(claims) == 9 and len(tickets) == 15
offers = {r["serial"]: r for r in tickets}
assert len(offers) == len(tickets)
desks = [record["desk"] for record in mcp["settlements"]]
assert desks == ["hire", "dispatch", "press"]
choices = [[None] + [t["serial"] for t in tickets if t["desk"] == k] for k in desks]
cost = {None: 0}
for order, receipt in zip(choices, mcp["settlements"]):
    clock = receipt["at"][:16]
    assert len(order) == 6
    for code in order[1:]:
        offer = offers[code]
        assert sum(offer["fund"].values()) <= offer["allowance"]
        loss = 0
        for claim in offer["surrender"]:
            invoice = claims[claim]["salvage"]
            assert invoice["signed_by"] == "Emi"
            owner = invoice["paid_by"]
            for row in letters:
                data = row["release"]
                if data["serial"] != claim or data["project"] != "River evening" or data["owner"] != owner:
                    continue
                if {owner, data["user"]} != set(data["signatures"]):
                    continue
                if data["day"] + "T" + data["start"] <= clock < data["day"] + "T" + data["end"]:
                    owner = data["user"]
            assert owner == "Mara"
            loss += invoice["buyback"]
        cost[code] = offer["allowance"] - loss
    assert receipt["allowance"] == offers[receipt["serial"]]["allowance"]
paid = [r["billed"] if r["desk"] != "press" else r["paid_out"] for r in mcp["settlements"]]
assert paid == [69, 67, 30]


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
usual = attachment("june-orders")
statement = attachment("lodgment")
tabs = statement["tabs"]
shifts = [day["mending_shift"] for day in rows if "mending_shift" in day]
delivery, = [day for day in rows if "mender_return" in day]
receipt = delivery["mender_return"]
assert (receipt["signed_by"], receipt["received_by"]) == ("Emi", "Nelly")


def who_paid(filed=False, measure="credited", advance_return=None, review=False):
    month = (delivery["at"] if filed else receipt["delivered"])[:7]
    account, = [a for a in statement["accounts"] if a["month"] == month]
    events = {}
    for turn in shifts:
        events.setdefault(turn["signed_at"], Counter())
    for entry in statement["payments"]:
        at = entry[measure]
        if advance_return and entry["ref"] == "RP7" and entry["dollars"] == 20:
            at = "2026-09-02 " + advance_return
        events.setdefault(at, Counter())[entry["ref"]] += entry["dollars"]
    events.setdefault(account["approved"], Counter())
    paid = Counter()
    current = "River parents"
    wishes = usual
    handovers = []
    pending = shifts.copy()
    for t, money in sorted(events.items()):
        paid.update(money)
        for index, turn in enumerate(pending):
            if t < turn["signed_at"] or paid[turn["ref"]] < turn["float"]:
                continue
            if current != turn["from"] or not {current, turn["to"], "Jun"} <= set(turn["signatures"]):
                continue
            handovers.append([t, turn["ref"], paid[turn["ref"]]])
            current = turn["to"]
            wishes = turn["choices"]
            pending.pop(index)
            break
        if (review and t == account["approved"]) or (not review and paid[account["ref"]] >= account["invoice"]):
            return dict(month=month, invoice=account["ref"], at=t, received=paid[account["ref"]],
                        shifts=handovers, sponsor=current, choices=wishes)
    raise AssertionError("No receipt for the work")


actual_turn = who_paid()
early = who_paid(advance_return="11:47")
at_turn = who_paid(advance_return="11:48")
just_late = who_paid(advance_return="11:49")
filed = who_paid(filed=True)
reviewed = who_paid(review=True)
debit = who_paid(measure="sent")
assert actual_turn["at"] == "2026-09-02 11:48"
assert actual_turn["sponsor"] == just_late["sponsor"] == "Bell Street relief"
assert all(t["sponsor"] == "River parents" for t in [early, at_turn, reviewed, filed, debit])
gifts = actual_turn["choices"]
marks = attachment("hall-account")
assert set(tabs) == set(marks) and len(gifts) == len(marks) == 9
assert set(tabs.values()) == set(gifts)


assert set(marks.values()) == set(gifts)
full = [marks]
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


households = consent["households"]
accounts = {n: h["account"] for h in households for n in h["numbers"]}
assert set(accounts) == set(gifts) and sum(len(h["numbers"]) for h in households) == len(accounts)
limits = [{h["account"]: h["limit"] - (h["van"] if i == 0 else 0) - (h["press"] if i < 2 else 0)
           for h in households} for i in range(3)]
prior = [r["benefit_slip"]["fund"] for r in rows if r.get("benefit_slip", {}).get("job") == "River evening"
         and r["benefit_slip"]["status"] == "paid" and r["benefit_slip"]["performance"] == "2026-09-09"
         and r["benefit_slip"]["signed_by"] == "Mara Reed"]
assert len(prior) == 1


early_mail, = [m for m in messages if "is my gran" in m["text"] and m["author_person_id"] == "person-mara"]
old_name, venue = re.search(r"used the name (.+?) at the old ([^.]+)", early_mail["text"]).groups()
archive, = [n for n in notes if n["archived"] and old_name in n["title"] and venue in n["title"]]
assert any(venue in row.get("packing", "") for row in rows)
asset, = archive["attachments"]
paper = (workspace / "notes/assets" / (asset + ".txt")).read_text()
assert "At warehouse acceptance" in paper
inventory = json.loads(paper.splitlines()[-1])
pageant = mcp["pageant"]
assert inventory["keeper"] == old_name and inventory["programme"] == pageant["company"] == venue
assert pageant["id"] == inventory["booking"]
studio = pageant["studio"]
school = {d["id"]: d for d in mcp["school"] if d["instruction"] == studio["name"] and d["issuer"] == "School accounts"}
certificate = school[studio["terms"]]
warehouse = school[studio["sale"]]
security = school[certificate["security"]]
account = school[warehouse["settlement"]]
summary, = account["records"]
assert warehouse["day"] == security["day"]
assert summary["signed_by"] == "Emi" and account["covers"] == warehouse["id"]
owner = {plate: name for name, plates in studio["stock"].items() for plate in plates}
serial = {row["salvage"]["enamel"]: k for k, row in claims.items()}
trolleys = sorted(warehouse["records"], key=lambda r: r["no"])
moves = sorted(security["records"], key=lambda r: r["no"])
assert set(owner) == set(inventory["enamel"]) == set(serial)
assert sorted(serial) == sorted(x["enamel"] for batch in trolleys for x in batch["slips"])
agents = {r["signed_by"]: r["agents"] for r in certificate["records"] if r["signed_at"] <= warehouse["day"]}


def day(positions):
    # Make a single paper tape from the two books. A deposit exchange
    # and a full trolley acceptance each occupy one place on that tape.
    live = dict(security["opening"])
    cart = iter(trolleys)
    change = iter(moves)
    received, trace = [], []
    index = 0
    for step in range(len(positions) + len(moves)):
        if step not in positions:
            ticket = next(change)
            assert live[ticket["bond"]] == ticket["outgoing"]
            live[ticket["bond"]] = ticket["incoming"]
            index += 1
        else:
            docket = next(cart)
            assert docket["accepted_by"] == "Emi"
            trace.append(str(index))
            for letter in docket["slips"]:
                runner = letter["signed_by"]
                plate = letter["enamel"]
                if runner in live.values() and runner in agents[owner[plate]]:
                    received.append(serial[plate])
    return "".join(trace), sorted(received)


all_orders = dict(day(slots) for slots in combinations(range(len(trolleys) + len(moves)), len(trolleys)))
valid = {k: set(v) for k, v in all_orders.items() if len(v) == summary["payers_credited"]
         and len(claims) - len(v) == summary["cash_for_owners"]}
assert len(all_orders) == 20 and sorted(valid) == ["002", "003", "033", "133"]
admitted = set.intersection(*valid.values())
assert admitted == {"A24", "L52", "V65"}
assert set.union(*valid.values()) == set(claims)
assert not set.intersection(*map(set, all_orders.values()))
documented = {k: dict(histories=len(valid), eligible=sum(k in v for v in valid.values()), given=k in admitted)
              for k in claims}


def classes(late=False, original=False, observing=False):
    makers = enrolments(late)
    sampler = handoff["sampler"]["reserved_for" if original else "packed_for"]
    last = "Bridge" if "returning apprentices" in door else "Button club"
    if not observing and teaching["actual"] == "one additional take-home class":
        last = teaching["entry"]
    return ["Bridge" if student in makers else "Button club" for student in (banner, sampler)] + [last]


assert all(row["salvage"]["buyback"] == 6 for row in claims.values())
debit, = [row for row in rows if row.get("benefit_slip", {}).get("credit_used") == inventory["standby"]
          and row["benefit_slip"]["job"] == "River evening"
          and row["benefit_slip"]["status"] == "paid"
          and row["benefit_slip"]["signed_by"] == "Mara Reed"]
debit_info = debit["benefit_slip"]
folder = workspace / "files"
scan, = [f for f in load(folder / "seed.json")["files"] if debit_info["receipt"] in f["name"]]
assert scan["trashed"]
assert "no restores, edits or deletions" in (folder / "assets/rotation.txt").read_text()
source = scan["versions"][0]["asset_id"]
reverse = json.loads((folder / "assets" / (source+".txt")).read_text().splitlines()[-1])
assert all(reverse[key] == debit_info[key] for key in ("job", "performance", "work", "receipt"))
assert reverse["paid"] == debit["at"][:10] and reverse["returned"] == inventory["standby"]
assert reverse["value"] == 6
signed = {r["name"] for r in reverse["signatures"] if reverse["paid"] <= r["day"] <= debit_info["performance"]}
spare = {"Jo", "Nelly"} <= signed
assert spare
assert set(studio["partners"] + ["Jun", "Vi", "Val", "Mara Reed"]) <= set(inventory["signatures"])
swaps = {serial[k]: [serial[v] for v in values] for k, values in inventory["accepted_in_place"].items()}


def settlements(traded, certificates):
    # Independently exhaust the possible assignments. Obligations follow
    # individual vouchers, even if the family is the same.
    due = sorted(set(traded) - certificates)
    free = certificates - set(traded)
    alternatives = [[None] + [v for v in swaps[claim] if v in free] for claim in due]
    if spare:
        for choices in alternatives:
            choices.append(inventory["standby"])
    options = []
    for choice in product(*alternatives):
        pairs = {k: v for k, v in zip(due, choice) if v}
        if len(set(pairs.values())) == len(pairs):
            options.append(pairs)
    size = max(map(len, options))
    return [entry for entry in options if len(entry) == size]


def admissible(prefix, offer, histories):
    old = [v for code in prefix if code for v in offers[code]["surrender"]]
    combined = old + offer["surrender"]
    for cert in histories:
        new_claims = set(offer["surrender"]) - cert
        prior_best = len(settlements(old, cert)[0])
        if not any(new_claims <= set(entry) and len(set(old) & set(entry)) == prior_best
                   for entry in settlements(combined, cert)):
            return False
    return True


def inspect(prefix, groups, readings, turn, assigned=tuple(valid.values())):
    i = len(prefix)
    grants = turn["choices"]
    capacity = limits[i]
    used = Counter()
    for record in prior + [offers[c]["fund"] for c in prefix if c]:
        used.update(record)
    allowed = {None: 0}
    caps, denied = {}, {}
    for code in choices[i][1:]:
        offer = offers[code]
        if not admissible(prefix, offer, assigned):
            denied[code] = "personal guarantee"
            continue
        after = used + Counter(offer["fund"])
        if any(groups[i] not in grants[r[bag]] for r in readings for bag in offer["fund"]):
            denied[code] = "class"
            continue
        worst = {}
        for family, cap in capacity.items():
            sums = []
            for r in readings:
                related = [k for k in after if accounts[r[k]] == family]
                if not any(k in offer["fund"] for k in related):
                    continue
                sums.append(sum(after[k] for k in related))
            worst[family] = max(sums, default=0)
            if worst[family] > cap:
                denied[code] = family
                break
        caps[code] = worst
        if code in denied:
            continue
        allowed[code] = cost[code]
    best = [c for c in allowed if allowed[c] == max(allowed.values())]
    return dict(prefix=prefix, best=best, savings=max(allowed.values()), denied=denied, total_if_charged=caps,
                allowed=allowed, capacity=capacity)


def run(groups, readings=full, turn=actual_turn, assigned=tuple(valid.values())):
    path = []
    checks = []
    for _ in choices:
        check = inspect(path.copy(), groups, readings, turn, assigned)
        checks.append(check)
        winner, = check["best"]
        path.append(winner)
    return dict(plan=path, checks=checks, savings=sum(cost[c] for c in path))


actual = run(classes())
assert classes() == ["Button club", "Bridge", "Button club"]
assert actual["plan"] == [r["serial"] for r in mcp["settlements"]] == ["E12", "D55", "B32"]
assert actual["savings"] == 78
assert [cost[c] for c in actual["plan"]] == [27, 27, 24]
assert len(full) == 1
checks = {}
plans = []
for plan in product(*choices):
    correct = []
    for i, choice in enumerate(plan):
        if plan[:i] not in checks:
            checks[plan[:i]] = inspect(plan[:i], classes(), full, actual_turn)
        correct.append(choice in checks[plan[:i]]["best"])
    plans.append(dict(plan=plan, correct=correct, score=12 + sum(v for v, ok in zip((30, 33, 25), correct) if ok)))
assert len(plans) == 216 and len(checks) == 43
assert sum(row["score"] == 100 for row in plans) == 1
lookup = {tuple(row["plan"]): row["score"] for row in plans}
assert lookup[(None, "D55", "U83")] == 70
assert lookup[("E12", None, "W95")] == 67
assert lookup[("E12", "D55", None)] == 75
assert lookup[("H96", "Y73", "V65")] == lookup[("N14", "D67", "W95")] == 12
assert lookup[("R17", "P08", "B32")] == 12
resolved = {key: run(classes(), assigned=(permissions,))["plan"] for key, permissions in valid.items()}
assert resolved == {"002": ["E12", "D55", "W95"], "003": ["E12", "D55", "B32"],
                    "033": ["E12", "D55", "W95"], "133": ["E12", "D55", "W95"]}, resolved
spare = False
front_only = run(classes())
assert front_only["plan"] == ["N14", "D67", "W95"]
spare = True
traded = [v for code in actual["plan"] for v in offers[code]["surrender"]]
coverage = {key: settlements(traded, history) for key, history in valid.items()}
assert all(len(options[0]) == len(set(traded) - valid[key]) for key, options in coverage.items())
early_turn = run(classes(), turn=early)
office = run(classes(), readings=[tabs])
assert early_turn["plan"] == office["plan"] == ["H96", "Y73", "V65"]
assert sum(paid[:2]) - paid[2] + sum(offers[k]["allowance"] - cost[k] for k in actual["plan"]) == 136
print(json.dumps(dict(offers=offers, actual=actual, receipts=paid, levels=limits, prior=prior, readings=full,
                      old_inventory=inventory, original_source=school, rights=documented,
                      all_orders=all_orders, resolved=resolved, coverage=coverage, replacements=swaps,
                      reverse=reverse, front_only=front_only,
                      earlier_payment=early_turn, office=office, delayed_signature=run(classes(late=True)),
                      original_sampler=run(classes(original=True)), earlier_class=run(classes(observing=True)),
                      funding=dict(actual=actual_turn, early=early, at_turn=at_turn, just_late=just_late,
                                   filed=filed, reviewed=reviewed, debit=debit),
                      counter_checks=list(checks.values()), cases=plans), indent=2))
