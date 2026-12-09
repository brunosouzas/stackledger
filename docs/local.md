# Using stackledger locally, without a repository

You do not need a Git repository, a pipeline or a host to look at your catalogue. `preview` is in the next release after 0.15.0; until then run it from a checkout (`node dist/cli.js preview`). Everything runs on your machine from a folder of YAML files, with Node.js 22.12 or later.

## 1. A catalogue folder

Any folder works. Start from the format in [catalogue format](catalogue-format.md), or copy the fictitious example from this repository, `examples/northwind/`, and change it. Check it:

```sh
npx @brunosouzas/stackledger validate ~/catalogue
```

Real catalogue data is private: it maps what you run and where. Keep it out of any public repository ([security](../README.md#security)).

## 2. Build the site

```sh
npx @brunosouzas/stackledger build ~/catalogue --out ~/catalogue-site
```

The output folder must be empty or an earlier build; a later build replaces it completely ([site](site.md#build)). Add `--skills <folder>` to include a skill set.

## 3. Look at it

```sh
npx @brunosouzas/stackledger preview ~/catalogue-site
```

It prints `Serving ... at http://127.0.0.1:4321/` on stderr and keeps running; open that address in a browser and press Ctrl+C to stop. To change the port, `--port 4400` (or `--port 0` for a free one). After a new `build`, reload the page: nothing is cached.

What `preview` is:

- It listens on `127.0.0.1` only, so no other machine can reach it, and there is no option to change that. A request that names any other host gets 403. Do not put a tunnel or a proxy in front of it: the site shows everything, costs and renewal dates included, and a host needs a sign-in ([hosting](hosting.md)).
- It sends the security headers and follows the redirects of the build's `_headers` and `_redirects`, so what you see is what a host would send. It serves only what `build` wrote: a folder without the build's marker is refused, names that start with a dot and links that leave the folder are never served, and a folder is never listed.
- It does not watch files or rebuild. It writes nothing and makes no network call.

Opening `index.html` with `file://` also shows most pages, but without the headers, the redirects or folder addresses, so use `preview`.

## 4. Keep it

Commit the catalogue to a private repository when you want history and a published site: [hosting](hosting.md) and the [catalogue repository template](../examples/catalogue-repository/) do the same three steps in a pipeline (`validate`, `build`, deploy). A machine's installed software joins the catalogue through [`discover` and `drift`](discovery.md).
