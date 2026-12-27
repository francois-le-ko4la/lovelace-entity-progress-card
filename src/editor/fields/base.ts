import type { HideTarget } from '../../utils/parameters.js';
import { is, mapOf } from '../../utils/common-checks.js';
import type { LovelaceConfig, Config } from '../../utils/types.js';
import { type SchemaVariant, markIds, type PeakPoint } from '../../card/config/schema.js';
import { hasUsableHistory } from '../../card/values/entity-helper.js';

// Hiding a component hides its settings (static `hide` only; Jinja is
// unknowable).
// Never fields that also feed the number: inert is a nuisance, hidden a bug.
const ICON_FIELDS = [
  'icon_group',
  'icon',
  'color',
  'icon_animation',
  'icon_animation_mode',
  'icon_animation_jinja',
  'force_circular_background_mode',
  // The badge lives in the icon section; the icon's gestures have nothing to
  // aim at.
  'badge.toggle',
  'badge_icon',
  'badge.color_toggle',
  'badge_color',
  'icon_tap_action',
  'icon_hold_action',
  'icon_double_tap_action',
];

const VALUE_FIELDS = ['value_compact', 'value_sign', 'decimal'];

const UNIT_FIELDS = ['unit', 'unit_position', 'unit_spacing'];

const BAR_FIELDS = [
  'bar_group',
  'bar_position',
  'bar_orientation',
  'bar_size',
  'bar_color',
  'bar_color_mode',
  'bar_segments',
  'bar_scale',
  'bar_single_line',
  'text_effect',
  'interpolate',
  'bar_max_width_toggle',
  'bar_max_width',
  'bar_max_width_custom',
  'bar_max_width_unit',
  'bar_aligned',
  'bar_effect_mode',
  'bar_effect_chips',
  'bar_effect',
  'reverse_secondary_info_row',
];

const HIDE_DEPENDENTS: Record<HideTarget, string[]> = {
  icon: ICON_FIELDS,
  shape: ['force_circular_background_mode'],
  name: ['name', 'name_info'],
  value: VALUE_FIELDS,
  unit: UNIT_FIELDS,
  // The whole group goes, so everything printed inside it goes too.
  secondary_info: [...VALUE_FIELDS, ...UNIT_FIELDS, 'state_content', 'custom_info', 'reverse_secondary_info_row'],
  // Marks are painted ON the bar - watermark and peak_marker leave with it.
  progress_bar: BAR_FIELDS,
  name_info: ['name_info'],
  info: ['custom_info'],
  state_content: ['state_content'],
};

// field name -> the hide targets that leave it nothing to do.
const HIDE_GATES = new Map<string, string[]>();
for (const [target, fields] of Object.entries(HIDE_DEPENDENTS)) {
  for (const field of fields) HIDE_GATES.set(field, [...(HIDE_GATES.get(field) ?? []), target]);
}

// watermark.* / peak_marker.* are dozens of fields under two prefixes - matched
// rather than listed, so a new mark option is covered the day it is written.
const BAR_MARK_PREFIXES = ['watermark.', 'watermark_', 'peak_marker.', 'peak_marker_', 'bar_ring.'];

const hidesAny = (config: LovelaceConfig, targets: string[]) => {
  const { hide } = config;
  return is.array(hide) && targets.some((target) => hide.includes(target));
};

const gateOnHide = <T extends Record<string, { fields: Record<string, unknown> }>>(tree: T): T => {
  for (const section of Object.values(tree)) {
    for (const [name, field] of Object.entries(section.fields)) {
      const targets = BAR_MARK_PREFIXES.some((prefix) => name.startsWith(prefix))
        ? ['progress_bar']
        : HIDE_GATES.get(name);
      if (!targets) continue;
      const def = field as { showIf?: (c: LovelaceConfig, n: Config) => boolean };
      const own = def.showIf;
      def.showIf = (c: LovelaceConfig, n: Config) => !hidesAny(c, targets) && (own ? own(c, n) : true);
    }
  }
  return tree;
};

// One literal per section title, shared by the three builders.
const TITLE = {
  content: 'editor.title.content',
  theme: 'editor.title.theme',
  watermark: 'editor.title.watermark',
  peakMarker: 'editor.title.peak_marker',
  indicators: 'editor.title.indicators',
  alerts: 'editor.title.alerts',
  layout: 'editor.title.layout',
  interaction: 'editor.title.interaction',
} as const;

// The panels markers() splits into, in its order; buildMultiRow carries them
// over.
const MARKER_SECTIONS = ['watermark', 'peak_marker', 'indicators', 'alerts'] as const;

// Sections a Multi Feature row has no schema for (multiFeatureRow deletes
// them): a 42px slice has nothing to annotate.
const FEATURE_ROW_DROPPED_SECTIONS: readonly string[] = ['indicators', 'alerts'];

// A variant with none of a family's fields gets no panel rather than an empty
// one (a Badge has no peak marker, a Feature has no alert).
const nonEmptySections = <T extends Record<string, { fields: Record<string, unknown> }>>(sections: T): T =>
  Object.fromEntries(Object.entries(sections).filter(([, def]) => Object.keys(def.fields).length > 0)) as T;

// The schema variant that validates a card/badge/template editor; dropdown
// lists and hide chips read their options off it.
const cardVariant = (template: boolean, badge: boolean): SchemaVariant =>
  badge ? (template && 'badgeTemplate') || 'badge' : (template && 'template') || 'card';

// HIDE_TARGETS in the editor's order (shape next to its icon); completeness is
// asserted in schema.test.ts.
const HIDE_DISPLAY_ORDER: readonly HideTarget[] = [
  'icon',
  'shape',
  'name',
  'name_info',
  'value',
  'unit',
  'secondary_info',
  'info',
  'state_content',
  'progress_bar',
];

