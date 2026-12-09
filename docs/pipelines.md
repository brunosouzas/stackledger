# Pipeline recipes for any CI

A catalogue repository needs the same three steps on every CI system. The [GitHub Actions template](../examples/catalogue-repository/) adds a Cloudflare Pages deploy; these recipes stop after the build, because where the site goes depends on your host ([hosting](hosting.md)). They are recipes, never dependencies: stackledger has no CI-specific code, and you copy a file and change a pin.

## The three steps

Run them in this order, from the repository root, on every merge request or pull request, on the default branch and once a week (renewal windows move with the date).

1. **Scan for secrets.** [gitleaks](https://github.com/gitleaks/gitleaks), a pinned release checked against its SHA-256, over the repository and its whole history: `gitleaks git --redact --exit-code 1 .`. The checkout must not be shallow. A finding fails the run before anything else runs.
2. **Validate.** `npx --yes "@brunosouzas/stackledger@<version>" validate catalog`. An error fails the run; a warning does not.
3. **Build.** `npx --yes "@brunosouzas/stackledger@<version>" build catalog --out site --date "$(date -u +%F)"`. Build into a folder the repository does not commit (add `site/` to the catalogue repository's `.gitignore`). Then stop if the folder holds a `.stackledger-tmp-*` staging folder, and remove the marker file `.stackledger-build`; what is left is the site's files ([site publication rules](site.md#publishing-the-output)).

Needs Node.js 22.12 or later, `curl` and `tar`.

## The recipes

| CI | File | Copy it as |
| --- | --- | --- |
| GitLab CI | [`gitlab-ci.yml`](../examples/pipelines/gitlab-ci.yml) | `.gitlab-ci.yml` |
| Jenkins | [`Jenkinsfile`](../examples/pipelines/Jenkinsfile) | `Jenkinsfile` |
| Azure Pipelines | [`azure-pipelines.yml`](../examples/pipelines/azure-pipelines.yml) | `azure-pipelines.yml` |

Each file keeps the site as the run's artifact and nothing more: no deploy, no credential, no secret. The catalogue stays in `catalog/`, as in the GitHub template. All three pin `STACKLEDGER`, `GITLEAKS_VERSION` and `GITLEAKS_SHA256` once, at the top; change a pin in a reviewed change so its run checks it.

Per CI:

- **GitLab CI.** `GIT_DEPTH: "0"` gives gitleaks the full history. The `node:22` image has `curl` and `tar`. The run starts for merge requests, the default branch and schedules; create the weekly schedule under Build, Pipeline schedules.
- **Jenkins.** Uses the Docker Pipeline plugin to run in `node:22`. Without Docker, use an agent with Node.js, `curl` and `tar` and drop the `docker` agent. Make the job check out the full history (no shallow clone), and add a weekly trigger (`triggers { cron('H 6 * * 1') }`) if you want one.
- **Azure Pipelines.** `fetchDepth: 0` gives gitleaks the full history, and `persistCredentials: false` keeps the token out of the working copy. The weekly run is the `schedules` block.

## Publishing the site

The artifact is the whole private site: costs, renewals, payers and contracts. Publish it only behind a sign-in for the people who may see everything, on every address ([hosting](hosting.md), [ADR 13](adr/0013-one-private-site-at-the-root.md)). Add a deploy stage after the build that fits your host, running only for the default branch and never for a merge or pull request, with the host's credential present in that stage alone. The artifact of a request from a fork or a person you do not trust must never be published.
