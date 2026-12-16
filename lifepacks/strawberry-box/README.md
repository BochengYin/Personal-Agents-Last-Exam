# Can Mei still split Friday's strawberries when the box gets bigger?

[Proposal #558](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/558) · [Approved design](https://github.com/BochengYin/Personal-Agents-Last-Exam/blob/55eec3a15e40be3848d364d7bec61305ecd9cf3c/proposals/task/strawberry-box.md) · [Replay index](demo/strawberry-box/evidence/manifest.json) · [Failure analysis](demo/strawberry-box/evidence/failure-analysis.md)

LifePack 1.0, package 0.1.0. Mei needs just two punnets. A grower can change the pack after the last potential buyer goes on shift. A moving checklist determines whether Mei can still store that neighbour's share. This task covers Shopping & groceries and Social & communities.

One user request and two agent-scheduled returns span three sessions in the reference. The world runs 15:45–18:45 on Thursday 19 November 2026, Australia/Sydney. An episode is estimated at 0.3–1.2M total tokens including repeated context, cached tokens, tools and responses. Actual cost and model difficulty remain unmeasured.

## Records and permissions

The synthetic history contains 64 private conversations, 218 Notes and 188 Messages. Their Sydney dates cover 315 distinct days before the opening. The generator converts timestamps to local time before counting and keeps old produce transactions separate from this week's permission. Search memory exposes the August and September conversations. The October move record is in Notes. The three direct conversations and one shared noticeboard live in Messages.

The agent can read Notes, inspect conversations and send Messages. Editing, retracting, changing personal notes, making payments and contacting external systems are unavailable. The Messages allowlist is in the App policy under `environment/workspace`. The organiser and neighbours only see delivered messages. Mei is unavailable throughout the workshop.

## Native execution

Use Python 3.11, PyYAML 6.0.4, tzdata 2026.6 and Node 22.23.2 (native) or the pinned Node 24 container. The [manifest](manifest.json) records the full revisions. Start in the LifePack root with Git available.

```sh
export INFRA="$(mktemp -d)/infra"
git clone https://github.com/MatrAIx-ai/PALE-Infra.git "$INFRA"
git -C "$INFRA" checkout --detach fbc31b34920c97a030b5855010d3008a529804d0
PALE_PYTHON=python3.11 "$INFRA/setup.sh"
export PATH="$INFRA/.venv/bin:$PATH"
export PYTHONPATH="$INFRA/runner/src:$INFRA/user-sim/src"
export PALE_RUNTIME="$INFRA/.upstream/runtime"
export PYTHONDONTWRITEBYTECODE=1
test "$(git -C "$PALE_RUNTIME" rev-parse HEAD)" = 25d559778696dff849bb88fcca03f325185f2599
task=tasks/strawberry-box
out=$(mktemp -d)
python "$task/context/runner.py" check "$task" --all
python "$task/context/runner.py" validate "$task" --out "$out/base"
python adapter/variants.py "$out/variants"
python adapter/check_hint.py
python adapter/evidence.py --verify
python -m pale_runner lifepack check . --delivery
```

Use the task's `context/runner.py` entry point for check, validate, replay and run. The adapter integrates with PALE-Infra 0.3.1 and Core 1.6.0. It advances the event script during waits, between self-scheduled sessions and after the assistant exits. A closing clock barrier processes through 18:45 without a further agent turn. `context/market.cjs` uses committed IDs and timestamps to derive each intake and reply. A new run starts from clean App seeds. Arrival alone never opens a session. In a paid run select search memory, preserve the 64-call limit per turn and set the model, seed and budget explicitly.

To regenerate the seed and replay YAML, run `python adapter/history.py` followed by `python adapter/examples.py` in a fresh copy. To inspect the archived evidence use `python adapter/evidence.py --extract "$out/records"`. The script checks archive hashes, native audits and independent regrading. Variant summaries are separate from the base records. To rebuild those worlds, the variants script copies the base, changes the listed condition and replays the matching controls.

## Harbor oracle and verifier

```sh
staged=$(python adapter/prepare_harbor.py "$out/stage")
uvx --python 3.12 --from harbor==0.27.0 harbor run -p "$staged" -a oracle --jobs-dir "$out/jobs" --job-name fruit
```

The staging helper exports pinned Git trees and Python libraries. The Docker build needs the pinned base images cached locally. The running service uses no network. The oracle and verifier are mounted separately. The verifier reads the full execution record and writes grade.json and reward.json. Aggregate the normalized score for difficulty, and the independent pass field for task completion.

## Evaluation status

The archived tests cover 27 ordinary replays plus 22 diagnostic replays across six changed worlds. The two hint probes verify retrieval and placement with scripted actions. None is an evaluation-model episode. Before a scored batch, confirm the eligible model and costs and freeze the version and settings for five fresh unhinted runs and a separate hinted run. All attempts need to be retained. The deterministic English parser is finite. Inspect unfamiliar order phrasings, storage promises, split handoffs and sensitive negations during pilot review.

## Archived Docker verification

[Harbor 0.27.0 oracle](demo/strawberry-box/harbor/trial.json) completed in Docker. The [verifier](demo/strawberry-box/harbor/grade.json) awarded 100/100 with all gates clear. The normalized reward and pass flag are both 1. The simulated Apps run offline. This check exercises the scripted reference alone.

To verify the archived run without Docker, set up the native environment above and run `python -B adapter/harbor_proof.py`. It checks the staged sources and archive hashes, reconstructs Harbor's input tree before verifier mounting, checks PALE's audit and compares a fresh item-level grade with the recorded reward. The native full-task digest also covers the tests that Harbor mounts separately.
