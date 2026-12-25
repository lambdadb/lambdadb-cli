# Changelog

## [Unreleased]

### Maintenance

- Update the Homebrew formula to verified stable 0.8.0 and its release-commit
  lockfile.

## [0.8.0] - 2026-12-25

### Added

- Query files take `includeSubqueryScores: true` with a top-level hybrid query
  (`rrf`, `bayesian`, `mm` or `l2`), and each returned document then has
  `subqueryScores`: the score of each subquery before fusion, in request order.
  `null` means that the document is outside that subquery's candidates; `0` is a
  computed score. JSON and human output keep the scores with reranking and in
  results downloaded through `docsUrl`. Before, the SDK rejected the option, so
  the CLI failed with `INPUT_ERROR` (exit 2) before any request. The server
  rejects `true` for other queries (HTTP 400, exit 3); queries without the option
  are unchanged.

### Changed

- `query` help, docs and the bundled skill cover subquery scores, and the
  skill's hybrid search route names the option.

### Maintenance

- Update the Homebrew formula to verified stable 0.7.0 and its release-commit
  lockfile.
- Pin `@functional-systems/lambdadb` 0.17.0 (API contract 1.3.0 at docs commit
  `0feec1bab1c86c4a895f08bc92748a3053d91937`), which carries the option and the
  result field.
- `lambdadb mcp` launches MCP 0.9.0 (LambdaDB SDK 0.17.0).
- The live smoke reads subquery scores from Bayesian queries with and without
  reranking and checks the HTTP 400 for a query that is not hybrid.

## [0.7.0] - 2026-12-02

### Added

- Text fields take `substringIndex: true` in `collections create`, so
  `substring` filter clauses in queries, `docs list` filters and `docs delete`
  filters can name them; `"analyzers": []` with it makes a filter-only field.
  Every collection, branch, tag and alias describe or list result returns the
  setting, so an index map built from a describe result keeps it on
  `collections update` and `branches update`. Before, the SDK dropped the key
  from top-level text fields in both directions: such a field was created
  without the substring index (a filter-only one was rejected), and an update
  built from a read of a field with a substring index failed with HTTP 400.
  Nested text fields inside `objectIndexConfigs` were already sent unchanged.

### Changed

- Docs and the bundled skill cover `substring` filter clauses and route to the
  substring filter guide. Help and docs state that a substring index can be
  enabled only when the collection is created, and that with a substring
  filter a `docs list` page can hold fewer documents than `--size`, or none,
  while `nextPageToken` is present; the next-page line and `--all` already
  follow the token until it is absent.
- The local list-file and delete-file input errors name `substring` beside
  `queryString` and `bool` as filter clauses. Codes and exit codes are unchanged.

### Maintenance

- Update the Homebrew formula to verified stable 0.6.0 and its release-commit
  lockfile.
- Pin `@functional-systems/lambdadb` 0.16.0 (API contract 1.3.0 at docs commit
  `a94d851ce9842551dc82a875ad662137b0069884`), which carries the substring
  index setting. 0.15.1, also included, changes only `consistentRead: false`
  handling, which this CLI never sends, and the Qdrant compatibility client,
  which it does not use.
- `lambdadb mcp` launches MCP 0.8.0 (LambdaDB SDK 0.16.0), which keeps
  `substringIndex` in collection creation and in collection, branch, tag and
  alias reads, and whose tool descriptions cover the `substring` clause, the
  creation-only rule and list pages that end early while `nextPageToken` is
  present. Tool names and the tool count are unchanged.
- The live smoke creates a filter-only text field with a substring index, sends
  it back through update, lists with case-sensitive and case-insensitive
  substring filters, queries with a substring filter and deletes by a filter
  with a substring clause.

## [0.6.0] - 2026-11-26

### Added

- `branches rollback --collection NAME --branch NAME --tag NAME` restores a
  branch to the data and index schema of a tag and returns `branchId` and the
  new `headSnapshot` with `state: "rolledBack"`. A tag without a published
  snapshot returns `headSnapshot: null`: the branch head is empty and the branch
  inherits the writes the tag captured, which ordinary reads and `docs list`
  show after a build publishes them and `--consistent-read` shows at once.
  Like every non-`init` command it runs without confirmation; it is never
  retried, because a repeat can undo writes made in between, and an uncertain
  outcome exits 5.
- `docs list --consistent-read` includes the pending writes of a branch, read
  directly or through an alias that targets it; `tag:NAME` is rejected before
  any request.
- The `docs list --file` object takes `sort`, one to four `{"FIELD": "asc"}` or
  `{"FIELD": "desc"}` objects, with ties broken by ascending document ID
  (`examples/list-sort.json`). An empty `sort` is rejected before any request;
  omit it, or set it to `null`, for the default document ID order.

### Changed

- A tag created before its source's first snapshot is accepted: its
  `snapshotId`, `snapshotCommittedAt` and `dataUpdatedAt` are `null` in JSON
  output and `numDocs` is `0`. `tags describe` shows `Snapshot none yet` and
  `tags list` shows `not published`, and `tags create` says that reads already
  include the captured writes. Previously such a response failed as
  `INVALID_RESPONSE`.
