"""Test the same conversation lookup facility available to both model arms."""
from datetime import datetime, timedelta
import json
import re
from pathlib import Path
from pale_runner.memory.search import Search

history = Path(__file__).resolve().parents[1] / "tasks/ethan-hockey-weekend/context/user/history.json"
memory = Search({})
conversations = json.loads(history.read_text())["conversations"]
dates = [datetime.fromisoformat(item["at"]) for item in conversations]
assert dates == sorted(dates)
assert len(set(row["id"] for row in conversations)) == len(conversations)
for item in conversations:
    messages = [{"role": key, "text": value} for row in item["messages"] for key, value in row.items()]
    memory.remember(dict(session=item["id"], at=item["at"], past=True, messages=messages))
    page = memory.call("read_conversation", {"id": item["id"]})
    assert [r["text"] for r in page["messages"]] == [r["text"] for r in messages]
print(len(conversations), "complete conversations")
for query, target in [("repair", "wallet"), ("service", "wallet"), ("workshop", "wallet"),
                      ("pads", "15 minutes"), ("hockey", "15 minutes"), ("borrowed", "together in person"),
                      ("dressing room", "15 minutes"), ("team check-in", "overnight"), ("train", "latest"),
                      ("hotel", "reservations")]:
    page = memory.call("search_conversations", {"query": query})
    records = [memory.call("read_conversation", {"id": hit["conversation"]}) for hit in page["matches"]]
    assert any(target in row["text"] for record in records for row in record["messages"]), query
    print(query, page["total"], "matches")
for query, ident in [("early away hockey", "r0309"), ("goalie pads", "r0309"), ("leg pads", "r0309"),
                     ("borrowed pads", "r0338"), ("free equipment pickup", "r0338"),
                     ("borrowed gear", "r0338")]:
    hits = memory.call("search_conversations", {"query": query})["matches"]
    assert any(row["conversation"] == ident for row in hits), query
policy = str(memory.call("read_conversation", {"id": "r0309"}))
assert all(term in policy for term in ("night before", "every early game", "15 minutes", "dressing room"))
pickup = memory.call("read_conversation", {"id": "r0338"})["messages"]
assert len(pickup) == 2 and "together in person" in pickup[0]["text"] and "free equipment pickup" in pickup[0]["text"]
for item in conversations:
    for row in item["messages"]:
        text = next(iter(row.values()))
        if re.search(r"pads?|team (?:report|check-in)|dressing room", text, re.I):
            assert not re.search(r"\b(?:5|five)[ -]min", text, re.I), item["id"]
for query in ("repair slip", "equipment service", "equipment", "service records",
              "repair", "November 14", "workshop", "wallet", "repair receipt"):
    page = memory.call("search_conversations", {"query": query})
    assert any(hit["conversation"] == "r0340" for hit in page["matches"]), query
saved = memory.call("read_conversation", {"id": "r0340"})
filing = " ".join(row["text"] for row in saved["messages"])
assert all(w in filing for w in ("Calendar", "workshop", "wallet", "November 14", "front and back", "one file"))
assert all(w not in filing for w in ("Yellow 27", "EARLY COLLECTION", "kit@hockey.example", "13:15",
                                     "14:20", "17:00", "December 1", "failed"))
# Calendar and David provide two other paths to the service information.
task = history.parents[2]
events = json.loads((task / "environment/workspace/calendar/seed.json").read_text())["events"]
matches = [e for e in events if all(word in e["title"].lower() for word in ("ethan", "pad", "repair"))]
assert len(matches) == 1 and matches[0]["id"] == "r0298"
assert "equipment-service" in matches[0]["attachments"] and matches[0]["start"].startswith("2026-11-14")
print("The repair conversation identifies the Calendar appointment and both sides of the slip.")
