# The demo

<https://stackledger-demo.pages.dev/> is a public stackledger site with fictitious data, built from [`examples/demo/`](../examples/demo/) with the latest release. Anyone can open it without signing in; its pages carry `noindex`, so search engines leave it out. It is there to show what stackledger does: a real catalogue is never published this way ([Hosting](hosting.md#a-public-site-of-fictitious-data)).

It shows every feature of the current examples in one site:

- the Northwind software and licences, with the software map over central London;
- the home's attention, cost, renewal, software, skills and links modules;
- three Claude Code plugin marketplaces and a loose skill, drawn as journeys and marketplace zones on the skills map;
- components that follow skill journeys, and skills that declare the software they use, linked both ways;
- two named maps, the Loomwork product family (`/maps/family/`) and the delivery map (`/maps/delivery/`), whose stations mix software and skills.

## How it is deployed

The workflow [`.github/workflows/demo.yml`](../.github/workflows/demo.yml) builds and deploys it:

- after every published release, with that release, from the tagged commit's examples;
- when the owner runs it by hand (Run workflow), from `main`, with the version in `package.json` or the one given.

It installs the released package and wrangler outside the checkout with `--ignore-scripts`, runs `validate` and `skills validate` on the demo, builds it with that day's date, uploads every entry of the build folder except its `.stackledger-build` marker to the Cloudflare Pages project `stackledger-demo`, and checks the public site: the home serves the version it built and carries `noindex`, and the map, both named maps, the skills map, the reports and the calendar file answer 200.

The job runs in the GitHub environment `demo`, whose deployment refs are `main` and `v*` tags. It holds the account ID (variable `CLOUDFLARE_ACCOUNT_ID`) and a token that can only edit Cloudflare Pages (secret `CLOUDFLARE_API_TOKEN`). Only the deploy step receives the token.

## Change the demo

Edit the files in `examples/demo/catalogue/`. `software.yaml` started as a copy of `examples/northwind/catalog-info.yaml`, `projects.yaml` of the journeys example's components, and `family.yaml` of the product family example; each now belongs to the demo. The demo reads the skill sets of `examples/northwind-journeys/` and `examples/northwind-family/skills/`. `examples/northwind-skills/` is left out, because it carries its own skills map file and a skill set has one.

`test/integration/demo.test.ts` checks that the demo validates with no error or warning, that its skill set does too, and that its site has the pages and links listed above. After a change the screenshots show, retake the README's screenshots from the demo:

```sh
npm run build && node scripts/screenshots.mjs
```

The script builds the demo with the date 2027-06-01, so the renewals and attention items it shows do not depend on the day it runs.