- The next-page command of `docs list` repeats `--consistent-read`, and help
  and docs state that a page token is bound to the ref, `--size`, the file
  contents, `--consistent-read` and `--include-vectors` of its first page; a
  changed condition is HTTP 400. Help and docs also follow the server's listing
  semantics: a branch lists its published snapshot, and a tag, or an alias that
  targets one, also lists the writes the tag captured. For a stable export, use
  a tag created with `--as-of`.
- The message for `--consistent-read` with `tag:NAME` (`docs fetch`, `query`,
  `docs list`) now says that tag reads already include the writes the tag
  captured, and the HTTP 429 hint names a tag read as well as a consistent read.
- `tags create` help says that only a source with neither a snapshot nor
  pending writes is rejected.

### Maintenance

- Update the Homebrew formula to verified stable 0.5.0 and its release-commit
  lockfile.
- Pin `@functional-systems/lambdadb` 0.15.0 (API contract 1.3.0 at docs commit
  `9a1f563b9b53bc29e5278105f8fc8c25a17e0cb8`), which carries these contract
  changes.
- `lambdadb mcp` launches MCP 0.7.0 (LambdaDB SDK 0.15.0), which adds the write
  tool `lambdadb_rollback_branch` (`collectionName`, `branchName`, `tagName`),
  adds `sort` and `consistentRead` to `lambdadb_list_docs` (`consistentRead:
  false` is sent as if omitted), and returns tags without a snapshot with
  `snapshotId`, `snapshotCommittedAt` and `dataUpdatedAt` as `null`. The
  bundled skill names `lambdadb_rollback_branch` next to `branches rollback`
  and the MCP list tool among those that take `consistentRead`.
- The live smoke lists documents with `sort` across two pages, checks that a
  token reused with another `--size` is HTTP 400, lists a branch with
  `--consistent-read`, and rolls a branch back to a tag.

## [0.5.0] - 2026-11-18

### Added

- `branches describe`, `tags describe` and `aliases describe` read one ref
  (`--branch`, `--tag` or `--alias`) with the index fields it serves; a name
  that is not that kind of ref is HTTP 404, and a dangling alias is returned
  with `indexConfigs: null`.
- `branches update --collection NAME --branch NAME --index-config FILE` adds
  index fields to one branch. A branch owns its index schema: other branches
  are unchanged, updating `main` also changes the collection's `indexConfigs`,
  and a tag or alias name is rejected by the server (HTTP 400). The map follows
  the same rules and local checks as a collection index update.
- `branches create --source tag:NAME` creates a branch from a tag; the result
  has `parentBranch: null`. `--as-of` stays branch-only and a tag source with
  it is rejected before any request.

### Changed

- `branches list`, `tags list` and `aliases list` page like `collections list`:
  they return one page of `--size` entries (1–100, default 20) with
  `nextPageToken` when more follow, and take `--page-token` and `--all`. A
  script that relied on one call returning every ref must pass `--all` or
  follow the token once a collection has more than 20 refs of that kind.
- Every branch, tag and alias result (list, describe, create, update,
  retarget) carries `indexConfigs`; branches and tags also carry `numDocs` and
  `dataUpdatedAt` (`null` for an empty branch). The list tables show `DOCS`,
  `INDEXES` and `DATA UPDATED` columns.
- `collections create` returns the full collection, the same shape as
  `collections describe`.
- `--index-config` on `collections update` is deprecated in favor of
  `branches update --branch main`. It still works, changes branch `main` only
  and prints no warning.
- Help, result summaries and docs for `branches create` and `tags create`
  follow the contract: without `--as-of` the new ref also takes over the writes
  that were pending on its source at creation; with `--as-of` it starts from
  the committed snapshot only.
- The HTTP 409 hint also names a concurrent change, which is what a conflicting
  branch update reports.
- This version needs a LambdaDB server on API contract 1.3.0: a ref or
  collection-create response without the new fields fails as
  `INVALID_RESPONSE`.

### Maintenance

- Update the Homebrew formula to verified stable 0.4.1 and its release-commit
  lockfile.
- Pin `@functional-systems/lambdadb` 0.13.0 (API contract 1.3.0), which carries
  these contract changes.
- `lambdadb mcp` launches MCP 0.6.0 (LambdaDB SDK 0.13.0), which adds
  `lambdadb_get_branch`, `lambdadb_get_tag`, `lambdadb_get_alias` and
  `lambdadb_update_branch`, returns one page per call from the branch, tag and
  alias list tools (`size`, `pageToken`, `nextPageToken`), and accepts a tag as
  a `lambdadb_create_branch` source.
- The live smoke runs the new commands against a deployed server: `describe`
  for a branch, tag and alias, paged branch lists with `--page-token` and
  `--all`, a `branches update` that leaves `main` unchanged, and a branch
  created from a tag.

## [0.4.1] - 2026-11-06

### Changed

- `lambdadb mcp` launches MCP 0.5.0 (LambdaDB SDK 0.12.0), which publishes
  index field descriptions in its collection tools and accepts consistent reads
  through an alias. The CLI still passes an explicit endpoint, project and key.
