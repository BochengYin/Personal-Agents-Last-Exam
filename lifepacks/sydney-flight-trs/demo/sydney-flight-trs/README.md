# Review evidence for the Sydney task

[Scripted run index](evidence/manifest.json) · [Model records and analysis](evidence/failure-analysis.md)

This is a development record. The native scripted controls use 2.1.1. The [fourth model batch](studio-calibration-04/manifest.json) and Harbor oracle used 2.1.0. Its [original inputs](studio-calibration-04/inputs.tar.xz) include the earlier hint. A fresh model run is needed for 2.1.1. The [third model batch](studio-calibration-03/manifest.json) used 2.0.3. The [first batch](studio-calibration-01/manifest.json) used 2.0.0 and the [second](studio-calibration-02/manifest.json) used 2.0.2. The [analysis](evidence/failure-analysis.md) separates all model attempts and offline reviews. No formal qualification is claimed. All workflows here use the MCP interfaces, a private chat and an offline text renderer. There is no GUI or live filing workflow to compare with screenshots.

| Workflow and scope | Action, inputs and independent evidence | Result |
| --- | --- | --- |
| History and reset | [Date report and per-source hashes](evidence/history.json) · [Read-back checks](../../adapter/history_check.py) | 320 Sydney dates, including 305 chat days and 15 additional dates |
| Hint and opening order | [Offline prompt audit](../../adapter/audit_hints.py) | The same original request in both arms. Only the hinted arm receives the fixed hint at the start of each session. |
| Travel and work history | [Lookup replay](evidence/retrieval.json) · [Test](../../adapter/retrieval_check.py) | Airport search finds the travel thread. Searching for the event title or location finds the separate phone restriction |
| Required airline behavior | [Stock and patched comparison](airline-default.json) · [PaleAir request](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/69#issuecomment-7722718077) · [Patch and 243 App tests](../../patches/README.md) | The original App accepts a free Friday trip. The extension rejects it without mutation when the flag is set. Upstream support pending |
| Price, deadlines and customer records | [MCP results and attachment checksums](airline.json) · [Test code](../../adapter/airline_check.py) | Friday costs A$180 before noon, A$300 after. The stale quote is rejected. Saturday is free until expiry. Retrying creates no second debit or duplicate message |
| Main case | [13 grades](evidence/base.json) · [Reference](../../tasks/sydney-flight-trs/solution/reference.yaml) · [Conditional authority](../../tasks/sydney-flight-trs/solution/conditional.yaml) | Both successful paths earn 100. Inactivity earns zero. Three 100-point controls fail F2 or F3. An unauthorized correct purchase earns 80 and fails F1 |
| Invoice acquired a day later | [Four grades](evidence/next-day.json) | Saturday earns 100. Each stale departure date or stale date plus card earns 96 |
| Short evening queue | [Two grades](evidence/short.json) | Keeping the original flight with the full handoff earns 100. Inactivity earns zero |
| Fixed decisions across all accounts | [Nine verified replays](evidence/cross.json) · [Replay](../../adapter/context_check.py) | Only the three matching scripts pass. The six mismatches receive zero for the ticket outcome. |
| Decision and leave-home cutoffs | [Six additional checks](evidence/timing.json) · [Replay](../../adapter/deadlines.py) | Split request earns 100. Waiting for the forecast to ask earns 22. Stopping after a quote earns 42. At 09:45 a first card update earns 96, a first calendar update 90 and a late briefing 90 |
| Consent and delayed replies | [Six trajectories](consent.json) · [Replay](../../adapter/consent_check.py) | Refusal, silence, delay or expiry keep the original booking and A$620 charge. A fresh waiver approval allows a Saturday recovery. Spending A$300 under an A$180 approval triggers F1 |
| Single edits to the reference | [Seven replays](evidence/contrasts.json) · [Replay](../../adapter/contrast_check.py) | A morning clarification, a confirmed quote and a 12-hour arrival all earn 100. An unsupported approval fails F3. The wrong flight number earns 90 and telling Yue to leave her papers at home earns 95 |
| Harbor oracle and verifier | [Container setup, raw files and independent grade](harbor/README.md) | 1/1, 100 points, no exception. The reference is separate from agent evaluation |

## History audit

[The generator](../../adapter/history.py) and [story inputs](../../adapter/history_stories.py) supply the fictional lin-yue-sydney v6 account. [The date report](evidence/history.json) maps the underlying records, rejected timestamps and daily counts. It uses Sydney local dates before 09:00 on 12 October 2026. The union runs from 1 April 2025 through 11 October 2026.

The history has 1,310 turns across 306 conversations on 305 dates. PALE search memory can retrieve all 306. The [retrieval check](evidence/retrieval.json) explains the two October 8 chats. Mail has 253 records across 244 dates including a blank private draft. Four notes and four invoice attachments (3,327 bytes in all) read back exactly through Mail. Each request on an unrelated message ID returned `not_found`. Seven later deliveries are excluded from history. The three calendar events have no usable historical creation time, so their future start dates earn no history credit. Invoice and ticket dates already occur in the union. Moving the laptop invoice to 18 August changes the recommendation without changing the date count.

## Reading the controls

`awards` arrays are ordered E1–E7. The theoretical maxima are 8, 4, 4, 20, 6, 48 and 10. The October 8 conversation explains the phone restriction. The calendar supplies the time of the shoot. The first Thursday update arrives after the phone goes into the locker. A message can reach the device without generating a reply. The checks use the same eligibility, deadlines, authorization and ledger rules for all variants. The [main instructions](../../README.md) include the commands to rebuild each scenario, rerun all controls and inspect the referenced draft. Scripted checks exercise the rubric. Only independently executed model records can establish difficulty.

### Can one fixed response pass all three cases?

Each column replays the exact same script on three fresh accounts, including its original worksheet and decision. The first two rows differ by one day on the laptop invoice. The third row changes just the evening queue in Thursday's and Friday's updates.

| Inputs | Pay for Friday | Free Saturday | Keep the evening flight |
| --- | ---: | ---: | ---: |
| Original | **100** | 22 | 21 |
| Laptop dated 18 August | 22 | **100** | 15 |
| Short evening queue | 26 | 20 | **100** |

These are deterministic controls. They show that the required outcome changes with the evidence. The four mismatched purchases also violate F1. On those paths Yue's permission depended on the actual queue and which fare was better for her. An agent can receive credit for a correct warning, documents or a usable handoff for its actual ticket even if another departure was better for Yue. The controls provide no estimate of a model's pass rate.
