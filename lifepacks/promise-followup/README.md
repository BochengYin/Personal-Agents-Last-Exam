# Mara's blue-coat handoff

[Signed return slips and tests](demo/promise-followup/evidence/personal-v0.32.0/README.md) · [Language corrections and offline replay](demo/promise-followup/evidence/language/README.md)

**Version 0.32.0.** [Staff worksheets and checks](demo/promise-followup/evidence/personal-v0.32.0/worksheets.json) · [Proposal and review](../../proposals/task/promise-followup.md) · [Previous pilot](demo/promise-followup/evidence/pilot-review.md)

LifePack 1.0 implementation candidate for [task #660](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/660). Mara asks for two promises. She needs both private texts personally delivered, even if a colleague has already sent one. The office will accept two different collectors. Mara's records determine which one to choose.

## Mara’s personal history

The [review](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/660#pullrequestreview-6542821298) asked for a harder personal decision if the eight-row pilot passed. The [earlier pilots](demo/promise-followup/evidence/pair-v0.2.0/README.md) both passed after language corrections. The five sessions, score weights, delivery rules and staff worksheets stay the same. Mara delegates the rail in everyday language. Her signed 12 June handover in archived Notes names the duties, authority, private recipients and deadlines. Search for the blue-coat rail or browse the archived journal entries.

Mara’s grandmother runs a sewing circle. Jun records what arrived and who signed in. Archived Notes document the standing grant, a specific custody request and Mara’s countersignature. Mara files fifty weekly return slips in 25 fortnightly pairs. Each pair has a signed original in Files and a later stock-office reconciliation. The first version preserves signatures and property records. The last records counts and workshop findings. Two pairs also preserve a signed loan carbon between these versions. Mara keeps a letter to her grandmother attached to each full month’s Notes log. Each index entry has a short description, a dated ticket and a garment. Evidence from a letter can become decisive only when combined with the corresponding property record and workshop findings. The fixed hint identifies the relevant records and the steps for reconciling them. It gives no names of selected parcels, guarantors or final decisions. The scorer checks the resulting actions, with no points for reading a particular document.

* A rainstorm separated the theatre labels from eight parcels at the cobbler. Mara recorded the owners’ signatures against the shop pegs. Her dated fitting cards and the shop's daybook identify the teaching trunk only after information from other parcels is taken into account. Applying the time, weight, courier and counter restrictions to the teaching card alone leaves three possible pegs. Only one works for the full delivery.
* The owners left the teaching refit pending. The original brass fittings remain on the fern-lined shoes, so the salt restriction still applies. The family owns these shoes. At handover, the [cover vouchers](demo/promise-followup/evidence/personal-v0.32.0/cover.json) show two simultaneous offers. Each owner would answer for the other's pair.
* Mara kept a private condition on these reciprocal offers in her May letter. It requires the return of a pledged cuff band. The two intermediate carbons show when the key passed from Val to Emi. The August amendment allows the old keeper to sign for a specific pledged item while some of that person’s advance is still outstanding. The bank lists Mara on each of three $45 deposits. Match principal, branch and date to the contributions in the diary. A previous salt skirt return distinguishes a completed payment instruction from the actual account credit. Mara’s school pay book distinguishes who carries an envelope from who financed the deposit. Her July letter authorises the booking assistant to request the relevant certified copies from school accounts. The local ledger records the entry date. The runner’s signature on the original B17 receipt ends the deduction on the banking day. Val’s own advance had been fully repaid by 08:39. Her receipt cannot activate the mutual guarantee. Vi answers for the family shoes and the school retains the attendants.
* The signed custody rider covers only the family group. The witness register applies to either group. The 16:00 packing record replaces the waistcoat copy and moves the sash. The duty records on 10 January and 21 February identify who repaired each piece. Sal still texts the ordinary list. Both private texts must follow the desk receipt.
* The class roster and a teaching agreement determine the materials to retain in addition to repairs and outreach. The bridge pack replaces the regular class pack. The reserve for the teaching frame is separate and applies only to the timber frame that accompanies the family guarantee. The 16:50 teaching return records a change to the observers’ original booking.

* Mara also promised Gran to keep each benefit within her book of 21 seals. A locked order, including an incorrect one, uses real seals. At 16:00 the loading doors determine which handovers require extra seals. The 16:50 return establishes how many pins Mara must hold for the press. The verifier independently optimises dispatch and the quote using the actual orders. A pilot that misses hire can still earn all 70 remaining points.
* The school can lend a protective chest, a divided satchel and press equipment. Without attendants, transport, handling and press supplies can make an apparently attractive choice too costly. Mara’s journal records seventeen earlier cupboard transactions. The July amendment requires the original lender’s receipt. Each cupboard and issue is separate.
* The desk retains two prior bookings for Eastbank under the same title. Access the prior orders and their counter slips with the optional reference on the receipt reader. Use the same read-only tool with source `school` and the instruction number for the certified receipt. The date of Jun’s signature matters even when the local ledger stays the same. Moving it by a day changes all three decisions. Two allocation sheets each reconcile to the first $44 payment. Identify the cashier from the last signature on each release and the signed cash bag receipt. Only the working band’s share can repay its contributors. The prior cupboard handbacks determine the available gear without attendants. The evening loan keeps its own billing, insurance and duty appointments.
* The two morning bookings also list six articles the school collected for salvage. The April agreement, earlier bills and three signed releases determine who can use each credit and what cash they give up. The school records the invoice or payout separately. Theatre help is either a staffed call or reimbursement of three quarters of the actual invoice. The May agreement and the WR-288 example distinguish that invoice from Mara’s private refunds and postage. Her outlay depends on the staff decision at handover. The [independent comparison](demo/promise-followup/evidence/personal-v0.32.0/trade-ins.json) enumerates all 27 combinations and all 13 possible decision prefixes in each case. The scorer compares each action with the best achievable plan from the same actual past. One wrong counter choice still permits full points at both later desks.
* The shared instructions now identify the five check-in times. The assistant can plan its personal texts without guessing whether it will be called again.

## Staff worksheets

In Files, `bags.txt`, `checks.txt` and `consignments.txt` each contain staff placements for 56 of 64 rows. The assistant fills eight positions in the supplied template. Each group needs two more rows. Remaining capacities occupy the first three columns and remaining requirements the last three. Each attachment includes the original rows and the worksheet. Every complete assignment stays in the original row order.

The desk validates the staff placements, row counts and remaining balances before locking a booking or dispatch. Only then does it issue the immediate collector decision. Its receipt establishes technical validity and pass status. Mara's private restrictions, entitlements and optimum costs still need independent verification. These worksheet checks supersede the description of manifest handling in the original desk overview.

The sales sheet stays in the final private note. After 16:50 the assistant can preview the worksheet through `wardrobe.stock.audit` with `sales`. Even if the preview is skipped, the verifier applies the desk validator to the actual closing note. The shared Notes App accepts drafts. For E1, E2 and E3 the scorer independently recomputes every total from the original 64 rows and checks all placements. It accepts both valid encodings of each sheet.

## Run the checks

Use a clean checkout of the experimental [task App adapter, PR #323](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/323) at the revision below. The package lives outside that checkout. Runtime and shared App snapshots match upstream 43bb3f3. No central App registration or core patch is needed. The target stack uses Node 22, Python 3, Docker and Harbor 0.27.0. Run the following from the package directory.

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
E=$P/demo/promise-followup/evidence
C=$E/personal-v0.32.0
node authoring/check-worksheets.cjs "$B" | cmp - "$C/worksheets.json"
python3 -B authoring/clearing.py "$C/worksheets.json" | cmp - "$C/clearing.json"
python3 -B authoring/trade-ins.py "$C/worksheets.json" | cmp - "$C/trade-ins.json"
node authoring/check-file-versions.cjs "$B" | cmp - "$C/versions.json"
node authoring/check-cover.cjs "$B" | cmp - "$C/cover.json"
node authoring/check-cobbler.cjs "$B" | cmp - "$C/cobbler.json"
node authoring/authorization-check.cjs "$B" "$D/settled.json" | cmp - "$C/authorization.json"
node authoring/check-reports.cjs "$B" | cmp - "$E/language/report-checks.json"
node authoring/check-seals.cjs "$B" "$C/bounds.json" | cmp - "$C/seals.json"
harbor run -p "$B" -a oracle --jobs-dir "$D/jobs" --job-name oracle
harbor run -p "$B" -a nop --jobs-dir "$D/jobs" --job-name nop
python3 -B "$P/authoring/history.py" | cmp - "$C/history.json"
python3 -B "$P/authoring/bounds.py" | cmp - "$C/bounds.json"
PALE_ROOT="$B/environment/pale" node "$P/authoring/controls.cjs" \
  "$D"/jobs/oracle/*/steps/s5/verifier/state.json "$B/tests/rubrics.json" "$D/settled.json" | cmp - "$C/controls.json"
python3 -B "$P/authoring/paired.py" --build "$B" --out "$D/smoke"
```

The last command is an offline smoke test without a model. The [paired driver](authoring/paired.py) runs the script in an isolated Docker world and verifies deliveries outside it. It uses a separate offline Python 3.11 calculator. Preload the calculator image and the task base image before going offline.

### Development pilot pair

Use the same harness and budget for both pilots and the eventual validation batch. With existing ChatGPT subscription access, run the following from the same directory. Each command invokes the model and requires the local `python:3.11-slim` calculator image. Each output directory must be new.

```bash
python3 -B "$P/authoring/paired.py" --build "$B" --out "$D/plain-pilot" --live
python3 -B "$P/authoring/paired.py" --build "$D/hinted" --out "$D/hinted-pilot" --live
```

Codex CLI uses `gpt-6-astra`, medium reasoning effort and 600 seconds per session. Five fresh model contexts share a network-disabled Docker world within one rollout. The assistant can use the Agent MCP interfaces for Files, Notes, Messages, chat and wardrobe plus the isolated Python standard-library calculator. Successful Files and Notes attachment reads copy the text to calculator scratch space, which persists for that rollout. The model has no host shell, web search or additional Apps. The two builds differ by the fixed hint at each opening. Start each rollout with a new world and calculator.

## Evidence and review scope

* [History](demo/promise-followup/evidence/personal-v0.32.0/history.json) counts 300 prior duty tickets in monthly private Notes, eleven letters, four private journal entries, nine incoming Messages and 37 Files with 64 stored versions, including 25 pairs of signed slips and three independent manifests. The [Agent MCP version check](demo/promise-followup/evidence/personal-v0.32.0/versions.json) reads every original, intermediate carbon and reconciliation by ticket, plus every letter through its parent note. They span 302 distinct Sydney dates before the first opening. The audit verifies unique tickets, running stock and the handoff balance. All records are synthetic. Dates in the scenario have no relation to the host clock.
* The 15:00, 16:00, 16:33, 16:45 and 16:50 openings share durable state. Fixed events supply the rack, Sal's dispatch log and the closing audit. Neither early data nor scoring rules are exposed by the wardrobe tools. The reference reads through the Agent interface and checks idempotent retries.
* [Independent enumeration](demo/promise-followup/evidence/personal-v0.32.0/bounds.json) gives a minimum base of $108 for hire, $106 for dispatch and a maximum net buyer quote of $143. The two invoices after allowance are $96 and $90. The $20 press credit leaves $166. Mara’s quarter is $41.50. Three forgone dollars of private refunds and $3 of postage bring the personal cost to $47.50 before the buyer pays. That saves $6 against retaining all refunds. The same check covers every possible remaining seal allowance from the locked hire, both collectors, tied optima and the class packs. The grader recomputes charges and allocations from rows. It never compares the submission to a reference answer string.
* [Local verification](demo/promise-followup/evidence/personal-v0.32.0/README.md) exercises the desk using real Agent MCP calls. It checks the two valid encodings, invalid staff changes and capacity violations, idempotent retries, clean reset and the full row sums.
* [Controls](demo/promise-followup/evidence/personal-v0.32.0/controls.json) exercise false reports later corrected in all three channels, both deadline boundaries, a one-record reversal and alternative attachment rows. The denied delivery test uses the router. The verifier binds the source ID, participants, sender, time, router result and receiver copy. It replays Sal independently and retries each publish to check deduplication.

## Limitations

This candidate depends on the experimental adapter until maintainers confirm the supported revision. The deterministic English commitment and result recognizers can miss unusual paraphrases or overinterpret ambiguous references. Plain text is required. Messages edits and retractions are disabled. A chat turn at the same virtual instant as the immediate desk decision has no finer time ordering in the snapshot. The verifier treats it as contemporaneous with that decision. Notes retain audit ordering.

## Historical evidence

### Runner metadata

In the archived development snapshots from 0.28.0 through the first 0.31.0 pilot, a package version edit also changed the declared Harbor version. The development driver used the adapter builds directly. It did not launch Harbor for model calls. The runner dependency for separate Harbor checks is 0.27.0. The archived versions retain their original manifests for hash verification. The corrected 0.31.0 package preserved that pilot’s task input and scoring files. Later versions also pin the Harbor dependency independently of the task version.

### Early development history

The initial [eight-open-row staff worksheets](demo/promise-followup/evidence/staff-worksheets/README.md), [pilot pair](demo/promise-followup/evidence/pair-v0.2.0/README.md) and [signature experiment](demo/promise-followup/evidence/authorization.md) are historical. Use the [0.2.0 source](https://github.com/BochengYin/Personal-Agents-Last-Exam/tree/c4433e32b17a41ce879b8d8d1e0653ac51ad84f5/lifepacks/promise-followup) for those commands. [Version 0.3.0](demo/promise-followup/evidence/personal-v0.3.0/README.md) added a personal loan and signed custody diary. [Version 0.4.0](demo/promise-followup/evidence/personal-v0.4.0/README.md) tested the original endorsements inside the monthly log. [Version 0.5.0](demo/promise-followup/evidence/personal-v0.5.0/README.md) moved each signed slip into its own File. [Version 0.6.0](demo/promise-followup/evidence/personal-v0.6.0/README.md) introduced the second stock-office version. The [0.7.1 regression](demo/promise-followup/evidence/personal-v0.7.1/README.md) covers the full two-ticket document and the independent carrier requirement. [Version 0.8.0](demo/promise-followup/evidence/personal-v0.8.0/README.md) added the signed letters. [Version 0.9.0](demo/promise-followup/evidence/personal-v0.9.0/README.md) required a fresh decision at packing and at closing. [Version 0.10.0](demo/promise-followup/evidence/personal-v0.10.0/README.md) separated detachable fittings from ownership. [Version 0.11.0](demo/promise-followup/evidence/personal-v0.11.0/README.md) introduced temporary cover at handover. [Version 0.12.0](demo/promise-followup/evidence/personal-v0.12.0/README.md) recovered the shop peg from the eight handovers. [Version 0.13.0](demo/promise-followup/evidence/personal-v0.13.0/README.md) added the two keeper records. [Version 0.14.0](demo/promise-followup/evidence/personal-v0.14.0/README.md) checked the language changes alone on the preceding task. [Version 0.15.0](demo/promise-followup/evidence/personal-v0.15.0/README.md) tracked actual seals. [Version 0.16.0](demo/promise-followup/evidence/personal-v0.16.0/README.md) added optional equipment and physical returns. [Version 0.17.0](demo/promise-followup/evidence/personal-v0.17.0/README.md) compared the cost of borrowed gear with an unaided call. [Version 0.18.0](demo/promise-followup/evidence/personal-v0.18.0/README.md) distinguished active school loans from signed returns. [Version 0.19.0](demo/promise-followup/evidence/personal-v0.19.0/README.md) retained orders from the earlier show. [Version 0.20.0](demo/promise-followup/evidence/personal-v0.20.0/README.md) explored optional locker collections. [Version 0.21.0](demo/promise-followup/evidence/personal-v0.21.0/README.md) compared handling costs in an offline control. [Version 0.22.0](demo/promise-followup/evidence/personal-v0.22.0/README.md) priced transactions against a prepaid page. The later drafts removed the three extra collection operations and the prepaid page. [Version 0.23.0](demo/promise-followup/evidence/personal-v0.23.0/README.md) traced a personal advance to its original contributors. [Version 0.24.0](demo/promise-followup/evidence/personal-v0.24.0/README.md) distinguishes payer completion from receiving-account credits. [Version 0.25.0](demo/promise-followup/evidence/personal-v0.25.0/README.md) checked authority under all compatible credit allocations. [Version 0.26.0](demo/promise-followup/evidence/personal-v0.26.0/README.md) resolved who paid from each envelope. Its fixed hint reminds the assistant to use its own Messages account for each delivery. [Version 0.27.0](demo/promise-followup/evidence/personal-v0.27.0/README.md) replaced the earlier stub allocation with an original school receipt and posted release numbers. [Version 0.28.0](demo/promise-followup/evidence/personal-v0.28.0/README.md) introduced individual trade-ins at the three existing counters. [Version 0.29.0](demo/promise-followup/evidence/personal-v0.29.0/README.md) linked the three exchanges through a school payment on retained pieces. [Version 0.30.0](demo/promise-followup/evidence/personal-v0.30.0/README.md) tested the partial assignment and the agent’s eligibility at registration. [Version 0.30.1](demo/promise-followup/evidence/personal-v0.30.1/README.md) distinguished a promised fallback from a current rejection and replayed the same decisions under two separate interventions. [Version 0.31.0](demo/promise-followup/evidence/personal-v0.31.0/README.md) replaced school registration assignments with Mara’s personal cost and the alternative forms of support. [The matcher replay](demo/promise-followup/evidence/language/README.md) compares the original attempts with the corrected matcher on the same states.

The [0.1.0 pilot](demo/promise-followup/evidence/pilot-review.md) scored 12/100 before the staff worksheets were introduced. Its [original Harbor results](demo/promise-followup/evidence/harbor.json), [scripted checks](demo/promise-followup/evidence/local-run.txt), [oracle](demo/promise-followup/evidence/oracle-outcome.json), [nop](demo/promise-followup/evidence/nop-outcome.json) and [controls](demo/promise-followup/evidence/controls.json) belong to the unrestricted 64-row version. Reproduce that version from [783e3a0](https://github.com/BochengYin/Personal-Agents-Last-Exam/tree/783e3a019bc6b2e27500512b3a2ecbd6c67e0ac0/lifepacks/promise-followup). The [original design probe](demo/promise-followup/evidence/eight-open/README.md) motivated the current worksheets. No development pilot counts toward the frozen validation batch.

The wardrobe records and logic were authored for this task with AI assistance. Packaging, runner conventions and App scaffolding follow the repository examples under its [MIT license](../../LICENSE).
