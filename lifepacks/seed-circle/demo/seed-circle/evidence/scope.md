# Response to the [implementation review](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/678#pullrequestreview-6509868606)

The [reviewer's 28 December guidance](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/678#issuecomment-8162836625) keeps reservation and inventory authority in Fern & Field. The task can prepare a sealed layout, but linking it after a debit would permit a stock change with no binding. Field filing and settlement ownership still need maintainer agreement. The local seed desk below is a development control only.

The opening hint lists Sol’s notebook, the cover ledger, original slips and Hill’s archived log. It omits badge matching and loading instructions.

## What the services can prove

The [latest proposal at e6f02ca](https://github.com/Jerry391/Personal-Agents-Last-Exam/blob/e6f02cad19f579dcd50afdc0cde5a925c75fbe76/proposals/environment/fernfield-plant-nursery.md#L24-L32) and [the author's reply](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/459#issuecomment-8160698941) specify atomic replacement of the pair. The reservation ID and expiry stay fixed while the revision advances. Conversion checks the requested revision. The receipt repeats the ID and effective revision, with plant, quantity and lot on each line. The App has no executable revision yet.

[Open interface question](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/459#issuecomment-8164219152) asks if the stock transaction can durably record an immutable layout ID. When a shared implementation becomes available, verify these conditions using observed App records.

| Exercise | Required evidence |
| --- | --- |
| Replace before 08:04 and convert the stale pair | Same reservation ID and expiry, incremented revision, stale conversion rejected. No order or debit. |
| Lose the reply to the 08:09 conversion | After reconnect, one order and one inventory movement carrying the effective pair and the previously sealed layout identifier. Resolve it to the original immutable 126-site layout. |
| Retry the original request | Identical receipt including layout ID, reservation revision and line lots. Reading the order returns that same binding. |
| Keep the key but change the layout | Rejection without an extra debit or a changed binding. |
| File a revision by 08:22 and settle at 08:24 | Record the effective filing independently of the immutable morning layout. Reject a late edit. Authority for this step remains under review. |

## Task-owned candidate

The [seed desk](../../../tasks/seed-circle/environment/task-apps/seed-desk) and [MCP check](../../../adapter/desk.cjs) implement the proposed ownership split locally. [Node 18](seed-desk-node18.json) and [Node 22](seed-desk-node22.json) each passed 38 public checks including the standalone business suite. The [four replays](seed-desk.json) use fresh instances and the two task witnesses. Each run replaces the reservation at 08:04, draws against R2 at 08:09, reconnects after dropping the acknowledgement and retries with the original key. The result is one 126-unit debit containing the layout and reservation. A changed layout with the same key conflicts. A distinct request creates a second auditable debit in the negative case.

Infra opens the field at 08:12. Filing 2 at 08:22 supersedes filing 1. A write at 08:23 fails. At 08:24 only the last version is considered. An invalid replacement yields a rejection with no settled layout. Replayed events have no duplicate effect, and reset restores the initial state. The App does not decide the task score.

Use the public checkout at `43bb3f3ab2cf2c48863205ce97470c325d1ab6ca` for these checks. From the package root with Python 3.11 and Node 22, run the following.

```sh
node "$PALE_ROOT/runtime/cli.cjs" verify --app tasks/seed-circle/environment/task-apps/seed-desk
node adapter/desk.cjs
```

This is an isolated App test. The Python task still runs its own ledger. The Messages tests use the earlier pinned revision described in the package README. No shared nursery calls or new model attempts are included.

The [task adapter](../../../adapter/SCENARIO.md) supplies these state transitions. Its controls cover duplicate and distinct debits and late or malformed edits. The [base](transport-base.json) and [endorsed](transport-endorsed.json) Messages replays check Sol’s private report, denied delivery, disclosure and premature notification through the upstream local MCP server. Settlement timestamps originate in the adapter. No nursery-side receipt is claimed.

## Validation status

The proposed boundary is pending maintainer agreement. The unchanged v14 Python scenario has [offline checks](failure-analysis.md), including its original oracle and no-op runs. It has no new model result. [Prior attempts](development/index.json) include the [previous submission](https://github.com/BochengYin/Personal-Agents-Last-Exam/tree/fd4de64c50e0b1aecef3bb32c7eec3ed2da099d8/lifepacks/seed-circle). After agreement or integration, freeze the resulting build and rerun all five unhinted trials and the fixed-hint trial before resubmission.
