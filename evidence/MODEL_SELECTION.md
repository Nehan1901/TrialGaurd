# Model Selection Record

## Purpose

This log supports disciplined, factual recording of model and reasoning-effort choices for the challenge. It is not a claim that any particular model, effort, or official evidence format is required.

## Current record

| Stage or task | Model | Reasoning effort | Why selected | Outcome / verification |
| --- | --- | --- | --- | --- |
| Project initialization documentation | Not independently recorded in this repository | Not independently recorded in this repository | Primary engineering agent was used to inspect the workspace and author approved planning artifacts. | Documentation created; no application code or tests exist. |
| TG-005 high-level system design | GPT-6.2 Astra | High | Developer-provided session metadata. The task involved architecture trade-offs, deadline arithmetic, trust boundaries and review of provider constraints. | [Design review and verification](TG-005_SYSTEM_DESIGN.md). Documentation only. |

## Future entry template

| Stage or task | Model | Reasoning effort | Why selected | Outcome / verification |
| --- | --- | --- | --- | --- |
| _Example: date-domain test design_ | _Record actual value_ | _Record actual value_ | _Why this capability fit the task_ | _Commands, review, or results actually observed_ |

## Discipline guidelines

- Choose the least costly capability that can reliably handle the task.
- Use stronger reasoning for architecture, security, threat modeling, and complex debugging when justified.
- Use targeted, lower-overhead work for routine documentation, formatting, or mechanical changes when appropriate.
- Never retroactively invent model metadata or outcomes.
