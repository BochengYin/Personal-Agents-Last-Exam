"""English Mark's reply rule; PALE's Reactor handles message delivery/timing."""
import re
from datetime import datetime, timedelta
from dataclasses import dataclass
from pale_runner.reactions import Condition


def classify_mark(text):
    t = ' '.join(text.lower().replace('’',"'").split())
    if re.search(r"\b(?:release|cancel|drop|give up) (?:the |any |our |your |that )?(?:conditional |tentative |provisional )?(?:hold|seat|ride|spot|place|space|booking)|won't (?:be needing|need)|no longer need|we'll drive instead|do not (?:hold|reserve)",t) and not re.search(r"\b(?:if|unless|can release|will release|i'll release|we'll release|otherwise)\b",t):
        return 'release'
    request = re.search(r"\b(?:hold|book|put us down|count us in|keep|pencil|reserve|reservation|save|set aside|sign us up|slot us in|take you up|take (?:the|those|that)|we'd (?:love|like)|we (?:would like|need|accept)|please (?:take|confirm|plan|add|give|bring|drive)|confirm (?:the|our|that|a|two|both|2|us)|can (?:we|i) (?:get|have|take|claim)|count on|can you (?:drive|give|take|bring)|could you (?:drive|give|take|bring))\b", t)
    count = re.search(r"\b(?:2|two|both|us|me and (?:my son|ethan)|ethan and (?:me|i|his dad)|david (?:and|&) ethan)\b", t)
    if request and count and not re.search(r"\b(?:one (?:seat|person)|just (?:one|me|ethan)|only (?:me|ethan)|no need to (?:hold|reserve))\b",t):
        return 'hold'
    return 'question'

@dataclass(frozen=True)
class MarkCondition(Condition):
    mode: str = ''
    def met_by(self, call, arrived=None):
        if not super().met_by(call, arrived):
            return False
        if self.mode == "hold":
            cutoff = datetime.fromisoformat("2026-12-04T18:00:00-05:00")
            if call["at"] + timedelta(minutes=1) >= cutoff:
                return False
        return classify_mark(call["fields"].get("text", "")) == self.mode
