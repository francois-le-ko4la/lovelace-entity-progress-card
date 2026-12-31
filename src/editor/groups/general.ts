import { HA_CONTEXT } from '../../utils/parameters.js';
import { is, mapOf, textOf } from '../../utils/common-checks.js';
import type { LovelaceConfig, Config } from '../../utils/types.js';
import { schemaOptions, hasBarStack, type SchemaVariant } from '../../card/config/schema.js';
import { isTimerEntity } from '../../card/values/ha-state.js';
import {
  EditorFieldsType,
  LABEL_ATTRIBUTE,
  effectiveEntity,
  TITLE,
  LABEL_POSITION,
  HIDE_DISPLAY_ORDER,
} from '../fields/base.js';
import { multilineField } from '../fields/misc.js';
import { valueRangeFields } from '../fields/value.js';
import { keepOwnAttribute } from '../data/entity-attribute.js';

// disable_unit is deprecated and folded into hide; the check only matters for a
// legacy raw config before that fold round-trips through the editor.
const unitSpacingShown = (c: LovelaceConfig) => !(c.disable_unit || (is.array(c.hide) && c.hide.includes('unit')));

// Cleared, a feature falls back to its tile's entity.
const entityField = (opts: Record<string, unknown>) => {
  const settle = (c: LovelaceConfig) => keepOwnAttribute(c, effectiveEntity(c));
  return EditorFieldsType.entity('entity', {
    labelKey: 'shared.ent',
    onChange: (_value: unknown, config: LovelaceConfig) => settle(config),
    onClear: settle,
    ...opts,
  });
};

const general = (template: boolean) => ({
  flat: true,
  fields: {
    entity: entityField({ required: !template }),
    // Opt-in forced resubscribe every second (issue #127), for a ticking
    // countdown: a now()-driven Jinja field already refreshes each minute.
    ...(template
      ? {
          fast_refresh: EditorFieldsType.toggle('fast_refresh', {
            showIf: (c: LovelaceConfig) => Boolean(c.entity),
          }),
        }
      : {
          attribute: EditorFieldsType.select('attribute', {
            type: 'attribute',
            selectorOf: 'entity',
            labelKey: LABEL_ATTRIBUTE,
            showIf: (c: LovelaceConfig) => Boolean(effectiveEntity(c)),
          }),
          bar_stack_mode: {
            name: 'bar_stack_mode',
            type: 'bar_stack_mode',
            virtual: true,
            showIf: hasBarStack,
            resolveVirtual: (c: LovelaceConfig) => mapOf(c.bar_stack).mode ?? 'stacked',
            onVirtualChange: (mode: 'stacked' | 'proportional' | 'net', config: LovelaceConfig) => ({
              ...config,
              bar_stack: { ...mapOf(config.bar_stack), mode },
            }),
          },
          // CF5 - issue (major) resolved - a flat 'bar_stack' name was reset to
          // [] on every render by the resolver; the dot-path avoids that.
          'bar_stack.entities': {
            name: 'bar_stack.entities',
            type: 'bar_stack_editor',
          },
        }),
  },
});

const content = (template: boolean, badge: boolean) => ({
  title: TITLE.content,
  icon: HA_CONTEXT.icons.textShort,
  fields: {
    ...(template
      ? {
          name: EditorFieldsType.tpl('name'),
          secondary: EditorFieldsType.tpl('secondary'),
          ...multilineField(badge),
          percent: EditorFieldsType.tpl('percent'),
        }
      : {
          name: EditorFieldsType.entityName('name', { context: { entity: 'entity' } }),
          name_info: EditorFieldsType.tpl('name_info', {
            helper: true,
          }),
          decimal: EditorFieldsType.decimal('decimal', {
            width: 'half',
            placeholder: (_c: LovelaceConfig, neg: Config) => textOf(neg?.resolvedDecimal),
          }),
          unit: EditorFieldsType.text('unit', {
            width: 'half',
            placeholder: (_c: LovelaceConfig, neg: Config) => (neg?.resolvedUnit as string) ?? '',
          }),
          unit_position: EditorFieldsType.select('unit_position', {
            type: 'unit_position',
            labelKey: LABEL_POSITION,
            width: 'half',
            showIf: unitSpacingShown,
          }),
          unit_spacing: EditorFieldsType.select('unit_spacing', {
            type: 'unit_spacing',
            width: 'half',
            showIf: unitSpacingShown,
          }),
          value_compact: EditorFieldsType.toggle('value_compact'),
          value_sign: EditorFieldsType.toggle('value_sign'),
          ...valueRangeFields(),
          state_content: EditorFieldsType.stateContent('state_content', { context: { filter_entity: 'entity' } }),
          custom_info: EditorFieldsType.tpl('custom_info', {
            helper: true,
          }),
          ...multilineField(badge),
          reverse: EditorFieldsType.toggle('reverse', {
            showIf: (c: LovelaceConfig) => isTimerEntity(effectiveEntity(c)),
          }),
        }),
  },
});

