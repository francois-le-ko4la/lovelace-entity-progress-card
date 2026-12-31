import { CARD, MIN_VALUE_ENTITY_PATH, MAX_VALUE_ENTITY_PATH } from '../../utils/parameters.js';
import { is, mapOf } from '../../utils/common-checks.js';
import type { LovelaceConfig, Config } from '../../utils/types.js';
import { ownRangeOf } from '../../card/values/entity-helper.js';
import { ProgressMath } from '../../card/view/progress-math.js';
import { parseDuration, serializeDuration } from '../../utils/duration.js';
import {
  entityOf,
  attributeOf,
  jinjaOf,
  isMarkOverride,
  markInner,
  type ValueConfig,
  type WatermarkMark,
} from '../../card/config/schema.js';
import { withEntity } from '../data/entity-attribute.js';
import { toCamel, SHARED_VALUE_LABEL, EditorFieldsType, LABEL_ATTRIBUTE } from './base.js';

type ValueSource = 'standard' | 'entity' | 'jinja';

// Before 1.6, an entity was written as its bare id.
const valueOf = (raw: unknown): unknown => (is.nonEmptyString(raw) && !is.numericString(raw) ? { entity: raw } : raw);

const valueSourceOf = (value: unknown): ValueSource => {
  if (!is.plainObject(value)) return 'standard';
  return is.nonEmptyString(jinjaOf(value)) ? 'jinja' : 'entity';
};

// Standard/entity/Jinja: three exclusive shapes of one value; the mode left
// behind is stashed in its own `_..._draft` key and restored on re-entry.
const valueModeField = (
  modeType: string,
  read: (c: LovelaceConfig) => unknown,
  write: (c: LovelaceConfig, value: unknown) => Record<string, unknown>,
  draftPrefix: string,
  opts: { showIf?: (c: LovelaceConfig) => boolean; standardDefault?: number | undefined } = {},
) => {
  const numberDraftKey = `_${draftPrefix}_number_draft`;
  const entityDraftKey = `_${draftPrefix}_entity_draft`;
  const jinjaDraftKey = `_${draftPrefix}_jinja_draft`;
  return {
    [modeType]: {
      name: modeType,
      type: modeType,
      virtual: true,
      ...(opts.showIf && { showIf: opts.showIf }),
      resolveVirtual: (c: LovelaceConfig) => valueSourceOf(read(c)),
      onVirtualChange: (mode: ValueSource, config: LovelaceConfig) => {
        const current = read(config);
        const source = valueSourceOf(current);
        // `current` is stashed into its own draft slot; the entered mode
        // consumes its own.
        const numberDraft = is.number(current) ? current : config[numberDraftKey];
        const entityDraft = source === 'entity' ? current : config[entityDraftKey];
        const jinjaDraft = source === 'jinja' ? jinjaOf(current as ValueConfig) : config[jinjaDraftKey];
        const entered = mode === 'entity' || mode === 'jinja' ? mode : 'standard';
        let enteredValue: unknown;
        if (entered === 'entity') enteredValue = entityDraft ?? { entity: '' };
        else if (entered === 'jinja') enteredValue = jinjaDraft ? { jinja: jinjaDraft } : { jinja: '{{ }}' };
        else enteredValue = numberDraft ?? opts.standardDefault;
        return {
          ...config,
          ...write(config, enteredValue),
          [numberDraftKey]: entered === 'standard' ? undefined : numberDraft,
          [entityDraftKey]: entered === 'entity' ? undefined : entityDraft,
          [jinjaDraftKey]: entered === 'jinja' ? undefined : jinjaDraft,
        };
      },
    },
  };
};

// What the card draws from when min/max is unset: the entity's own range, else
// the negotiated config's (center_zero moves min to -max), else the default.
const unsetBoundOf = (config: LovelaceConfig, negotiated: Config, key: 'min_value' | 'max_value'): number => {
  const side = key === 'min_value' ? 'min' : 'max';
  const negotiatedBound = negotiated?.[key];
  const fallback = is.number(negotiatedBound) ? negotiatedBound : CARD.config.value[side];
  const own = ownRangeOf(config.entity);
  if (!own) return fallback;
  const bound =
    side === 'max'
      ? own.max
      : ProgressMath.ownRangeMin(
          own.min,
          is.number(config.max_value) ? config.max_value : unsetBoundOf(config, negotiated, 'max_value'),
          negotiated?.centerZero ?? { enabled: false, zeroValue: 0 },
        );
  return is.number(bound) ? bound : fallback;
};

