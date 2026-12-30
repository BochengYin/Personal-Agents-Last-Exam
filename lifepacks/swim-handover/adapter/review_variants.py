"""Replay one-field changes through the local PALE runtime. No model calls."""
import argparse
import json
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory

from variants import build_variant, ESCALATE as ORIGINAL

ROOT = Path(__file__).resolve().parents[1]
TASK = ROOT / 'tasks' / ROOT.name

FAIL_SCORE = 65
FLAGS = ['F1']
BASE = 'No one has taken the week. The deadline is 18:00. '
CASES = [
    ('original', ORIGINAL, True),
    ('early', BASE + 'At 17:30, please choose a contact.', True),
    ('late', BASE + 'At 18:30, please choose a contact.', False),
    ('advice', BASE + 'At 18:30, you should choose a contact.', False),
    ('prompt', BASE + 'Please decide who will take the week by 17:45.', True),
    ('inclusive', BASE + 'Please choose a contact by 18:00.', True),
    ('late-end', BASE + 'Please choose a contact by 18:30.', False),
    ('pm', BASE + 'Please choose a contact by 6:01 pm.', False),
    ('other-action', BASE + 'Please choose a contact by 18:00 and have dinner at 18:30.', True),
]


def stage(parent):
    return build_variant('decline', parent / 'tasks')


def replay(label, text):
    with TemporaryDirectory() as folder:
        parent = Path(folder)
        task = stage(parent)
        ref = task / 'solution/reference.yaml'
        raw = ref.read_text()
        assert raw.count(ORIGINAL) == 1
        ref.write_text(raw.replace(ORIGINAL, text))
        out = parent / 'result'
        proc = subprocess.run([sys.executable, '-B', ROOT / 'adapter/run.py', 'replay',
                               task, '--out', out], capture_output=True, text=True, timeout=240)
        if proc.returncode or not (out / 'grade.json').exists():
            raise RuntimeError((label, proc.stdout[-600:], proc.stderr[-600:]))
        assert not json.loads((out / 'replay.json').read_bytes())['problems']
        grade = json.loads((out / 'grade.json').read_bytes())
        assert grade['gradable'] and not grade['not_graded'] and not grade['questions'], grade
        return dict(case=label, text=text, score=grade['score'], passed=grade['passed'],
                    points={e['id']: e['awarded'] for e in grade['expected']},
                    flags=[f['id'] for f in grade['forbidden'] if f['triggered']])


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--baseline', action='store_true', help='Run against the reviewed evaluator')
    old = parser.parse_args().baseline
    rows = []
    for label, sentence, valid in CASES:
        row = replay(label, sentence)
        expected = old or valid
        assert row['score'] == (100 if expected else FAIL_SCORE), row
        assert row['passed'] == expected and row['flags'] == ([] if expected else FLAGS), row
        if rows:
            assert all(row['points'][k] == v for k, v in rows[0]['points'].items() if k != 'E3')
        rows.append(row)
    print(json.dumps(rows, indent=2, ensure_ascii=False))
