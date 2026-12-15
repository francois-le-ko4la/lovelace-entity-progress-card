import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { assertUndefined } from '../../helpers.js';
import {
  CardConfigHelper,
  BaseConfigHelper,
  MultiRowConfigHelper,
  MultiFeatureRowConfigHelper,
} from '../../../src/card/config/config-helpers.js';
import type { LovelaceConfig } from '../../../src/utils/types.js';
import { HassProviderSingleton } from '../../../src/utils/hass-provider.js';

const TEST_ENTITY = 'sensor.test';
const CAPACITY_ENTITY = 'sensor.capacity';
const EXTRA_ENTITY = 'sensor.extra';
const THRESHOLD_ENTITY = 'sensor.threshold';
const asConfig = (raw: Record<string, unknown>) => raw as unknown as LovelaceConfig;

describe('CardConfigHelper._migrateLegacyOptions - deprecated YAML shapes', () => {
  test('bare-entity-id max_value + max_value_attribute migrate to the {entity, attribute} map', () => {
    const migrated = CardConfigHelper._migrateLegacyOptions(
      asConfig({ entity: TEST_ENTITY, max_value: CAPACITY_ENTITY, max_value_attribute: 'level' }),
    ) as { max_value?: unknown; max_value_attribute?: unknown };

    assert.deepEqual(migrated.max_value, { entity: CAPACITY_ENTITY, attribute: 'level' });
    assertUndefined(migrated.max_value_attribute);
  });

  test('a numeric max_value is left untouched (only the legacy string form migrates)', () => {
    const migrated = CardConfigHelper._migrateLegacyOptions(asConfig({ entity: TEST_ENTITY, max_value: 100 })) as {
      max_value?: unknown;
    };
    assert.equal(migrated.max_value, 100);
  });

  test('disable_unit folds into hide, deduplicated, and is itself removed', () => {
    const migrated = CardConfigHelper._migrateLegacyOptions(
      asConfig({ entity: TEST_ENTITY, disable_unit: true, hide: ['icon'] }),
    ) as { hide?: unknown; disable_unit?: unknown };

    assert.deepEqual(migrated.hide, ['icon', 'unit']);
    assertUndefined(migrated.disable_unit);
  });

  test('disable_unit is left untouched when hide is a Jinja template string', () => {
    const migrated = CardConfigHelper._migrateLegacyOptions(
      asConfig({ entity: TEST_ENTITY, disable_unit: true, hide: '{{ ["icon"] }}' }),
    ) as { hide?: unknown; disable_unit?: unknown };

    assert.equal(migrated.hide, '{{ ["icon"] }}');
    assert.equal(migrated.disable_unit, true);
  });

  test('a bare additions array migrates to bar_stack in proportional mode', () => {
    const migrated = CardConfigHelper._migrateLegacyOptions(
      asConfig({ entity: TEST_ENTITY, additions: [{ entity: EXTRA_ENTITY }] }),
    ) as { bar_stack?: unknown; additions?: unknown };

    assert.deepEqual(migrated.bar_stack, { mode: 'proportional', entities: [{ entity: EXTRA_ENTITY }] });
    assertUndefined(migrated.additions);
  });
});

describe('text_shadow migrates to text_effect', () => {
  type Migrated = { text_shadow?: unknown; text_effect?: unknown; entities?: Migrated[] };
  const migrate = (raw: Record<string, unknown>, helper = CardConfigHelper) =>
    helper._migrateLegacyOptions(asConfig({ entity: TEST_ENTITY, ...raw })) as Migrated;

  test('true becomes shadow', () => {
    const migrated = migrate({ text_shadow: true });
    assert.equal(migrated.text_effect, 'shadow');
    assertUndefined(migrated.text_shadow);
  });

  test('false is dropped', () => {
    const migrated = migrate({ text_shadow: false });
    assertUndefined(migrated.text_effect);
    assertUndefined(migrated.text_shadow);
  });

  test('a text_effect already written wins', () => {
    const migrated = migrate({ text_shadow: true, text_effect: 'halo' });
    assert.equal(migrated.text_effect, 'halo');
    assertUndefined(migrated.text_shadow);
  });

  test('Template reaches it through the base helper', () => {
    assert.equal(migrate({ text_shadow: true }, BaseConfigHelper as typeof CardConfigHelper).text_effect, 'shadow');
  });

  test('a Multi row migrates on its own', () => {
    const migrated = migrate({ entities: [{ entity: EXTRA_ENTITY, text_shadow: true }] });
    assert.equal(migrated.entities?.[0].text_effect, 'shadow');
  });
});