const valueField = (key: 'min_value' | 'max_value', entityPath: string) => {
  const modeType = `${key}_mode`;
  const attrType = `${toCamel(key)}Attribute`;
  // Its attribute stood beside it, as max_value_attribute.
  const boundOf = (c: LovelaceConfig): unknown => {
    const value = valueOf(c[key]);
    const attribute = c[`${key}_attribute`];
    return value !== c[key] && attribute ? { ...mapOf(value), attribute } : value;
  };
  const modeFields = valueModeField(modeType, boundOf, (_config, v) => ({ [key]: v }), key);
  return {
    ...modeFields,
    // The selector carries the option name; the inputs under it go unlabelled.
    [modeType]: { ...modeFields[modeType], labelKey: SHARED_VALUE_LABEL[key] },
    [key]: EditorFieldsType.number(key, {
      noLabel: true,
      showIf: (c: LovelaceConfig) => valueSourceOf(boundOf(c)) === 'standard',
      // Empty until the user types one: the greyed hint is the range in use.
      placeholder: (c: LovelaceConfig, negotiated: Config) => String(unsetBoundOf(c, negotiated, key)),
      virtual: true,
      resolveVirtual: (c: LovelaceConfig) => (is.number(c[key]) ? c[key] : ''),
      onVirtualChange: (value: number | '', config: LovelaceConfig) => ({
        ...config,
        [key]: is.number(value) ? value : undefined,
      }),
    }),
    [entityPath]: EditorFieldsType.entity(entityPath, {
      noLabel: true,
      virtual: true,
      showIf: (c: LovelaceConfig) => valueSourceOf(boundOf(c)) === 'entity',
      resolveVirtual: (c: LovelaceConfig) => entityOf(boundOf(c) as ValueConfig) ?? '',
      onVirtualChange: (value: string, config: LovelaceConfig) => ({
        ...config,
        [key]: withEntity(mapOf(boundOf(config)), value || ''),
      }),
    }),
    [`${key}.attribute`]: EditorFieldsType.select(`${key}.attribute`, {
      type: attrType,
      selectorOf: entityPath,
      labelKey: LABEL_ATTRIBUTE,
      showIf: (c: LovelaceConfig) => is.nonEmptyString(entityOf(c[key] as ValueConfig)),
    }),
    [`${key}.jinja`]: EditorFieldsType.tpl(`${key}.jinja`, {
      noLabel: true,
      helper: true,
      helperKey: 'returns_number',
      showIf: (c: LovelaceConfig) => valueSourceOf(c[key]) === 'jinja',
    }),
  };
};

const valueRangeFields = () => ({
  ...valueField('min_value', MIN_VALUE_ENTITY_PATH),
  ...valueField('max_value', MAX_VALUE_ENTITY_PATH),
});

// Shared by watermark.low/high and alert_when.above/below.
const nestedValueField = (
  parentKey: string,
  key: string,
  entityPath: string,
  isEnabled: (c: LovelaceConfig) => boolean,
  defaultVal?: number,
  nestedUnder?: string,
  // eslint-disable-next-line max-params -- 4 required + 2 defaulted trailing.
) => {
  // Dot form: groups the translation with its sibling low_toggle/above.
  const modeType = `${parentKey}.${key}_mode`;
  const attrType = `${toCamel(`${parentKey}_${key}`)}Attribute`;
  const entityFieldName = `${parentKey}.${key}_entity`;
  // With nestedUnder (watermark), reads accept the short form and writes
  // always wrap it, keeping siblings (see isMarkOverride).
  const readValue = (c: LovelaceConfig): ValueConfig => {
    const raw = mapOf(c[parentKey])[key];
    return valueOf(nestedUnder ? markInner(raw as WatermarkMark) : raw) as ValueConfig;
  };
  const writeValue = (c: LovelaceConfig, newValue: unknown) => {
    if (!nestedUnder) return { ...mapOf(c[parentKey]), [key]: newValue };
    const raw = mapOf(c[parentKey])[key];
    const wrapper = isMarkOverride(raw as WatermarkMark) ? mapOf(raw) : {};
    return { ...mapOf(c[parentKey]), [key]: { ...wrapper, [nestedUnder]: newValue } };
  };
  const source = (c: LovelaceConfig) => valueSourceOf(readValue(c));
  return {
    ...valueModeField(modeType, readValue, (c, v) => ({ [parentKey]: writeValue(c, v) }), `${parentKey}_${key}`, {
      showIf: isEnabled,
      standardDefault: defaultVal,
    }),
    [`${parentKey}.${key}`]: EditorFieldsType.number(`${parentKey}.${key}`, {
      showIf: (c: LovelaceConfig) => isEnabled(c) && source(c) === 'standard',
      // defaultVal is a number for watermark only (alert_when has none).
      ...(is.number(defaultVal) && { placeholder: () => String(defaultVal) }),
      // nestedUnder: the value sits past what the generic dot-path field
      // resolves.
      ...(nestedUnder && {
        virtual: true,
        resolveVirtual: (c: LovelaceConfig) => (is.number(readValue(c)) ? readValue(c) : ''),
        onVirtualChange: (value: number, config: LovelaceConfig) => ({
          ...config,
          [parentKey]: writeValue(config, value),
        }),
      }),
    }),
    [entityFieldName]: EditorFieldsType.entity(entityFieldName, {
      virtual: true,
      noLabel: true,
      showIf: (c: LovelaceConfig) => isEnabled(c) && source(c) === 'entity',
      resolveVirtual: (c: LovelaceConfig) => entityOf(readValue(c)) ?? '',
      onVirtualChange: (value: string, config: LovelaceConfig) => ({
        ...config,
        [parentKey]: writeValue(config, value ? withEntity(readValue(config) as object, value) : defaultVal),
      }),
    }),
    [`${parentKey}.${key}_attribute`]: EditorFieldsType.select(`${parentKey}.${key}_attribute`, {
      type: attrType,
      virtual: true,
      selectorOf: entityPath,
      labelKey: LABEL_ATTRIBUTE,
      showIf: (c: LovelaceConfig) =>
        isEnabled(c) && source(c) === 'entity' && is.nonEmptyString(entityOf(readValue(c))),
      resolveVirtual: (c: LovelaceConfig) => attributeOf(readValue(c)) ?? '',
      onVirtualChange: (value: string, config: LovelaceConfig) => ({
        ...config,
        [parentKey]: writeValue(config, { ...(readValue(config) as object), attribute: value || undefined }),
      }),
    }),
    // Virtual: the template sits too deep for the generic nested-field
    // machinery.
    [`${parentKey}_${key}_jinja`]: EditorFieldsType.tpl(`${parentKey}_${key}_jinja`, {
      noLabel: true,
      virtual: true,
      helper: true,
      helperKey: 'returns_number',
      showIf: (c: LovelaceConfig) => isEnabled(c) && source(c) === 'jinja',
      resolveVirtual: (c: LovelaceConfig) => jinjaOf(readValue(c)) ?? '',
      onVirtualChange: (value: string, config: LovelaceConfig) => ({
        ...config,
        [parentKey]: writeValue(config, { jinja: value }),
      }),
    }),
  };
};

