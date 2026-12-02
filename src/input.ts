import { open } from 'node:fs/promises';
import { TextDecoder } from 'node:util';
import type { AliasTarget, BranchSource, CreateCollectionInput, DeleteDocsInput, ListDocsInput, QueryCollectionInput, ReadRef, RefSource, UpdateBranchInput, UpdateCollectionInput } from '@functional-systems/lambdadb';
import { createCollectionRequestToJSON, deleteDocsRequestBodyToJSON, listDocsExtendedRequestBodyToJSON, queryCollectionRequestBodyToJSON, updateCollectionRequestBodyToJSON } from '@functional-systems/lambdadb/models/operations';
import { InputError } from './errors.js';
import { name } from './config.js';

export const MAX_INPUT_BYTES = 64 * 1024 * 1024;
export const MAX_INPUT_DOCUMENTS = 100_000;

export async function readText(path: string, limit = MAX_INPUT_BYTES): Promise<string> {
  let file;
  try { file = await open(path, 'r'); }
  catch { throw new InputError('Cannot open input file.'); }
  try {
    if (!(await file.stat()).isFile()) throw new InputError('Input must be a regular file.');
    // Read one immutable in-memory input snapshot; never submit a partially validated file.
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of file.createReadStream({ autoClose: false })) {
      size += chunk.length;
      if (size > limit) throw new InputError(`Input exceeds the ${limit}-byte local limit. Split the file first.`);
      chunks.push(chunk as Buffer);
    }
    return new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks));
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new InputError('Cannot read input as UTF-8.');
  } finally { await file.close(); }
}

export function object(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new InputError(`${label} must be a JSON object.`);
  return value as Record<string, unknown>;
}

export async function readJson(path: string): Promise<Record<string, unknown>> {
  const text = await readText(path, 4 * 1024 * 1024);
  let value: unknown;
  try { value = JSON.parse(text); } catch { throw new InputError('Input file contains invalid JSON.'); }
  return object(value, 'Input');
}

export function parseRef(value: string): ReadRef {
  const [kind, refName, extra] = value.split(':');
  if (!['branch', 'tag', 'alias'].includes(kind ?? '') || extra !== undefined) {
    throw new InputError('Ref must be branch:NAME, tag:NAME or alias:NAME.');
  }
  return { kind: kind as ReadRef['kind'], name: name(refName, 'Ref name') };
}

// Pending writes belong to a branch, read directly or through an alias that targets it; the server
// resolves the alias and rejects one that targets a tag. Tag reads already include the writes the
// tag captured and reject the flag, so a tag ref is rejected here.
export function checkConsistentRead(ref: ReadRef, consistentRead: boolean): void {
  if (consistentRead && ref.kind === 'tag') {
    throw new InputError('Consistent reads need branch:NAME or an alias that targets a branch; tag reads already include the writes the tag captured.');
  }
}

// Unix epoch milliseconds or an ISO 8601 time, forwarded as the API's millisecond cutoff.
// Date.parse normalizes impossible calendar values (February 30 becomes March 2) and
// accepts loose formats, so the ISO form is matched and its fields are checked instead.
const isoTime = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-](?:0\d|1[0-4]):[0-5]\d))?$/;
export function parseAsOf(value: string): number {
  const invalid = new InputError('--as-of must be Unix epoch milliseconds or an ISO 8601 time.');
  if (/^\d+$/.test(value)) {
    const milliseconds = Number(value);
    if (!Number.isSafeInteger(milliseconds) || milliseconds <= 0) throw invalid;
    return milliseconds;
  }
  const match = isoTime.exec(value);
  if (!match) throw invalid;
  const [year, month, day, hour = '0', minute = '0', second = '0', fraction = '0', zone = 'Z'] = match.slice(1);
  const fields: [number, number, number, number, number, number, number] = [Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second), Number(fraction.padEnd(3, '0'))];
  const local = new Date(Date.UTC(...fields));
  const roundTrip = [local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), local.getUTCHours(), local.getUTCMinutes(), local.getUTCSeconds(), local.getUTCMilliseconds()];
  if (roundTrip.some((field, index) => field !== fields[index])) throw invalid;
  // The pattern bounds the offset to ±14:59 with two-digit minutes below 60.
  const offsetMinutes = zone === 'Z' ? 0 : (zone.startsWith('-') ? -1 : 1) * (Number(zone.slice(1, 3)) * 60 + Number(zone.slice(4, 6)));
  const milliseconds = local.getTime() - offsetMinutes * 60_000;
  if (milliseconds <= 0) throw invalid;
  return milliseconds;
}

// A new branch or tag starts from a branch or a tag. Aliases are never sources; `created` names the ref being made.
export function parseSource(value: string | undefined, asOf: string | undefined, created: 'branch' | 'tag'): RefSource | undefined {
  const ref = value === undefined ? undefined : parseRef(value);
  if (ref?.kind === 'alias') throw new InputError(`Source must be branch:NAME or tag:NAME; aliases cannot be ${created} sources.`);
  if (asOf === undefined) return ref as RefSource | undefined;
  if (ref && ref.kind !== 'branch') throw new InputError('--as-of requires a branch source.');
  // Omitted source means main, so an as-of alone pins main's history.
  return { kind: 'branch', name: ref?.name ?? 'main', asOf: parseAsOf(asOf) } satisfies BranchSource;
}

