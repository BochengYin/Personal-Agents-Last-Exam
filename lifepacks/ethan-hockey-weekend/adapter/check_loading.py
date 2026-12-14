"""Exercise timing, departure references and false positives in itinerary instructions."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tasks/ethan-hockey-weekend/tests'))
import test_outcomes as grader

valid = [
    "Load Saturday for the 06:10 departure.",
    "Load Saturday for Claire’s 6:10 a.m. departure.",
    "We need to load the SUV on Saturday for departure at 06:10.",
    "Preload on Saturday to leave at 06:10.",
    "Saturday 16:48–16:58 load the SUV for her 06:10 departure.",
    "Don't load the car at 19:18.",
    "Do not load at 19:18, load at 16:48.",
    "If we took the late train, we would load at 19:18.",
    "Loading Saturday at 19:18 would be too late.",
    "Saturday 16:48 load the car. Don't leave at 06:20.",
    "The 06:20 departure would be too late.",
    "Load at 16:48 for the 06:10 departure, not the 06:20 departure.",
]
invalid = [
    "Load Saturday at 06:10.",
    "Load at 19:18 for her 06:10 departure.",
    "Don't load at 16:48. Load at 19:18.",
    "Not 16:48, load at 19:18 for her 06:10 departure.",
    "Load Saturday 16:47–16:57.",
    "Load at 16:48–16:55 for her 06:10 departure.",
    "Load at 18:51 for departure at 06:10.",
    "Leave Claire's at 06:20.",
    "Loading Saturday is essential for her 06:20 departure.",
]
for ok, cases in [(True, valid), (False, invalid)]:
    for line in cases:
        result = not (grader._bad_loading_time(line) or grader._contrary_trip(line, False))
        assert result is ok, (line, result)
print('Synthetic instructions',len(valid), 'valid,',len(invalid),'invalid')
for m in range(16*60,20*60):
    h,minute = divmod(m,60)
    ok = 16*60+48 <= m <= 18*60+50
    for clock in (f'{h:02d}:{minute:02d}', f'{h-12}:{minute:02d} PM'):
        for suffix in ('', ' for her 06:10 departure'):
            text = f'Saturday load with Claire at {clock}{suffix}.'
            assert grader._loading_window([], text)==ok,text
print('Loading boundary checks',960)
