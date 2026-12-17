## ADDED Requirements

### Requirement: Steps that use a skill
The page of a skill, playbook or agent that a step of a valid process uses SHALL show `Used in` and, for each such step, the step's name and the process's shown name, linking `processes/<name>/`, ordered by process then step order. An item no step uses SHALL show no `Used in`.

#### Scenario: Agent at a gate
- **WHEN** the step `Review` of the process `Deliver a change` uses `agent:reviewer`
- **THEN** the agent's page shows `Used in` with `Review` of `Deliver a change`, linking `/processes/deliver-change/`

#### Scenario: Unused skill
- **WHEN** no step uses the skill `writer`
- **THEN** its page shows no `Used in`
