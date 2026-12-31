// EPB.doctor.cards(), .inspect(), .jinja(), .history() and .copy(): the cards
// of ours on this page, through every shadow root, and what one of them made
// of its config.

import { META, suffixedName } from '../../utils/parameters.js';
import { is, textOf } from '../../utils/common-checks.js';
import { environmentReport } from '../../utils/diagnostic.js';
import type { LovelaceConfig } from '../../utils/types.js';
import { SETTLED_KEYS } from '../config/schema.js';
import { cleanupOf, notesByPath, notesOf } from './card-audit.js';
import { addKeyErrors, type JinjaFailure } from './key-errors.js';
import { toYaml } from './yaml-writer.js';
import type { HistoryPoint } from '../history/sample-ring.js';

type Node = Record<string, unknown>;
// Read loosely: a template view has no percent, an unrendered card no view.
type InspectedView = {
  config?: Node;
  name?: string | null;
  percent?: number;
  msg?: { content: string; sev: string } | null;
  hasValidatedConfig?: boolean;
  status?: {
    isNotFound: boolean;
    isUnavailable: boolean;
    isUnknown: boolean;
    fault: { role: string; jinja?: string } | null;
  };
  drawnFrom?: { value: number; min: number; max: number };
  jinjaState?: { failure: (key: string) => string | null };
  _currentValue?: { reading?: unknown; state?: unknown };
  peak?: { samples: HistoryPoint[] };
  trend?: { samples: HistoryPoint[] };
};
type InspectedCard = HTMLElement & {
  _givenConfig?: Node | null;
  _cardView?: InspectedView;
  _jinjaSubscriptions?: { diagnose: () => Node[] };
};

const OUR_TAGS = new Set(Object.values(META.types).map(({ typeName }) => suffixedName(typeName)));

const isOurs = (node: unknown): node is HTMLElement => node instanceof HTMLElement && OUR_TAGS.has(node.localName);

// Home Assistant nests a card a dozen shadow roots deep; a Multi's rows are
// cards of ours inside its own.
const collect = (root: Document | ShadowRoot, found: HTMLElement[]): HTMLElement[] => {
  for (const element of root.querySelectorAll('*')) {
    if (isOurs(element)) found.push(element);
    if (element.shadowRoot) collect(element.shadowRoot, found);
  }
  return found;
};

const viewOf = (card: HTMLElement): InspectedView =>
  (card as HTMLElement & { _cardView?: InspectedView })._cardView ?? {};

// An unrendered card's getter may throw: the doctor reports, never breaks.
const safely = <T>(read: () => T): T | string => {
  try {
    return read();
  } catch (error) {
    return `(${(error as Error).message})`;
  }
};

// The card a selected element belongs to, climbing out of shadow roots.
const hostCardOf = (node: unknown): HTMLElement | null => {
  let current: unknown = node;
  while (current) {
    if (isOurs(current)) return current;
    current = current instanceof ShadowRoot ? current.host : (current as { parentNode?: unknown }).parentNode;
  }
  return null;
};

const outerCardOf = (card: HTMLElement): string => {
  const root = card.getRootNode();
  return root instanceof ShadowRoot && isOurs(root.host) ? root.host.localName : '';
};

// Worst first: a card has one config state, its details list every finding.
type Cleanup = ReturnType<typeof cleanupOf> | null;

const cleanupOfCard = (card: HTMLElement): Cleanup => {
  const given = (card as InspectedCard)._givenConfig;
  return given ? cleanupOf(given) : null;
};

const configStateOf = (view: InspectedView, cleanup: Cleanup): string => {
  if (view.hasValidatedConfig === false || cleanup?.invalid.some(({ isError }) => isError)) return '❌ invalid';
  if (cleanup?.deprecated.length) return '⚠️ deprecated';
  const leftovers = cleanup
    ? [cleanup.inert, cleanup.effects, cleanup.unknown, cleanup.jinja, ...cleanup.rows, ...cleanup.rowEffects]
    : [];
  if (leftovers.some((keys) => keys.length > 0)) return '🧹 no effect';
  if (cleanup?.newLook) return '🎨 new look';
  return '✅ ok';
};

