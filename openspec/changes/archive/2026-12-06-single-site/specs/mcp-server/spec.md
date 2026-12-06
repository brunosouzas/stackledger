## MODIFIED Requirements

### Requirement: Logs
The server SHALL write to stderr one line when it starts, with the absolute folder, the view and the number of tools, then, with `--view staff`, one line saying the staff view is deprecated and unused by the site, and one line for each tool error, with the tool name and the reason. No log line SHALL contain a catalogue value other than the arguments of the call.

#### Scenario: Start line
- **WHEN** the server starts with `--view staff`
- **THEN** stderr has one line naming the folder, `staff` and 4 tools, then one line saying the staff view is deprecated

#### Scenario: Failed call line
- **WHEN** `get_item` is called with `component:ghost`
- **THEN** stderr gets one line naming `get_item` and the reason
