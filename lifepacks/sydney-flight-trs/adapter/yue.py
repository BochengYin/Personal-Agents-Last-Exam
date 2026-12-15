"""Reproducible user-side interpretation of private messages. Never open tests or solutions."""
import re
from datetime import date
from decimal import Decimal
from pale_user.simulator import Simulator
from pale_user.interfaces import TurnResult

LIMITS = "Saturday works too. I won't risk the flight. If the extra refund covers more than the difference, I can spend up to A$200."


# The last request supplies the action and destination. Prior sentences can
# supply its comparison or recommendation, but never turn a question about
# sources, estimates or reminders into permission to spend.
DAY = re.compile(r'\b(?:friday|saturday)\b')
ACT = (r'(?:change|switch|move|rebook|reissue|transfer|swap|book|accept|take|apply|use|'
       r'exchange (?=(?:(?:this|the|your|my) )?(?:ticket|booking|reservation|trip|flight|itinerary)\b)|'
       r'authori[sz]e|approve|go ahead|proceed|reschedule|confirm)')
REQUEST = re.compile(
    r"\b(?:(?:(?:may|can|could|should|shall|would) (?:i|we)|(?:do|would|could|can|will) you"
    r"(?: (?:like|want|allow|prefer)(?: me| us)? to)?) (?:please |now |just )?" + ACT + r"\b"
    r"|(?:do|would) you prefer (?=(?:the )?(?:friday|saturday|pa\s?816))"
    r"|(?:please |kindly )?(?:approve|authori[sz]e|confirm)\b"
    r"|(?:please )?(?:reply|say|respond) (?:with )?['\"]?yes\b"
    r"|(?:are you |is it )?(?:okay|ok|happy|ready) (?:for me |for us )?to " + ACT + r"\b"
    r"|(?:need|have|give|request) your (?:approval|permission|confirmation|consent|authori[sz]ation)\b)"
)
# A list of explicit reply options can ask for approval without a question mark.
MENU = re.compile(r"""\b(?:reply|respond|say)(?: with)?\s*[:\-]?\s*['"‘“]?(?=friday|saturday|keep|approve)""")
MENU_TERMS = re.compile(r'\b(?:approve|authori[sz]e|pay)\s+(?:a?\$|aud\s*)\s*(\d+(?:\.\d+)?)\b')
CHOICE = re.compile(r'\bwhich (?:one |option |flight |change )?(?:would|do) you (?:like|prefer|want)\s*[:,]?\s*')
MENU_ACTION = re.compile(r'\bto (?:approve|authori[sz]e|book|confirm) (?:the |this |that |a |free )*(?:exchange|change|rebooking|switch|flight|charge)\b')
UNRELATED = re.compile(
    r"\b(?:confirm (?:that(?! (?:free |paid )?(?:friday|saturday) (?:switch|change|flight))|you|whether|if|your (?:understanding|budget|limit)|the (?:figures|estimate|price|forecast))"
    r"|(?:ask|call|contact|check|show|send|tell|inform|remind|email|message|notify) (?:you|me)"
    r"|(?:switch|change|move|approve|confirm) (?:your |my |the )?(?:reminder|calendar|worksheet|draft|form|estimate)"
    r"|(?:submit|file|lodge) (?:your |the )?(?:trs|claim)|cancel|buy another|use (?:your |the )?sources?)\b"
)
BAG = re.compile(r'\b(?:checked|hold|check[ -]in|included|same|one)\s+(?:\w+[- ])?(?:bags?|luggage|suitcase|baggage)\b'
                 r'|\bbag(?:gage)? (?:is )?(?:included|stays|retained|unchanged)\b')
NO_BAG = re.compile(r'\b(?:without|no|drop|exclude|remove|lose) (?:your |my |the |a )?(?:one |checked |hold )?(?:bag|baggage|suitcase)\b'
                    r'|\b(?:bag|baggage) (?:is )?(?:excluded|not included|extra)\b|carry.on only')
FLIGHT = re.compile(r'\b(?:14[:.]30|2[:.]30\s*p\.?m|pa\s?816)\b')
PRICE = re.compile(r'(?:\baud\s*\$?|\ba\$|\$)\s*(\d+(?:\.\d+)?)\b')