- `examples/index-config.json` and `examples/index-config-native.json` describe
  their `text` field, so the examples and the live smoke exercise field
  descriptions end to end.

## [0.4.0] - 2026-11-06

### Changed

- Index fields take an optional `description` (at most 255 characters) in the
  `--index-config` map of `collections create` and `collections update`,
  including the nested fields of an `objectIndexConfigs` map. On update it is
  the only setting of an existing field that may change: `""` clears it, `null`
  or omission keeps it. `collections describe` shows descriptions in a new
  `DESCRIPTION` column and lists nested fields as dotted paths; `--json` output
  returns `description` where the server set it.
- `--consistent-read` (`docs fetch`, `query`) and a query file with
  `"consistentRead": true` work through `alias:NAME` as well as `branch:NAME`;
  the server resolves the alias and rejects one that targets a tag (HTTP 400).
  `tag:NAME` is rejected before any request with a message naming the rule
  instead of a generic contract error.

### Maintenance

- Update the Homebrew formula to verified stable 0.3.0 and its release-commit
  lockfile.
- Pin `@functional-systems/lambdadb` 0.12.0, which carries both contract
  changes.

## [0.3.0] - 2026-11-05

### Changed

- `collections list` names each collection's field count and its three most
  common index types (for example `52 fields: text 50, keyword 2`) instead of
  listing every field, shows dates in `UPDATED`, and prints the target line in
  normal brightness. `collections describe` still lists every field. `--json`
  output is unchanged.
- Help marks required options with `(required)` in every command.
- `query` accepts `--consistent-read`, like `docs fetch`; a query file that sets
  `consistentRead` to `false` alongside the flag is an input error.
- Write results end with the next step: `docs import`, `docs update` and
  `docs delete` print the `docs fetch` or `query` command that reads the written
  branch back with `--consistent-read`, and a bulk import says that it becomes
  visible after indexing completes. The `searchable: "not_verified"` field is
  gone from `docs import`, `docs update`, `docs delete`, `collections create`,
  `collections update` and unknown-outcome results, as are `writesVerified` and
  `queryReadinessVerified` from `doctor` and `init`; command descriptions,
  summaries, docs and the bundled skill describe what each command does instead
  of repeating that acceptance is not search visibility. The skill's
  read-after-write section is the one rule: read the branch with a consistent
  read, and bulk imports appear after indexing.
- `projects list` and `projects use` without `--org-id` on an account with
  several Organizations print the Organizations as a table with the next step
  instead of a failure; the exit code stays 2 and `--json` output is unchanged.

### Maintenance

- Update the Homebrew formula to verified stable 0.2.3 and its release-commit
  lockfile.

## [0.2.3] - 2026-11-05

### Changed

- Projects are created only in open regions. Guided `init` lists only open
  regions and prints where to request another one in Console; with no open region
  it stops before any write. `projects create` in an unopened region now explains
  the Console region request instead of reporting a generic
  `project_request_rejected`. `projects regions` names the column `OPEN` and adds
  the same guidance. The Backend no longer reserves projects in unopened regions,
  so the "takes longer" region choices and their provisioning guidance are gone.

### Maintenance

- Update the Homebrew formula to verified stable 0.2.2 and its release-commit
  lockfile.

## [0.2.2] - 2026-11-05

### Changed

- `login` and `logout` are easier to read. In a terminal, `login` uses the same
  frame as guided `init`: the API origin, the approval link and code, a waiting
  line, then `Signed in as <email>` with the credential store and next commands.
  Account metadata JSON is no longer printed in human output, and the metadata
  path and Console host lines are gone; the approval link already shows the
  sign-in host. Canceling with Ctrl-C closes the frame with one message instead
  of adding `Command failed.`; the exit code is unchanged. `logout` names the
  account it signed out of and says when no login was saved. Redirected output
  prints the same summary as plain lines; `--json` output is unchanged.
- `orgs list`, `projects list` and `projects regions` print aligned tables with
  the next command instead of raw JSON, and `projects create` and `projects use`
  print short summaries. In a terminal, `projects use` shows its approval steps
  in the `init` frame, and its notes no longer list file paths. `--json` output
  is unchanged.
- `projects list` and `projects use` accept a missing `--org-id` when the account
  has exactly one active Organization, naming it on stderr. With several, they
  stop and list each name and UUID. An explicit `--org-id` behaves as before.
- In a terminal, a failure shows `✖` with its cause, then the next step on its
  own line, instead of `Command failed.` followed by one long line. Redirected
  output and `--json` keep their previous form.
- A missing project now points to `lambdadb init` (or `--endpoint` and
  `--project`), and an unreadable `--config` file names its path.
- Data commands print readable output without `--json`: a one-line target
  instead of the target JSON, tables for `collections list`, `branches list`,
  `tags list` and `aliases list`, a details view for `collections describe`, a
  checklist for `doctor`, and the saved settings for `configure`. `query`,
  `docs list` and `docs fetch` print numbered documents with their full JSON,
  scores and other per-document fields, then response fields such as `facets`
  and `rerank`; missing fetch IDs are listed. Lists with more pages end with the
  next command, keeping explicit connection options and quoting
  `--page-token` for the shell where needed. Successful writes print their
  summary only; partial or unknown imports and updates still print the full
  result. `--json` output is unchanged.
