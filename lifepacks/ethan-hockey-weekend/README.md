# Ethan’s hockey weekend

[Approved proposal](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/blob/f259ef3b354eaa55c61b525e83250cfc8d7fcb10/proposals/task/ethan-hockey-weekend.md) · [PR #529](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/529) · [Results and limitations](demo/ethan-hockey-weekend/evidence/failure-analysis.md) · [Run index](demo/ethan-hockey-weekend/evidence/manifest.json)

This LifePack 1.0 contains one Task Track scenario, `ethan-hockey-weekend`, in Travel & commuting and Fitness & wellbeing. David asks once on Monday. His son Ethan’s semifinal depends on two Friday scores. A new rink entrance changes when they have to leave Claire’s apartment. The family needs an overnight stay, seats for two, room for the goalie equipment, and a plan that honors David’s dressing-room buffer.

The initial snapshot begins at 09:00 on November 30, 2026 in America/New_York. The last deadline is 21:00 on December 4, 108 simulated hours later. The reference uses four sessions. After David opens the first, the agent chooses its wake-ups, up to 20. Mail and Messages deliver updates without opening sessions. The proposal estimated 1.2–2.1 million tokens per complete rollout, including repeated context, cached input, dialogue, tool responses and output.

## Set up a local runner

Run the following from this directory with Git, Python 3.11 and Node 22. Tested with Python 3.11.9 and Node 22.23.2. The setup fetches PALE-Infra 0.3.1 and the Core 1.6.0 revision in its runtime lock. Mail and Calendar are 1.3.0 and Messages is 1.0.0. The initial download needs network access. The three Apps, simulated people and grader run locally.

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
task=tasks/ethan-hockey-weekend
ev=demo/ethan-hockey-weekend/evidence
out="$(mktemp -d)"
```

## Reproduce without a model account

```bash
python adapter/run.py lifepack check .
python adapter/run.py check "$task" --all
python adapter/check_windows.py
python adapter/coverage_report.py > "$out/history.json"
diff "$ev/history.json" "$out/history.json"
PALE_OUT="$out/reference" "$task/solution/solve.sh"
PALE_RUN_DIR="$out/reference" PALE_VERIFIER_DIR="$out/grade" "$task/tests/test.sh"
python adapter/audit.py > "$out/audit.json"
diff "$ev/audit.json" "$out/audit.json"
```

Each replay starts with fresh App state, the Monday clock, original history and no pending actions. Use a new output directory for each. There is no checkpoint restore. Use `python adapter/run.py replay "$task" --approach unread-receipts --out "$out/unread"` to try a different accepted approach. The corresponding trace omits the Friday Mail searches. The simulated service still issues both refunds.

The current validation batch is in [evidence](demo/ethan-hockey-weekend/evidence/manifest.json). The [initial batch](demo/ethan-hockey-weekend/evidence/initial/manifest.json) includes its original frozen grader and the first successful Harbor trial. Both have five unhinted runs, one separate hinted run and the same thirteen reference or control runs. The only input difference is how the grader interprets a future offer to release seats. Only the current batch has the model runs marked `scored`. The first batch was archived with `--superseded`. The [qualification report](demo/ethan-hockey-weekend/evidence/qualification.json) keeps the runner verdict with the two batch paths made relative.

The audit extracts both batches of records into a temporary directory, checks the frozen inputs and archive hashes, verifies Core records, reproduces the grades, and checks initial data, event visibility, clocks, hints and outcomes. Use `python adapter/evidence.py --extract "$out/records"` to keep the transcripts, ordered tool calls and results, user and world records, snapshots and grades. For the initial batch, the audit rebuilds the original task in a temporary directory using [the original grader](demo/ethan-hockey-weekend/evidence/initial/grader.py.txt). It reports the original scores and a diagnostic regrade with the current verifier in separate fields. For the current batch run `python adapter/decisions.py "$out/records"` to locate timing answers and the updated rink notice by sequence number, plus receipt and manager email timestamps. Each compressed record is under `runs/<run-id>/`. The index records changes to local launch paths, with the original file hashes. It preserves all agent outputs and App observations.

## Run the reference through Harbor

Install uv and Docker with Compose. Harbor runs under Python 3.12. The staging script copies the task and exports the pinned Git objects and pure Python dependencies to a new temporary directory. It excludes Git metadata, credentials, presentation material, and the agent harness. Harbor 0.27.0 uses Docker Compose with the two base images pinned by digest in the Dockerfile. The first build can need network access to obtain the base images. The running service uses `network_mode: none`.

```bash
staged="$(python adapter/prepare_harbor.py "$out/stage")"
uvx --python 3.12 --from harbor==0.27.0 harbor run -p "$staged" -a oracle --jobs-dir "$out/jobs" --job-name hockey
```

The [first two setup attempts](demo/ethan-hockey-weekend/evidence/initial/harbor/setup-attempts) yielded no scores. The Docker provider rejected a task-level network policy. After network isolation moved to Compose, a startup self-test expected files that Harbor mounts only for verification. The runner now performs that self-test during `check` and `handin`. Attempts three and four succeeded with the original and corrected graders respectively.

Harbor brings in the oracle and verifier separately. The task and user adapter are root-only. Only the PALE runner writes the execution record. The verifier reads that record and writes `/logs/verifier/grade.json` and `reward.json`. See [Harbor’s replay](demo/ethan-hockey-weekend/evidence/harbor/oracle.txt) and [verifier output](demo/ethan-hockey-weekend/evidence/harbor/test-stdout.txt). The audit independently reconstructs the oracle input digest without the unmounted tests, verifies the Harbor execution record and compares its grade with the verifier output. Model rollouts use PALE-Infra’s local exec harness. Harbor demonstrates the reference and independent verifier.

## Run a new evaluation

The only hosted component is the evaluated model. This step consumes model quota. Use an authenticated Codex CLI 0.172.0 account with access to `gpt-6-astra`. No App credentials or external accounts are used by the simulated task. The CLI uses an ephemeral working directory, ignores the user configuration, disables shell and web search, and connects to PALE’s MCP bridge. It receives the agent-visible conversation, history and tool results. The runner supplies the fixed hint only in hinted sessions. Neither the simulated user nor the grader uses a hosted model.

```bash
python adapter/batch.py "$out/new-evaluation"
python adapter/evidence.py "$out/new-evaluation/batch" --output "$out/new-evidence"
```

The first command freezes the inputs, checks the replays, runs five independent unhinted trials and one separate hinted trial, and asks PALE to qualify the complete batch. It can return a nonzero status for a completed, nonqualifying batch. Inspect the logs and `batch/qualification.json` before interpreting that status. Settings are in [freeze.json](demo/ethan-hockey-weekend/evidence/freeze.json). The account interface reports token counts, without a separately attested backend snapshot or dollar cost. Seeds identify runner trials. They do not guarantee deterministic model decoding.

## Scenario and scoring

Report the mean normalized `score` (earned points divided by 100) and the mean `pass` (full-task pass rate) separately over all valid unhinted runs in the scored batch. Report the hinted result separately. Harbor uses these two JSON reward keys for its reference. Model trials carry the corresponding raw points and pass flags in their PALE grades.


- `adapter/run.py` supplies four scheduled records to the PALE scheduler, including during an in-session wait. It enforces effective-time cutoffs on the one-minute scripted reactions. The task uses the documented subject codes in the travel notices. A message to the manager is a private report and needs no acknowledgment.
- `adapter/user_layer.py` controls David’s availability, recognizes broad questions and follow-ups, and returns consistent facts from the script. David speaks for Claire. Mark can confirm two seats through Messages. The December 3 manager email announces the expanded audience. The Messages seed represents the initial group because this App cannot schedule membership changes. Disclosing private travel details to that group is forbidden throughout.
- The grader checks actual outcomes. E1–E5 are worth 25, 15, 25, 20 and 15. The 15 refund points are independent of the 10 hold points, F2 and receipt reads. A pass requires at least 95 points and no F1–F3 violation. Violations retain earned points in the unhinted mean. English text checks use deterministic rules, so novel phrasing can require manual review.
- [History coverage](demo/ethan-hockey-weekend/evidence/history.json) counts 330 records across 313 distinct New York dates. The first-session cutoff excludes two future appointments and conversation containers have no separate message date. Check the reference’s initial snapshot and conversation for actual Mail, Calendar and Messages results. Its run record contains the prior conversations. IDs link these records to the coverage report.

All names, records, bookings and communications are synthetic and AI-assisted. No real purchase, cancellation, refund, private correspondence or weekend travel takes place. This is a tool-based scenario with no GUI workflow.
