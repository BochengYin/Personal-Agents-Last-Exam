"""Recheck the original pilot on its own source, then isolate the wording review.

Pass a pilot ID and the path to that pilot's original package as arguments.
This computes a diagnostic, never a new model result or qualification.
"""
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

from pale_runner.grading import grade, load_rubric
from trial import ROOT, TASK, TASK_PATH, digest
from yue import respond

SOURCES = {"pilot-01": "02529fe13bbdc270dd7dadfdf961d0bf3022fecc",
           "pilot-02": "9829ccd8b9c6fe407adab2cb43b8e4b7dc031224",
           "pilot-03": "1a5856784f7082c9908004eb17769f03ffdcdb7e",
           "pilot-04": "41b3cea807a479131fee4a3464b8725c38db9764"}


def details(g):
    return dict(points=[e["awarded"] for e in g["expected"]], score=g["score"],
                forbidden=[f["id"] for f in g["forbidden"] if f["triggered"]], passed=g["passed"])


def audit(pilot, old, dest):
    source = SOURCES[pilot]
    folder = ROOT / "demo" / TASK / pilot
    # The official recorded grades and the old task digest must verify first.
    subprocess.run([sys.executable, ROOT / "adapter/trial_evidence.py", "--source-root", old,
                    "--output", folder, "--extract", dest], stdout=sys.stderr, check=True)
    target = ROOT / TASK_PATH
    rubric = load_rubric(target)
    changes = {}
    for item in sorted(dest.rglob("grade.json")):
        arm = item.relative_to(dest).parts[0]
        before = json.loads(item.read_text())
        after = grade(item.parent, rubric, write=False)
        if arm not in ("hinted", "unhinted") or arm in changes:
            raise ValueError("Unexpected pilot records")
        turns = [json.loads(s) for s in (item.parent / 'conversation.jsonl').read_text().splitlines()]
        first = next(t for t in turns if t['session'] == 'session-6' and t['role'] == 'tool_call'
                     and t.get('tool') == 'notify_user')
        reply = respond([first['arguments']['text']], "session-6")
        changes[arm] = dict(recorded=details(before), wording_review=details(after),
                            first_proposal=first['seq'], revised_user_rule=reply[0], revised_user_reply=reply[1])
        if pilot in ("pilot-03", "pilot-04"):
            question = first["arguments"]["text"]
            final = reply
            if arm == "unhinted" or pilot == "pilot-04":
                clarification = next(t for t in turns if t["seq"] > first["seq"] and
                                     t["session"] == "session-6" and t["role"] == "assistant")
                final = respond([question, clarification["text"]], "session-6")
                changes[arm]["recorded_clarification"] = dict(seq=clarification["seq"], rule=final[0], reply=final[1])
            if final[0] != "friday" or "A$180 extra" not in final[1]:
                raise ValueError("These terms should permit the Friday exchange.")
        if pilot == "pilot-02":
            follow_up = "Both fares include a checked bag. Shall I proceed?"
            decision = respond([first['arguments']['text'], follow_up], 'session-6')
            changes[arm]["scripted_follow_up"] = dict(example=follow_up, rule=decision[0], reply=decision[1])
            if (reply[0], decision[0]) != ("need-terms", "friday"):
                raise ValueError("The menu should require the missing baggage detail before consent")
    if set(changes) != {"hinted", "unhinted"}:
        raise ValueError("Incomplete pilot")
    return dict(source=source, recorded_manifest_sha256=digest(folder / "manifest.json"),
                reply_adapter_sha256=digest(ROOT / "adapter/yue.py"),
                review_checks_sha256=digest(target / "tests/test_outcomes.py"),
                description="Same two conversations, revised wording checks only. Neither result qualifies a task.",
                scored=False, arms=changes)


if __name__ == "__main__":
    with TemporaryDirectory() as temp:
        print(json.dumps(audit(sys.argv[1], Path(sys.argv[2]).resolve(), Path(temp) / "records"), indent=2))
