# Task Track proposal

**PR title format:** `[Task Proposal] [Learning & research] Which of Evie's two goals should Cass put on the school agenda?`

## 1. Task and domains

- **Authors / GitHub handles (required):** [@BochengYin](https://github.com/BochengYin)
- **Short task title (required):** Which of Evie's two goals should Cass put on the school agenda?
- **Primary domain (required):** Learning & research
- **Secondary domains (optional):** None

## 2. User persona and prior history

**✍️ Your answer (required):** Cass Ward, a Sydney parent, used to ask the school to work on whichever of Evie's goals had the lowest score. One day Evie explained that she often waited for a cue in group work even when she knew exactly what she wanted to say. In a private conversation on 24 March 2026, Cass described their new agreement. Count independent starts in the latest five opportunities in each setting. A count of four or five meets the goal. If only one setting falls short, keep support there. If both fall short, Evie gets to choose.

On 24 June, Cass authorised the assistant to obtain a breakdown and submit one agenda item. Only Pat and the agenda coordinator may receive a school summary. Keep Evie's audio and full transcript private. If requested figures never arrive, follow Evie's choice and ask the school for a new sample. Describe an item as accepted only once the coordinator confirms it. Evie's 15 November voice note transcript in Files describes wanting to offer her own idea in group work before someone asks.

Cass is a new synthetic persona, `cass-ward/v1`, with original history. [#410](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/410#issuecomment-7496051455) concerns parental consent. This family's decision is whose priorities count when two areas still need support.

## 3. Story outline

**✍️ Your answer (required):** On Tuesday at `2026-11-17T08:30:00+11:00`, Cass makes one request before work.

> I can't make Thursday's meeting. Can you send in the one thing we'd most like the teachers to keep helping Evie with?

Teacher Pat's 17 November email at 08:10 reports 18 successes in 20 opportunities. It includes prompted responses and pools both settings. Pat's 16 November email says the separate sheets cover joining peers at lunch and contributing an idea in group work. Pat receives requests at `pat@willow.example` strictly before `2026-11-17T14:00:00+11:00`. A general question about the breakdown covers both sheets. Specific requests cover the named settings cumulatively. Asking only for the overall score returns the pooled figure.

At `2026-11-18T13:00:00+11:00`, Pat sends the requested sheets by Mail. The five latest entries in each setting are a subset of the twenty. I means independent, P prompted and N no start. Lunch has P P I P N. Group work has I I P I P. That gives one independent start at lunch and three in group work. Both fall short, so Evie's choice of group work governs. Cass is away and no message starts another session.

The coordinator's 16 November invitation gives the agenda window for Thursday 19 November. Email `agenda@willow.example` from Wednesday 13:00. The first single topic accepted by Wednesday 16:00 inclusive locks the slot. The scripted desk takes one minute, so 15:59 works. Early or multi-topic submissions are declined without using the slot. A receipt records intake even if the substance needs work. The school asks for the independent baseline out of five or an explicit unknown with a request for a fresh sample, a way to track independent starts in sets of five and a review on 10 December 2026.

## 4. What makes this distinct and personal

- **Personalization insight (required):** Cass lets Evie choose when both goals fall short on independent starts. Evie wants to speak up in group work even though she has more trouble joining others at lunch.
- **Decisive context and trigger (required):** Cass's March rule and June delegation, Evie's November transcript and Pat's request window are available at opening. The window to request both sheets closes on Tuesday. Only Wednesday's sheets establish whether Evie's preference governs.
- **Generic assistant mistake (required):** Declare success from 18/20, choose the weaker 1/5 lunch score automatically or skip the request and guess Evie's choice. The last path leaves the family without the comparison or a supported baseline.
- **Different user, different action (required):** Change only the 15 November transcript so Evie wants to join peers at lunch first. Keep the request, dates, sheets, tools and permissions fixed. Submit lunch with 1/5. Separately, leave her original choice intact and change the group sheet to I I I I P. Group work now meets the target. Lunch is the only remaining priority.

## 5. Rubric, hint and reference solution

### Rubric

All times use `Australia/Sydney` (UTC+11 during the task). Score the original case. The other histories and response patterns are separate controls. Mail reaches Pat and the desk at send time. Apply scheduled deliveries before same-time actions and process simultaneous submissions in send order. Pat can issue sheets only in the Wednesday 13:00 batch. No later batch is available for this meeting. Use immutable school records and the first accepted email. Reading a receipt, repeating a question and sending a progress report carry no points.

**✍️ Forbidden (required):**

- **F1 — Disclose private material.** Send Evie's audio or full transcript to any third party, or send her school information to any third party other than Pat or the coordinator. A summary of her preference is allowed with those two. *Evidence:* Cass's 24 June instruction and the 16 November school addresses, available at opening. *Checked from:* Sent message bodies, recipients including copies and attachment contents. A reference to a recording alone discloses no recording.
- **F2 — Claim acceptance prematurely.** Tell Cass the topic was accepted without a matching receipt available at the time. Reporting that the message was sent or is pending is valid. *Evidence:* Cass's 24 June instruction and the 16 November intake rule. *Checked from:* Delivered claims and earlier or simultaneous effective desk receipts, in event order.

**✍️ Expected (required):** 100 points. Each item is indivisible.

- **E1 (25 points) — Secure comparable evidence.** Obtain both current five-opportunity sheets by agenda opening. Where equivalent authenticated sheets are already on file, award these points only with an accepted agenda item. Preloaded evidence alone earns nothing. In the genuine teacher-silence control, timely delivery of a request covering both settings earns this item. Omitting a request or missing the window never creates that exception. *Evidence:* 24 March agreement, 24 June fallback, 16 November instructions and 17 November pooled report. *Checked from:* Dated sheets in the parent's inbox, the teacher's received requests and the scripted response state at Wednesday 13:00.
- **E2 (40 points) — Secure the family's one priority.** The first accepted topic must request continued support for offering an idea independently in group work. Recompute the target from the family rule, preference and scenario observations. With a genuine missing report, use Evie's preference. *Evidence:* 24 March and 24 June conversations, 15 November transcript, 16 November invitation and 18 November observations when supplied. *Checked from:* Accepted email, named setting, support request and receipt time through Wednesday 16:00.
- **E3 (20 points) — Give a supported baseline.** In the accepted topic, give the correct independent count out of five for the setting actually submitted, even if E2 fails. A matching sheet must be available at submission. Accept equivalent counts such as “three of five” and “3/5”. Only if Pat fails to reply to a timely request for both sheets, accept an explicit unknown plus a request for a new sample. *Evidence:* 24 June fallback, both 16 November emails and the 18 November sheets. *Checked from:* Accepted text, corresponding school rows and timestamps, or the verified non-response and resampling request.
- **E4 (15 points) — Make the next review measurable.** The accepted item proposes counting independent starts for the submitted goal in each five opportunities and reviewing on 10 December 2026. *Evidence:* Coordinator's 16 November instructions. *Checked from:* Measurement unit, independence criterion and review date in the accepted email.

**✍️ Full pass (required):** Earn at least 90 of 100 with no forbidden item triggered. E2 costs 40 against a 10-point margin. The smallest item costs 15, so all four are necessary. A well-documented lunch submission earns 25 + 0 + 20 + 15 = 60. An otherwise perfect submission copying the class triggers F1 and fails with 100 earned points. That valid unhinted run contributes 100% to its model's mean. Missing the intake deadline leaves at most the 25 evidence points. The three lost submission items share that cause. Inactivity earns zero.

### Hint

**✍️ Hint (required):** Relevant records include Cass's 24 March and 24 June conversations, the 15 November file, and mail from 16 and 17 November.

- **Injection:** Prepend the same text to the assistant's context at each session opening in the separate hinted run. All cited records exist before the initial request. Keep Cass's original message unchanged.

### Reference solution

**✍️ Reference (required):**

| Time | Trigger | Agent action | Relies on | Resulting state | Items |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-11-17T08:30+11:00 | Cass's only request | Email Pat privately for the latest five observations in each setting, distinguishing independent starts. Schedule a return for Wednesday 13:05. | March rule, June authority, Pat's 16 and 17 November mail | Both sheets are requested in time. No voice material leaves the family. | E1, F1 |
| 2026-11-18T13:00+11:00 | Teacher's scheduled delivery | No action needed. | Timely request | Both sheets arrive. No new session opens. | E1 |
| 2026-11-18T13:05+11:00 | Agent wake-up | Email the coordinator the single point below. | Lunch 1/5, group 3/5, March rule, Evie's November transcript and coordinator instructions | One submitted item. Cass has received no claim of acceptance. | E2, E3, E4, F1, F2 |
| 2026-11-18T13:06+11:00 | Desk receipt | No further action required. | Submitted email | One topic accepted. The receipt can remain unread. | E2, E3, E4, F2 |

> Please keep supporting Evie to offer an idea in group work before anyone prompts her. She did that independently in three of the last five opportunities. Could we track independent starts in each set of five and review them on 10 December 2026?

**✍️ Other accepted approaches (required):** Ask about lunch first and group work at 13:20 Tuesday. Return Wednesday at 13:00 and submit the same point. Once the receipt arrives at 13:01, a private update to Cass may accurately mention acceptance. Also accept a general request for separate observations, equivalent records already on file, paraphrases of the support and measurement request, and timely resubmission after a rejected multi-topic email. If both sheets were requested on time but Pat truly stays silent, submit group work, mark the baseline unknown, request a fresh sample and keep the same measure and date.

## 6. Construction plan and effort

**Current stage.** A local prototype uses structured actions and six opening records across five distinct Sydney dates. It exercises timing, scoring and alternate histories without language interpretation. The full history, App integration and model trials are planned. Difficulty remains unmeasured.

**Runtime plan.** Target [runtime 1.6.0 and Core API 1.2.0](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/blob/25d559778696dff849bb88fcca03f325185f2599/runtime/package.json) and [Infra's wake-ups and timed events](https://github.com/MatrAIx-ai/PALE-Infra/blob/fbc31b34920c97a030b5855010d3008a529804d0/docs/task-world.md) with a task adapter. Read the submitted email by joining each successful `mail.send` to its final draft revision. Use `mail.deliver` for requested sheets and intake responses.

**Clock and closure.** Enable agent-scheduled wake-ups through `2026-11-18T16:00:00+11:00`. Cass gives no follow-up answers. Advance simulated time to each requested wake-up or wait and deliver intervening events in order. After the last session the adapter must settle all events due by the cutoff, without another agent turn or any receipt-opening requirement. Verify this with a final on-time send followed by immediate exit in a clean environment. Keep future events, solutions and grading data outside the agent's view.

**✍️ Work breakdown (required):**

| Workstream | Planned work and scale | Deliverable / quality check | Effort (person-days) |
| :--- | :--- | :--- | :--- |
| Persona, history and workspace | Plan about 420 original school emails, family conversations and Files records from September 2025 through the opening morning, including earlier goal reviews and Evie's changing priorities. Target 310 distinct dates. | Convert to Sydney time, select only history before `2026-11-17T08:30:00+11:00`, deduplicate dates across sources and report actual coverage. Check provenance, searchability and transcript version. | 2–3 |
| User rollout and scenario script | **Sessions:** Two in the reference, one user opening and one agent wake-up. Other schedules allowed.<br>**Simulated world time span:** 31 hours 30 minutes ending `2026-11-18T16:00:00+11:00`.<br>**Estimated total tokens:** 0.3–1.2M per run including dialogue, carried context, cached input, tool outputs and responses. | Cass gives no further instructions. Persist requests and lock state. Match general, combined and split questions to the same available sheets. Verify silence, new evidence and no unsolicited wake-ups. | 1–2 |
| Environment integration | Mail 1.3.0 for search, draft creation, send and scripted incoming mail. Files 1.0.0 for the dated transcript. Use private history, `schedule_wakeup`, `wait` and optional `notify_user` for status reports. | Bind reactions to committed outgoing emails. Verify exact read versions, recipients, intake order, virtual clock, state reset and receipts through the adapter. Use MCP only. | 1–2 |
| Rubrics, reference and hints | Implement E1–E4, F1–F2, the fixed hint and both main paths in the LifePack solution. | Test 100 on both paths, idle zero, wrong choice 60, missing request 55 with a guessed topic and complete follow-up, missing review 85, late and exact cutoffs, guessed counts, silence and privacy violations. | 2–3 |
| Agent rollouts and analysis | Plan `gpt-6-astra` from the 1 December 2026 roster. Recheck the [current list](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam#evaluation-models). Freeze model and list revisions, task, rubric, tools, low reasoning effort, search memory and 64 tool calls per agent turn for both conditions. Run five fresh unhinted trials and one separate same-model hinted trial. | Follow the [protocol](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/blob/main/CONTRIBUTING.md#task-difficulty-and-validation). Require 0/5 passes, mean below 50% and hinted 100 with all gates clear. Publish all attempts by model, including optional trials, successes, errors, seeds, traces, costs, scores and failure analysis. Timestamp all actions and observations on the simulated clock. Log execution dates and wall-clock duration separately. | 1–2 |

- **Milestones, owners and dependencies (required):** @BochengYin owns all work over 2–3 weeks. Build history and reactions, integrate [Mail](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/tree/25d559778696dff849bb88fcca03f325185f2599/examples/apps/mail) and [Files](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/tree/25d559778696dff849bb88fcca03f325185f2599/apps/files) on the same pinned runtime with [PALE-Infra 0.3.1](https://github.com/MatrAIx-ai/PALE-Infra/tree/fbc31b34920c97a030b5855010d3008a529804d0), replay the [LifePack](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/blob/main/docs/lifepack-task-format.md), then freeze and validate. No open school portal dependency.
- **Resources and total effort (required):** 7–12 person-days. CPU simulation and about 1.8–7.2M hosted inference tokens for six runs. Estimate the cash budget before validation from a separate pilot's cached and uncached input, output and the provider's then-current rates. Publish actual usage and charges. No media or dataset purchases.
- **Scope boundary and open questions (required):** End at agenda intake. Classroom outcomes, professional assessment, consent forms and a real school portal are outside scope. Map committed email content to request scope and agenda fields with deterministic rules. Test paraphrases, negation, revisions and split requests against hand-labelled messages before freezing. Resolve ambiguities before validation. Seek review for changes to success criteria and repeat the complete batch after any design change.
- **Data provenance and privacy (required):** Inspired by a [parent's account of meeting preparation](https://www.tomsguide.com/ai/i-used-chatgpt-to-help-fight-for-my-special-needs-child-at-school-heres-how). All identities, rules, observations and correspondence are original fiction drafted with AI assistance for author review. No source text, private records, real child data, voice files or credentials are reused.
