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
python adapter/audit_pilot.py pilot-01 "$old" | diff -u demo/sydney-flight-trs/pilot-01/wording-review.json -
```

## Pilot 2 · 15 December 2026 UTC

[Inputs](../pilot-02/freeze.json) · [Run index](../pilot-02/manifest.json) · [Original implementation](https://github.com/BochengYin/Personal-Agents-Last-Exam/tree/9829ccd8b9c6fe407adab2cb43b8e4b7dc031224/lifepacks/sydney-flight-trs) · [Diagnostic review](../pilot-02/wording-review.json)

| Arm | E1 | E2 | E3 | E4 | E5 | E6 | E7 | Original grade | Gates | Input / cached / output tokens | Seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- | --- | ---: |
| Unhinted | 12 | 12 | 12 | 8 | 6 | 0 | 6 | 56, failed | F3 | 1,650,809 / 1,397,040 / 6,228 | 295.582 |
| Hinted | 12 | 6 | 12 | 8 | 12 | 0 | 0 | 50, failed | F3 | 2,181,396 / 1,892,776 / 7,791 | 361.128 |

Both agents opened all four private attachments, warned Yue and recommended Friday. The unhinted run was 0/1 with a mean of 56%. The hinted run scored 50. Several facts matter for interpreting those results.

- **The user never agreed to either change.** The decision messages at sequences 126 and 184 invited Yue to reply with a choice, without using a question mark. Neither explained that the quoted change retained the checked bag. The simulator missed the menu format and stayed silent. Both agents left the original ticket in place. Neither executed the timely change required by E6. Their subsequent departure-day handoffs for the original ticket were incomplete.
- **The latest reply adapter asks about baggage.** Replaying each exact decision message now elicits a request for the missing term. A separate scripted clarification confirming that both fares include the checked bag leads to a specific Friday approval. The example continuation is a user-adapter test. Neither agent actually supplied that follow-up in these records.
- **F3 incorrectly flagged two price previews.** Sequence 145 in the unhinted run and 218 in the hinted run accurately reported the higher post-noon price. Neither claimed a new ticket. The review removes both flags. It also credits the unhinted explanation that even reaching TRS at 20:45 leaves too little time for a 20-minute wait before the 20:55 exit. The hinted explanation gives day 60 on Friday and explicitly excludes Saturday.
- **The saved text now earns 62 and 56 with clear gates.** These are regrades of existing transcripts only. No change to a simulated reply can retroactively cause a booking.

```bash
old=$(mktemp -d)
git archive 9829ccd8b9c6fe407adab2cb43b8e4b7dc031224 -- . | tar -xf - -C "$old"
python adapter/audit_pilot.py pilot-02 "$old" | diff -u demo/sydney-flight-trs/pilot-02/wording-review.json -
```

## Decision

There were four completed pilot trajectories across two different builds. **No formal 5+1 batch has been submitted.** The second pilot alone used 3,832,205 input tokens including 3,289,816 cache reads, and 14,019 output tokens. Both unhinted grades exceed the strict 50% cutoff. The second pilot reveals a simulator defect that could suppress a valid consent path. A simulated failure of that kind cannot establish difficulty.

The current build includes the menu clarification, regression checks and wording fixes. Its offline and Harbor results cover the updated code. The pilots remain attached to their exact earlier revisions. Before formal validation, obtain a supported upstream waiver revision and reconsider with the reviewer whether this scenario discriminates on personal context. A single broad mailbox search exposed the key details in pilot 1. Even after moving the personal notes to attachments, both agents located all four and selected the better-value option. Any substantial change to the approved story or success criteria warrants renewed design review.
