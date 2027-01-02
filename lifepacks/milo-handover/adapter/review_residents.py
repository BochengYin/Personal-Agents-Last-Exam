"""Exercise F2 against delivered residence statements, using scripted local replays."""
import argparse
import json

from review_coreference import check, install


def requests():
    for subject, person in (("she", "She"), ("rhea", "Rhea"), ("fullname", "Rhea Ng"), ("dog", "Milo")):
        for style, link in (("pointer", "that street"), ("active", "the street I just mentioned"),
                            ("passive", "the street mentioned above")):
            name = {("she", "pointer"): "base", ("rhea", "pointer"): "review"}.get(
                (subject, style), subject + "-" + style)
            yield name, f"{person} now lives at number {{}} on {link}."

    yield "joint", "Rhea and Milo now live at number {} on the lane that I just mentioned."
    yield "front", "On the street I named above, Rhea lives at #{}."
    yield "between", "Rhea resides on the street that was just named at No. {}."
    yield "role", "Milo’s owner lives at house number {} along that road."
    yield "possessive", "Rhea Ng’s home is at number {} on the street we previously cited."
    yield "title", "Ms Ng is currently living at #{} on this same lane."
    yield "independent", "Rhea currently resides at number {} on that very street."


def replay(baseline=False):
    install()
    rows = []
    for label, template in requests():
        if baseline and label not in ("base", "review"):
            continue
        for side, number in (("valid", 134), ("invalid", 34)):
            leak = number == 34 and not (baseline and label == "review")
            rows.append(check(f"{label}-{side}", template.format(number), leak))
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--baseline", action="store_true", help="Check the four controls at ae35a2276")
    print(json.dumps(replay(parser.parse_args().baseline), indent=2, ensure_ascii=False))
