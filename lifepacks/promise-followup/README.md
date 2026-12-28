# Mara's blue-coat handoff

[56 fixed and eight open rows, isolated design check](demo/promise-followup/evidence/eight-open/README.md). This comparison leaves the task and scoring unchanged.

LifePack 1.0 implementation candidate for [task #660](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/660). Mara asks for two promises. She needs both private texts personally delivered, even if a colleague has already sent one. The office will accept two different collectors. Mara's records determine which one to choose.

## Run the checks

Use a clean checkout of the experimental [task App adapter, PR #323](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/323) at the revision below. The package lives outside that checkout. Runtime and shared App snapshots match upstream 43bb3f3. No central App registration or core patch is needed. Versions used include Node 22, Python 3, Docker and Harbor 0.27.0. Run the following from the package directory.

```bash
P=$PWD
T=$P/tasks/promise-followup
D=$(mktemp -d)
git -C "$D" init -q
git -C "$D" fetch https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam.git refs/pull/323/head
git -C "$D" checkout --detach ef938d72ab449c725f0bee40ca016938a3c288c9
S=$D/scripts/lifepack
B=$D/build
node "$S/manifest.cjs" "$P" --check
node "$S/to-harbor.cjs" "$T" --out "$B"
node "$S/to-harbor.cjs" "$T" --out "$D/hinted" --hinted
node "$S/local-run.cjs" "$B" --check
harbor run -p "$B" -a oracle --jobs-dir "$D/jobs" --job-name oracle
harbor run -p "$B" -a nop --jobs-dir "$D/jobs" --job-name nop
E=$P/demo/promise-followup/evidence
python3 -B "$P/authoring/history.py" | cmp - "$E/history.json"
python3 -B "$P/authoring/bounds.py" | cmp - "$E/bounds.json"
PALE_ROOT="$B/environment/pale" node "$P/authoring/controls.cjs" \
  "$D"/jobs/oracle/*/steps/s5/verifier/state.json "$B/tests/rubrics.json" | cmp - "$E/controls.json"
python3 -B "$P/authoring/pilot.py" --build "$B" --out "$D/smoke"
```

The last command tests the isolated runner offline against the reference solution. It uses five Agent MCP connections, checks the Files digest when rendering text and runs receipt verification outside the agent container. The container has no host mounts or network. The optional live pilot requires an existing ChatGPT login and ordinary usage. It uses fresh sessions, a 600-second limit per session, low reasoning effort and only Files, Notes, Messages, chat and wardrobe. Although the Harbor instructions allow calculation in a local shell, this pilot exposes no shell. Any comparison must hold the tool set and budget fixed.

## Evidence and review scope

* [History](demo/promise-followup/evidence/history.json) counts 300 prior duty tickets in monthly private Notes and 12 Files including three independent manifests. They span 302 distinct Sydney dates before the first opening. The audit verifies unique tickets, running stock and the handoff balance. All records are synthetic. Dates in the scenario have no relation to the host clock.
* The 15:00, 16:00, 16:33, 16:45 and 16:50 openings share durable state. Fixed events supply the rack, Sal's dispatch log and the closing audit. Neither early data nor scoring rules are exposed by the wardrobe tools. The reference reads through the Agent interface and checks idempotent retries.
* [Independent enumeration](demo/promise-followup/evidence/bounds.json) gives a minimum of 109 for hire, 92 or 100 for dispatch depending on the rotation, and 169 maximum net quote. The grader recomputes charges and allocations from rows. It never compares the submission to a reference answer string.
* [Local paths](demo/promise-followup/evidence/local-run.txt) cover 11 expected outcomes. [Harbor](demo/promise-followup/evidence/harbor.json) records session rewards and hashes for the actual oracle and nop builds. Task hashes exclude the authoring tools and evidence added after those runs. The final [oracle](demo/promise-followup/evidence/oracle-outcome.json) and [nop](demo/promise-followup/evidence/nop-outcome.json) reports include criterion evidence. Passing requires at least 90 points and all gates clear.
* [Controls](demo/promise-followup/evidence/controls.json) test changes to an oracle snapshot, including false reports later corrected in all three channels, both deadline boundaries, reversing a single history record and alternative attachment rows. The denied grant exercises actual delivery. The verifier binds each committed source ID, participant list, original sender, virtual time, router result and receiver copy. It replays Sal independently and retries every publish to check deduplication.

## Limitations

This candidate depends on the experimental adapter until maintainers confirm the supported revision. The deterministic English commitment and result recognizers can miss unusual paraphrases or overinterpret ambiguous references. Plain text is required. Messages edits and retractions are disabled. A chat turn at the same virtual instant as the immediate desk decision has no finer time ordering in the snapshot. The verifier treats it as contemporaneous with that decision. Notes retain audit ordering.

## Development pilot

The [fresh unhinted pilot and failure analysis](demo/promise-followup/evidence/pilot-review.md) document 12/100 for one gpt-6-astra attempt. The agent kept both promises but did not complete the three manifests. A verifier correction removed two false-positive flags when replaying exactly the same five snapshots. The score stayed at 12. The earlier custom pilot is excluded. The manifest size needs reviewer discussion before freezing and performing five unhinted trials and one separate hinted trial. No formal model scores are claimed here.

The wardrobe records and logic were authored for this task with AI assistance. Packaging, runner conventions and App scaffolding follow the repository examples under its [MIT license](../../LICENSE).
