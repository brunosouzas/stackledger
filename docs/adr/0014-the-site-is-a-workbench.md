# 14. The site is a workbench

- Status: Accepted
- Date: 2026-12-17

## Context

Up to 0.17 the site wore the Astroplate theme of brunosouzas.com: a navbar with one link per division, a home of two cards (Software and Skills) under a banner, and stylesheets copied from the theme with their own sizes and spacing. stackledger is read to answer a few questions (what needs attention, what it costs, what renews next, what is there), and the home answered none of them: every answer was a click away. The theme's code also had to keep its licence and its spacing in step with the design system by hand.

The brunosouzas family (signwright) now carries a site spacing scale and grid (`--ds-site-space-*`, `--ds-site-grid-*`), the state colours and the state sign, and each product's Signature and Part marks. A layout can be written on those alone.

## Options considered

1. Keep the Astroplate base and add modules to its home.
2. A workbench: a tab bar of divisions, and a home of modules that each answer one question, written on the design system's tokens only, with no theme underneath.

## Decision

Option 2.

- **Tab bar.** The header is the Signature, the site title and one tab per division that has data: Overview, Software and, with a skill set, Skills. No tab is shown for a division without data (no Products or Processes before they exist). Each division keeps its own sub-navigation under the bar.
- **Modules.** The home is a grid of modules, each an `article` with the ink frame and no shadow. Its heading is the question it answers. Its state, when it has one, is a state badge (a disc in the state colour beside the state sign) followed by a visible word, never colour alone. Then come its content and its closing links. A module without data is not drawn, and the grid closes its rows without holes: 4 columns from 1024 px, 2 from 640 px, 1 below, with the map spanning 2 × 2.
- **No colour without a state.** Outside the map drawing, a module uses a colour only to show a state; no decorative drawing, board or dotted ground, and no amounts converted between currencies.
- **No theme underneath.** The site has one hand-written stylesheet, `site.css`, whose margins, paddings and gaps are `0`, `auto` or the design system's spacing and grid variables, and a test refuses any other value. No Astroplate file, rule or derived code remains.
- **Lists on a phone.** Below 640 px every list table becomes labelled blocks and keeps its table roles.

The rules come from the studio contract of SW-445 and the brunosouzas family's own decisions: the marks follow signwright ADR 0021 and the colours its ADR 0017. They are written here because this repository is public and must carry its own rules.

## Consequences

- The home changes for every reader: the banner and the two cards are gone, replaced by the attention, map, cost, renewals, software, skills and links modules.
- The fonts move to IBM Plex (Sans, Serif and Mono), as signwright 0.30.0 does. A standalone map SVG names `'IBM Plex Sans'`.
- A new division (Products, Processes) gets its tab and its home modules in the change that gives it data.
- A spacing value outside the tokens fails the unit tests; a change that needs a new size asks signwright for a token first.
