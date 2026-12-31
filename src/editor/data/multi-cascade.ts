/*
 * Where a Multi's shared level comes from: DOM-free, since its output is a
 * config a user reads.
 */

import { is } from '../../utils/common-checks.js';
import { META } from '../../utils/meta.js';
import {
  AGGREGATOR_FIELDS,
  ROW_IDENTITY_FIELDS,
  isNo,
  noValueOf,
  YamlSchemaFactory,
  optionsWithoutEffect,
  withoutNo,
} from '../../card/config/schema.js';
import type { LovelaceConfig } from '../../utils/types.js';
import { Factorization } from '../../card/config/factorization.js';
import { asDrawnRow, asRow, withoutRowShape } from '../../card/config/multi-rows.js';

// Never factorised up or down, like the _-prefixed (editor state) keys.
const AGGREGATOR_KEYS = new Set<string>(AGGREGATOR_FIELDS);
const isRowOption = (key: string) => !AGGREGATOR_KEYS.has(key) && !key.startsWith('_');

// The row-identity fields (ROW_IDENTITY_FIELDS) mean nothing as a shared
// default: they never rise, and one found at the shared level is pushed down.
const NEVER_SHARED = new Set<string>(ROW_IDENTITY_FIELDS);

const isFeature = (config: Record<string, unknown>): boolean =>
  is.string(config.type) && config.type.includes(META.types.multiFeature.typeName);

const sharedOf = (config: LovelaceConfig): Record<string, unknown> =>
  Object.fromEntries(Object.entries(config).filter(([key]) => isRowOption(key)));

const rowsOf = (config: LovelaceConfig): Record<string, unknown>[] =>
  is.array(config.entities) ? config.entities.map(asRow) : [];

// The shared level is where agreement ends up, not a place to configure: the
// one factorisation every shared level runs (factorization.ts), over rows.
// By the stack's schema, not the row's: its defaults are what a row that says
// nothing gets (bar_aligned, a Multi-Feature's hide).
const noOf = (config: Record<string, unknown>, key: string): unknown =>
  noValueOf(isFeature(config) ? YamlSchemaFactory.multiFeature : YamlSchemaFactory.multiCard, key);

const MULTI_ROWS = new Factorization({
  shared: (config) => sharedOf(config as LovelaceConfig),
  items: (config) => Object.fromEntries(rowsOf(config as LovelaceConfig).map((row, index) => [String(index), row])),
  rebuild: (config, shared, items) => {
    const kept = Object.fromEntries(Object.entries(config).filter(([key]) => !isRowOption(key)));
    const cleaned = Object.fromEntries(Object.entries(shared).filter(([, value]) => value !== undefined));
    return { ...kept, ...cleaned, entities: Object.values(items) };
  },
  own: (row, key) => (row as Record<string, unknown>)[key],
  write: (_id, row, patch) => {
    const next = { ...(row as Record<string, unknown>) };
    for (const [key, value] of Object.entries(patch)) {
      if (value === undefined) Reflect.deleteProperty(next, key);
      else next[key] = value;
    }
    return next;
  },
  rule: (_id, key) => (NEVER_SHARED.has(key) ? 'pinned' : 'inherits'),
  votes: () => true,
  isKey: isRowOption,
  // In memory only, a key held at undefined: the row editor's way to say so.
  no: {
    valueOf: noOf,
    isSaid: (row, key) => {
      const held = row as Record<string, unknown>;
      return key in held && (held[key] === undefined || isNo(key, held[key]));
    },
  },
});

// What a row draws from, as its editor shows it: an option said no to is empty.
const effectiveRow = (config: LovelaceConfig, row: Record<string, unknown>): Record<string, unknown> =>
  withoutNo(asDrawnRow(config, { ...sharedOf(config), ...row }));

// A row as its editor sends it back: whole, minus what was emptied. What the
// others still share is then said no to, unless it had no effect there: the
// editor only put it aside, and a no the row had stays.
const rowSaying = (
  config: LovelaceConfig,
  row: Record<string, unknown>,
  own: Record<string, unknown>,
): Record<string, unknown> => {
  const written = Object.fromEntries(Object.entries(row).filter(([key]) => isRowOption(key) || key === 'entity'));
  const shared = sharedOf(config);
  for (const key of Object.keys(shared)) {
    if (key in written || NEVER_SHARED.has(key)) continue;
    const asBefore = asDrawnRow(config, { ...written, [key]: shared[key] });
    if (!optionsWithoutEffect(asBefore).includes(key)) written[key] = undefined;
    else if (JSON.stringify(own[key]) === JSON.stringify(noOf(config, key))) written[key] = own[key];
  }
  return withoutRowShape(written, own);
};

const cascade = (config: LovelaceConfig): LovelaceConfig =>
  rowsOf(config).length === 0 ? config : (MULTI_ROWS.settle(config) as LovelaceConfig);

export { cascade, effectiveRow, rowSaying, rowsOf, MULTI_ROWS };
