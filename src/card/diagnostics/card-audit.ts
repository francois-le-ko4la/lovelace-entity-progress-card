// EPB.doctor.audit(): every card, on every dashboard, carrying an option it
// shouldn't need - read from Home Assistant's own configs, unopened views too.

import { is } from '../../utils/common-checks.js';
import { HA_CONTEXT, SEV } from '../../utils/parameters.js';
import { currentHass, type HomeAssistant } from '../../utils/hass-provider.js';
import type { LovelaceConfig } from '../../utils/types.js';
import { deprecatedOptionsOf } from '../config/config-helpers.js';
import type { DeprecationScope } from '../config/deprecations.js';
import { OPTIONS_WITHOUT_EFFECT, droppedBarEffects } from '../config/schema.js';
import { errorNote } from './error-notes.js';

type Node = Record<string, unknown>;
type Finding = { where: string; notes: string[] };
type Dashboard = { title: string; urlPath: string | null };
// rows, rowEffects: each Multi row's options without effect and dropped
// bar_effect values, by row index.
// unknown: dotted paths of keys the card's schema does not have. invalid: what
// the schema refuses, at the deepest key the YAML holds. jinja: templates in
// options the card type never renders.
type Invalid = { path: string; note: string; isError: boolean };
type Cleanup = {
  deprecated: string[];
  inert: string[];
  effects: string[];
  rows: string[][];
  rowEffects: string[][];
  unknown: string[];
  invalid: Invalid[];
  jinja: string[];
  newLook: boolean;
};
type ParseError = { path: unknown; errorCode: string | null; severity: string | null };
type CardSchema = { unknownKeys: (data: Node) => string[]; parse: (data: Node) => { errors: ParseError[] } };
type HelperClass = {
  new (): { _yamlSchema: CardSchema | null };
  _deprecationScope: DeprecationScope;
  _rowSchema?: CardSchema;
  _customizeConfig: (config: LovelaceConfig) => LovelaceConfig;
  _applyDefaults: (config: LovelaceConfig) => LovelaceConfig;
};

const OURS = 'custom:entity-progress-';
const MULTI = 'custom:entity-progress-multi-';
const SEPARATOR = ' › ';
// Home Assistant's own card keys, card-mod's and UIX's.
const HOST_KEYS = new Set([
  'type',
  'grid_options',
  'layout_options',
  'view_layout',
  'visibility',
  'disabled',
  'card_mod',
  'uix',
]);
const NEW_LOOK_NOTE = 'rows show icon, name and value since 1.6.3 - hide: [icon, name, secondary_info] keeps bare bars';

const inertOptionsOf = (config: Node): string[] =>
  OPTIONS_WITHOUT_EFFECT.filter(({ key, hasEffect }) => !is.nullish(config[key]) && !hasEffect(config)).map(
    ({ key }) => key,
  );

const rowsOf = (multi: Node): Node[] =>
  (is.array(multi.entities) ? multi.entities : []).map((row) => (is.plainObject(row) ? row : { entity: row }));

type ElementClass = { configHelper?: HelperClass; new (): { _getJinjaHandlers?: () => Record<string, unknown> } };

const elementOfType = (type: unknown): ElementClass | undefined =>
  is.string(type)
    ? (globalThis.customElements?.get(type.replace(/^custom:/, '')) as ElementClass | undefined)
    : undefined;

// A type registered by another bundle (an older release) has no helper: every
// deprecation applies and no key is called unknown.
const helperOfType = (type: unknown): HelperClass | undefined => elementOfType(type)?.configHelper;

// The options a card type renders as Jinja are its own handlers' keys, the list
// its subscriptions read; one throwaway element per type.
const jinjaKeysByType = new Map<string, string[] | null>();
const jinjaKeysOf = (type: unknown): string[] | null => {
  if (!is.string(type) || !elementOfType(type)?.configHelper) return null;
  if (!jinjaKeysByType.has(type)) {
    let keys: string[] | null;
    try {
      const Element = elementOfType(type) as ElementClass;
      const handlers = new Element()._getJinjaHandlers?.();
      keys = handlers ? Object.keys(handlers) : null;
    } catch {
      keys = null;
    }
    jinjaKeysByType.set(type, keys);
  }
  return jinjaKeysByType.get(type) ?? null;
};

