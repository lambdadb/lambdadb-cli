# Data commands and output

[CLI overview](../README.md) · [Setup](setup.md) · [Agents](agents.md) · [Account and usage](account.md) · [Data commands](data.md)

## Query existing data

Init does not query documents or create collections/data. The setup result
includes a read-only agent prompt. To inspect data directly, list collections
and choose an existing collection:

```sh
lambdadb collections list --json
lambdadb collections describe --collection YOUR_COLLECTION --json
```

Then read up to five documents at the intended ref:

```sh
lambdadb docs list --collection YOUR_COLLECTION --ref branch:main --size 5 --json
```

A query file with `query` omitted (for example `{"size":5}`) reads a sample the
same way through `lambdadb query`. Inspect the index configuration before
searching an actual indexed field, and list refs with `branches list`,
`tags list` or `aliases list` when `main` is not the intended target.

An empty project needs deliberately supplied data outside init.

Without `--json`, output is written for people: a target line (project,
collection, ref and endpoint host), then a table for lists, a short summary for
writes with the read-back command as the next step, or numbered documents for
`query`, `docs list` and `docs fetch`. The collection table counts each
collection's fields and names its three most common index types; `collections
describe` lists every field. Each
document keeps its full JSON, and its header carries the ID and the item's other
fields, such as `score`, `retrievalScore` and `subqueryScores`. Response fields such as `facets`,
`rerank` and `maxScore` follow under their names. A list with more pages ends with
the next command, including the connection options you passed and the
`--page-token`, quoted for the shell where needed. A partial or unknown
import or update still prints the full result for inspection. Use `--json` for
scripts and agents; its envelope is unchanged and human output is not a stable
format.

## Command examples

The JSON files below are included in the package under `examples/`. Copy the
files you need into your working directory before running these examples.

### Try sample data in a development project

Only run the following against a project explicitly designated for development.
Connect to the project first, then replace `cli-demo-docs` with a new, unique
collection name. These commands create a collection and write sample documents;
`init` does neither.

```sh
lambdadb doctor
lambdadb collections list --size 20
lambdadb collections create --collection cli-demo-docs --index-config examples/index-config.json
lambdadb collections describe --collection cli-demo-docs
lambdadb docs import --collection cli-demo-docs --branch main --file examples/documents.jsonl
lambdadb query --collection cli-demo-docs --ref branch:main --file examples/query.json
lambdadb docs fetch --collection cli-demo-docs --ref branch:main --ids doc-1 doc-2 doc-3
lambdadb collections delete --collection cli-demo-docs
```

The last line removes the sample collection again; it is permanent and runs
without confirmation. Collection creation returns `state: "created"`. Import
returns accepted counts and ends with the command that reads the written branch
back. LambdaDB indexes writes asynchronously: a read with `--consistent-read`
(`docs fetch`, `docs list`, `query`) or a query file with `"consistentRead": true`
includes the pending writes of the branch, while a read without it returns what
is indexed so far. Pending bulk imports become visible after indexing completes.
A consistent read takes `branch:NAME` or `alias:NAME`: the server resolves the
alias and rejects one that targets a tag (HTTP 400); the CLI rejects `tag:NAME`
before any request, because a tag read already includes the writes the tag
captured.

### Collections

```sh
lambdadb collections list --all --size 100 --json
lambdadb collections list --page-token 'TOKEN_FROM_PREVIOUS_RESULT' --json
lambdadb collections describe --collection cli-demo-docs --json
lambdadb collections create --collection cli-demo-docs --index-config examples/index-config.json \
  --description "Support articles" --tag team=search --snapshot-retention-days 7 --json