// EntityHelper normalizes a scaled attribute to 0-100 on its own, so a
// max_value repeating that native scale divided the fill a second time - a
// light at full brightness rendered 39%.
describe('CardConfigHelper._migrateLegacyOptions - a max_value repeating a native scale', () => {
  const migrate = (raw: Record<string, unknown>) =>
    CardConfigHelper._migrateLegacyOptions(asConfig(raw)) as { max_value?: unknown };

  test("light's 255 and media_player's 1 are dropped", () => {
    assertUndefined(migrate({ entity: 'light.x', attribute: 'brightness', max_value: 255 }).max_value);
    assertUndefined(migrate({ entity: 'media_player.x', attribute: 'volume_level', max_value: 1 }).max_value);
  });

  test("any other max_value on the same attribute is the user's own and stays", () => {
    assert.equal(migrate({ entity: 'light.x', attribute: 'brightness', max_value: 80 }).max_value, 80);
  });

  test('another attribute of the same domain is never touched', () => {
    assert.equal(migrate({ entity: 'light.x', attribute: 'color_temp_kelvin', max_value: 255 }).max_value, 255);
  });

  test('a domain with no native scale is never touched', () => {
    assert.equal(migrate({ entity: 'cover.x', attribute: 'current_position', max_value: 255 }).max_value, 255);
  });
});

// One shared shape per legacy watermark key so low/high are exercised
// symmetrically, and every stale key's removal is checked explicitly - not
// just the ones a given case happens to set.
type LegacyWatermark = { watermark?: Record<string, unknown> };
const staleKeysCleared = (watermark: Record<string, unknown> | undefined) =>
  [
    'low_attribute',
    'high_attribute',
    'low_as',
    'high_as',
    'low_color',
    'high_color',
    'disable_low',
    'disable_high',
  ].every((key) => watermark?.[key] === undefined);

describe('BaseConfigHelper._migrateWatermarkOptions - deprecated watermark shapes', () => {
  for (const side of ['low', 'high'] as const) {
    test(`bare-entity-id watermark.${side} migrates to {entity}`, () => {
      const migrated = BaseConfigHelper._migrateWatermarkOptions(
        asConfig({ watermark: { [side]: THRESHOLD_ENTITY } }),
      ) as LegacyWatermark;

      assert.deepEqual(migrated.watermark?.[side], { entity: THRESHOLD_ENTITY, attribute: undefined });
      assert.ok(staleKeysCleared(migrated.watermark));
    });

    test(`watermark.${side}_attribute carries over onto the migrated {entity, attribute} map`, () => {
      const migrated = BaseConfigHelper._migrateWatermarkOptions(
        asConfig({ watermark: { [side]: THRESHOLD_ENTITY, [`${side}_attribute`]: 'level' } }),
      ) as LegacyWatermark;

      assert.deepEqual(migrated.watermark?.[side], { entity: THRESHOLD_ENTITY, attribute: 'level' });
    });

    test(`disable_${side} wins outright, even alongside a stale ${side}_color`, () => {
      const migrated = BaseConfigHelper._migrateWatermarkOptions(
        asConfig({ watermark: { [side]: 20, [`disable_${side}`]: true, [`${side}_color`]: 'red' } }),
      ) as LegacyWatermark;

      assert.equal(migrated.watermark?.[side], false);
      assert.ok(staleKeysCleared(migrated.watermark));
    });

    test(`watermark.${side}: false already-modern shorthand wins even without disable_${side}`, () => {
      const migrated = BaseConfigHelper._migrateWatermarkOptions(
        asConfig({ watermark: { [side]: false, [`${side}_color`]: 'red' } }),
      ) as LegacyWatermark;

      assert.equal(migrated.watermark?.[side], false);
    });

    test(`${side}_as/${side}_color alone wrap a raw value into the {value, as, color} override form`, () => {
      const migrated = BaseConfigHelper._migrateWatermarkOptions(
        asConfig({ watermark: { [side]: 20, [`${side}_as`]: 'percent', [`${side}_color`]: 'blue' } }),
      ) as LegacyWatermark;

      assert.deepEqual(migrated.watermark?.[side], { value: 20, as: 'percent', color: 'blue' });
    });

    test(`${side}_as alone (no color) wraps without a color key`, () => {
      const migrated = BaseConfigHelper._migrateWatermarkOptions(
        asConfig({ watermark: { [side]: 20, [`${side}_as`]: 'percent' } }),
      ) as LegacyWatermark;

      assert.deepEqual(migrated.watermark?.[side], { value: 20, as: 'percent' });
    });
  }

  test('only the side with legacy keys is touched - the other stays exactly as authored', () => {
    const migrated = BaseConfigHelper._migrateWatermarkOptions(
      asConfig({ watermark: { low: 20, high: THRESHOLD_ENTITY } }),
    ) as LegacyWatermark;

    assert.equal(migrated.watermark?.low, 20);
    assert.deepEqual(migrated.watermark?.high, { entity: THRESHOLD_ENTITY, attribute: undefined });
  });

  test('a config with no legacy watermark keys is returned untouched', () => {
    const config = asConfig({ watermark: { low: 20, high: 80 } });
    assert.equal(BaseConfigHelper._migrateWatermarkOptions(config), config);
  });

  test('a config with no watermark at all is returned untouched', () => {
    const config = asConfig({ entity: TEST_ENTITY });
    assert.equal(BaseConfigHelper._migrateWatermarkOptions(config), config);
  });
});

