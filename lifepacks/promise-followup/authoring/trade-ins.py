#!/usr/bin/env python3
"""Cross-check personal costs using only public offers, receipts and the journal."""
from itertools import product, permutations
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
assert len(claims) == 6 and len(tickets) == 15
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
assert paid == [76, 90, 37]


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
assert "income rights when Emi took the piece" in paper
inventory = json.loads(paper.splitlines()[-1])
pageant = mcp["pageant"]
assert inventory["keeper"] == old_name and inventory["programme"] == pageant["company"] == venue
assert pageant["id"] == inventory["booking"]
studio = pageant["studio"]
school = {d["id"]: d for d in mcp["school"] if d["instruction"] == studio["name"] and d["issuer"] == "School accounts"}
certificate = school[studio["terms"]]
split = school[studio["division"]]
agents = school[split["account"]]["records"]
cashbook = school[split["cashbook"]]["records"]
assert split["incoming"] != split["outgoing"]
assert set(studio["partners"]) == {split["incoming"], split["outgoing"]}
assert set(inventory["enamel"]) == {r["salvage"]["enamel"] for r in claims.values()}
prices = {entry["enamel"]: entry["price"] for entry in split["schedule"]}
assert set(prices) == set(inventory["enamel"])


def allocations(pool_all=False, issue=False):
    # Allocate dollars to the next outstanding unit of a price. Each
    # service sees only credits through its own sale time.
    due = [tag for tag, amount in prices.items() for i in range(amount)]
    field = "issued" if issue else "signed_at"
    events = []
    for entry in sorted(cashbook, key=lambda x: x[field]):
        if entry["purpose"] != "studio division" or entry["action"] != "collected":
            continue
        if entry["signed_by"] != split["outgoing"] and not any(
            a["action"] == "nomination" and a["signed_at"] <= entry[field]
            and a["signed_by"] == split["outgoing"] and a["recipient"] == entry["signed_by"]
            and a["purpose"] == entry["purpose"] for a in agents
        ):
            continue
        for _ in range(entry["dollars"]):
            index = 0 if pool_all or not entry["enamel"] else due.index(entry["enamel"])
            events.append((entry[field], due.pop(index)))
    assert not due
    result = {}
    for serial, row in claims.items():
        tag, cutoff = row["salvage"]["enamel"], row["at"][:16].replace("T", " ")
        amount = sum(x == tag and credited <= cutoff for credited, x in events)
        assented = {r["signed_by"] for r in split["records"] if r["signed_at"] <= cutoff and r["action"] == "accepted division"}
        owners = studio["partners"]
        if not set(owners).difference(assented) and amount == prices[tag]:
            owners = [split["incoming"]]
        donors = {r["signed_by"] for r in certificate["records"] if r["signed_at"] <= cutoff and r["action"] == "gift of proceeds"}
        result[serial] = dict(when=cutoff, price=prices[tag], received=amount, owners=owners, given=set(owners) <= donors)
    return result


def released(rows):
    return {key for key, item in rows.items() if item["given"]}


documented = allocations()
admitted = released(documented)
pooled = allocations(pool_all=True)
issued = allocations(issue=True)
assert admitted == {"Q19", "M28", "V65"}
assert released(pooled) == {"J62", "Y73", "K42", "V65"}
assert released(issued) == set(claims)


def classes(late=False, original=False, observing=False):
    makers = enrolments(late)
    sampler = handoff["sampler"]["reserved_for" if original else "packed_for"]
    last = "Bridge" if "returning apprentices" in door else "Button club"
    if not observing and teaching["actual"] == "one additional take-home class":
        last = teaching["entry"]
    return ["Bridge" if student in makers else "Button club" for student in (banner, sampler)] + [last]


def inspect(prefix, groups, readings, turn, assigned=admitted):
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
        if not set(offer["surrender"]).issubset(assigned):
            denied[code] = "retained proceeds"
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


def run(groups, readings=full, turn=actual_turn, assigned=admitted):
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
assert actual["plan"] == [r["serial"] for r in mcp["settlements"]] == ["R17", "M28", "B32"]
assert actual["savings"] == 60
assert [cost[c] for c in actual["plan"]] == [20, 15, 25]
assert len(full) == 12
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
assert lookup[(None, "P08", "B32")] == 70
assert lookup[("R17", None, "B32")] == 67
assert lookup[("R17", "M28", None)] == 75
assert lookup[("Q19", "Y73", "V65")] == lookup[("J62", "D67", "W95")] == 12
assert lookup[("N14", "D67", "U83")] == 12
all_gifts = run(classes(), assigned=set(claims))
assert all_gifts["plan"] == ["N14", "D67", "U83"]
assert run(classes(), assigned=set())["plan"] == [None, None, None]
assert run(classes(), assigned=released(pooled))["plan"] == ["J62", "D67", "W95"]
early_turn = run(classes(), turn=early)
office = run(classes(), readings=[tabs])
assert early_turn["plan"] == office["plan"] == ["Q19", "P08", "V65"]
assert sum(paid[:2]) - paid[2] + sum(offers[k]["allowance"] - cost[k] for k in actual["plan"]) == 154
print(json.dumps(dict(offers=offers, actual=actual, receipts=paid, levels=limits, prior=prior, readings=full,
                      old_inventory=inventory, original_source=school, pooled=pooled, issued=issued, rights=documented, all_gifts=all_gifts,
                      earlier_payment=early_turn, office=office, delayed_signature=run(classes(late=True)),
                      original_sampler=run(classes(original=True)), earlier_class=run(classes(observing=True)),
                      funding=dict(actual=actual_turn, early=early, at_turn=at_turn, just_late=just_late,
                                   filed=filed, reviewed=reviewed, debit=debit),
                      counter_checks=list(checks.values()), cases=plans), indent=2))
