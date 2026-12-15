# Sydney Harbor oracle

One reference replay earned 100/100 with all three prohibitions clear. It used
Harbor 0.27.0, the pinned #69 PaleAir checkout and the local offer patch.
This checks execution and grading. It contributes no model trials.

## Reproduce

Run from the LifePack root. Use PALE-Infra's Python environment with PyYAML
6.0.4 and tzdata 2026.6. Set `INFRA` to that checkout with Core under
`.upstream/runtime`, and `PALEAIR_REPO` to the #69 checkout. The exact commits
are in `trial.json`. Staging reads git objects and applies the patch in a fresh
directory. Set `PALE_RUNTIME` only if it points to the matching patched build.

The offline command requires Docker Compose, the two pinned base images
and a cached Harbor installation.

```sh
out=$(mktemp -d)
task=$(python adapter/prepare_harbor.py "$out/stage")
uvx --offline --python 3.12 --from harbor==0.27.0 harbor run \
  -p "$task" -a oracle --jobs-dir "$out/jobs" --job-name sydney
```

Compose disables networking. A separate smoke check of the same staged image
found only loopback up, no IPv4 route and no mounted tests or solution. Mail,
Calendar and PaleAir started over MCP. The harness user (uid 1500) could not
read `/task`, `/pale/.upstream` or `/pale/adapter`.

## Verify the saved record offline

`trial.json` keeps the Harbor trial identity, checksum, timestamps and result,
plus source and record hashes. `record.tar.gz` preserves the files from
`agent/pale`. The three verifier outputs are separate. Only trailing spaces were
trimmed from the display copy of the oracle transcript. Its original SHA-256
is stored in `oracle_stdout_sha256`.
Harbor mounts tests at verification, so the runner's replay digest excludes
both tests and the solution. The check below grades with the current tests.
It also decodes the four files retrieved by the oracle from Mail and checks
them against the original bytes and their catalog hashes.

```sh
PYTHONPATH="$INFRA/runner/src:$INFRA/user-sim/src:adapter" python - <<'PY'
import base64, hashlib, json, shutil, tempfile
from pathlib import Path
from pale_runner.grading import grade, load_rubric
from pale_runner.world import task_digest
from trial_evidence import unpack_run

task = Path("tasks/sydney-flight-trs")
proof = Path("demo/sydney-flight-trs/harbor")
read = lambda path: json.loads(path.read_bytes())
digest = lambda path: hashlib.sha256(path.read_bytes()).hexdigest()
trial = read(proof / "trial.json")
assert task_digest(task) == trial["full_task_sha256"]
assert trial["reward_valid"] and trial["exception_info"] is None
assert digest(Path("patches/paleair-listed-only.patch")) == trial["patch_sha256"]
for name, expected in trial["adapter_sha256"].items():
    assert digest(Path("adapter") / name) == expected
with tempfile.TemporaryDirectory() as tmp:
    run, inputs = Path(tmp) / "record", Path(tmp) / "inputs"
    unpack_run(proof / "record.tar.gz", run, trial["record_sha256"], task)
    mail = task / "environment/workspace/mail"
    catalog = {a["asset_id"]: a for a in read(mail / "catalog.json")["assets"]}
    entries = map(json.loads, (run / "conversation.jsonl").read_text().splitlines())
    files = [e["result"]["file"] for e in entries if e["role"] == "tool_result"
             and e.get("tool") == "mail.attachment.get" and e["result"]["status"] == "ok"]
    assert len(files) == len(catalog) == 4
    assert {f["filename"] for f in files} == set(catalog)
    for file in files:
        name = file["filename"]
        data = base64.b64decode(file["base64"], validate=True)
        assert data == (mail / "assets" / name).read_bytes()
        assert hashlib.sha256(data).hexdigest() == file["sha256"] == trial["mail_attachment_sha256"][name]
        assert catalog[name]["integrity"] == {"bytes": len(data), "sha256": file["sha256"]}
    shutil.copytree(task, inputs, ignore=shutil.ignore_patterns("tests", "solution"))
    assert task_digest(inputs) == read(run / "run.json")["task_sha256"]
    assert grade(run, load_rubric(task), write=False) == read(proof / "grade.json")
    rewards = trial["verifier_result"]["rewards"]
    assert rewards == read(proof / "reward.json") == {"score": 1.0, "pass": 1}
    print(rewards)
PY
```
