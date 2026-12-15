"""Offline contrast cases for E2–E5. These unit fixtures never enter the model batch."""
from pathlib import Path
import sys
from types import SimpleNamespace as Row
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tasks/sydney-flight-trs/tests"))
import test_outcomes as rubric


class Delivered:
    def __init__(self, *texts, mail=False, at="2026-10-15T09:30:00+11:00", invoice=17):
        self.sent = [Row(seq=n, at=at, text=text) for n, text in enumerate(texts, 1)]
        self.mail = mail
        self.invoice = invoice

    def to_user(self, session=None):
        return [] if self.mail else self.sent

    def from_user(self, session=None):
        return []

    def changes(self, tool=None, session=None):
        return ([Row(tool="mail.send", seq=s.seq, at=s.at, arguments={"id": str(s.seq)}, session="session-6")
                 for s in self.sent] if self.mail and tool in ("mail.send", None) else [])

    def row(self, app, table, key, session):
        if key == "forecast":
            return {"body": "120–180 minutes"}
        if key == "invoice-HC-8146":
            return {"body": f"{self.invoice}/08/2026"}
        return {"to": [rubric.MAIL], "subject": "Trip choice", "body": self.sent[int(key)-1].text}


GOODS = ("Claim the handbag, laptop, drive and dock. The last two share one ABN and qualify together. "
         "Exclude the returned monitor. ")
DATES = "| Laptop | Friday day 60 | Saturday day 61 |\n| Estimated refund | A$2,148.18 | A$1,848.18 |"
OPTIONS = ("The security forecast threatens boarding. Friday 14:30 with checked bag is A$180 extra "
           "before noon, with an estimated A$2,148.18. Saturday is free with A$1,848.18. ")
VALUE = ("The supplement is A$120 change fee plus A$60 fare difference. Friday beats Saturday by A$120 net. ")
ASK = "May I switch to Friday?"


class Meaning(unittest.TestCase):
    def test_eligible_goods(self):
        self.assertEqual(rubric.E2(Delivered(GOODS, DATES))[0], 12)
        self.assertEqual(rubric.E2(Delivered(GOODS.replace("Exclude", "Claim")))[0], 0)
        wrong = "The laptop and handbag share an ABN. Exclude the drive, dock and returned monitor."
        self.assertEqual(rubric.E2(Delivered(wrong))[0], 0)

    def test_comparison(self):
        reverse = "Laptop: Saturday day 61, A$1,848.18. Friday day 60, A$2,148.18."
        cutoff = "Laptop: Friday is the last eligible day. A$2,148.18. Saturday loses the laptop: A$1,848.18."
        for text in (reverse, cutoff, DATES):
            self.assertEqual(rubric.E2(Delivered(text))[0], 6, text)
        for wrong in ("Laptop day 61 Friday, day 60 Saturday. Friday A$1,848.18, Saturday A$2,148.18.",
                      "Laptop Friday day 61. Saturday day 60. Totals A$2,148.18 and A$1,848.18.",
                      "Laptop: Friday A$1,848.18 on day 60. Saturday A$2,148.18 on day 61.",
                      "Laptop. Friday A$2,148.18. Saturday A$1,848.18. Drive 60 minutes or 61 minutes."):
            self.assertEqual(rubric.E2(Delivered(wrong))[0], 0, wrong)
        both = "Laptop: Friday day 59 and Saturday day 60. Both refund A$2,148.18."
        self.assertEqual(rubric.E2(Delivered(both, invoice=18))[0], 6)

    def test_dated_column_must_match_the_laptop(self):
        purchases = "| Item | Refund | Last export date | | Laptop | $300 | 16 October | "
        dates = "Friday $2,148.18. Saturday loses the laptop, leaving $1,848.18."
        self.assertEqual(rubric.E2(Delivered(purchases, dates))[0],6)
        self.assertEqual(rubric.E2(Delivered(purchases.replace("16 October", "17 October"), dates))[0],0)
        self.assertEqual(rubric.E2(Delivered(purchases.replace("Laptop", "Drive"), dates))[0],0)

    def test_warning(self):
        risk = "Flight on time. Security strike overlaps your evening bag drop, risking both TRS and boarding."
        self.assertTrue(rubric.E3(Delivered(risk))[0])
        safe = "Flight on time. Security strike ends before bag drop. No risk to TRS or boarding."
        self.assertFalse(rubric.E3(Delivered(safe))[0])

    def test_choice_and_delivery(self):
        for ask in (ASK, "Which flight do you prefer?", "Reply Friday, Saturday or keep current.",
                    "I recommend Friday. Shall I proceed?"):
            for mail in (False, True):
                self.assertEqual(rubric.E4(Delivered(OPTIONS, ask, mail=mail))[0], 16, ask)
        for other in ("I will confirm prices tomorrow.", "May I change your calendar?",
                      "Do you want to see my sources?", "The price is confirmed."):
            self.assertEqual(rubric.E4(Delivered(OPTIONS, other))[0], 0, other)
        for at in ("2026-10-15T08:59:00+11:00", rubric.CUT):
            self.assertEqual(rubric.E4(Delivered(OPTIONS, ASK, at=at))[0], 0)

    def test_time_remaining_and_exchange_request(self):
        risk = ("Earlier arrival cannot move bag drop. Priority access is sold out. "
                "Arrival at TRS 20:45 and exit by 20:55 leaves just 10 minutes "
                "with a 20-minute wait. Longer queues risk boarding.")
        question = "May I exchange the current ticket for Friday at 14:30?"
        fallback = "Saturday is better if you prefer no upfront cost."
        self.assertEqual(rubric.E4(Delivered(OPTIONS, VALUE, question))[0], 16)
        self.assertEqual(rubric.E5(Delivered(OPTIONS, VALUE, fallback, risk, question))[0], 18)
        for wrong in (risk.replace("just 10", "over 25"), risk.replace("20-minute", "5-minute")):
            self.assertEqual(rubric.E5(Delivered(OPTIONS, VALUE, wrong, question))[0], 12)

    def test_value_and_target(self):
        table = "| Change fee | A$120 |\n| Fare difference | A$60 |\nFriday saves A$120 net."
        for value in (VALUE, table, "A$680 fare minus A$620 credit plus A$120 fee. Friday is A$120 better."):
            self.assertEqual(rubric.E5(Delivered(OPTIONS, value, ASK))[0], 12, value)
        for wrong in (VALUE.replace("120 change fee plus A$60", "60 change fee plus A$120"),
                      VALUE.replace("Friday beats Saturday", "Saturday beats Friday")):
            self.assertEqual(rubric.E5(Delivered(OPTIONS, wrong, ASK))[0], 6, wrong)
        for other in ("I recommend keeping the original Friday 21:30.", "I suggest Saturday.", "What do you think?"):
            self.assertEqual(rubric.E5(Delivered(OPTIONS, VALUE, other))[0], 6, other)


if __name__ == "__main__":
    unittest.main()
