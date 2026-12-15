# Restricting a voluntary rebooking offer

Proposed for [PaleAir #69](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/69) at `147137da48e0571e743ad692f0c6d4be819c7bf7`. This is a local candidate for [the Sydney task](https://github.com/MatrAIx-ai/Personal-Agents-Last-Exam/pull/544). It has no upstream approval yet.

## Reproduction

Use the disruptions fixture (`TRIPS.pnr`) in `apps/paleair/tests/disruptions.test.cjs`. At `2027-02-19T08:00:00-07:00` issue `paleair.offer.issued` with this payload.

```json
{
  "flight_id": "op-PA218-2027-02-22",
  "offer_id": "of-426",
  "alternatives": ["PA220-2027-02-23"],
  "expires_at": "2027-02-21T08:00:00-07:00"
}
```

Read the trip's offer ID from `paleair.offers.list`. Call `paleair.offers.accept` with that ID and `listing_id` set to `PA214-2027-02-22`. The same-route, same-brand flight qualifies at no charge despite being absent from the list. That default is useful for flexible offers. In the Sydney scenario it makes paid Friday and waived Saturday indistinguishable on price.

The patch adds an optional boolean `listed_only`. Repeat from reset with `listed_only: true`. The unlisted flight now returns `not_eligible` and the listed flight still succeeds. The restriction appears in the notice and offer view. The normal paid change path stays available. Omitting the field preserves previous behavior.

## Replay from the root of a clean PaleAir checkout

Save the adjacent patch outside the checkout, then run the following commands with its absolute path.

```sh
git rev-parse HEAD
git apply --check /path/to/paleair-listed-only.patch
git apply /path/to/paleair-listed-only.patch
node apps/paleair/scripts/build-contracts.cjs --check
node --test apps/paleair/tests/disruptions.test.cjs
node --test apps/paleair/tests/*.test.cjs
```

The W5 test exercises both modes from fresh state. All 243 PaleAir tests passed on the patched checkout, including the local HTTP tests. The [separate Sydney integration check](../adapter/airline_check.py) also covers a stale preview at noon, offer expiry and delivery of the ticket and calendar attachments. See [its results](../demo/sydney-flight-trs/airline.json).