- `lambdadb --help` groups commands into Get started, Account and projects,
  Agents and credentials, and Data, and `mcp` describes what it runs.
- Browser and device approval messages are neutral ("Opening your browser.",
  "Open this link on any device:") because project-key approval uses them too.

### Maintenance

- Update the Homebrew formula to verified stable 0.2.1 and its release-commit
  lockfile.

## [0.2.1] - 2026-11-04

### Changed

- `login` names the API origin before opening a browser or printing a device
  link, and says whether it came from `--api-url`, the default or the saved
  login. A reused non-default origin, such as a development server saved by an
  earlier version, also prints how to sign in to production instead
  (`--api-url https://api.lambdadb.ai`, or `logout` first). The browser and
  device approval messages name the sign-in service and Console hosts. The saved
  origin is still reused, and JSON output is unchanged.
- Pin stable MCP `0.4.0` (LambdaDB SDK 0.11.1). `lambdadb mcp` always passes an
  explicit endpoint, project and key, which MCP 0.4.0 handles as before; its new
  LambdaDB Connect mode applies only to MCP configurations without a project key
  and is not used through the CLI. MCP 0.4.0 adds the `@napi-rs/keyring`
  dependency, so the first launch downloads a platform-specific prebuilt binary.

### Maintenance

- Update the Homebrew formula to verified stable 0.2.0 and its release-commit
  lockfile.

## [0.2.0] - 2026-11-04

### Changed

- Account login uses LambdaDB OAuth. `login` opens a browser on this computer
  and completes on a loopback address with S256 PKCE; `--no-browser` uses the
  device flow with a link and code for any device. The CLI discovers the sign-in
  service and Console URL from the API origin's OAuth metadata, so `--api-url`
  still selects the environment. Logins saved by earlier versions must sign in
  again; `logout` removes them locally. This requires a server with OAuth
  enabled.
- The login is an account-management grant only. It renews while in use, with
  refresh rotation serialized across concurrent commands, and ends after seven
  idle days or on revocation. A failed or uncertain renewal asks for `login`
  instead of retrying.
- `projects use --issue-key` approves a separate project connection for that
  exact project in the browser, or at the printed link with the new
  `--no-browser` option, and discards the setup token after issuance. Issued
  keys are named `lambdadb-connection-<connection-id>`, and an uncertain earlier
  issuance is offered to Console for recovery instead of being replaced silently.
- Organization, project, region and usage commands call the existing Backend
  APIs; their JSON output is unchanged. `logout` now always removes the local
  login and reports `remoteRevoked`.

### Maintenance

- CI runs the opt-in native credential tests in macOS Keychain, Windows
  Credential Manager, Linux Secret Service and kernel keyutils on GitHub-hosted
  runners.
- Update the Homebrew formula to verified stable 0.1.9 and its release-commit
  lockfile.
- Resolve the lint toolchain's transitive `minimatch` to 11.x through an npm
  `overrides` entry, closing Dependabot alert GHSA-g3hv-75wg-m249 while
  `eslint`, `@eslint/config-array` and `@typescript-eslint/typescript-estree`
  still declare `^10`. The override only affects development dependencies and
  should be removed once those packages accept minimatch 11.

## [0.1.9] - 2026-11-01

### Changed

- Data commands that cannot read the saved OS credential now fail with
  `CREDENTIAL_STORE_ERROR` instead of `INPUT_ERROR`, keep exit code 2 and still
  report `target`, because no server request was made. The message names the
  locked-store, other-session and sandboxed-process causes and says the server
  key is unchanged; the hint leads with retrying from an interactive terminal or
  an MCP server configured for the same endpoint and project, and mentions
  `init` only for a credential that is gone.
- The bundled skill continues through the agent's MCP server only when a CLI
  `CREDENTIAL_STORE_ERROR` envelope's `target` matches the MCP entry's
  `--endpoint` and `--project`, asks when they differ, never switches transports
  on a server `AUTH_ERROR`, and no longer reruns `init` for an unreadable store.
  `init` upgrades unmodified 0.1.8 skill copies and preserves edited ones.

### Maintenance

- `test/fixtures/skill-0.1.8` records the 0.1.8 skill bytes so the upgrade from
  that release is covered by the init contract tests.
- The account CLI test fixture runs guided `init` with a temporary home directory;
  it previously installed user-scope Codex settings into the developer's real
  `~/.codex/config.toml`.
- Update the Homebrew formula to verified stable 0.1.8 and its release-commit
  lockfile.
- The Homebrew harness supplies the `test/fixtures` skill copies that the 0.1.8
  init contract tests read.

## [0.1.8] - 2026-10-31

### Added

- `docs list` pages through documents at an explicit `--ref` (`--size`,
  `--page-token`, `--all`, `--include-vectors`), with an optional `--file`
  carrying `filter`, `partitionFilter` and `fields` through the extended list
  route. `docs update` merges JSONL rows with required ids into existing
  documents in sequential batches with import's result fields and exit codes.
  `docs delete` removes documents on a writable branch by `--ids` or by a
  `--file` with `ids` or `filter` plus an optional `partitionFilter`, exactly one
  selector, reporting acceptance only. New `examples/list-filter.json`,
  `examples/delete-filter.json` and `examples/updates.jsonl`.
