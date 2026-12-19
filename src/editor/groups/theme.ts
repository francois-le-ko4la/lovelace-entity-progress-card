import { HA_CONTEXT } from '../../utils/parameters.js';
import { is } from '../../utils/common-checks.js';
import { type LovelaceConfig } from '../../utils/types.js';
import {
  HAS_EFFECT,
  hasStraightBar,
  densityCapsXlarge,
  iconAnimationOf,
  isVerticalLayout,
} from '../../card/config/schema.js';
import {
  EditorFieldsType,
  LABEL_POSITION,
  LABEL_COLOR,
  LABEL_SIZE,
  LABEL_SINGLE_LINE,
  TITLE,
  cardVariant,
} from '../fields/base.js';
import {
  circularBackgroundField,
  barSegmentsField,
  barRingFields,
  barScaleField,
  centerZeroFields,
} from '../fields/misc.js';
import { arrayOrJinjaModeField } from '../fields/value.js';
import { themeMaxWidthFields, contentOrderField } from './layout.js';
import { hideChipsItems } from './general.js';

// Mode chips make the preset/custom either/or explicit (custom_theme wins).
// CF5 - issue (major) resolved - the inactive side is parked in a `_` draft.
const themeModeFields = (template: boolean) =>
  template
    ? // No custom_theme on Template (no min/max to project zones onto): a plain
      // select of percent: true themes.
      {
        theme: {
          name: 'theme',
          type: 'theme_percent_only',
        },
      }
    : {
        theme_mode: {
          name: 'theme_mode',
          type: 'theme_mode',
          labelKey: 'theme',
          virtual: true,
          // is.array, not nonEmptyArray: a fresh custom mode starts as [].
          resolveVirtual: (c: LovelaceConfig) => (is.array(c.custom_theme) ? 'custom' : 'preset'),
          onVirtualChange: (mode: 'custom' | 'preset', config: LovelaceConfig) => {
            const wantsCustom = mode === 'custom';
            const nextTheme = wantsCustom ? undefined : (config._theme_draft ?? config.theme);
            return {
              ...config,
              theme: nextTheme,
              _theme_draft: wantsCustom ? (config.theme ?? config._theme_draft) : undefined,
              custom_theme: wantsCustom ? (config._custom_theme_draft ?? config.custom_theme ?? []) : undefined,
              _custom_theme_draft: wantsCustom ? undefined : (config.custom_theme ?? config._custom_theme_draft),
            };
          },
        },
        theme: EditorFieldsType.select('theme', {
          showIf: (c: LovelaceConfig) => !is.array(c.custom_theme),
        }),
        custom_theme: {
          name: 'custom_theme',
          type: 'custom_theme_editor',
          showIf: (c: LovelaceConfig) => is.array(c.custom_theme),
        },
      };

const themeColorModeFields = (template: boolean) =>
  template
    ? {
        // No interpolate/custom_theme on Template: showIf only checks theme.
        bar_color_mode: EditorFieldsType.select('bar_color_mode', {
          showIf: (c: LovelaceConfig) => !is.nullish(c.theme),
        }),
      }
    : {
        bar_color_mode: EditorFieldsType.select('bar_color_mode', {
          showIf: HAS_EFFECT.barColorMode,
          width: 'full',
        }),
        interpolate: EditorFieldsType.toggle('interpolate', {
          showIf: HAS_EFFECT.interpolate,
          width: 'full',
        }),
      };