const stringLeavesOf = (node: unknown, path: string[]): [string[], string][] => {
  if (is.string(node)) return [[path, node]];
  if (!is.plainObject(node) && !is.array(node)) return [];
  return Object.entries(node).flatMap(([key, value]) => stringLeavesOf(value, [...path, key]));
};

// A key covers its own { jinja } map below it, and status_label.jinja the bare
// status_label string above it.
const jinjaOf = (card: Node, deprecated: string[]): string[] => {
  const keys = jinjaKeysOf(card.type);
  if (!keys) return [];
  const isRendered = (path: string) =>
    keys.some((key) => path === key || path.startsWith(`${key}.`) || key.startsWith(`${path}.`));
  return stringLeavesOf(card, [])
    .filter(([[head = ''], value]) => !HOST_KEYS.has(head) && !deprecated.includes(head) && is.jinja(value))
    .map(([path]) => path.join('.'))
    .filter((path) => !isRendered(path));
};

// The longest leading part of a path the YAML holds: a migrated shape (a
// max_value string turned object) has keys the user never wrote.
const presentPathOf = (card: Node, segments: string[]): string[] => {
  let level: unknown = card;
  let depth = 0;
  for (const segment of segments) {
    if (!is.plainObject(level) && !is.array(level)) break;
    const next: unknown = (level as Record<string, unknown>)[segment];
    if (next === undefined) break;
    level = next;
    depth += 1;
  }
  return segments.slice(0, depth);
};

const describeErrors = (card: Node, errors: ParseError[], prefix: string[]): Invalid[] =>
  errors.map(({ path, errorCode, severity }) => {
    const segments = [...prefix, ...(is.array(path) ? path.map(String) : [])];
    const present = presentPathOf(card, segments);
    const isError = severity !== SEV.warning;
    const unwritten = present.length === segments.length ? null : segments.join('.');
    return { path: present.join('.'), note: errorNote({ code: errorCode, isError, unwritten }), isError };
  });

// The card's own pipeline minus its console notices: migrations, defaults,
// then every error the schema finds. A Multi leaves its rows' values to each
// row's own schema, as its row cards do.
const invalidOf = (card: Node, migrated: LovelaceConfig, helper: HelperClass, schema: CardSchema): Invalid[] => {
  const rowSchema = helper._rowSchema;
  const rows = rowSchema && is.array(migrated.entities) ? migrated.entities : [];
  return [
    ...describeErrors(card, schema.parse(helper._applyDefaults(migrated)).errors, []),
    ...rows.flatMap((row, index) =>
      rowSchema && is.plainObject(row)
        ? describeErrors(card, rowSchema.parse(row).errors, ['entities', `${index}`])
        : [],
    ),
  ];
};

// Walked on the migrated config, so an old shape the card still converts is
// not called unknown; only keys the user wrote are reported. A deprecated key
// is skipped itself, not what sits under it.
const unknownOf = (card: Node, migrated: Node, helper: HelperClass, schema: CardSchema, deprecated: string[]) => {
  const isTheirs = (path: string) => {
    const segments = path.split('.');
    const [head = ''] = segments;
    const isWritten = presentPathOf(card, segments).length === segments.length;
    return isWritten && !HOST_KEYS.has(head) && !(segments.length === 1 && deprecated.includes(head));
  };
  const rowSchema = helper._rowSchema;
  const rows = rowSchema && is.array(migrated.entities) ? migrated.entities : [];
  return [
    ...schema.unknownKeys(migrated),
    ...rows.flatMap((row, index) =>
      rowSchema && is.plainObject(row) ? rowSchema.unknownKeys(row).map((key) => `entities.${index}.${key}`) : [],
    ),
  ].filter(isTheirs);
};

const cleanupOf = (card: Node): Cleanup => {
  const isMulti = is.string(card.type) && card.type.startsWith(MULTI);
  const rows = isMulti ? rowsOf(card) : [];
  const helper = helperOfType(card.type);
  const schema = helper ? new helper()._yamlSchema : null;
  const deprecated = deprecatedOptionsOf(card as LovelaceConfig, helper?._deprecationScope ?? 'multi');
  const migrated = helper && schema ? helper._customizeConfig(card as LovelaceConfig) : null;
  return {
    deprecated,
    // A Multi's shared level is a partial config: each row is judged whole.
    inert: isMulti ? [] : inertOptionsOf(card),
    effects: isMulti ? [] : droppedBarEffects(card),
    rows: rows.map((row) => inertOptionsOf({ ...card, ...row })),
    rowEffects: rows.map((row) => droppedBarEffects({ ...card, ...row })),
    unknown: helper && schema && migrated ? unknownOf(card, migrated, helper, schema, deprecated) : [],
    invalid: helper && schema && migrated ? invalidOf(card, migrated, helper, schema) : [],
    jinja: jinjaOf(card, deprecated),
    newLook: isMulti && [card, ...rows].every((level) => level.hide === undefined && level.show_value === undefined),
  };
};