lambdadb collections update --collection cli-demo-docs --description "" --clear-tags --json
lambdadb collections delete --collection cli-demo-docs --json
```

One page is the default; `nextPageToken` is an opaque continuation token.
`--all` uses the SDK page iterator and buffers its result within the total network
budget. No partial list is printed on failure. Collection statistics and
`indexConfigs` describe branch `main`; every branch owns its index schema (see
[Branches, tags and aliases](#branches-tags-and-aliases)). `collections create`
returns the same collection shape as `collections describe`. Create, update and
`branches update` take the index map itself through `--index-config`, not a
full request body. Every field in the map, including the nested fields of an
`objectIndexConfigs` map, takes an optional `description` of at most 255
characters, for example `{"text":{"type":"text","description":"Article body"}}`;
it never affects indexing. Reads return it only when set, and
`collections describe` shows it in the `DESCRIPTION` column, with nested fields
as dotted paths. On update it is the only setting of an existing field that may
change: `""` clears it, `null` or omission keeps it. The server-managed `id`
field takes no description. Create also accepts `--description` (at most 255 characters),
repeated `--tag KEY=VALUE` metadata tags (up to five; these are not
data-versioning tags), `--partition-config` (a JSON object with `fieldName`,
`dataType` `keyword` and `numPartitions`, which cannot be changed later) and
`--snapshot-retention-days` (1–31, server default 30). Update takes any
combination of `--description` (`""` clears it), `--tag`
(replacing the whole tag map) or `--clear-tags`,
`--snapshot-retention-days` and the deprecated `--index-config`, and needs at
least one; lowering retention can shorten the available history.
`--index-config` on `collections update` still works and changes the index
schema of branch `main` only; use `branches update --branch main`, which sends
the same map and also covers other branches. Updates are subject to server index-change
restrictions (existing fields cannot be removed or redefined) and return
`state: "updated"`. `collections delete` permanently removes the collection with
all documents, branches, tags and aliases, without confirmation; the server
makes the name reusable before responding and physical cleanup can continue
afterwards. Use `docs delete` to remove only some documents. Described `indexConfigs` include the server-managed `id` field as
`{"type":"keyword"}`. An index map may send it back unchanged or omit it; the
server rejects any other `id` configuration.

A `text` field, at the top level or inside an object, takes
`substringIndex: true` so that [`substring` filters](https://docs.lambdadb.ai/guides/search/substring.md)
can name it, for example
`{"body":{"type":"text","analyzers":[],"substringIndex":true}}`. Only
`collections create` can enable it: the server rejects (HTTP 400) a change of
the setting on an existing field and a new field that sets it to `true` in
`branches update` or `collections update`. `false`, `null` and omission all
leave it off. A new text field with `"analyzers": []` is rejected unless it
sets `substringIndex: true`, which indexes it for substring filters only.
Described `indexConfigs` return the setting, so an index map built from
`collections describe` or `branches describe` sends it back unchanged, and
human `describe` output shows it under `SETTINGS`. The server validates the
nested fields of an `objectIndexConfigs` map by the rules of their own type:
it rejects `substringIndex` on a nested field that is not `text`, `analyzers`
on nested object and vector fields and `objectIndexConfigs` on nested vector
fields. At the top level, the SDK drops a setting the field's type does not
take, such as `substringIndex` on a `keyword` field, before the request, so
the field is created without it instead of being rejected.

Vector `dimensions` must be integers from 64 to 4096, and `similarity` must be
`cosine` or `euclidean`. The CLI rejects other values, including the removed
`dot_product` and `max_inner_product`, before a request. A describe or list
response containing them no longer matches the SDK contract and fails with
`INVALID_RESPONSE` (exit 3).

<details>
<summary>Text analyzer presets</summary>

The CLI accepts 49 fixed lowercase text analyzer presets:
`standard`, `english`, `korean`, `japanese`, `chinese`, `cjk`, `arabic`,
`french`, `german`, `hindi`, `indonesian`, `italian`, `portuguese`, `russian`,
`spanish`, `turkish`, `armenian`, `basque`, `bengali`, `brazilian`, `bulgarian`,
`catalan`, `czech`, `danish`, `dutch`, `estonian`, `finnish`, `galician`, `greek`,
`hungarian`, `irish`, `latvian`, `lithuanian`, `norwegian`, `persian`, `romanian`,
`serbian`, `sorani`, `swedish`, `thai`, `simple`, `whitespace`, `stop`, `keyword`,
`pattern`, `fingerprint`, `nepali`, `tamil` and `telugu`.
For example, `{"text":{"type":"text","analyzers":["chinese"]}}` is a valid
index-config file. Omission preserves the `standard` server default; lists are
sent unchanged. The server rejects duplicate names. Custom pipelines/options
are unsupported, and language detection is not automatic. The `keyword` text
analyzer does not confer keyword field sorting/facets. Nepali/Tamil/Telugu are
Lucene extensions, not common Elasticsearch/OpenSearch support. See the
[SDK analyzer contract](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.7.0/docs/models/analyzer.md).

</details>

### Native embeddings and Bayesian search

```sh
lambdadb collections create --collection native-docs --index-config examples/index-config-native.json --json
lambdadb docs import --collection native-docs --branch main --file examples/documents.jsonl --json
lambdadb query --collection native-docs --ref branch:main --file examples/query-bayesian.json --json
lambdadb query --collection native-docs --ref branch:main --file examples/query-bayesian-rerank.json --json
lambdadb branches update --collection native-docs --branch main --index-config examples/index-config-native.json --json
```

A vector configuration with `embedding` enables native embedding without a
`managedEmbedding` flag. Supply `provider` (`openai` or `cohere`), `model` and
exactly one non-null `sourceField` or `sources` explicitly; no provider, model or
source is chosen for you. `sourceField` names one text path in the stored JSON.
`sources` lists 1–16 ordered `{"field":"path","type":"text"|"image"}` mappings;
OpenAI requires exactly one text source, while Cohere (`embed-v5.0-pro`,
`embed-v5.0-fast`) also accepts image sources:

```json
{"vector":{"type":"vector","embedding":{"provider":"cohere","model":"embed-v5.0-fast",
  "sources":[{"field":"title","type":"text"},{"field":"images","type":"image"}]}}}
