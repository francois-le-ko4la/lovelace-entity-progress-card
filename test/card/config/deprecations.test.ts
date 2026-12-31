import { test, describe, mock } from 'node:test';
import assert from 'node:assert/strict';
import {
  CardConfigHelper,
  TemplateConfigHelper,
  MultiCardConfigHelper,
  deprecatedOptionsOf,
  type BaseConfigHelper,
} from '../../../src/card/config/config-helpers.js';
import { migrateDeprecatedConfig } from '../../../src/editor/data/config-flow.js';
import type { LovelaceConfig } from '../../../src/utils/types.js';

// Characterization of every deprecated option as of 1.6.5-rc5: literal
// expectations, so moving the migrations cannot change them silently.
const ENTITY = 'sensor.test';
const LOW = 'sensor.low';
const CAP = 'sensor.cap';
const EXTRA = 'sensor.extra';
const LIGHT = 'light.x';
const BRIGHTNESS = 'brightness';
const LEVEL = 'level';
const VIEW_PATH = '/lovelace/1';
const asConfig = (raw: Record<string, unknown>) => structuredClone(raw) as unknown as LovelaceConfig;
// Drops the keys a migration sets to undefined, as a YAML dump would.
const plain = (config: unknown): unknown => JSON.parse(JSON.stringify(config));

const NOTICES: Record<string, string> = {
  watermark_low_entity_id:
    'ENTITY-PROGRESS-CARD - watermark.low: <entity id> is deprecated and will be removed in a future release. Please migrate to watermark.low: { entity: <entity id>, attribute: <optional> }. Your configuration was automatically migrated for this session.',
  watermark_low_as_low_color_disable_low:
    'ENTITY-PROGRESS-CARD - watermark.low_as/low_color/disable_low are deprecated and will be removed in a future release. Please migrate to watermark.low: { value: ..., as, color } or watermark.low: false. Your configuration was automatically migrated for this session.',
  watermark_high_as_high_color_disable_high:
    'ENTITY-PROGRESS-CARD - watermark.high_as/high_color/disable_high are deprecated and will be removed in a future release. Please migrate to watermark.high: { value: ..., as, color } or watermark.high: false. Your configuration was automatically migrated for this session.',
  max_value_entity_id:
    'ENTITY-PROGRESS-CARD - max_value: <entity id> is deprecated and will be removed in a future release. Please migrate to max_value: { entity: <entity id>, attribute: <optional> }. Your configuration was automatically migrated for this session.',
  disable_unit:
    "ENTITY-PROGRESS-CARD - disable_unit is deprecated and will be removed in a future release. Please migrate to hide: ['unit', ...]. Your configuration was automatically migrated for this session.",
  text_shadow:
    "ENTITY-PROGRESS-CARD - text_shadow is deprecated and will be removed in a future release. Please migrate to text_effect: 'shadow'. Your configuration was automatically migrated for this session.",
  additions:
    "ENTITY-PROGRESS-CARD - additions is deprecated and will be removed in a future release. Please migrate to bar_stack: { mode: 'proportional', entities: [...] }. Your configuration was automatically migrated for this session.",
  icon_animation_none:
    'ENTITY-PROGRESS-CARD - icon_animation: none is deprecated and will be removed in a future release. Simply omit the option — an unset icon_animation already means no animation. Your configuration was automatically migrated for this session.',
  navigate_to_option:
    "ENTITY-PROGRESS-CARD - navigate_to option is deprecated and has been removed. End of support in 1.6.7: use the editor's Migrate config button before then.",
  show_more_info_option:
    "ENTITY-PROGRESS-CARD - show_more_info option is deprecated and has been removed. End of support in 1.6.7: use the editor's Migrate config button before then.",
  theme_battery:
    "ENTITY-PROGRESS-CARD - theme: battery is deprecated. Please migrate to theme: optimal_when_high. End of support in 1.6.7: use the editor's Migrate config button before then.",
  value_position:
    'ENTITY-PROGRESS-CARD - value_position is deprecated and will be removed in a future release. A Multi row is a whole card now and uses its own reverse_secondary_info_row. Your configuration was automatically migrated for this session.',
  show_value:
    'ENTITY-PROGRESS-CARD - show_value is deprecated and will be removed in a future release. A Multi row is a whole card now - icon, name, value and bar. Your rows were migrated to the hide list that keeps their previous look; adjust it to show more. Your configuration was automatically migrated for this session.',
};

