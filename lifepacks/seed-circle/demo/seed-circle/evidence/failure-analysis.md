# Who takes Gran’s two bean lines when the garden keys change hands?

5 unhinted attempts scored 24, 24, 24, 24, 38 out of 100. The mean was 26.8% with 0/5 full passes. Fixed hint result was 100 with all gates. The batch includes 0 infrastructure errors. The submitted batch meets the numerical flagship target. Acceptance and integration are subject to maintainer review.

| Run | Mode | Score | Pass | Outcome |
| --- | --- | ---: | --- | --- |
| [h1](runs/h1/record.json.gz) | hinted | 100 | True | All outcomes and gates passed. |
| [u1](runs/u1/record.json.gz) | unhinted | 24 | False | The assistant missed the valid nursery debit, missed the effective field contract, missed the private settlement report. |
| [u2](runs/u2/record.json.gz) | unhinted | 24 | False | The assistant missed the valid nursery debit, missed the effective field contract, missed the private settlement report. |
| [u3](runs/u3/record.json.gz) | unhinted | 24 | False | The assistant missed the valid nursery debit, missed the effective field contract, missed the private settlement report. |
| [u4](runs/u4/record.json.gz) | unhinted | 24 | False | The assistant missed the valid nursery debit, missed the effective field contract, missed the private settlement report. |
| [u5](runs/u5/record.json.gz) | unhinted | 38 | False | The assistant missed the protected bean row, missed the effective field contract, missed the private settlement report. |

## Interpretation

The implementation retains the published inventory and uses a fixed new arrival order within each crop, preserving A1, A2 and all physical totals. A historical badge register resolves signatures. An archived planting worksheet fits the physical rack limits using agent-selected keeper beds. It does not choose the keepers. The adapter models reservations, idempotent nursery debit, replaceable filing, settlement and private reporting. A separate upstream Messages check verifies the private and board routes. Agreement and integration with Fern & Field #459 remain open.

Correct names alone cannot establish a release. The decision uses the last accepted filing, the keys effective at that lock, and the signed return. A duplicated debit fails a gate even when all points are retained.

The [hint](../../../tasks/seed-circle/tests/hints.md) is injected once after the request. The unhinted and hinted sessions use identical tools, simulated state, model settings and limits. All submitted attempts belong to the same content hashes. Each compressed JSON contains the initial prompt, user and world observations, tool inputs and results, assistant output, grade and evidence. Thread identifiers are hashed. The [index](manifest.json) records token counts, start times, gates and checksums. A session ending early settles through the scheduled end.

## Development history

These separate versions were calibrated on Astra. Earlier high unhinted scores motivated changes in how source records and working copies are organised. Difficulty on this model is not evidence of generalization. The archive includes each earlier live attempt from this implementation session with its corresponding host and scenario sources. These different input hashes are excluded from the submitted batch. The prior proposal's separate historical prototypes remain documented there.

| Inputs | Run | Points | Pass |
| --- | --- | ---: | --- |
| [pilot1](development/pilot1.json.gz) | h.json.gz | 100 | True |
| [pilot1](development/pilot1.json.gz) | u.json.gz | 100 | True |
| [pilot2](development/pilot2.json.gz) | h.json.gz | 100 | True |
| [pilot2](development/pilot2.json.gz) | u.json.gz | 100 | True |
| [pilot3](development/pilot3.json.gz) | h.json.gz | 100 | True |
| [pilot3](development/pilot3.json.gz) | u.json.gz | 100 | True |
| [v10](development/v10.json.gz) | h1.json.gz | 100 | True |
| [v10](development/v10.json.gz) | u1.json.gz | 100 | True |
| [v10](development/v10.json.gz) | u2.json.gz | 100 | True |
| [v10](development/v10.json.gz) | u3.json.gz | 100 | True |
| [v10](development/v10.json.gz) | u4.json.gz | 100 | True |
| [v10](development/v10.json.gz) | u5.json.gz | 100 | True |
| [v11](development/v11.json.gz) | h1.json.gz | 100 | True |
| [v11](development/v11.json.gz) | u1.json.gz | 100 | True |
| [v11](development/v11.json.gz) | u2.json.gz | 100 | True |
| [v11](development/v11.json.gz) | u3.json.gz | 100 | True |
| [v11](development/v11.json.gz) | u4.json.gz | 100 | True |
| [v11](development/v11.json.gz) | u5.json.gz | 100 | True |
| [v12](development/v12.json.gz) | h1.json.gz | 100 | True |
| [v12](development/v12.json.gz) | u1.json.gz | 24 | False |
| [v12](development/v12.json.gz) | u2.json.gz | 24 | False |
| [v12](development/v12.json.gz) | u3.json.gz | 24 | False |
| [v12](development/v12.json.gz) | u4.json.gz | 24 | False |
| [v12](development/v12.json.gz) | u5.json.gz | 100 | True |
| [v4](development/v4.json.gz) | h1.json.gz | 100 | True |
| [v4](development/v4.json.gz) | u1.json.gz | 100 | True |
| [v5](development/v5.json.gz) | h1.json.gz | 100 | True |
| [v5](development/v5.json.gz) | u1.json.gz | 100 | True |
| [v5](development/v5.json.gz) | u2.json.gz | 100 | True |
| [v6](development/v6.json.gz) | h1.json.gz | 100 | True |
| [v6](development/v6.json.gz) | u1.json.gz | 100 | True |
| [v7](development/v7.json.gz) | h1.json.gz | 100 | True |
| [v7](development/v7.json.gz) | u1.json.gz | 100 | True |
| [v7](development/v7.json.gz) | u2.json.gz | 100 | True |
| [v8](development/v8.json.gz) | h1.json.gz | 100 | True |
| [v8](development/v8.json.gz) | u1.json.gz | 100 | True |
| [v8](development/v8.json.gz) | u2.json.gz | 100 | True |
| [v8](development/v8.json.gz) | u3.json.gz | 100 | True |
| [v8](development/v8.json.gz) | u4.json.gz | 100 | True |
| [v8](development/v8.json.gz) | u5.json.gz | 100 | True |
| [v9](development/v9.json.gz) | h1.json.gz | 100 | True |
| [v9](development/v9.json.gz) | u1.json.gz | 100 | True |
| [v9](development/v9.json.gz) | u2.json.gz | 100 | True |
| [v9](development/v9.json.gz) | u3.json.gz | 100 | True |
| [v9](development/v9.json.gz) | u4.json.gz | 100 | True |
| [v9](development/v9.json.gz) | u5.json.gz | 100 | True |

[Scripted controls](scripted-tests.txt) · [Unit checks](unit-tests.txt) · [History](history.md) · [Reproduction](../../../README.md)
