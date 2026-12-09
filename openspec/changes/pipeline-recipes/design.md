# Design: pipeline-recipes

No technical decision between real alternatives: the recipes repeat the GitHub template's `site` job in each CI's syntax, with the same pinned gitleaks and `npx --yes "$STACKLEDGER"`. Two differences, both forced by the CI: the build folder is inside the workspace (GitLab keeps only artifacts under the project directory), and the commands are POSIX `sh` (Jenkins' `sh` step is not bash), so the staging check uses `ls -d` instead of `compgen`.
