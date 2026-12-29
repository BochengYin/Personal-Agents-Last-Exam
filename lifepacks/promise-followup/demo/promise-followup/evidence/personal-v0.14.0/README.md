# Isolating the language changes

Version 0.14.0 is an offline comparison. There was no new model attempt. The [same ten states](../language/d660k-replay.json) from the 0.13.0 development pair scored identically at all five openings for both conditions. Of 138 hashed inputs, only the version in task.toml and the communication recognizer changed. The [comparison](../language/d660k-compare.json) also checks the runtime, dependencies, opening text, points, flags and pass status. The [phrase tests](report-checks.json) and [earlier cases](../language/README.md) cover the intended corrections.

## Reproduce the comparison

First run the [language replay](../language/README.md#reproduction) from the current package. With the same package path, adapter and Git checkout, assemble the intermediate version from the archived task. The only evaluated changes are the version label and matcher.

```bash
A=$E/development/d660k
REV=$(node -p "require('$A/manifest.json').revision")
D=$(mktemp -d)
git -C "$R" archive "$REV" lifepacks/promise-followup | tar -x -C "$D"
U=$D/lifepacks/promise-followup
T=$U/tasks/promise-followup
cp "$P/tasks/promise-followup/tests/commitments.cjs" "$T/tests/"
python3 - "$U" "$T" <<'PY'
from pathlib import Path
import sys
for f in [Path(sys.argv[1])/'manifest.json',Path(sys.argv[2])/'task.toml']:
    f.write_text(f.read_text().replace('0.13.0','0.14.0'))
PY
node "$S/manifest.cjs" "$U"
node "$S/to-harbor.cjs" "$T" --out "$D/plain"
node "$S/to-harbor.cjs" "$T" --out "$D/hinted" --hinted
node "$P/authoring/verify-upgrade.cjs" "$A" "$D/plain" "$D/hinted" \
  "$E/language/d660k-replay.json" "$U" | cmp - "$E/language/d660k-compare.json"
```