const themeCardOnlyFields = (template: boolean, badge: boolean) =>
  badge
    ? {}
    : {
        // Virtual: icon_animation is an enum | { effect, jinja }
        // (enumOrJinjaTrigger); this select reads/writes `effect` in both.
        icon_animation: EditorFieldsType.select('icon_animation', {
          virtual: true,
          // Template's icon is a full-width Jinja textarea, no row partner.
          width: template ? 'full' : 'half',
          resolveVirtual: (c: LovelaceConfig) => iconAnimationOf(c.icon_animation).effect ?? '',
          onVirtualChange: (value: string, config: LovelaceConfig) =>
            is.plainObject(config.icon_animation)
              ? { ...config, icon_animation: { ...config.icon_animation, effect: value || undefined } }
              : { ...config, icon_animation: value || undefined },
        }),
        // Switches icon_animation between its enum and { effect, jinja } form:
        // on, the jinja condition replaces automatic entity-based detection.
        icon_animation_mode: {
          name: 'icon_animation_mode',
          type: 'icon_animation_mode',
          target: 'icon_animation',
          labelKey: 'trigger',
          virtual: true,
          resolveVirtual: (c: LovelaceConfig) => (is.plainObject(c.icon_animation) ? 'template' : 'auto'),
          onVirtualChange: (mode: 'auto' | 'template', config: LovelaceConfig) => {
            const current = config.icon_animation;
            const { effect, jinja: currentJinja } = iconAnimationOf(current);
            return {
              ...config,
              icon_animation:
                mode === 'template'
                  ? { effect, jinja: currentJinja || config._icon_animation_jinja_draft || '{{ }}' }
                  : effect || undefined,
              _icon_animation_jinja_draft:
                mode === 'template' ? undefined : (currentJinja ?? config._icon_animation_jinja_draft),
            };
          },
        },
        icon_animation_jinja: EditorFieldsType.tpl('icon_animation_jinja', {
          target: 'icon_animation',
          virtual: true,
          noLabel: true,
          helper: true,
          showIf: (c: LovelaceConfig) => is.plainObject(c.icon_animation),
          resolveVirtual: (c: LovelaceConfig) => iconAnimationOf(c.icon_animation).jinja ?? '',
          onVirtualChange: (value: string, config: LovelaceConfig) => ({
            ...config,
            icon_animation: { effect: iconAnimationOf(config.icon_animation).effect, jinja: value || '' },
          }),
        }),
        ...circularBackgroundField(),
        bar_group: EditorFieldsType.sectionLabel('bar_group', { labelKey: 'shared.bar' }),
        bar_position: EditorFieldsType.select('bar_position', {
          // compact is the most restrictive (applyDensityConstraints) and wins;
          // compact_below only differs from below when horizontal.
          type: (c: LovelaceConfig) =>
            c.density === 'compact'
              ? 'bar_position_density_compact'
              : c.density === 'single_column'
                ? 'bar_position_column'
                : isVerticalLayout(c)
                  ? 'bar_position_no_compact_below'
                  : 'bar_position',
          labelKey: LABEL_POSITION,
          width: 'half',
          showIf: (c: LovelaceConfig) => c.density !== 'single_line',
        }),
      };

// Not on a badge: both are deleted from its schema (YamlSchemaFactory.badge).
const themeSingleLineShadowFields = (badge: boolean) =>
  badge
    ? {}
    : {
        // Full width: text_effect shows alone under 'background', and a lone
        // half-width field would leave a hole.
        bar_single_line: EditorFieldsType.toggle('bar_single_line', {
          labelKey: LABEL_SINGLE_LINE,
          showIf: HAS_EFFECT.barSingleLine,
        }),
        text_effect: EditorFieldsType.select('text_effect', { showIf: HAS_EFFECT.textEffect }),
      };

// What the color pickers give way to: a custom theme counts from the moment
// it is entered, zones or not (unlike HAS_EFFECT.barColorMode).
const themeActive = (c: LovelaceConfig) => !is.nullish(c.theme) || is.array(c.custom_theme);