const JINJA_NOTE = 'jinja not rendered here';

const notesOf = ({
  deprecated,
  inert,
  effects,
  rows,
  rowEffects,
  unknown,
  invalid,
  jinja,
  newLook,
}: Cleanup): string[] => [
  ...invalid.map(({ path, note }) => (path ? `${path}: ${note}` : note)),
  ...(deprecated.length > 0 ? [`deprecated: ${deprecated.join(', ')}`] : []),
  ...(unknown.length > 0 ? [`unknown option: ${unknown.join(', ')}`] : []),
  ...(jinja.length > 0 ? [`${JINJA_NOTE}: ${jinja.join(', ')}`] : []),
  ...(inert.length > 0 ? [`no effect: ${inert.join(', ')}`] : []),
  ...(effects.length > 0 ? [`bar_effect dropped: ${effects.join(', ')}`] : []),
  ...rows.flatMap((keys, index) => (keys.length > 0 ? [`row ${index + 1}, no effect: ${keys.join(', ')}`] : [])),
  ...rowEffects.flatMap((labels, index) =>
    labels.length > 0 ? [`row ${index + 1}, bar_effect dropped: ${labels.join(', ')}`] : [],
  ),
  ...(newLook ? [NEW_LOOK_NOTE] : []),
];

const isSetOn = (level: unknown, key: string): boolean => is.plainObject(level) && level[key] !== undefined;

type AddNote = (path: string, note: string) => void;

// Where a row sets this (dotted) key itself; a bare string row is its entity.
const rowPathOf = (row: unknown, key: string): string[] | null => {
  if (is.string(row)) return key === 'entity' ? [] : null;
  const segments = key.split('.');
  const [head = ''] = segments;
  return isSetOn(row, head) ? segments : null;
};

// One finding per row, at the row's own key when it sets one; the rows that
// inherit it share one note at the shared key, numbered unless it is all of
// them.
const addRowNotes = (entities: unknown[], findings: { key: string; note: string }[][], add: AddNote) => {
  const inherited = new Map<string, { key: string; note: string; rows: number[] }>();
  findings.forEach((found, index) => {
    for (const { key, note } of found) {
      const ownPath = rowPathOf(entities[index], key);
      if (ownPath !== null) {
        add(['entities', `${index}`, ...ownPath].join('.'), note);
        continue;
      }
      const id = `${key} ${note}`;
      const shared = inherited.get(id) ?? { key, note, rows: [] };
      shared.rows.push(index + 1);
      inherited.set(id, shared);
    }
  });
  for (const { key, note, rows } of inherited.values())
    add(key, rows.length === findings.length ? note : `${note} on row ${rows.join(', ')}`);
};

// Each note at the key it is about, as a dotted path into the card's YAML: a
// row's own key when the row sets it, the shared one otherwise; '' is the card.
const notesByPath = (card: Node): Map<string, string[]> => {
  const { deprecated, inert, effects, rows, rowEffects, unknown, invalid, jinja, newLook } = cleanupOf(card);
  const notes = new Map<string, string[]>();
  const add: AddNote = (path, note) => notes.set(path, [...(notes.get(path) ?? []), note]);
  const entities = is.array(card.entities) ? card.entities : [];
  for (const key of deprecated) {
    const rowPaths = entities.flatMap((row, index) => (isSetOn(row, key) ? [`entities.${index}.${key}`] : []));
    const paths = isSetOn(card, key) ? [key, ...rowPaths] : rowPaths;
    if (paths.length === 0) add('', `deprecated: ${key}`);
    for (const path of paths) add(path, 'deprecated');
  }
  for (const { path, note } of invalid) add(path, note);
  for (const path of unknown) add(path, 'unknown option');
  for (const path of jinja) add(path, JINJA_NOTE);
  for (const key of inert) add(key, 'no effect');
  if (effects.length > 0) add('bar_effect', `dropped: ${effects.join(', ')}`);
  const rowFindings = rows.map((keys, index) => {
    const dropped = rowEffects[index] ?? [];
    return [
      ...keys.map((key) => ({ key, note: 'no effect' })),
      ...(dropped.length > 0 ? [{ key: 'bar_effect', note: `dropped: ${dropped.join(', ')}` }] : []),
    ];
  });
  addRowNotes(entities, rowFindings, add);
  if (newLook) add('', NEW_LOOK_NOTE);
  return notes;
};

