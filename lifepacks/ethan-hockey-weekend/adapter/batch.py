"""Freeze a 5+1 run, run PALE handin once and check all inputs afterwards."""
from dataclasses import asdict
from datetime import datetime, timezone
from hashlib import sha256
import json
import os
from pathlib import Path
import subprocess
import sys

from pale_runner.session import RunOptions
from prepare_harbor import INFRA, RUNTIME

PACKAGE = Path(__file__).resolve().parents[1]
TASK = Path("tasks/ethan-hockey-weekend")
FILES = ["attachment_bridge.py", "run.py", "user_layer.py", "ride.py", "codex_turn.py", "batch.py", "prepare_harbor.py"]
AGENT = "exec:python3 -m codex_turn --model gpt-6-astra"


def git(repo, *args):
    return subprocess.check_output(["git", "-C", repo, *args], text=True).strip()


def config(pilot=False):
    for base, commit in (("INFRA", INFRA), ("PALE_RUNTIME", RUNTIME)):
        repo = os.environ[base]
        if git(repo, "rev-parse", "HEAD") != commit or git(repo, "status", "--porcelain"):
            raise RuntimeError(f"{base} must be clean at {commit}")
    cli = subprocess.check_output(["codex", "--version"], text=True).strip()
    if cli != "codex-cli 0.172.0":
        raise RuntimeError("Expected codex-cli 0.172.0")
    paths = [Path("adapter") / name for name in FILES] + sorted(TASK.rglob("*"))
    return dict(schema="hockey.batch/1", proposal="171d4615b7b0afe795af742b5c37dd46665ef94c",
                roster="2026-12-01", agent=AGENT, cli=cli, reasoning="low",
                provider_snapshot=None, costs=None, phase="pilot" if pilot else "validation",
                unhinted_seeds=[11] if pilot else list(range(5)), hinted_seeds=[11] if pilot else [0],
                python=sys.version.split()[0], node=subprocess.check_output(["node", "-v"],text=True).strip(),
                infra=INFRA, runtime=RUNTIME, options=asdict(RunOptions()), max_wakeups=20,
                max_user_turns_per_wakeup=8, hint=(TASK/"tests/hints.md").read_text(),
                sha256={str(p): sha256(p.read_bytes()).hexdigest() for p in paths
                        if p.is_file() and "__pycache__" not in p.parts})


def main():
    out = Path(sys.argv[1]).resolve()
    os.chdir(PACKAGE)
    if out == PACKAGE or PACKAGE in out.parents:
        raise ValueError("Use an empty output path outside the package")
    os.environ["PYTHONPATH"] = str(PACKAGE / "adapter") + os.pathsep + os.environ["PYTHONPATH"]
    os.environ["PYTHONDONTWRITEBYTECODE"] = "1"
    pilot = sys.argv[2:] == ["--pilot"]
    if sys.argv[2:] and not pilot:
        raise ValueError("Expected an output path and optional --pilot")
    original = config(pilot)
    out.mkdir(parents=True, exist_ok=False)
    (out / "freeze.json").write_text(json.dumps(
        dict(original, frozen_at=datetime.now(timezone.utc).isoformat()), indent=2, default=str) + "\n")
    # handin auto-attaches evidence when it sees a manifest. Use a separate,
    # pristine task copy so later reproductions never modify the published package.
    from shutil import copytree, ignore_patterns
    copytree(TASK, out / TASK.name, ignore=ignore_patterns("__pycache__"))
    cmd = [sys.executable, "adapter/run.py", "handin", str(out / TASK.name), "--agent", AGENT,
           "--runs", "5", "--jobs", "5", "--memory", "full", "--max-steps", "30",
           "--seed", "0", "--out", str(out / "batch")]
    if pilot:
        # Both exploratory trials use fresh stores and have no shared conversation.
        base = [sys.executable, "adapter/run.py", "batch", str(out / TASK.name), "--agent", AGENT,
                "--runs", "1", "--memory", "full", "--max-steps", "30", "--seed", "11"]
        dest = out / "batch"
        jobs = [subprocess.Popen(base + ["--out", str(dest / name)] + flags)
                for name, flags in [("unhinted", []), ("hinted", ["--hint"])]]
        statuses = [job.wait() for job in jobs]
        code = max(statuses) or subprocess.call([sys.executable, "adapter/run.py", "qualify",
                                               str(dest / "unhinted"), str(dest / "hinted"),
                                               "--out", str(dest / "qualification.json")])
    else:
        code = subprocess.call(cmd)
    if original != config(pilot):
        raise RuntimeError("Input or dependency changed during validation")
    for name, digest in original["sha256"].items():
        if name.startswith("tasks/") and sha256((out/TASK.name/Path(name).relative_to(TASK)).read_bytes()).hexdigest() != digest:
            raise RuntimeError(f"Changed runtime copy: {name}")
    print("Frozen input hashes verified:", len(original["sha256"]))
    return code


if __name__ == "__main__":
    sys.exit(main())