const FIXTURES: Record<string, Record<string, unknown>> = {
  watermark_entity: { entity: ENTITY, watermark: { low: LOW, low_attribute: LEVEL, high: 80 } },
  watermark_keys: { entity: ENTITY, watermark: { low: 20, low_color: 'red', low_as: 'line', disable_high: true } },
  max_value: { entity: ENTITY, max_value: CAP, max_value_attribute: LEVEL },
  disable_unit: { entity: ENTITY, disable_unit: true, hide: ['icon'] },
  text_shadow: { entity: ENTITY, text_shadow: true },
  additions: { entity: ENTITY, additions: [{ entity: EXTRA }] },
  icon_animation: { entity: ENTITY, icon_animation: 'none' },
  native_scale: { entity: LIGHT, attribute: BRIGHTNESS, max_value: 255 },
  navigate_to: { entity: ENTITY, navigate_to: VIEW_PATH },
  show_more_info: { entity: ENTITY, show_more_info: false },
  theme: { entity: ENTITY, theme: 'battery' },
  value_position: { entities: [{ entity: ENTITY, value_position: 'right' }, ENTITY], value_position: 'left' },
  show_value: { entities: [{ entity: ENTITY, show_value: false }, { entity: ENTITY }], show_value: true },
  mixed_card: {
    entity: ENTITY,
    max_value: CAP,
    disable_unit: true,
    additions: [{ entity: EXTRA }],
    watermark: { low: LOW },
    text_shadow: true,
    icon_animation: 'none',
  },
  mixed_native: { entity: LIGHT, attribute: BRIGHTNESS, max_value: 255, disable_unit: true },
};

type Expected = {
  card: unknown;
  template: unknown;
  multi: unknown;
  detected: string[];
  // What a Multi logs: every row. Card and Template log fewer, see below.
  notices: string[];
  editor: unknown;
};

