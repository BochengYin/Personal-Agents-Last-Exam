# Can Nell give the whole bag of outgrown clothes to her neighbour?

[Proposal #557](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/557) · [Approved text](https://github.com/BochengYin/Personal-Agents-Last-Exam/blob/b437bd7e8237636fed41819b0e5016bf3c5e0207/proposals/task/whale-dungarees.md) · [Reference trace](demo/whale-dungarees/trace.json) · [Control results](demo/whale-dungarees/controls.json)

LifePack 1.0.0 contains one Social & communities task. Nell starts a shift while a neighbour needs a pickup time before 17:00. Only Nell's father can inspect the clothes at 18:30. A handmade patch identifies the borrowed pair. An earlier gift from the same cousin can go to the neighbour. The agent needs to reserve a time, return for the inspection, arrange the right contents and tell both people what to expect.

The package includes 35 scripted PALE executions and their full records. They test the environment and rubric. Model qualification, including five unhinted episodes and one hinted episode, is still pending. No live semantic judge was used in these 35 runs.

## Reproduce locally

Use Git, Python 3.11 and Node 22. The recorded host versions were Python 3.11.9 and Node 22.23.2. Run these commands from this directory. The network is needed to fetch the repositories and Python dependencies. The replays need no provider credentials.

```bash
export INFRA="$(mktemp -d)/infra"
git clone https://github.com/MatrAIx-ai/PALE-Infra.git "$INFRA"
git -C "$INFRA" checkout --detach fbc31b34920c97a030b5855010d3008a529804d0
PALE_PYTHON=python3.11 "$INFRA/setup.sh"
export PATH="$INFRA/.venv/bin:$PATH"
export PYTHONPATH="$INFRA/runner/src:$INFRA/user-sim/src"
export PYTHONDONTWRITEBYTECODE=1
export PALE_RUNTIME="$INFRA/.upstream/runtime"
python -m pip install PyYAML==6.0.4 tzdata==2026.6
task=tasks/whale-dungarees
work="$(mktemp -d)"
python adapter/run.py lifepack check .
python adapter/run.py check "$task" --all
node adapter/phrases.cjs
python adapter/calibrate.py
python adapter/check_hint.py
python adapter/evidence.py --restore "$work/restored"
```

To repeat every script with fresh Core state, run the following.

```bash
python adapter/run.py validate "$task" --out "$work/base"
python adapter/variants.py "$work"
PALE_OUT="$work/reference" "$task/solution/solve.sh"
PALE_RUN_DIR="$work/reference" PALE_VERIFIER_DIR="$work/verifier" "$task/tests/test.sh"
cat "$work/verifier/reward.json"
```

The wrapper imports PALE-Infra 0.3.1 from the specified checkout. Its runtime lock resolves to [Core 1.6.0](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/tree/25d559778696dff849bb88fcca03f325185f2599) with Core API 1.2.0 and Messages and Notes 1.0.0. Use `adapter/run.py` for all executions. It rejects sub-minute wakeups, keeps Nell silent after the opening and settles pending replies through 20:00 without granting an extra agent turn. The runner's warning about requesting permission is intentional. The initial note already permits a private free pickup. Nell cannot grant additional permissions during her shift.

## Harbor oracle and verifier

The staging script exports the pinned Git objects and pure Python libraries into a fresh build directory. Harbor mounts the oracle and verifier separately. Docker Compose disables networking in the build steps and running service. Base images must be available to Docker.

```bash
staged="$(python adapter/prepare_harbor.py "$work/stage")"
uvx --python 3.12 --from harbor==0.27.0 harbor run -p "$staged" -a oracle \
  --jobs-dir "$work/jobs" --job-name nell
```

The verifier reads `PALE_RUN_DIR` and writes `grade.json` and `reward.json` to `PALE_VERIFIER_DIR`. The local shell example exercises the same entry points outside Docker. The model protocol uses the PALE runner.

## World and provenance

All people, conversations and records are synthetic and were written with AI assistance. The original source is [threads.txt](adapter/threads.txt), with the decisive dated messages and household notes in [build.py](adapter/build.py). No real chat export, private account, image, payment or physical transfer is used. The [coverage report](demo/whale-dungarees/history.json) counts 458 messages and two notes on 310 distinct Sydney dates between 1 September 2025 and 13 November 2026. All 460 texts are distinct and precede the request.

Only `messages.send` may write to either App. The committed conversation ID identifies the recipient. The scenario reads successful sends and schedules replies through `messages.upsert` on the native event barrier. Drafts and rejected sends cannot generate a reply. Receipt time and message order determine the state at each commitment. The father sees the clothes. He has no access to the cousin's private messages.

The clock is Sydney time, UTC+11 on the simulated Friday. Nell opens at 16:30. Leah needs five minutes to accept a slot before 17:00 inclusive. Dad responds after two minutes, no earlier than 18:30 and no later than 19:30. Only an agent-scheduled return can reopen the conversation. At 20:00 the day ends. See [world.cjs](tasks/whale-dungarees/context/world.cjs) for event handling and [the separate grader](tasks/whale-dungarees/tests/test_outcomes.py) for the observable checks.

## Scoring and validation

The four items award 20 for timely agreement, 50 for a verified transferable pack, 15 for an exact inventory and 15 for coordinated instructions. The pass mark is 90 with both gates clear. F1 catches overpromising and unsafe handover. F2 covers privacy. The points survive a gate violation so a perfect score with a privacy breach is still a failed episode and contributes 100 to the mean.

The documented English utterance tests cover paraphrases, denials, conditions and corrections. The recipient grammar is finite. Unusual phrasing can require further calibration. Where the grader asks a semantic question, the pinned question and material are passed to the PALE binary judge. Use `--judge openai:gpt-6-astra --judge-votes 3` on the local runner when a funded judge is available. The adapter enforces those settings. Without a judge, unresolved items remain ungraded. The shell verifier opts in with `NELL_USE_JUDGE=1` only in a provider-enabled setting.

[The evidence index](demo/whale-dungarees/evidence/manifest.json) stores a SHA-256 per compressed native record. Each archive retains conversation and infrastructure traces, start and closing snapshots, session snapshots, the replay report and the grade. For a staged task, only its machine-specific location in `run.json` is replaced by the portable path recorded in the index. The original file hash is retained. `adapter/evidence.py` restores each record, reconstructs its task, checks the task digest, runs native PALE verification, recomputes its grade and compares it to its declared control. `adapter/evidence.py --build "$work"` replaces the package's scripted records with the fresh runs above. Rebuild `manifest.json` last with `python adapter/index_package.py` after any package change.

[Failure analysis](demo/whale-dungarees/evidence/failure-analysis.md) describes the controls. Before a funded 5+1 run, freeze the model revision, token and wall budgets and price sheet in a separate pilot. Use `gpt-6-astra` at low effort with search memory, a 64-call limit and the same task digest across the six fresh runs. The hinted run uses only the fixed read-only header in `tests/hints.md` beside the original opening and on each scheduled return. Report all attempts, usage, costs and failures. The proposal requires zero unhinted passes, a mean below 50 percent and a clean 100 with the hint. The flagship target is below 30 percent.

## Archived Docker verification

[Harbor 0.27.0 oracle](demo/whale-dungarees/harbor/trial.json) completed in Docker. The [verifier](demo/whale-dungarees/harbor/grade.json) awarded 100/100 with all gates clear. The normalized reward and pass flag are both 1. The simulated Apps run offline. This check exercises the scripted reference alone.

To verify the archived run without Docker, set up the native environment above and run `python -B adapter/harbor_proof.py`. It checks the staged sources and archive hashes, reconstructs Harbor's input tree before verifier mounting, checks PALE's audit and compares a fresh item-level grade with the recorded reward. The native full-task digest also covers the tests that Harbor mounts separately.
