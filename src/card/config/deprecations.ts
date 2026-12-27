// Every deprecated option, one row each: removing a deprecation is removing
// its row. See docs/troubleshooting.md#deprecated-options.

import { is, mapOf, textOf } from '../../utils/common-checks.js';
import type { LovelaceConfig } from '../../utils/types.js';
import { isMarkOverride, THEME_ALIASES, type WatermarkMark } from './schema.js';
import { percentMappingOf } from '../values/ha-state.js';

type Migration = (config: LovelaceConfig) => LovelaceConfig;

// all: every card type; card: the types whose schema has the option
// (Card/Badge/Feature and the Multi aggregators); multi: Multi only.
type DeprecationScope = 'all' | 'card' | 'multi';
const SCOPE_RANK: Record<DeprecationScope, number> = { all: 0, card: 1, multi: 2 };

type Deprecation = {
  scope: DeprecationScope;
  detect: (config: LovelaceConfig) => boolean;
  migrate?: Migration;
  // The card ignores or converts these at runtime: only the YAML is rewritten.
  editorOnly?: Migration;
  notice?: (config: LovelaceConfig) => string[];
};

// Every deprecation says the same two things around its own advice: one
// place, so a reword can't drift.
const WILL_GO = 'deprecated and will be removed in a future release.';
const MIGRATED = ' Your configuration was automatically migrated for this session.';
const deprecated = (what: string, advice: string, { plural = false } = {}): string =>
  `${what} ${plural ? 'are' : 'is'} ${WILL_GO} ${advice}${MIGRATED}`;

// Purged in that version: their row here, and THEME_ALIASES.
const END_OF_SUPPORT = "End of support in 1.6.7: use the editor's Migrate config button before then.";

// navigate_to/show_more_info: gone for good, nothing to migrate to.
const removed = (what: string): string => `${what} is deprecated and has been removed. ${END_OF_SUPPORT}`;
const themeAliasOf = ({ theme }: LovelaceConfig): string | undefined =>
  is.string(theme) ? THEME_ALIASES[theme] : undefined;
const oldTheme = (config: LovelaceConfig): string =>
  `theme: ${textOf(config.theme)} is deprecated. Please migrate to theme: ${themeAliasOf(config) ?? ''}. ${END_OF_SUPPORT}`;

const WATERMARK_SIDES = ['low', 'high'] as const;

// The pre-1.6 bare-entity-string trap, and the low_as/low_color/disable_low
// siblings now folded into watermark.low/.high's own shape.
const hasLegacyWatermarkValue = (config: LovelaceConfig, side: 'low' | 'high'): boolean =>
  is.nonEmptyString(mapOf(config?.watermark)[side]);

const hasLegacyWatermarkMarkKeys = (config: LovelaceConfig, side: 'low' | 'high'): boolean => {
  const watermark = mapOf(config?.watermark);
  return [`${side}_as`, `${side}_color`, `disable_${side}`].some((key) => watermark[key] !== undefined);
};

// What a Multi row looked like before it was a card: a bar, and nothing the
// aggregator's own children were able to draw.
const LEGACY_BARE_ROW = ['icon', 'name'];

// Multi only, top level or per row - harmless for every other type, which has
// no such key to carry.
const setOnCardOrRow = (config: LovelaceConfig, key: string): boolean =>
  config?.[key] !== undefined ||
  (is.array(config?.entities) && config.entities.some((row: unknown) => is.plainObject(row) && row[key] !== undefined));

// brightness/volume_level are already normalized to 0-100: a max_value at
// their native scale (what the entity picker used to write) divides twice.
const nativeScaleMaxValue = (config: LovelaceConfig): number | null => {
  if (!is.nonEmptyString(config?.entity)) return null;
  const mapping = percentMappingOf(config.entity);
  if (!mapping?.scale) return null;
  return config?.attribute === mapping.attribute && config?.max_value === mapping.scale ? mapping.scale : null;
};

// Options settable on the card and on each of its rows: one transform, both
// levels.
const atBothLevels = (
  config: LovelaceConfig,
  transform: (level: Record<string, unknown>) => Record<string, unknown>,
): LovelaceConfig => {
  const migrated = transform(config) as LovelaceConfig;
  if (!is.array(migrated.entities)) return migrated;
  return {
    ...migrated,
    entities: migrated.entities.map((row: unknown) => (is.plainObject(row) ? transform(row) : row)),
  };
};

