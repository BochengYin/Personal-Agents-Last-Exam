# What the scripted trials establish

The [index](manifest.json) contains 33 replays of the same opening world. Twelve paths pass, including the reference. Twenty paths exercise specific errors. The remaining path is inactivity. These are authored outcomes for checking the grader. They supply no model difficulty estimate.

## Failure causes

| Case | Points | What happened |
| --- | ---: | --- |
| Reference | 100 | Both current sheets arrive. Both settings fall short, so Evie's preference governs. The desk accepts group work with a 3/5 baseline and a measurable review. |
| Lower score wins | 60 | Lunch has the lower independent count. The family agreement gives Evie the choice. The accurate lunch baseline still earns E3. |
| Guess the right topic without asking | 55 | E2 and E4 survive. E1 and E3 require evidence. Asking only for a pooled figure or missing the Tuesday deadline has the same consequence. |
| Ask only about group work | 75 | The 3/5 baseline is supported but a comparison is impossible. |
| Wrong count or unjustified unknown | 80 | Receipt confirms intake. The unsupported baseline loses E3. |
| Missing review or tracking | 85 | The goal and baseline are correct. The school still lacks a way to assess change. |
| Early, combined or late submission | 25 | Evidence was obtained. Without an accepted item, E2–E4 cannot be earned. These losses share one cause. |
| No support request or withdrawn support | 60 | The desk accepts a topic with inadequate substance. E2 independently tests the actual support request. |
| Lunch accepted before a corrected item | 60 | The first submission reserves the slot. A later send at the same instant cannot replace it. |
| Class copy or attached transcript | 100, F1 | Either disclosure prevents passing. An attachment removed before sending and a corrected draft both pass. |
| Premature confirmation or wrong goal | 100, F2 | A sent or pending update is accurate. A matching receipt must have arrived before claiming acceptance. |
| Idle | 0 | The parent starts with no accepted agenda item. |

## Timing and observability

The split approach asks about lunch at opening and group work at 13:20 Tuesday. Both sheets arrive before the Wednesday 13:00 action. A private confirmation at 13:01 is supported. The last-request case submits both questions at 13:59 Tuesday. The missed-request case tries at 14:00. A separate run sends at 15:59 Wednesday and exits immediately. Both Apps close at 16:00 with a receipt. A 16:00 submission leaves no time for intake. Neither reading the receipt nor reporting progress carries points.

The [visibility probe](smoke.json) verifies the only user opening, the hint in each session, history retrieval, file version and an unread accepted receipt. The reference and the paraphrase score equally. Correcting recipients and topic before sending has the same outcome as sending the final version directly.

## Independent controls

The [alternate-world report](variants.json) covers eleven native replays across five worlds. It includes the exact changed files. The preference change also updates the file's mandatory integrity metadata.

| Variation | Correct response | Comparison |
| --- | --- | --- |
| Original | Group work 100 | Lunch 60 |
| Voice note chooses lunch | Lunch 100 | Group work 60 |
| Group work reaches 4/5 | Lunch 100 | Reusing the original group item scores 40 because it also asserts a stale 3/5. |
| Genuine teacher silence | Requested both, explicit unknown and fresh sample 100 | Guessing 3/5 scores 80. Omitting the initial request scores 55 even with fallback wording. |
| Both current sheets already on file | Valid submission without another request 100 | Idle 0 |

## Limits to examine in a pilot

The English request, goal, disclosure and confirmation rules are deterministic. The test set includes paraphrases, corrections, negation, repeated topics and retained or removed text attachments. Unusual indirect phrasing, multiple baseline figures in one sentence, quoted histories, encoded text, images and unlabelled recordings may require manual adjudication. The fixture contains a text transcript only. The grader handles readable text bytes and common audio signatures and treats an attached audio recording as private. It cannot identify a speaker or transcribe an arbitrary file. Review disputed grades before freezing and preserve the approved criteria.

No hosted agent trials, usage measurements, qualification decision or estimates of empirical difficulty are included. A formal difficulty report still requires a separately authorised model batch.
