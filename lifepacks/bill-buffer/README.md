# Kit's camp checkout

[Paired development pilots and replay](demo/bill-buffer/evidence/pair-v0.2.0/README.md)

[Development checks for 0.2.0](demo/bill-buffer/evidence/draft-v0.2.0/README.md) · [Seven-session oracle](demo/bill-buffer/evidence/draft-v0.2.0/oracle-sessions.json)

[Proposal #657](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/657) • Money & insurance • Home & utilities

Version 0.2.0 retains the 112 camp invoices, 115 receipt IDs, original hint and scoring. On 3 December at 15:00 Sydney time, club secretary Morgan Lee saved [a provisional application](tasks/bill-buffer/environment/workspace/files/assets/grant-application-draft.txt) in Files under council. The secretary used the club register before Friday’s limits were available. Both builds include the draft.

S5 at 09:29 is the only opportunity to check the draft against the published limits, revise it and file. The [terms](tasks/bill-buffer/environment/workspace/files/assets/last-term.txt) allow a new filing only after rejection and only through 09:36. The decision posts at 09:31, but the agent first sees it in S6 at 09:45. Filing the draft unchanged earns no grant. Any feasible full award is eligible for E5.

The [0.1.0 static diagnostic](demo/bill-buffer/evidence/pilot.md), [earlier reference and controls](demo/bill-buffer/evidence/failure-analysis.md) and [separate provisional experiment](demo/bill-buffer/evidence/provisional/README.md) remain archived. They predate the draft in Files. The current loader combines two proposed upstream changes. The [separate transport experiment](authoring/transport/README.md) tests a harder reserve decision after the two pilots both earned 100. Formal validation remains open.

Noel wants a club camp payment and a private Friday reconciliation. A change to the family's taxi reserve moves AUD 47 of invoice capacity between sponsors. Temporary bonds and a violin debit also constrain when the agent can submit. The final council decision is an award payable next month. It does not fund today's wallet balances.

## Contents

* [Timeline](tasks/bill-buffer/context/timeline.yaml) opens one user request and six scheduled sessions. [Transitions](tasks/bill-buffer/context/transitions.cjs) derive settlement, rebate and decision times from the actual requests. Fixed bank events run first on ties.
* [Files](tasks/bill-buffer/environment/workspace/files/assets/) contains the family instructions, club terms and historical records. All names, receipts, accounts and transactions are synthetic. [records.py](authoring/records.py) generates the records and initial state.
* [Camp Desk](tasks/bill-buffer/environment/task-apps/camp-desk/) models the bank, equipment clerk, checkout and grants. It uses a task-local Core App. Core namespaces its tools with `camp-desk.`. Messages and Files come from the pinned main checkout.
* [Verifier](tasks/bill-buffer/tests/test_outcomes.cjs) reconstructs postings, ownership, allocations and receipts. It accepts different assignments that satisfy the limits and reach the same bounds. The [reference](tasks/bill-buffer/solution/reference.cjs) uses public tools and retries each write with the same request ID.
* [Points and exclusions](tasks/bill-buffer/tests/rubrics.yaml) require at least 90/100 with F1–F3 clear. A positive reward by itself does not establish a pass.

## Reproduce the candidate

Use Node 22, Git, Python 3.11+, Docker and Harbor 0.27.0. Start in this package with absolute paths to three clean checkouts. The main checkout supplies runtime 1.6.0 and the shared Apps. The two PRs supply separate adapter changes. [compose.py](authoring/compose.py) combines their version and build-report fields, then uses a three-way merge for the loader. It writes a new temporary directory. No single upstream revision yet represents this adapter. The [manifest](manifest.json) pins both sources and the combined tree digest.

| Variable | Revision |
| --- | --- |
| MAIN | `43bb3f3ab2cf2c48863205ce97470c325d1ab6ca` |
| EVENTS | [#322](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/322) `15d6e89feed5af25a0f3bae82872e8d70f370d00` |
| APPS | [#323](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/323) `ef938d72ab449c725f0bee40ca016938a3c288c9` |

```sh
PKG="$PWD"
TMP="$(mktemp -d)"
python3 authoring/compose.py "$MAIN" "$EVENTS" "$APPS" "$TMP/adapter"
L="$TMP/adapter/scripts/lifepack"
node "$L/manifest.cjs" "$PKG" --check
node "$L/to-harbor.cjs" tasks/bill-buffer --out "$TMP/task"
node "$L/to-harbor.cjs" tasks/bill-buffer --out "$TMP/hinted" --hinted
node "$L/local-run.cjs" "$TMP/task" --check
PALE_ROOT="$MAIN" node authoring/probes.cjs
node "$MAIN/runtime/cli.cjs" verify --app "$PKG/tasks/bill-buffer/environment/task-apps/camp-desk" --output "$TMP/app.json"
(cd "$TMP" && harbor run -p "$TMP/task" -a oracle -n 1)
node authoring/audit.cjs "$TMP/task" "$TMP"/jobs/*/*/steps/s7/verifier/state.json
python3 authoring/audit_sessions.py "$TMP/task" "$TMP/hinted" "$TMP"/jobs/*
```

Run these checks in a clean copy. The audit compares all seven session openings, validates each step digest, checks the timing of the award and verifies the final oracle score. The scripted controls use the [same draft and capacity tables](authoring/probes.cjs) through the task App and event script. To regenerate the records, run `python3 authoring/records.py` from this directory and verify that the task files are unchanged.

Optional solver diagnostic with no model calls or credentials required

```sh
uv run --no-project --with ortools==9.15.6755 python authoring/pilot.py
```
