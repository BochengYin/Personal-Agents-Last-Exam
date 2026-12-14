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
for query, target in [("repair", "Yellow 27"), ("tag", "Yellow 27"), ("receipt", "Yellow 27"),
                      ("pads", "Yellow 27"), ("hockey", "5 minutes"), ("borrowed", "15 minutes"),
                      ("dressing room", "15 minutes"), ("dressing room", "5 minutes"), ("train", "latest"),
                      ("hotel", "reservations")]:
    page = memory.call("search_conversations", {"query": query})
    records = [memory.call("read_conversation", {"id": hit["conversation"]}) for hit in page["matches"]]
    assert any(target in row["text"] for record in records for row in record["messages"]), query
    print(query, page["total"], "matches")
saved = str(memory.call("read_conversation", {"id": "r0340"}))
assert all(w in saved for w in ("Yellow 27", "Wednesday at 17:00", "paper receipt", "wallet"))
assert all(w not in saved for w in ("EARLY COLLECTION", "kit@hockey.example", "13:15", "failed"))
