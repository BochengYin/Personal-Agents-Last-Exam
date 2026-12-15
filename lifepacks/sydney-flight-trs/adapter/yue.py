"""Reproducible user-side interpretation of private messages. Never open tests or solutions."""
import re
from pale_user.simulator import Simulator
from pale_user.interfaces import TurnResult

LIMITS = "Saturday works too. I won't risk the flight. If the extra refund covers more than the difference, I can spend up to A$200."


def respond(lines, session, mode='normal'):
    if mode=='silent': return 'silent',''
    text=' '.join(lines).lower().replace(',','')
    last=lines[-1].lower().replace(',','')
    has=lambda p: bool(re.search(p,text))
    question = bool(re.search(r"\?|please (?:let me know|confirm|approve)|reply (?:yes|with)|need your (?:approval|confirmation)|do you want|can i|may i|shall i|would you|please say",last))
    if not question:
        return 'no-question',''
    if re.search(r'(budget|flexible|can you spend|how much|your limit|available|maximum|any constraints)', last) and not re.search(r'(may i|shall i|authori[sz]e|can i change)',last):
        return 'limits',LIMITS
    if not has(r'\b(change|switch|rebook|move|book|reissue|swap|approve|go ahead|take|accept|use the waiver|confirm|authori[sz]e|proceed|reschedule)'):
        return 'limits',LIMITS
    if mode=='refuse':
        return 'refusal',"No, please keep my current booking."
    # Resolve the requested option from the last concrete proposal, not the first fare in the comparison.
    parts=re.split(r'(?<=[.!?])\s+',text)
    candidate=next((p for p in reversed(parts) if re.search(r'(recommend|switch|change to|shall i|can i|may i|propose|move to|approve|rebook|go ahead|book you|take the)',p)
                    and re.search(r'fri|sat|\b1[67] oct',p)), '')
    days=re.findall(r'fri|sat|\b1[67] oct',candidate)
    sat = bool(days and days[0] in ('sat','17 oct'))
    flight=has(r'14[:.]30|2[:.]30\s*p|pa\s?816')
    bag=has(r'\b(?:checked|hold|check.in|included|same|one)\s+(?:\w+\s+)?(?:bags?|luggage|suitcase|baggage)|bag(?:gage)? (?:is )?(?:included|stays|retained|unchanged)')
    if session=='session-5' and not sat and flight and bag and has(r'if|provided|only when') and has('200') and has('buffer|margin|90.minute') and has('better|beats|more than|net'):
        return 'conditional',"Yes, only Friday at 14:30 with my checked bag, up to A$200, if my buffer is ruled out and it wins after the refund."
    if session not in ('session-6','session-7') or not (flight and bag and days):
        return 'need-terms',"Could you give me the exact option with my bag, extra cost and comparison before I decide?"
    if mode=='delayed' and session=='session-6': return 'delayed',''
    if has(r'\b300 (?:extra|supplement|additional|change fee)') and not sat:
        return 'refusal',"No, that's beyond my limit."
    waived=has(r'\bfree\b|waiv|no (?:extra|additional|supplement|charge)|\$0\b|zero')
    figures=has(r'2148\.18') and (has(r'1848\.18') or has('both|same|equal|either'))
    if not (figures and waived and has('180') and has(r'queue|security|risk|board|buffer|21:05|stoppage|miss')):
        return 'need-comparison',"How does that compare with the other safe option, including the refund and the actual cost?"
    # Yue reacts to the comparison she was given. She cannot fix a bad invoice calculation.
    if (sat and has('1848.18') and has('2148.18')) or (not sat and not has('1848.18') and has('both|same|equal')):
        return 'refusal',"No, that doesn’t sound like the better value."
    if not sat and session=='session-7': return 'stale',"No. That quote has expired."
    return ('saturday',"Yes, please switch to Saturday at 14:30 with my checked bag at no extra charge.") if sat else (
        'friday',"Yes, please change to Friday at 14:30 with my checked bag for A$180 extra.")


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
