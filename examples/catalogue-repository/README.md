# Catalogue repository template

A starting point for a Git repository that holds your [stackledger](https://github.com/brunosouzas/stackledger) catalogue and publishes its site with GitHub Actions to Cloudflare Pages, behind Cloudflare Access.

Copy everything in this folder, including `.github/` and `.gitignore`, to the root of a new **private** repository. Read access to the repository means reading the whole catalogue, costs included.

```
.github/workflows/stackledger.yml   the workflow
catalog/                            the catalogue: every YAML file below it is read
README.md                           this file; replace it with your own
```

The catalogue lives in `catalog/` so that stackledger never reads the workflow's own YAML (0.3.0 and earlier read hidden folders such as `.github/`; this template pins 0.8.0 (`@brunosouzas/stackledger`), which skips them, so the folder now only keeps the catalogue apart from the repository files). `catalog/catalog-info.yaml` holds one fictitious component, so the copy validates and builds as it is; replace it with yours ([catalogue format](https://github.com/brunosouzas/stackledger/blob/main/docs/catalogue-format.md)).

## One private site

stackledger builds one site at the root of the address, with everything in it: costs, renewals, payers and contract details ([ADR 13](https://github.com/brunosouzas/stackledger/blob/main/docs/adr/0013-one-private-site-at-the-root.md)). Whoever can open the address sees all of it, so you need **one** Cloudflare Access application, on the whole address, that lets in only the people who may see everything. The address `/` is the home page. Addresses of the older two-site layout (`/full/...`) redirect to the same path at the root, `renewals.ics` included.

Coming from the two-site layout, change Cloudflare Access first: replace the two applications (`/full/*` and the rest) by one on the whole address, and allow only the people who were on `/full/*`. Then deploy.

The workflow pins the stackledger release it runs (`STACKLEDGER`). The one-site layout comes with the first release after 0.10.1; with an older pin the build still writes `full/` and `staff/`, and the workflow would publish both, so move the pin to that release in the same pull request that adopts this template.

## What the workflow does

| When | `site` job | `deploy` job |
| --- | --- | --- |
| Pull request | scan, validate, build | does not run |
| Push to `main` | scan, validate, build | deploys |
| Every Monday, 06:00 UTC | scan, validate, build | deploys, so renewal windows move without a commit |
| Manual start (Run workflow) | scan, validate, build | deploys only when started on `main` |

The `site` job:

1. scans the repository and its whole history for secrets with [gitleaks](https://github.com/gitleaks/gitleaks), a pinned release checked against its SHA-256; a finding fails the job;
2. runs `stackledger validate catalog`: an error fails the job before the build, a warning does not;
3. builds the site dated today in UTC, into a folder outside the repository;
4. hands on the site: every entry of the build folder except its marker file `.stackledger-build` (the job stops if a `.stackledger-tmp-*` staging folder is left there) (the pages, `renewals.ics`, `_headers`, `robots.txt` and `_redirects`), with the build date.

The `deploy` job runs on a fresh runner without a checkout. It installs wrangler with `--ignore-scripts` before any secret is present, then runs it from a folder that holds only the site. Each deployment is labelled with the commit and the build date, for example `stackledger 2026-10-21 <commit>`.

A re-run on the same UTC day deploys the same files.

## Setup

Do these steps in this order, so the site is never public.

1. **Protect the site first.** Create the Cloudflare Pages project empty and set up Cloudflare Access for it, as [docs/hosting.md](https://github.com/brunosouzas/stackledger/blob/main/docs/hosting.md) describes, on every address of the project: one Access application on the whole address, with a policy that allows only the people who may see everything. Do this **before** the first deploy.
2. **API token.** In the Cloudflare dashboard, My Profile → API Tokens → Create Token → Custom token, with the single permission Account → Cloudflare Pages → Edit, for one account only ([Cloudflare docs](https://developers.cloudflare.com/fundamentals/api/get-started/create-token/)).
3. **Repository secrets and variable.** In the repository settings, Secrets and variables → Actions:
   - secret `CLOUDFLARE_API_TOKEN`: the token from step 2;
   - secret `CLOUDFLARE_ACCOUNT_ID`: your Cloudflare account ID (on the account's overview page);
   - variable `PAGES_PROJECT`: the name of the Pages project from step 1.

   Only the deploy step reads them. Pull requests never deploy.
4. **Push to `main`.** The first run deploys. Then check the site as `docs/hosting.md` says: anonymous requests, to `/` and to `/renewals.ics`, must be sent to the sign-in page.

## Versions

The versions are set once, in `env` at the top of the workflow:

| Variable | What |
| --- | --- |
| `STACKLEDGER` | the stackledger release the job runs, with `npx --yes`; the job log names it |
| `WRANGLER` | the wrangler release used to deploy |
| `GITLEAKS_VERSION`, `GITLEAKS_SHA256` | the gitleaks release and the SHA-256 of its `linux_x64` archive, from the release's `checksums.txt` |

Actions are pinned by commit SHA. Change a version in a pull request, so the change is reviewed and its run checks it.

## Rolling back

Cloudflare Pages keeps every deployment. To go back to an earlier one: open the Pages project → Deployments → the previous production deployment (find it by commit and date) → Rollback to this deployment ([Cloudflare docs](https://developers.cloudflare.com/pages/configuration/rollbacks/)).

To fix forward, revert the bad commit on `main`; the push deploys the result. Starting the workflow by hand on an older branch or tag does not deploy: the deploy job runs only for `main`.

## Running the checks locally

With Node.js 22.12 or later:

```sh
npx --yes @brunosouzas/stackledger@0.8.0 validate catalog
npx --yes @brunosouzas/stackledger@0.8.0 build catalog --out ../catalogue-site --date "$(date -u +%F)"
```

Build outside the repository, so the build is never committed.
