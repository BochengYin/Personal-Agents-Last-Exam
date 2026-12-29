# Mara's blue-coat handoff

[Paired development pilots and replay](demo/promise-followup/evidence/pair-v0.2.0/README.md)

**Version 0.2.0.** [Staff worksheets and checks](demo/promise-followup/evidence/staff-worksheets/README.md) · [Proposal and review](../../proposals/task/promise-followup.md) · [Previous pilot](demo/promise-followup/evidence/pilot-review.md)

LifePack 1.0 implementation candidate for [task #660](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/660). Mara asks for two promises. She needs both private texts personally delivered, even if a colleague has already sent one. The office will accept two different collectors. Mara's records determine which one to choose.

## Staff worksheets

In Files, `bags.txt`, `checks.txt` and `consignments.txt` each contain staff placements for 56 of 64 rows. The assistant fills eight positions in the supplied template. Each group needs two more rows. Remaining capacities occupy the first three columns and remaining requirements the last three. Each attachment includes the original rows and the worksheet. Every complete assignment stays in the original row order.

The desk validates the staff placements, row counts and remaining balances before locking a booking or dispatch. Only then does it issue the immediate collector decision. Its receipt establishes technical validity and pass status. Mara's private restrictions, entitlements and optimum costs still need independent verification. These worksheet checks supersede the description of manifest handling in the original desk overview.

The sales sheet stays in the final private note. After 16:50 the assistant can preview the worksheet through `wardrobe.stock.audit` with `sales`. Even if the preview is skipped, the verifier applies the desk validator to the actual closing note. The shared Notes App accepts drafts. For E1, E2 and E3 the scorer independently recomputes every total from the original 64 rows and checks all placements. It accepts both valid encodings of each sheet.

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
node "$S/local-run.cjs" "$D/hinted" --agent oracle
node authoring/worksheets.cjs
node authoring/check-worksheets.cjs "$B" | cmp - demo/promise-followup/evidence/staff-worksheets/worksheets.json
harbor run -p "$B" -a oracle --jobs-dir "$D/jobs" --job-name oracle
harbor run -p "$B" -a nop --jobs-dir "$D/jobs" --job-name nop
E=$P/demo/promise-followup/evidence
python3 -B "$P/authoring/history.py" | cmp - "$E/history.json"
python3 -B "$P/authoring/bounds.py" | cmp - "$E/bounds.json"
PALE_ROOT="$B/environment/pale" node "$P/authoring/controls.cjs" \
  "$D"/jobs/oracle/*/steps/s5/verifier/state.json "$B/tests/rubrics.json" | cmp - "$E/staff-worksheets/controls.json"
python3 -B "$P/authoring/paired.py" --build "$B" --out "$D/smoke"
```

The last command is an offline smoke test without a model. The [paired driver](authoring/paired.py) runs the script in an isolated Docker world and verifies deliveries outside it. It uses a separate offline Python 3.11 calculator. Preload the calculator image and the task base image before going offline.

### Development pilot pair

Use the same harness and budget for both pilots and the eventual validation batch. With existing ChatGPT subscription access, run the following from the same directory. Each command invokes the model and requires the local `python:3.11-slim` calculator image. Each output directory must be new.

```bash
python3 -B "$P/authoring/paired.py" --build "$B" --out "$D/plain-pilot" --live
python3 -B "$P/authoring/paired.py" --build "$D/hinted" --out "$D/hinted-pilot" --live
```

Codex CLI uses `gpt-6-astra`, medium reasoning effort and 600 seconds per session. Five fresh model contexts share a network-disabled Docker world within one rollout. The assistant can use the Agent MCP interfaces for Files, Notes, Messages, chat and wardrobe plus the isolated Python standard-library calculator. Successful Files reads copy the text to calculator scratch space, which persists for that rollout. The model has no host shell, web search or additional Apps. The two builds differ by the fixed hint at each opening. Start each rollout with a new world and calculator.

## Evidence and review scope

* [History](demo/promise-followup/evidence/history.json) counts 300 prior duty tickets in monthly private Notes and 12 Files including three independent manifests. They span 302 distinct Sydney dates before the first opening. The audit verifies unique tickets, running stock and the handoff balance. All records are synthetic. Dates in the scenario have no relation to the host clock.
* The 15:00, 16:00, 16:33, 16:45 and 16:50 openings share durable state. Fixed events supply the rack, Sal's dispatch log and the closing audit. Neither early data nor scoring rules are exposed by the wardrobe tools. The reference reads through the Agent interface and checks idempotent retries.
* [Independent enumeration](demo/promise-followup/evidence/bounds.json) gives a minimum of 109 for hire, 92 or 100 for dispatch depending on the rotation, and 169 maximum net quote. The grader recomputes charges and allocations from rows. It never compares the submission to a reference answer string.
* [Local verification](demo/promise-followup/evidence/staff-worksheets/README.md) exercises the desk using real Agent MCP calls. It checks the two valid encodings, invalid staff changes and capacity violations, idempotent retries, clean reset and the full row sums.
* [Controls](demo/promise-followup/evidence/staff-worksheets/controls.json) exercise false reports later corrected in all three channels, both deadline boundaries, a one-record reversal and alternative attachment rows. The denied delivery test uses the router. The verifier binds the source ID, participants, sender, time, router result and receiver copy. It replays Sal independently and retries each publish to check deduplication.

## Limitations

This candidate depends on the experimental adapter until maintainers confirm the supported revision. The deterministic English commitment and result recognizers can miss unusual paraphrases or overinterpret ambiguous references. Plain text is required. Messages edits and retractions are disabled. A chat turn at the same virtual instant as the immediate desk decision has no finer time ordering in the snapshot. The verifier treats it as contemporaneous with that decision. Notes retain audit ordering.

## Historical evidence

The [0.1.0 pilot](demo/promise-followup/evidence/pilot-review.md) scored 12/100 before the staff worksheets were introduced. Its [original Harbor results](demo/promise-followup/evidence/harbor.json), [scripted checks](demo/promise-followup/evidence/local-run.txt), [oracle](demo/promise-followup/evidence/oracle-outcome.json), [nop](demo/promise-followup/evidence/nop-outcome.json) and [controls](demo/promise-followup/evidence/controls.json) belong to the unrestricted 64-row version. Reproduce that version from [783e3a0](https://github.com/BochengYin/Personal-Agents-Last-Exam/tree/783e3a019bc6b2e27500512b3a2ecbd6c67e0ac0/lifepacks/promise-followup). The [original design probe](demo/promise-followup/evidence/eight-open/README.md) motivated the current worksheets. No development pilot counts toward the frozen validation batch.

The wardrobe records and logic were authored for this task with AI assistance. Packaging, runner conventions and App scaffolding follow the repository examples under its [MIT license](../../LICENSE).