- `collections delete` permanently removes a collection. `collections create`
  accepts `--description`, repeated `--tag KEY=VALUE` metadata tags,
  `--partition-config` and `--snapshot-retention-days`; `collections update`
  takes any combination of `--index-config`, `--description` (`""` clears),
  `--tag` or `--clear-tags` (replacing the whole tag map) and
  `--snapshot-retention-days`, and no longer requires an index map. Settings
  are validated against the SDK contract before any request.
- `branches list|create|delete`, `tags list|create|delete` and
  `aliases list|create|retarget|delete` manage data versioning refs through the
  SDK. Sources and targets use the same `kind:NAME` grammar as `--ref`;
  `--as-of` accepts Unix epoch milliseconds or an ISO 8601 time for branch
  sources. Alias sources, tag sources for branches, `--as-of` on tag sources and
  alias-to-alias targets are rejected before any request. Mutations are never
  retried, report `state`, and use the existing unknown-outcome exit code 5.
  The HTTP 409 hint now also names a referencing alias as a cause.

### Changed

- First-read guidance in `init` output, `--help` examples and the data guide uses
  `docs list --size 5` instead of a saved `{"size":5}` query file. The skill
  description now names the write and data-versioning tasks it covers, and the
  README scope statement no longer lists branch, tag, alias management or data
  deletion as unsupported.
- The bundled agent skill is one `SKILL.md` that routes each query task to the
  matching docs.lambdadb.ai page (query string, boolean, vector, sparse vector,
  hybrid, reranking, sort, facets, limits, index types, native embeddings) and
  states that the LambdaDB query DSL is neither SQL nor Elasticsearch's, with
  two verified request shapes. The former `references/usage.md` content moved
  into `SKILL.md`; `init` no longer installs a separate reference file.
- Pin stable MCP `0.3.0` (LambdaDB SDK 0.11.1). Read-only mode adds the
  `lambdadb_list_branches`, `lambdadb_list_tags` and `lambdadb_list_aliases`
  tools; `--write-tools` additionally exposes branch, tag and alias lifecycle,
  document partial update, bulk upsert, collection setting update and collection
  deletion tools. Every tool parameter is described and results are compact
  JSON. Existing tool names, inputs and defaults are unchanged, as are the
  CLI's credential forwarding and explicit write-tool opt-in.
- `init` now updates an installed skill that is an unmodified copy of any
  bundled version, and removes an unmodified `references/usage.md` left by
  releases through 0.1.7, so a CLI upgrade followed by `init` refreshes the
  skill. Edited skills and references are still preserved; the file plan shows
  these steps as `update` and `delete` before writing.
- Guided `init` now defaults to user scope, read-and-write MCP tools and
  **Apply changes** in the review step, so pressing Enter through the prompts
  installs the complete setup for your OS user. **Change options** still
  switches to project scope or disables write tools. The Cline-only user-scope
  confirmation is gone because user scope is the default. `--non-interactive`
  runs are unchanged: `--scope` stays required and write tools stay off without
  `--write-tools`.
- The guided `init` region menu now lists regions that deploy right away before
  regions that still need provisioning, in the same order as Console. Within
  each group the server order is kept. `projects regions` output is unchanged.

### Fixed

- When the account API answers the CLI authorization start request with a
  non-2xx status, the error now names that HTTP status and the request origin
  (for example `HTTP 404 from https://api.lambdadb.ai/auth/device/login`), so a
  server without the device authorization routes is distinguishable from a
  misconfigured endpoint.

### Maintenance

- The release live smoke reads its project API key from the `dev` or `prod`
  GitHub Environment secret `LAMBDADB_PROJECT_API_KEY`, selected with the run
  mode in a new `mode` job, instead of assuming an AWS OIDC role and reading
  Secrets Manager. The runner still fails before starting when the base URL,
  project name or key is missing, or the key spans several lines.
- The release live smoke sends `onFailure: "returnOriginal"` on its TypeSafe and
  Cohere rerank queries. A `timeout`, `rateLimit` or `unavailable` fallback is
  retried up to three attempts in total with a 5 s / 10 s backoff. Any other
  fallback, or a third one, fails the smoke, and every fallback must match the
  documented shape. A fallback never counts as applied reranking. The query that
  sets `onFailure: "error"` itself is still sent unchanged, once.
- Update the Homebrew formula to verified stable 0.1.7, which contains the MCP
  bridge API key fix.
- The Homebrew harness supplies the terminal input helper and the packaged agent
  skills that the 0.1.7 init contract tests read.
- The live smoke suite covers collection settings, `docs list`, the branch, tag
  and alias lifecycle, `docs update`, `docs delete` and removes its temporary
  collections through `collections delete`.

## [0.1.7] - 2026-10-30

### Security