const entityStateOf = (view: InspectedView): string => {
  if (!is.string(view.config?.entity)) return '';
  const fault = view.status?.fault;
  const blamed =
    fault && fault.role !== 'entity' ? ` (${fault.role}${fault.jinja === undefined ? '' : ', Jinja'})` : '';
  if (view.status?.isNotFound) return `🚫 not found${blamed}`;
  if (view.status?.isUnavailable) return `⏳ unavailable${blamed}`;
  if (view.status?.isUnknown) return `❓ unknown${blamed}`;
  return '✅ ok';
};

const detailsOf = (view: InspectedView, cleanup: Cleanup): string => {
  const message = view.msg?.content;
  return [...(message ? [message] : []), ...(cleanup ? notesOf(cleanup) : [])].join('; ');
};

const oneDecimal = (percent: number): number => Math.round(percent * 10) / 10;

// Empty when there is nothing to compute: no percent (template view), an
// entity without a state or a degenerate range.
const drawnOf = (view: InspectedView): string => {
  const drawn = view.drawnFrom;
  if (view.status?.fault) return '';
  if (!drawn || !is.number(view.percent) || drawn.min === drawn.max) return '';
  return `min ${drawn.min} · max ${drawn.max} · value ${drawn.value} · ${oneDecimal(view.percent)}%`;
};

// The live card the editor's report reads: the preview of the dialog the editor
// sits in. None when there is no such dialog.
const previewCardOf = (editor: HTMLElement): InspectedCard | null => {
  let root = editor.getRootNode();
  while (root instanceof ShadowRoot && root.host.localName !== 'hui-dialog-edit-card') root = root.host.getRootNode();
  return root instanceof ShadowRoot ? (collect(root, [])[0] ?? null) : null;
};

// A Multi renders no template itself, and has no view to read them from.
const diagnosedJinja = (card: InspectedCard): Node[] =>
  card._cardView ? (card._jinjaSubscriptions?.diagnose() ?? []) : [];

// Known once rendered only: refused by Home Assistant, or no number where the
// option needs one.
const jinjaFailuresOf = (card: InspectedCard): JinjaFailure[] =>
  diagnosedJinja(card).flatMap(({ field, error, result }) => {
    const key = String(field);
    if (error) return [{ field: key, message: textOf(error) }];
    const isNotNumber = viewOf(card).jinjaState?.failure(key) === '';
    return isNotNumber ? [{ field: key, message: `not a number (${textOf(result) || 'empty'})` }] : [];
  });

const rowOf = (card: HTMLElement) => {
  const view = viewOf(card);
  const cleanup = cleanupOfCard(card);
  const config = view.config ?? {};
  return {
    type: card.localName,
    entity: is.string(config.entity) ? config.entity : '',
    name: safely(() => view.name ?? ''),
    value: safely(() => view._currentValue?.reading ?? ''),
    percent: safely(() => (is.number(view.percent) ? oneDecimal(view.percent) : '')),
    drawn: safely(() => drawnOf(view)),
    config: safely(() => configStateOf(view, cleanup)),
    'entity state': safely(() => entityStateOf(view)),
    details: safely(() => detailsOf(view, cleanup)),
    inside: outerCardOf(card),
  };
};

const cards = (): HTMLElement[] => {
  const found = collect(document, []);
  // eslint-disable-next-line no-console -- a console command's own table
  console.table(found.map(rowOf));
  return found;
};

const FENCE = '```';

// The editor's one button names what its click does: migrate, clean up or both.
const CLEANUP_BUTTON_LABELS = {
  migrate_config: 'Migrate config',
  clean_up_config: 'Clean up config',
  migrate_clean_up_config: 'Migrate and clean up config',
} as const;
type CleanupButtonKey = keyof typeof CLEANUP_BUTTON_LABELS;

const cleanupButtonKey = (toMigrate: boolean, toClean: boolean): CleanupButtonKey | null => {
  if (toMigrate) return toClean ? 'migrate_clean_up_config' : 'migrate_config';
  return toClean ? 'clean_up_config' : null;
};

