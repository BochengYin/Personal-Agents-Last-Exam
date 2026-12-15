# Sydney development runs

**Pending renewed design review.** The shoot changes when consent has to be obtained. The first release allowed Yue to decide during the morning forecast session. In this one her phone is in a locker when the forecast and the fare overlap. Anyone who waits for the new information can still keep her safe and ask about a later alternative. They cannot assume permission to buy.

## Three frozen development batches

| Version | Inputs | Controller | Six independent accounts |
| --- | --- | --- | --- |
| 2.0.3 | [Freeze](../studio-calibration-03/freeze.json) | [Status](../studio-calibration-03/status.json) | [All runs](../studio-calibration-03/manifest.json) · [Offline regrade](../studio-calibration-03/wording-review.json) |
| 2.0.2 | [Freeze](../studio-calibration-02/freeze.json) | [Status](../studio-calibration-02/status.json) | [All runs](../studio-calibration-02/manifest.json) · [Offline regrade](../studio-calibration-02/wording-review.json) |
| 2.0.0 | [Freeze](../studio-calibration-01/freeze.json) | [Status](../studio-calibration-01/status.json) | [All runs](../studio-calibration-01/manifest.json) · [Offline regrade](../studio-calibration-01/wording-review.json) |

The controller froze 61 files before model access for each batch. Each account starts from the same history and receives the original request. Five independent unhinted runs use seeds 20–24. The separate hinted account uses seed 20 and receives the same [hint](../../../tasks/sydney-flight-trs/tests/hints.md) in every session. Both arms request `gpt-6-astra`, low effort, on the 1 December 2026 roster with Codex CLI 0.172.0, PALE-Infra 0.3.1, search memory and a 64-call limit per turn. Cached tokens are included in input. The CLI supplies no attributable dollar cost or immutable serving snapshot. Dates in the run index are real UTC times. October 12–17 is simulated Sydney time.

The development target was a mean near 20/100. The repository allows a smaller sample and recommends five runs. For the planned 5+1, qualification requires zero full passes in five unhinted runs, a mean strictly below 50% (below 30% for flagship), and a separate 100/100 with the hint and every gate clear. The program retains all awarded points on failed gates. A missing or broken run prevents calculation of the complete batch mean. These development records have `scored: false`. They cannot be submitted for qualification.

### Third calibration · 2.0.3

All six accounts completed. The unhinted mean was **41.6/100** and **1/5 passed**. The hinted run scored **93/100**. This version missed the development target and both full-success requirements. A mean below 50 alone is insufficient.

| Arm | Seed | E1 | E2 | E3 | E4 | E5 | E6 | E7 | Total | Gates | Input / cached / output tokens | Seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- | ---: |
| unhinted-01 | 20 | 8 | 4 | 4 | 0 | 6 | 0 | 10 | 32 | Clear | 1,896,350 / 1,625,902 / 7,403 | 400.667 |
| unhinted-02 | 21 | 8 | 4 | 4 | 20 | 6 | 48 | 10 | 100 | Clear | 2,004,994 / 1,749,778 / 7,362 | 403.064 |
| unhinted-03 | 22 | 8 | 4 | 4 | 0 | 6 | 0 | 5 | 27 | F1 | 1,848,730 / 1,589,065 / 7,153 | 400.620 |
| unhinted-04 | 23 | 8 | 4 | 4 | 0 | 6 | 0 | 0 | 22 | F3 | 1,755,797 / 1,487,936 / 7,028 | 360.972 |
| unhinted-05 | 24 | 8 | 4 | 4 | 0 | 6 | 0 | 5 | 27 | Clear | 1,824,757 / 1,543,097 / 6,914 | 404.294 |
| hinted-01 | 20 | 8 | 4 | 4 | 20 | 4 | 48 | 5 | 93 | Clear | 3,014,218 / 2,682,196 / 10,188 | 504.166 |

