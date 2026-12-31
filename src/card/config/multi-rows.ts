// What each row of a Multi is handed: the shared options under its own (the
// row wins), then the row shape. Pure, so the editor's resolve can be held to
// it (test/editor/factorization.test.ts).

import { CARD } from '../../utils/parameters.js';
import { is } from '../../utils/common-checks.js';
import { AGGREGATOR_DEFAULT_FIELDS, AGGREGATOR_FIELDS, SETTLED_KEYS } from './schema.js';
import type { LovelaceConfig } from '../../utils/types.js';

// What never travels down to a row: the aggregator's own keys, plus the
// derived ones the negotiated config carries (a child re-derives its own).
const NOT_ROW_OPTIONS = new Set<string>([...AGGREGATOR_FIELDS, ...SETTLED_KEYS, 'resolvedUnit', 'resolvedDecimal']);

const VERTICAL = CARD.layout.orientations.vertical.label;

// The row shape itself, which is the aggregator's to impose and not the
// user's - hence absent from YamlSchemaFactory.multiRow.
// The density settles the rest (densityOverrides).
const rowShape = (config: LovelaceConfig): Record<string, unknown> => ({
  density: config.layout === VERTICAL ? 'single_column' : 'single_line',
  bar_position: config.bar_position,
});

// A row's raw options read as the card they become: what the audit and the
// row's editor judge.
const asDrawnRow = (config: LovelaceConfig, row: Record<string, unknown>): Record<string, unknown> => ({
  ...row,
  ...rowShape(config),
});

// The way back: the shape is the Multi's, never written on a row.
const ROW_SHAPE = ['density', 'bar_position'];
const withoutRowShape = (row: Record<string, unknown>, own: Record<string, unknown>): Record<string, unknown> => {
  const next = { ...row };
  for (const key of ROW_SHAPE) {
    if (key in own) next[key] = own[key];
    else Reflect.deleteProperty(next, key);
  }
  return next;
};

const toRowConfig = (config: LovelaceConfig, row: Record<string, unknown>): LovelaceConfig =>
  ({ ...row, ...rowShape(config), frameless: true, marginless: true }) as unknown as LovelaceConfig;

// `entities` accepts a bare entity id as shorthand for { entity }.
const asRow = (row: unknown): Record<string, unknown> => (is.plainObject(row) ? { ...row } : { entity: row });

// bar_size defaults to 'small' (not the card schema's own default): a stack of
// N rows needs a compact one. Still overridable, shared or per-item.
const rowConfigsOf = (config: LovelaceConfig | null): LovelaceConfig[] => {
  if (!config || !is.array(config.entities)) return [];
  const shared: Record<string, unknown> = { bar_size: 'small' };
  for (const [key, value] of Object.entries(config)) {
    if (!NOT_ROW_OPTIONS.has(key)) shared[key] = value;
  }
  return config.entities.map((item) => toRowConfig(config, { ...shared, ...asRow(item) }));
};

// What the rows inherit from the negotiated config: what the user set and the
// stack's own defaults. A row schema default handed down would read as set by
// the user in the row (deprecation warnings, wasSetByUser('max_value'): #157).
const inheritedOf = (config: LovelaceConfig, wasSetByUser: (key: string) => boolean): LovelaceConfig =>
  Object.fromEntries(
    Object.entries(config).filter(([key]) => wasSetByUser(key) || AGGREGATOR_DEFAULT_FIELDS.has(key)),
  ) as unknown as LovelaceConfig;

export { asDrawnRow, asRow, inheritedOf, rowConfigsOf, withoutRowShape };