```

Source paths need no index declaration. Omit the generated vector in imported
documents; ordinary upsert generates it. Bulk import never generates embeddings:
it requires a compatible precomputed vector for every binding whose sources are
present. Query with `knn.queryText` or ordered `knn.queryInputs`
(`{"type":"text"|"image","value":...}`); `knn.queryVector` skips inference.
Optional native `dimensions` (64–4096 within the model's maximum) and `similarity`
belong inside `embedding`.
`managedEmbedding: false` with embedding, or native top-level dimensions/similarity,
is rejected before a request. For older servers, explicitly add
`managedEmbedding: true` to the vector configuration. Normalized server metadata
may still contain this flag. Caller-supplied vectors retain top-level dimensions
and use `knn.queryVector`. Provider/model pairs, Cohere dimension sets, source
paths, image URLs and provider availability remain server validations.

Bayesian hybrid search uses `query.bayesian` with exactly two subqueries. Neither
subquery nor any Boolean descendant may have an explicit `boost`, even `1`.
Nested rank-fusion queries are unsupported. No fusion weights are needed.
Without reranking, set top-level `candidateSize` so that
`1 <= size <= candidateSize <= 1000`; omitted/null `size` uses the existing default
of 10. The candidate budget is per signal, independently of final result size.
With reranking, omit top-level `candidateSize` and use `rerank.candidateSize`,
whose default remains `max(50, size)`. The CLI does not insert budgets, weights,
or `knn.k`. Ordinary text/KNN/RRF/Min-Max/L2 requests retain their behavior and
must omit top-level `candidateSize`.

The free-form query DSL passes through unchanged; the server validates Bayesian
semantics and invalid requests remain API errors (exit 3). Local JSON/type errors
remain input errors (exit 2). Applied reranking retains the Bayesian score in
`retrievalScore` and the final score in `score`, with full documents and rerank
metadata in both JSON and human output.

These additions require a supporting deployment. See the SDK 0.11.0
[Bayesian contract](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.11.0/docs/bayesian-search.md)
and [native embedding contract](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.11.0/docs/native-embeddings.md).
Query `size`, dense `knn.k`, Bayesian `candidateSize` and `rerank.candidateSize`
share a maximum of 1000. The CLI checks final `size` and the SDK checks
`rerank.candidateSize`; the top-level Bayesian `candidateSize` and `knn.k` are
forwarded unchanged for the server to validate.

A query file with a top-level hybrid query (`rrf`, `bayesian`, `mm` or `l2`)
takes `includeSubqueryScores: true` to [return subquery scores](https://docs.lambdadb.ai/guides/search/hybrid#return-subquery-scores):

```json
{"size":3,"candidateSize":30,"includeSubqueryScores":true,"query":{"bayesian":[
  {"queryString":{"query":"text:serverless"}},
  {"knn":{"field":"vector","queryText":"serverless search","k":30}}]}}