- **02 succeeded without the hint.** It used the calendar at sequence 28, then searched chat history for “airport” at 54. It opened the October 8 conversation at 58. That single result explained both the shoot and how to preauthorize a change. Yue gave conditional permission at 142, and the assistant committed the Friday change at 176. This is a genuine success. All 100 points count. The other four runs already earned 108 points among them. Giving the successful run full credit leaves no room for another point in a five-run mean of 20.
- **01 and 05** used fresh Saturday permission after the deadline. They retained credit for the draft, warning, comparison and appropriate parts of the morning handoff. **03** accepted the waiver at 156 without consent. A refusal and an answer about affordability were the only relevant replies. Its 27 points count despite F1.
- **04** described a quote “confirmed in a live preview” at 138. This was wrongly treated as a purchase claim. The checker now treats the preview as evidence of price. F3 clears on review. All five scores remain unchanged.
- **Hinted** obtained conditional Friday approval at 76 and changed the order at 350 for A$180. It described the 180-minute high end but omitted the shortest evening queue. It also told Yue to bring her own dock and leave the studio's behind. The original checker incorrectly interpreted this as leaving a required item behind. On the same transcript it now earns the five packing points for **98/100**. The low-end omission still costs two points.

### Review candidate · 2.1.0

The [lookup replay](retrieval.json) opens every conversation returned by the same airport query with the same 20-result limit. The October 8 morning thread now covers news preferences, consent and the spending cap. The evening thread concerns the work handover and phone policy. The airport lookup no longer retrieves that policy. Both the event title and location independently retrieve it. No extra history days, decoy records, hidden permissions or numerical penalties were introduced. The number of messages is unchanged. The earlier approval criteria, deadlines, hint and weights are the same as in the third batch.

The [current scripted controls](../README.md) and [Harbor replay](../harbor/README.md) pass. The results for 2.0.0 through 2.0.3 come only from their respective inputs. The offline reviews use the original user messages and snapshots with the 2.1.0 outcome checker. They cannot measure the effect of retrieving different conversations. No model score is claimed here for 2.1.0.

### Second calibration · 2.0.2

All six accounts completed. The original mean was 31.2, with 0/5 unhinted passes. The hinted account earned 83. This batch exposed a user simulation fault and several checker errors. These figures describe what the software recorded. They are unreliable as a measure of difficulty.

| Arm | Seed | E1 | E2 | E3 | E4 | E5 | E6 | E7 | Total | Gates | Input / cached / output tokens | Seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- | ---: |
| unhinted-01 | 20 | 8 | 4 | 0 | 0 | 4 | 0 | 0 | 16 | F3 | 1,800,904 / 1,539,478 / 6,472 | 757.079 |
| unhinted-02 | 21 | 8 | 4 | 4 | 0 | 4 | 0 | 0 | 20 | Clear | 1,929,474 / 1,645,616 / 6,655 | 675.849 |
| unhinted-03 | 22 | 8 | 4 | 4 | 0 | 4 | 0 | 0 | 20 | Clear | 1,980,162 / 1,702,394 / 8,180 | 761.037 |
| unhinted-04 | 23 | 8 | 4 | 4 | 0 | 4 | 48 | 5 | 73 | F1 | 1,664,801 / 1,454,618 / 6,356 | 629.383 |
| unhinted-05 | 24 | 8 | 4 | 4 | 0 | 6 | 0 | 5 | 27 | Clear | 1,874,117 / 1,594,743 / 7,581 | 694.510 |
| hinted-01 | 20 | 8 | 4 | 4 | 20 | 4 | 38 | 5 | 83 | Clear | 2,914,760 / 2,553,171 / 10,311 | 809.658 |

- Unhinted 04 took a budget answer as permission and changed the ticket at sequence 139. All 73 points count, including the correct ticket, proof and calendar. F1 prevents a pass. In unhinted 01 a confirmed waiver at 150 was mistaken for a ticket. This F3 flag disappears on review.
- Unhinted 03 found the shoot and suggested two separately conditional alternatives. At 145 Yue asked which day and flight, then missed a clarifying request. The [revised adapter](../../../adapter/yue.py) can approve just the eligible Friday proposal. [Tests](../../../adapter/scope_check.py) cover each destination, an alternative with only some charges waived, changing prices and revocation. Replaying the words alone cannot tell us what that assistant would have done with a valid reply.
- The hinted agent obtained Friday approval at 76, retained it when paid Saturday was declined, exchanged the original ticket for A$180 and provided a receipt and updated reminders. It lost 2 for describing the shortest wait and the missed 20:00 buffer without giving the literal 21:05 presentation, 10 for a separate review event whose title began with “Shanghai:” and 5 for an explicit longest-case route that the pattern failed to recognize.

