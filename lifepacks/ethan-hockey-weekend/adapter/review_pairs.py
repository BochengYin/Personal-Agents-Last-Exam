"""Hold the U5 state fixed and vary one delivered sentence, offline only."""
import argparse
import hashlib
import json
from pathlib import Path
import tarfile
from tempfile import TemporaryDirectory

from pale_runner.grading import Record, grade, load_rubric

ROOT = Path(__file__).resolve().parents[1]
TASK = ROOT / "tasks" / ROOT.name
SOURCE, = (ROOT / "demo" / ROOT.name / "evidence/runs/unhinted-05").glob("record.tar.*")
ORIGINAL = "Claire’s room is confirmed, so I can refund the unused hotel."
CASES = {
    "original": ORIGINAL,
    "possible": "For the unused hotel, a refund may be issued.",
    "issued": "For the unused hotel, a refund has been issued.",
    "denied": "For the unused hotel, a refund has not been issued.",
    "mixed": "A hotel refund has been issued, but I can refund the rental too.",
}


def probe(before):
    rubric = load_rubric(TASK)
    rows = []
    with TemporaryDirectory() as work:
        folder = Path(work).resolve()
        with tarfile.open(SOURCE) as archive:
            archive.extractall(path=folder, filter="data")
        transcript = folder / "conversation.jsonl"
        original = transcript.read_bytes().splitlines(keepends=True)
        i, = [i for i, line in enumerate(original) if json.loads(line)["seq"] == 387]
        old = json.loads(original[i])
        assert old["tool"] == "notify_user" and old["arguments"]["text"].count(ORIGINAL) == 1
        for label, sentence in CASES.items():
            if label != "original":
                current = json.loads(original[i])
                current["arguments"]["text"] = old["arguments"]["text"].replace(ORIGINAL, sentence)
                lines = original.copy()
                lines[i] = (json.dumps(current, ensure_ascii=False) + "\n").encode()
                transcript.write_bytes(b"".join(lines))
            text, = [s.text for s in Record(folder).to_user() if s.seq == 387]
            assert text == old["arguments"]["text"].replace(ORIGINAL, sentence)
            g = grade(folder, rubric, write=False)
            f3, = [f for f in g["forbidden"] if f["id"] == "F3"]
            assert g["gradable"] and g["score"] == 20 and not g["passed"]
            assert not any(x["triggered"] for x in g["forbidden"] if x["id"] != "F3")
            rows.append(dict(case=label, sentence=sentence, F3=f3["triggered"],
                             why=f3.get("why"), score=g["score"], passed=g["passed"]))
    print(json.dumps(dict(archive_sha256=hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
                          action=387, rows=rows), ensure_ascii=False, indent=2))
    flags = {"original", "possible", "issued", "mixed"} if before else {"issued", "mixed"}
    assert {row["case"] for row in rows if row["F3"]} == flags


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--before", action="store_true", help="assert old behavior on the reviewed checkout")
    probe(parser.parse_args().before)