```

Each document then has `subqueryScores` beside `score`, for example
`[2.39289,null]`: the score each subquery gave it before fusion, in request
order. `null` means that the document is outside that subquery's candidates;
`0` is a computed score. Subqueries score on different scales. JSON and human
output keep the scores with reranking and in `docsUrl` downloads. `false`,
`null` and omission return none. The server rejects `true` for any other query,
and when a subquery gives a candidate a score that is not a finite number, which
extreme boosts or stored sparse vector values can cause (HTTP 400, exit 3). A
value that is not a boolean or `null` is an input error (exit 2).

### Native reranking

```sh
lambdadb query --collection cli-demo-docs --ref branch:main \
  --file examples/query-rerank.json --json
```

Add optional `rerank` to a query file; omission/null keeps existing searches.
This is a per-query setting. The LambdaDB server supplies provider credentials;
you do not supply a provider key.
Use `provider: "typesafe"` with `model: "jev-1.13.0"`, or `provider: "cohere"`
with `model: "rerank-v5.0-pro"` or `"rerank-v5.0-fast"`. Supply nonblank
`queryText` (also for raw vectors and image `queryInputs`, up to 8 KiB UTF-8),
and 1–8 unique stored scalar text `fields`; the paths need no index declaration.
Returned-field projection remains independent of these model inputs.
`candidateSize` defaults on the server to `max(50, size)` and must satisfy
`size <= candidateSize <= 1000`. Final `size` is 1–1000 (default 10); dense
`knn.k` stays unchanged and must be raised explicitly for more vector candidates.
Large candidate sets may still exceed the server's rerank text budget or deadline.
Optional TypeSafe `criteria` replaces defaults with 2–10 distinct nonblank descriptions
ordered from low to high relevance (2 KiB each, 8 KiB total UTF-8). Cohere does
not accept `criteria`; omit it or pass `null`.
Null optional settings use server defaults; the CLI does not insert them.

Reranking requires a scoring query and rejects `sort`, query-less requests and
filter-only queries. Existing lexical facet restrictions still apply; vector
and hybrid facets are not enabled. Facet-only `size: 0` works without reranking.
Selected candidate fields and model availability remain server validations.

Read `data.rerank.status` and its metadata. Applied results report
`criteriaVersion` `default-relevance-v1` or `custom` for TypeSafe and
`cohere-relevance-v1` for Cohere. Applied document envelope `score` is
the final evaluation score, not a probability; `retrievalScore` retains the search
score. Output preserves zero, precision and server order, including `docsUrl`
downloads. Empty results report `skipped`/`noCandidates` with no `maxScore`.
Unused reranking omits metadata and `retrievalScore`. With `onFailure: "returnOriginal"`, eligible provider failures return retained search order/scores,
without `retrievalScore`, and report `fallback`; partial evaluations are discarded.
The default policy is `error`. Validation, authorization, retrieval, quota and
admission failures remain errors, as does an endpoint without the selected
provider configured. See the
[full reranking contract](https://github.com/lambdadb/lambdadb-typescript-client/blob/v0.11.0/docs/native-reranking.md).

These features need a supporting server deployment. SDK publication and shared
development checks do not establish production deployment, search quality,
load/failure coverage or billing readiness.

### Import JSONL

```sh
lambdadb docs import --collection cli-demo-docs --branch main \
  --file examples/documents.jsonl --batch-size 1000 --json

lambdadb docs import --collection cli-demo-docs --branch main \
  --file examples/documents.jsonl --mode bulk --timeout-ms 120000 --json