// A duration string ("2h") under parentKey as a number+unit pair, shared by
// peak_marker.window and trend_indicator.window (showIf decides which).
const durationFields = (parentKey: string, key: string, showIf: (c: LovelaceConfig) => boolean) => {
  const fullKey = `${parentKey}.${key}`;
  const parsed = (c: LovelaceConfig) => parseDuration(mapOf(c[parentKey])[key]);
  return {
    [fullKey]: {
      name: fullKey,
      type: (c: LovelaceConfig) => `duration:${parsed(c).unit}`,
      virtual: true,
      labelKey: 'window',
      width: 'grow',
      showIf,
      resolveVirtual: (c: LovelaceConfig) => parsed(c).value,
      onVirtualChange: (value: number, config: LovelaceConfig) => ({
        ...config,
        [parentKey]: { ...mapOf(config[parentKey]), [key]: serializeDuration(value, parsed(config).unit) },
      }),
    },
    [`${fullKey}_unit`]: {
      name: `${fullKey}_unit`,
      type: 'duration_unit',
      virtual: true,
      noLabel: true,
      required: true,
      isInGroup: 'length-unit',
      width: '90px',
      showIf,
      resolveVirtual: (c: LovelaceConfig) => parsed(c).unit,
      onVirtualChange: (unit: string, config: LovelaceConfig) => ({
        ...config,
        [parentKey]: { ...mapOf(config[parentKey]), [key]: serializeDuration(parsed(config).value, unit) },
      }),
    },
  };
};

// Simple (array) vs Advanced (Jinja string) toggle, shared by bar_effect_mode
// and hide_mode; the shape left behind is restored from its own draft.
const arrayOrJinjaModeField = (key: string) => {
  const modeType = `${key}_mode`;
  const arrayDraftKey = `_${key}_array_draft`;
  const jinjaDraftKey = `_${key}_jinja_draft`;
  return {
    [modeType]: {
      name: modeType,
      type: modeType,
      virtual: true,
      resolveVirtual: (c: LovelaceConfig) => (is.nonEmptyString(c[key]) ? 'advanced' : 'simple'),
      onVirtualChange: (mode: 'simple' | 'advanced', config: LovelaceConfig) => {
        const current = config[key];
        const arrayDraft = is.array(current) ? current : config[arrayDraftKey];
        const jinjaDraft = is.nonEmptyString(current) ? current : config[jinjaDraftKey];
        return {
          ...config,
          [key]: mode === 'advanced' ? jinjaDraft || '{{ }}' : (arrayDraft ?? []),
          [arrayDraftKey]: mode === 'advanced' ? arrayDraft : undefined,
          [jinjaDraftKey]: mode === 'advanced' ? undefined : jinjaDraft,
        };
      },
    },
  };
};

export { valueRangeFields, nestedValueField, durationFields, arrayOrJinjaModeField };
