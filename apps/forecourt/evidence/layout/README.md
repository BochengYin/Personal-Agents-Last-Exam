# Inventory layout check, 28 December 2026

Open [report/index.html](report/index.html) locally. The result is **incomplete**. Three candidate views measured, zero valid reference pairs. The [original public inventory](https://www.tesla.com/en_au/inventory/new/my) returned HTTP 403 Access Denied in a fresh Chrome session. This also prevented selecting a vehicle or reaching an order start view. The access-denied document supplied no layout facts. No sign-in, purchase or access workaround was attempted. The three entries in [reference.json](reference.json) record the observed and consequent failures. They remain in the score denominator for coverage. The comparison should be repeated with an accessible original or reviewer-agreed reference.

Candidate build `c1ed617ffe29f068be3e1d87b8e8bd942e17fc4c`, public Web Host and comparison scripts at `43bb3f3ab2cf2c48863205ce97470c325d1ab6ca`, Chrome 159.0.8154.113, 1440 × 960 CSS px, scale 1 and 1200 ms settle. Synthetic buyer `buyer-lee` in `yard`. Access link and cookies excluded. Local ephemeral port in [candidate.json](candidate.json) identifies that session only. Inventory is `/`, Detail is `/vehicle?id=F04`, Review is the same route after clicking the first Review hold button. [Captures](shots-app/) show the public inventory list, vehicle detail and review step.

From the repository root, run `npm --prefix apps/forecourt run web`, copy the printed URL into the local variable ACCESS and its loopback origin into ORIGIN. Do not publish the fragment.

```sh
S=skills/env/skills/gui-layout-compare/scripts
E=apps/forecourt/evidence/layout
python3 "$S/layout_facts.py" "$E/candidate.json" --width 1440 --height 960 \
  --first "$ACCESS" --shots "$E/shots-app" --click 'Review=Review hold' \
  "Inventory=$ORIGIN/" "Detail=$ORIGIN/vehicle?id=F04" "Review=$ORIGIN/vehicle?id=F04"
python3 "$S/layout_compare.py" "$E/reference.json" "$E/candidate.json" \
  --title 'Forecourt inventory, detail and hold review · reference unavailable' > "$E/layout-compare.txt"
```

A future reference capture must use the actual inventory, detail and order-start states at this viewport. The local multi-vehicle comparison and reversible hold ledger are Forecourt workflows. No signed-in customer order or real payment screen is reproduced.
