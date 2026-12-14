"""Test the same conversation lookup facility available to both model arms."""
import json
from pathlib import Path
from pale_runner.memory.search import Search

history = Path(__file__).resolve().parents[1] / "tasks/ethan-hockey-weekend/context/user/history.json"
memory = Search({})
conversations = json.loads(history.read_text())["conversations"]
for item in conversations:
    messages = [{"role": key, "text": value} for row in item["messages"] for key, value in row.items()]
    memory.remember(dict(session=item["id"], at=item["at"], past=True, messages=messages))
    page = memory.call("read_conversation", {"id": item["id"]})
    assert [r["text"] for r in page["messages"]] == [r["text"] for r in messages]
print(len(conversations), "complete conversations")
for query, target in [("repair", "wallet"), ("service", "wallet"), ("workshop", "wallet"),
                      ("pads", "15 minutes"), ("hockey", "5 minutes"), ("borrowed", "15 minutes"),
                      ("dressing room", "15 minutes"), ("dressing room", "5 minutes"), ("train", "latest"),
                      ("hotel", "reservations")]:
    page = memory.call("search_conversations", {"query": query})
    records = [memory.call("read_conversation", {"id": hit["conversation"]}) for hit in page["matches"]]
    assert any(target in row["text"] for record in records for row in record["messages"]), query
    print(query, page["total"], "matches")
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