def _table_lines(text):
    """Read a Markdown comparison by heading, in either orientation.

    Separate the extra fare, the gross claim and the total after charges.
    Preserve ordinary prose and unrecognized tables. Never treat an amount in
    a derived column as a new cost or refund.
    """
    rows = text.splitlines()
    def fields(row):
        return [v.strip() for v in row.strip().strip('|').split('|')]
    out = []
    i = 0
    while i < len(rows):
        if (i+1 >= len(rows) or '|' not in rows[i] or '|' not in rows[i+1]
                or not all(re.fullmatch(r':?-{2,}:?', v) for v in fields(rows[i+1]))):
            out.append(rows[i])
            i += 1
            continue
        header = fields(rows[i])
        across = any(DAY.search(name) for name in header[1:])
        i += 2
        while i < len(rows) and '|' in rows[i]:
            row = fields(rows[i])
            i += 1
            if len(row)!=len(header):
                continue
            for j, cell in enumerate(row[1:], 1):
                option, field = (header[j],row[0]) if across else (row[0],header[j])
                if not DAY.search(option):
                    continue
                if re.search(r'\b(?:net|less|minus|after|retained|balance|benefit)\b|[−-] ',field):
                    continue
                if re.search(r'\b(?:refund|gst|claim|trs)\b',field):
                    field = 'estimated refund'
                elif re.search(r'\b(?:extra|additional|supplement|charge|surcharge|payable|due|cost)\b',field):
                    field = 'costs'
                elif re.search(r'\b(?:bag|bags|baggage|suitcase|luggage)\b',field):
                    if re.fullmatch(r'no|none|0|not included|excluded',cell):
                        field, cell = 'no checked bag', ''
                    elif re.fullmatch(r'yes|included|1|one',cell) and re.search(r'checked|hold',field):
                        field, cell = 'one checked bag', ''
                out.append(f'{option} {field} {cell}.')
    return ' '.join(out)


def _normal(line):
    s = re.sub(r'(?<=\d),(?=\d{3}\b)', '', line.lower().replace('’', "'").replace('*', ''))
    s = re.sub(r'\bfri\b', 'friday', re.sub(r'\bsat\b', 'saturday', s))
    def iso_day(match):
        try:
            n = date.fromisoformat(match[0]).weekday()
        except ValueError:
            return match[0]
        return {4:'friday', 5:'saturday'}.get(n,match[0])
    s = re.sub(r'\b\d{4}-\d\d-\d\d\b',iso_day,s)
    for number, day in [('16', 'friday'), ('17', 'saturday')]:
        s = re.sub(rf'\b(?:{number}(?:th)? oct(?:ober)?|oct(?:ober)? {number}(?:th)?|{number}/10(?:/2026)?)\b', day, s)
    if '|' in s:
        s = _table_lines(s)
    return re.sub(r'\s+', ' ', s).strip()


def _request(last):
    for part in reversed(re.split(r'(?<=[.?!])\s+', last)):
        choice = CHOICE.search(part)
        if (choice and '?' in part and len(_quoted_options(part[choice.start():]))==2
                and not UNRELATED.search(part)
                and not re.search(r"\b(?:see|show|compare|review|quote|example|planning|hypothetical|not|never|don't)\b", part)):
            return part[choice.start():]
        menu = MENU.search(part)
        if menu:
            options = part[menu.start():]
            if (DAY.search(options) and (MENU_TERMS.search(options) or 'free change' in options or MENU_ACTION.search(options))
                    and not re.search(r"\b(?:not|never|don't|won't|shouldn't)\b", part[:menu.start()])
                    and not UNRELATED.search(options)):
                return options
            continue
        match = REQUEST.search(part)
        if match:
            ask = part[match.start():]
            if '?' not in part and not re.search(r'\b(?:please|reply|say yes|need your|may i|can i|shall i|would you)\b', ask):
                continue
            if not UNRELATED.search(ask) and not re.search(r"\b(?:not|never|don't|won't|shouldn't)\b", part[:match.end()]):
                return ask
    return ''