const themeBarSizingFields = (template: boolean, badge: boolean) => {
  return {
    // A badge's bar_position sits here, not in themeCardOnlyFields.
    ...(badge
      ? {
          bar_group: EditorFieldsType.sectionLabel('bar_group', { labelKey: 'shared.bar' }),
          bar_position: EditorFieldsType.select('bar_position', {
            type: 'bar_position_badge',
            labelKey: LABEL_POSITION,
            width: 'half',
          }),
        }
      : {}),
    bar_orientation: EditorFieldsType.select('bar_orientation', {
      // Badges have no layout/bar_position besides the ring: no 'up'.
      type: (c: LovelaceConfig) => {
        if (!hasStraightBar(c)) return 'bar_orientation_ring';
        if (c.density === 'single_column') return 'bar_orientation_upright';
        return !badge && HAS_EFFECT.barOrientationUp(c) ? 'bar_orientation' : 'bar_orientation_no_up';
      },
      width: 'half',
    }),
    bar_size: EditorFieldsType.select('bar_size', {
      labelKey: LABEL_SIZE,
      type: (c: LovelaceConfig) => (badge || densityCapsXlarge(c) ? 'bar_size_no_xlarge' : 'bar_size'),
      width: 'half',
      // Shown, it pairs with bar_segments: bar_single_line/text_effect need the
      // positions where it hides.
      showIf: HAS_EFFECT.barSize,
    }),
    bar_color: EditorFieldsType.templateOrType('bar_color', template, 'color_state_default', {
      // One 'Color' label everywhere: the panel says which color.
      labelKey: LABEL_COLOR,
      showIf: (c: LovelaceConfig) => !themeActive(c),
      // Full-width once bar_size (its row partner) hides.
      ...(template ? { helper: true, helperKey: 'color' } : { width: 'half' }),
    }),
    ...themeSingleLineShadowFields(badge),
    ...barSegmentsField(),
    ...barRingFields(),
  };
};

// Simple (chips) vs Advanced (Jinja), shared by theme() and buildFeature().
const barEffectFields = () => ({
  ...arrayOrJinjaModeField('bar_effect'),
  bar_effect_chips: EditorFieldsType.select('bar_effect_chips', {
    type: 'effect_chips',
    target: 'bar_effect',
    showIf: (c: LovelaceConfig) => !is.nonEmptyString(c.bar_effect),
  }),
  bar_effect: EditorFieldsType.tpl('bar_effect', {
    noLabel: true,
    helper: true,
    showIf: (c: LovelaceConfig) => is.nonEmptyString(c.bar_effect),
  }),
});

const theme = (template: boolean, badge: boolean) => {
  return {
    title: TITLE.theme,
    icon: HA_CONTEXT.icons.listBox,
    fields: {
      ...themeModeFields(template),
      ...themeColorModeFields(template),
      icon_group: EditorFieldsType.sectionLabel('icon_group', { labelKey: 'icon' }),
      // Half-width to pair with `color`, whether or not it is showing.
      icon: EditorFieldsType.templateOrType('icon', template, 'icon', {
        ...(template
          ? // Under the icon_group heading, which already says 'Icon'.
            { helper: true, noLabel: true }
          : {
              width: 'half',
            }),
      }),
      color: EditorFieldsType.templateOrType('color', template, 'color_state_default', {
        labelKey: LABEL_COLOR,
        showIf: (c: LovelaceConfig) => !themeActive(c),
        ...(template ? { helper: true } : { width: 'half' }),
      }),
      ...themeCardOnlyFields(template, badge),
      ...themeBarSizingFields(template, badge),
      // Not on Template: percent comes from Jinja, so the min-max mapping would
      // silently do nothing (#111).
      ...(!template ? barScaleField() : {}),
      ...themeMaxWidthFields(badge),
      reverse_secondary_info_row: EditorFieldsType.toggle('reverse_secondary_info_row', {
        showIf: HAS_EFFECT.reverseSecondaryInfoRow,
      }),
      // Not gated on bar_color_mode: themeDivergingGradient supports both.
      ...centerZeroFields(),
      ...barEffectFields(),
      ...contentOrderField(template, badge),
      // ── Hide ─────────────────────────────────────────────────────────────
      ...arrayOrJinjaModeField('hide'),
      hide_chips: EditorFieldsType.select('hide_chips', {
        type: 'hide_chips',
        target: 'hide',
        showIf: (c: LovelaceConfig) => !is.nonEmptyString(c.hide),
        items: hideChipsItems(cardVariant(template, badge)),
        // Meaningless once unit is hidden: drop the stale values.
        onChange: (_value: unknown, config: LovelaceConfig) =>
          is.array(config.hide) && config.hide.includes('unit')
            ? { ...config, unit_spacing: undefined, unit_position: undefined }
            : config,
      }),
      hide: EditorFieldsType.tpl('hide', {
        noLabel: true,
        helper: true,
        showIf: (c: LovelaceConfig) => is.nonEmptyString(c.hide),
      }),
    },
  };
};

export { themeModeFields, themeColorModeFields, themeActive, barEffectFields, theme };
