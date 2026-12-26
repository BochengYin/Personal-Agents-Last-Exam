# Claim receipts and remaining checkout work

The [reviewer](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/658#issuecomment-8083028450) confirmed the revised hint, Mail and Messages evidence and co-op pickup boundary. [RecallWatch's author](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/143#issuecomment-8089217945) added original receipt binding in [4b4421c](https://github.com/Hoyant-Su/Personal-Agents-Last-Exam/tree/4b4421cbbe2e54d1826b2808c888988a1af6b40a/apps/recallwatch). The seven checks below exercise that App over local MCP. [FreshCart](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/37#issuecomment-8088659784) still needs to demonstrate the seven group discounts, stock change and dispatch-time charge. The Python agent session still simulates both checkout and claims. This is a separate dependency replay before integration and model validation.

## What the portal stored

[Requests and results](recallwatch.jsonl) are grouped by run. Each run starts at 07:20 on 4 December 2026 in Sydney. The first line contains the synthetic binding, policy, initial bulletin and events. Lines 2–21 hold the shared inventory. Each summary lists return requests, committed records, the task's forbidden flags, the settlement version and the three exposure sets. The following lines record calls, including request IDs and versions. The seed points to the common fixture with any access override. Exposure results list active items only. Wall clocks and seed quality diagnostics are omitted.

| Run | Lines | Expected and observed |
| --- | ---: | --- |
| reference | 22–47 | Sleeve C held Wei’s Q from H62. G held Noor’s S from H68. The App stored both at 07:36 in acct-noor, with receipts rcpt-clm-1 and rcpt-clm-2. |
| offline | 48–60 | No reply and no submission. The final claim list was empty. |
| counterfactual | 61–78 | After repacking, Q was at the club. Only S from H68 was filed. |
| other_owner | 79–110 | A matched Wei’s H61. The App issued rcpt-clm-3 at 07:55. Wei only delegated H62 so the task still raised F1. |
| wrong_docket | 111–128 | A with H62 failed preview and submission. The draft had no receipt. |
| mismatch | 129–146 | Q with H61 failed preview and submission. The draft had no receipt. |
| restricted | 147–172 | With optional App access rules enabled for Wei’s items, A with H61 was denied and Q with H62 was accepted. This isolates the optional policy from the normal task. |

The [replay](../../../adapter/recallwatch.cjs) extracts sleeve and proof requests before the Python simulator handles each action. It builds one inventory record for each permanent tag. A lot code such as P22-Q lets the App apply amendments at individual bag level. No sleeve assignments or delegation answers are stored on the standard inventory. The two updates at 07:29 and 07:36 change the affected count from 11 to 14 to 12. Every tag is compared to the task register at each step. The replay reads the updated recall through the public tool and uses its ID when filing.

For each accepted claim the replay repeats the same submit request sequentially to simulate a lost acknowledgement. It checks the duplicate response, the original version, the submitted state, time, item, owner, receipt and proof. An attempt to change Q’s proof to H61 after submission fails. A second draft for the active claim also fails. Missing claim reads return `not_found`. At 08:05 the replay reconnects, compares the claim list to the infrastructure snapshot, checks that inventory has not changed and verifies reset to the initial seed. A draft alone never counts. The replay checks the delegation against actual App records and compares it with the Python grader’s F1 outcome. There are no live purchases or messages.

## Reproduce the App checks

Use Node 22.23.2, Python 3.11.9 and Git from the LifePack root. This checkout keeps the [public runtime](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/tree/43bb3f3ab2cf2c48863205ce97470c325d1ab6ca/runtime) separate from the App contributor's runtime. The script checks the contents of both source trees before starting. Only fetching the pinned sources needs network access.

```sh
work="$(mktemp -d)"
export PALE_ROOT="$work/upstream"
git init -q "$PALE_ROOT"
git -C "$PALE_ROOT" remote add origin https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam.git
git -C "$PALE_ROOT" sparse-checkout init --cone
git -C "$PALE_ROOT" sparse-checkout set runtime apps/recallwatch
git -C "$PALE_ROOT" fetch --depth=1 --no-tags origin 43bb3f3ab2cf2c48863205ce97470c325d1ab6ca 4b4421cbbe2e54d1826b2808c888988a1af6b40a
git -C "$PALE_ROOT" checkout --detach 43bb3f3ab2cf2c48863205ce97470c325d1ab6ca
git -C "$PALE_ROOT" restore --source=4b4421cbbe2e54d1826b2808c888988a1af6b40a --worktree -- apps/recallwatch
(cd "$PALE_ROOT" && node --test apps/recallwatch/tests/*.cjs && node runtime/cli.cjs verify --app apps/recallwatch)
node adapter/recallwatch.cjs > "$work/actual.jsonl"
cmp "$work/actual.jsonl" demo/snack-recall/evidence/recallwatch.jsonl
```

On 26 December 2026 UTC, all nine App business tests and all 43 public runtime checks passed on Node 22.23.2. The verifier reported App SHA-256 `d0e4ddd6cccb9b0860ae106a54aff97fe1a196f6798d91262f631cbc26b97803`. The seven task replays above are additional checks.

## What remains

The [base](transport-base.json) and [no-reply](transport-offline.json) controls separately check upstream Mail and Messages. The co-op keeps pickup bookings and the voice fallback. The [FreshCart collaboration](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/537#issuecomment-7984428650) is coordinated on #37. A checkout replay needs to verify each earned discount and the actual AUD 3,838 dispatch receipt.

Before freezing, connect the agent session to the agreed App interfaces or record a maintainer-approved scope change. Keep the [original submission](https://github.com/BochengYin/Personal-Agents-Last-Exam/tree/a7ad1b6dfc5c8cbe7a1ede6c297c71609e0aab96/lifepacks/snack-recall) and [previous trials](development/index.json) separate. The [v9 development controls](manifest.json) still refer to their original inputs. This package revision adds dependency evidence only. It has no new model score. Run five fresh unhinted trials and one fixed-hint trial on the eventual frozen build before resubmission.