const field =
  (type: string) =>
  (name: string, o: Record<string, unknown> = {}) => ({ name, type, ...o });

// Throws on a missing field: a silent no-op would hand a Multi row an option
// its schema rejects on save.
const dropFields = <S extends { fields: Record<string, unknown> }>(section: S, keys: string[]): S => {
  const fields = { ...section.fields };
  for (const key of keys) {
    if (!(key in fields)) throw new Error(`buildMultiRow: no field named ${key} to drop`);
    Reflect.deleteProperty(fields, key);
  }
  return { ...section, fields };
};

const EditorFieldsType = {
  entity: field('entity'),
  entityName: field('entity_name'),
  stateContent: field('state_content'),
  text: field('text'),
  number: field('number'),
  decimal: field('decimal'),
  toggle: field('toggle'),
  tpl: field('template'),
  action: field('action'),
  select: (name: string, o: Record<string, unknown> = {}) => ({ name, type: name, ...o }),
  templateOrType: (name: string, template: boolean, type: string, o: Record<string, unknown> = {}) =>
    field(template ? 'template' : type)(name, o),
  sectionLabel: field('section_label'),
};

// The 5 master toggles render as an Enabled/Disabled pill, distinct from the
// plain ones. A toggle owning a whole panel passes noLabel (the title names
// it).
const enabledToggleField = (
  name: string,
  resolveEnabled: (c: LovelaceConfig) => boolean,
  onChange: (enabled: boolean, config: LovelaceConfig) => LovelaceConfig,
  extra: Record<string, unknown> = {},
) => ({
  [name]: {
    name,
    type: 'enabled_toggle',
    virtual: true,
    resolveVirtual: (c: LovelaceConfig) => (resolveEnabled(c) ? 'enabled' : 'disabled'),
    onVirtualChange: (value: 'enabled' | 'disabled', config: LovelaceConfig) => onChange(value === 'enabled', config),
    ...extra,
  },
});

const toCamel = (s: string) => s.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());

// The shared labels pointed at most (editor.shared in the translations).
const LABEL_COLOR = 'shared.col';

const LABEL_POSITION = 'shared.pos';

const LABEL_ATTRIBUTE = 'shared.attr';
const LABEL_SIZE = 'shared.size';
const LABEL_SINGLE_LINE = 'shared.single_line';
const LABEL_LABEL = 'shared.label';

const SHARED_VALUE_LABEL = { min_value: 'shared.min', max_value: 'shared.max' } as const;

// Master on/off for an option parked in an ephemeral `_<key>_draft` while off.
// `initial` is a factory: each card gets its own object, never a shared one.
const draftToggle =
  (key: string, initial: () => unknown) =>
  (value: boolean, config: LovelaceConfig): LovelaceConfig => {
    const draftKey = `_${key}_draft`;
    return {
      ...config,
      [key]: value ? config[draftKey] || initial() : undefined,
      [draftKey]: value ? undefined : (config[key] ?? config[draftKey]),
    };
  };

// A tile feature with no entity renders its tile's: kept under this key, never
// saved.
const CONTEXT_ENTITY_KEY = '_context_entity';

const effectiveEntity = (c: LovelaceConfig): string | undefined => {
  if (is.nonEmptyString(c.entity)) return c.entity;
  const inherited = c[CONTEXT_ENTITY_KEY];
  return is.nonEmptyString(inherited) ? inherited : undefined;
};

const peakMarkerEligible = (c: LovelaceConfig): boolean => hasUsableHistory(effectiveEntity(c), c.attribute);

const peakMarkerOn = (c: LovelaceConfig) => peakMarkerEligible(c) && Boolean(c.peak_marker);

const PEAK_MARKS = markIds('peak_marker').filter((mark): mark is PeakPoint => mark !== 'range');

// min/max share the min_value/max_value words; average has no twin.
const PEAK_SHARED_LABEL: Partial<Record<PeakPoint, string>> = {
  min: 'shared.min',
  max: 'shared.max',
};

// Simple mode only: Advanced (alert_when.jinja) replaces above/below as the
// trigger.
const isAlertSimple = (c: LovelaceConfig) => Boolean(c.alert_when) && !is.nonEmptyString(mapOf(c.alert_when).jinja);

// Anything past a bare `true` is spelled out as the object.
const writeCenterZero = (config: LovelaceConfig, zeroValue: number, growthPercent: boolean) => ({
  ...config,
  center_zero: zeroValue || growthPercent ? { value: zeroValue, growth_percent: growthPercent } : true,
});

const badgeShown = (c: LovelaceConfig) => Boolean(c.badge_icon) || Boolean(c.badge_color);

export {
  gateOnHide,
  HIDE_DEPENDENTS,
  BAR_MARK_PREFIXES,
  TITLE,
  MARKER_SECTIONS,
  FEATURE_ROW_DROPPED_SECTIONS,
  nonEmptySections,
  cardVariant,
  HIDE_DISPLAY_ORDER,
  dropFields,
  EditorFieldsType,
  enabledToggleField,
  toCamel,
  LABEL_COLOR,
  LABEL_POSITION,
  LABEL_ATTRIBUTE,
  LABEL_SIZE,
  LABEL_SINGLE_LINE,
  LABEL_LABEL,
  SHARED_VALUE_LABEL,
  draftToggle,
  CONTEXT_ENTITY_KEY,
  effectiveEntity,
  peakMarkerEligible,
  peakMarkerOn,
  PEAK_MARKS,
  PEAK_SHARED_LABEL,
  isAlertSimple,
  writeCenterZero,
  badgeShown,
};
