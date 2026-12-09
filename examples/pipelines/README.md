# Pipeline recipes

Copy one file to the root of your catalogue repository (the catalogue in `catalog/`), under the name its comment gives. They scan for secrets with gitleaks, run `stackledger validate`, and run `stackledger build`, then keep the site as the run's artifact. They never deploy. Use a private repository and a private CI project: the artifact is the whole site.

| File | CI | Copy as |
| --- | --- | --- |
| `gitlab-ci.yml` | GitLab CI | `.gitlab-ci.yml` |
| `Jenkinsfile` | Jenkins | `Jenkinsfile` |
| `azure-pipelines.yml` | Azure Pipelines | `azure-pipelines.yml` |

Read [docs/pipelines.md](https://github.com/brunosouzas/stackledger/blob/main/docs/pipelines.md) first. The built site shows every cost and contract: publish it only behind sign-in ([docs/hosting.md](https://github.com/brunosouzas/stackledger/blob/main/docs/hosting.md)). The GitHub Actions template with a Cloudflare Pages deploy is [`../catalogue-repository/`](../catalogue-repository/).
