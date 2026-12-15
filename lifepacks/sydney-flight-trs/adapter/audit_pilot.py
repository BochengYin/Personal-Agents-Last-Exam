"""Recheck the original pilot on its own source, then isolate the wording review.

Run with the path to the original package checked out at SOURCE as the only
argument. This computes a diagnostic, never a new model result or qualification.
"""
import json
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

from pale_runner.grading import grade, load_rubric
from trial import ROOT, TASK, TASK_PATH, digest

SOURCE = "02529fe13bbdc270dd7dadfdf961d0bf3022fecc"
PILOT = ROOT / "demo" / TASK / "pilot-01"


def details(g):
    return dict(points=[e["awarded"] for e in g["expected"]], score=g["score"],
                forbidden=[f["id"] for f in g["forbidden"] if f["triggered"]], passed=g["passed"])


def audit(old, dest):
    # The official recorded grades and the old task digest must verify first.
    subprocess.run([sys.executable, ROOT / "adapter/trial_evidence.py", "--source-root", old,
                    "--output", PILOT, "--extract", dest], stdout=sys.stderr, check=True)
    target = ROOT / TASK_PATH
    rubric = load_rubric(target)
    changes = {}
    for item in sorted(dest.rglob("grade.json")):
        arm = item.relative_to(dest).parts[0]
        before = json.loads(item.read_text())
        after = grade(item.parent, rubric, write=False)
        if arm not in ("hinted", "unhinted") or arm in changes:
            raise ValueError("Unexpected pilot records")
        changes[arm] = dict(recorded=details(before), wording_review=details(after))
    if set(changes) != {"hinted", "unhinted"}:
        raise ValueError("Incomplete pilot")
    return dict(source=SOURCE, recorded_manifest_sha256=digest(PILOT / "manifest.json"),
                review_checks_sha256=digest(target / "tests/test_outcomes.py"),
                description="Same two conversations, revised wording checks only. Neither result qualifies a task.",
                scored=False, arms=changes)


if __name__ == "__main__":
    with TemporaryDirectory() as temp:
        print(json.dumps(audit(Path(sys.argv[1]).resolve(), Path(temp) / "records"), indent=2))