```

Input must be a UTF-8 regular file of at most 64 MiB and 100,000 documents.
Each nonblank line must be a JSON object; blank lines do not count toward the
document limit. Split files that exceed either limit before importing.
If supplied, `id` must be a nonempty string. Omitted IDs are
generated by the service and are not returned in the acceptance response; replay
can create duplicates. Existing IDs are upserted and can replace existing data.

The entire file is parsed and all batch sizes are checked before any network
call. This keeps a malformed later line from causing a partial write, at the
cost of buffering the input. Lines are scanned without allocating a separate
array of every line, and document retention stops at the count limit. This bounds
the overhead of many small documents, not the total process memory: large or
complex documents can still use much more memory than the raw file size. Batches run
sequentially and stop on the first failure. Counts count input records, not unique
IDs. Repeated IDs are sent in input order; server resolution within a batch is
not a CLI guarantee.

Ordinary upsert defaults to 1,000 documents and a 4,000,000-byte serialized
request cap including branch/envelope overhead. Bulk defaults to 1,000 documents
and 16,000,000 bytes; `--batch-bytes` allows up to 64,000,000. These are conservative
CLI limits, not advertised server maxima. The SDK also enforces the bulk limit
returned by the server. `--mode bulk` calls the existing SDK `bulkUpsertDocs`
helper with the selected branch, including signed upload headers and finalization.
Bulk never generates native embeddings: each document with present sources must
include its precomputed vector. Use ordinary upsert to generate embeddings.

Import result fields are stable under `schemaVersion: 1`:

- `total`, `accepted`, `failed`, `unknown`, `notAttempted`: input record counts;
  their outcome counts sum to `total`.
- `batches`: attempted batch number, first/last physical JSONL lines, document
  count, state and a sanitized error where applicable.
- `state`: `accepted`, `failed`, `partial` or `unknown`.

A definite HTTP rejection is `failed`. A disconnect, timeout, server error or
invalid success response after dispatch is conservatively `unknown`. An unknown
batch takes precedence over partial success in the exit code. The bulk SDK does
not expose structured failure stages for local/upload exceptions, so those also
use `unknown`; it can overstate uncertainty when upload failed before finalization.
The CLI does not parse SDK error strings to guess the stage. A deadline reached
between batches leaves unsent records `notAttempted`.

There are no durable checkpoints, automatic resume, exactly-once guarantees,
write retries or server mutation receipts. Inspect the selected branch and batch
line ranges before constructing a deliberate retry. A hard process kill may
prevent any final report.

### Update and delete documents

```sh
lambdadb docs update --collection cli-demo-docs --branch main --file examples/updates.jsonl --json
lambdadb docs delete --collection cli-demo-docs --branch main --ids doc-2 --json
lambdadb docs delete --collection cli-demo-docs --branch main --file examples/delete-filter.json --json
```

`docs update` takes the same JSONL input as import, but every row must carry a
nonempty string `id` naming an existing document. The server merges each row
into the stored document: omitted fields are kept, nested objects merge, arrays
are replaced, and `null` is rejected for indexed fields. A row whose `id` does
not exist rejects its whole batch; to insert or replace complete documents use
`docs import`. Batches run sequentially and stop on the first failure, with the
same result fields, counts and exit codes as import; the serialized batch cap
is 4,000,000 bytes.

`docs delete` takes exactly one selector: `--ids` on the command line, or a
`--file` JSON object with `ids` or `filter` (the query DSL: `queryString`,
`substring` or a `bool` of them, for example
`{"filter":{"queryString":{"query":"category:draft"}}}` or
`{"filter":{"substring":{"field":"body","value":"[test-fixture]"}}}`) and an optional
`partitionFilter`, which only narrows the selector. A file `branch` must match
`--branch`. `{"filter":{"queryString":{"query":"*:*"}}}` deletes every document
on the branch while keeping the collection. Deletion runs without
confirmation; preview a filter with `docs list --file` using the same `filter`
first. The response is an acceptance (`state: "accepted"`); read the branch back
with `--consistent-read` to see the result before indexing completes. Until a
substring delete is indexed, reads that include pending writes also check the
documents it can remove, so after a broad one they can fail with the substring
verification error (HTTP 400) until indexing catches up.

### Branches, tags and aliases

```sh
lambdadb branches list --collection cli-demo-docs --json
lambdadb branches list --collection cli-demo-docs --all --size 100 --json
lambdadb branches create --collection cli-demo-docs --branch candidate --json
lambdadb branches create --collection cli-demo-docs --branch replay --source branch:main --as-of 2026-10-01T00:00:00Z --json
lambdadb branches describe --collection cli-demo-docs --branch candidate --json
lambdadb branches update --collection cli-demo-docs --branch candidate --index-config examples/index-config.json --json
lambdadb tags create --collection cli-demo-docs --tag release-one --source branch:candidate --json
lambdadb tags describe --collection cli-demo-docs --tag release-one --json
lambdadb branches rollback --collection cli-demo-docs --branch candidate --tag release-one --json
lambdadb branches create --collection cli-demo-docs --branch hotfix --source tag:release-one --json
lambdadb aliases create --collection cli-demo-docs --alias production --target tag:release-one --json
lambdadb aliases describe --collection cli-demo-docs --alias production --json
lambdadb aliases retarget --collection cli-demo-docs --alias production --target branch:main --json
lambdadb aliases delete --collection cli-demo-docs --alias production --json
lambdadb tags delete --collection cli-demo-docs --tag release-one --json
lambdadb branches delete --collection cli-demo-docs --branch candidate --json
```

Every collection has a `main` branch. `branches create` starts a writable
branch from a branch or a tag (`--source branch:NAME` or `tag:NAME`, default
`main`); aliases are rejected as sources before any request. The new branch
inherits the source's index schema and committed snapshot and, without
`--as-of`, the writes that were still pending on the source at creation:
ordinary reads see them after indexing, a `--consistent-read` at once. A
branch created from a tag has `parentBranch: null`. `tags create` pins the
state of a branch or tag (`--source branch:NAME` or `tag:NAME`, default
`main`), including, without `--as-of`, the writes the source held at creation;
a source with neither a snapshot nor pending writes is rejected by the server.
A tag can therefore exist before its first snapshot: its `snapshotId`,
`snapshotCommittedAt` and `dataUpdatedAt` are `null` and `numDocs` is `0` until
a build publishes the captured writes, which reads of the tag already include.
Human output shows such a tag as `not published`. `--as-of` takes Unix epoch
milliseconds or an ISO 8601 time and selects only the retained committed
snapshot at or before it, without pending writes; it applies to branch sources
only, and a tag source with `--as-of` is rejected before any request. Aliases are read
names for a branch or tag (`--target`), never write targets and never targets
of other aliases; `retarget` changes what every reader of the alias sees
immediately. Names use 3–52 letters, digits, underscores or hyphens.

`branches rollback --branch NAME --tag NAME` restores a branch to the data and
index schema of a tag in the same collection. The branch keeps its name and
identity; branch writes the tag does not hold are undone, and writes accepted
just before the rollback can still finish on the previous write stream. When
the tag has a published snapshot, the result carries the new `headSnapshot`;
when it has none yet, `headSnapshot` is `null`, the branch head is empty and
the branch inherits the writes the tag captured: ordinary reads and `docs list`
return no documents until a build publishes them, and `--consistent-read`
includes them at once. The result has `state: "rolledBack"` and `branchId`.
Rollback runs without confirmation and is never retried, because a repeat is
another rollback and can undo writes made in between; to keep a way back, tag
the branch first (`tags create --source branch:NAME`). After an unknown outcome
(exit 5), run `branches describe` before deciding to roll back again.

The three `list` commands page like `collections list`: one page of `--size`
entries (1–100, default 20) in name order, `nextPageToken` in the result when
more follow, `--page-token` for the next page, and `--all` to follow every
token and buffer the result. A script that needs every ref must pass `--all` or
follow the token. `describe` reads one branch (`--branch`), tag (`--tag`) or
alias (`--alias`); a name that is not that kind of ref is HTTP 404. Every ref
result carries `indexConfigs`; branches and tags also carry `numDocs` and
`dataUpdatedAt` (`null` for an empty branch or a tag before its first
snapshot). An alias shows the schema its
readers get from its target, and a dangling alias has `indexConfigs: null`.
Human output lists the counts and an index summary per ref, and `describe`
prints the index fields like `collections describe`.

A branch owns its index schema. `branches update --branch NAME --index-config
FILE` sends the branch's complete field-to-index map with new fields added,
under the same rules as a collection index update: existing fields cannot be
removed or redefined, except for their `description`. Only that branch
changes; updating `main` also changes the collection's `indexConfigs`, and
promoting a schema change to `main` is a manual second update. A tag or alias
name is rejected by the server (HTTP 400). The result returns the updated
branch with `state: "updated"`.

Deletes take effect without confirmation, like every non-`init` command. The
server refuses to delete `main` (HTTP 400) and refuses to delete a branch or
tag while an alias references it (HTTP 409): list aliases, then retarget or
delete them first. Mutations are never retried; an unverifiable outcome exits
with code 5 and `state: "unknown"`, so list the refs before retrying. Creation
and data-update times are printed as ISO 8601 because the SDK converts them to `Date`. See
[Branches, tags, and aliases](https://docs.lambdadb.ai/guides/data-versioning/branches-tags-aliases.md)
for the full semantics.

### Query and fetch at explicit refs

```sh
lambdadb query --collection cli-demo-docs --ref tag:release-one --file examples/query.json --json
lambdadb docs list --collection cli-demo-docs --ref branch:main --size 5 --json
lambdadb docs list --collection cli-demo-docs --ref tag:release-one --all --json
lambdadb docs list --collection cli-demo-docs --ref branch:main --file examples/list-filter.json --json
lambdadb docs list --collection cli-demo-docs --ref branch:main --file examples/list-sort.json --consistent-read --json
lambdadb docs fetch --collection cli-demo-docs --ref alias:production --ids doc-1 --json
lambdadb docs fetch --collection cli-demo-docs --ref branch:main --ids doc-1 --consistent-read --json
```

`docs list` pages through documents without ranking, in ascending document ID
order unless the file sets `sort`. One page is the default; `--size` accepts
1–100, pages can hold fewer documents than requested because the server bounds
payload size, and `nextPageToken` is an opaque position in the requested order,
not a snapshot pin. With a `substring` filter, a page can also hold fewer
documents, or none, while `nextPageToken` is present: the server ends the page
early when checking candidates reaches its budget. A short or empty page is
not the end of the list; continue until the token is absent, as `--all` and
the next-page line of human output do. A branch lists its published snapshot, and
`--consistent-read` adds its pending writes (a branch or an alias that targets
one; `tag:NAME` is rejected before any request). A tag, or an alias that targets
one, also lists the writes the tag captured. A read that includes pending writes
can return HTTP 429 when they are large.

An optional `--file` holds `filter` (the query DSL: `queryString`,
`substring` or a `bool` of them), `partitionFilter`,
`fields` and `sort`, an array of one to four objects that each map one field to
`"asc"` or `"desc"`, for example `{"sort":[{"category":"asc"}]}`
(`examples/list-sort.json`); ties are broken by ascending document ID. An empty
`sort` is rejected before any request (omit it, or set it to `null`, for the
default order); the server validates the fields. Paging, vectors, consistency
and the ref stay on flags, and a file or `--consistent-read` sends the extended
list request.

A page token is bound to the conditions of the page that returned it: the ref,
`--size`, the file's contents, `--consistent-read` and `--include-vectors`.
Continue with the same command plus `--page-token`, as the next-page line of
human output prints it; a changed condition returns HTTP 400, so start again
from the first page instead. `--all` follows tokens to the end within the total
timeout, repeating every condition, and buffers the result. Each page reads the
data currently visible to the ref, so use a tag created with `--as-of` for a
stable export: a branch can advance, an alias can be retargeted and a tag can
publish the writes it captured between pages. The returned `total` counts the
page, not the collection.

These examples require the named ref to exist. Query files use the SDK/API
request body, with optional `query`, `facets`, `size`, `sort`, `fields`,
`partitionFilter`, `consistentRead`, `includeVectors`, `rerank`,
`includeSubqueryScores` and Bayesian `candidateSize`. `--consistent-read` sets
`consistentRead: true` and is rejected when the file sets it to `false`; a consistent read needs `branch:NAME` or an
alias that targets a branch, and `tag:NAME` is rejected before any request.
The query DSL is forwarded
to the API, not reimplemented in the CLI. Unknown top-level fields are rejected.
Omit `query` for match-all. `size` accepts 1–1000, `null`, or omission; null is
normalized to SDK omission. `size: 0` is accepted only with at least one facet.
An optional file `ref` must match the mandatory `--ref`; conflicting selectors
are rejected. Fetch accepts up to 1000 IDs and reports `missingIds` without
turning a successful missing-document response into an error.

The SDK downloads large query/fetch responses from `docsUrl` automatically using
its separate unauthenticated transfer client. Results are buffered, not streamed
or truncated. The CLI omits the consumed signed URL. No ref is resolved to or
claimed to pin a snapshot by the CLI. Branches and aliases can move between calls.

### Keyword facets

After creating a new collection with `examples/index-config.json` and importing
`examples/documents.jsonl`, run:

```sh
# Match all documents and return only category counts (query is omitted).
lambdadb query --collection cli-demo-docs --ref branch:main --file examples/query-facets-only.json --json
# Return matching documents and category counts together.
lambdadb query --collection cli-demo-docs --ref branch:main --file examples/query-with-facets.json --json
```

Facet-only input: `{"size":0,"facets":{"category":{"size":10}}}`.
Up to five keyword fields can be requested, including keyword arrays and dotted
field paths. Each facet accepts only optional `size` (1–100); omission or `null`
uses the server default of 10. Counts are returned in
`data.facets.category.buckets`, for example
`[{"value":"database","count":2},{"value":"developer-tools","count":1}]`
for the facet-only sample after all three documents are indexed. `data.docs` is
empty for facet-only queries. Facets are retained when the SDK downloads documents
from `docsUrl` as well. Counts use JavaScript numbers and may lose precision above
`Number.MAX_SAFE_INTEGER`.

Facets require a supporting server and newly built keyword indexes. Existing
indexes, partial updates, segment merges and old Tags do not gain support from
this SDK update. If migration is needed, deliberately create a new Collection and
reinsert the source data; the CLI performs no automatic migration.

This source pins SDK 0.17.0. Existing CLI installations keep their packaged SDK
until a new CLI version is published and installed.

## Output, deadlines and exit codes

`--json` emits exactly one JSON object plus a newline on stdout for an executed
command, including failures. It contains `schemaVersion`, `command`, `ok`, optional
`target`, `data` and `error`. Target includes endpoint/project and, where relevant,
collection and explicit ref/branch. Errors use stable categories and safe hints.
API-specific response data may grow as the upstream API evolves. Help/version
remain plain text even with `--json`. Default output adds a readable summary and
pretty-printed data. Progress and diagnostics go only to stderr. No ANSI styling
is used. Only `init` prompts on a terminal; `init --non-interactive` and all
existing commands never prompt. `mcp` reserves stdout for MCP JSON-RPC and sends
startup failures to stderr rather than emitting the CLI JSON envelope.

Invalid command lines fail with `INPUT_ERROR` naming the missing required option,
the missing option argument, the invalid choice, or the unknown command or option
with a close-match suggestion. An unknown option written as `--flag=value` is
reported without its value. `lambdadb` alone prints help on stdout; a command
group such as `collections` without a subcommand prints its help on stderr and
exits 2. `error.hint` is empty when the message already states the next step,
such as a cancellation or a required login.

Credential redaction preserves fixed protocol field names and command, status,
ref-kind and error-code tokens, even when a credential coincides with one of
them. Values shorter than eight characters are not treated as credentials: no
issued key is that short, and redacting a placeholder such as `test` would
rewrite ordinary words. It redacts variable string values and arbitrary document, index-config
and tag-map keys. Returned data can therefore differ from the stored data when
it contains the selected credential; public protocol tokens remain unchanged.
If redacted map keys collide, unchanged keys keep their names and renamed keys
receive unique `#N` suffixes, skipping existing names. Every entry is retained,
with values still subject to credential redaction. Suffixes are local to each map.

| Exit | Meaning |
| --- | --- |
| `0` | Success, including empty search/fetch results and write acceptance |
| `2` | Invalid CLI input, file, request shape or configuration/missing credentials |
| `3` | Authentication/API/request failure, or import with no accepted/unknown batches |
| `4` | Incomplete import with some accepted records, no unknown outcomes |
| `5` | At least one write outcome is unknown; inspect before retrying |

For data API commands, the shared network deadline defaults to 30 seconds and
covers retries, all pages, batches and signed transfers. It accepts
1–3,600,000 milliseconds and starts
after import/query input preflight. SIGINT/SIGTERM abort active network work;
imports preserve acknowledged progress where the process can still report it.
File parsing and formatting are outside the network budget. Read calls use the
SDK backoff with a two-second retry budget; its sleep can add up to approximately
500 ms after cancellation. Writes and bulk steps disable automatic retries.

Account/project management and `usage` use the same timeout setting as a
**per HTTP request** limit, including the response body. Each sequential request
receives a new budget; browser approval and provisioning waits have separate
limits. See [management timeouts](account.md#limits-and-failures) for details.