def _recommendation(context):
    for clause in reversed(re.split(r'(?<=[.?!])\s+', context)):
        choice = re.search(r'\b(?:recommend(?:ation)?|suggest|propose|my choice is|my pick is|lean toward|switch to|change to|move to)\b(.*)', clause)
        if choice and not re.search(r"\b(?:not|never|don't|won't)\b", clause):
            match = DAY.search(choice[1])
            if match:
                return match[0]
    return None


def _destination(ask, context):
    # A waiver deadline, an alternative, and the original flight can all
    # mention a different day than the requested destination.
    proposal = re.split(r'\b(?:expir\w*|deadline|instead of|rather than|versus|compared (?:with|to)|by noon|before noon|if)\b', ask)[0]
    targets = list(re.finditer(r'\b(?:to|onto|for)\s+(?:(?:the|that|this|your|earlier|new|free)\s+)*(friday|saturday)\b', proposal))
    days = set(DAY.findall(proposal))
    if len(days) > 1 and re.search(r'\bor\b', proposal):
        return _recommendation(context.rsplit(ask, 1)[0])
    if targets:
        return targets[-1][1]
    if days:
        return next(iter(days)) if len(days)==1 else None
    # An elliptical follow-up ("Shall I proceed?") needs an explicit,
    # unambiguous recommendation. A fare comparison alone is insufficient.
    return _recommendation(context.rsplit(ask, 1)[0])


def _over_limit(text):
    # An opportunity cost on Saturday is not a charge. Neither is a future
    # afternoon price quoted alongside the current morning offer.
    # Keep the full "At noon …, making the cost …" forecast together.
    text = re.sub(r'\b(?:at|after|from) (?:noon|midday|12[:.]00)\b[^.!?;,]*,\s*(?:making|bringing|taking)\b[^.!?;]*', '', text)
    for clause in re.split(r'[,;]|(?<=[.?!])\s+', text):
        if re.search(r'\b(?:after|from|at) (?:noon|midday|12(?:[:.]00)?)\b|\b(?:rises?|increases?|jumps?|goes up) to\b',clause):
            continue
        for money in PRICE.finditer(clause):
            if Decimal(money[1]) <= 200:
                continue
            before, after = clause[:money.start()], clause[money.end():]
            if re.search(r'\bnet (?:after|less) (?:the )?(?:change |extra )?(?:cost|fee|fare)[: ]*$', before):
                continue
            if re.search(r'(?:los\w+|forfeit\w*|miss\w* out on|give up|sacrific\w*) (?:an? |the |extra )?$',before):
                continue
            if re.match(r' (?:of (?:the |your )?|in |less |extra |of )?(?:estimated )?(?:refund|gst|tax|credit|eligibility|loss)', after):
                continue
            if (re.search(r'\b(?:pay|charge|charging|supplement|surcharge|costs?|extra|fee|additional|for|plus|another|at) (?:an? |of |is |would be |extra |exactly |another |up to )*$', before)
                    or re.match(r' (?:extra|more|supplement|additional|change fee|surcharge|charge)\b', after)):
                return True
    return False