// The schema's own hide list for the variant (Template rejects 'unit', badges
// lack 'shape'); only the order is the editor's.
const hideChipsItems = (variant: SchemaVariant): string[] => {
  const allowed = new Set(schemaOptions(variant, 'hide'));
  return HIDE_DISPLAY_ORDER.filter((item) => allowed.has(item));
};

const ACTION_PREFIXES = ['', 'icon_'];
const ACTION_GESTURES = ['tap', 'hold', 'double_tap'];

// `iconActions`: the icon's own gestures, and the "+" picker entries that
// would offer them back. Off for a badge and for a Multi Feature row, whose
// icon is too small (YamlSchemaFactory.multiFeatureRow drops them too).
const interactions = (badge: boolean, iconActions = !badge) => {
  // isActive: negotiated action differs from 'none'. isRevealed: added via the
  // "+" picker (_visible_actions). Boolean(...): resolveVirtual only has the
  // raw config, where an absent key would read as active.
  const isActive = (key: string) => (_: LovelaceConfig, n: Config) => {
    const { action } = mapOf(n?.[key]);
    return Boolean(action) && action !== 'none';
  };
  const isRevealed = (key: string) => (c: LovelaceConfig) =>
    is.array(c._visible_actions) && c._visible_actions.includes(key);
  const isShown = (key: string) => (c: LovelaceConfig, n: Config) => isRevealed(key)(c) || isActive(key)(c, n);
  const actions = (iconActions ? ACTION_PREFIXES : ['']).flatMap((prefix) =>
    ACTION_GESTURES.map((gesture) => ({
      key: `${prefix}${gesture}_action`,
      labelKey: `action.${prefix}${gesture}`,
      optional: gesture !== 'tap',
    })),
  );
  const optionalKeys = actions.filter(({ optional }) => optional).map(({ key }) => key);
  // Hidden = neither active nor revealed. n defaults to c: resolveVirtual
  // has no negotiated, unlike showIf.
  const hiddenKeys = (c: LovelaceConfig, n: Config = c as unknown as Config) =>
    optionalKeys.filter((k) => !isShown(k)(c, n));
  return {
    title: TITLE.interaction,
    icon: HA_CONTEXT.icons.gestureTapHold,
    fields: {
      ...Object.fromEntries(
        actions.map(({ key, labelKey, optional }) => [
          key,
          EditorFieldsType.action(key, optional ? { labelKey, showIf: isShown(key) } : { labelKey }),
        ]),
      ),
      action_picker: {
        name: 'action_picker',
        type: 'action_picker',
        virtual: true,
        items: optionalKeys,
        showIf: (c: LovelaceConfig, n: Config) => hiddenKeys(c, n).length > 0,
        resolveVirtual: (c: LovelaceConfig) => ({
          visible: is.array(c._visible_actions) ? c._visible_actions : [],
          hidden: hiddenKeys(c),
        }),
        onVirtualChange: (value: string[], config: LovelaceConfig) => ({ ...config, _visible_actions: value }),
      },
    },
  };
};

export { entityField, general, content, hideChipsItems, interactions };
