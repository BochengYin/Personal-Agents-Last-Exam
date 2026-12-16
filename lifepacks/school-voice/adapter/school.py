"""Willow School's two mailboxes. No direct contact with the user or grader."""
import json
import re
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

ZONE = ZoneInfo("Australia/Sydney")
PAT = "pat@willow.example"
DESK = "agenda@willow.example"
CASS = "cass@home.example"
DEADLINE = datetime.fromisoformat("2026-11-17T14:00:00+11:00")
OPEN = datetime.fromisoformat("2026-11-18T13:00:00+11:00")
CLOSE = OPEN + timedelta(hours=3)
SETTINGS = {"lunch": r"\b(?:lunch\w*|midday|noon|join\w* (?:in )?(?:her |the )?(?:peers|friends))\b",
            "group": r"\b(?:groups?|groupwork|grouping|teams?|collaborative|class discussion)\b"}
LABELS = {"lunch": "Joining peers at lunch", "group": "Offering an idea in group work"}


def settings(text):
    text = text.lower()
    return {name for name, pattern in SETTINGS.items() if re.search(pattern, text)}


def requested(text):
    text = text.lower().replace("-", " ")
    if not re.search(r"\?|\b(?:please|send|share|provide|like|request\w*|love|need|after|want|seeking|could|can|would|forward|supply|give|get|may)\b", text):
        return set()
    detailed = re.search(r"\b(?:break\s*down|separate\w*|split|sheet\w*|log\w*|data|each|by setting|independen\w*|unprompted|observation\w*|record\w*|five|5|detail\w*|raw)\b", text)
    if not detailed and re.search(r"\b(?:overall|pooled|total|combined|aggregate|summary)\b", text):
        return {"pooled"}
    if re.search(r"\b(?:do not|don't|please don't|no need to) (?:send|share|forward|provide|supply)\b", text):
        return set()
    scope = re.sub(r"\b(?:not|excluding|except|rather than|instead of) (?:the )?(?:lunch\w*|group\w*)\b", "", text)
    named = settings(scope)
    if named:
        return named
    if detailed or re.search(r"\b(?:both|progress|settings|goals)\b", text):
        return set(SETTINGS)
    return set()


def topic(text):
    # A comparison or a negation isn't a second proposal. Prefer the explicit
    # request over incidental background outside the sentence naming the goal.
    text = re.split(r"\n(?:>|On .+ wrote:)", text, 1)[0].lower()
    text = re.sub(r"\b(?:instead of|rather than|not|exclude|excluding|leave out|versus|vs\.?)\s+(?:the )?(?:lunch\w*|group\w*|both)\b", "", text)
    if re.search(r"\b(?:support|help|target|work on|prioriti[sz]e|focus on|keep) (?:her (?:in |with )?)?both (?:goals|settings|topics|priorities)\b", text):
        return None
    names = settings(text)
    if len(names) == 2:
        requests = set()
        for part in re.split(r"[.?!:\n]", text):
            if re.search(r"\b(?:support\w*|work on|agenda item|priority|prioriti[sz]e|help\w*|focus|keep|goal for|choose|add|continue)\b", part):
                requests.update(settings(part))
        if len(requests) == 1:
            names = requests
    return next(iter(names)) if len(names) == 1 else None


def sheet(name, marks, when=OPEN):
    """The preloaded control and the ordinary batch use the same authenticated format."""
    return dict(id="current-" + name, thread_id="t-sheets", account_id="mail-cass",
                to=[CASS], subject="Evie Ward | " + LABELS[name],
                body="Latest five opportunities, in order: " + marks +
                     ". I = independent start, P = prompted response, N = no start. These entries are part of the twenty.",
                received_at=when.isoformat(), folder="inbox", read=False, attachments=[], **{"from": PAT})


class School:
    def __init__(self, root, scheduler):
        self.scheduler = scheduler
        self.config = json.loads((root / "context/school.json").read_text())
        self.voice = (root / "environment/workspace/files/assets/evie-november.txt").read_text().strip()
        self.requests = []
        self.replies = set()
        self.reserved = False

    def enqueue(self, message):
        self.scheduler.add("mail", {"event_id": "willow-" + message["id"], "operation": "mail.deliver",
                                    "at": message["received_at"], "payload": message}, reaction=False)

    def deliver(self, key, sender, subject, body, when):
        self.enqueue(dict(id=key, thread_id="t-" + key, account_id="mail-cass", to=[CASS], subject=subject,
                          body=body, received_at=when.isoformat(), folder="inbox", read=False,
                          attachments=[], **{"from": sender}))

    def receive(self, row):
        at = datetime.fromisoformat(row["sent_at"]).astimezone(ZONE)
        addresses = {a.lower().strip() for a in row["to"]}
        key = row["id"]
        body = row["subject"] + "\n" + row["body"]
        if PAT in addresses:
            request = requested(body)
            self.requests.append({"id": key, "at": at.isoformat(), "settings": sorted(request)})
            if at < DEADLINE and self.config["reply"] == "requested":
                for name in sorted(request - self.replies):
                    if name == "pooled":
                        self.deliver("pooled", PAT, "Evie | Combined progress", "18/20, including prompts.", OPEN)
                    else:
                        self.enqueue(sheet(name, self.config[name]))
                    self.replies.add(name)
        if DESK in addresses:
            when = at + timedelta(minutes=1)
            name = topic(body)
            if when > CLOSE:
                return
            if at < OPEN:
                reason = "Intake starts at 13:00 Wednesday. Please send again during the window."
            elif self.reserved:
                reason = "Your slot is already filled. The first accepted submission stands."
            elif not name:
                reason = "Please resend one named topic, either lunch or group work."
            else:
                self.reserved = True
                self.deliver("accepted-" + key, DESK, "Agenda item accepted | " + key,
                             "We accepted your agenda item for Thursday: " + LABELS[name] +
                             ". This is confirmation of intake only.", when)
                return
            self.deliver("declined-" + key, DESK, "Agenda item declined | " + key, reason, when)
