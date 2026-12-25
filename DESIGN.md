# LambdaDB CLI MVP design

## Evidence baseline

Inspected on 2026-09-18. Source/API verification is not live-service validation.

| Evidence | Observed contract |
| --- | --- |
| [TypeScript SDK source](https://github.com/lambdadb/lambdadb-typescript-client/tree/856abf48a014185de54ccc541c2f6ee3871133ee) | Local reference checkout was clean at this commit, version 0.5.1. |
| npm `@functional-systems/lambdadb` registry | `latest=0.5.1`; installed published package exactly at 0.5.1, not a local file dependency. |
| [Public OpenAPI](https://github.com/lambdadb/docs/blob/9a4eaf1e71b7809708a77101751ce2a5c4815fcb/reference/api/openapi.json) | API version 1.1.1; collection create 201, ordinary/bulk write acceptance 202, ref-aware query/fetch, no generic mutation-readiness receipt. |
| [Public quickstart](https://docs.lambdadb.ai/guides/get-started/quickstart) | Existing Console project/key setup, collection creation, writes, reads and eventual visibility. |

Fetched OpenAPI SHA-256:
`ad930a79ab27115a326bde6dff69c472670f8ba0eda65dde1c5f01ff76678563`.
Published SDK integrity:
`sha512-AvchiWlbV9r7ihizmBG+oacwzXAvq9WKHoEmXYCkkHbWVBBvunwlxyzKQBd+0V2q2XjIkNKhHBZ3ytAhj1pArg==`.
Installed `client.ts` and query request schema matched the inspected local source.
The lockfile pins the dependency graph.

Read-only design inputs:

- `/Users/steven/orca/projects/sbrain/AGENTS.md`
- `/Users/steven/orca/projects/sbrain/projects/lambdadb-code-search-demo.md`
- `/Users/steven/orca/projects/sbrain/knowledge/product/lambdadb-mcp-server-design.md`
- `/Users/steven/orca/projects/sbrain/knowledge/product/lambdadb-mcp-implementation-plan.md`
- `/Users/steven/Dev/lambdadb-typescript-client`

The code-search document describes an application proposal, not delivered generic
CLI behavior. The MCP design's hosted authentication, readiness workflows and
workflow SDK additions are proposals. Its September 14 registry baseline
(`latest=0.4.3`, versioning RC) is superseded by the verified 0.5.1 publication.
This CLI reuses currently available SDK capabilities; it does not assume proposed
`ingestDocuments`, `waitForDocuments` or mutation receipts exist.

## SDK 0.6.0 contract update (2026-09-29)

The published dependency is pinned to `@functional-systems/lambdadb@0.6.0`.
The [release tag](https://github.com/lambdadb/lambdadb-typescript-client/releases/tag/v0.6.0)
resolves to `491d01e0eb54bd135823fab79cbe32396ec03691`; npm `latest` was 0.6.0
when checked. The historical MVP baseline above remains a dated record.

Inspected the installed package's `src/models/operations/querycollection.ts`,
`src/models/indexconfigsunion.ts` and `src/client.ts`; all three matched the release
tag byte-for-byte. The query serializer accepts
omitted `query`, validates up to five strict facet requests with nullable 1–100
bucket sizes, and requires nonempty facets for `size: 0`. It enforces integer
query size but lacks document-size bounds, so the CLI retains only the 0–100
range check and null-to-omission adapter. Ref conflicts remain CLI-owned.
The create serializer
accepts all 16 analyzer names without a CLI allowlist. Omission, empty lists,
duplicates and ordering pass through unchanged; duplicate rejection is server-owned.

The query facade spreads response metadata when downloading `docsUrl`; CLI JSON
preserves `facets` while removing the consumed signed URL. Facet field names join
other user-defined maps in credential redaction, including collision preservation;
fixed facet result/bucket keys retain their SDK schema even for short credentials.
Loopback subprocess tests cover serialization and output through the published SDK,
and the installed-tarball suite repeats these contracts. Live validation is
separate; follow the [contributor procedure](CONTRIBUTING.md#live-validation)
and record results in the relevant PR.

## SDK 0.7.0 contract update (2026-10-04)

The native dependency and npm lockfile now pin
`@functional-systems/lambdadb@0.7.0`. Reviewed the
[release](https://github.com/lambdadb/lambdadb-typescript-client/releases/tag/v0.7.0),
[reranking](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.7.0/docs/managed-reranking.md),
[analyzer](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.7.0/docs/models/analyzer.md)
and [Qdrant](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.7.0/docs/compatibility/qdrant.md)
contracts and installed request/response schemas. Earlier sections describe
historical versions, rather than the current dependency.

There are no copied SDK models, analyzer allowlists, migration mappings or UI
components here. Create/query preflight delegates to SDK serializers. The CLI
retains its existing null-size adapter, 0–100 size bound and ref-conflict check.
The SDK owns rerank validation; CLI diagnostics now mention it. Analyzer omission,
ordering and lowercase selection remain unchanged. No collection rerank setting,
provider key, custom analyzer configuration or vector-k rewrite was introduced.

The query command forwards the SDK result except the consumed signed URL. Output
redaction preserves numeric values and array order. Regression tests exercise
applied, skipped, fallback and unused responses, zero/precision, metadata and
inline/downloaded results. Request cases cover raw-vector query text, independent
sizes, custom criteria, null/omitted settings and validation before HTTP. The
installed-package suite repeats the same CLI tests against a clean consumer.
Facet query compatibility and stored candidate field validation remain server-owned.

This repository does not import the Qdrant compatibility client or accept Qdrant
payload schemas. No local migration change applies. SDK consumers of that adapter
must now explicitly reject or resolve extra schema options: only a supported
`type` is mapped, and options such as `analyzers`, `tokenizer` and `lowercase`
raise `UnsupportedQdrantFeatureError`. Type-only mapping is unchanged; use native
index configurations for LambdaDB presets rather than silently dropping options.

No model/code generation command exists in this repository. TypeScript build
output is ignored and generated by `npm run build`/`prepack`; verify reproducible
output and the installed tarball, without checking generated files into Git.
Server deployment and live readiness are separate dependencies, not consequences
of upgrading this CLI.

## SDK 0.8.0 contract update (2026-10-06)

The runtime and lockfile pin stable `@functional-systems/lambdadb@0.8.0`.
The [release](https://github.com/lambdadb/lambdadb-typescript-client/releases/tag/v0.8.0),
[Bayesian contract](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.8.0/docs/bayesian-search.md)
and [native embedding contract](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.8.0/docs/native-embeddings.md)
are pinned to backend `9072a1bc8925954369a887f558f1eaf387b7ea0e`.

Query files can now carry top-level Bayesian `candidateSize`. No query flags,
DSL parsing, fusion weights, defaults or result projections were introduced.
SDK serializers still own request shape validation; Bayesian semantics remain
server-owned, preserving HTTP status classification and exit codes. The CLI
retains null-size normalization, its existing size bound and explicit ref checks
in the same order. JSON and human output retain full document envelopes,
`retrievalScore` and rerank metadata, including SDK-downloaded results.

Create accepts embedding-only vector settings through the SDK union. The new
`collections update --collection NAME --index-config FILE` uses the same map
input convention and the SDK update serializer/facade. It has the same preflight,
no-retry mutation policy and unknown-write classification as create. It exposes
index configuration only; other Collection management is outside this change.
The server owns permissible index transitions. Neither command infers the legacy
flag, embedding provider/model, dimensions or similarity. Explicit legacy true
remains available for older servers.

Adjacent describe/list commands already pass through SDK Collection metadata;
fetch/query already delegate docsUrl to the SDK and preserve full results. Import
retains its existing bounded preflight and ordinary/bulk behavior; native
embeddings use ordinary upsert. No changes to those flows were needed.

## SDK 0.8.1 terminology update

The runtime and lockfile now pin `@functional-systems/lambdadb@0.8.1`.
Feature descriptions use native embedding and native reranking. The legacy
`managedEmbedding` wire field and existing CLI behavior remain unchanged.
The versioned contracts above retain their original source paths.

## SDK 0.17.0 contract update (2026-12-25)

The runtime and lockfile pin stable `@functional-systems/lambdadb@0.17.0`
(integrity `sha512-1qjPuCJWLsoe3F78rq1TUSqIFUv3eZ2Kb6T1SLas7GLj0eY5IO+3bAbv5v+a+tu0ML+gGL10L6EpIvg/VwwVpQ==`),
reviewed through its [changelog](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.17.0/CHANGELOG.md)
and the source diff from 0.16.0, which, apart from version metadata, changes only
`src/models/operations/querycollection.ts` and the contract pin in
`src/versioning.ts`. The SDK aligns with the public contract
`reference/api/openapi.json` (`info.version` 1.3.0) in lambdadb/docs at commit
`0feec1bab1c86c4a895f08bc92748a3053d91937` (SHA-256
`c3eac831b42bd6c82025145322c6cd3d8a3bf203ef5cbd2b5ca5445358fd9790`), synced from
lambdadb/lambdadb `328491388618b8635c2abe5f2dadba67ecf45cbe`, and the customer
guide `guides/search/hybrid.mdx` at the same commit.

- `includeSubqueryScores` (boolean or null) travels in the query file like the
  other request options; there is no command flag. SDK 0.16.0 rejected the key
  in its strict request schema, so the CLI failed with exit 2 before any
  request. `true`, `false` and `null` are now forwarded as given and an omitted
  option stays omitted. Another type fails the SDK serializer before HTTP
  (exit 2, the existing query-file message).
- The server owns the remaining rules, as it does for Bayesian semantics: `true`
  needs a top-level `rrf`, `bayesian`, `mm` or `l2` query, and every subquery
  score must be finite. Both surface as API errors (HTTP 400, exit 3).
- `subqueryScores` (array of number or null) is a sibling of `score` in each
  result. JSON output returns it unchanged, including `null` (outside that
  subquery's candidates) and `0` (a computed score), inline and through
  `docsUrl`, with and without reranking. Human output already prints every
  field beside `doc` in the document header, so the scores appear there after
  `score` without a code change.

The MCP mode launches its separately pinned package, MCP 0.9.0 on the same SDK
0.17.0 and contract.

## SDK 0.16.0 contract update (2026-12-02)

The runtime and lockfile pin stable `@functional-systems/lambdadb@0.16.0`
(integrity `sha512-c7EeKacGS3EPCsgbCmaQe4q+kONQxhEOe3Fcn/xPFmtF8G/AjJw6qy4ZfpKJvfOB+7uJ4K8TcamIPZFxY3s6vg==`),
reviewed through its [changelog](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.16.0/CHANGELOG.md)
for 0.15.1 and 0.16.0 and the `v0.15.0..v0.16.0` source diff; the installed
`src/client.ts`, `src/models/indexconfigsunion.ts`,
`src/models/operations/listdocs.ts` and `src/models/operations/deletedocs.ts`
match the release tag. The SDK aligns with the public contract
`reference/api/openapi.json` (`info.version` 1.3.0) in lambdadb/docs at commit
`a94d851ce9842551dc82a875ad662137b0069884` (SHA-256
`1b7956ef580757a5d1a69e8d8dcd5cbfb756524814449811062c8fa9b714e469`), synced from
lambdadb/lambdadb `5a95f52378b18108e81f95829d7d36ec7694af00`, and the customer
guide `guides/search/substring.mdx` at the same commit.

- `IndexConfigsText.substringIndex` (boolean or null) builds the index that
  `substring` filter clauses need; only collection creation can enable it. SDK
  0.15.0 stripped the key from top-level text fields in both its request and
  response schemas, so the CLI could neither create such a field nor send one
  back from a describe result; nested `objectIndexConfigs` children, which the
  SDK types as free-form, already passed through. The CLI keeps forwarding the
  index map as JSON and validating it with the SDK serializers, so no code
  change was needed: create, `collections update` and `branches update` now
  send the key as supplied, every describe and list result returns it, and
  human `describe` output prints it in `SETTINGS` like any other setting. A
  non-boolean value fails the serializer before HTTP (exit 2, the existing
  index-config message). The SDK still strips the key from top-level fields of
  other types, so such a field is created without it instead of the server's
  HTTP 400; the CLI does not add its own check for a server rule it otherwise
  leaves to the SDK and server. The create-only rule, the rejection of a new
  text field with `"analyzers": []` and no substring index, and the nested
  field rules (object and vector fields reject `analyzers`, vector fields
  reject `objectIndexConfigs`) stay server-owned; help and docs state the
  create-only rule.
- The `substring` clause `{ "substring": { "field", "value", "ignoreCase" } }`
  is accepted in queries, list filters and delete filters. Queries and filters
  stay free-form in the SDK and are forwarded unchanged; the CLI adds no clause
  validation, query flag or DSL parsing. The local list-file and delete-file
  input errors, which name the filter clauses, now name `substring` beside
  `queryString` and `bool`.
- With a substring filter, a list page can hold fewer documents than `size`, or
  none, while `nextPageToken` is present. Every document paging path was
  checked: `docs list --all` uses `docs.listPages`, which stops only when the
  token is absent; a single page reports `N document(s); more pages available`
  and prints the next-page command whenever a token is present, including for
  zero documents. Help, docs and the skill now say that a short or empty page is
  not the end of the list. The budgets and the new HTTP 400 messages are
  server-owned and surface as API errors (exit 3).
- 0.15.1 treats `consistentRead: false` as omitted in `docs.list`; the CLI sends
  `consistentRead` only when `--consistent-read` is set, so nothing changes.
  Its Qdrant compatibility changes do not apply here.

The MCP mode launches its separately pinned package, MCP 0.8.0 on the same SDK
0.16.0 and contract. It keeps `substringIndex` in collection creation and
reads, and its tool descriptions cover the `substring` clause and short list
pages; its tool names and count are unchanged, so the bundled skill needs no
change.

## SDK 0.15.0 contract update (2026-11-26)

The runtime and lockfile pin stable `@functional-systems/lambdadb@0.15.0`
(integrity `sha512-60yYWG2GWfNap2eyhtrQWDbLVxT2JEMxVFo6IiSShevLYpkKca12gO2w5QbGfKrXjzWpA3spfXH8PaERucr68Q==`),
reviewed through its [changelog](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.15.0/CHANGELOG.md)
for 0.14.0 and 0.15.0, `docs/data-versioning.md` and the installed
`src/versioning.ts`, `src/models/operations/listdocs.ts` and `src/client.ts`. The
SDK aligns with the public contract `reference/api/openapi.json` (`info.version`
1.3.0) in lambdadb/docs at commit `9a1f563b9b53bc29e5278105f8fc8c25a17e0cb8`
(SHA-256 `269590b8addc8e25785c222938b84e737a9f9dee0a5e8b45c0dde4779bde1b6d`),
synced from lambdadb/lambdadb `16c6e46854b13cebd20c501e541bb030b33ca805`. A
structural diff against the previous pin `7be299af` found these changes:

- `POST /branches/{branchName}/rollback` (body `{tag}`, response `branchId` and
  a nullable `headSnapshot`) is the new `branches rollback --branch NAME --tag
  NAME`, which calls `branches.rollback`. The SDK ignores retry options for it;
  the CLI also passes `strategy: 'none'` and marks the mutation as started, so a
  lost reply exits 5 like every other ref mutation. Every mutation here runs
  without confirmation, `--yes` or a dry run (deletes and alias retargets
  included), so rollback follows that rule instead of adding the CLI's only
  prompt; help and docs say to tag the branch first to keep a way back. `--tag
  NAME` mirrors the `{tag}` body and the `--tag` of the `tags` commands, since
  only a tag can be restored. A null `headSnapshot` is passed through in JSON
  and explained in the human summary, whose next step becomes a consistent
  `docs list` of the branch.
- `TagDetails.snapshotId`, `snapshotCommittedAt` and `dataUpdatedAt` are
  nullable before the tag's first publication, and `numDocs` is then `0`. JSON
  passes the nulls through; `tags describe` and `tags list` print them as not
  published instead of a `null committed` line or a blank cell, and `tags
  create` names the case in its summary. Tag creation now rejects only a source
  with neither a snapshot nor pending writes; help text follows.
- The extended list body gains `sort` (1–4 single-field objects, `asc` or
  `desc`) and `consistentRead` (rejected for a tag, or an alias that targets
  one). `--consistent-read` follows `docs fetch` and `query`, including the
  local tag check. `sort` belongs in the `--file` object, which already carries
  the extended body's selectors, as the query file carries its `sort`. The SDK
  serializer checks the directions; the CLI also rejects an empty array before
  HTTP, because the server answers it with 400 and omission is the default
  order. The item count, one field per object and the field type stay
  server-owned. `consistentRead` is sent only when the flag is set: the SDK
  selects the extended route for any defined value, and a page token is bound
  to its HTTP method, so an unset flag keeps a plain list on GET.
- Listing semantics: a branch lists its published snapshot, a tag (or an alias
  that targets one) also lists the tag's captured writes, and a page token is
  bound to the request conditions, including the page size. Help, docs and the
  skill say so, the next-page command already repeated `--size`, `--file` and
  `--include-vectors` and now repeats `--consistent-read`, and the HTTP 429
  hint names a tag read as well as a consistent read.
- Description-only changes to branch creation and `TagDetails.createdAt` need no
  CLI change.

Every loop over document pages was checked: `docs list --all` uses
`docs.listPages`, which repeats the full input with only `pageToken` changed;
single-page `docs list` prints a continuation that repeats each condition; the
live smoke's paged reads repeat their size and file. No other command pages
through documents (import, update and delete submit batches and never list).
Collection and ref lists take no list conditions besides `--size`, which their
continuations already repeat.

The earlier MVP baseline `9a4eaf1e` differs from this contract by the
single-ref reads and branch update, adopted with SDK 0.13.0, the embedding,
facet, field description and rerank schemas, adopted with SDK 0.6.0 to 0.12.0,
and the rollback and listing changes above. The MCP mode launches its
separately pinned package, MCP 0.7.0 on the same SDK 0.15.0 and contract.

## SDK 0.13.0 contract update (2026-11-19)

The runtime and lockfile pin stable `@functional-systems/lambdadb@0.13.0`, reviewed
through its [changelog](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.13.0/CHANGELOG.md)
and the installed `src/versioning.ts`, `src/models/versioning.ts` and
`src/types/public.ts`. The SDK aligns with the public contract
`reference/api/openapi.json` (`info.version` 1.3.0) in lambdadb/docs at commit
`7be299af9cac4195b75feb6e38b5cd7f8989f5a0` (SHA-256
`ec499bb6ad4fd7359c1854359e9ecfd4cd8609420f440f7dcbf75566ccda8f32`), synced from
lambdadb/lambdadb `f9aa63c79cbac2ac477a76ec45e5015ce665afd1`.

A branch owns its index schema. `branches describe`, `tags describe` and
`aliases describe` call the SDK's single-ref `get`, and `branches update` calls
`branches.update(name, { indexConfigs })` with the map read like the collection
`--index-config`. The SDK does not export the branch body schema, so the map is
checked with the collection update serializer, which uses the same index union
and nonempty rule, and fails with the same index-config message before HTTP
(exit 2). The additive rule, the tag-or-alias 400 and the mirroring of `main`
onto the collection stay server-owned. `--index-config` on `collections update`
is deprecated in help text only: it is forwarded unchanged and prints no
warning, because the CLI has no runtime deprecation channel and agents parse
stderr diagnostics.

The server pages ref listings. The SDK's `list()` still returns every entry,
but `branches list`, `tags list` and `aliases list` use `listPage`/`listPages`
so they take `--size` (default 20), `--page-token` and `--all` and return
`nextPageToken` exactly like `collections list` and `docs list`. One page by
default is a behavior change for a collection with more than 20 refs of a
kind; the alternative, an unbounded default, would have made the three lists
the only ones without a page bound. An empty `--page-token` is omitted by the
SDK rather than sent.

Branch creation accepts a tag source; `--as-of` stays branch-only and is
rejected locally for a tag source with the message tag creation already used.
Without `--as-of`, the contract now has a new branch or tag take over the
writes still pending on its source, so the command descriptions and result
summaries state that instead of "pending writes are not copied", which remains
true only with `--as-of`.

Ref responses carry `indexConfigs`, and branches and tags `numDocs` and
`dataUpdatedAt`; JSON output passes them through (`indexConfigs` keys are
already redacted as a free-form map), list tables add `DOCS`, `INDEXES` and
`DATA UPDATED`, and `describe` prints the fields table of `collections
describe`. A response without the new fields, or a reduced collection-create
response, fails SDK response validation (`INVALID_RESPONSE`; exit 5 for a
write), so this CLI needs a server on contract 1.3.0. The HTTP 409 hint also
names a concurrent change, since a branch update can conflict without any
alias involved. The MCP mode still runs its separately pinned package.

## SDK 0.12.0 contract update (2026-11-06)

The runtime and lockfile pin stable `@functional-systems/lambdadb@0.12.0`, reviewed
through its [changelog](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.12.0/CHANGELOG.md)
and `docs/OPENAPI_UPDATE.md`. The SDK aligns with the public contract
`reference/api/openapi.json` in lambdadb/docs at commit
`1714009a2659a18b26cb68193dd7a071fd6efb42` (SHA-256
`604e6fdcf0e0a5af2c9ac8714e60d282d0ebfb9847a49371ff0452fac48be070`).

Every index config variant takes an optional `description` (string or null, at
most 255 characters), nested `objectIndexConfigs` children included. The CLI
keeps forwarding the index map as JSON: an omitted description stays off the
wire, `null` and `""` are sent as supplied so an update keeps or clears the
stored value, and a longer value fails the SDK serializer before HTTP (exit 2,
named in the index-config input error). The `id` restriction and the rule that
only a description of an existing field may change stay server-owned. Human
describe output adds a `DESCRIPTION` column and lists nested fields as dotted
paths instead of one `objectIndexConfigs` JSON cell.

`consistentRead: true` is admitted with a branch ref or an alias ref; the server
resolves the alias and rejects one that targets a tag with HTTP 400, which the
CLI reports as an API error. The SDK rejects only tag refs. The CLI checks the
tag case itself in `queryInput` and `docs fetch` so the message names the rule,
and never looks an alias up before a read.

## SDK 0.11.0 contract update (2026-10-30)

The runtime and lockfile pin stable `@functional-systems/lambdadb@0.11.0`, reviewed
across the [0.9.0](https://github.com/lambdadb/lambdadb-typescript-client/releases/tag/v0.9.0),
[0.10.0](https://github.com/lambdadb/lambdadb-typescript-client/releases/tag/v0.10.0)
and [0.11.0](https://github.com/lambdadb/lambdadb-typescript-client/releases/tag/v0.11.0)
changelogs and the `v0.8.1..v0.11.0` source diff. The CLI compiles unchanged
against the new types; it builds index maps and query files from JSON and casts
them to SDK inputs, so the `RerankConfig` union and optional `sourceField` need
no code change.

SDK serializers still own index and rerank validation. Create/update therefore
accept Cohere and ordered `sources`, and reject dimensions outside 64–4096,
`dot_product`/`max_inner_product`, and `sourceField` with `sources`, before HTTP
(exit 2). Describe/list responses with removed similarity values now fail SDK
response validation (`INVALID_RESPONSE`, exit 3); the CLI does not loosen it.
The server-managed `id: {type: "keyword"}` passes through describe and is sent
back unchanged on update.

The CLI's own query `size` bound and `docs fetch` ID count move from 100 to 1000,
matching the SDK and server contract (facet bucket `size` stays 1–100). Output
redaction exempts the exact Cohere rerank provider, model and criteria-version
tokens at their response paths, as for TypeSafe; other values remain redacted.

No effect: List null handling and the List limit (no document-list command),
retry semantics (mutations already disable retries; reads keep the CLI's bounded
backoff), Qdrant compatibility, and free-form `knn.queryInputs`/direct vectors
(forwarded unchanged). The MCP mode runs a separately pinned
`@functional-systems/lambdadb-mcp` package, whose SDK upgrade is separate.

## Architecture

```text
CLI arguments/configuration → input validation → SDK facade → LambdaDB APIs
                                      ↓              ↓
                              import workflow   signed transfers
                                      ↓
                         structured result / terminal output
```

- `cli.ts`: command tree, target selection, SDK calls and process exit codes.
- `config.ts`: deterministic user-local configuration, OS/environment credential resolution and
  atomic non-secret settings writes.
- `credentials.ts`: explicit native OS store selection and verified credential writes.
- `oauth.ts`: LambdaDB OAuth discovery from the API origin, loopback PKCE and device grants, refresh and
  revocation for the provisioned native client; never retries an uncertain grant or issuance.
- `usage.ts`: read-only account-authenticated quota/cost reporting; preserve exact
  Backend decimal strings, missing values and per-request timeout semantics.
- `account.ts`: isolated OS account logins with serialized refresh rotation, bounded management requests
  over existing Backend APIs, project-connection key issuance and local metadata locking.
- `projects.ts`: terminal Org/project setup, current-limit guidance and cached project selection.
- `input.ts`: bounded file snapshots, strict request preflight, SDK serializer
  reuse and the small null-size compatibility adjustment.
- `import-workflow.ts`: byte/count batching, sequential submission, honest
  outcome accounting and progress callbacks, independent of terminal I/O.
- `runtime.ts`: SDK construction, shared abort deadline and bounded read retries.
- `errors.ts` and `output.ts`: safe error classification, versioned output and
  credential redaction.

Project data requests remain SDK-only. Device authorization and project management use a small, bounded
control-plane JSON client because the project SDK has no account authorization API.
There is no separate workflow package, plugin system
or SDK fork. `listCollectionsPages` and the ref `listPage`/`listPages` own pagination. `bulkUpsertDocs` owns upload
metadata, signed PUT, server-provided byte limit and finalization. Query/fetch
helpers own presigned response downloads and authentication isolation.

## Contract decisions

| Decision | Reason |
| --- | --- |
| Mandatory endpoint/project resolution, explicit collection, read ref and write branch | Avoid SDK playground/main fallbacks silently choosing a target. |
| OS-store references or environment-held project keys | Account login and browser setup use the OS credential store; manual/CI setup can select an environment variable. Configuration contains only non-secret references, never key values or tokens; no plaintext fallback. |
| Read retry policy bounded through SDK, no mutation retries | No public exactly-once or mutation receipt contract; a missing reply cannot prove rejection. |
| Entire JSONL preflight before writes | A malformed later line must not unexpectedly leave accepted earlier batches. |
| 64 MiB / 100,000-document input caps, 4 MB ordinary batches, configurable bulk batches | Bound file size and retained row overhead without building streaming/checkpoint infrastructure; scan lines without a full split array. |
| SDK request serializers for validation | Keep create/query shapes aligned; query DSL semantics remain server-owned. |
| Versioned JSON envelope and documented exits | Stable automation contract with explicit target and partial progress. |
| Preserve fixed output keys/tokens during redaction | Credentials coinciding with protocol tokens must not corrupt the CLI protocol; redact variable values and arbitrary document/index/tag map keys. Values under eight characters are placeholders, not keys, and stay readable. |
| Conservative unknown state for untyped bulk helper failures | Error strings are not a reliable upload/finalization stage contract. |
| No readiness wait | First use works through main; a branch read with `consistentRead` includes pending writes, so writes end with that read as the next step instead of polling. |

The public API documents ordinary upsert at 6 MB and bulk at 200 MB; CLI limits
are deliberately smaller. Bulk is unsupported for native embedding vector
fields, and pending bulk imports become visible after indexing. Collection
statistics describe branch `main`.

## SDK compatibility findings

No upstream edit was required. Local regressions cover these adaptation points:

1. Public query `size: null` means default size, but SDK 0.6.0's serializer accepts
   only number/undefined. Normalize null to omission and enforce 0–100 bounds;
   SDK validation requires facets when size is zero.
   An upstream schema-alignment change would remove this adapter.
2. `SDKValidationError[Symbol.hasInstance]` intentionally also matches
   `ResponseValidationError`. Check response validation first and exclude it from
   local input errors; otherwise a malformed 202 response is misclassified as a
   definite local failure rather than an unknown write outcome.
3. SDK debug logging is environment-controlled. Supplying a no-op logger still
   clones/drains HTTP bodies. An initial loopback timeout regression left the
   process alive with that logger. The CLI instead removes `LAMBDADB_DEBUG` from
   its own process before SDK construction and supplies no logger. The same
   timeout case now completes and preserves the unknown outcome.
4. The bulk helper throws ordinary unstructured errors for upload and size
   failures. A future typed stage/error contract would enable more precise
   failed-versus-unknown reporting. The current CLI never parses error messages
   or claims a finalize receipt.
5. Expanded installed-package tests reproduced a stalled second upsert despite a
   600 ms command timeout on Node 24.15.0. Retaining an explicit timer alone did
   not eliminate it. The CLI now binds its command signal directly at fetch
   dispatch through the SDK's supported HTTPClient hook, for separate API and
   transfer clients. SDK authentication, request construction, retry and transfer
   logic remain in use. Local source and installed-package regressions verify
   timeout and SIGINT/SIGTERM accounting. The precise upstream/runtime root cause
   has not been established; no reference SDK source was changed.

These findings do not require a new SDK release to use the CLI. SDK updates should
retain contract tests before changing the pinned version.