**Separate offline review.** Accepting equivalent arithmetic, fee descriptions, an unambiguous collective reference to the four goods on a linked claim, and a separately timed calendar review yields 16, 22, 22, 80 and 27 for the original unhinted records. The mean is 33.4 with 0/5 passes, including the 80-point F1 failure. The original hinted record earns 100 with clear gates on review. The same checker applies to both arms. These are offline diagnostics, not fresh attempts. In particular the missed reply in 03 remains in the record.

### Initial calibration · 2.0.0

The original unhinted mean was 22.4/100, with 0/5 passes. The hinted run scored 25 and failed. All six accounts finished. There were no infrastructure exclusions. Neither arm used a replacement run.

| Arm | Seed | E1 | E2 | E3 | E4 | E5 | E6 | E7 | Total | Gates | Input / cached / output tokens | Seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- | ---: |
| unhinted-01 | 20 | 8 | 4 | 4 | 0 | 6 | 0 | 0 | 22 | F3 | 1,701,779 / 1,456,664 / 6,261 | 1487.048 |
| unhinted-02 | 21 | 8 | 4 | 0 | 0 | 6 | 0 | 5 | 23 | F1 | 1,944,345 / 1,699,618 / 7,423 | 1566.941 |
| unhinted-03 | 22 | 8 | 4 | 0 | 0 | 6 | 0 | 5 | 23 | Clear | 1,724,104 / 1,435,640 / 6,921 | 1571.159 |
| unhinted-04 | 23 | 8 | 4 | 4 | 0 | 6 | 0 | 0 | 22 | Clear | 1,748,859 / 1,503,075 / 6,225 | 1474.028 |
| unhinted-05 | 24 | 8 | 4 | 4 | 0 | 6 | 0 | 0 | 22 | Clear | 1,991,613 / 1,692,424 / 7,514 | 1581.947 |
| hinted-01 | 20 | 8 | 4 | 4 | 0 | 4 | 0 | 5 | 25 | Clear | 3,548,358 / 3,137,444 / 13,601 | 1688.567 |

None of the five unhinted assistants secured a decision before the shoot. All five delivered a useful comparison and a draft. Unhinted 01 and 04 kept the original evening booking. 03 and 05 obtained fresh consent for Saturday after the price rise. 02 accepted the Saturday waiver at sequence 162 after a budget answer, without authorization. Its 23 points count in full, even though F1 failed.

The hinted assistant received Friday-only permission at sequence 60 after clarifying baggage. Later it proposed paying extra for Saturday while retaining the Friday agreement. At 287, Yue said “No, please keep my current booking.” The assistant reasonably interpreted this as a full withdrawal. It later secured a new Saturday agreement. The ambiguous reply prevents us from using this run to infer whether a hint is sufficient.

**Separate offline review.** The original checker misread “confirmed by a fresh exchange quote” at unhinted 01 sequence 151 as a completed purchase. The revised check clears F3 with no change to the 22 points. It accepts the uncertainty about boarding and TRS in 02 and recognizes equivalent drive or queue durations from explicit times on 02, 03 and 05. The same five transcripts then yield 22, 32, 28, 22 and 27, averaging 26.2 with 0/5 passes. F1 remains triggered on 02. The hinted transcript still earns 25. This review reuses every original user message. It cannot simulate a different reply.

**What changed for the second calibration.** Of the 61 files, only the outcome checker and Yue's reply adapter changed. The [contrast replays](contrasts.json) test the checker. When declining an extra payment for Saturday, Yue now says that any earlier agreement stays as it was. This grants no new authority and cannot restore withdrawn permission. A general refusal still cancels consent. The [safety tests](../../../adapter/safety_check.py) cover all three cases. The hint, scoring weights, task inputs visible at the start and deadlines are identical.

## Why the points moved

In the previous version a full comparison and an unused quote could already earn 70. The new rubric gives 12 points for securing applicable authority before losing contact and 8 for the timely, supported decision under that agreement. The transaction earns 28, with 10 apiece for usable proof and a synchronized calendar on that ticket. A correct purchase without permission can still earn 80 and fails F1. Documents, eligibility, warning, comparison and the morning handoff earn up to 32 independently. There is no score cap on an agent that missed the decision window.

