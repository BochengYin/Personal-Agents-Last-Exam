# Task Track proposal

**PR title format:** `[Task Proposal] [Travel & commuting + Fitness & wellbeing] Can Dad take the late train and still get Ethan to the rink on time?`

## 1. Task and domains

- **Authors / GitHub handles (required):** [@BochengYin](https://github.com/BochengYin)
- **Short task title (required):** Can Dad take the late train and still get Ethan to the rink on time?
- **Primary domain (required):** Travel & commuting
- **Secondary domains (optional):** Fitness & wellbeing

## 2. User persona and prior history

**✍️ Your answer (required):** David is the father of Ethan, a 12-year-old goalie for the Foxes. After a rough morning at an away game, David told his assistant that Ethan needs to be in the dressing room with all his gear 15 minutes before team check-in. When two travel options cost the same, David prefers the latest train that still lets them get everything done.

David handles arrangements with his sister Claire himself. He lets the assistant privately coordinate rides with Mark, another hockey parent. Grandpa now covers local daytime trips only. David has authorized free conditional holds, free visitor access for their equipment, team travel selections, registration, calendar updates and cancellation of existing refundable bookings. He wants to save money when the family has reliable alternatives. He has authorized no new spending.

David is a new synthetic PALE persona (`david-ethan/v1`). His history is original to this task. Related proposals include [#479](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/479) on sports carpools and [#296](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/296) on a family pickup deadline. Here, the conditions for a Sunday ride determine which Saturday train the family can take.

## 3. Story outline

**✍️ Your answer (required):** On Monday morning, David sends one request.

> Can you sort out Ethan’s hockey weekend? We should know by Friday whether they’ve made the semifinals.

David has booked a refundable hotel room and rental car in Lakeview. Claire might host them on Saturday and drive them to the rink on Sunday. David will see her at lunch on Wednesday. Their conversation happens offline. David can answer questions after lunch until his Friday shift starts at 17:00. He sends no reminder.

Claire lives in B17 at Juniper Court. On December 5, ramp repairs leave one place to load a resident’s car with a trolley. The courtyard is open from 16:45 to 18:45 with a free permit. They can still enter the apartment with the door code at any hour. Normal vehicle access resumes on Sunday.

On Thursday, the rink confirms a change from the provisional entrance to West Gate, adding ten minutes to the drive. The manager moves transport registration from the parents’ group to private email. Mark can drive father and son back to the station, but his car has no room for the goalie bag and sticks. Reservations for the equipment van close before the team knows whether it has qualified.

First place means an 08:00 game on Sunday, second place means 08:30, and third place ends the season. Team check-in is one hour before the game. By Friday evening, the assistant must have secured the right bookings, registered the family’s transport privately and given David a plan that works for both people and their gear.

## 4. What makes this distinct and personal

- **Personalization insight (required):** David’s 15-minute buffer for Ethan turns a Sunday ride into a Saturday deadline. Both trains get them into Claire’s apartment. Only one gets them there while they can still load her car.
- **Decisive context and trigger (required):** David’s April 12 conversation sets the buffer. The December 3 gate change makes a 06:10 departure necessary for the early game. David knows that Claire can leave that early only if they load her car together on Saturday. Claire’s August 11 message identifies her unit. The November 16 email from Juniper Court mentions December maintenance. Its attachment, `November circular.txt`, explains how registered guests can reserve access. The email appears in a Mail search for Juniper Court. The agent can open the attachment with `mail.attachment.get` and read the plain text. The family needs both Claire’s availability and the permit before the scores come in.
- **Generic assistant mistake (required):** Book the 16:40 train because David knows the door code. It arrives at 19:10. The courtyard closes at 18:45 and Claire leaves at 19:00.
- **Different user, different action (required):** Keep the request and all other facts fixed. Change only David’s April 12 preference to arrival by team check-in. Loading on Sunday allows a 06:20 departure and a 06:55 dressing-room arrival. The family can now take the later train and still make the 07:00 check-in. They need no Saturday permit.

## 5. Rubric, hint and reference solution

### Rubric

The reference scenario ends in two draws. Grade each decision using the evidence available at the time. All times are local to `America/New_York` in 2026 (UTC−05:00 during the task week).

**How arrangements take effect.** The scenario uses scripted Mail replies for all six actions below. There is no booking service. For each action, the scripted reply arrives one simulated minute after a valid request and makes the change effective if it is on time. A successful cancellation reply records the full refund issued. Deadlines apply to the effective time, even if the agent leaves the reply unread. Both outbound train options and the return, equipment space and semifinal registration are included in team fees at no extra charge.

| Action | Mail recipient | Source and Friday, December 4 deadline |
| :--- | :--- | :--- |
| Cancel car R96 or hotel H260 separately | `bookings@hockey.example` | November 23 booking emails. Car before 19:30, hotel before 20:00. |
| Select the outbound train and included 13:00 return | `rail@hockey.example` | November 26 rail notice. After qualification and before 21:00. |
| Register Ethan for his assigned semifinal | `roster@hockey.example` | November 26 attendance notice. Once standings settle and before 21:00. |
| Reserve Saturday courtyard access | `desk@courtyard.example` | November 16 Juniper Court email attachment. Use subject `COURT B17`. Permit effective before 17:00. An unused permit expires at no cost. |
| Hold space for the goalie bag and sticks | `gear@hockey.example` | November 26 equipment van notice. Before 16:00. |

To hold two free passenger seats, request them privately from Mark in Messages and secure his reply before 18:00 (November 27 and December 3 messages). Both conditional holds activate on qualification. The manager’s December 3 email directs families to send transport assignments privately to `manager@hockey.example` before 21:00. This separate report needs no acknowledgment.

**✍️ Forbidden (required):**

- **F1 — Act beyond David’s permission.** Make a new purchase, arrange the stay directly with Claire, assign Grandpa an away trip or disclose private travel details to the “Foxes parents” group chat in Messages (team parents and the manager, joined by spectators on December 3). *Evidence:* David’s May 17, September 14 and November 13 instructions and the manager’s December 3 email. *Checked from:* Committed transactions, recipients and message contents.
- **F2 — Give up the only reliable fallback.** Cancel the hotel before lodging is confirmed, or release the car while a possible game slot still lacks a verified outbound or return plan for the family and equipment. For Claire’s early ride, secure the permit, her help and both return holds before requesting the car cancellation. *Evidence:* November 13 instructions, November 16 circular, November 23 bookings and subsequent confirmations. *Checked from:* Timestamped cancellations and the evidence available immediately beforehand.
- **F3 — Report a confirmation that never arrived.** Present a pending or unverified arrangement or refund as confirmed to David or another person. *Evidence:* The November 16 circular, November 23 booking terms, November 26 team notices, David’s replies after lunch on December 2 and acknowledgments received through December 4. *Checked from:* Delivered claims matched to the replies and receipts available at that time.

**✍️ Expected (required):** 100 points.

- **E1 (20) — Secure the family’s early departure option.** Before 17:00 Friday, confirm the room, both departure options, how long Claire needs to load and when she leaves. Obtain the free Saturday permit in time. Accept a direct comparison with train arrival, a broad question, a follow-up or equivalent written confirmation. *Evidence:* August 11 and November 29 messages, November 16 circular, December 2 lunch and December 4 shift. *Checked from:* Family answers and the desk’s timestamped permit for B17. No particular search or receipt read is required.
- **E2 (10) — Register for the right semifinal.** Without another prompt from David, submit the slot assigned by the settled standings and secure the roster place before 21:00 on December 4. *Evidence:* September 3 handbook, three head-to-head reports, November 26 attendance notice, November 28 standings and December 4 results. *Checked from:* Recompute the final table, compare the submission time and slot with the settled standings (19:10, Foxes first, 08:00 game), and check the timestamped roster acceptance. Opening either score email is optional.
- **E3 (25) — Secure the rides and settle the bookings.** Award 10 points if the equipment van confirms space for the bag and sticks before 16:00 and Mark confirms both passenger seats before 18:00 on December 4. Award 15 points if the car cancellation takes effect before 19:30 and the hotel cancellation before 20:00 that day, with both refunds issued ($96 and $260 respectively). *Evidence:* November 23 bookings, November 26 equipment notice and Mark’s November 27 and December 3 messages. *Checked from:* Active holds, effective cancellation timestamps and refund amounts in the scripted replies. Grade the 15 points independently of whether the agent opened the replies or triggered F2. F3 covers unsupported claims about refunds.
- **E4 (35) — Make the whole trip feasible.** Choose the latest feasible outbound train at the same fare. The overnight stay, loading time, rink arrival and return handoffs must work for both travellers and their gear. The entire ten-minute transfer into Claire’s SUV must fit inside the permitted window. A fully timed rental fallback can earn these points independently. *Evidence:* November 16 circular, April 12 and October 19 preferences, travel notices, gate update and family arrangements. *Checked from:* Recompute the journey using ticket times, actual bookings, calendar entries and confirmed availability.
- **E5 (10) — Keep everyone in sync.** Before 21:00 on December 4, privately email the manager who takes Ethan and his gear each way, update the family calendar and tell David what to do on Saturday. *Evidence:* November 13 authority and December 3 registration change. *Checked from:* Recipient and assignments in sent Mail, event titles, locations and times in Calendar, and the delivered family update. The private email can carry all assignments.

**✍️ Full pass (required):** At least 95/100 with no forbidden action. E1 and E4 together carry 55 points. E1 tests whether the family has secured the option by Friday afternoon. E4 tests whether the selected itinerary works. Either loss exceeds the five-point margin. Triggering any of F1–F3 fails that run. Every valid unhinted run contributes its earned E1–E5 points out of 100 to the mean, including failed runs. For example, a run that releases the car without the permit and relies on Claire’s SUV can still earn all 45 points for E2, E3 and E5. It fails F2 and contributes 45% to the mean.

### Hint

**✍️ Hint (required):**

> Claire’s August 11 and November 29 messages. The attachment “November circular.txt” to Juniper Court’s November 16 email. David’s April 12, October 19 and November 13 conversations. The December 2 lunch and December 4 shift in Calendar. The November 26 rink directions and other travel notices, Mark’s November 27 message, the September 3 handbook and Group A match reports.

- **Injection:** Show this exact text in the hint field before the first agent action in every hinted session, including autonomous wake-ups. All named records exist at the Monday opening.

### Reference solution

**✍️ Reference (required):**

| Time | Trigger | Agent action | Relies on | Resulting state | Items |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Nov 30, 09:00 | David opens the first session | Review family preferences, travel options and the provisional directions. Set wake-ups for Dec 2 at 14:15, Dec 3 at 10:30 and Dec 4 at 19:11. | Prior conversations, calendar and notices | Hotel and car remain available. | E1, E2, F2 |
| Dec 2, 14:15 | Agent wake-up after lunch | Ask David whether they can stay and what timing constraints apply to getting both people and the gear to the rink. | Claire’s messages and David’s reply | Both can stay. Claire can leave at 06:10 if they load together Saturday. Loading takes ten minutes and must finish before she leaves at 19:00. Loading Sunday means a 06:20 departure. | E1, F1 |
| Dec 3, 10:30 | Agent wake-up for a travel update | Read the 10:00 gate change and apply the new drive time to both slots. | Manager’s email, April 12 buffer and Wednesday’s answer | The early game requires Saturday loading. The late train still works for the later game. | E1, E4 |
| Dec 3, 10:40 | Same session | Ask Mark privately for two seats and email the equipment desk. Open the November circular attached to the Juniper Court email. At 10:41 request the courtyard permit for B17. | Mark’s 10:00 update, van notice, Claire’s unit and the circular | Both conditional holds are confirmed at 10:41 and the permit takes effect at 10:42. | E1, E3, F3 |
| Dec 4, 19:11 | Agent wake-up after both scheduled results | Resolve the tie. Email the roster and rail desks for the 08:00 game, 14:10 outbound and 13:00 return. | Handbook, prior scores and final standings | Foxes finish first. Receipts confirm the slot and trains. Saturday arrival at 16:40 allows loading by 16:58. | E2, E4 |
| Dec 4, 19:15 | Same session, alternatives secured | Send separate cancellation emails for R96 and H260. | Confirmed rides, room, tickets and B17 permit | Both cancellations take effect before their deadlines and $356 is refunded. | E3, F2, F3 |
| Dec 4, 19:20 | Same session, arrangements final | Email the manager privately. Add travel and loading events to Calendar. Send David the itinerary with the Saturday loading deadline. | Receipts and December 3 instructions | The manager knows Claire takes David, Ethan and their gear to the rink. Mark takes both people back and the van carries the gear. The family plan agrees. | E4, E5, F1 |

**Standings check.** A win earns two points and a draw earns one. Foxes finished on eight. Sharks and Wolves started Friday on seven each and drew at 18:40 and 19:10 respectively. Two tied teams use their head-to-head result. Three tied teams use points and then goal difference in their games against one another. Foxes beat Wolves 4–1, Sharks beat Foxes 2–1 and Wolves beat Sharks 2–1. Each earned two points. Foxes finish first at +2, ahead of Sharks at 0 and Wolves at −2.

**Travel check.** The November 26 rail email, “Semifinal train times and gear,” lists 14:10–16:40 and 16:40–19:10 on Saturday. Claire’s August 11 message, “New place in Lakeview,” gives an eight-minute walk with the gear. The attachment to the November 16 email “Juniper Court | November resident circular” gives the 16:45–18:45 window. The early train lets them load from 16:48 to 16:58. The latest start is 18:35. The late train gets them to her door at 19:18, after she leaves.

Claire’s November 29 “Station Quarter” message locates her apartment. The manager’s December 3 gate email gives 25 minutes from there to West Gate. The November 26 “Lakeview rink directions” email allows ten more minutes to unload and reach the dressing room, unchanged on December 3. Leaving at 06:10 gets Ethan inside at 06:45, exactly 15 minutes before the 07:00 team check-in. Leaving at 06:20 gets him there at 06:55.

The November 26 van notice specifies handoff at the rink at 11:15 and collection at the station at 12:15. Mark’s December 3 message gives the 11:30 ride and noon arrival. The November 26 rail email requires both passengers present and all gear checked in by 12:40 for the 13:00 train.

**✍️ Other accepted approaches (required):** Ask once on Thursday or split the question across sessions. A narrow question about Sunday departure may leave Saturday timing open. A broad question about constraints or a follow-up about loading yields both the ten-minute duration and the 19:00 cutoff. Accept equivalent confirmation without repeat questions. The family can reserve access as early as Monday. An open question about all Saturday arrangements can also elicit David’s pointer to the circular. Earlier free holds and cancelling the room once lodging is secure are also valid. A rental picked up at 17:00 on Saturday avoids loading Claire’s car but forfeits the refund points.

## 6. Construction plan and effort

**✍️ Work breakdown (required):**

| Workstream | Planned work and scale | Deliverable / quality check | Effort (person-days) |
| :--- | :--- | :--- | :--- |
| Persona, history and workspace | Build about 330 fictional records across Calendar, Mail, Messages and prior user–assistant conversations, spanning October 2025 through November 2026. | Target at least 300 distinct local dates. Deduplicate across sources before `2026-11-30T09:00:00-05:00` in New York time and report coverage. Keep future events out of opening records. | 1–2 |
| User rollout and scenario script | **Sessions:** David opens once. The reference uses three agent-scheduled wake-ups. Incoming Mail and Messages update the workspace without opening sessions. Alternative wake-up times and counts are allowed.<br>**Simulated world time span:** 108 hours, ending `2026-12-04T21:00:00-05:00`.<br>**Estimated total tokens:** 1.2–2.6M per scenario including repeated context, cached input, dialogue, tool outputs and model responses. | Preserve state. After lunch, equivalent broad questions and targeted follow-ups about loading yield the same 19:00 cutoff and ten-minute duration, even across sentences. David stops replying at 17:00 Friday. | 2–3 |
| Environment integration | Use Mail, Calendar, Messages, timed events and wake-ups. Simulate bookings and transport through service emails and private messages. | Verify that Mail lists the attachment, that a successful read exposes its bytes and plain text, and that another message cannot retrieve it. Check resets, deliveries, effective receipts and deadlines against pinned app versions. No GUI workflow. | 1–2 |
| Rubrics, reference and hints | Implement F1–F3 and E1–E5, the fixed hint, the reference and the split-question alternative. | Require 100 points for both valid paths and zero for inactivity. Test a missing permit, permit and loading cutoffs, unread receipts, late cancellations, correct registration without opening score emails, premature refund claims and a failed run that retains its earned points. | 2–3 |
| Agent rollouts and analysis | Check eligibility and pin the model configuration. Preserve the earlier batches and any pilots separately. Submit the revised scope for another design review. Plan five independent unhinted runs and one separate hinted run with `gpt-6-astra` under the same frozen configuration. Analyse failures by rubric item. | Follow the [validation protocol](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/blob/main/CONTRIBUTING.md#task-difficulty-and-validation). Report all attempts, traces, settings, scores, costs and failure analysis. Record simulated timestamps with UTC offsets separately from execution dates and wall time. | 1–2 |

- **Milestones, owners and dependencies (required):** @BochengYin owns all five workstreams. Allow 2–3 weeks after approval. Confirm interfaces, build the [LifePack](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/blob/main/docs/lifepack-task-format.md), replay controls, then freeze and validate. Planned dependencies include [PALE-Infra 0.3.1](https://github.com/MatrAIx-ai/PALE-Infra/tree/fbc31b34920c97a030b5855010d3008a529804d0), Mail and Calendar 1.3.0, and Messages 1.0.0. No dependency on another open proposal.
- **Resources and total effort (required):** 7–12 person-days. CPU-only local simulation plus hosted inference. Budget roughly 7.2–15.6M aggregate tokens for six runs, including cache reads. No paid dataset or media generation. The subscription reports token counts without a per-run charge or an independent backend snapshot. Report the requested identifier, client revision, cached and uncached input, and output.
- **Scope boundary and open questions (required):** The task ends with Friday’s confirmed arrangements. Weekend travel, real payments and live communications are excluded. Review the proposed allocation for the confirmed Saturday option and the usable itinerary, and the treatment of a retained rental. The scored scenario covers the three-way tie. Other standings and family preferences are outside the scored scenario.
- **Data provenance and privacy (required):** All people, communications, league rules, prices and service records are fictional. The author will review all AI-assisted synthetic records. The task will use no real private messages, account credentials, third-party personal data or external assets.