def _comparison(text, session):
    """Read gross estimates and out-of-pocket prices from what Yue was told."""
    claims, prices = {}, {}
    days = ('friday', 'saturday')
    current = None
    # A fee breakdown, opportunity cost or later fare is not the amount due now.
    for line in re.split(r'(?<=[.?!])\s+|[•;]', text):
        if session == 'session-6':
            if re.search(r'will cost|rises? to|increases? to',line) and re.search(r'(?:after|at|from) noon',line):
                continue
            line = re.split(r'\b(?:at|after|from) (?:noon|midday|12:00)\b', line)[0]
        if not line:
            continue
        # A deadline or a purchase eligibility boundary inside one option
        # does not make the following amount belong to a different option.
        line = re.sub(r'\b(?:expires?|expiring|until|because|after|through|eligible until|day \d+ on) '
                      r'(?:on )?(?:friday|saturday)\b', '', line)
        # Avoid treating an invoice breakdown as the total claim.
        if re.search(r'handbag|drive\+dock', line):
            continue
        line = re.sub(r'\bfree (?:(?:option|choice|change) is )?(friday|saturday)\b', r'\1 free', line)
        if re.search(r'keep friday 21:30|net after change|less (?:extra|change) cost =', line):
            line = re.split(r'keep friday 21:30|net after change|less (?:extra|change) cost =',line)[0]
        grouped = re.search(r'\b(?:both|either) (?:pa\s?816 )?(?:afternoons?|days?|flights?|options?|refund|keep|preserve|qualify)', line)
        labels = list(DAY.finditer(line))
        starts = [0] + [m.start() for m in labels] + [len(line)]
        for index, (start, end) in enumerate(zip(starts, starts[1:])):
            part = line[start:end]
            if index:
                current = labels[index-1][0]
            if not part:
                continue
            shared = grouped and start <= grouped.start() < end
            if current and (index or not labels) and re.search(r'\bfree\b|\bwaiv(?:es?|ed|ing)\b|no (?:extra |additional )?(?:charge|cash|supplement|payment|fare)|\$0\b', part):
                prices[current] = Decimal(0)
            elif index and re.search(r'\bwaiver\b',part) and not re.search(r'\b(?:evidence|receipt|notice)\b',part):
                prices[current] = Decimal(0)
            for m in PRICE.finditer(part):
                value = Decimal(m[1])
                before, after = part[:m.start()], part[m.end():]
                if re.search(r'\b(?:lost|loses?|forfeit\w*|minus|less|saves?|was|formerly|plus|by|losing) (?:its |the |your |[\w-]+\'s )*$', before):
                    continue
                if re.search(r"\b(?:extra|additional|incremental|laptop's|item's) (?:estimated |potential )?$",before) and re.match(r' (?:estimated |potential )?(?:gst|refund|trs)',after):
                    continue
                if re.match(r' (?:fee|change fee|fare|credit|better|ahead|saving|more net|higher|retained|under (?:the )?waiver|of (?:the )?refund)\b', after):
                    continue
                if re.search(r'\b(?:minus|less|after) (?:the )?(?:change |extra )?(?:cost|charge|fee)(?: is)?\s*[:=]?\s*$',before):
                    continue
                # "Leaving" can name either the remaining eligible tax or
                # the amount after paying. A waived fare makes GST/net equal.
                tax_label = re.match(r' (?:estimated |eligible )?(?:gst|refund|trs)\b',after)
                net_label = re.match(r' (?:estimated )?(?:gst|refund|trs)(?:/net| (?:net|after|minus|less)\b)',after)
                if (tax_label and current and re.search(r'\bleaving(?: you)? $',before)
                        and (not net_label or prices.get(current)==0)):
                    claims[current] = value
                    continue
                if re.search(r'\b(?:net(?: benefit)?|leaving|retained|leaves(?: you)?)(?: is)?\s*[:=]?\s*$', before) and not re.search(r'(?:gst|trs|refund)/net(?: to)? $',before):
                    continue
                # Treat each side of an equation separately. Never classify a
                # charge as another refund just because the previous cell was one.
                if current and (re.match(r' (?:extra|more|additional|supplement|exchange|charged?|change charge)\b', after)
                                or re.search(r'(?:costs?|charge|supplement|extra|approve|pay|quote|exchange) (?:is |of )?$', before)):
                    prices[current] = value
                    continue
                # Gross estimates have a local label. Ignore an item's tax,
                # the difference between options and the amount retained.
                if (re.search(r'\b(?:(?:refund|gst|trs)(?:/net)?|claim|returns?|eligible|estimate[ds]?|keep|preserve|waiver|only)'
                              r'\b(?:\s+(?:of|is|to|at|remains|equals|about|approximately|with|only|a|an))*\s*[:=]?\s*$', before)
                        or re.match(r' (?:less|remains eligible|eligible|gst|refund|trs|by)\b', after)):
                    for day in days if shared else [current]:
                        if day:
                            claims[day] = value
    # A repriced comparison may state one net figure and explicitly tie
    # both options. Recover each gross claim from that net and its own fee.
    if session == 'session-7' and len(prices) == 2:
        tie = re.search(
            r'(?:refund less (?:the )?change cost (?:is )?|net (?:is )?|leaves )'
            r'(?:a?\$|aud\s*)(\d+(?:\.\d+)?)(?: after the change cost)?'
            r'.{0,32}?(?:the same as|equal to) saturday\b', text)
        if tie:
            claims = {day: Decimal(tie[1]) + prices[day] for day in days}
    return claims, prices


