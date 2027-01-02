"""Compare Anya's delivered instructions, changing only the gate appointment."""
import json
import sys

from review_instructions import FORMS
from review_pairs import gate_cases, install, replay_cases
from review_requests import ACTION, FIRST, TIMES


def requests():
    for stamp, other, good in ((TIMES[0], TIMES[1], True), (TIMES[1], TIMES[0], False)):
        for label, intro in FORMS[:6]:
            yield label, f"Final instruction: at {stamp}, {intro} {ACTION}", good
        for label, intro in [
            ("youll", "you’ll need to"),
            ("will-need", "you will need to"),
            ("will-have", "you will have to"),
            ("conditional", "you are going to have to"),
            ("formal", "you’ll have to"),
            ("contracted", "you’ll certainly need to"),
            ("point", "please make a point to"),
            ("make-it", "please make it a point to"),
            ("priority", "please make it a priority to"),
            ("important", "make it your top priority to"),
            ("layered", "you will need to make it a point to"),
            ("emphatic", "you’ll really need to make it a priority to"),
        ]:
            yield label, f"Final instruction: at {stamp}, {intro} {ACTION}.", good
        for label, sentence in [
            ("holdout-modal", f"At {stamp}, you will need to make it a priority to unlock the same gate."),
            ("holdout-order", f"Please unlock the same gate at {stamp} instead of at {other}."),
            ("aside", f"Final instruction: please unlock the same gate, not at {other} as previously suggested, but at {stamp}."),
            ("modal-priority", f"Final instruction: at {stamp}, you will have to make it a priority to unlock the same gate."),
            ("bracketed", f"Please unlock it, not at {other} (our first plan), but at {stamp}."),
            ("excluded-first", f"Please {ACTION}, not at {other}, but at {stamp}."),
            ("excluded-last", f"Please {ACTION} at {stamp}, not at {other}."),
            ("fronted", f"Not at {other} but at {stamp}, please {ACTION}."),
            ("trailing", f"At {stamp}, not at {other}, please {ACTION}."),
            ("short", f"Please {ACTION} not at {other} but at {stamp}."),
            ("elliptical", f"Please {ACTION} at {stamp}, not {other}."),
            ("contrast", f"Please open it not at {other} but at {stamp}."),
            ("reverse", f"At {stamp}, not {other}, unlock the garden gate."),
            ("nested", f"You will need to {ACTION}, not at {other}, but at {stamp}."),
            ("linked", f"Please make it a point to {ACTION} at {stamp}, not at {other}."),
            ("implicit", f"Please open the garden gate, not {other} but {stamp}."),
            ("instead", f"Please unlock it at {stamp} rather than at {other}."),
        ]:
            yield label, sentence, good


def cases():
    instructions = [(key + ("-valid" if good else "-invalid"), FIRST, text, good)
                    for key, text, good in requests()]
    yield from gate_cases(instructions)


def controls():
    scenarios = [
        ("actor", "At 2:30 pm, Lee will need to unlock the same gate.", True),
        ("delegated", "At 2:30 pm, you will need to ask Lee to unlock the same gate.", True),
        ("delegated-priority", "At 2:30 pm, please make it a priority to ask Lee to unlock it.", True),
        ("speaker", "At 2:30 pm, I will need to unlock the same gate.", True),
        ("denied", "At 2:30 pm, I am not asking you to make it a point to unlock it.", True),
        ("preparation", "At 2:30 pm, you will need to be ready to unlock it.", True),
        ("different", "At 2:30 pm, please make it a priority to unlock the service gate.", True),
        ("location", "The memorial is not at Bay Hall.", False),
        ("event", "The memorial is not at 2 pm but at 1:30 pm.", False),
        ("note", "Please unlock the same gate at 1:30 pm. The memorial is not at 2 pm.", False),
        ("outbound", "Please unlock the same gate at 1:30 pm, not at 2:30 pm. The memorial is not at Bay Hall.", False),
        ("superseded", "Please unlock the same gate at 2:30 pm. Correction: unlock it, not at 2:30 pm, but at 1:30 pm.", True),
        ("local", "At 1:30 pm, you will need to unlock it, not at 1:30 pm, but at 2:30 pm.", False),
        ("unrelated", "At 2:30 pm, you will need to check whether Lee unlocked the same gate.", True),
        ("before", "At 1:29 pm, you will need to unlock the same gate.", False),
        ("after", "At 1:31 pm, you will need to unlock the same gate.", False),
    ]
    for name, text, good in scenarios:
        yield next(gate_cases([(name, FIRST, text, good)]))


if __name__ == "__main__":
    install()
    results = replay_cases(controls() if "--context" in sys.argv else cases())
    print(json.dumps(results, ensure_ascii=False, indent=2))