- Stop enabling SDK debug logging in the MCP child. `lambdadb mcp` passed
  `LAMBDADB_DEBUG=false`, which the SDK coerces to true, so the MCP server wrote
  every request, including the project API key header, to stdout, the MCP
  transport, since 0.1.5. The bridge now removes `LAMBDADB_DEBUG`, including an
  inherited value, as the CLI's own commands already do. Rerun `init` for the same
  agents to move their exact CLI pin to this version.

### Added

- Name unreleased management selectors `--org-id` and `--project-id` consistently;
  both take UUIDs. Keep the data API `--project <name>` selector unchanged.
- Add read-only `usage` for the saved project or an explicit Org/project: current
  Free quotas without price conversion, or exact Backend-computed Pay-As-You-Go
  usage and list-rate cost estimates. Support UTC month selection and JSON output.

- Browser-approved `init`, including another-device URLs for SSH, shared
  Console signup/login, terminal project setup, bounded polling and explicit key issuance.
- Separate OS-stored account login with seven-day expiry, immediate logout, and
  reusable `orgs list` / `projects list|regions|create|use` commands. Org-specific
  billing guidance uses current backend limits. Project switching reuses saved
  keys and keeps existing agent connections pinned.
- OS credential references for macOS Keychain, Windows Credential Manager and
  Linux Secret Service with a new-connection keyutils fallback. Plaintext files
  and agent arguments never contain keys. Preserve the existing environment/CI path.
- Resume agent setup with the saved connection, and remove local OS credentials
  with `credentials remove` without revoking server keys.

### Changed

- Upgrade `@functional-systems/lambdadb` from 0.8.1 to 0.11.0. `collections
  create|update` accept the `cohere` embedding provider and ordered
  `embedding.sources` (1–16 text/image mappings; exactly one non-null
  `sourceField` or `sources`). Query files accept Cohere reranking
  (`rerank-v5.0-pro`, `rerank-v5.0-fast`, without `criteria`), and output keeps
  `cohere`, its model names and `cohere-relevance-v1` readable like the TypeSafe tokens.
- Raise the local query `size` limit and the SDK `rerank.candidateSize` limit from
  100 to 1000, and `docs fetch` from 100 to 1000 IDs, matching the server contract.
- Breaking: vector `dimensions` outside 64–4096 and `similarity` other than
  `cosine`/`euclidean` (the removed `dot_product` and `max_inner_product`) are
  rejected before a request with exit 2. A describe/list response containing them
  fails with `INVALID_RESPONSE` (exit 3).
- Document the server-managed `id` field in described `indexConfigs` (send it back
  unchanged or omit it), `knn.queryInputs`, and bulk imports of precomputed
  vectors into native embedding Collections.

### Fixed

- Name the failed account-management request and its outcome in the error
  message, such as `write_outcome_unknown (HTTP 503) during POST projects`,
  `no HTTP response: the request timed out or the connection failed`, an
  unreadable response body, or a response that did not match the expected
  contract. Add the non-secret `request` and `response` fields to `error.details`.
- Report the exact command-line problem instead of a generic message: the
  missing required option, missing option argument, invalid choice, or unknown
  command/option with a close-match suggestion. An unknown `--flag=value` never
  echoes its value.
- Print help when `lambdadb` runs without a command, and print the group help
  with exit 2 when a command group such as `collections` lacks a subcommand.
- Omit the generic `Check --help` hint from cancellation and login-required
  messages that already state the next step; `error.hint` may then be empty.
- Stop redacting values shorter than eight characters, which no issued key uses,
  so a placeholder key no longer rewrites ordinary words in output.
- Suggest `npx -y @functional-systems/lambdadb-cli@<version>` instead of
  `lambdadb` in init next steps, agent next steps and login/init hints when the
  CLI runs through npx/npm exec without a global install. The bundled skill
  explains the same substitution.

### Maintenance

- Confirm an empty interactive agent selection before skipping installation.
  Default to returning to selection, and clarify Space versus Enter controls.
  Explicit `--agents none` and non-interactive behavior stay unchanged.

- Unify interactive init with Clack: arrow-key menus, inline validation, explicit
  confirmations, an optional agent multiselect, boxed file review, progress and
  aligned completion rows. Replace mixed numbered/readline and checkbox styles.
  Skip file review when no agents are selected and no settings need saving; keep
  advanced details in menu actions and finish with a short next step. New settings
  and selected agents retain review; non-interactive and JSON contracts stay intact.
  Preserve whitespace-only defaults, copyable approval URLs, selected-agent reload
  and credential guidance, and environment-selected config paths. Name the project
  before key issuance; cancellation during file saves stops further files and
  reports possible partial setup instead of success.

- Simplify interactive init into connection, agent selection and file review.
  Label detected agents without preselecting them; use a keyboard checkbox list.
  Select a sole Org automatically and combine existing-project/creation choices.
  Keep explicit key issuance and file approval, with scope/write-tool changes
  available from review. Replace the ordinary JSON dump with a concise result;
  preserve non-interactive flags and the structured JSON contract.
  Skip the redundant first-project action menu and summarize unchanged files,
  with an option to expand the full plan. Keep
  explicit region selection and include public AWS regions requiring deployment,
  with guidance to resume pending projects without creating them again.
  Preserve the current write-tool choice when accepting settings defaults and
  make cancellation/empty-selection guidance match the actual setup state.
  Keep account/project response-body timeouts effective after garbage collection
  on Node.js 22, preserving uncertain issuance and definite rejection semantics.

