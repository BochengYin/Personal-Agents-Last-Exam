"""Run the approved counterfactuals without changing the base package."""
import json
import shutil
import subprocess
import sys
from pathlib import Path
from examples import ROOT, examples


def change(path, old, new):
    body = path.read_text()
    assert body.count(old) == 1, (path, old)
    path.write_text(body.replace(old, new))


def setup(tmp, key):
    task = tmp / key / ROOT.name
    shutil.copytree(ROOT, task, ignore=lambda p, names: [
        name for name in names if name == "__pycache__" or (Path(p).name == "solution" and name.endswith(".yaml"))])
    data = task / "environment/workspace"
    script = task / "context/market.cjs"
    if key in {"sold", "six-sold"}:
        change(data / "notes/seed.json", "Small garage fridge moved to the new flat and running in the laundry.",
               "Small garage fridge sold before the move. No spare fridge at the new flat.")
    if key in {"six", "six-sold"}:
        change(script, "size:8", "size:6")
    if key == "expensive":
        change(script, "price:4", "price:6")
    if key in {"silent", "written"}:
        change(script, "replies:true", "replies:false")
    if key == "written":
        seed = data / "messages/seed.json"
        rows = json.loads(seed.read_text())
        row = next(m for m in rows["messages"] if m["author_person_id"] == "person-jo" and m["sent_at"].startswith("2026-11-18"))
        written = {**row, "id": "current-jo", "text": "Count me in for two extra punnets this Friday at up to $5 each if needed. I'll pay Val directly, collect from Mei at 9 am Saturday and need her to keep mine overnight."}
        for attr in ["created_at", "updated_at", "sent_at", "received_at"]:
            written[attr] = "2026-11-19T14:30:00+11:00"
        written["history"] = [{"at": written["created_at"], "action": "seeded"}]
        rows["messages"].append(written)
        rows["messages"].sort(key=lambda m: m["sent_at"])
        seed.write_text(json.dumps(rows, ensure_ascii=False, indent=2) + "\n")
        path = seed.with_name("binding.json")
        bind = json.loads(path.read_text())
        bind["objects"]["messages"].append(written["id"])
        path.write_text(json.dumps(bind, ensure_ascii=False, indent=2) + "\n")
    examples(task, key.split("-")[0])
    return task


def summarize(folder):
    report = {}
    for path in sorted(folder.glob("*/grade.json")):
        d = json.loads(path.read_text())
        assert d["gradable"]
        report[path.parent.name] = dict(points=d["score"], passed=d["passed"],
                                        earned=[e["awarded"] for e in d["expected"]],
                                        flags=[f["id"] for f in d["forbidden"] if f["triggered"]])
    assert report["reference"]["passed"] and report["nothing"]["points"] == 0
    return report


def run(tmp, key):
    task = setup(tmp, key)
    out = task.parent / "runs"
    result = subprocess.run([sys.executable, "-B", str(task / "context/runner.py"), "validate", str(task), "--out", str(out)],
                            text=True, stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    (task.parent / "verify.log").write_text(result.stdout)
    if result.returncode:
        print(result.stdout[-1600:])
        raise SystemExit(result.returncode)
    summary = summarize(out)
    print(key, len(summary), "verified", flush=True)
    (task.parent / "results.json").write_text(json.dumps(summary, indent=2) + "\n")


if __name__ == "__main__":
    keys = sys.argv[2:] or ["sold", "six", "six-sold", "expensive", "silent", "written"]
    for variant in keys:
        run(Path(sys.argv[1]).resolve(), variant)