// Migration order, which detection and notices follow too: show_value before
// disable_unit, both write hide. A migration runs only once its detect says so.
const DEPRECATIONS: Readonly<Record<string, Deprecation>> = {
  value_position: {
    scope: 'multi',
    detect: (config) => setOnCardOrRow(config, 'value_position'),
    // A row is a whole card now: one spelling, so the two can't disagree.
    migrate: (config) =>
      atBothLevels(config, (level) => {
        const { value_position: position, ...rest } = level;
        // The new key, already written, says it: the old one only leaves.
        if (position === undefined || rest.reverse_secondary_info_row !== undefined) return rest;
        return { ...rest, reverse_secondary_info_row: position === 'right' };
      }),
    notice: () => [
      deprecated('value_position', 'A Multi row is a whole card now and uses its own reverse_secondary_info_row.'),
    ],
  },
  show_value: {
    scope: 'multi',
    detect: (config) => setOnCardOrRow(config, 'show_value'),
    // A Multi used to draw bare bars, a value only where show_value asked: that
    // look is a hide list now that a row is a whole card.
    migrate: (config) =>
      atBothLevels(config, (level) => {
        const { show_value: showValue, ...rest } = level;
        // Absent here: nothing to decide at this level, the other may speak.
        if (showValue === undefined) return rest;
        // A row had no hide before show_value went: one written is the new one.
        if (rest.hide !== undefined) return rest;
        return { ...rest, hide: showValue === false ? [...LEGACY_BARE_ROW, 'secondary_info'] : [...LEGACY_BARE_ROW] };
      }),
    notice: () => [
      deprecated(
        'show_value',
        'A Multi row is a whole card now - icon, name, value and bar. Your rows were ' +
          'migrated to the hide list that keeps their previous look; adjust it to show more.',
      ),
    ],
  },
  max_value: {
    scope: 'card',
    detect: (config) => is.nonEmptyString(config?.max_value),
    // CF5 - issue (major) resolved - max_value was number|entity-id-string,
    // sniffed at runtime (min_value's freeze bug): now a number or this map.
    migrate: (config) => ({
      ...config,
      max_value: { entity: config.max_value, attribute: config.max_value_attribute },
      max_value_attribute: undefined,
    }),
    notice: () => [
      deprecated(
        'max_value: <entity id>',
        'Please migrate to max_value: { entity: <entity id>, attribute: <optional> }.',
      ),
    ],
  },
  watermark: {
    scope: 'all',
    detect: (config) =>
      WATERMARK_SIDES.some((side) => hasLegacyWatermarkValue(config, side) || hasLegacyWatermarkMarkKeys(config, side)),
    // Per side: (1) the bare entity string with its low_attribute sibling, (2)
    // low_as/low_color/disable_low, now part of types.watermarkMark's shape.
    migrate: (config) => {
      const wm = mapOf(config.watermark);
      const migrateSide = (side: 'low' | 'high') => {
        const raw = wm[side] as WatermarkMark;
        // `low: false` (the modern hidden shorthand) wins over a stale
        // low_color: wrapping it would give a shown override with value: false.
        if (raw === false) return { [side]: false };
        // Already the override shape: its own as/color/visibility say it all.
        if (isMarkOverride(raw)) return {};
        if (wm[`disable_${side}`] === true) return { [side]: false };
        const value = is.nonEmptyString(raw) ? { entity: raw, attribute: wm[`${side}_attribute`] } : raw;
        const as = wm[`${side}_as`];
        const color = wm[`${side}_color`];
        if (as === undefined && color === undefined) return is.nonEmptyString(raw) ? { [side]: value } : {};
        return { [side]: { value, ...(as !== undefined && { as }), ...(color !== undefined && { color }) } };
      };
      return {
        ...config,
        watermark: {
          ...wm,
          ...migrateSide('low'),
          ...migrateSide('high'),
          low_attribute: undefined,
          high_attribute: undefined,
          low_as: undefined,
          high_as: undefined,
          low_color: undefined,
          high_color: undefined,
          disable_low: undefined,
          disable_high: undefined,
        },
      };
    },
    // One notice per side and per legacy form.
    notice: (config) =>
      WATERMARK_SIDES.flatMap((side) => [
        ...(hasLegacyWatermarkValue(config, side)
          ? [
              deprecated(
                `watermark.${side}: <entity id>`,
                `Please migrate to watermark.${side}: { entity: <entity id>, attribute: <optional> }.`,
              ),
            ]
          : []),
        ...(hasLegacyWatermarkMarkKeys(config, side)
          ? [
              deprecated(
                `watermark.${side}_as/${side}_color/disable_${side}`,
                `Please migrate to watermark.${side}: { value: ..., as, color } or watermark.${side}: false.`,
                { plural: true },
              ),
            ]
          : []),
      ]),
  },
  icon_animation: {
    scope: 'all',
    // The literal default until 1.6.1; nothing produces or reads it now.
    detect: (config) => config?.icon_animation === 'none',
    migrate: (config) => ({ ...config, icon_animation: undefined }),
    notice: () => [
      deprecated(
        'icon_animation: none',
        'Simply omit the option — an unset icon_animation already means no animation.',
      ),
    ],
  },
  text_shadow: {
    scope: 'all',
    detect: (config) => setOnCardOrRow(config, 'text_shadow'),
    // true was the only visible state; false was the default.
    migrate: (config) =>
      atBothLevels(config, (level) => {
        const { text_shadow: shadow, ...rest } = level;
        if (shadow !== true || rest.text_effect !== undefined) return rest;
        return { ...rest, text_effect: 'shadow' };
      }),
    notice: () => [deprecated('text_shadow', "Please migrate to text_effect: 'shadow'.")],
  },
  disable_unit: {
    scope: 'card',
    detect: (config) => config?.disable_unit !== undefined,
    // A Jinja hide can't be merged into: disable_unit stays, and the runtime
    // keeps honoring it (ViewBase's #progressConfig, hasDisabledUnit).
    migrate: (config) => {
      if (config.disable_unit !== true || is.jinja(config.hide)) return config;
      const currentHide = is.array(config.hide) ? config.hide : [];
      return {
        ...config,
        hide: currentHide.includes('unit') ? currentHide : [...currentHide, 'unit'],
        disable_unit: undefined,
      };
    },
    notice: () => [deprecated('disable_unit', "Please migrate to hide: ['unit', ...].")],
  },
  additions: {
    scope: 'card',
    detect: (config) => is.array(config?.additions),
    // 'proportional' keeps the legacy renormalized-total rendering exactly.
    migrate: (config) => ({
      ...config,
      // A bar_stack already written is the new form: additions only leaves.
      ...(config.bar_stack === undefined && { bar_stack: { mode: 'proportional', entities: config.additions } }),
      additions: undefined,
    }),
    notice: () => [deprecated('additions', "Please migrate to bar_stack: { mode: 'proportional', entities: [...] }.")],
  },
  native_scale_max_value: {
    scope: 'card',
    detect: (config) => nativeScaleMaxValue(config) !== null,
    migrate: (config) => ({ ...config, max_value: undefined }),
  },
  navigate_to: {
    scope: 'all',
    detect: (config) => config?.navigate_to !== undefined,
    editorOnly: (config) => ({ ...config, navigate_to: undefined }),
    notice: () => [removed('navigate_to option')],
  },
  show_more_info: {
    scope: 'all',
    detect: (config) => config?.show_more_info !== undefined,
    editorOnly: (config) => ({ ...config, show_more_info: undefined }),
    notice: () => [removed('show_more_info option')],
  },
  theme: {
    scope: 'all',
    detect: (config) => themeAliasOf(config) !== undefined,
    editorOnly: (config) => ({ ...config, theme: themeAliasOf(config) }),
    notice: (config) => [oldTheme(config)],
  },
};