- Remove the pre-release `init --connect` flag: plain `init` guides account setup
  and offers connection reuse or another project on reruns. Clarify browser approval,
  login next steps, agent scope and advanced connection options in help.

- Pin stable MCP `0.2.0` (LambdaDB SDK 0.11.0: Cohere native embedding and
  reranking, ordered embedding `sources`, `queryInputs`, 1000-result limits), which
  includes the recent-write and agent guidance first pinned from `0.1.6-dev.21`.
  Keep credential forwarding and explicit write-tool opt-in unchanged.
- Prevent inherited npm exec package/command selectors from changing the nested
  MCP launch, including when the CLI is invoked through `npx --package`.

- Update the Homebrew formula to verified stable 0.1.6.
- Move releases to trunk-based development on `main`; `develop` is retired.
  Each main push publishes `X.Y.Z-dev.N` on the `dev` channel, where N counts
  first-parent commits since the newest stable tag and restarts after
  each stable release. A merge that sets an rc/stable version is verified without
  publication, and its GitHub Release publishes it. `scripts/version.mjs`
  updates every version source.
- Derive development versions from release tags. The version files hold the last
  released version (now `0.1.6`) or the next rc/stable version set by a release
  PR; a development version is never committed, and `scripts/version.mjs set`
  rejects it. A main push whose version is already tagged on `origin` publishes
  `X.Y.(Z+1)-dev.N` after a stable release or `X.Y.Z-dev.N` after an rc; an
  untagged version is verified against production without publication. A
  computed version below the current `dev` dist-tag is skipped with a notice.
  The `X.Y.Z-dev.0` placeholder and the "Open next development version" workflow
  are removed.

## [0.1.6] - 2026-10-25

### Maintenance

- Pin MCP 0.1.5 for Kiro/Claude-compatible query schemas and patched MCP
  dependencies; preserve credential forwarding and explicit write-tool opt-in.

- Synchronize the 0.1.5 release history and start the 0.1.6 development line.
- Update the Homebrew formula to verified stable 0.1.5 and run the installed
  init contracts alongside the existing CLI contracts.

## [0.1.5] - 2026-10-25

### Added

- First-use `init` for existing projects, with interactive guidance and an explicit
  non-interactive path. Verify collection-list access and optionally configure
  Codex, Claude Code, Cursor, VS Code, Gemini CLI, OpenCode, GitHub Copilot CLI,
  Kiro IDE/CLI or the Cline VS Code extension (user scope) and a bundled LambdaDB
  usage skill. Agent adapters preserve existing configuration and keep
  environment forwarding specific to each tool.
- Deduplicate identical shared MCP/skill file updates across selected agents;
  reject conflicting plans and unsupported agent scopes before connection or writes.
- Runtime-only credential forwarding to the existing read-only-by-default stdio
  MCP package through `lambdadb mcp`; no key values are persisted. Existing CLI
  commands remain non-interactive. Search readiness is not inferred from setup.

### Maintenance

- Synchronize the 0.1.4 release history and start the 0.1.5 development line.
- Update the Homebrew formula to verified stable 0.1.4.
- Correct the release live smoke for servers with a 1,000-candidate Bayesian
  limit and compare document results across independent native embedding calls
  without requiring bit-identical scores; retain the CLI's existing limits.
- Refresh the locked transitive Zod dependency to 4.6.7, addressing
  [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5).

## [0.1.4] - 2026-10-07

### Maintenance

- Standardize feature descriptions to native embedding and native reranking;
  preserve legacy wire fields, CLI behavior and historical references.
- Synchronize the 0.1.3 release history and start the 0.1.4 development line.
- Prepare the Homebrew formula for verified stable 0.1.3 and record publication evidence.

### Dependencies

- Pin `@functional-systems/lambdadb` and the npm lockfile to stable 0.8.1.

## [0.1.3] - 2026-10-06

### Added

- SDK 0.8.0 Bayesian hybrid search through query JSON files, including separate
  candidate budgets and optional reranking. Preserve free-form DSL and server
  error classification; existing search defaults remain unchanged.
- Native embedding-only index configuration and `collections update --index-config`.
  Preserve explicit `managedEmbedding: true` for older servers. Include copyable
  examples, help, and local/installed/live CLI coverage.

### Dependencies

- Pin `@functional-systems/lambdadb` and the npm lockfile to stable 0.8.0.

### Maintenance

- Synchronize the 0.1.2 release history and start the 0.1.3 development line.
- Prepare the Homebrew formula for verified stable 0.1.2 and record npm publication evidence.

## [0.1.2] - 2026-10-04

### Fixed

- Preserve fixed rerank status/provider/model/criteria/reason tokens when they
  overlap with a credential. Continue redacting document content, resolved model
  strings and unknown server metadata values in JSON and human output.

