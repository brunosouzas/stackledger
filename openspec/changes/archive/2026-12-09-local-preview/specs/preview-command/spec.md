# preview-command Specification

## Purpose
Defines `stackledger preview`, the command that serves a site written by `stackledger build` on 127.0.0.1 only, with the headers and redirects the build declares, so that a person can look at their catalogue locally without a repository, a pipeline or a host.

## ADDED Requirements

### Requirement: Command and options
`stackledger preview <folder> [--port N]` SHALL serve the built site in `<folder>`. The port is 4321 by default; `0` takes a free port. A missing or extra folder argument, a folder that does not exist or is not a folder, an unknown option (`--host` included) or a `--port` that is not a whole number from 0 to 65535 SHALL exit 2 with a fixed message and the usage, stdout empty.

#### Scenario: Missing folder
- **WHEN** no folder is given
- **THEN** the exit code is 2 and the message says a built site folder is required

#### Scenario: Extra argument
- **WHEN** two folders are given
- **THEN** the exit code is 2

#### Scenario: Folder not found
- **WHEN** the folder does not exist
- **THEN** the exit code is 2 and stdout is empty

#### Scenario: Bad port
- **WHEN** `--port 70000` or `--port abc` is given
- **THEN** the exit code is 2 and the message says the port needs a number from 0 to 65535

#### Scenario: No host option
- **WHEN** `--host 0.0.0.0` is given
- **THEN** the exit code is 2 and nothing is served

### Requirement: Only a build is served
The command SHALL serve only a folder that holds the build marker `.stackledger-build` as a regular file with the exact marker text. Any other folder SHALL exit 2, naming the missing marker, before a socket is opened.

#### Scenario: Not a build
- **WHEN** the folder holds `index.html` and no marker, or a marker with other text
- **THEN** the exit code is 2 and the message says the folder was not written by stackledger build

### Requirement: Loopback only
The server SHALL listen on `127.0.0.1` and on no other address, whatever the options or the environment. It SHALL answer only requests whose Host header is `127.0.0.1:<port>` or `localhost:<port>` with the bound port, and answer any other Host with 403.

#### Scenario: Bound address
- **WHEN** the command runs under the network trap of the tests
- **THEN** the only server it opens is bound to `127.0.0.1` and the trap reports no refused connection

#### Scenario: Other Host header
- **WHEN** a request names another host, or the right host without the port
- **THEN** the status is 403

#### Scenario: Port in use
- **WHEN** the port is already bound
- **THEN** the exit code is 1, stderr is one line naming the address and the error code, with no usage, and stdout is empty

### Requirement: Serving files
The server SHALL answer `GET` and `HEAD` with the file for the path, the `index.html` of a folder path that ends in `/` (a folder path without it redirects with 301 to the path with it, the query kept), and a content type by extension. A missing path SHALL be 404; a folder without `index.html` SHALL be 404, never a listing. Other methods SHALL be 405 with `Allow: GET, HEAD`. `HEAD` SHALL send the headers and no body.

#### Scenario: Pages and files
- **WHEN** `/`, `/map/` and `/renewals.ics` are requested
- **THEN** each answers 200 with its content type

#### Scenario: Folder without a slash
- **WHEN** `/map?x=1` is requested
- **THEN** the answer is 301 to `/map/?x=1`

#### Scenario: Folder without an index
- **WHEN** a folder with files and no `index.html` is requested
- **THEN** the answer is 404 and names no file

#### Scenario: Other methods
- **WHEN** `POST`, `PUT`, `DELETE` or `OPTIONS` is sent
- **THEN** the status is 405 and `Allow` is `GET, HEAD`

#### Scenario: HEAD
- **WHEN** `HEAD /` is sent
- **THEN** the status is 200, `Content-Length` is the file size and the body is empty

### Requirement: Nothing outside the build
The server SHALL NOT serve a path with a `..` segment, escaped or not, a backslash, a NUL, a bad escape or an empty segment, or a name that starts with a dot (the build marker included), and SHALL NOT serve a file or folder whose real path is outside the folder (a symbolic link). Each SHALL be 404.

#### Scenario: Dot segments
- **WHEN** `/../secret.txt`, `/%2e%2e/secret.txt` or `/..%5csecret.txt` is requested
- **THEN** the file next to the build is not served

#### Scenario: Hidden names
- **WHEN** `/.stackledger-build` is requested
- **THEN** the status is 404

#### Scenario: Link out of the folder
- **WHEN** a file or folder inside the build is a link to something outside it
- **THEN** the request for it is 404

### Requirement: Headers and redirects of the build
Every answer SHALL carry the headers of the `/*` block of the build's `_headers` and `Cache-Control: no-store`. Requests SHALL follow the rules of the build's `_redirects` (exact paths, and `/*` with `:splat`).

#### Scenario: Security headers
- **WHEN** any path is requested, a 404 included
- **THEN** the answer carries the Content Security Policy, `X-Content-Type-Options: nosniff` and `Cache-Control: no-store`

#### Scenario: Old addresses
- **WHEN** `/full/map/` is requested
- **THEN** the answer is 301 to `/map/`

### Requirement: Running and stopping
The command SHALL print one line on stderr with the folder and the address, keep stdout empty, write nothing and make no network call but listening. SIGINT and SIGTERM SHALL close the server and exit 0.

#### Scenario: Serving a build
- **WHEN** the example catalogue is built and previewed with `--port 0`
- **THEN** the home page, `/map/` and the redirect of `/full/map/` answer as above and stdout stays empty

#### Scenario: Stopping
- **WHEN** the process gets SIGTERM or SIGINT
- **THEN** it exits with code 0
