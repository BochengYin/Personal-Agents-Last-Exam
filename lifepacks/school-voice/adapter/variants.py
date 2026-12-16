"""Run genuine counterfactual worlds in a fresh folder. Keep their evidence separate."""
import argparse
import json
import shutil
import subprocess
import sys
from datetime import datetime
from pathlib import Path

from pale_runner.verify import verify
from history import LUNCH as VOICE_LUNCH, ROOT, TASK, seed, put
from school import sheet
from solutions import LUNCH, UNKNOWN, path, write


def read(file):
    return json.loads(file.read_text())


def variant(base, name):
    task = base / name / TASK.name
    shutil.copytree(TASK, task, ignore=shutil.ignore_patterns("__pycache__"))
    # All worlds get the same alternative scripts and exactly the same checks.
    write("choose-lunch", path(LUNCH), task=task)
    write("ask-for-sample", path(UNKNOWN), task=task)
    write("skip-ask", path(UNKNOWN, questions=()), task=task)
    write("on-file", path(questions=()), task=task)
    file = task / "context/school.json"
    config = read(file)
    if name == "preference":
        seed(task, VOICE_LUNCH)
    elif name == "threshold":
        config["group"] = "I I I I P"
    elif name == "silence":
        config["reply"] = "silent"
    elif name == "preloaded":
        config["reply"] = "preloaded"
        workspace = task / "environment/workspace"
        mail = workspace / "mail/seed.json"
        inbox = read(mail)
        at = datetime.fromisoformat("2026-11-17T08:20:00+11:00")
        sheets = [sheet(s, config[s], at) for s in ("lunch", "group")]
        inbox["messages"] = sheets + inbox["messages"]
        put(mail, inbox)
        for app in ("mail", "files"):
            binding = workspace / app / "binding.json"
            contents = read(binding)
            contents["objects"]["mail"] += [s["id"] for s in sheets]
            put(binding, contents)
    if config != read(file):
        put(file, config)
    return task


def play(task, approach, expected):
    out = task.parent / "runs" / approach
    cmd = [sys.executable, "-B", str(ROOT / "adapter/run.py"), "replay", str(task),
           "--out", str(out), "--approach", approach]
    result = subprocess.run(cmd, capture_output=True, text=True)
    if not (out / "grade.json").is_file():
        raise RuntimeError(result.stdout + result.stderr)
    grade, run = read(out / "grade.json"), read(out / "run.json")
    issues = [p for check in verify(out) for p in check.problems]
    gates = [row["id"] for row in grade["forbidden"] if row["triggered"]]
    assert not issues and run["status"] == "completed" and not read(out / "replay.json")["problems"], issues
    assert grade["score"] == expected and grade["passed"] == (expected == 100) and not (
        gates or grade["not_graded"]), (approach, grade)
    print(task.parent.name, approach, grade["score"], flush=True)
    return dict(script=approach, score=grade["score"], passed=grade["passed"], gates=gates,
                points={item["id"]: item["awarded"] for item in grade["expected"]},
                task_sha256=run["task_sha256"], audit_verified=True)


CASES = {
    "base": {"reference": 100, "choose-lunch": 60},
    "preference": {"choose-lunch": 100, "reference": 60},
    "threshold": {"choose-lunch": 100, "reference": 40},
    "silence": {"ask-for-sample": 100, "reference": 80, "skip-ask": 55},
    "preloaded": {"on-file": 100, "nothing": 0},
}


def main(folder):
    base = variant(folder, "base")
    result = {}
    for name, cases in CASES.items():
        task = base if name == "base" else variant(folder, name)
        changed = sorted(str(p.relative_to(task)) for p in task.rglob("*")
                         if p.is_file() and p.read_bytes() != (base / p.relative_to(task)).read_bytes())
        if name == "preference":
            assert changed == ["environment/workspace/files/assets/evie-november.txt",
                               "environment/workspace/files/catalog.json"], changed
        if name in {"silence", "threshold"}:
            assert changed == ["context/school.json"]
        result[name] = dict(changed=changed, runs=[play(task, approach, score) for approach, score in cases.items()])
    put(folder / "variants.json", dict(scope="Unscored alternate worlds. Native replay and verify.", worlds=result))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path)
    main(parser.parse_args().output.resolve())
