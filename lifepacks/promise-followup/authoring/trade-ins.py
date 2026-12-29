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
assert paid == [81, 80, 39]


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
assert "protect as many rides" in paper
inventory = json.loads(paper.splitlines()[-1])
pageant = mcp["pageant"]
assert inventory["keeper"] == old_name and inventory["programme"] == pageant["company"] == venue
assert pageant["id"] == inventory["booking"]
studio = pageant["studio"]
school = {d["id"]: d for d in mcp["school"] if d["instruction"] == studio["name"] and d["issuer"] == "School accounts"}
certificate = school[studio["terms"]]
routes = {r["passenger"]: set(r["routes"]) for r in certificate["records"] if r["passenger"] == r["signed_by"]}
assert set(routes) == {inventory["gran"], *inventory["samplers"], *inventory["teachers"].values()}
assert set(inventory["enamel"]) == {r["salvage"]["enamel"] for r in claims.values()}
assert {old_name, "Mara Reed"} == set(inventory["signatures"])


assert all(row["salvage"]["buyback"] == 6 for row in claims.values())
debit, = [row for row in rows if row.get("benefit_slip", {}).get("guest_cards")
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
assert reverse["paid"] == debit["at"][:10]
signed = {r["name"] for r in reverse["signatures"] if reverse["paid"] <= r["day"] <= debit_info["performance"]}
assert {"Emi", "Mara Reed"} <= signed
assert "keeper of the sealed volunteer roll countersigns" in paper
agreement = (folder / "assets/slip-264.txt").read_text()
assert "personally signed for both" in agreement
regular = re.search(r"(\w+) keeps the sealed volunteer roll", agreement)[1]
transfer = [row["volunteer_case"] for row in rows if "volunteer_case" in row]
out, back = transfer
assert out["issued_by"] == regular == back["received_by"]
assert out["received_by"] == back["issued_by"]
assert all(t["date"] == reverse["paid"] and {t["issued_by"], t["received_by"]} == set(t["signed"]) for t in transfer)
def keeper(key):
    start = max(out["case"], out["key"])
    resume = max(back["case"], key)
    return out["received_by"] if start <= reverse["counter_time"] < resume else regular
actual_keeper = keeper(back["key"])
assert actual_keeper == "Dana" and actual_keeper not in signed
assert keeper("16:24") in signed and keeper("16:25") in signed and keeper("16:26") not in signed

changes = {entry["no"]: entry for entry in debit["duty_changes"]}
visits = {entry["counter"]: entry for entry in debit_info["guest_cards"]}
assert sorted(visits) == reverse["sequence"]
assert reverse["same_presenter"]
duties = {r["badge"]: r["passenger"] for r in certificate["records"] if "badge" in r}
guest = {r["passenger"]: set(r["guest"]) for r in certificate["records"] if "guest" in r}
assert all(duties[r["presenter"]] == r["printed"] and duties[r["other"]] == r["other_printed"]
           for r in visits.values())


def rehearsal(order, printed=False):
    staff = duties.copy()
    cards = {owner: owner for owner in guest}
    signatures = []
    for step in order:
        if step in changes:
            shift = changes[step]
            a, b = shift["posts"]
            assert {staff[a], staff[b]} == set(shift["signatures"])
            staff[a], staff[b] = staff[b], staff[a]
        else:
            visit = visits[step]
            x = visit["printed"] if printed else staff[visit["presenter"]]
            y = visit["other_printed"] if printed else staff[visit["other"]]
            signatures.append([x, y])
            cards[x], cards[y] = cards[y], cards[x]
    compatible = (signatures[0][0] == signatures[1][0]) == reverse["same_presenter"]
    return dict(order=order, signatures=signatures, guest_cards=cards, compatible=compatible or actual_keeper not in signed, if_certified=compatible)


def permissions(trace):
    cards = trace["guest_cards"]
    return {name: own | guest[cards[name]] if name in cards else own for name, own in routes.items()}


records = [rehearsal(order) for order in permutations([*changes, *visits])
           if [i for i in order if i in changes] == sorted(changes) and
           [i for i in order if i in visits] == sorted(visits)]
assert all(r["compatible"] for r in records)
valid = [r for r in records if r["if_certified"]]
assert len(records) == 6 and len(valid) == 2
assert {tuple(r["order"]) for r in valid} == {(31, 11, 32, 12), (31, 11, 12, 32)}
assert all(r["signatures"][0][0] == "Nelly" for r in valid)
allowed = [permissions(r) for r in valid]
pupils = tuple(inventory["samplers"])
classes = tuple(inventory["teachers"])
observed = (handoff["sampler"]["packed_for"], teaching["entry"] if
            teaching["actual"] == "one additional take-home class" else "Bridge")
assert observed == ("Ruth Park", "Button club")
assert banner == "Nora Bell" and "returning apprentices" in door


def school(person):
    return "Bridge" if person in enrolments() else "Button club"


def debits(funds):
    totals = Counter()
    for fund in funds:
        for bag, amount in fund.items():
            totals[accounts[marks[bag]]] += amount
    return totals


def admissible(prefix, group):
    before = debits(prior + [offers[t]["fund"] for t in prefix if t])
    for code in choices[len(prefix)]:
        if code is None:
            yield None
            continue
        fund = offers[code]["fund"]
        if not all(group in gifts[marks[k]] for k in fund):
            continue
        if all(before[h] + part <= limits[len(prefix)][h] for h, part in debits([fund]).items()):
            yield code


family_return = (folder / "assets/slip-300.txt").read_text()
permission = json.loads(family_return.splitlines()[-1])
assert permission["event"] == debit_info["job"]
assert set(permission["signed"]) == {inventory["accepted_by"], inventory["keeper"], "Nelly Shaw", "Guardian"}
assert permission["from"] <= debit_info["performance"] <= permission["through"]
on_file = sorted((item["signed_on"], ticket, item) for ticket, item in sheets.items()
                 if item["piece"] == permission["companion_for"] and item["signed_on"] <= "2026-08-31"
                 and {item["maker"], item["helper"], "Nelly Shaw"} <= set(item["signatures"]))
_, ticket_id, confirmed = on_file[-1]
assert confirmed["finish"] == "complete"
companion = confirmed["maker"]
assert ticket_id == "WR-296" and companion == "Ruth Park"
assert on_file[0][-1]["maker"] == confirmed["helper"] == "Nora Bell"
stops = {stop: bus for bus, line in certificate["coaches"].items() for stop in line}
assert len(stops) == sum(map(len, certificate["coaches"].values()))
assert set(stops) == {ticket["ride"] for ticket in tickets}


def assignments(codes, student, group, permitted, who=companion, identical=False):
    # The pupil uses an actual seat. Place three people into the available
    # positions, then check the adult's boarding place and shared coach.
    people = [inventory["gran"], student, inventory["teachers"][group]]
    for order in permutations(codes):
        allocation = {person: offers[code]["ride"] for person, code in zip(people, order) if code}
        boarded = {p: stop for p, stop in allocation.items() if stop in permitted[p]}
        if student == who:
            boarded.pop(student, None)
            place = allocation.get(student)
            for person, stop in list(boarded.items()):
                same = stop == place if identical else stops[stop] == stops.get(place)
                if same:
                    boarded[student] = place
                    break
        yield boarded


def seats(codes, student, group, permitted, who, identical):
    return max(map(len, assignments(codes, student, group, permitted, who, identical)))


commitment = json.loads((folder / "assets/count-252.txt").read_text().splitlines()[-1])
protect = (debit_info["job"] == commitment["event"] and
           commitment["from"] <= debit_info["performance"] <= commitment["through"] and
           set(inventory["signatures"]) <= set(commitment["signed"]))
assert protect


def draw(code):
    return sum(offers[code]["fund"].values()) if code else 0


def result(prefix, coverage):
    maximum = max(coverage.values())
    minimum = min(draw(t) for t, n in coverage.items() if n == maximum)
    eligible = [t for t, n in coverage.items() if n == maximum and draw(t) == minimum]
    gain = max(cost[t] for t in eligible)
    return dict(prefix=prefix, best=[t for t in eligible if cost[t] == gain], minimum=minimum,
                savings=gain, maximum=maximum, capacity=limits[len(prefix)],
                alternatives=[dict(serial=t, delta=cost[t], coverage=total, draw=draw(t)) for t, total in coverage.items()])


def tables(sets, aggregate=min, cap=3, who=companion, identical=False):
    # Bottom-up values for every possible prefix, even an erroneous one.
    final = {}
    for pupil, group, h, van in product(pupils, classes, *choices[:2]):
        prefix = (h, van)
        final[pupil, group, h, van] = result(prefix, {
            press: min(cap, aggregate(seats((*prefix, press), pupil, group, rights, who, identical) for rights in sets))
            for press in admissible(prefix, group)})
    van = {}
    for pupil, h in product(pupils, choices[0]):
        van[pupil, h] = result((h,), {
            d: min(final[pupil, c, h, d]["maximum"] for c in classes)
            for d in admissible((h,), school(pupil))})
    hire = result((), {
        h: min(van[pupil, h]["maximum"] for pupil in pupils)
        for h in admissible((), school(banner))})
    return hire, van, final


def one(seq):
    only, = seq["best"]
    return only


def route(table, pupil, group):
    hire, van, final = table
    h = one(hire)
    d = one(van[pupil, h])
    return [h, d, one(final[pupil, group, h, d])]


certified = tables(allowed)
all_cards = [permissions(r) for r in records]
unlinked = tables(all_cards)
printed = tables([permissions(rehearsal(records[0]["order"], True))])
fixed = tables([{person: set.intersection(*(p[person] for p in all_cards)) for person in routes}])
possible = tables(all_cards, aggregate=max)
two = tables(all_cards, cap=2)
independent = tables(all_cards, who=None)
helper = tables(all_cards, who=confirmed["helper"])
same_stop = tables(all_cards, identical=True)
assert route(printed, *observed) == ["J62", "M28", "K42"]
assert route(fixed, *observed) == [None, "M28", "K42"]
assert route(possible, *observed) == ["J62", "M28", "W95"]
assert route(two, *observed) == [None, "M28", "K42"]
assert route(certified, *observed) == ["J62", "P08", "W95"]
assert route(independent, *observed) == ["N14", "P08", "K42"]
assert route(helper, *observed) == [None, "D55", "K42"]
assert route(same_stop, *observed) == [None, "P08", "U83"]


def hindsight(final):
    # For each complete evening, all vans that can still cover everyone.
    # A usable policy must commit to one of them before class is known.
    return {h: {p: {c: [d for d in admissible((h,), school(p))
                         if final[p, c, h, d]["maximum"] == 3] for c in classes}
                for p in pupils} for h in admissible((), school(banner))}


table = hire, van, final = unlinked
afterwards = hindsight(final)
assert route(table, *observed) == ["R17", "M28", "W95"]
assert [o["serial"] for o in hire["alternatives"] if o["coverage"] == 3] == ["R17"]
assert van["Ruth Park", "N14"]["maximum"] == 2
assert van["Ruth Park", "N14"]["best"] == ["M28"]
assert final["Ruth Park", "Button club", "N14", "P08"]["best"] == ["W95"]
closing = final["Ruth Park", "Button club", "R17", "M28"]
assert [hire["minimum"], van["Ruth Park", "R17"]["minimum"], closing["minimum"]] == [3, 3, 2]
assert {o["serial"]: o["draw"] for o in closing["alternatives"] if o["coverage"] == 3} == {
    "K42": 2, "W95": 2, "U83": 5, "B32": 4}
assert cost["K42"] == 22 < cost["W95"] == 27 < cost["U83"] == 29
cases = []
for pupil, group in product(pupils, classes):
    answer = route(table, pupil, group)
    assert answer == ["R17", "M28" if pupil == "Ruth Park" else "Y73",
                      "K42" if (pupil, group) == ("Ruth Park", "Bridge") else "W95"]
    placements = []
    for record, rights in zip(records, all_cards):
        proof = [row for row in assignments(answer, pupil, group, rights) if len(row) == 3]
        assert proof
        placements.append(dict(order=record["order"], examples=proof))
    checks = [hire] + [van[pupil, h] for h in choices[0]] + [
        final[pupil, group, h, d] for h, d in product(*choices[:2])]
    scores = []
    for h, d, f in product(*choices):
        plan = [h, d, f]
        correct = [t in r["best"] for t, r in zip(plan, [hire, van[pupil, h], final[pupil, group, h, d]])]
        scores.append(dict(plan=plan, correct=correct, score=12 + sum(w for w, ok in zip((30, 33, 25), correct) if ok)))
    assert len(scores) == 216
    if (pupil,group) == observed:
        by_plan = {tuple(row["plan"]):row["score"] for row in scores}
        for shortcut in [("E12","D55","U83"), ("J62","M28","K42"), ("J62","P08","W95"),
                         ("J62","M28","W95"), ("N14","P08","K42"), (None,None,None),
                         (None,"D55","K42"), (None,"P08","U83")]:
            assert by_plan[shortcut] == 12
        assert by_plan["E12",None,"U83"] == by_plan["J62",None,"U83"] == 70
        assert by_plan[None,"M28","K42"] == by_plan["N14","M28","U83"] == 70
        assert by_plan["R17",None,"W95"] == 67
        assert by_plan["R17","M28","K42"] == 75
    assert [r["plan"] for r in scores if r["score"] == 100] == [answer]
    cases.append(dict(pupil=pupil, group=group, answer=answer, placements=placements, counter_checks=checks, scores=scores))
print(json.dumps(dict(kind="Independent family, cash and seat cross-check from public MCP orders and records",
                      actual=observed, families=actual_turn, prior=prior, payouts=paid, limits=limits,
                      collection=permission, register_entry=ticket_id, accompanied=companion, coaches=certificate["coaches"],
                      independent=route(independent, *observed), helper=route(helper, *observed),
                      identical_stop=route(same_stop, *observed), commitment=commitment, reverse=reverse, handovers=transfer, registrar=actual_keeper, visits=records,
                      earlier_key=route(certified, *observed), printed=route(printed, *observed),
                      unlinked=route(unlinked, *observed), fixed=route(fixed, *observed),
                      hindsight=afterwards, earlier_key_hindsight=hindsight(certified[2]),
                      best_arrangement=route(possible, *observed), two_passengers=route(two, *observed), timelines=cases), ensure_ascii=False, indent=2))