// A Multi has no entity of its own: its first row, and how many follow.
const labelOf = (card: Node): string => {
  if (is.string(card.entity)) return ` (${card.entity})`;
  const rows = rowsOf(card);
  const first = rows[0]?.entity;
  if (!is.string(first)) return '';
  return rows.length > 1 ? ` (${first} +${rows.length - 1})` : ` (${first})`;
};

const walk = (node: unknown, where: string, findings: Finding[]) => {
  if (is.array(node)) {
    for (const item of node) walk(item, where, findings);
    return;
  }
  if (!is.plainObject(node)) return;
  const type = node.type;
  if (is.string(type) && type.startsWith(OURS)) {
    const notes = notesOf(cleanupOf(node));
    if (notes.length > 0)
      findings.push({ where: `${where}${SEPARATOR}${type.replace('custom:', '')}${labelOf(node)}`, notes });
    return;
  }
  for (const value of Object.values(node)) walk(value, where, findings);
};

// One dashboard's config: stacks, sections, badges and tile features alike.
const auditDashboard = (config: unknown, dashboard: string): Finding[] => {
  const findings: Finding[] = [];
  const views = is.plainObject(config) && is.array(config.views) ? config.views : [];
  views.forEach((view, index) => {
    const named = is.plainObject(view) ? [view.title, view.path].find((name) => is.nonEmptyString(name)) : undefined;
    walk(view, `${dashboard}${SEPARATOR}${String(named ?? `view ${index + 1}`)}`, findings);
  });
  return findings;
};

// The default dashboard comes last: when HA lists it too, its own title wins.
// A user refused the list still gets the dashboard on screen.
const dashboardsToRead = async (send: (msg: Node) => Promise<unknown>): Promise<Dashboard[]> => {
  try {
    const listed = (await send({ type: HA_CONTEXT.ws.lovelaceDashboards })) as { title?: string; url_path: string }[];
    return [
      ...listed.map((entry) => ({ title: entry.title ?? entry.url_path, urlPath: entry.url_path })),
      { title: 'Overview', urlPath: null },
    ];
  } catch {
    const [, current = ''] = window.location.pathname.split('/');
    return [{ title: current, urlPath: current === 'lovelace' ? null : current }];
  }
};

const readFindings = async (connection: HomeAssistant['connection']): Promise<Finding[]> => {
  const send = (msg: Node) => connection.sendMessagePromise(msg);
  const dashboards = await dashboardsToRead(send);
  const configs = await Promise.all(
    dashboards.map(({ urlPath }) => send({ type: HA_CONTEXT.ws.lovelaceConfig, url_path: urlPath }).catch(() => null)),
  );
  const seen = new Set<string>();
  return dashboards.flatMap(({ title }, index) => {
    const key = JSON.stringify(configs[index]);
    // An auto-generated dashboard has no config; one read twice counts once.
    if (configs[index] === null || seen.has(key)) return [];
    seen.add(key);
    return auditDashboard(configs[index], title);
  });
};

const summarize = (findings: Finding[]): string[] => [
  ...findings.map(({ where, notes }) => `${where}\n    ${notes.join('\n    ')}`),
  findings.length > 0
    ? `${findings.length} card(s) to review — the Migrate / Clean up config button, in each card's editor, rewrites or removes what it can.`
    : 'Nothing to review.',
];

const audit = async (): Promise<string> => {
  const connection = currentHass()?.connection;
  const lines = connection
    ? summarize(await readFindings(connection))
    : ['No Home Assistant connection yet - open a dashboard first.'];
  const report = ['=== Entity Progress Card — audit ===', ...lines].join('\n');
  console.info(report);
  return report;
};

export { auditDashboard, audit, notesByPath, cleanupOf, notesOf, addRowNotes, helperOfType, presentPathOf, rowsOf };
export type { AddNote };
