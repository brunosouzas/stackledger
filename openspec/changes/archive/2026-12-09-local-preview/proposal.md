## Why

Roadmap v2 item 7 (SW-168). A built site is static files with relative URLs, but a page opened with `file://` has no `_headers`, no `_redirects`, no folder indexes and no Content Security Policy as a host sends it, so a person who only wants to look at their catalogue has no simple way to see it as it will be published. Hosting needs a repository and a pipeline; looking at it should not.

## What Changes

- New command `stackledger preview <built-site-folder> [--port N]`. It serves a folder written by `stackledger build` on `127.0.0.1` and prints the address on stderr. It stays until Ctrl+C (SIGINT) or SIGTERM, then exits 0.
- It binds to `127.0.0.1` only. There is no `--host` option and no way to change the address. It answers only `GET` and `HEAD`, only for the Host names `127.0.0.1:<port>` and `localhost:<port>` (a DNS-rebinding page gets 403), never lists a folder, never serves a name that starts with a dot, and never follows a link out of the folder.
- It sends the headers of the build's `_headers` and follows the rules of its `_redirects`, as the hosting recipes do, and adds `Cache-Control: no-store`.
- It serves only a folder that holds the build marker (a regular file with the exact marker text), so a folder that is not a build is never served.
- A guide, `docs/local.md`: use stackledger without a repository (a catalogue in a local folder, `build`, `preview`).
- Default port 4321; `--port 0` takes a free one.

## Capabilities

### New Capabilities

- `preview-command`: `stackledger preview`.

### Modified Capabilities

None.

## Out of scope

- Building from `preview` (no watch mode, no rebuild on change): run `build` again and reload.
- Binding to another address, HTTPS, or any sign-in: it is a local viewer, not a host (ADR 5, ADR 6).
- Serving a catalogue folder directly, or a folder `build` did not write.
- Opening the browser.

## Implicit requirements

- **Errors and invalid input:** requirement. A missing folder, a folder without the marker, a bad `--port`, an unknown option or an extra argument exit 2 with the usage and empty stdout; a port that cannot be bound exits 1 with one line; a bad request path is 404, a bad method 405, a bad Host 403.
- **Limits:** n/a: files are streamed, nothing is held in memory but the two small policy files; one person's browser is the only client.
- **Repetition and idempotency:** requirement. Answers depend only on the folder; a second preview on the same port fails with exit 1 instead of sharing it.
- **Concurrency:** n/a: read-only requests, no shared state.
- **Security:** requirement. Loopback only; the Host check; no directory listing; dot names and links out of the folder are not served; the headers of `_headers` (Content Security Policy included) are sent; nothing is written; no network call but listening.
- **Logs and observability:** requirement. One line on stderr with the folder and the address; stdout stays empty; requests are not logged.

## Documentation

- `docs/local.md` (new), `docs/site.md`, `docs/architecture.md` (module map), `docs/roadmap.md` (row 7), `AGENTS.md` (implemented list), `README.md` (usage table and contents).