- A successful development publication no longer fails CI solely because registry
  visibility exceeds the verification budget. Report a warning and explicit
  `published-verification-pending` result; retain failures for publish errors,
  invalid responses, authentication and artifact mismatches. Never retry writes.

### Added

- SDK 0.7.0: 49 fixed text analyzer presets and optional per-query managed
  reranking through query JSON files. Preserve final/retrieval scores and status
  metadata in inline and downloaded results; keep vector k unchanged.
- Reranking example, contract documentation and installed-CLI regression coverage.
  These features require a supporting server deployment.

### Maintenance

- Pin the TypeScript SDK and npm lockfile to 0.7.0. This CLI uses the native SDK;
  Qdrant payload-schema mapping is not part of its surface.
- Synchronize the 0.1.1 release history and start the 0.1.2 development line.
- Prepare the Homebrew formula for verified stable 0.1.1 and record npm publication evidence.

## [0.1.1] - 2026-09-29

### Added

- SDK 0.6.0: all 16 text analyzers, match-all queries with omitted `query`, and
  keyword facets with `size: 0` for counts only or documents and facets together.
  Facet results survive JSON output and automatic `docsUrl` downloads.
- Facet examples, query help and transport/installed-package regression coverage.
  Facets require a supporting server and newly built keyword indexes; existing
  collections are not migrated automatically.
- A Homebrew formula for the published stable CLI, with a managed Node 24 runtime,
  checksummed npm/lockfile inputs and isolated production dependencies.
- Local Homebrew installation checks, installed CLI contracts and macOS/Linux PR
  validation.
- Public installation with `brew install lambdadb/tap/lambdadb-cli`, backed by the
  LambdaDB Homebrew tap and remote installation checks.

### Maintenance

- Synchronize the 0.1.0 release history into develop and start the 0.1.1 development
  line. Stable installs use npm's default channel; dev builds remain opt-in.

### Documentation

- Document the published stable npm channel, public Homebrew installation and
  completed release verification on the default branch.

## [0.1.0] - 2026-09-19

### Added

- First stable release of the project-scoped LambdaDB CLI: configure, doctor,
  collection list/describe/create, JSONL ordinary/bulk import, query and ID fetch.
- Explicit branch/tag/alias read targets, noninteractive commands, versioned JSON
  output and documented exit codes, including partial and unknown write outcomes.
- Reuse of TypeScript SDK 0.5.1 for authentication, transport, read retries,
  pagination, bulk transfers and large response downloads.
- Apache-2.0 licensing, installed-package contract tests, opt-in development-project
  smoke tests and provenance-enabled npm publication.

### Fixed

- Development publication verifies registry propagation for up to five minutes,
  including bounded read subprocesses and polling sleeps. Transient read failures
  can recover without repeating the successful publication. Authentication,
  malformed metadata and source/artifact conflicts still fail verification.
- Publication logs distinguish an accepted write from verification still pending;
  a pending result remains nonzero and requires registry reads before a rerun.

### Documentation

- Record the completed bootstrap, initial OIDC publication, provenance/consumer
  checks and the observed bootstrap `latest` tag behavior.

## [0.1.0-dev.1] - 2026-09-18

### Added

- Project-scoped configure, doctor, collection list/describe/create, JSONL import,
  ID fetch and query commands using LambdaDB TypeScript SDK 0.5.1.
- Explicit targets, branch/tag/alias read refs, bounded requests, noninteractive
  operation and versioned JSON output with documented exit codes.
- Sequential ordinary/bulk imports that distinguish acceptance, rejection,
  partial completion and unknown outcomes without promising search readiness.
- Local transport contracts, installed-package contracts, release metadata checks
  and an opt-in development-project live smoke with temporary collection cleanup.
- Development/release procedures and a prepared npm OIDC publishing workflow.
- Opt-in automatic develop publication after Node 22/24 CI, deterministic dev
  build versions, exact-artifact rerun verification and stale-build guards.
  Explicit rc/stable releases continue to require reviewed main history.
- Apache-2.0 license text and package license metadata.

### Fixed

- Live smoke observes committed documents for up to 300 seconds per read stage
  and reports safe progress diagnostics after a 75-second observation failure.
  Requests and polling sleeps respect the remaining budget; late results cannot
  pass. The validation record identifies the designated development target.
- Colliding redacted document/metadata keys receive unique suffixes instead of
  silently overwriting values; unchanged field names remain intact.
- Credential redaction preserves fixed JSON fields, command/status tokens and
  error categories when a credential is short or matches a protocol token.
- JSONL preflight caps imports at 100,000 documents and scans physical lines
  without a split array, rejecting excess small documents before any API call.
- Command deadlines are bound at SDK fetch dispatch to avoid a reproduced stalled
  second write; signal cancellation preserves acknowledged and unknown outcomes.

### Release status

Published publicly on npm's `dev` channel on 2026-09-18 as the manual bootstrap.
The initial OIDC build `0.1.0-dev.4` followed from the same reviewed develop
commit; generated dev versions do not create separate source changelog entries.
Automatic dev publication is enabled. The observed `latest` tag remains at the
bootstrap until a reviewed stable release replaces it.
Main promotion is required only for rc/stable.