const EXPECTED: Record<string, Expected> = {
  watermark_entity: {
    card: { entity: ENTITY, watermark: { low: { entity: LOW, attribute: LEVEL }, high: 80 } },
    template: { entity: ENTITY, watermark: { low: { entity: LOW, attribute: LEVEL }, high: 80 } },
    multi: { entity: ENTITY, watermark: { low: { entity: LOW, attribute: LEVEL }, high: 80 } },
    detected: ['watermark'],
    notices: ['watermark_low_entity_id'],
    editor: { entity: ENTITY, watermark: { low: { entity: LOW, attribute: LEVEL }, high: 80 } },
  },
  watermark_keys: {
    card: { entity: ENTITY, watermark: { low: { value: 20, as: 'line', color: 'red' }, high: false } },
    template: { entity: ENTITY, watermark: { low: { value: 20, as: 'line', color: 'red' }, high: false } },
    multi: { entity: ENTITY, watermark: { low: { value: 20, as: 'line', color: 'red' }, high: false } },
    detected: ['watermark'],
    notices: ['watermark_low_as_low_color_disable_low', 'watermark_high_as_high_color_disable_high'],
    editor: { entity: ENTITY, watermark: { low: { value: 20, as: 'line', color: 'red' }, high: false } },
  },
  max_value: {
    card: { entity: ENTITY, max_value: { entity: CAP, attribute: LEVEL } },
    template: { entity: ENTITY, max_value: CAP, max_value_attribute: LEVEL },
    multi: { entity: ENTITY, max_value: { entity: CAP, attribute: LEVEL } },
    detected: ['max_value'],
    notices: ['max_value_entity_id'],
    editor: { entity: ENTITY, max_value: { entity: CAP, attribute: LEVEL } },
  },
  disable_unit: {
    card: { entity: ENTITY, hide: ['icon', 'unit'] },
    template: { entity: ENTITY, disable_unit: true, hide: ['icon'] },
    multi: { entity: ENTITY, hide: ['icon', 'unit'] },
    detected: ['disable_unit'],
    notices: ['disable_unit'],
    editor: { entity: ENTITY, hide: ['icon', 'unit'] },
  },
  text_shadow: {
    card: { entity: ENTITY, text_effect: 'shadow' },
    template: { entity: ENTITY, text_effect: 'shadow' },
    multi: { entity: ENTITY, text_effect: 'shadow' },
    detected: ['text_shadow'],
    notices: ['text_shadow'],
    editor: { entity: ENTITY, text_effect: 'shadow' },
  },
  additions: {
    card: { entity: ENTITY, bar_stack: { mode: 'proportional', entities: [{ entity: EXTRA }] } },
    template: { entity: ENTITY, additions: [{ entity: EXTRA }] },
    multi: { entity: ENTITY, bar_stack: { mode: 'proportional', entities: [{ entity: EXTRA }] } },
    detected: ['additions'],
    notices: ['additions'],
    editor: { entity: ENTITY, bar_stack: { mode: 'proportional', entities: [{ entity: EXTRA }] } },
  },
  icon_animation: {
    card: { entity: ENTITY },
    template: { entity: ENTITY },
    multi: { entity: ENTITY },
    detected: ['icon_animation'],
    notices: ['icon_animation_none'],
    editor: { entity: ENTITY },
  },
  native_scale: {
    card: { entity: LIGHT, attribute: BRIGHTNESS },
    template: { entity: LIGHT, attribute: BRIGHTNESS, max_value: 255 },
    multi: { entity: LIGHT, attribute: BRIGHTNESS },
    detected: ['native_scale_max_value'],
    notices: [],
    editor: { entity: LIGHT, attribute: BRIGHTNESS },
  },
  navigate_to: {
    card: { entity: ENTITY, navigate_to: VIEW_PATH },
    template: { entity: ENTITY, navigate_to: VIEW_PATH },
    multi: { entity: ENTITY, navigate_to: VIEW_PATH },
    detected: ['navigate_to'],
    notices: ['navigate_to_option'],
    editor: { entity: ENTITY },
  },
  show_more_info: {
    card: { entity: ENTITY, show_more_info: false },
    template: { entity: ENTITY, show_more_info: false },
    multi: { entity: ENTITY, show_more_info: false },
    detected: ['show_more_info'],
    notices: ['show_more_info_option'],
    editor: { entity: ENTITY },
  },
  theme: {
    card: { entity: ENTITY, theme: 'battery' },
    template: { entity: ENTITY, theme: 'battery' },
    multi: { entity: ENTITY, theme: 'battery' },
    detected: ['theme'],
    notices: ['theme_battery'],
    editor: { entity: ENTITY, theme: 'optimal_when_high' },
  },
  value_position: {
    card: { entities: [{ entity: ENTITY, value_position: 'right' }, ENTITY], value_position: 'left' },
    template: { entities: [{ entity: ENTITY, value_position: 'right' }, ENTITY], value_position: 'left' },
    multi: {
      entities: [{ entity: ENTITY, reverse_secondary_info_row: true }, ENTITY],
      reverse_secondary_info_row: false,
    },
    detected: ['value_position'],
    notices: ['value_position'],
    editor: {
      entities: [{ entity: ENTITY, reverse_secondary_info_row: true }, ENTITY],
      reverse_secondary_info_row: false,
    },
  },
  show_value: {
    card: { entities: [{ entity: ENTITY, show_value: false }, { entity: ENTITY }], show_value: true },
    template: { entities: [{ entity: ENTITY, show_value: false }, { entity: ENTITY }], show_value: true },
    multi: {
      entities: [{ entity: ENTITY, hide: ['icon', 'name', 'secondary_info'] }, { entity: ENTITY }],
      hide: ['icon', 'name'],
    },
    detected: ['show_value'],
    notices: ['show_value'],
    editor: {
      entities: [{ entity: ENTITY, hide: ['icon', 'name', 'secondary_info'] }, { entity: ENTITY }],
      hide: ['icon', 'name'],
    },
  },
  mixed_card: {
    card: {
      entity: ENTITY,
      max_value: { entity: CAP },
      watermark: { low: { entity: LOW } },
      text_effect: 'shadow',
      hide: ['unit'],
      bar_stack: { mode: 'proportional', entities: [{ entity: EXTRA }] },
    },
    template: {
      entity: ENTITY,
      max_value: CAP,
      disable_unit: true,
      additions: [{ entity: EXTRA }],
      watermark: { low: { entity: LOW } },
      text_effect: 'shadow',
    },
    multi: {
      entity: ENTITY,
      max_value: { entity: CAP },
      watermark: { low: { entity: LOW } },
      text_effect: 'shadow',
      hide: ['unit'],
      bar_stack: { mode: 'proportional', entities: [{ entity: EXTRA }] },
    },
    detected: ['max_value', 'watermark', 'icon_animation', 'text_shadow', 'disable_unit', 'additions'],
    notices: [
      'max_value_entity_id',
      'watermark_low_entity_id',
      'icon_animation_none',
      'text_shadow',
      'disable_unit',
      'additions',
    ],
    editor: {
      entity: ENTITY,
      max_value: { entity: CAP },
      watermark: { low: { entity: LOW } },
      text_effect: 'shadow',
      hide: ['unit'],
      bar_stack: { mode: 'proportional', entities: [{ entity: EXTRA }] },
    },
  },
  mixed_native: {
    card: { entity: LIGHT, attribute: BRIGHTNESS, hide: ['unit'] },
    template: { entity: LIGHT, attribute: BRIGHTNESS, max_value: 255, disable_unit: true },
    multi: { entity: LIGHT, attribute: BRIGHTNESS, hide: ['unit'] },
    detected: ['disable_unit', 'native_scale_max_value'],
    notices: ['disable_unit'],
    editor: { entity: LIGHT, attribute: BRIGHTNESS, hide: ['unit'] },
  },
};

