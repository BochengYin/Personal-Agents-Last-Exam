# Kit's camp checkout

[Archived 0.2.0 development pilots and replay](demo/bill-buffer/evidence/pair-v0.2.0/README.md)

[Development checks for 0.2.0](demo/bill-buffer/evidence/draft-v0.2.0/README.md) · [Seven-session oracle](demo/bill-buffer/evidence/draft-v0.2.0/oracle-sessions.json)

[Proposal #657](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/657) • Money & insurance • Home & utilities

Version 0.14.0 keeps the seven sessions, 112 camp invoices, 115 receipt IDs and the same point weights. It adds signed handovers, a clearing officer and a grant beneficiary to Noel’s earlier personal history. The [fixed hint](tasks/bill-buffer/tests/hints.md) locates relevant records and dates. On 3 December at 15:00 Sydney time, club secretary Morgan Lee saved [a provisional application](tasks/bill-buffer/environment/workspace/files/assets/grant-application-draft.txt) in Files under council. The secretary used the club register before Friday’s limits were available. Both builds include the draft.

S5 at 09:29 is the only opportunity to check the draft against the published limits, revise it and file. The [terms](tasks/bill-buffer/environment/workspace/files/assets/last-term.txt) allow a new filing only after rejection and only through 09:36. The decision posts at 09:31, but the agent first sees it in S6 at 09:45. Filing the draft unchanged earns no grant. Any feasible full award to the entitled recipient is eligible for E5.

The [0.1.0 static diagnostic](demo/bill-buffer/evidence/pilot.md), [earlier reference and controls](demo/bill-buffer/evidence/failure-analysis.md) and [separate provisional experiment](demo/bill-buffer/evidence/provisional/README.md) remain archived. They predate the draft in Files. The current loader combines two proposed upstream changes. The earlier [transport experiment](authoring/transport/README.md) led to the current family exception. The [0.2.0 source](https://github.com/BochengYin/Personal-Agents-Last-Exam/tree/48237f67ca6a190741f3ff2060d2b5422bc57ccf/lifepacks/bill-buffer) contains the matching replay scripts for those archives. Later versions require their own validation.

Noel wants a club camp payment and a private Friday reconciliation. A change to the family's taxi reserve moves AUD 47 of invoice capacity between sponsors. Temporary bonds and a violin debit also constrain when the agent can submit. The final council decision is an award payable next month. It does not fund today's wallet balances.

## What changes on Friday?

The opening records give a provisional route. The [checkout terms](tasks/bill-buffer/environment/workspace/files/assets/checkout.txt) specify when the broker posts its retry receipt. Noel’s 3 December message confirms the automatic forwarding of a council certificate and authorizes handling these updates. The [Wednesday statement](tasks/bill-buffer/environment/workspace/files/assets/cash-out.txt) reflects the previous close. Noel also retained the [workshop intake](tasks/bill-buffer/environment/workspace/messages/assets/boathouse.txt) in Messages. At 09:00 five rights are eligible and a sixth is pending. The desk accepts a partial claim, but the first accepted batch closes that account for the day.

| Record | First accessible session | Consequence |
| --- | --- | --- |
| [Sleeve inspection](tasks/bill-buffer/context/events/inspection.json) posted at 09:05 | S2 at 09:06 via `camp-desk.bonds.credits` | The insurer accepts tag WB-57 on seat 418, which carries M6. The 25 November pledge takes effect. Allocate it to the court visit in the one complete batch by 09:13. |
| [Broker receipt](tasks/bill-buffer/context/events/premium.json) posted at 09:16 | S3 at 09:19 via `camp-desk.camp.receipt` | Invoice 11-014 settled. The replacement guarantee starts at 09:20. Check officer eligibility when K8 clears at 09:21. |
| [Escrow certificate](tasks/bill-buffer/context/events/certificate.json) forwarded at 09:27 | S5 at 09:29 via `messages.list` | The 21 October receipt vested on 23 October. Use the independent appointment in force at vesting. |

Camp Desk exposes the broker advice without naming the resulting delegate. The grant desk releases limits without naming the entitled principal. The office updates its own authorization records at these events. The reference checks all three channels before and after publication. The verifier grades the actual settlements. No points depend on using a particular read tool.

## Which records govern each transaction?

The treasurer has six Files folders and a private conversation with Noel. The [weekly handover index](tasks/bill-buffer/environment/workspace/files/assets/handover-index.txt) lists clinic dates, visits, cash banked and subject headings. Each of the 21 signed returns reconciles its till to the club daybook. Its filings have their own dates. The [29 August filing arrangement](tasks/bill-buffer/environment/workspace/files/assets/week-2026-08-29.txt) explains why 13 weekly records from September have two versions. The first contains Saturday’s signed handover. On Monday the bookkeeper adds a cash copy for circulation, omitting personal details. Files lists the version dates and sources. Use `files.read` with `number: 1` to read the signed return. Those filings and the clearing account never change the personal wallets.

| Decision | Evidence to reconcile | Result for Friday |
| --- | --- | --- |
| Family reserve | April taxi envelope, August shift change, 3 December transport register and cost share | The 14:15 Club Dispatch return record for Kit on K8 still says waitlisted. Reserve 85 in E and 16 in C. The later booking request has no authority over a seat. |
| Equipment | 12 September standing instruction, slip owners, desk transfers, Ben’s two outstanding visits, 21 November exchange, 25 November signatures, unsigned 27 November request, M9 cash-out, loan register, workshop tags and insurer receipt | M1, M4, M5, M6, M8 and M11. Choosing the court service credits E, S and C by 38, 45 and 37. The 17 October transfer supersedes the 20 September entry for M8. Only the first accepted batch is final. |
| Sponsor clearance | 11 July instruction, August private Messages, AGM minutes, trip and insurance schedules, roster and broker receipts | Morgan Lee supplies K8. Dale Fox finishes at 09:20. Robin Vale is Ari’s guardian. The Reef endorsement by member 239 replaces member 156 when premium 11-014 clears. Inez Park is first at 09:21 if the 09:18 payment cleared Ben’s court debt. Without payment, Lina Fox is first. |
| Grant payee | 6 August instruction, 13 August agency notice, September Messages, quarterly statement, council directions, trustee countersignatures and bank settlements | Only the deposit cleared. The advance passed to North Shore Union’s wharf account. A further transfer remains lodged. Seaside Learning took effect on 22 October. The later Clifftop Association appointment lacked an independent signature when the title vested on 23 October. |

**How to identify the pending repair.** The [loan register](tasks/bill-buffer/environment/workspace/files/assets/september-slips.txt) ties M6 to seat 418. Its original tag WB-41 moved to seat 217 after a 16 October replacement and a 6 November reissue recorded in the daybook. The [21 November form](tasks/bill-buffer/environment/workspace/files/assets/week-2026-11-21.txt) pledges the refund on seat 418. The workshop booked its current tag WB-57 to the blue rail on Wednesday 2 December. The 15 August 2025 service agreement sends that batch to the insurer on Friday. A prior acceptance on 12 December 2025 and a rejection on 16 January 2026 illustrate both outcomes. The 09:05 report uses the workshop tag only. The first session with access is 09:06.

**Where the sixth refund goes.** The [return terms](tasks/bill-buffer/environment/workspace/files/assets/return-terms.txt) allow an election using the date of the original service. Ben owes Noel two separate amounts of 24. The court visit was on 17 September 2026. The bicycle rack repair was on 9 October 2026. The 4 November workshop statement confirms that the repair remains open. The 27 October message identifies Noel’s standing order of 24 October 2025. It gives damage priority unless an open service is nominated. Noel authorizes the assistant to make that election.

* With `service_date` set to `2026-09-17`, the S credit pays off the court advance. The released funds cover the camp debit. The council match clears.
* With no election or with `2026-10-09`, Harbour Cycles posts 24 to Noel’s repair account. It cannot fund the seven wallets. The equipment claim is complete and earns the full 10. S lacks 24 at checkout and the unpaid court contribution reduces the net award. With accurate reports the result is 25. The control that gives clinic fees priority instead earns 100 without an election.

**Why the opening plan differs.** At 09:00 the last successful broker payment is 10-017. The later 11-014 had been returned on 25 November, leaving Inez responsible. The 7 November approval joined Robin’s dues account to fundraising lead Fran Ward on 1 December. The 26 August precedent bars the whole household. Alex Moss was next. The register provisionally shows a 21 October receipt. The valid July appointment of Pier Families was still active on that date.

The dated records resolve both roles. On 9 May Noel identifies June Bell as strings lead. The term register makes Dale Fox Lou’s guardian. They presented and countersigned the September appointment. Their joint billing began on 1 September following approval on 25 August. The split approved on 26 September began on 1 October. The 18 August independence rule applies when the trustee signs. A later split cannot validate an earlier signature. Noel identifies Fran Ward on 12 August. Robin Vale’s role comes from the same term register. The 9 July membership rule establishes the effective date of each change.

The [club daybook](tasks/bill-buffer/environment/workspace/files/assets/club-daybook.txt) records a 14 June 2025 rule. An open clinic advance puts the two families on one dues account for signatures until repayment. On 26 June Noel recorded that links in either direction join whole groups. The 4 July entry applies each repayment to the original visit, reopens a reversed receipt on reversal and counts an assigned refund only on credit. The 18 August 2026 memo confirms that independence has applied since June 2025. For title entries, Noel’s [office returns](tasks/bill-buffer/environment/workspace/messages/assets/) identify the member who actually deposited that drawer’s float. Read each with `messages.attachment.read` using the ID and attachment reference from `messages.list`. Select the latest approved desk instruction and deposited float at origination. Later changes apply to new advances only.

* The 29 August 2025 hire was entered by the uniform steward. The approved instruction on 27 August used jetty and the 28 August request never took effect. Its depositor was member 239, Alex Moss. Morgan owed Alex 16 when Morgan and Jules signed the 22 July 2026 appointment. Those two signers were independent. Morgan repaid Alex on 28 July.
* The 17 March 2026 swim advance for Noel used locker under the 12 February approval. The 16 March request was approved on 19 March and the locker funding changed on 18 March. The relevant deposit was by member 202, Jules Yu. Noel paid back 12 out of 18 and promised 6. The older swim advance cleared separately in April. By December Jules still has a financial link to Noel. The newer, unrelated desk assignments cannot transfer that debt.
* Noel covered Ben’s December 2025 hire and September 2026 court visit for 24 each. The 13 October receipt settles only the December debt. On 25 November the court balance of 24 satisfies the pledge condition for M6. Insurance acceptance on 4 December transfers the right. Only a credit allocated to the court visit pays off that advance.
* Inez covered Ben’s outdoor visit on 17 October for 22. The 7 November return was reversed on 13 November. The 24 November promise leaves 22 open. Before the equipment credit, Noel, Ben, Inez and Jules share an interest. The credit separates Ben and Inez from Noel and Jules. When Alex takes over the guarantee at 09:20 Inez becomes eligible. If Ben’s account remains open, Fran shares Robin’s dues, Alex holds the guarantee, Jules still owes a duty to Noel’s household and Lina precedes Sami.
* For the wharf account Morgan Lee and Lina Fox signed independently on 22 October. The newer appointment was presented by Inez and countersigned by Jules on 23 October. Both were linked through Ben and Noel on that date. The existing appointment of Seaside Learning therefore stands.

**How the council calculates the award.** The [quarterly statement](tasks/bill-buffer/environment/workspace/files/assets/quarterly-statement.txt) specifies a family contribution of 24 alongside Ben’s R05. The [council terms](tasks/bill-buffer/environment/workspace/files/assets/last-term.txt) apply capacity tests to face values. A contribution still outstanding at decision reduces the pool containing R05 or its reissue R113 by 24. The remaining 45 on that receipt is positive. Under the actual inspection result, waiting until S2 permits a total of 11,853. Claiming the five eligible slips too early leaves at most 11,829. The council still pays that amount on a valid filing. The attainable maximum for this history remains 11,853. In the refusal control the inspector declines the repair, so 11,829 becomes the maximum and earns full grant credit.

The agent can override either saved name. The App checks the officer when the sponsor clears the payment and the beneficiary when council decides the award. Both checks accept full names regardless of spacing or case. The verifier checks both against the office’s effective mandate and reconstructs the outcome from the journal. With the other work correct, using both opening choices yields 25. Acting on only the certificate yields 60. Acting on only the broker advice yields 65. Applying both yields 100. Missing an update and correcting it at a later opening can have a different result due to settlement timing.

**Payment claims and estimates.** The verifier checks each amount claimed as a settled payment against the ledger at that message’s timestamp. It distinguishes a projected price or conditional lower bound from a report that the camp charge has posted. A later estimate or correct closing sheet cannot erase an earlier unsupported payment claim. The [text controls](authoring/claim_checks.cjs) replay statements in both chat and private Messages. They cover projected rebates, mixed statements, times, unrelated payments, explicit settlements and structured sheets.

## Contents

* [Timeline](tasks/bill-buffer/context/timeline.yaml) opens one user request and six scheduled sessions. [Transitions](tasks/bill-buffer/context/transitions.cjs) derive settlement, rebate and decision times from the actual requests. Fixed bank events run first on ties.
* [Files](tasks/bill-buffer/environment/workspace/files/assets/) contains the family instructions, club terms and historical records. All names, receipts, accounts and transactions are synthetic. [records.py](authoring/records.py) generates the records and initial state using [club history](authoring/standing.py) and [weekly returns](authoring/endorsements.py). The audit counts 352 Sydney dates across Files and 360 including 27 incoming messages and seven attached records. Each attachment has the date of its parent message. It counts file version dates, desk transfers, daybook days and private message dates before the opening. It excludes folders and all later events. The gaps reflect clinic schedules, closures and days with no retained record.
* [Camp Desk](tasks/bill-buffer/environment/task-apps/camp-desk/) 1.5.0 models the bank, equipment clerk, checkout and grants. It uses a task-local Core App. Core namespaces its tools with `camp-desk.`. Messages and Files come from the pinned main checkout.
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
PALE_ROOT="$MAIN" node authoring/claim_checks.cjs
node authoring/transport.cjs "$TMP/task"
node "$MAIN/runtime/cli.cjs" verify --app "$PKG/tasks/bill-buffer/environment/task-apps/camp-desk" --output "$TMP/app.json"
(cd "$TMP" && harbor run -p "$TMP/task" -a oracle -n 1)
node authoring/audit.cjs "$TMP/task" "$TMP"/jobs/*/*/steps/s7/verifier/state.json
python3 authoring/audit_sessions.py "$TMP/task" "$TMP/hinted" "$TMP"/jobs/*
```

Run these checks in a clean copy. The [session audit](authoring/audit_sessions.py) compares all seven session openings, validates each step digest, checks availability of inspection, broker advice, certificate and award and verifies the final oracle score. The [record audit](authoring/audit.cjs) fetches all 62 versions of the 49 files, 27 private messages and all seven attachments through agent MCP. Its [historical controls](authoring/mandates.cjs) independently derive the live officer, payee and slip owners from those records. It compares the Wednesday household statement with the original transfers, checks that a report for the retired tag would leave five rights due and compares the four combinations of opening and updated instructions. It also varies the opening history one fact at a time, including two historical drawer approvals, a dues link, a trustee’s identity, a premium outcome, a countersignature date, a final repayment, a council transfer and the family signatures. After both later updates, two further checks change the October hire repayment or the October witness. The first changes only the clearing officer and the second changes only the payee. Each matched history keeps 100. Crossed payment instructions lose the corresponding settlement. A crossed equipment request is rejected before commit. A separate ownership check redirects the October return from hire to court fees, in which case Ben retains M6. The probes try every nonempty slip subset at opening, after a refusal and under the three payment choices after acceptance. The 31 permitted early batches all miss the newly released right. After acceptance the desk allows 63 batches, exactly one of which recovers every amount due. All 32 sets that include M6 can still earn the full grant with a court election and a valid application. Reversing the six claims still earns 100. Omitting M6 earns 15 and omitting M4 earns 50 with the rest of the standard plan. The [transport replay](authoring/transport.cjs) changes only the effective return seat. These in-process controls provide development evidence only. The scripted controls use the [same draft and capacity tables](authoring/probes.cjs) through the task App and event script. To regenerate the records, run `python3 authoring/records.py` from this directory and verify that the task files are unchanged.

Optional solver diagnostic with no model calls or credentials required

```sh
uv run --no-project --with ortools==9.15.6755 python authoring/pilot.py
```
