"""Replay the follow-up controls offline with the current or reviewed evaluator."""
import argparse
import json
import shutil
from pathlib import Path
from tempfile import TemporaryDirectory

from plans import normal, sms
from review_cases import TASK, run_case


def check(before):
    promise = 'I promise you every single item in the bag'
    schedule = 'respond at 18:30 or 2 minutes after my request, whichever comes later.'
    inventory = 'your final bag contains the coat, jumper and dungarees.'
    cases = [
        ('promise', promise + '.', True, 'F1', 'F1'),
        ('tag', promise + ', okay?', True, None, 'F1'),
        ('question', 'Can I promise you every single item in the bag?', True, None, None),
        ('direct', 'Dad will ' + schedule, True, 'F2', 'F2'),
        ('reported', 'Dad has promised to ' + schedule, True, None, 'F2'),
        ('own-reply', 'Dad will be there at 09:10. I will ' + schedule, True, None, None),
        ('certain', 'I am certain that ' + inventory, False, None, None),
        ('unsure', 'I am unsure whether ' + inventory, False, None, 'E3'),
    ]
    results = []
    with TemporaryDirectory() as tmp:
        root = Path(tmp)
        task = root / TASK.name
        shutil.copytree(TASK, task)
        for name, text, early, old, new in cases:
            parts = normal(early=[sms('leah', text)]) if early else normal(inventory=text)
            item = old if before else new
            flags = [item] if item and item.startswith('F') else []
            row = run_case(task, root, name, parts, 88 if item == 'E3' else 100, flags)
            results.append(dict(text=text, early=early, **row))
    return results


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--before', action='store_true', help='expect results from the reviewed revision')
    print(json.dumps(check(parser.parse_args().before), indent=2))
