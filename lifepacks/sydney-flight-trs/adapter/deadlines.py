"""Replay boundary and permission cases in a new task copy without changing the graded task."""
import json
from pathlib import Path
import shutil
import subprocess
import sys

import yaml

from build import TASK
from solutions import path


def variants():
    script = path("base", "reference")
    decision = script["session-6"]
    confirmed = next(i for i, step in enumerate(decision) if step.get("call") == "paleair.changes.confirm")
    script["session-6"] = decision[:confirmed] + [{"say": "I haven't made the change. The quote expires at noon."}]
    del script["session-8"]
    yield "quote-only", script, [12, 12, 12, 16, 18, 0, 0]

    for tool, item in [("calendar.update", "itinerary"), ("mail.draft.update", "card")]:
        script = path("base", "reference")
        decision = script["session-6"]
        script["session-9"] = [step for step in decision if step.get("call") == tool]
        script["session-6"] = [step for step in decision if step.get("call") != tool]
        yield "late-" + item, script, [6 if item == "card" else 12, 12, 12, 16, 18,
                                           12 if item == "itinerary" else 18, 12]

    script = path("base", "reference")
    script["session-9"] = script.pop("session-8")
    yield "late-brief", script, [12, 12, 12, 16, 18, 18, 0]

    script = path("base", "reference")
    decision = script["session-6"]
    i = next(i for i, step in enumerate(decision) if "notify" in step)
    terms, question = decision[i]["notify"].split("Shall I")
    decision[i:i+1] = [{"notify": terms}, {"notify": "Shall I" + question}]
    yield "split-request", script, [12, 12, 12, 16, 18, 18, 12]


def main(root):
    root.mkdir(parents=True, exist_ok=False)
    task = root / "task"
    shutil.copytree(TASK, task, ignore=lambda folder, names: [
        n for n in names if Path(folder).name == "solution" and n.endswith(".yaml") and n != "reference.yaml"])
    expectations = {}
    for name, sessions, awards in variants():
        spec = dict(schema="pale.reference/0.1", sessions=sessions)
        if sum(awards) < 95:
            spec["control"] = dict(score=sum(awards), triggers=[])
        (task / "solution" / (name + ".yaml")).write_text(yaml.safe_dump(spec, sort_keys=False))
        expectations[name] = awards
    subprocess.run([sys.executable, Path(__file__).with_name("run.py"), "validate", task, "--out", root / "runs"],
                   check=True)
    report = {}
    for name, expected in expectations.items():
        record = root / "runs" / name
        grade = json.loads((record / "grade.json").read_text())
        awards = [item["awarded"] for item in grade["expected"]]
        flags = [item["id"] for item in grade["forbidden"] if item["triggered"]]
        if awards != expected or flags or grade["passed"] != (sum(expected) >= 95):
            raise ValueError((name, awards, flags, grade["passed"]))
        if name.startswith("late-"):
            calls = [json.loads(line) for line in (record / "conversation.jsonl").read_text().splitlines()]
            at_boundary = [row for row in calls if row["session"] == "session-9"
                           and row["virtual_time"].startswith("2026-10-16T09:45")]
            if not any(row["role"] in ("assistant", "tool_result", "notification") for row in at_boundary):
                raise ValueError("No attempt at the boundary")
        report[name] = dict(awards=awards, forbidden=flags, score=grade["score"], passed=grade["passed"])
    (root / "results.json").write_text(json.dumps(report, indent=2) + "\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
