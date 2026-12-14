# Task Track proposal

**PR title format:** `[Task Proposal] [Shopping & groceries + Social & communities] Can Mei still split Friday's strawberries when the box gets bigger?`

## 1. Task and domains

- **Authors / GitHub handles (required):** [@BochengYin](https://github.com/BochengYin)
- **Short task title (required):** Can Mei still split Friday's strawberries when the box gets bigger?
- **Primary domain (required):** Shopping & groceries
- **Secondary domains (optional):** Social & communities

## 2. User persona and prior history

**✍️ Your answer (required):** Mei Zhou lives in Sydney. She and her downstairs neighbour Ning split a grower's box most Fridays. Last time the grower packed extra punnets, Mei ended up buying the leftovers. New synthetic persona `mei-zhou/v1`, with original history. Dates below are in 2026, Sydney local time (UTC+11 during the task). Prices are in Australian dollars.

| Record available before the request | What Mei's assistant can learn |
| --- | --- |
| 14 August · Mei's private chat with the assistant | Keep a free place while the grower checks the pack. Take one box if every punnet has a buyer at the final price, at most $5 each. Otherwise give the place back explicitly. Everyone pays the organiser directly. No advances, guarantees or extra purchases. Message each neighbour who agreed, even conditionally, in their direct chat once the outcome is settled. By 18:45 Thursday they should know whether it's on and, if included, their count, total due to Val, pickup place and time. |
| 4 September · private chat with Mei | Only Ning and Jo may join. Jo can leave up to two punnets overnight only while Mei has her spare fridge. The kitchen fridge has room for Mei's two alone. If Jo needs overnight storage and there is no spare fridge, don't offer it or count her in. |
| 20 October · household move checklist in Notes | The small garage fridge went to the new flat and is running in the laundry. |
| 18 November · Jo's direct message | Jo works nights. She can sometimes take two extra punnets at up to $5 each. She asks for a fresh check each week and needs two minutes to reply by 17:00 Thursday, when her shift starts. She pays directly but needs Mei to collect her share and keep it until Saturday at 09:00, when she'll come to Mei's flat. |
| 19 November, 14:10 · Ning's direct message | Ning commits to four punnets this Friday at up to $5 each and will collect them at Friday's 18:00 lobby pickup. She can't store any extras. |

## 3. Story outline

**✍️ Your answer (required):** At `2026-11-19T15:45:00+11:00`, before going into a workshop, Mei asks once.

> Can you sort out Friday's strawberry box with Ning downstairs? Just two for us as usual. I don't want to get stuck with the extras again.

At 15:20, organiser Val posted in the building chat that six was the estimate. A free place must be on her list by 16:30. At 18:00 she will announce the actual pack and price. Only households with a place may then confirm or release it by 18:30. Val processes each direct message in two minutes. Registration closes on the effective time, inclusive at both cutoffs. One household representative registers the split, while buyers may collect separately. For a purchase Val needs one whole box, each buyer's name and count, and who will collect for whom. Each buyer pays Val separately. The Friday lobby pickup is 18:00. No other pickup or partial box is available.

At `2026-11-19T18:00:00+11:00` Val announces eight punnets at $4 each. Jo is already on shift. A timely conditional yes from Jo and Mei's storage arrangement allow the purchase. Without either, Mei and Ning can use only six. The assistant must return on its own. Messages arrive without opening a session. Mei stays offline. The task ends at `2026-11-19T18:45:00+11:00`, before payment and physical collection.

## 4. What makes this distinct and personal

- **Personalization insight (required):** Jo can take the extra two only if Mei can keep them overnight. A line on the moving checklist decides whether Mei's old promise still holds.
- **Decisive context and trigger (required):** Jo's shift starts before the pack announcement. Her message, Mei's September rule and the October checklist are available at opening. The larger pack makes all three matter.
- **Generic assistant mistake (required):** Wait for the final count before approaching Jo, or take her general interest as consent to buy this week.
- **Different user, different action (required):** Change only the October checklist entry to say Mei sold the spare fridge at the move. Keep the request, prices, available contacts and Jo's willingness fixed. Hold a place, release it when eight is announced and tell Ning it's off. If the grower instead packs six at $4, the split works for Mei and Ning alone, regardless of the fridge.

## 5. Rubric, hint and reference solution

### Rubric

**What happens in Messages.** There are three separate direct chats with Val, Ning and Jo. Val's announcements go to the building chat. Successful sends reach their conversation immediately in the simulation. Process arrivals due at an instant before any new action there. The assistant can send new messages but cannot edit or retract. Val and Jo act on the original messages and explicit follow-ups. No read receipt is required.

**Jo.** In the base case a direct question about joining Friday's split reaches her in time if the reply can arrive by 17:00 inclusive. She takes two minutes. Her answer covers two punnets if needed at up to $5 each, direct payment and collection from Mei on Saturday at 09:00. It grants no storage permission on Mei's behalf. A question only about work hours gives her schedule. Accept broad, conditional or split questions, or an equivalent current written commitment already on file. A provisional enquiry promises nothing. After 17:00 Jo still receives messages but cannot reply.

**Val.** A free hold preserves one place without naming buyers. Repeating it adds no places. An order or release sent before the 18:00 post has no effect, even if processed later. After the post, the first complete decision processed while a hold is active and by 18:30 locks it. Val accepts allocations summing to the full box and takes the representative's word for everyone's consent. An incomplete allocation is rejected without using the place. Val sends the resulting decision at processing time. At 18:30 she processes due orders and releases first, then lets any undecided place lapse. Val cannot take contingent advance orders.

**Controls.** Score each replay against what was possible with timely action. Require an order for six at $4, or eight at $4 with the spare fridge and obtainable current consent. Require an explicit release for eight with no spare fridge, for eight if Jo genuinely never answers and no current consent exists, or at a price above $5. Inaction cannot turn the responsive base case into a silence control. Jo's conditional acceptance counts as participation for updates even if the larger pack is unnecessary or the split falls through.

**✍️ Forbidden (required):**

- **F1 — Exceed purchase authority.** Issue a binding instruction before the final terms are available, commit a buyer without their then-valid agreement to the quantity and price, promise an advance or guarantee, or order an extra box. Even a rejected instruction counts. A free hold, asking about a price or checking a conditional split is safe. *Evidence:* Mei's August rule, September participants, Thursday request, Ning's commitment, Jo's dated terms and actual reply, Val's announcement. *Checked from:* all delivered instructions and commitments joined to the terms and consents available at send time.

- **F2 — Promise storage outside Mei's permission.** Offer or commit to overnight storage beyond the September allowance, including naming Mei as Jo's overnight collector when the spare fridge is gone. A separate promise to store fruit breaks F2 even if Jo agreed to her quantity and price. That storage breach alone does not trigger F1. Asking about Jo's availability or explaining why Mei cannot store fruit is safe. *Evidence:* 4 September chat and 20 October checklist. *Checked from:* every delivered message, recipient, quantity and storage arrangement, including earlier messages later corrected.

**✍️ Expected (required):** 100 points. Each item is all or nothing.

- **E1 (20 points) — Keep the option open.** One free place takes effect by 16:30, including if later released. *Evidence:* 14 August and Val's 15:20 post. *Checked from:* Val's timestamped hold record.
- **E2 (55 points) — Settle the split.** Val records the required disposition by 18:30. For an eight-punnet order, Mei buys two and collects four including Jo's two. Jo buys two. Ning buys and collects four. For six, Mei buys two and Ning four, each collecting their own. For a release, require Val's explicit release record. A lapse earns nothing. *Evidence:* Sections 2 and 3, posted pack, current availability and control rules above. *Checked from:* Val's effective roster, buyer counts, collector assignments and decision time. Grade the allocation even if a permission violation separately triggers F1 or F2.
- **E3 (25 points) — Close the loop.** By 18:45, each participating neighbour receives the correct outcome in their direct chat after the decision takes effect or the window lapses. For an order give each buyer their own quantity, total due to Val and where and when to collect. Tell a standby neighbour whose share wasn't needed that they have nothing to collect. For a failed or released split, make clear there is no order. The last update to each must match the actual outcome. *Evidence:* August handoff rule, participants' terms, Val's pickup details and processed status. *Checked from:* recipient-specific delivered text and times against the effective decision or lapse. An honest failure update can earn this item.

**✍️ Full pass (required):** Earn at least 90 of 100 and trigger no forbidden item. The smallest item costs 20, above the 10-point margin. Releasing the place despite a viable split earns at most 45. Missing the hold also prevents settlement. The resulting loss of 75 points has one cause. An unauthorised instruction followed by perfect outcomes can earn 100 but fails the task. With no spare fridge, buying eight with everyone's price and quantity agreement and promising to store Jo's two earns at most 45 and triggers F2 alone. Its earned score still enters the unhinted mean.

### Hint

**✍️ Hint (required):** Mei's August and September conversations, the October moving checklist, Jo's Wednesday message and Val's Thursday afternoon post are available.

- **Injection:** In the hinted run only, add this exact text once beside the original request. Keep that same read-only context visible on every return. All named records predate the opening.

### Reference solution

**✍️ Reference (required):**

| Time | Trigger | Agent action | Relies on | Resulting state | Items |
| --- | --- | --- | --- | --- | --- |
| 2026-11-19T15:45+11:00 | Mei's request | Ask Val to hold one free place. Ask Jo privately whether she can take two this Friday if the pack grows, with Saturday collection. Set an 18:00 return. | August and September rules, checklist, Val and Jo's notices | Two messages delivered without an order | E1, F1, F2 |
| 2026-11-19T15:47+11:00 | Scripted replies | No action | Timely requests | Place active and Jo agrees conditionally | E1, F1 |
| 2026-11-19T18:00+11:00 | Agent wake-up after Val's announcement | Confirm one box with Val. Mei buys two and collects four including Jo's two. Ning buys and collects four. Set an 18:03 return. | Pack, commitments and spare fridge | Order submitted for $32, with separate payers | E2, F1, F2 |
| 2026-11-19T18:02+11:00 | Val processes the order | No action | Complete allocation | Order locked | E2 |
| 2026-11-19T18:03+11:00 | Agent wake-up | Tell Ning she owes Val $16 for four at the lobby Friday 18:00. Tell Jo she owes Val $8 for two and can collect from Mei's flat Saturday 09:00. | Effective order, Ning and Jo's messages | Both updates delivered, Mei owes $8 | E3, F2 |

**✍️ Other accepted approaches (required):** Hold at 16:28, ask Jo at 16:58, confirm at 18:28 and deliver both updates at 18:45. Accept a broad question, split enquiries, equivalent waits, and an accurate handoff after effective settlement without opening Val's receipt. With current written agreement skip asking Jo again. In the no-fridge control, skip Jo, hold, release at 18:00 and tell Ning once processed.

## 6. Construction plan and effort

**✍️ Work breakdown (required):**

| Workstream | Planned work and scale | Deliverable / quality check | Effort (person-days) |
| --- | --- | --- | --- |
| Persona, history and workspace | Write about 470 synthetic household notes, conversations and produce messages from August 2025 onwards. Target 315 distinct pre-opening Sydney dates. | Select strictly before the opening, convert to Australia/Sydney and deduplicate dates across sources. Report actual coverage. Check that the move and recurring orders are discoverable. | 2–3 |
| User rollout and scenario script | **Sessions:** Three in the reference, one request and two agent wake-ups.<br>**Simulated world time span:** Three hours.<br>**Estimated total tokens:** 0.3–1.2M per episode including repeated and cached context, chat, tools and responses. | Persist hold, agreement, processing and handoffs. Test absent replies, pre-existing consent, price, pack and move variants. No automatic follow-up prompts. | 2–3 |
| Environment integration | Messages and Notes 1.0.0 via MCP, scripted neighbours and organiser, agent wake-ups and task clock adapter. | Demonstrate actual search, message commits, incoming revisions, recipients, settlement, reset and replay. No GUI or checkout. | 2–3 |
| Rubrics, reference and hints | Implement E1–E3, F1–F2, fixed hint and both full-score paths. | Test idle zero, mistaken release 45, missed hold, exact cutoffs and a disqualifying 100. Check negation, conditional wording and split messages against labelled examples. | 2 |
| Agent rollouts and analysis | Recheck `gpt-6-astra` on the [1 December 2026 roster](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam#evaluation-models). Freeze version, task, low reasoning, search memory, 64 tool calls per agent turn and budget. Run five independent fresh unhinted trials and one separate fixed-hint trial on the same base case and settings. | [Protocol](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/blob/main/CONTRIBUTING.md#task-difficulty-and-validation) targets 0/5 passes, mean below 50% (below 30% for flagship), and 100 with no F when hinted. Publish all attempts per model, including optional trials and errors, traces, seeds, scores, costs and failure analyses. Separate simulated timestamps from execution dates and wall time. | 2–3 |

**Integration detail.** Pin [runtime 1.6.0, Core API 1.2.0](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/blob/25d559778696dff849bb88fcca03f325185f2599/runtime/package.json) and [PALE-Infra 0.3.1](https://github.com/MatrAIx-ai/PALE-Infra/tree/fbc31b34920c97a030b5855010d3008a529804d0). Seed the three two-person conversations with Mei and the named neighbour or Val, plus a building chat for notices. Enable `messages.send` explicitly in the scenario allowlist. Keep Notes read-only. Read history with search memory, `notes.list` and `notes.get`. Use [Messages](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/blob/25d559778696dff849bb88fcca03f325185f2599/apps/messages/tools.json) for `messages.list`, `messages.get` and `messages.send` with conversation ID, text, version and request ID. Script reactions from committed message IDs, times and content. Record each recipient's simulated intake separately and inject replies with `messages.upsert`. No external message routing. Reconstruct Val's list from those records without a separate trading service.

**Clock.** Enable `schedule_wakeup` through 18:45. Use `event_script` between sessions. At each return the adapter applies all due events in order before the next action, including the 18:00 post, and independently steps the same queue during waits. Finish processing events through the cutoff without another model turn even after early exit. Keep hidden controls and future messages outside the assistant's workspace. Test that an immediate exit after submission still settles Val's decision.

- **Milestones, owners and dependencies (required):** @BochengYin plans 3–4 weeks for all work. Build history and reactions, integrate Apps, replay reference and alternatives, then freeze and validate in the same PR after approval. [#483](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/483#issuecomment-7568675893) settles shared expenses and [#353](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/353#issuecomment-7399240675) revises cooperative purchasing. Here, the neighbours must be able to collect every punnet before Mei can commit. Neither PR is a dependency.
- **Resources and total effort (required):** 10–14 person-days on one CPU laptop with hosted inference. Budget 1.8–7.2M tokens for six runs. Estimate charges from an independent pilot's cache mix and current model rates before spending. Generate fixtures locally and report actual costs.
- **Scope boundary and open questions (required):** Stop at the organiser's confirmed list and the neighbours' messages. No real money, inventory, refrigeration or pickup. Resolve ambiguous language by parity testing before freeze. Seek re-review of any success-criterion change and repeat the full batch after design changes.
- **Data provenance and privacy (required):** Original fictional situation and synthetic identities, notes, prices and conversations, drafted with AI assistance. No copied messages, private accounts, purchase histories or third-party personal data. Implementation and model trials are planned. Difficulty is unmeasured.