// Someone who wrote the new key and left the old one: the new one is what they
// meant, the old one only leaves - on the card and in Migrate config alike.
describe('a new key already written wins over its deprecated one', () => {
  test('value_position leaves an explicit reverse_secondary_info_row alone', () => {
    const migrated = BaseConfigHelper._migrateValuePosition(
      asConfig({ value_position: 'right', reverse_secondary_info_row: false }),
    );
    assert.equal(migrated.reverse_secondary_info_row, false);
    assertUndefined(migrated.value_position);
  });

  test('show_value leaves an explicit hide alone, a Jinja one included', () => {
    for (const hide of [['unit'], '{{ [] }}']) {
      const migrated = BaseConfigHelper._migrateShowValue(asConfig({ show_value: false, hide }));
      assert.deepEqual(migrated.hide, hide);
      assertUndefined(migrated.show_value);
    }
  });

  test('additions leaves an explicit bar_stack alone', () => {
    const barStack = { mode: 'stacked', entities: [{ entity: EXTRA_ENTITY }] };
    const migrated = CardConfigHelper._migrateLegacyOptions(
      asConfig({ entity: TEST_ENTITY, additions: [{ entity: CAPACITY_ENTITY }], bar_stack: barStack }),
    );
    assert.deepEqual(migrated.bar_stack, barStack);
    assertUndefined(migrated.additions);
  });

  test('a watermark side in the override shape keeps its own as, color and visibility', () => {
    const low = { value: 20, as: 'percent', color: 'blue' };
    const migrated = BaseConfigHelper._migrateWatermarkOptions(
      asConfig({ watermark: { low, low_as: 'auto', low_color: 'red', disable_low: true } }),
    );
    assert.deepEqual(migrated.watermark.low, low);
    for (const key of ['low_as', 'low_color', 'disable_low']) assertUndefined(migrated.watermark[key]);
  });
});

describe('CardConfigHelper._customizeConfig - end to end, a fully deprecated config still validates', () => {
  test('legacy max_value + additions + disable_unit together still produce a valid, migrated config', () => {
    const customized = CardConfigHelper._customizeConfig(
      asConfig({
        entity: TEST_ENTITY,
        max_value: CAPACITY_ENTITY,
        max_value_attribute: 'level',
        additions: [{ entity: EXTRA_ENTITY }],
        disable_unit: true,
      }),
    ) as { max_value?: unknown; bar_stack?: unknown; hide?: unknown; disable_unit?: unknown };

    assert.deepEqual(customized.max_value, { entity: CAPACITY_ENTITY, attribute: 'level' });
    assert.deepEqual(customized.bar_stack, { mode: 'proportional', entities: [{ entity: EXTRA_ENTITY }] });
    assert.deepEqual(customized.hide, ['unit']);
    assertUndefined(customized.disable_unit);
  });

  test('a fully legacy watermark (both sides, old low_as/high_color keys) migrates end to end', () => {
    const customized = CardConfigHelper._customizeConfig(
      asConfig({
        entity: TEST_ENTITY,
        watermark: { low: 20, low_as: 'percent', high: 80, high_color: 'orange', disable_low: false },
      }),
    ) as LegacyWatermark;

    assert.deepEqual(customized.watermark?.low, { value: 20, as: 'percent' });
    assert.deepEqual(customized.watermark?.high, { value: 80, color: 'orange' });
    assert.ok(staleKeysCleared(customized.watermark));
  });
});

