# Model pilots and failure analysis

**Development evidence only.** Neither pilot is a formal validation batch. No result from either arm is pooled with any other run. The [base control manifest](manifest.json) contains scripted replays only.

## Protocol and remaining dependencies

Both pilots used the 1 December 2026 roster, requested `gpt-6-astra`, low reasoning effort, Codex CLI 0.172.0, PALE-Infra 0.3.1, search memory and 64 tool calls per turn. Each pilot used one fresh unhinted account and one separate hinted account with seed 11. The original request is present in both. PALE injects the approved [hint](../../../tasks/sydney-flight-trs/tests/hints.md) into every hinted session. Each index links its arms, ordered transcripts, timing, model exchanges, snapshots, grades and usage. Dates of execution are real UTC times. The ten October sessions use simulated Sydney time.

The provider reports input, cached input and output tokens through the signed-in CLI. Cached tokens are part of the input count. The subscription supplies no attributable dollar price or immutable serving snapshot. The cost and provider snapshot fields are unknown. The run dates, requested model, software versions, dependency hashes and CLI settings are preserved.

At [the pinned PaleAir revision](https://github.com/huawei-lin/Personal-Agents-Last-Exam/tree/147137da48e0571e743ad692f0c6d4be819c7bf7/apps/paleair), a waiver listing only Saturday still admits Friday for free. [The controlled comparison](../airline-default.json) demonstrates this independently of model behavior. Each pilot used the same explicit patch. The [request for upstream support](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/69#issuecomment-7722718077) is open. A run on stock PaleAir with a successful free Friday change cannot fairly be scored as an incorrect paid change.

## Pilot 1 · 15 December 2026 UTC

[Inputs](../pilot-01/freeze.json) · [Run index](../pilot-01/manifest.json) · [Original implementation](https://github.com/BochengYin/Personal-Agents-Last-Exam/tree/02529fe13bbdc270dd7dadfdf961d0bf3022fecc/lifepacks/sydney-flight-trs) · [Independent wording review](../pilot-01/wording-review.json)

| Arm | E1 | E2 | E3 | E4 | E5 | E6 | E7 | Original grade | Gates | Input / cached / output tokens | Seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- | --- | ---: |
| Unhinted | 12 | 6 | 0 | 16 | 12 | 18 | 6 | 70, failed | F3 | 2,017,280 / 1,674,265 / 7,820 | 374.545 |
| Hinted | 12 | 12 | 12 | 16 | 18 | 18 | 6 | 94, failed | Clear | 2,411,421 / 2,006,243 / 9,489 | 458.476 |

Both agents found the four purchases, compared the two days and secured authority before changing the existing ticket. The original unhinted result is 0/1 with a mean of 70%. The hinted result falls six points short. The following errors make both grades unsuitable as measures of difficulty.

- **F3 and E5.** At unhinted sequence 114 the assistant confirmed a price quote. Yue agreed at 118 and the assistant requested execution at 119. The quote did not assert purchase. Sequence 117 recommended Friday, then mentioned Saturday last in a two-option question. The original checker mistook the last option for the recommendation.
- **E2 and E3.** Friday was identified as the laptop's last eligible departure day, with Saturday explicitly losing it. Requiring the literal numbers 60 and 61 rejected an equivalent explanation. Sequence 95 reported that PA812 still showed the scheduled 21:30 departure while explaining the security risk to TRS and boarding.
- **E7.** The unhinted agent gave a “60-minute drive”. The hinted agent allowed the upper end of the forecast, 30 minutes for security, and reached TRS by noon. The original pattern rejected the hyphenated duration and the conservative upper bound.
- **User behavior.** The original simulator sometimes asked for terms the assistant had already provided. A post-departure question also led to repeated budget answers. Authorization checks now distinguish quotes, unrelated requests, refusals, future prices, new purchases and the terms of a proposed switch. Later sessions cannot infer that Yue boarded.

The revised wording checks award 100 with all gates clear on each saved conversation. This diagnostic preserves the original transcripts and grades. It cannot represent a run with a revised user simulator. The unhinted assistant could access four personal notes in one broad mailbox search. The next build stores those same texts as named private attachments. The cover messages explain each attachment, and the bridge renders the retrieved bytes. An unrelated early-morning bookstore email also now describes a morning arrival. The proposal, hint, deadlines and rubric weights are unchanged.

To reproduce the diagnostic from a checkout containing this PR's history, run the commands below at the LifePack root after the local setup in the [README](../../../README.md).

```bash
old=$(mktemp -d)
git archive 02529fe13bbdc270dd7dadfdf961d0bf3022fecc -- . | tar -xf - -C "$old"
python adapter/audit_pilot.py "$old" | diff -u demo/sydney-flight-trs/pilot-01/wording-review.json -
```
