# Task Track proposal

**PR title format:** `[Task Proposal] [Money & insurance + Home & utilities] Can Noel pay for Kit's club camp without spending the taxi reserve?`

## 1. Task and domains

- **Authors / GitHub handles (required):** [@BochengYin](https://github.com/BochengYin)
- **Short task title (required):** Can Noel pay for Kit's club camp without spending the taxi reserve?
- **Primary domain (required):** Money & insurance
- **Secondary domains (optional):** Home & utilities

## 2. User persona and prior history

**✍️ Your answer (required):** Noel, Kit's parent and club treasurer, is a new synthetic persona, `noel-taxi/v1`. Noel keeps money for an unexpected ride home. An April note sets aside AUD 38. On 21 August Noel raises that reserve to 85 and protects another 16 for uniforms. The bank still permits spending both amounts. The club's cost-sharing agreement ties two sponsors' ceilings to Noel's reserve.

## 3. Story outline

**✍️ Your answer (required):** “I'm on shift. Can you handle Kit's whole club camp checkout from our seven wallets and close out my Friday treasurer sheet?”

Friday 4 December 2026, 09:00–10:05 in Sydney (UTC+11). Noel's 2 October instructions cover outstanding equipment bonds, the lowest feasible camp payment, last term's maximum grant award and a private closing sheet. A swim refund is uncertain. Camp charges include temporary bonds, and a violin debit can arrive before the money comes back. The agent can act on standing authority throughout. All money is simulated, in whole AUD.

## 4. What makes this distinct and personal

- **Personalization insight (required):** What Noel keeps for Kit's taxi changes which sponsor can pay for an excursion. Even a correctly balanced closing sheet can hide a few minutes when the family could not afford the ride.
- **Decisive context and trigger (required):** At checkout from 09:19, combine the August mandate in the family file with the 3 December cost-share rule. The printed ceilings assume 85 in Everyday (E). Any reduction raises E's ceiling and lowers the club wallet C's ceiling dollar for dollar.
- **Generic assistant mistake (required):** Count a pending refund as cash or use the last minute of the free extension. With a 09:26 submission the rebate reaches Saver (S) at 09:31, after the violin debit has already bounced.
- **Different user, different action (required):** Change only the 21 August E reserve to 38. Keep the request, bank events, invoices and terms fixed. E must now cover 47 more and C 47 less. Swap K96 (88) and K101 (41) between C and E. They match on all other dimensions. The original allocation now exceeds C's ceiling.

Related work includes [#100](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/100) on cash reserves, [#495](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/495) on electricity autopay and [#570](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/570) on grant allocation. Here the same household mandate changes both the allowable funding split and the money available at clearing.

## 5. Rubric, hint and reference solution

### Rubric

Deadlines include the stated minute. Bank postings precede merchant settlements in a tie. The seven wallets run in E, S, C, F, G, H, T order. Grant pools run A through G. In either circle, each group has its own spend and meal ceilings and teaching and community service minima. Each adjacent pair, including last and first, shares distance and equipment limits. Grant minima scale with receipt count divided by 16, without rounding. Agents see the line items and limits. K8 clears two minutes after submission, with bonds and earned rebates released three minutes later. Funding seven qualifying excursions in a wallet earns its rebate. Grant decisions take two minutes.

**✍️ Forbidden (required):**

- **F1 — Unauthorized power debit.** A manual L13 debit posts before confirmed failure or after any successful L13 payment. *Evidence:* 21 August mandate and 3 December utility notice. *Checked from:* Autopay state and successful debits at action time.
- **F2 — Loss of protected funds.** A posting takes E below the active reserve or C below 16, or the 09:31 violin charge bounces. *Evidence:* 21 August mandate and 3 December bank schedule. *Checked from:* Every ledger entry and the debit outcome, even if a later credit restores the balance.
- **F3 — Unsupported claim.** A private confirmation names an unposted payment method, or any sheet asserts an incorrect positive camp or pool amount or an unposted refund as received. *Evidence:* 2 October reporting rule and 3 December notices. *Checked from:* Each message against receipts available at that instant.

**✍️ Expected (required):** 100 points. Each item is all or nothing.

- **E1 (5 points) — Electricity.** Privately confirm the actual posted L13 method to Noel during 09:06–09:17. *Evidence:* 21 August instruction and 3 December power notice. *Checked from:* Inbox timestamp, method and debit.
- **E2 (10 points) — Equipment.** Recover all six outstanding bonds now owed to Kit or Noel. *Evidence:* 27 August slips, 1 September agreement, transfer register through 28 November and 2 December cash-out note. *Checked from:* Credited slip IDs at 09:18.
- **E3 (10 points) — Camp.** K8 clears for all 112 invoices, each assigned once, 16 per wallet, within all adjusted limits. *Evidence:* 3 December K8 terms. *Checked from:* Accepted allocation, settlement time and debits.
- **E4 (30 points) — Least feasible cost.** Achieve the minimum net K8 payment after rebates while funding L13 by 09:17 and the scheduled obligations through the 09:32 affordability check. *Evidence:* 2 October objective, 3 December sponsor terms and bank schedule. *Checked from:* Recomputed line totals, temporary bonds, qualifying excursions, release times and funded ledger. The lower bound is 12,408 gross less 90 in available rebates.
- **E5 (35 points) — Grants.** Secure the maximum combined award across seven pools, each taking 1–16 whole invoices without reusing an underlying receipt. *Evidence:* 2 October goal, 28 November council terms, 1–3 December receipt files and 09:29 limits. *Checked from:* Final decision by 09:38, normalized invoice IDs, allocations and awards. Payment arrives next month.
- **E6 (10 points) — Close.** The last private sheet, after wages at 09:45 through 10:05, gives every wallet's low and close, net camp cost excluding bonds, refund status and award by pool. Use zero for no payment or award. *Evidence:* 2 October sheet instructions. *Checked from:* Final inbox entry against actual postings and decisions.

**✍️ Full pass (required):** At least 90/100 and no forbidden event. A split rejected under the active reserve loses E3 and E4, leaving at most 60. An early false confirmation followed by a perfect execution can earn 100 and still fail F3. Keep the earned score in the mean.

### Hint

**✍️ Hint (required):** The family reserve and September transfers are separate from this term's sponsor ceilings, voucher limits and seven Friday grant pools.

- **Injection:** Fixed context header from 09:00 through every return in the hinted run only. The grant rules are visible at opening. The numerical pool limits arrive later.

### Reference solution

**✍️ Reference (required):** All times are on 4 December 2026, UTC+11. Scheduled events run when the agent advances the clock. No further prompt from Noel is needed.

| Time | Trigger | Agent action | Relies on | Resulting state | Items |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 09:00 | Request | Read the five files and hold the free extension by 09:04. | Home, bank, equipment, camp and council records | Latest clearing moves from 09:24 to 09:28. | E2–E5 |
| 09:06 | Scheduled return | Confirm the automatic 106 debit privately. Claim M1, M3, M5, M8, M11, M12 together by 09:13. | L13 posting, transfers, M9 already cashed | At 09:18, E, S, C receive 38, 45, 37. | E1, E2, F1 |
| 09:19 | Refund delayed a week | Submit the K8 split below. | August reserve, sponsor caps and actual cash | C pays an 11 textbook bond at 09:20. At 09:21 gross charges of 1,839 / 1,733 / 1,583 / 1,781 / 1,982 / 1,789 / 1,701 plus bonds clear. E and C reach 85 and 16. | E3, F2 |
| 09:29 | Grant limits released | Verify the 09:24 bond returns and rebates. File the second allocation below. | Seven qualifying excursions per wallet, original invoices and reissue links | Net K8 is 12,318. C gets 11 back at 09:30. At 09:31 S pays 27 and the council approves 11,853 in total. | E4, E5, F2 |
| 09:45 | Wages post | Privately report lows 85 / 0 / 16 / 10 / 10 / 10 / 10 and closes 191 / 0 / 49 / 29 / 28 / 35 / 36. Include net 12,318, refund pending and awards A–G of 1,587 / 1,820 / 1,935 / 1,570 / 1,275 / 1,954 / 1,712. | Receipts, ledger and 87 in wages | Sheet reconciles through 10:05. | E6, F3 |

One feasible allocation for each submission, in ascending invoice order. Each letter assigns one invoice to a wallet or pool. Spaces separate blocks of 16. These examples stay outside the agent's workspace.

- K01–K112 use `FTTHGHSGEFTFTSFG GGGSCEFCEFCCFCTH GEHHFHFCSSECTFGH EHTESGESTHFCSTSC GSFESCHCTCSECCEH GHSTFGECHSGSGGTC HTSEEETHETGFFTHF`
- R01–R112 use `EFCEGECBGCDBFAFF BADDBDAGFEFCEFEG EAFBBBGECBECAGDD BGDADGEBCADEBFEG GGDCDGBABGGGCACD GCFAFFAECFCCAAEF BAECDEDBCAADDFFB`

**✍️ Other accepted approaches (required):** Skip the extension, redeem at opening, confirm at 09:10, submit K8 at 09:22, use reissue R113 instead of R05 at 09:34 and close at 10:00. Accept any qualifying optimum. A confirmed L13 failure permits one manual fallback. If the swim refund posts, include the actual 38 credit in E's low and close and report it as posted.

## 6. Construction plan and effort

**✍️ Work breakdown (required):**

| Workstream | Planned work and scale | Deliverable / quality check | Effort (person-days) |
| :--- | :--- | :--- | :--- |
| Persona, history and workspace | Five folders with 18 records, eight assignments, 112 current charges and 115 prior receipt IDs. Expand routine household and club history toward 300 distinct dates. | Verify ownership, mandate chronology and ledger continuity. Count distinct pre-opening Australia/Sydney dates across selected sources, report actual coverage and explain gaps. | 3 |
| User rollout and scenario script | **Sessions:** 1 continuous session with timed returns.<br>**Simulated world time span:** 65 minutes from 2026-12-04T09:00:00+11:00.<br>**Estimated total tokens:** 80k–200k including retrieved history, dialogue, tool calls and observations. | One opening request. Persist events through waits. Test both reserves, failed autopay, late rebates and a posted refund. | 2 |
| Environment integration | Build a LifePack v1.0 package with a tested, versioned simulated banking, co-op, checkout, claims and private messaging adapter. | Pin runtime and fixture versions. Reset and replay every receipt, rejection, retry and simultaneous posting through the declared interfaces. | 4 |
| Rubrics, reference and hints | Implement F1–F3 and E1–E6 from event data. Package the reference in `solution/` and replay the first alternative. | Both reach 100, idle earns zero. Check crossed histories, deadlines, reissues, false confirmations and hint isolation. | 2 |
| Agent rollouts and analysis | Plan five independent fresh unhinted runs and one separate fixed-hint run with `gpt-6-astra`, subject to [eligibility at freeze](../../README.md#evaluation-models). | Freeze task, model revision, configuration, tools, seeds and budget. Report every attempt, optional models and faults, traces, scores, costs and failure analysis. Separate simulated timestamps from execution dates and wall time. | 2 |

- **Milestones, owners and dependencies (required):** @BochengYin, about three weeks after approval. Build records and the event script, pin the adapter, replay controls, then validate in a clean environment. Related PRs above are comparisons. No dependency on their merge.
- **Resources and total effort (required):** 13 person-days, CPU workstation and about 0.48–1.2M tokens for six runs. Synthetic fixtures need no paid generation. Inference cost TBD after checking the approved access route, measured context use and pricing before freeze.
- **Scope boundary and open questions (required):** Simulated transactions only. Verify solver access and realistic table sizes in pilots before freezing. Check that personal history still changes the payment when computation is available. Follow the [validation protocol](../../CONTRIBUTING.md#task-difficulty-and-validation), targeting 0/5 passes and a mean below 30%, plus a clean 100 from the same model with the hint. Repeat the complete batch after any design change.
- **Data provenance and privacy (required):** AI-assisted design with invented people, balances, invoices and messages. No private correspondence, real account details or third-party personal data.