export function parseTarget(value: string): AliasTarget {
  const ref = parseRef(value);
  if (ref.kind === 'alias') throw new InputError('Alias target must be branch:NAME or tag:NAME.');
  return ref;
}

export function queryInput(body: Record<string, unknown>, ref: ReadRef, consistentRead = false): QueryCollectionInput {
  if (body.ref !== undefined) {
    const supplied = object(body.ref, 'File ref');
    if (Object.keys(supplied).some(k => !['kind', 'name'].includes(k)) || supplied.kind !== ref.kind || supplied.name !== ref.name) {
      throw new InputError('File ref conflicts with --ref. Use the same explicit target in both.');
    }
  }
  if (consistentRead && body.consistentRead === false) throw new InputError('File consistentRead conflicts with --consistent-read. Remove one of them.');
  checkConsistentRead(ref, consistentRead || body.consistentRead === true);
  const input: Record<string, unknown> = { ...body, ref, ...(consistentRead ? { consistentRead: true } : {}) };
  // Public API accepts null size, while the SDK only accepts undefined/number.
  if (input.size === null) delete input.size;
  // The SDK requires integer sizes and facets for zero; bound non-reranked queries here.
  if (typeof input.size === 'number' && (input.size < 0 || input.size > 1000)) {
    throw new InputError('Query size must be from 0 to 1000; zero requires facets.');
  }
  try { queryCollectionRequestBodyToJSON(input as QueryCollectionInput); }
  catch { throw new InputError('Invalid query request. Check fields, types and rerank settings; size:0 requires facets and rerank requires a scoring query without sort.'); }
  return input as QueryCollectionInput;
}

// The list file carries only the selectors the flags cannot express; paging, vectors and consistency stay on flags.
export type ListSelectors = Pick<ListDocsInput, 'filter' | 'partitionFilter' | 'fields' | 'sort'>;
export function listSelectors(body: Record<string, unknown>): ListSelectors {
  const unknown = Object.keys(body).filter(key => !['filter', 'partitionFilter', 'fields', 'sort'].includes(key));
  if (unknown.length) throw new InputError(`List file accepts only filter, partitionFilter, fields and sort; use --size, --page-token, --include-vectors, --consistent-read and --ref for the rest. Unknown: ${unknown.join(', ')}.`);
  // The server rejects an empty sort with HTTP 400; the default order is requested by omitting it.
  if (Array.isArray(body.sort) && body.sort.length === 0) throw new InputError('List sort must not be empty. Omit sort, or set it to null, for ascending document ID order.');
  try { listDocsExtendedRequestBodyToJSON(body as ListSelectors); }
  catch { throw new InputError('Invalid list request. filter takes the query DSL (queryString, substring or bool), partitionFilter a partition selection, fields an include/exclude selector and sort an array of {"FIELD": "asc" or "desc"} objects.'); }
  return body as ListSelectors;
}

// Partial updates address existing documents, so every row needs its id.
export function requireIds(rows: DocumentRow[]): DocumentRow[] {
  const missing = rows.find(row => typeof row.doc.id !== 'string');
  if (missing) throw new InputError(`JSONL line ${missing.line} has no id; updates address existing documents by a nonempty string id.`);
  return rows;
}

// Exactly one of ids or filter selects the documents; partitionFilter only narrows that selector.
export function deleteInput(ids: string[] | undefined, body: Record<string, unknown> | undefined, branch: string): DeleteDocsInput {
  const selectors = 'Delete requires exactly one selector: --ids, or a --file with ids or filter and an optional partitionFilter.';
  if ((ids === undefined) === (body === undefined)) throw new InputError(selectors);
  if (ids && ids.some(id => !id)) throw new InputError('Delete IDs must be nonempty strings.');
  const input: Record<string, unknown> = ids ? { ids, branch } : { ...body, branch };
  if (body) {
    const unknown = Object.keys(body).filter(key => !['ids', 'filter', 'partitionFilter', 'branch'].includes(key));
    if (unknown.length) throw new InputError(`Delete file accepts ids or filter, partitionFilter and branch. Unknown: ${unknown.join(', ')}.`);
    if (body.branch !== undefined && body.branch !== branch) throw new InputError('File branch conflicts with --branch. Use the same explicit branch in both.');
    if ((body.ids === undefined) === (body.filter === undefined)) throw new InputError(selectors);
  }
  const invalid = new InputError('Invalid delete request. ids must be a nonempty string array and filter must use the query DSL (queryString, substring or bool).');
  // The SDK schema accepts an empty id list, which would be a selector that selects nothing.
  if (input.ids !== undefined && (!Array.isArray(input.ids) || input.ids.length === 0 || input.ids.some(id => typeof id !== 'string' || !id))) throw invalid;
  try { deleteDocsRequestBodyToJSON(input as DeleteDocsInput); }
  catch { throw invalid; }
  return input as DeleteDocsInput;
}

