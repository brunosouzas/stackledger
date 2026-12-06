## ADDED Requirements

### Requirement: Report source and date
The report SHALL be computed from the `full` view only, for a report date and a renewal window of `days` days (default 90). In the site the report date is the same resolved date as the map (`build --date`, or the local date captured once) and the window is 90 days.

#### Scenario: Reports at the root
- **WHEN** the site is built
- **THEN** it has `/reports/` and `/renewals.ics`, and the site's sub-navigation links the Reports page

#### Scenario: Site report date
- **WHEN** the site is built with `--date 2027-06-01`
- **THEN** the Reports page and the calendar use `2027-06-01` as the report date

## MODIFIED Requirements

### Requirement: Reports page
The site SHALL have a Reports page at `/reports/` with the renewals, overdue and unknown dates; the recurring totals per currency with their incomplete counts; the three groupings; the one-off and planned lists; the incomplete licences; and a link to `renewals.ics`. Each licence links to its page.

#### Scenario: Page content
- **WHEN** the site of the example is built
- **THEN** `/reports/` shows the GBP totals per month and per year and links `renewals.ics`

## REMOVED Requirements

### Requirement: Source and date
**Reason**: ADR 13: one private site at the root
**Migration**: Report source and date, the same requirement under a new name (its scenario changed).
