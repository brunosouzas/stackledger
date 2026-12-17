# The demo

<https://stackledger-demo.pages.dev/> is a public stackledger site with fictitious data, built from [`examples/demo/`](../examples/demo/) with the latest release. Anyone can open it without signing in; its pages carry `noindex`, so search engines leave it out. It is there to show what stackledger does: a real catalogue is never published this way ([Hosting](hosting.md#a-public-site-of-fictitious-data)).

It shows every feature of the current examples in one site:

- the Northwind software and licences, with the software map over central London;
- the home's attention, cost, renewal, software, skills and links modules;
- four Claude Code plugin marketplaces: three and a loose skill drawn as journeys and marketplace zones on the skills map, and the Loomwork one on the product family map;
- components that follow skill journeys, and skills that declare the software they use, linked both ways;
- two Loomwork processes (`/processes/`), drawn as paths with gates and followed by two of the three products, so the coverage shows one gap;
- two named maps, the Loomwork product family (`/maps/family/`) and the delivery map (`/maps/delivery/`), whose stations mix software and skills.

## How it is deployed

The workflow [`.github/workflows/demo.yml`](../.github/workflows/demo.yml) builds and deploys it:

- after every published release, with that release, from the tagged commit's examples;
- when the owner runs it by hand (Run workflow), from `main`, with the version in `package.json` or the one given.

It has two jobs, so the deploy token never exists while the released package or its dependencies run:

- **build**, with no environment and no secret, installs the released package outside the checkout with `--ignore-scripts`, runs `validate` and `skills validate` on the demo, builds it with that day's date, and hands on every entry of the build folder except its `.stackledger-build` marker as an artifact;
- **deploy**, in the GitHub environment `demo`, installs only wrangler, with `npm ci` from the lockfile in `scripts/demo-deploy/`, uploads the artifact to the Cloudflare Pages project `stackledger-demo`, and checks the public site: the home serves the version it built and carries `noindex`, and the map, both named maps, the skills map, the reports and the calendar file answer 200.

The build job also audits that lockfile (`npm audit`, any advisory fails), since those packages run with the token. To move wrangler, change its version in `scripts/demo-deploy/package.json`, run `npm install --prefix scripts/demo-deploy --package-lock-only --ignore-scripts`, and commit both files.

`test/unit/demo-workflow.test.ts` checks that shape: the pins, the permissions, the token in the deploy step alone, and the skill folders.

## Setup, once

The owner does these steps before the first run, in this order:

1. In Cloudflare, create an account API token named `gh-stackledger-demo-pages` with **Account → Cloudflare Pages → Edit** only. Cloudflare cannot limit it to one project: whoever holds it can deploy to, or delete, every Pages project of the account, which is why it lives in an environment that only `main` and release tags reach.
2. In the Pages project `stackledger-demo`, check that the production branch is `main` (the workflow deploys with `--branch main`).
3. In this repository's settings, create the environment `demo` with deployment refs limited to **Selected branches and tags**: the branch `main` and the tag pattern `v*` (a release run's ref is its tag). Add the variable `CLOUDFLARE_ACCOUNT_ID` and the secret `CLOUDFLARE_API_TOKEN`.
4. In Cloudflare Zero Trust, delete the Access applications that cover `stackledger-demo.pages.dev` and `*.stackledger-demo.pages.dev`. Then `curl -sI https://stackledger-demo.pages.dev/` must answer 200, not 302. While they exist, the run deploys and then fails its public check.
5. Run the workflow by hand from `main` (Actions → Demo → Run workflow).

## Change the demo

Edit the files in `examples/demo/catalogue/`. `software.yaml` started as a copy of `examples/northwind/catalog-info.yaml`, `projects.yaml` of the journeys example's components, and `family.yaml` of the product family example; each now belongs to the demo. The demo reads the skill sets of `examples/northwind-journeys/` and `examples/northwind-family/skills/`. `examples/northwind-skills/` is left out, because it carries its own skills map file and a skill set has one.

`test/integration/demo.test.ts` checks that the demo validates with no error or warning, that its skill set does too, and that its site has the pages and links listed above. After a change the screenshots show, retake the README's screenshots from the demo:

```sh
npm run build && node scripts/screenshots.mjs
```

It needs Playwright's Chromium, as the browser tests do (`npx playwright install chromium`, once).

The script builds the demo with the date 2027-06-01, so the renewals and attention items it shows do not depend on the day it runs.
