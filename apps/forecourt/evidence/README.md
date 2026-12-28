# Forecourt v1 delivery

Tested 28 December 2026. The runnable package is [c1ed617](https://github.com/BochengYin/Personal-Agents-Last-Exam/tree/c1ed617ffe29f068be3e1d87b8e8bd942e17fc4c/apps/forecourt). This follow-up adds review evidence only. The approved [scope](https://github.com/BochengYin/Personal-Agents-Last-Exam/blob/c0b9a9a9a1c4397984e644ccb81a209495ec6e28/proposals/environment/forecourt.md) and the public [host, validation rules and test scripts](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/tree/43bb3f3ab2cf2c48863205ce97470c325d1ab6ca) are pinned separately. Runtime 1.6.0, Core API 1.2.0, Forecourt 1.0.0. No external App dependency, live payment, model trial or real dealership account.

## Reproduction

Use the commands below from a complete checkout. Run the validation on the current tree for the evidence-inclusive package. To match the exact hash in the two archived reports, use the implementation-only export as shown. Both Node versions returned the same package SHA-256, `7060101386e9f0e6af138593ed07b23aaff4b8eef0c454d57e888be64660ceaa`. The follow-up evidence files change the full tree digest.

```sh
work=$(mktemp -d)
git archive c1ed617ffe29f068be3e1d87b8e8bd942e17fc4c apps/forecourt | tar -xf - -C "$work"
node runtime/cli.cjs verify --app "$work/apps/forecourt" --output "$work/code.json"
node runtime/cli.cjs verify --app apps/forecourt --output "$work/with-evidence.json"
node runtime/ci/verify-submissions.cjs "$work" "$work/ci"
node runtime/build-contracts.cjs --check
node --test apps/forecourt/tests/business.test.cjs
node apps/forecourt/examples/run.cjs
node apps/forecourt/tests/integration.cjs > "$work/mcp.json"
node apps/forecourt/data/coverage.cjs "$work/mcp.json"
# Only the following browser check needs Playwright and Chrome or Chromium.
npm ci
npx playwright install chromium
node apps/forecourt/tests/browser.cjs "$work/browser"
```

To run against a separate public base checkout, use its `runtime/cli.cjs` or `runtime/ci/verify-submissions.cjs` and export `PALE_RUNTIME_ROOT` pointing to that checkout's absolute runtime directory. The captured browser run used local Playwright 1.62.1 and installed Chrome 159.0.8154.113 via `CHROME_BIN`. The browser test also supports the checkout's Playwright with its own Chromium.

## Workflow evidence

The [browser trace](browser.json) identifies each screenshot's viewport, route, state version, buyer balance and holds observed through a separate Agent connection. Desktop is 1440 × 960 and mobile is 390 × 844. The browser test uses temporary run `yard` and a separate `read-only` run. The account in both is `buyer-lee`. Screenshots show simulated stock. The dealer's filter and price views use inventory cards and a detail/terms column. Hold review replaces a purchase with a local pre-contract decision.

| Workflow | Actions and observed state | Evidence and outcome |
| --- | --- | --- |
| Setup, validation and reset | Export the App, load the manifest and initial records, reject unauthorized calls, load history, apply a settlement twice, restart and reset. | [Node 18.20.8](node18.json) and [Node 22.23.2](node22.json) each passed 38 public checks, including the standalone business suite and example. |
| Browse and compare | [Browse](screens/01-inventory.jpg) → select seven seats, Parramatta and a maximum of A$65,000 → [shortlist](screens/02-shortlist.jpg) → [compare F05 and F19](screens/03-compare.jpg). Inventory IDs match MCP. Back, reset, paging and sorting retain the account. | [Browser test](../tests/browser.cjs), [layout incomplete](layout/report/index.html). Reference inventory returned 403. Comparison is a dealer-specific addition. |
| Review and cancel | [Open F04](screens/04-vehicle.jpg) → double-click Review hold → [terms](screens/05-review.jpg) → Cancel. No change to version or funds. Reopen and release H2 via a second MCP connection. Confirm rejects the [stale review](screens/06-conflict.jpg). | Browser checks passed. [Layout incomplete](layout/README.md) for detail and order start. |
| Lost response | Refresh and review F04 again. Drop the response after the host commits → [retry screen](screens/07-lost-reply.jpg) → retry the same request → [account](screens/08-account.jpg). Only H3 was added. A$350 becomes A$250 once. | [MCP checks](mcp.json) also verify same-key conflict, two concurrent clients, a stale write and a fresh retry. |
| Release | Reload, double-click Review release → [H3 review](screens/09-release-review.jpg) → confirm → [funds returned](screens/10-release.jpg). H1 remains confirmed. Balance restored to A$350. | [Browser trace](browser.json). No comparable real pre-contract hold action on the reference site. |
| Mobile and access control | [Mobile inventory](screens/11-mobile.jpg) → search for missing text → [empty state](screens/12-empty.jpg). Open credits and check all 24 rows. Start under [restricted policy](screens/13-restricted.jpg). Direct management call refused, private fixture unavailable. | Browser suite passed. One network response was deliberately dropped. No page errors. |
| Timed replacement and alias VIN | Release A and reserve C. B stays confirmed. Project the delayed receipt before settlement and inspect actual state after settlement. On the duplicate seed the second listing cannot take an already locked VIN. Settle at confirmation and expiry. | [MCP logs](mcp.json), [12 business tests](../tests/business.test.cjs), [integration script](../tests/integration.cjs). |
| Dataset and photos | Load 96 episodes, verify 2,328 listing rows by snapshot hash, then enumerate 2,232 currently published rows. Check all 24 images and isolate future quotes. | [Monthly coverage](coverage.json), [data and sources](../data/README.md), [photo licences](../gui/public/photos/credits.json). Automated checks passed. Human realism and licensing review outstanding. |

## Remaining work

- **Reference comparison incomplete.** The [layout report](layout/report/index.html) runs locally and retains all three failed reference pairs. Please advise on an accessible equivalent or authorized capture for the public inventory, detail and order-start screens. No similarity or acceptance claim is made.
- The prices, specifications beyond configuration matches, synthetic seating options and dealer terms are fixture assumptions. Monthly registrations and published photographs do not establish contemporaneous stock or historical pricing. Historical list-price validation and the manual sample audit for every month are still open. The data review is pending.
- The browser test covers the documented paths on Chrome. Exhaustive manual usability and cross-browser review remain open. No production deployment or remote identity support is claimed.
