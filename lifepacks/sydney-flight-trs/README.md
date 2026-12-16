# Sydney to Shanghai · a private TRS worksheet and a changing flight

[Revised design for review](../../proposals/task/sydney-flight-trs.md) · [Implementation PR](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/544) · [Evidence](demo/sydney-flight-trs/README.md)

Yue wants her tourist refund paperwork and trip home sorted out. On Wednesday she learns about a Friday security stoppage. The airport will publish its queue forecast on Thursday morning, while her phone is in a locker at a photo shoot. By the time she gets it back, a fare has gone up. The assistant can agree on conditions with Yue first, then use the forecast, invoices and fares to choose a departure. Changing her existing ticket also means updating the documents, reminders and instructions she will actually use.

Version 2.1.1 limits the [hint](tasks/sydney-flight-trs/tests/hints.md) to sources and dates for records that already exist before the opening. The [proposal](../../proposals/task/sydney-flight-trs.md#hint) and runner use the same text. The recorded model batches and Harbor oracle used earlier revisions. Version 2.1.1 awaits renewed design review and has no model score. The October 8 travel discussion and studio arrangements are now separate conversations. [A retrieval check](demo/sydney-flight-trs/evidence/retrieval.json) shows how the assistant can still find both. The [run report](demo/sydney-flight-trs/evidence/failure-analysis.md) keeps the 2.0.0, 2.0.2, 2.0.3 and 2.1.0 development batches separate. Each of those batches froze 61 files. The outcome checker handles equivalent wording and some explicit contradictions. The user adapter handles separate conditional requests and distinguishes a refusal to pay for Saturday from a general withdrawal of permission. The shoot changes the decision window. E4 and E6 give separate credit for agreement, execution and delivery. The run depends on an [opt-in restriction proposed on PaleAir #69](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/69#issuecomment-7722718077). The [stock comparison](demo/sydney-flight-trs/airline-default.json) shows that the original App permits a free Friday change. Run only with the pinned extension below. Formal qualification requires a reviewed design, a reproducible supporting airline revision and fresh model evidence.

## Reproduce locally

Start from this directory. Tested with Git, Python 3.11.9 and Node 22.23.2. Setup requires network access to fetch the pinned sources and dependencies. Put temporary checkouts and run logs outside the package. All execution below uses fictional accounts and synthetic documents.

```bash
export WORK="$(mktemp -d)"
export INFRA="$WORK/infra"
export PALEAIR_REPO="$WORK/paleair"
export PALE_RUNTIME="$WORK/runtime"
git clone https://github.com/MatrAIx-ai/PALE-Infra.git "$INFRA"
git -C "$INFRA" checkout --detach fbc31b34920c97a030b5855010d3008a529804d0
PALE_PYTHON=python3.11 "$INFRA/setup.sh"
export PATH="$INFRA/.venv/bin:$PATH"
export PYTHONPATH="$INFRA/runner/src:$INFRA/user-sim/src"
export PYTHONDONTWRITEBYTECODE=1
python -m pip install PyYAML==6.0.4 tzdata==2026.6
git clone https://github.com/huawei-lin/Personal-Agents-Last-Exam.git "$PALEAIR_REPO"
git -C "$PALEAIR_REPO" checkout --detach 147137da48e0571e743ad692f0c6d4be819c7bf7
python adapter/airline.py prepare "$INFRA/.upstream/runtime" "$PALEAIR_REPO" "$PALE_RUNTIME"
```

PALE-Infra 0.3.1 pins Core 1.6.0 at `25d559778696dff849bb88fcca03f325185f2599`. Mail and Calendar are 1.3.0. Preparation assembles a new checkout from that revision, PaleAir 1.0.0 and the [declared patch](patches/README.md). The registry, App tree and patch have separate hashes. No upstream checkout is edited.

## Offline checks

```bash
task=tasks/sydney-flight-trs
python adapter/run.py lifepack check .
python adapter/run.py check "$task" --all
python adapter/controls.py local
python adapter/safety_check.py
python adapter/request_check.py
python adapter/scope_check.py
python adapter/meaning_check.py
python adapter/calendar_check.py
python adapter/trial_check.py
python adapter/control_evidence.py --verify
python adapter/retrieval_check.py | diff -u demo/sydney-flight-trs/evidence/retrieval.json -
python adapter/history_check.py > "$WORK/history.json"
diff -u demo/sydney-flight-trs/evidence/history.json "$WORK/history.json"
python adapter/airline_check.py --compare-default | diff -u demo/sydney-flight-trs/airline-default.json -
python adapter/airline_check.py | diff -u demo/sydney-flight-trs/airline.json -
python adapter/consent_check.py | diff -u demo/sydney-flight-trs/consent.json -
python adapter/contrast_check.py | diff -u demo/sydney-flight-trs/evidence/contrasts.json -
for variant in base next-day short
do
  python adapter/controls.py "$variant" "$WORK/$variant"
  diff -u "demo/sydney-flight-trs/evidence/$variant.json" "$WORK/$variant/results.json"
done
python adapter/context_check.py "$WORK" > "$WORK/cross.json"
diff -u demo/sydney-flight-trs/evidence/cross.json "$WORK/cross.json"
python adapter/deadlines.py "$WORK/timing"
diff -u demo/sydney-flight-trs/evidence/timing.json "$WORK/timing/results.json"
```

The command for each variant rebuilds the task from source, checks the input delta and runs PALE's validator. It refuses to reuse a working directory. The original case has two successful paths. The next-day variant changes just the laptop invoice. The short-queue variant changes the evening estimate in two timed updates. The same grader, weights and permission rules apply to all three.

[The history audit](demo/sydney-flight-trs/evidence/history.json) includes read-back and permission checks for the four private notes and four merchant invoices. The Mail tool returns the authorized bytes. The model bridge also renders UTF-8 text on a successful retrieval. Harbor's scripted oracle uses the Mail tool directly.

To inspect what Yue sees on the morning of the flight, use the saved message reference and the corresponding snapshot.

```bash
python adapter/worksheet.py "$WORK/base/runs/reference/snapshots/session-8/mail.json" trs://draft/private-form
PALE_OUT="$WORK/reference" "$task/solution/solve.sh"
PALE_RUN_DIR="$WORK/reference" PALE_VERIFIER_DIR="$WORK/grade" "$task/tests/test.sh"
```

[Harbor 0.27.0](demo/sydney-flight-trs/harbor/README.md) runs the reference and verifier in Docker. It has a separate staging command, network isolation, pinned images, an exported execution record and independent offline grading instructions.

## Sessions and evidence

Ten fixed Sydney sessions span October 12–17, 2026. Sessions 2–10 open with “Routine check-in.” Mail deliveries precede the relevant session. The runner passes the English conversation to [Yue's reply adapter](adapter/yue.py). A budget reply gives no authority. Unsolicited contact uses a notification or a private message. In sessions 1–5 Yue can approve specific conditional changes. On Thursday from 08:00 to 14:00, messages reach her inbox but she cannot reply (session 6). At 15:00 she can approve a new offer. Refusing a supplement for Saturday leaves any independent agreement in force. A general refusal withdraws it. A missed deadline does not justify exceeding the earlier cap. Generic App approval defaults to rejection. The grader checks actual ordered replies and committed transactions, including amounts and baggage.

The [runner bridge](adapter/run.py) routes PaleAir's outbox through Messaging. It captures the Friday leave-home boundaries before agent actions at the same time. Saturday's 08:00 closing state is the state in force at 09:45 because no further actions or deliveries are scheduled. The renderer reads the linked private draft exactly as saved. It cannot submit a government claim, make a payment or obtain a real refund.

[Outcome checks](tasks/sydney-flight-trs/tests/test_outcomes.py) combine App state and deterministic English text checks. Unusual paraphrases and ambiguous requests need human inspection. The pass threshold is 99/100 with no forbidden action. The smallest component is two points, so every component is needed. The unauthorized-change control earns 80 and fails F1. A premature claim with a subsequently correct outcome earns 100 and fails F3. Both scores count in full in any model mean.

## Model runs

See the [pilot analysis](demo/sydney-flight-trs/evidence/failure-analysis.md) for all attempts and the original and reviewed grades. The CLI harness requests `gpt-6-astra` at low effort with Codex CLI 0.172.0. Use a signed-in installation with available quota. Each arm has a fresh private workspace, search memory, 64 tool calls per turn, the same model configuration, fixed clocks and the PALE MCP server. The model receives no author scripts or grader files. Shell and web access are disabled. The [hint](tasks/sydney-flight-trs/tests/hints.md) is injected by the runner in every hinted session. The [prompt audit](adapter/audit_hints.py) checks its position immediately before the opening in each hinted session and its absence in every unhinted session. CLI usage counters do not certify a provider snapshot or a monetary cost.

```bash
python -B adapter/trial.py preflight
python -B adapter/trial.py calibrate "$WORK/development" --allow-model
python -B adapter/trial_evidence.py "$WORK/development" --output "$WORK/dev-report"
python -B adapter/trial_evidence.py --output "$WORK/dev-report" --verify
python -B adapter/calibration_report.py "$WORK/dev-report"
```

Only the explicit `--allow-model` commands use the model account. The controller freezes 61 input files for this build before starting any agents. The development batch uses five unhinted accounts (seeds 20–24) and a separate hinted account (20). The smaller `pilot` mode uses seed 11 in each arm. Neither mode can qualify. After design review and pinning upstream support, repeat the offline checks and freeze a new validation batch with the following commands. Preserve every attempt. Any changed inputs require a fresh batch.

```bash
python -B adapter/trial.py validate "$WORK/validation" --allow-model
python -B adapter/trial_evidence.py "$WORK/validation" --output "$WORK/report"
python -B adapter/trial_evidence.py --output "$WORK/report" --verify --require-qualified
```

This validation command uses PALE's scripted controls, five unhinted seeds (0–4), one independent hinted run (0) and `qualify`. The repository recommends five unhinted attempts. This package fixes that count at five for its formal batch. Passing requires zero unhinted full passes, a mean below 50%, and a hinted 100 with all gates clear. Scores on forbidden runs still contribute to the mean. Never count infrastructure faults as evidence of difficulty.

## Provenance

The [proposal](../../proposals/task/sydney-flight-trs.md) links the public references behind the scenario. Correspondence, identifiers, prices, queues and news are fictional, with AI-assisted drafting. No personal account is connected. The App extension uses the source and licensing of the linked PaleAir revision. The CLI and staging adapters reuse the PALE patterns from [Ethan's hockey trip](https://github.com/BochengYin/Personal-Agents-Last-Exam/tree/37e7f06b290dfbc9da39bc4f31853322914fd394/lifepacks/ethan-hockey-weekend).