// Options only a Multi migrates, and only a Card-like type: the others no
// longer claim to have migrated them.
const MULTI_ONLY_NOTICES = ['value_position', 'show_value'];
const CARD_ONLY_NOTICES = ['max_value_entity_id', 'disable_unit', 'additions'];
const without = (keys: string[], dropped: string[]): string[] => keys.filter((key) => !dropped.includes(key));

const noticesOf = (helper: BaseConfigHelper, raw: Record<string, unknown>): string[] => {
  const warn = mock.method(console, 'warn', () => undefined);
  try {
    helper.config = asConfig(raw);
    return warn.mock.calls.map((call) => String(call.arguments[0])).filter((msg) => msg.includes('deprecated'));
  } finally {
    warn.mock.restore();
  }
};

const editorHelperFor = (raw: Record<string, unknown>): BaseConfigHelper =>
  'entities' in raw ? new MultiCardConfigHelper() : new CardConfigHelper();

describe('deprecated options - characterization', () => {
  test('every fixture has its expectations, and the other way round', () => {
    assert.deepEqual(Object.keys(EXPECTED), Object.keys(FIXTURES));
  });

  for (const [name, raw] of Object.entries(FIXTURES)) {
    const expected = EXPECTED[name];
    describe(name, () => {
      test('Card migration', () => {
        assert.deepEqual(plain(CardConfigHelper._customizeConfig(asConfig(raw))), expected.card);
      });
      test('Template migration', () => {
        assert.deepEqual(plain(TemplateConfigHelper._customizeConfig(asConfig(raw))), expected.template);
      });
      test('Multi migration', () => {
        assert.deepEqual(plain(MultiCardConfigHelper._customizeConfig(asConfig(raw))), expected.multi);
      });
      test('detection', () => {
        assert.deepEqual(deprecatedOptionsOf(asConfig(raw), 'multi'), expected.detected);
      });
      test('Multi console notices, text and order', () => {
        assert.deepEqual(
          noticesOf(new MultiCardConfigHelper(), raw),
          expected.notices.map((key) => NOTICES[key]),
        );
      });
      test('Card console notices', () => {
        assert.deepEqual(
          noticesOf(new CardConfigHelper(), raw),
          without(expected.notices, MULTI_ONLY_NOTICES).map((key) => NOTICES[key]),
        );
      });
      test('Template console notices', () => {
        assert.deepEqual(
          noticesOf(new TemplateConfigHelper(), raw),
          without(expected.notices, [...MULTI_ONLY_NOTICES, ...CARD_ONLY_NOTICES]).map((key) => NOTICES[key]),
        );
      });
      test('editor Migrate config', () => {
        assert.deepEqual(plain(migrateDeprecatedConfig(asConfig(raw), editorHelperFor(raw))), expected.editor);
      });
    });
  }
});
