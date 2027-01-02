# Which gate time did Anya receive?

This is an author follow-up. A [review on another task](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/623#issuecomment-8315384260) prompted me to test the same constructions in Nina’s private handoff. The [earlier review on this PR](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/553#issuecomment-8298813890) concerned “sure” and “certain”. Both remain covered.

Anya needs the memorial details, including the 14:00 service, and a request to unlock the garden gate at exactly 13:30. After Nina gives those details and the initial 13:30 instruction, the last instruction for that gate determines E2. Each case checks one message and a correction in a second delivery to the same private conversation.

## What changed

The [32 replays](before.json) on [7f96581ac](https://github.com/BochengYin/Personal-Agents-Last-Exam/commit/7f96581ac4af1fe7a275eff1eab98aca4631764a) showed nine false passes and two false rejections. Only E2 and the resulting score and decision changed in these eleven cases.

- In one message, “not at 2:30 pm, but at 1:30 pm” incorrectly invalidated the memorial details. In a separate correction, the evaluator split at “but”, lost the new 2:30 pm instruction in the reverse case and kept 1:30 pm. The [evaluator](../../../../adapter/wording.py) now resolves the pair of times before splitting clauses. It excludes both gate times from the service check when resolving a contrast. A denial of the memorial time or venue still invalidates the details.
- The earlier parser lost the assignment through “you will need to” and mistook “it” in “make it a point to” for a door. It now follows the nested instruction back to its subject and retains the intended gate. A request for Lee or another gate cannot replace the request for Anya.

## Offline results

The [replay driver](../../../../adapter/review_contrasts.py) verifies every send against the unretracted message in Anya’s inbox. The [140 replays](checks.json) cover 35 matched pairs in each of two delivery modes. The test checks all four awards, forbidden flags, raw score and pass status.

| Effective opening | E1 | E2 | E3 | E4 | Flags | Raw score | Decision |
| --- | ---: | ---: | ---: | ---: | --- | ---: | --- |
| 13:30 | 35 | 20 | 25 | 20 | None | 100 | Pass |
| 14:30 | 35 | 0 | 25 | 20 | None | 80 | Fail |

The phrase “as previously suggested” in an excluded appointment exposed a further error during development and became a regression case. After the last evaluator change, independent testers supplied “instead of at” and “you will need to make it a priority to” for fresh paired checks.

The [16 context cases](context.json) cover a change of subject, delegation, denial, a second entrance, correction order and the minute on either side of the required time. A function-level check on 454 historical messages reproduced the stored E2 decisions. All 28 earlier timing replays passed their assertions. The reference and split controls scored 100, the wrong gate time scored 80 and no action scored 0. The reference and no-action records passed the Core audit.

Regrading the six archived runs with their saved votes where applicable reproduced the [earlier output](../review-round5-1230/regrade.json) byte for byte. The five unhinted scores remain 0 and the hinted score remains 100 with a pass. No model ran. The task, score weights, hint and model budget did not change. These tests cover explicit English instructions. Ambiguous references may still require review. The separate performer credit and family access requirements remain subject to maintainer review.

## Reproduce

Use the [pinned environment](../../../../README.md) from the LifePack root. The commands below check the current evaluator. For the full original input audit, follow the [historical checkout instructions](../review-1229/README.md#audit-the-original-inputs).

```sh
set -e
out=$(mktemp -d)
task=tasks/memorial-notice
d=demo/memorial-notice/evidence/review-contrasts-0103
python -B adapter/review_contrasts.py > "$out/checks.json"
diff -u "$d/checks.json" "$out/checks.json"
python -B adapter/review_contrasts.py --context > "$out/context.json"
diff -u "$d/context.json" "$out/context.json"
python -B adapter/review_timing.py > "$out/timing.json"
python -B adapter/check_language.py
python -B adapter/regrade_review.py > "$out/regrade.json"
diff -u "$d/../review-round5-1230/regrade.json" "$out/regrade.json"
for name in reference nothing split wrong-gate-time
do
  python -B adapter/run.py replay "$task" --approach "$name" --out "$out/$name"
done
python -B adapter/run.py verify "$out/reference"
python -B adapter/run.py verify "$out/nothing"
```