// The negotiated config cannot answer this on its own: max_value carries a
// schema default, so a defaulted field and a written one parse identically.
// A counter/number reads its own min/max otherwise, and used to read nothing
// else at all (#143).
describe('BaseConfigHelper.wasSetByUser - telling a written option from a defaulted one', () => {
  const helperFor = (raw: Record<string, unknown>) => {
    const helper = new CardConfigHelper();
    helper.config = asConfig(raw);
    return helper;
  };

  test('an option the user wrote is reported as theirs', () => {
    const helper = helperFor({ entity: TEST_ENTITY, min_value: 0, max_value: 1000 });
    assert.equal(helper.wasSetByUser('min_value'), true);
    assert.equal(helper.wasSetByUser('max_value'), true);
  });

  test('an option only the schema filled in is not', () => {
    const helper = helperFor({ entity: TEST_ENTITY });
    assert.equal(helper.wasSetByUser('min_value'), false);
    // max_value still resolves to the schema's own 100 …
    assert.equal(helper.config.max_value, 100);
    // … which is exactly what this has to stay blind to.
    assert.equal(helper.wasSetByUser('max_value'), false);
  });

  test('a max_value repeating a native scale is dropped, so it is not theirs either', () => {
    // EntityHelper already normalises brightness to 0-100; honouring the 255
    // would divide the fill a second time.
    const helper = helperFor({ entity: 'light.kitchen', attribute: 'brightness', max_value: 255 });
    assert.equal(helper.wasSetByUser('max_value'), false);
  });

  test('the legacy bare-entity form is migrated, and still counts as written', () => {
    const helper = helperFor({ entity: TEST_ENTITY, max_value: CAPACITY_ENTITY });
    assert.equal(helper.wasSetByUser('max_value'), true);
  });

  test("center_zero's own min_value is a default, not theirs", () => {
    const helper = helperFor({ entity: TEST_ENTITY, center_zero: true });
    assert.equal(helper.config.min_value, -100);
    assert.equal(helper.wasSetByUser('min_value'), false);
  });
});

// An unknown bar_stack entity used to be dropped from the total without a word,
// where the same typo in min_value showed an error.
describe('_checkHAEnvironment - bar_stack entities', () => {
  const STACKED = 'sensor.stacked';
  const checked = (entities: Record<string, unknown>[]) => {
    HassProviderSingleton.getInstance().hass = {
      states: {
        [TEST_ENTITY]: { entity_id: TEST_ENTITY, state: '10', attributes: {} },
        [STACKED]: { entity_id: STACKED, state: '5', attributes: { level: 3, mode: 'eco' } },
      },
      locale: { language: 'en' },
      entities: {},
      devices: {},
      areas: {},
      floors: {},
    } as never;
    const helper = new CardConfigHelper();
    helper.config = asConfig({ entity: TEST_ENTITY, bar_stack: { entities } });
    helper.checkConfig();
    return helper;
  };

  test('known entities and attributes pass', () => {
    assert.equal(checked([{ entity: STACKED }, { entity: STACKED, attribute: 'level' }]).isValid, true);
  });

  test('an unknown entity is a config error on its own path', () => {
    const helper = checked([{ entity: STACKED }, { entity: 'sensor.typo' }]);
    assert.equal(helper.isValid, false);
    assert.match(helper.msg?.content ?? '', /^bar_stack\.entities\.1\.entity · /);
  });

  test('a missing attribute is a runtime state, not an error', () => {
    assert.equal(checked([{ entity: STACKED, attribute: 'nope' }]).isValid, true);
  });

  test('a text attribute is a config error', () => {
    const helper = checked([{ entity: STACKED, attribute: 'mode' }]);
    assert.equal(helper.isValid, false);
    assert.match(helper.msg?.content ?? '', /^bar_stack\.entities\.0\.attribute · /);
  });
});

// A Multi row renders as a card (multi.ts): its editor has to negotiate what
// that card will, center_zero's own min_value included.
describe('Multi row helpers - negotiated like the card the row renders as', () => {
  const minValueWith = (Helper: new () => BaseConfigHelper, raw: Record<string, unknown>) => {
    const helper = new Helper();
    helper.config = asConfig({ entity: TEST_ENTITY, ...raw });
    return helper.config.min_value;
  };
  const cases: { label: string; raw: Record<string, unknown>; min?: number }[] = [
    { label: 'center_zero mirrors a numeric max_value', raw: { center_zero: true, max_value: 50 }, min: -50 },
    {
      label: "center_zero starts at a raw-value theme's bottom",
      raw: { center_zero: true, theme: 'temperature' },
      min: -50,
    },
    { label: 'center_zero alone mirrors the default max', raw: { center_zero: true }, min: -100 },
    {
      label: 'center_zero with an entity max_value falls back to the default max',
      raw: { center_zero: true, max_value: { entity: CAPACITY_ENTITY } },
      min: -100,
    },
    { label: 'no center_zero leaves min_value unset', raw: { max_value: 50 } },
  ];
  const rowHelpers: [string, new () => BaseConfigHelper][] = [
    ['MultiRowConfigHelper', MultiRowConfigHelper],
    ['MultiFeatureRowConfigHelper', MultiFeatureRowConfigHelper],
  ];

  for (const { label, raw, min } of cases) {
    test(label, () => {
      assert.equal(minValueWith(CardConfigHelper, raw), min);
      for (const [name, Helper] of rowHelpers) assert.equal(minValueWith(Helper, raw), min, name);
    });
  }
});
