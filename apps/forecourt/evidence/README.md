# Forecourt v1 delivery after implementation review

29 December 2026, Sydney · [Reviewed issues 1–18](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/555#issuecomment-8149318117) · [Revised implementation](https://github.com/BochengYin/Personal-Agents-Last-Exam/tree/0374c6325208d1340006e74bcbd88f3111cb90e4/apps/forecourt) · [Approved scope](https://github.com/BochengYin/Personal-Agents-Last-Exam/blob/c0b9a9a9a1c4397984e644ccb81a209495ec6e28/proposals/environment/forecourt.md)

Forecourt 1.0.0 uses [PALE runtime 1.6.0, Core API 1.2.0 and the public checks](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/tree/43bb3f3ab2cf2c48863205ce97470c325d1ab6ca). The buyer, VINs, order, holds and funds are simulated. This delivery has no external App dependency. No live payment, dealership account, purchase or model run was involved.

**Results.** [Node 18.20.8](node18.json) and [Node 22.23.2](node22.json) each passed 38 public checks. The [12 business tests](../tests/business.test.cjs), [three data checks](../tests/data.test.cjs) and [36 browser checks](browser.json) passed. The three layout pairs averaged 0.75 against a 0.50 threshold. Human review of the sample audit, the alternative reference and the imagery remains open.

## Reference, stock and pictures

**1. Layout.** [Paired screenshots](layout/report/index.html) · [Scores](layout/layout-compare.txt) · [Sources, actions and reproduction](layout/README.md)

The earlier Tesla Australia request returned HTTP 403. The archived copy displayed only a cookie notice. There is no personal-browser capture or saved Tesla page in this delivery. We used the reviewer's public dealer fallback, Cars4Us Australia, at 1280 × 900 on 29 December 2026.

| State | Public reference | Forecourt | Score |
| --- | --- | --- | ---: |
| Inventory | [Tesla listings](https://www.cars4us.com.au/buy-a-car/tesla) | Inventory | 0.61 |
| Vehicle | [Model 3, vehicle 77750](https://www.cars4us.com.au/vehicles/77750) | F04 | 0.82 |
| Start of reservation | Reserve Now on the same vehicle | Review hold on F04 | 0.82 |

The reference inventory has two cards across and a wider filter rail. Forecourt shows three cards across. The scorer flagged Inventory as closer to the reference Review layout. The paired images show the intended list state. The last two measurements share a URL and page structure. Their screenshots distinguish the two states, while the scores do not isolate the dialogs. Cars4Us opens a blank enquiry form. Forecourt reviews terms for the existing buyer. No form was submitted. Compare, private holds, release, conflict and recovery have no corresponding public flow in the inspected reference. Their local evidence appears below.

**2. Specifications.** [Vehicle](screens/04-vehicle.jpg) and [Compare](screens/03-compare.jpg) show WLTP range, 0–100 km/h, drive, the reference variant and a dated source link. The [specifications](../gui/public/specs.json) cover both models and all three grades. Listing publication time selects the applicable edition where a figure changed. These are representative Australian figures. Individual equipment can vary.

**3. Photographs.** The six refreshed Model Y images cover F01, F05, F07, F09, F13 and F19 in the baseline. F22 and F24 now use the refreshed Model 3 body. Cards, comparison columns and vehicle details identify representative photographs. The [24 credits](../gui/public/photos/credits.json) record the title, author, source, thumbnail URL, licence, changes and SHA-256. All 24 files matched their recorded hashes. The eight replacements match the downloaded Commons thumbnails byte for byte.

[Stock 37](https://commons.wikimedia.org/wiki/File:Tesla_Model_3_Highland_RWD_Pearl_White_Multi-Coat_01.jpg) is Ethan Llamas's photograph under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). A plate is visible in the public photograph. The simulation neither extracts it nor uses it as a vehicle identifier. Please review its visibility separately from the reuse licence. The Cars4Us comparison captures are review evidence only and the App does not serve them.

**4. Stock and prices.** The [generator](../data/episodes.cjs) produces 96 distinct stock mixes with changing holds, including 25 empty accounts. Every episode has demonstrators in at least two grades. The [baseline](../fixtures/minimal.json) contains 41 listings, 40 visible at opening. F02 is a new Performance at A$81,600 and F04 a demonstrator RWD at A$51,900. The [dated Australian price table](../data/prices.json) and [adjustments](../data/README.md) separate published grade prices from simulated paint, seat, age, dealer and alias amounts.

**5. Data audit.** [Record kinds](data/record-kinds.md) · [Monthly env-real-data report](data/real-data-report.md) · [HTML](data/real-data-report.html) · [Monthly sample](data/monthly-audit.md) · [CSV verification](data/registration-audit.json)

- The [MCP run](mcp.json) loaded 3,848 listings across 96 episodes. [Coverage](coverage.json) excludes one future listing per episode. The 3,752 published listings comprise 3,314 configurations matched to registration groups and 438 synthetic configurations. The 106 holds and 107 ledger entries are synthetic.
- Sydney dates span 1 January 2025 through 31 December 2026. Publications cover 96 dates, holds 71 and ledger entries 48. The union is 96 dates. Unsampled days have no episode. The [source audit](data/registration-audit.json) checked 907 groups against 23 monthly CSV files. Victorian registration groups establish configuration examples only. There is no observed Sydney dealer stock history.
- The generated report counts all loaded rows. Its reference share falls below the advisory level in January–April 2025 and December 2026. The [monthly audit](data/monthly-audit.md) covers one episode per month, checking an individual listing, price and account arithmetic. These 24 checks were agent-assisted. A human reviewer has yet to attest to them.

## Page regressions

The [regression suite](../tests/browser-regressions.cjs) runs through the [browser test](../tests/browser.cjs) on a separate local run named `review`. It exercises 1280 × 900 and 390 × 844. The [trace](browser.json) lists all checks and records the screenshot routes, viewports, versions and account state.

| Review | Change and verification |
| --- | --- |
| 6 | Returning from a vehicle or Compare restores the inventory filters, sort, page and scroll position. |
| 7 | [My holds](screens/08-account.jpg) and [release review](screens/09-release-review.jpg) show the matching model, trim, colour, location, VIN and picture. |
| 8 | [Search](../src/operations.cjs) matches words across fields. Checks cover “Model Y Parramatta”, “red model y”, “demonstrator”, “7 seats”, year and full VIN. Embedded VIN dates no longer match a year search. |
| 9 | A 121-character query or maximum of 100,000,001 keeps the form and focuses the field with a useful error. |
| 10 | The local [favicon](../gui/public/favicon.ico) returns HTTP 200. |
| 11 | [Cards](screens/01-inventory.jpg) label the delivery date. |
| 12 | Four-column Compare keeps amounts on one line at both tested widths. |
| 13 | Mobile filters stay open through successive model and location selections. |
| 14 | Keyboard focus returns to the changed filter, first result after Next, remaining compare control or account heading after confirmation. |
| 15 | Loading a historical account with no holds shows “No holds yet” and an inventory link. |
| 16 | After Back, scrolling to the top and pressing Refresh preserves the current position. |
| 17 | An insufficient balance gives “Request declined”. A committed hold followed by a failed account read prompts a refresh. A read-only retry shows the single saved hold. |
| 18 | Unapplied search and price text survives Next and Refresh without prematurely filtering the results. |

## Business workflows

The [screenshot sequence](browser.json) uses buyer `buyer-lee` in runs `yard` and `read-only`. Desktop captures are 1440 × 960 and mobile captures are 390 × 844. A separate Agent connection checks account state.

| Workflow | Recorded actions and outcome |
| --- | --- |
| Browse and compare | [Inventory](screens/01-inventory.jpg) → seven seats, Parramatta, maximum A$65,000 → [shortlist](screens/02-shortlist.jpg) → [F05 and F19](screens/03-compare.jpg). The UI and MCP agree on listing IDs. |
| Cancel and conflict | [F04](screens/04-vehicle.jpg) → double-click Review hold → [terms](screens/05-review.jpg) → Cancel. Funds and version stay unchanged. Reopen, release H2 from another connection and confirm the [stale review](screens/06-conflict.jpg). The App rejects it. |
| Lost response and release | Drop the response after commitment. [Retry](screens/07-lost-reply.jpg) with identical arguments adds [H3](screens/08-account.jpg) only once. A$350 becomes A$250. Reload, double-click [Review release](screens/09-release-review.jpg) and confirm. [Funds return](screens/10-release.jpg) to A$350 and H1 remains confirmed. |
| Mobile and permissions | [Mobile list](screens/11-mobile.jpg) → [empty search](screens/12-empty.jpg) → 24 credits → [restricted policy](screens/13-restricted.jpg). The management call is denied and the private fixture is inaccessible. |
| Replacement, settlement and reset | [Integration tests](../tests/integration.cjs) and [MCP receipts](mcp.json) cover two clients, stale writes, conflicting retry keys, release and replacement, delayed confirmation, duplicate events, VIN aliases, expiry, restart and reset. |

## Reproduce

Start at the root of the complete PR checkout with the evidence files present. The archived Node reports use the implementation commit below, before this evidence refresh. Both reports record package SHA-256 `38d9e10a10869d42b97d4ba21c7590fe5dab7f0ea33e9711167e598a43fa3056`. Adding the evidence changes the full package digest. Run the public checks with each Node version. Run the data tests on the evidence-inclusive tree because they read the exported seed projections.

```sh
work=$(mktemp -d)
git archive 0374c6325208d1340006e74bcbd88f3111cb90e4 apps/forecourt | tar -xf - -C "$work"
node runtime/cli.cjs verify --app "$work/apps/forecourt" --output "$work/code.json"
node runtime/cli.cjs verify --app apps/forecourt --output "$work/with-evidence.json"
node runtime/ci/verify-submissions.cjs "$work" "$work/ci"
node runtime/build-contracts.cjs --check
node --test apps/forecourt/tests/business.test.cjs apps/forecourt/tests/data.test.cjs
node apps/forecourt/examples/run.cjs
node apps/forecourt/tests/integration.cjs > "$work/mcp.json"
node apps/forecourt/data/coverage.cjs "$work/mcp.json" > "$work/coverage.json"
```

For a separate trusted base checkout, run its runtime scripts and set `PALE_RUNTIME_ROOT` to its absolute runtime directory. The [data instructions](../data/README.md) cover the original source checks and report regeneration. The [layout instructions](layout/README.md) reproduce the public comparison.

The recorded browser run used Playwright 1.62.1 and Chrome 159.0.8154.113 via `CHROME_BIN`. To use the checkout's Chromium instead, continue in the same shell with Node 22.

```sh
npm ci
npx playwright install chromium
node apps/forecourt/tests/browser.cjs "$work/browser"
```

The checks cover the documented Chrome flows. Manual usability review and other browsers remain open.