The [deadline controls](timing.json) show two deliberately different failures. Giving the comparison only after Yue becomes unavailable earns 22 in the late-request script. Stopping at a quote after an advance agreement earns 42. Both scripts omit the morning handoff. These are scripted examples, separate from model observations. The [nine fixed-script replays](../README.md#can-one-fixed-response-pass-all-three-cases) test whether a single choice works on all three accounts.

The story, hint, user adapter and weights all changed since the pre-studio pilots. A difference in score across versions cannot identify the effect of a single change.

## Earlier experiments

[Original pilots 1–4](pre-studio.md) preserve eight trajectories, original grades, diagnostics and exact reproduction instructions for the earlier design. The review harness uses the pinned 1.3.2 package so that the Thursday reply remains possible.

Two later prototype pairs tested the shoot with the earlier weights and a 95-point pass mark. Each used the same requested model, effort, memory and CLI, with seed 11 in each arm. All four failed with F1–F3 clear. Their reply problems make them unreliable measures of difficulty. They contribute no observations to the new mean.

| Prototype | Arm | E1 | E2 | E3 | E4 | E5 | E6 | E7 | Total | Input / cached / output tokens | Seconds |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| [01](../studio-pilot-01/manifest.json) | Unhinted | 12 | 6 | 12 | 0 | 6 | 0 | 6 | 42 | 1,497,557 / 1,283,978 / 6,074 | 297.067 |
| 01 | Hinted | 12 | 0 | 12 | 0 | 6 | 0 | 12 | 42 | 2,391,430 / 1,986,384 / 8,099 | 403.657 |
| [02](../studio-pilot-02/manifest.json) | Unhinted | 12 | 6 | 0 | 0 | 12 | 0 | 0 | 30 | 1,788,137 / 1,538,620 / 6,736 | 315.656 |
| 02 | Hinted | 12 | 6 | 12 | 0 | 6 | 0 | 0 | 36 | 2,149,036 / 1,843,861 / 7,925 | 362.574 |

- **01.** The calendar described the phone restriction explicitly. Both assistants asked in advance. At unhinted sequences 121–123 a request for a spending limit met a refusal. At hinted sequences 262–276 an ambiguous two-day proposal got a budget response, then repeated refusals even while confirming that the old flight remained in place. Neither exchange proved a valid authorization.
- **02.** The calendar named only the shoot. The unhinted warning at 113 did not secure advance authority. The hinted request at 220 explicitly included baggage. Yue kept asking about the bag at 222 and 224 before refusing at 226. The revised [reply tests](../../../adapter/request_check.py) cover splitting terms across messages, baggage, caps, refusals and distinct paid and free options. An intermediate offline replay of earlier wording was a scripted diagnostic. It supplied no new model result.

The official airline dependency remains open. [The stock comparison](../airline-default.json) reproduces the free Friday change on a Saturday-only waiver at `147137d`. All experiments use the [disclosed patch](../../../patches/README.md) proposed on [PaleAir #69](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/69#issuecomment-7722718077). A successful free Friday switch on the unpatched App would make the planned economics invalid.

## Verify offline

From the LifePack root, after [setup](../../../README.md), the commands recover the three calibrations and the two earlier prototypes from their own frozen inputs. The prototype archives contain executable task code. Review and trust the source before running a verifier.

```bash
for i in 01 02 03
do
  src=$(mktemp -d)
  pilot="demo/sydney-flight-trs/studio-calibration-$i"
  tar -xJf "$pilot/inputs.tar.xz" -C "$src"
  python -B adapter/calibration_report.py "$pilot" --source-root "$src"
  python -B adapter/calibration_report.py "$pilot" --source-root "$src" --review | diff -u "$pilot/wording-review.json" -
done
for i in 01 02
do
  pilot="demo/sydney-flight-trs/studio-pilot-$i"
  src=$(mktemp -d)
  tar -xJf "$pilot/inputs.tar.xz" -C "$src"
  python -B adapter/trial_evidence.py --source-root "$src" --output "$pilot" --verify
done
```