const ROWS = Object.values(DEPRECATIONS);

const deprecatedOptionsOf = (config: LovelaceConfig, scope: DeprecationScope): string[] =>
  Object.entries(DEPRECATIONS)
    .filter(([, row]) => SCOPE_RANK[row.scope] <= SCOPE_RANK[scope] && row.detect(config))
    .map(([key]) => key);

// Only the rows the helper's type has: a Template has no max_value to migrate.
const rowsOf = (scope: DeprecationScope): Deprecation[] =>
  ROWS.filter((row) => SCOPE_RANK[row.scope] <= SCOPE_RANK[scope]);

const deprecationNoticesOf = (config: LovelaceConfig, scope: DeprecationScope): string[] =>
  rowsOf(scope).flatMap((row) => (row.notice && row.detect(config) ? row.notice(config) : []));

const migrateDeprecated = (config: LovelaceConfig, scope: DeprecationScope): LovelaceConfig =>
  rowsOf(scope).reduce(
    (migrated, row) => (row.migrate && row.detect(migrated) ? row.migrate(migrated) : migrated),
    config,
  );

// The editor's Migrate button, after the helper's own migrations.
const rewriteForEditor = (config: LovelaceConfig): LovelaceConfig =>
  ROWS.reduce(
    (migrated, row) => (row.editorOnly && row.detect(migrated) ? row.editorOnly(migrated) : migrated),
    config,
  );

export {
  type DeprecationScope,
  WATERMARK_SIDES,
  deprecatedOptionsOf,
  deprecationNoticesOf,
  migrateDeprecated,
  rewriteForEditor,
};
