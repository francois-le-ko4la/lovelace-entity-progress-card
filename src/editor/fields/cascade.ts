import { textOf, mapOf } from '../../utils/common-checks.js';
import { WATERMARK_ENTITY_PATHS } from '../../utils/parameters.js';
import type { LovelaceConfig } from '../../utils/types.js';
import {
  SCHEMA_DEFAULTS,
  MARK_FIELDS,
  MARK_FACTORIZATION,
  type MarkField,
  type MarkFamily,
  type PeakPoint,
} from '../../card/config/schema.js';
import type { Factorization } from '../../card/config/factorization.js';
import { EditorFieldsType, LABEL_COLOR, PEAK_MARKS, peakMarkerOn, PEAK_SHARED_LABEL } from './base.js';
import { nestedValueField } from './value.js';

// What a mark can override on its parent, and whether the family's stands in
// for it, is MARK_FIELDS (schema.ts), the table the card resolves marks by too.
type CascadeField = MarkField;

// One cascading attribute: its input and the label it borrows (`labelKey`
// defaults to the field's own name).
type CascadeSpec = {
  field: CascadeField;
  build: (name: string, opts: Record<string, unknown>) => Record<string, unknown>;
  opts?: Record<string, unknown>;
  labelKey?: string;
  placeholder?: boolean;
  // A select has no greyed placeholder: spells the inherited value out as a
  // real one, else empty reads as "unset" while the card draws the default.
  showsDefault?: boolean;
  // Extra gate (line_size only: no thickness on a non-line mark); a factory
  // because it needs the adapter to answer for the right mark.
  gate?: <K extends string>(adapter: OverrideCascadeAdapter, key: K) => (config: LovelaceConfig) => boolean;
  // 'value' (how the threshold is read) sits with the threshold, 'look' is how
  // it is drawn; builders render one section at a time.
  section?: 'value' | 'look';
  // The marks this input is offered to, when not all of them: peak_marker's
  // band picks a zone shape, its points a point one - same field, two lists.
  keys?: readonly string[];
  // What it shows unset, when not the family's default (the band's type).
  fallback?: unknown;
};

// Everything that differs between watermark's low/high sides and peak_marker's
// min/max/average marks - the field machinery below is shared verbatim.
type OverrideCascadeAdapter = {
  parentKey: string;
  // Reads and writes the family: MARK_FACTORIZATION (schema.ts), the card's.
  factorization: Factorization;
  defaults: Record<string, unknown>;
  // Absent means hidden here (peak's marks are opt-in), so turning one off
  // drops the key; a watermark side is shown unless `false`, which it keeps.
  optIn?: boolean;
  // What this family lets a mark override (watermark has `as`; peak_marker's
  // values come from history and need no interpretation).
  cascade: readonly CascadeSpec[];
};

// The fields a mark carries, each with whether its family's stands in for it.
const rulesOf = <K extends string>(adapter: OverrideCascadeAdapter, key: K): Partial<Record<MarkField, boolean>> =>
  (MARK_FIELDS[adapter.parentKey as MarkFamily] as Record<string, Partial<Record<MarkField, boolean>>>)[key] ?? {};

// The mark's own override, else the family's when it inherits it - the very
// resolve the card draws the mark with.
const effectiveValue = <K extends string>(
  adapter: OverrideCascadeAdapter,
  config: LovelaceConfig,
  key: K,
  field: CascadeField,
) => adapter.factorization.resolve(config, key, field);

// A greyed hint only helps if it is what the field would actually use: the
// value inherited from just above, not the schema's own default two levels up.
const inheritedHint = (value: unknown): string => textOf(value);

// Whether a mark is drawn as a line - the one place its thickness means
// anything - by the type it really uses, inherited or not.
const drawsLine =
  <K extends string>(adapter: OverrideCascadeAdapter, key: K) =>
  (c: LovelaceConfig) =>
    (effectiveValue(adapter, c, key, 'type') ?? adapter.defaults.type) === 'line';