// Ready to paste into a GitHub issue: the environment dump() prints, then the
// card's YAML with its deprecated options and options without effect marked.
const issueReportFor = (config: LovelaceConfig, card: InspectedCard | null = null): string => {
  const { deprecated, inert, effects, rows, rowEffects } = cleanupOf(config);
  const toMigrate = deprecated.length > 0;
  const toClean = inert.length > 0 || effects.length > 0;
  // A Multi's own button never cleans its rows: each row's editor does.
  const rowsToClean = rows.flatMap((keys, index) =>
    keys.length > 0 || is.nonEmptyArray(rowEffects[index]) ? [index + 1] : [],
  );
  const key = cleanupButtonKey(toMigrate, toClean);
  const buttons = [
    ...(key ? [CLEANUP_BUTTON_LABELS[key]] : []),
    ...(rowsToClean.length > 0 ? [`${CLEANUP_BUTTON_LABELS.clean_up_config} (row ${rowsToClean.join(', ')})`] : []),
  ];
  const notes = notesByPath(config);
  addKeyErrors(config, card ? jinjaFailuresOf(card) : [], (path, note) =>
    notes.set(path, [...(notes.get(path) ?? []), note]),
  );
  const drawn = card ? safely(() => drawnOf(viewOf(card))) : '';
  return [
    `${FENCE}text`,
    environmentReport([
      `migrate config : ${toMigrate ? 'yes' : 'no'}`,
      `cleanup config : ${toClean || rowsToClean.length > 0 ? 'yes' : 'no'}`,
      ...(buttons.length > 0 ? [`editor button  : ${buttons.join(', ')}`] : []),
    ]),
    FENCE,
    '',
    `${FENCE}yaml`,
    toYaml(config, notes),
    ...(drawn ? [`# drawn from: ${drawn}`] : []),
    FENCE,
    '',
  ].join('\n');
};

const cardAt = (target: unknown): InspectedCard | null => {
  const card = is.number(target) ? (collect(document, [])[target] ?? null) : hostCardOf(target);
  if (!card) console.warn('No card of ours there - doctor.cards() lists them, by number.');
  return card;
};

const jinja = (target: unknown): Node[] | null => {
  const card = cardAt(target);
  if (!card) return null;
  const rows = diagnosedJinja(card);
  // eslint-disable-next-line no-console -- a console command's own table
  if (rows.length > 0) console.table(rows);
  else console.info('No Jinja field in this card.');
  return rows;
};

const samplesTable = (samples: HistoryPoint[]) =>
  samples.map(({ t, value }) => ({ time: new Date(t).toLocaleString(), value }));

// trend_indicator's samples are percents, peak_marker's the raw readings.
const history = (target: unknown): Node | null => {
  const card = cardAt(target);
  if (!card) return null;
  const view = viewOf(card);
  const report = {
    trend: samplesTable(view.trend?.samples ?? []),
    peak: samplesTable(view.peak?.samples ?? []),
  };
  const sections = [
    ['trend_indicator', '%', report.trend],
    ['peak_marker', 'raw values', report.peak],
  ] as const;
  for (const [option, unit, rows] of sections) {
    console.info(`${option}: ${rows.length} sample(s), ${unit}`);
    // eslint-disable-next-line no-console -- a console command's own table
    if (rows.length > 0) console.table(rows);
  }
  return report;
};

// From the console, the page has no focus: the clipboard refuses, and the
// report stays printed and returned, for DevTools' own copy().
const copy = (target: unknown): string | null => {
  const card = cardAt(target);
  if (!card) return null;
  const view = viewOf(card);
  const config = (card._givenConfig ?? view.config ?? {}) as LovelaceConfig;
  const report = issueReportFor(config, card);
  console.info(report);
  navigator.clipboard?.writeText(report).then(
    () => console.info('Copied to the clipboard.'),
    () => console.info('Not copied (the page needs focus): run copy(await …) around this same command.'),
  );
  return report;
};

const inspect = (target: unknown): Node | null => {
  const all = collect(document, []);
  const card = cardAt(target);
  if (!card) return null;
  const view = viewOf(card);
  const report: Node = {
    index: all.indexOf(card),
    ...rowOf(card),
    drawnFrom: safely(() => view.drawnFrom ?? null),
    // Its options only: what they settle is not YAML.
    keptConfig: Object.fromEntries(Object.entries(view.config ?? {}).filter(([key]) => !SETTLED_KEYS.includes(key))),
    element: card,
  };
  console.info(report);
  return report;
};

export { cards, inspect, jinja, history, copy, previewCardOf, issueReportFor, cleanupButtonKey, CLEANUP_BUTTON_LABELS };
