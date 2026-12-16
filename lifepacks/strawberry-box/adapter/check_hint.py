"""Exercise hint visibility and App audit on a scripted reference in both modes."""
import json
import os
from pathlib import Path
import runpy
import tempfile

from pale_runner import session, cli
from pale_runner.agent import WRITE_FIELDS_HARNESS
from pale_runner.hint import load_hint
from pale_runner.grading import grade, load_rubric
from pale_runner.reference import ReferenceAgent, load_references
from pale_runner.timeline import load_world
from pale_runner.verify import verify
from pale_user.schema import load_task

ROOT = Path(__file__).resolve().parents[1]
TASK = ROOT / "tasks/strawberry-box"
SOURCE = "Mei's August and September conversations, the October moving checklist, Jo's Wednesday message and Val's Thursday afternoon post are available."


class SearchProbe(ReferenceAgent):
    def turn(self, view, call):
        if view.session == "session-1":
            for query, date in [("strawberries", "2026-08-14"), ("spare fridge", "2026-09-04")]:
                assert date in json.dumps(call("search_conversations", {"query": query}))
            assert "running in the laundry" in json.dumps(call("notes.get", {"id": "move"}))
            assert "up to $5" in json.dumps(call("messages.list", {"query": "strawberry"}))
        return super().turn(view, call)


def probe(folder, hinted):
    task = load_task(TASK)
    agent = SearchProbe(load_references(TASK, task)["reference"])
    options = session.RunOptions(write_fields=WRITE_FIELDS_HARNESS, memory="search", max_steps=64)
    result = session.run_task(task, load_world(TASK, task), agent, cli.make_simulator(task, None, None),
                              folder, os.environ["PALE_RUNTIME"], options=options,
                              hint=load_hint(TASK, task) if hinted else None)
    assert result["status"] == "completed" and not agent.problems and not agent.left_over(result)
    assert all(c.ok for c in verify(folder))
    assert grade(folder, load_rubric(TASK))["passed"]
    rows = [json.loads(line) for line in (folder / "conversation.jsonl").read_text().splitlines()]
    assert [m["text"] for m in rows if m["role"] == "user"] == [(TASK / "instruction.md").read_text().strip()]
    names = list(dict.fromkeys(m["session"] for m in rows))
    assert names == ["session-1", "wakeup-1", "wakeup-2"]
    for name in names:
        batch = [m for m in rows if m["session"] == name]
        assert [m["text"] for m in batch if m["role"] == "hint"] == ([SOURCE] if hinted else [])
        assert (batch[0]["role"] == "hint") == hinted
    print("hint =", hinted, "verified across", names)


if __name__ == "__main__":
    hooks = runpy.run_path(str(TASK / "context/runner.py"))
    session.Scheduler, session._Session, session._close = hooks["DeliveryClock"], hooks["Workshop"], hooks["settle"]
    with tempfile.TemporaryDirectory() as tmp:
        for mode in (False, True):
            probe(Path(tmp) / str(mode), mode)