// The look (or value) fields a single mark can override, each cascading to the
// parent's own global value - identical for watermark and peak_marker.
const overrideCascadeFields = <K extends string>(
  adapter: OverrideCascadeAdapter,
  key: K,
  isEnabled: (c: LovelaceConfig) => boolean,
  section: 'value' | 'look',
) => {
  const build = ({
    field,
    build: fieldDef,
    opts: fieldOpts = {},
    labelKey,
    placeholder = true,
    showsDefault,
    gate,
    fallback,
  }: CascadeSpec) => {
    const extra = gate?.(adapter, key);
    const inherits = rulesOf(adapter, key)[field] === true;
    const unset = fallback ?? adapter.defaults[field];
    const inherited = (c: LovelaceConfig) =>
      inherits && !adapter.factorization.saysNo(c, key, field) ? mapOf(c[adapter.parentKey])[field] : undefined;
    return fieldDef(`${adapter.parentKey}.${key}_${field}`, {
      ...fieldOpts,
      virtual: true,
      showIf: (c: LovelaceConfig) => isEnabled(c) && (!extra || extra(c)),
      width: 'half',
      // The same generic word for every mark (Type/Opacity/Color), like the
      // parent-level trio: which mark it is shows in the group, not the label.
      labelKey: labelKey ?? field,
      // Shows what this mark inherits while it overrides nothing - the global
      // value if the family has one, the schema default otherwise.
      ...(placeholder && {
        placeholder: (c: LovelaceConfig) => inheritedHint(inherited(c) ?? unset),
      }),
      resolveVirtual: (c: LovelaceConfig) =>
        effectiveValue(adapter, c, key, field) ?? (showsDefault ? unset : undefined),
      onVirtualChange: (value: unknown, config: LovelaceConfig) =>
        adapter.factorization.setLocal(config, key, field, value) as LovelaceConfig,
    });
  };
  // Offered where the table gives the mark the field, and the input is meant
  // for that mark.
  const offered = (spec: CascadeSpec) => spec.field in rulesOf(adapter, key) && (!spec.keys || spec.keys.includes(key));
  return Object.fromEntries(
    adapter.cascade
      .filter((spec) => (spec.section ?? 'look') === section && offered(spec))
      .map((spec) => [`${adapter.parentKey}.${key}_${spec.field}`, build(spec)]),
  );
};

// What every mark looks like, whatever kind it is - the band included, which
// is why this stands on its own rather than inside SHARED_CASCADE below.
const MARK_APPEARANCE: CascadeSpec[] = [
  { field: 'opacity', build: EditorFieldsType.decimal, opts: { type: 'opacity' } },
  {
    field: 'color',
    build: (name, opts) => EditorFieldsType.templateOrType(name, false, 'color', opts),
    labelKey: LABEL_COLOR,
  },
];

const typeSpec = (selectType: string, extra: Partial<CascadeSpec> = {}): CascadeSpec => ({
  field: 'type',
  build: EditorFieldsType.select,
  opts: { type: selectType },
  showsDefault: true,
  ...extra,
});

// Only exists for a mark drawn as a line; the row it shares with type closes
// itself when it goes (see EDITOR_BASE_STYLE).
const LINE_SIZE_SPEC: CascadeSpec = { field: 'line_size', build: EditorFieldsType.text, gate: drawsLine };

// The trio every mark family shares, spelled once. Each adapter appends its
// own extras rather than restating these.
const SHARED_CASCADE = (type: CascadeSpec): CascadeSpec[] => [type, LINE_SIZE_SPEC, ...MARK_APPEARANCE];

// Per-mark show/hide toggle: the hidden value is parked in an ephemeral draft
// and restored on the way back, same as every other draft in this file.
const markToggleField = <K extends string>(
  adapter: OverrideCascadeAdapter,
  key: K,
  gate: (c: LovelaceConfig) => boolean,
  isShown: (c: LovelaceConfig) => boolean,
  shownValue: unknown,
) => {
  const { parentKey } = adapter;
  const toggleKey = `${parentKey}.${key}_toggle`;
  const draftKey = `_${parentKey}_${key}_hidden_draft`;
  const hidden = adapter.optIn ? undefined : false;
  return {
    [toggleKey]: EditorFieldsType.toggle(toggleKey, {
      virtual: true,
      showIf: gate,
      resolveVirtual: isShown,
      onVirtualChange: (value: boolean, config: LovelaceConfig) => ({
        ...config,
        [parentKey]: { ...mapOf(config[parentKey]), [key]: value ? (config[draftKey] ?? shownValue) : hidden },
        [draftKey]: value ? undefined : mapOf(config[parentKey])[key],
      }),
    }),
  };
};