const invalidIndexConfig = 'Invalid index configuration. Provide a nonempty field-to-index map matching the SDK contract: vector dimensions 64–4096, similarity cosine or euclidean, exactly one embedding sourceField or sources, and field descriptions of at most 255 characters.';
const invalidMetadata = 'Invalid collection settings. description takes at most 255 characters; up to five tags with keys of 1–63 letters, digits, dots, underscores or hyphens and nonblank values of at most 127 characters without ":", "#" or ","; snapshot retention is 1–31 days; partitionConfig needs fieldName, dataType keyword and numPartitions.';

// Repeated --tag KEY=VALUE flags become the metadata tag map; the server validates key and value rules.
export function parseTags(values: string[] | undefined): Record<string, string> | undefined {
  if (!values) return undefined;
  // A prototype-free map keeps keys such as constructor or __proto__ ordinary data.
  const tags: Record<string, string> = Object.create(null);
  for (const value of values) {
    const separator = value.indexOf('=');
    if (separator <= 0) throw new InputError('Each --tag must be KEY=VALUE.');
    const key = value.slice(0, separator);
    // The SDK's schema parser rebuilds records on plain objects, where this key would set the prototype and vanish.
    if (key === '__proto__') throw new InputError('Tag key "__proto__" is not supported.');
    if (Object.hasOwn(tags, key)) throw new InputError(`Tag key ${JSON.stringify(key)} is repeated.`);
    tags[key] = value.slice(separator + 1);
  }
  return tags;
}

export type CollectionSettings = { description?: string; tags?: Record<string, string>; snapshotRetentionInDays?: number };

export function createInput(collectionName: string, indexConfigs: Record<string, unknown>, settings: CollectionSettings & { partitionConfig?: Record<string, unknown> } = {}): CreateCollectionInput {
  // Validate the index map alone first so its message stays specific.
  try { createCollectionRequestToJSON({ collectionName, indexConfigs } as CreateCollectionInput); }
  catch { throw new InputError(invalidIndexConfig); }
  const input = { collectionName, indexConfigs, ...defined(settings) } as CreateCollectionInput;
  try { createCollectionRequestToJSON(input); }
  catch { throw new InputError(invalidMetadata); }
  return input;
}

export function updateInput(indexConfigs: Record<string, unknown> | undefined, settings: CollectionSettings = {}): UpdateCollectionInput {
  if (indexConfigs !== undefined) {
    try { updateCollectionRequestBodyToJSON({ indexConfigs } as UpdateCollectionInput); }
    catch { throw new InputError(invalidIndexConfig); }
  }
  const input = { ...(indexConfigs === undefined ? {} : { indexConfigs }), ...defined(settings) };
  if (Object.keys(input).length === 0) throw new InputError('Update needs at least one change: --index-config, --description, --tag, --clear-tags or --snapshot-retention-days.');
  try { updateCollectionRequestBodyToJSON(input as UpdateCollectionInput); }
  catch { throw new InputError(invalidMetadata); }
  return input as UpdateCollectionInput;
}

// A branch owns its index schema only; the map is checked like the collection update's so the message stays the same.
export function branchUpdateInput(indexConfigs: Record<string, unknown>): UpdateBranchInput {
  try { updateCollectionRequestBodyToJSON({ indexConfigs } as UpdateCollectionInput); }
  catch { throw new InputError(invalidIndexConfig); }
  return { indexConfigs } as UpdateBranchInput;
}

function defined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}

export type DocumentRow = { line: number; doc: Record<string, unknown>; bytes: number };

export async function readJsonl(path: string): Promise<DocumentRow[]> {
  const text = await readText(path);
  const rows: DocumentRow[] = [];
  // Do not allocate an array entry for every physical line (including blank ones).
  let offset = 0;
  let lineNumber = 0;
  while (offset < text.length) {
    const newline = text.indexOf('\n', offset);
    const end = newline === -1 ? text.length : newline;
    const line = text.slice(offset, end);
    offset = end + 1;
    lineNumber++;
    if (!line.trim()) continue;
    if (rows.length >= MAX_INPUT_DOCUMENTS) {
      throw new InputError(`JSONL exceeds the ${MAX_INPUT_DOCUMENTS}-document local limit at line ${lineNumber}. Split the file first.`);
    }
    let doc: Record<string, unknown>;
    try { doc = object(JSON.parse(line), 'Document'); }
    catch { throw new InputError(`JSONL line ${lineNumber} must be a JSON object.`); }
    if ('id' in doc && (typeof doc.id !== 'string' || doc.id.length === 0)) {
      throw new InputError(`JSONL line ${lineNumber} has an invalid id; use a nonempty string or omit it.`);
    }
    rows.push({ line: lineNumber, doc, bytes: Buffer.byteLength(JSON.stringify(doc)) });
  }
  if (rows.length === 0) throw new InputError('JSONL input contains no documents.');
  return rows;
}
