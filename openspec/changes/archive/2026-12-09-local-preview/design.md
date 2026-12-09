## Context

The build writes a static site with `_headers` and `_redirects` and a marker file. The repository already has a test server, `test/browser/serve.mjs`, that mimics a host; it is not shipped.

## Decisions

- **A small server of our own on `node:http`, no dependency.** Alternatives: `npx serve` or `astro preview` (new dependency or a second process, and neither can promise loopback, the Host check or the exact headers of the build). The server is about 100 lines in `src/site/preview.ts`; the command is `src/site/preview-command.ts`.
- **The headers and redirects are read from the build's own `_headers` and `_redirects`**, not from `policy.ts`, so the preview shows what the build says and a hand edit of the folder shows too.
- **The address is a constant.** `LOOPBACK` from `src/site/loopback.ts`; the Host header must name it (or `localhost`) with the bound port.
- **Only a build folder.** The marker check (as `build` uses for its output folder) is the guard against serving a home folder by mistake.
- **No file watching.** Building is the user's step; `Cache-Control: no-store` makes a reload show the new build.

## Risks

A person may expose the port with a tunnel; the Host check then answers 403 and the docs say the site shows everything.
