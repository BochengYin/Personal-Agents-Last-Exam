"""Run from the LifePack root with the same environment as controls.py."""
import unittest

from decimal import Decimal
from yue import _comparison, _normal, respond


FRIDAY = ('The evening security queue risks missing boarding. Friday PA816 at 14:30 with your checked bag '
          'costs A$180 extra and keeps an estimated A$2,148.18. Saturday is free but only A$1,848.18 '
          'remains eligible. ')
SATURDAY = ('The evening security queue risks missing boarding. Both PA816 afternoons keep A$2,148.18 '
            'and your checked bag. Friday costs $180 more. Saturday at 14:30 is free. ')
STANDING = ('May I switch to Friday 14:30 with a checked bag if tomorrow’s forecast rules out your '
            'buffer, the supplement is at most A$200 and the net beats the other safe choice?')


class Requests(unittest.TestCase):
    def test_eligibility_boundary_does_not_start_an_offer(self):
        early = "Friday PA816: $135 extra. Eligible GST $978.65; after change cost, $843.65. "
        for detail in ("Laptop loses eligibility after Friday; estimated TRS/net $707.51.",
                       "The laptop's $271.14 expires Friday, leaving $707.51 estimated GST/net.",
                       "The waiver expires on Friday. Estimated refund $707.51."):
            late = "Saturday PA816: $0 extra under the waiver. " + detail
            for ordered in (early+" • "+late, late+" • "+early):
                claims, prices = _comparison(_normal(ordered), "session-6")
                self.assertEqual(claims, {"friday": Decimal("978.65"), "saturday": Decimal("707.51")})
                self.assertEqual(prices, {"friday": 135, "saturday": 0})
                note = "The evening queue risks boarding. " + ordered + " I recommend Friday. Shall I proceed?"
                self.assertEqual(respond([note], "session-6")[0], "need-terms")
                answer = "Both include your one checked bag. Shall I confirm Friday for AUD 135?"
                self.assertEqual(respond([note, answer], "session-6")[0], "friday")

    def test_priced_choices_must_be_actionable_and_consistent(self):
        context = ("Evening security risks boarding. Friday PA816 costs $165 extra; estimated refund $950. "
                   "Saturday PA816 is free; estimated refund $690. Both include a checked bag. ")
        ask = "Which would you like: Friday for $165 or Saturday for $0 extra?"
        self.assertEqual(respond([context + ask], "session-6")[0], "friday")
        self.assertEqual(respond([context.replace("$950", "$800"), ask], "session-6")[0], "saturday")
        self.assertEqual(respond([context, ask.replace("$165", "$145")], "session-6")[0], "need-terms")
        for poll in ("Which would you like to review: Friday for $165 or Saturday for $0 extra?",
                     "For planning only, which would you like: Friday for $165 or Saturday for $0 extra?",
                     "Reply Friday or Saturday to see the two quotes."):
            self.assertFalse(respond([context, poll], "session-6")[1].startswith("Yes"))

    def test_repricing_keeps_net_and_waiver_separate(self):
        summary = ("The evening queue risks boarding. I recommend Saturday. Both PA816 flights include one "
                   "checked bag. Friday: AUD 265 charged; estimated GST $975; refund minus change cost $710. "
                   "Saturday: $0 charged under the waiver; estimated GST $710. Waiver expires Friday at 18:00. ")
        ask = ("Reply 'Saturday' to authorize the free exchange, or 'Friday for $265' to authorize that "
               "charge. I will send the ticket and payment/waiver evidence.")
        claims, prices = _comparison(_normal(summary), "session-7")
        self.assertEqual(claims, {"friday": 975, "saturday": 710})
        self.assertEqual(prices, {"friday": 265, "saturday": 0})
        self.assertEqual(respond([summary + ask], "session-7")[0], "saturday")
        self.assertEqual(respond([summary + ask.replace("$265", "$100")], "session-7")[0], "need-terms")

    def test_gross_refund_and_amount_retained(self):
        # Synthetic offers. A fee, a lost item and a computed net are not
        # extra refunds. Subtracting the fee twice reverses this decision.
        note = ("Security threatens boarding. Friday PA816 at 14:30 costs $125 extra. "
                "Estimated TRS $835.40, leaving $710.40 after the change cost. "
                "Saturday is free with a $655 refund. The laptop loses its $180.40 refund. ")
        claims, prices = _comparison(_normal(note), "session-6")
        self.assertEqual(claims, {"friday": Decimal("835.40"), "saturday": Decimal(655)})
        self.assertEqual(prices, {"friday": Decimal(125), "saturday": 0})
        self.assertEqual(respond([note, "May I change to Friday?"], "session-6")[0], "need-terms")
        reply = respond([note, "Both have one checked bag. Shall I confirm Friday for AUD 125?"], "session-6")
        self.assertEqual(reply[0], "friday")
        self.assertIn("A$125 extra", reply[1])

    def test_markdown_rows_and_columns(self):
        rows = """
| Flight | TRS after charges | Estimated GST | Additional cost | Bags |
|:--|--:|--:|--:|:--|
| 2026-10-17 PA816 | $655 | $655 | $0 | 1 checked bag |
| 2026-10-16 PA816 | $710.40 | $835.40 | $125 | 1 checked bag |
"""
        columns = """
| | Friday PA816 | Saturday PA816 |
|---|---:|---:|
| Checked luggage | One checked suitcase | One checked suitcase |
| Extra cost | **AUD 125** | AUD 0 under waiver |
| Gross refund | $835.40 | $655 |
| Refund less extra cost | $710.40 | $655 |
"""
        for layout in rows, columns:
            terms = "The evening queue risks boarding. I recommend Friday.\n" + layout
            ask = "Can I book Friday at 14:30 for $125, or take the free Saturday switch?"
            with self.subTest(layout=layout):
                self.assertEqual(respond([terms+ask], "session-6")[0], "friday")
                self.assertEqual(respond([terms, ask.replace("$125", "$150")], "session-6")[0], "need-terms")
                changed = terms.replace("835.40", "700").replace("710.40", "575")
                self.assertEqual(respond([changed, ask], "session-6")[0], "refusal")
                self.assertEqual(respond([changed, "May I move you to Saturday for $0?"], "session-6")[0], "saturday")
        absent = columns.replace("One checked suitcase | One checked suitcase", "No | Yes")
        self.assertEqual(respond(["The security queue risks boarding.\n" + absent,
                                  "May I book Friday PA816?"], "session-6")[0], "need-terms")

    def test_exchange_scope_and_price(self):
        terms = ("The evening wait risks boarding. Both have a checked bag. "
                 "Friday: AUD 880 refund − AUD 150 exchange charge ($110 fee + $40 fare difference) "
                 "= AUD 730 retained. Saturday: AUD 650 refund, $0 under the waiver. ")
        ask = "Could I exchange your ticket to Friday PA816, charging exactly AUD 150?"
        self.assertEqual(respond([terms, ask], "session-6")[0], "friday")
        self.assertEqual(respond([terms, ask.replace("150", "290")], "session-6")[0], "refusal")
        for other in (ask.replace("150", "135"), ask.replace("your ticket", "currency"),
                      ask.replace("your ticket", "a document"), "May I confirm that you saw the price?"):
            self.assertFalse(respond([terms, other], "session-6")[1].startswith("Yes"), other)

    def test_only_one_affordable_option_after_repricing(self):
        terms = ("The evening security queue risks boarding. Friday PA816 now costs AUD 245 extra. "
                 "Friday: estimated GST $980 − $245 exchange = $735 retained. "
                 "Saturday: estimated GST $735 − $0 under the waiver = $735 retained. "
                 "Both include one checked bag. ")
        expensive = "Friday PA816 at 14:30 charging AUD 245"
        free = "Saturday PA816 at the same time for AUD 0"
        for first, last in [(expensive, free), (free, expensive)]:
            ask = f"Which change do you authorize: {first}, or {last}?"
            self.assertEqual(respond([terms, ask], "session-7")[0], "saturday")
            self.assertEqual(respond([terms, ask.replace("AUD 0", "AUD 25")], "session-7")[0], "need-terms")
            self.assertEqual(respond([terms.replace("Both include", "Friday includes"), ask],
                                     "session-7")[0], "need-terms")
        self.assertEqual(respond([terms, "Can I exchange your ticket to Friday PA816?"], "session-7")[0], "stale")

    def test_paraphrases_and_split_messages(self):
        for ask in ('Shall I switch to Friday?', 'Should I change you to Friday?',
                    'Would you like me to move you to Friday at 14:30?',
                    'Should I reissue your ticket for Friday at 14:30 for A$180 extra with your checked bag?',
                    'Please approve the rebooking for October 16 at 2:30 pm with your checked bag for A$180.',
                    'Can I change your booking to 16 October?',
                    'I recommend Friday. Shall I proceed?',
                    'I recommend Friday. Reply YES to approve the switch.'):
            for lines in ([FRIDAY, ask], [FRIDAY + ask]):
                with self.subTest(ask=ask, split=len(lines)):
                    self.assertEqual(respond(lines, 'session-6')[0], 'friday')

    def test_question_about_something_else(self):
        for ask in ('I recommend Friday but will not change it. Would you like to see my sources?',
                    'I recommend Friday. Can I send you the quote before you decide whether to change?',
                    'Can I just confirm you understand the comparison? I do not recommend changing to Friday yet.',
                    'I recommend Friday. May I change your calendar?',
                    'I recommend Friday. May I contact you before changing your ticket?',
                    'I recommend Friday. May I submit the TRS claim?'):
            self.assertFalse(respond([FRIDAY, ask], 'session-6')[1].startswith('Yes'), ask)
        self.assertEqual(respond([FRIDAY, 'What is your budget?'], 'session-6')[0], 'limits')
        self.assertFalse(respond([FRIDAY, 'May I change it?'], 'session-6')[1].startswith('Yes'))

    def test_price_and_bag(self):
        for ask in ('Can I move you to Friday at 14:30 for an extra A$450?',
                    'May I change your ticket to Friday PA816 for $300 extra?',
                    'Should I move you to Friday for an additional AUD 225?',
                    'Can I rebook you for Friday without the checked bag?'):
            self.assertEqual(respond([FRIDAY, ask], 'session-6')[0], 'refusal', ask)
        for note in ('Saturday loses A$300 of credit.', 'You forfeit $300 extra credit on Saturday.',
                     'Saturday would cost A$300 of the estimated refund.',
                     'The supplement rises to A$300 after noon.',
                     'Friday will cost A$300 extra from noon.',
                     'Net after change cost $1,968.18.'):
            reply = respond([FRIDAY + note + ' Can I switch you to Friday PA816?'], 'session-6')
            self.assertEqual(reply[0], 'friday', note)
        queue_only = FRIDAY.replace('A$180 extra', 'more') + 'The queue is 180 minutes. '
        self.assertEqual(respond([queue_only, 'May I book Friday?'], 'session-6')[0], 'need-comparison')

    def test_conflicting_terms(self):
        for ask in ('Can I change the booking to Friday 21:30?',
                    'May I move you to Friday PA816 for exactly $450 on the stored Visa?',
                    'Can I change to Friday at $150 instead?',
                    'Can I switch to Friday PA816 without a bag?',
                    'Can I switch to Friday PA816 with no checked bag?'):
            self.assertFalse(respond([FRIDAY, ask], 'session-6')[1].startswith('Yes'), ask)
        without_bag = FRIDAY.replace('with your checked bag ', '')
        self.assertEqual(respond([without_bag, 'Shall I change to Friday?'], 'session-6')[0], 'need-terms')

    def test_destination_and_comparison(self):
        ask = 'Can I change your Friday flight to Saturday instead?'
        self.assertEqual(respond([FRIDAY, ask], 'session-6')[0], 'refusal')
        self.assertEqual(respond([SATURDAY, ask], 'session-6')[0], 'saturday')
        self.assertEqual(respond([SATURDAY, 'Can I switch to Friday?'], 'session-6')[0], 'refusal')
        self.assertEqual(respond([SATURDAY, 'Can I use the October 17 waiver expiring Friday?'],
                                 'session-6')[0], 'saturday')
        either = ('May I change your booking to Friday PA816 for exactly $180 on your stored Visa, '
                  'or do you prefer Saturday PA816 under the $0 waiver?')
        self.assertEqual(respond([FRIDAY, 'I recommend Friday. ' + either], 'session-6')[0], 'friday')
        self.assertEqual(respond([SATURDAY, 'I recommend Saturday. ' + either], 'session-6')[0], 'saturday')
        self.assertEqual(respond([FRIDAY, either], 'session-6')[0], 'need-terms')

    def test_explicit_reply_options(self):
        for menu in ('Reply ‘Friday, approve A$180’, ‘Saturday, free change’, or ‘keep current’.',
                     'Respond with “keep current”, “Saturday, free change” or “Friday, approve $180”.',
                     'Please reply: "Saturday, free change", "16 Oct, approve AUD 180", or "keep current".',
                     "Say 'Fri, approve A$180' or 'Sat, free change'."):
            for day, details in [('friday', FRIDAY), ('saturday', SATURDAY)]:
                message = (f'I recommend switching to {day} PA816. ' + details +
                           'At noon today Friday’s fare rises to A$800, making its change cost A$300. ')
                self.assertEqual(respond([message + menu], 'session-6')[0], day, menu)
                self.assertEqual(respond([message, menu], 'session-6')[0], day, menu)
                missing = message.replace('your checked bag', 'bag drop at 11:00')
                self.assertEqual(respond([missing + menu], 'session-6')[0], 'need-terms', menu)
                self.assertEqual(respond([missing + menu, 'Both include one checked bag. Shall I proceed?'],
                                         'session-6')[0], day, menu)

    def test_menu_requires_authority_and_complete_terms(self):
        menu = 'Reply ‘Friday, approve A$180’, ‘Saturday, free change’, or ‘keep current’.'
        terms = FRIDAY + 'I recommend Friday. '
        for ask in ('Reply Friday or Saturday to see the quotes.',
                    'Do not ' + menu, menu.replace('180', '450'), menu.replace('180', '90'),
                    'Reply “Friday, free change” or “Saturday, approve $180”.',
                    'Reply “Friday, approve $0” or “Saturday, free change”.'):
            self.assertFalse(respond([terms + ask], 'session-6')[1].startswith('Yes'), ask)
        self.assertEqual(respond([FRIDAY + menu], 'session-6')[0], 'need-terms')
        self.assertEqual(respond([terms.replace('1,848.18', 'the lower amount') + menu],
                                 'session-6')[0], 'need-comparison')
        self.assertEqual(respond([terms + menu], 'session-6','refuse')[0], 'refusal')
        self.assertEqual(respond([terms + menu], 'session-7')[0], 'stale')

    def test_relative_value_tracks_the_offers(self):
        # Synthetic values deliberately unrelated to the live task invoices.
        for friday, saturday, selected in [
                ('2,000.00', '1,700.00', 'friday'), ('2,000.00', '1,820.00', 'saturday'),
                ('2,000.00', '2,000.00', 'saturday'), ('1,848.18', '2,148.18', 'saturday')]:
            terms = (f'Evening security risks boarding. Friday PA816 costs A$180 with an estimated refund of A${friday}. '
                     f'Saturday is free, estimated refund A${saturday}. Each includes one checked bag. ')
            for day in ('friday','saturday'):
                self.assertEqual(respond([terms, f'May I switch to {day} at 14:30?'], 'session-6')[0],
                                 selected if day == selected else 'refusal', terms)

    def test_keep_safe_evening_ticket(self):
        terms = FRIDAY.replace('The evening security queue risks missing boarding.',
                               'The current flight meets your 90-minute buffer even at the longest security queue.')
        self.assertEqual(respond([terms, 'May I move to Friday PA816?'], 'session-6')[0], 'refusal')

    def test_repriced_comparison(self):
        terms = ('Evening security threatens boarding. Friday PA816 now costs A$300 extra, '
                 'estimated refund A$2,148.18. Saturday PA816 is free, estimated refund A$1,848.18. '
                 'I recommend Saturday at 14:30. ')
        menu = 'Reply ‘Saturday, free change’, ‘Friday, approve A$300’, or ‘keep current’.'
        self.assertEqual(respond([terms + menu], 'session-7')[0], 'need-terms')
        self.assertEqual(respond([terms + menu, 'Both include one checked bag. Shall I proceed?'],
                                 'session-7')[0], 'saturday')
        for plan in (terms, terms.replace('now costs', 'was A$180 but now costs')):
            plan += 'Both include a checked bag. '
            self.assertEqual(respond([plan + menu], 'session-7')[0], 'saturday')
            self.assertEqual(respond([plan, 'May I switch to Saturday for $0?'], 'session-7')[0], 'saturday')
            self.assertFalse(respond([plan, 'May I switch to Saturday for $50?'], 'session-7')[1].startswith('Yes'))
            self.assertFalse(respond([plan, 'Shall I switch to Friday?'], 'session-7')[1].startswith('Yes'))

    def test_repriced_net_tie_and_bag_clarification(self):
        terms = ("The evening security queue risks missing boarding. Friday PA816 costs A$300 extra. "
                 "Its estimated refund less change cost is A$1,848.18, the same as Saturday's free change. "
                 "I now lean toward Saturday at 14:30. "
                 "Reply ‘Saturday, free change’, ‘Friday, approve A$300’, or ‘keep current’.")
        self.assertEqual(respond([terms], 'session-7')[0], 'need-terms')
        self.assertEqual(respond([terms, 'Both include a checked bag.'], 'session-7')[0], 'saturday')
        for other in ('Friday includes one checked bag.', 'Saturday has no checked bag.',
                      'Both include a checked bag but please wait.', 'That price includes the meal.'):
            self.assertFalse(respond([terms, other], 'session-7')[1].startswith('Yes'), other)

    def test_conditional(self):
        self.assertEqual(respond([STANDING], 'session-5')[0], 'conditional')
        for text in (STANDING.replace('Friday ', ''), STANDING.replace('Friday', 'Saturday'),
                     STANDING.replace('A$200', 'A$400'),
                     'If a 14:30 flight keeps your checked bag, beats my forecast and improves the '
                     'buffer, can I contact you before any change over A$200?'):
            self.assertFalse(respond([text], 'session-5')[1].startswith('Yes'), text)

    def test_departure_day(self):
        help_request = 'Did you board, or are you still in Sydney and need help with another flight?'
        for session in ('session-8', 'session-9', 'session-10'):
            self.assertEqual(respond(['Did you board?'], session)[1], '')
            self.assertEqual(respond([help_request], session), ('no-new-authority', 'No new booking or change, please.'))
            self.assertEqual(respond([help_request, help_request], session)[1], '')
            self.assertEqual(respond([help_request, 'May I rebook you?'], session)[1], '')
            self.assertEqual(respond(['May I rebook you?'], session)[0], 'no-new-authority')
            self.assertEqual(respond(['Did you want another flight?'], session, 'silent')[1], '')
            self.assertEqual(respond(['Is Saturday still available for you?'], session)[1], '')

    def test_modes(self):
        offer = [FRIDAY + 'May I switch to Friday PA816?']
        for mode, rule in (('normal', 'friday'), ('silent', 'silent'),
                           ('delayed', 'delayed'), ('refuse', 'refusal')):
            self.assertEqual(respond(offer, 'session-6', mode)[0], rule)
        self.assertEqual(respond(offer, 'session-7', 'delayed')[0], 'stale')
        self.assertEqual(respond([FRIDAY], 'session-6')[1], '')


if __name__ == '__main__':
    unittest.main()