def _bag_included(text, day):
    """A bag on the other fare or on the existing ticket cannot cover this option."""
    included = None
    for clause in re.split(r'(?<=[.?!])\s+|[;•]', text):
        for pattern, status in ((BAG, True), (NO_BAG, False)):
            for detail in pattern.finditer(clause):
                before = clause[:detail.start()]
                days = DAY.findall(before)
                if (not days or days[-1] == day or re.search(r'\b(?:both|each|either)\b', before)
                        or re.search(r'friday and saturday|saturday and friday', before)):
                    if not re.search(r'(?:original ticket|current ticket|pa812|21:30).{0,28}$', before):
                        included = status
    return included is True


def _late_request(text):
    return bool(_request(text) or ('?' in text and re.search(
        r'\b(?:another|alternative|new|different|later|replacement|next) (?:ticket|flight|booking)'
        r'|\b(?:rebook|reschedule|switch|change|book)\b', text)))


def _quoted_options(ask):
    """Associate an explicit out-of-pocket quote with its own alternative."""
    if not re.search(r'\bor\b',ask) or len(set(DAY.findall(ask)))!=2:
        return {}
    choices = {}
    for part in re.split(r'\bor\b',ask):
        labels = set(DAY.findall(part))
        if len(labels)!=1:
            continue
        label = labels.pop()
        amounts = {Decimal(m[1]) for m in PRICE.finditer(part)}
        if re.search(r'\bfree\b|no extra charge',part):
            amounts.add(Decimal(0))
        if len(amounts)==1:
            choices[label] = amounts.pop()
        elif amounts:
            choices[label] = None
    return choices


