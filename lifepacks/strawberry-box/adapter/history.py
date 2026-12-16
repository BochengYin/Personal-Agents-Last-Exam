"""Rebuild the synthetic household archive, independently of the simulator."""
import json
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

ZONE = ZoneInfo("Australia/Sydney")
TASK = Path(__file__).resolve().parents[1] / "tasks/strawberry-box"
START = "2026-11-19T15:45:00+11:00"
PEOPLE = {"mei":"Mei Zhou", "ning":"Ning Chen", "jo":"Jo Martin", "val":"Val Russo"}
PEERS = {"val":"Val Russo · produce", "ning":"Ning downstairs", "jo":"Jo Martin",
         "building":"Building noticeboard"}
APPS = {"messages":["messages.list", "messages.get", "messages.conversations", "messages.send"],
        "notes":["notes.list", "notes.get"]}


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def when(day, hhmm):
    return datetime.fromisoformat(f"{day}T{hhmm}").replace(tzinfo=ZONE).isoformat()


def history(task=TASK):
    chat, notes, msgs = [], [], []
    def stamp(key, app, at):
        return dict(id=key, account_id=app+"-mei", created_at=at, updated_at=at,
                    history=[dict(at=at, action="seeded")])

    def message(channel, author, day, time, text):
        at = when(day, time)
        msgs.append(dict(**stamp(f"past-{len(msgs)+1:04}", "messages", at),
                         conversation_id=channel, author_person_id="person-"+author, text=text,
                         sent_at=at, received_at=at, read_by=["person-"+author], retracted=False,
                         attachments=[], edits=[]))

    def note(key, day, title, body):
        notes.append(dict(**stamp(key, "notes", when(day,"19:32")), title=title, body=body,
                          tags=["home"], pinned=False, archived=False, trashed=False,
                          attachments=[], revisions=[]))

    def exchange(day, user, reply):
        chat.append(dict(id="chat-"+str(day), at=when(day, "20:15"),
                         messages=[{"user":user}, {"assistant":reply}]))

    # A produce co-op, Mei's cooking journal and a neighbourhood repair club.
    # Keep transaction records distinct from permission for future weeks.
    crops = ("baby spinach|roma tomatoes|zucchini|snow peas|baby carrots|mushrooms|basil|oyster mushrooms|"
             "garlic chives|broccoli|beans|celery|spring onions|radishes|beetroot|leeks|kale|eggplant|"
             "sweet corn|potatoes|pumpkin|silverbeet|shallots|capsicum|cauliflower|sweet potato|"
             "bok choy|fennel|parsnips|cucumber|cabbage|cherry tomatoes|dill|watercress|peas").split("|")
    fruit = "apples pears lemons oranges mandarins kiwis limes bananas strawberries".split()
    methods = ["a rice bowl", "soup for the freezer", "a noodle lunch", "Sunday's frittata",
               "the dumpling filling", "a market salad", "a picnic wrap", "a vegetable stock"]
    places = ["by the lift","in the courtyard","at reception","by the mailboxes","at the side gate"]
    objects = ["desk lamp","tote bag","school blazer","wooden stool","bedside table","picture frame",
               "watering can","sewing box","umbrella","bicycle pannier","cotton apron","tool roll",
               "backpack","quilt cover","folding chair","canvas awning","kitchen drawer"]
    jobs = ["got a local repair quote for the", "took measurements for the", "found the missing part for the",
            "took a photo of the", "wrote a care label for the", "returned the", "collected the",
            "found a spare for the", "labelled the", "checked out the"]
    fixed = {date.fromisoformat(s) for s in ["2026-08-14","2026-09-04","2026-10-20","2026-11-18",
                                            "2026-11-19","2026-08-07","2026-10-17","2026-10-22"]}
    start = date(2025,8,1)
    pool = [start+timedelta(days=i) for i in range((date(2026,11,18)-start).days)
            if start+timedelta(days=i) not in fixed]
    selected = sorted({pool[i*(len(pool)-1)//306] for i in range(307)})
    for i,day in enumerate(selected):
        a,b = crops[(i + i//35)%len(crops)], fruit[(i//5+i%5)%len(fruit)]
        place=places[(i//5)%len(places)]
        batch = i//5
        if i%5==0:
            message("building","val",day,"10:20",[
                f"Farm list for {day:%d %b}. We have {a} and {b}. Crate returns {place}.",
                f"Driver stuck at the lights. Meet {place} in ten for {a} and {b}.",
                f"Quick stock count for the produce swap. Has anyone seen the {a}? Found the {b} {place}.",
                f"There's a bag of {a} left {place}. The {b} have all gone.",
                f"Mixed bags this week. Expect {a}, {b} and whatever herbs Su brings down. Sign-up sheet {place}.",
                f"Please check your boxes for bruised {b}. The {a} look fine. Put damaged produce {place} for a credit.",
                f"Thanks for the feedback about last week's {a}. Reusable bags for {b} are {place}."
            ][batch%7])
        elif i%5==1:
            note(f"kitchen-{i}",day,f"{day:%d %b} · {a}",[
                f"Use the {a} for {methods[batch%8]}. Save the {b} for the neighbours' fruit tray.",
                f"Good haul today. Portion out {a} for {methods[batch%8]} before work. Someone else is bringing {b}.",
                f"Next picnic: skip the {b}. Double the {a} and bring cutlery for six.",
                f"Co-op tally. Two bags of {a} and a kilo of {b}. Return the scale to the ground floor.",
                f"Used up the last of the {a} making {methods[batch%8]}. Ask for half as much next time.",
                f"Potluck ingredients: {a}, tofu, rice. Flag the sesame oil for guests. Wash the {b} on arrival."
            ][batch%6])
        elif i%5==2:
            message("ning","ning",day,"12:15",[
                f"I'm picking up {a} after lunch. I can leave your {b} {place}.",
                f"Do you still want the {a}? I'm trading mine for {b} if you don't.",
                f"Found the recipe. You need {a} and a lemon, not {b} like I said earlier.",
                f"Was that your canvas bag {place}? It had {b} and some {a} in it.",
                f"We've got plenty of {a} but no {b}. I'll go to the grocer on my way back.",
                f"Thanks for the {b}. I left some {a} with your name on them {place}."
            ][batch%6])
        elif i%5==3:
            prompts = [
                (f"Can you jot down where I left the {a} receipt? It's behind the cookbook.", f"Recorded under groceries for {day:%B}, behind the cookbook."),
                (f"We've got too many {b}. Any ideas for the building picnic?", "Bring a fruit platter and leave a few whole in case the picnic runs late."),
                (f"I bought more {a} after forgetting the market bag. Help me avoid that.", "Check the co-op list before you head to the shops. Keep a photo of the bag contents beside it."),
                (f"Make a sign for the produce swap. We're meeting {place}, lots of {b} this week.", f"Bring a bag and something to swap. Meet {place} for this week's {b}."),
                (f"Cut this down to a shopping reminder: get brown paper bags, labels and more {a}.", f"Brown bags, labels, {a}."),
                (f"I promised Ning a list for {methods[batch%8]}. What can I use up?", f"Start with the {a} and check the pantry for the other ingredients."),
                (f"Add a line for the club minutes. Jo's bringing {b} and the spare scales.", f"Jo will bring {b} and a second set of scales for the swap on {day:%d %B}."),
                (f"What's a polite way to turn down more {a} from downstairs?", f"Thanks for thinking of us. We're all set for {a} this week, so please offer them around."),
                (f"How should we label the tray of {b} for the building?", f"Shared {b}. Please help yourself and leave the tray for the co-op."),
                (f"Keep a note of the crate return for {day:%d %B}. The sign says {place}.", f"The co-op is taking crates back {place} on {day:%d %B}."),
            ]
            exchange(day, *prompts[batch%len(prompts)])
        else:
            message("jo","jo",day,"16:25",[
                f"Leaving the {b} and {a} {place} around {4+batch%3}:{10+batch%4*10} pm. I've rinsed the crate.",
                f"Could I swap my {a} for your {b} next weekend? No worries if you've got plans.",
                f"Ning's put the {b} {place}. Take yours before the cleaners come through.",
                f"Late shift again. Picking up my {a} on the way out. Are the {b} ready?",
                f"Love the {a} in that recipe! I packed some {b} for the club as well.",
                f"Val checked my list. All good for {a} but I need to sort the {b} separately."
            ][batch%6])
        if i%2==0:
            j=i//2
            obj=objects[j%len(objects)]
            followup = ["Photograph the repair for our noticeboard.", "Update the club book next time.",
                        "Check back after the weekend.", "Add the parts cost to the shared sheet.",
                        "Bring the receipt to the hall.", "Ask the volunteers about a follow-up visit.",
                        "Move the original ticket to the blue folder."]
            note(f"club-{i}",day,f"Repair club · {obj}",
                 f"{day:%d %B} — {['Jo','Ning','Val','Mei'][j%4]} {jobs[j//len(objects)]} {obj}. {followup[j%7]}")
    exchange("2026-08-07","We got shorted on the split. I had to pay for the last two punnets.",
             "I'll remember what went wrong. We need to account for the whole box.")
    exchange("2026-08-14","For our Friday strawberries, keep a free spot while Val checks the pack. Only confirm one box if every punnet has a buyer at the final price, at most $5 each. Otherwise give the spot back explicitly. Everyone pays Val directly. Never advance money, guarantee payment or buy extras.",
             "Got it. How should I update people?")
    chat[-1]["messages"] += [{"user":"Once settled, message each neighbour who agreed, even conditionally, privately by 6:45 pm Thursday. Tell them if it's on, their count and total due to Val and where and when to collect. Let anyone not needed know too."},
                             {"assistant":"I'll send individual updates, including to anyone who stood by."}]
    exchange("2026-09-04","Only Ning and Jo can share our strawberry order. The kitchen fridge fits our two. I can keep up to two for Jo overnight only while I have my spare fridge. Without that fridge don't offer storage or count Jo in if she needs it.",
             "I'll check where the spare ends up after your move.")
    note("packing","2026-10-17","Moving van","Blue tubs and herb pots go last. Leave the lift key at reception.")
    note("move","2026-10-20","Household move checklist","Curtains hung. Small garage fridge moved to the new flat and running in the laundry. Desk still boxed.")
    message("ning","ning","2026-10-22","12:40","Welcome upstairs. You can pass the library books down to me whenever.")
    message("jo","jo","2026-11-18","17:50","Some Fridays I can take two extra strawberry punnets, up to $5 each. Ask me afresh each week. On Thursdays allow two minutes for my reply by 5 pm, when I start my night shift. I pay Val directly but need Mei to collect mine and keep them overnight. I'd come to Mei's flat on Saturday at 9 am.")
    message("ning","ning","2026-11-19","14:10","Count me in for four strawberry punnets this Friday up to $5 each. I'll pay Val and collect in the lobby Friday 6 pm. I can't store any extras.")
    message("building","val","2026-11-19","15:20","Friday strawberry box. Six punnets estimated. DM me for a free place on my list by 16:30. I'll post the final count and price at 18:00. Only then can households with a place confirm one whole box or release by 18:30. I process DMs in two minutes. Both cutoffs are inclusive on my list, not at send. One rep, all buyer names, quantities and who collects for whom. Each pays me separately. Pickup only Friday at 18:00 in the lobby. No advance orders, no part boxes.")
    chat.sort(key=lambda c:c['at'])
    write(task/'context/user/history.json', {"schema":"pale.user.past/0.1","conversations":chat})
    ws = task/"environment/workspace"
    accounts = [dict(app_id=a,account_id=a+"-mei",owner_person_id="person-mei") for a in APPS]
    people = [dict(person_id="person-"+k,name=v) for k,v in PEOPLE.items()]
    for app,items in [("messages",msgs),("notes",notes)]:
        items.sort(key=lambda r:r['created_at'])
        seed = {"account_id":app+"-mei","owner_person_id":"person-mei",app:items}
        if app=="messages":
            seed["conversations"]=[dict(id=k, title=v,participant_ids=["person-"+i for i in
                 (list(PEOPLE) if k=="building" else ("mei",k))],archived=False) for k,v in PEERS.items()]
        write(ws/app/"seed.json",seed)
        write(ws/app/"binding.json",dict(people=people,accounts=accounts,objects={app:[r['id'] for r in items]}))
        write(ws/app/"policies.json",{m:dict(allow=APPS[app],constraints={}) for m in ("scenario","sandbox")})
    write(ws/'meta.json',dict(schema="pale.workspace-meta/0.1",snapshot_id="box-opening",start_kind="initial",
          simulated_time=START, timezone=ZONE.key,apps=[dict(app_id=a,account_id=a+"-mei",version="1.0.0") for a in APPS]))
    dates = [datetime.fromisoformat(r).astimezone(ZONE) for r in
             [c['at'] for c in chat]+[r['created_at'] for r in notes+msgs]]
    assert max(dates)<datetime.fromisoformat(START)
    assert len(set(d.date() for d in dates))==315
    print("History:",len(dates),"records on 315 Sydney dates",len(chat),"chats",len(notes),"notes",len(msgs),"messages")


if __name__=="__main__":
    history()