const WATERMARK_CASCADE: OverrideCascadeAdapter = {
  parentKey: 'watermark',
  factorization: MARK_FACTORIZATION.watermark,
  defaults: SCHEMA_DEFAULTS.watermark,
  cascade: [
    ...SHARED_CASCADE(typeSpec('watermark_type')),
    // watermark's own: how to read a typed threshold, so it sits with the
    // threshold, not the look. Borrows 'unit' as its label.
    {
      field: 'as',
      build: EditorFieldsType.select,
      opts: { type: 'watermark_as' },
      labelKey: 'unit',
      showsDefault: true,
      section: 'value',
    },
  ],
};

// watermark.low/high: false (hidden) | value | { value, as, type, opacity,
// color }; type/opacity/color cascade from the global watermark.* until set.
const wmSide = (side: 'low' | 'high', defaultVal: number) => {
  const entityPath = WATERMARK_ENTITY_PATHS[side];
  const isShown = (c: LovelaceConfig) => WATERMARK_CASCADE.factorization.votes(c, side);
  const isEnabled = (c: LovelaceConfig) => Boolean(c.watermark) && isShown(c);
  const valueFields = nestedValueField('watermark', side, entityPath, isEnabled, defaultVal, 'value');
  // No label: the toggle above names the side. Re-keyed, not appended, so the
  // existing key keeps its panel position.
  return {
    ...markToggleField(WATERMARK_CASCADE, side, (c: LovelaceConfig) => Boolean(c.watermark), isShown, defaultVal),
    ...valueFields,
    [`watermark.${side}`]: { ...valueFields[`watermark.${side}`], noLabel: true },
    [`watermark.${side}_mode`]: { ...valueFields[`watermark.${side}_mode`], noLabel: true },
    ...overrideCascadeFields(WATERMARK_CASCADE, side, isEnabled, 'value'),
    ...overrideCascadeFields(WATERMARK_CASCADE, side, isEnabled, 'look'),
  };
};

// The three marks and the band are one family: the band is a mark with its own
// type and no line (MARK_FIELDS says so), not a second adapter.
const PEAK_MARKER_CASCADE: OverrideCascadeAdapter = {
  parentKey: 'peak_marker',
  factorization: MARK_FACTORIZATION.peak_marker,
  optIn: true,
  defaults: SCHEMA_DEFAULTS.peakMarker,
  // No `as`: a peak's value comes from history, there is no threshold to read
  // one way or the other.
  cascade: [
    typeSpec('peak_marker_type', { keys: PEAK_MARKS }),
    typeSpec('peak_range_type', { keys: ['range'], fallback: SCHEMA_DEFAULTS.peakMarker.rangeType }),
    LINE_SIZE_SPEC,
    ...MARK_APPEARANCE,
  ],
};

// Independent of min/max being drawn: the band spans their values, which are
// measured whether or not their own marks are shown.
const peakRange = () => {
  const isShown = (c: LovelaceConfig) => PEAK_MARKER_CASCADE.factorization.votes(c, 'range');
  return {
    ...markToggleField(PEAK_MARKER_CASCADE, 'range', peakMarkerOn, isShown, true),
    ...overrideCascadeFields(PEAK_MARKER_CASCADE, 'range', (c) => peakMarkerOn(c) && isShown(c), 'look'),
  };
};

const peakMark = (mark: PeakPoint) => {
  const isShown = (c: LovelaceConfig) => PEAK_MARKER_CASCADE.factorization.votes(c, mark);
  const isEnabled = (c: LovelaceConfig) => peakMarkerOn(c) && isShown(c);
  const toggle = markToggleField(PEAK_MARKER_CASCADE, mark, peakMarkerOn, isShown, true);
  const toggleKey = `peak_marker.${mark}_toggle`;
  const shared = PEAK_SHARED_LABEL[mark];
  return {
    ...toggle,
    ...(shared ? { [toggleKey]: { ...toggle[toggleKey], labelKey: shared } } : {}),
    ...overrideCascadeFields(PEAK_MARKER_CASCADE, mark, isEnabled, 'look'),
  };
};

export { wmSide, peakRange, peakMark };