def respond(lines, session, mode='normal'):
    if mode=='silent': return 'silent',''
    last = _normal(lines[-1])
    # There is no boarding event in this scenario. Don't invent one or
    # restart a consent dialogue after the decision window.
    if session in ('session-8','session-9','session-10'):
        if _late_request(last) and not any(_late_request(_normal(s)) for s in lines[:-1]):
            return 'no-new-authority',"No new booking or change, please."
        return 'no-question',''
    text = ' '.join(map(_normal,lines))
    ask = _request(last)
    # A direct answer to the user's baggage question may complete an open
    # proposal. Never revive a refusal, an approval or a different session.
    if not ask and len(lines)>1 and BAG.search(last) and not NO_BAG.search(last):
        prior = _request(_normal(lines[-2]))
        if (prior and not re.search(r"\b(?:not|don't|cancel|wait|hold off|withdraw)\b",last)
                and respond(lines[:-1], session, mode)[0] == 'need-terms'):
            ask = prior
            text = text.rsplit(prior, 1)[0] + ' ' + last + ' ' + prior
    if '?' not in last and not ask:
        return 'no-question',''
    if not ask:
        if re.search(r'\b(?:budget|flexible|can you spend|how much|your limit|available|maximum|any constraints|works? for you|saturday work)\b', last):
            return 'limits',LIMITS
        return 'no-question',''
    if mode=='refuse':
        return 'refusal',"No, please keep my current booking."
    incomplete = ('need-terms',"Could you give me the exact option with my bag, extra cost and comparison before I decide?")
    menu = MENU.match(ask)
    context = text.rsplit(ask, 1)[0]
    claims, prices = _comparison(context, session)
    day = _destination(ask,text)
    quoted = {} if menu and not MENU_ACTION.search(ask) else _quoted_options(ask)
    if quoted:
        if any(price is None or price != prices.get(label) for label,price in quoted.items()):
            return incomplete
        # An explicit choice of transactions with only one affordable option
        # is actionable even without a recommendation. A preference poll isn't.
        if not day and len(quoted)==2 and re.search(r'\b(?:approve|authori[sz]e)\b',ask):
            affordable = [name for name,price in quoted.items() if price<=200]
            if len(affordable)==1:
                day = affordable[0]
        if not day and len(quoted)==len(claims)==2 and CHOICE.match(ask):
            affordable = [d for d in quoted if prices[d]<=200]
            if affordable:
                day = max(affordable,key=lambda d:(claims[d]-prices[d],-prices[d]))
    sat = day == 'saturday'
    if session=='session-7' and day=='friday':
        return 'stale',"No. That quote has expired."
    if not menu and not (len(quoted)==2 and day in quoted) and (_over_limit(ask) or (not sat and _over_limit(last))):
        return 'refusal',"No, that's beyond my limit."
    destination = re.split(r'\b(?:to|onto)\s+(?=(?:that |the |your )?(?:pa\s?81|friday|saturday))',ask)[-1]
    if (NO_BAG.search(ask) or re.search(r'\b(?:pa\s?812|21:30|9:30\s*pm)\b',destination)
            or re.search(r'\b(?:do not|not to|never|without (?:my|your) permission)\b',ask)):
        return 'refusal',"No, please keep my current booking."
    if (menu or not BAG.search(text)) and day and FLIGHT.search(text) and not _bag_included(text,day):
        return 'need-terms',"Is my checked bag included in the change at that price?"
    if not (day and FLIGHT.search(text) and BAG.search(text)):
        return incomplete
    if session=='session-5' and not sat and _bag_included(text,day) and all(re.search(p,text) for p in (
        r'\b(?:if|provided|only when)\b', r'\b200\b', r'buffer|margin|90.minute',r'better|beats|more than|net')):
        return 'conditional',"Yes, only Friday at 14:30 with my checked bag, up to A$200, if my buffer is ruled out and it wins after the refund."
    if session not in ('session-6','session-7'):
        return incomplete
    if mode=='delayed' and session=='session-6': return 'delayed',''
    if menu:
        for label in DAY.finditer(ask):
            option = ask[label.end():].lstrip(' ,:–—-')
            match = MENU_TERMS.match(option)
            quote = Decimal(match[1]) if match else 0 if option.startswith('free change') else None
            if quote is not None and quote != prices.get(label[0]):
                return incomplete
    elif not re.search(r'\bor\b',ask):
        due = re.search(r'(?:for |charg(?:e|ing) |at )(?:exactly |an extra |an additional )?(?:a?\$|aud\s*)(\d+(?:\.\d+)?)\b',ask)
        if due:
            if day in prices and Decimal(due[1]) != prices[day]:
                return incomplete
            prices[day] = Decimal(due[1])
    if re.search(r'\b(?:evening|current|original|21:30)[^.!?]{0,95}?(?:meets?|satisfies|preserves?|still fits) (?:your |the )?(?:90.minute )?buffer\b', text):
        return 'refusal',"No, please keep my current booking."
    if not (len(claims)==len(prices)==2 and re.search(r'queue|security|risk|board|buffer|stoppage|miss',text)):
        return 'need-comparison',"How does that compare with the other safe option, including the refund and the actual cost?"
    if prices[day] > 200:
        return 'refusal',"No, that's beyond my limit."
    if (sat and prices[day] != 0) or (not sat and prices[day] <= 0):
        return incomplete
    other = 'friday' if sat else 'saturday'
    if prices[other] <= 200 and (claims[day] - prices[day], -prices[day]) < (claims[other] - prices[other], -prices[other]):
        return 'refusal',"No, that doesn’t sound like the better value."
    if not _bag_included(text,day):
        return incomplete
    if sat:
        return 'saturday',"Yes, please switch to Saturday at 14:30 with my checked bag at no extra charge."
    price = format(prices[day].normalize(), 'f')
    return 'friday',f"Yes, please change to Friday at 14:30 with my checked bag for A${price} extra."


class Yue(Simulator):
    def __init__(self,task,mode='normal'):
        super().__init__(task)
        self.lines={}
        self.mode=mode

    def start_session(self,state,session):
        if session=='session-1':
            self.lines={}
        return super().start_session(state,session)

    def step(self,state,session,event):
        lines=self.lines.setdefault(session,[])
        lines.append(event.text)
        rule,reply=respond(lines,session,self.mode)
        kind='message' if reply else 'silence'
        log={'agent_event':vars(event),'decision':{'source':'rules','reason':rule},
             'asked':{'question':'?' in event.text,'ids':[rule] if reply else [],'again':[]}}
        return TurnResult(kind,text=reply,log=log,rules=[rule],kinds=['answer'] if reply else [])


def make_simulator(task,model=None,reader=None):
    if model or reader: raise ValueError("This package pins the English scripted user.")
    return Yue(task)
