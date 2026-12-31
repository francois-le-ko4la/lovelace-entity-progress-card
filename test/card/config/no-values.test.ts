/*
 * How an option says no: `false` where nothing else did, else its own word or
 * its default. The schema holds it; the card, the Multi's rows and the editor's
 * election read it there.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { CORE_SCHEMA, load as loadYaml, mergeTag } from 'js-yaml';

import {
  YamlSchemaFactory,
  ROW_IDENTITY_FIELDS,
  isNo,
  noValueOf,
  withoutNo,
  type SchemaVariant,
} from '../../../src/card/config/schema.js';

type Rec = Record<string, unknown>;

const FALSE_OPTIONS = [
  'alert_when',
  'badge_color',
  'badge_icon',
  'bar_max_width',
  'bar_ring',
  'bar_segments',
  'bar_stack',
  'content_order',
  'custom_info',
  'custom_theme',
  'decimal',
  'icon_animation',
  'icon_tap_action',
  'max_value',
  'min_value',
  'name_info',
  'peak_marker',
  'state_content',
  'status_label',
  'theme',
  'unit',
  'watermark',
];
const ENTITY = 'sensor.battery';
const VARIANTS = ['card', 'template', 'badge', 'badgeTemplate', 'feature', 'multiRow', 'multiFeatureRow'] as const;
const parse = (variant: SchemaVariant, config: Rec) =>
  YamlSchemaFactory[variant].parse({ entity: ENTITY, ...config }) as { config: unknown; errors: unknown[] };

describe('every option a row can take has a way to say no', () => {
  for (const variant of ['multiRow', 'multiFeatureRow'] as const) {
    test(variant, () => {
      const shared = YamlSchemaFactory[variant].fields().filter((key) => !ROW_IDENTITY_FIELDS.includes(key as never));
      assert.ok(shared.length > 30);
      assert.deepEqual(
        shared.filter((key) => noValueOf(YamlSchemaFactory[variant], key) === undefined),
        [],
        'an option without a no: list it in no-values.ts',
      );
    });

    test(`${variant}: and the schema reads it as nothing written`, () => {
      const bare = parse(variant, {});
      for (const key of YamlSchemaFactory[variant].fields()) {
        if (ROW_IDENTITY_FIELDS.includes(key as never)) continue;
        const said = parse(variant, { [key]: noValueOf(YamlSchemaFactory[variant], key) });
        assert.deepEqual(said.errors, [], key);
        const [held, unset] = [said.config, bare.config].map((config) => {
          const rest = { ...(config as Rec) };
          // [] may stay as written: the card draws nothing of it.
          if (isNo(key, rest[key])) Reflect.deleteProperty(rest, key);
          return Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined));
        });
        assert.deepEqual(held, unset, key);
      }
    });
  }
});

describe('false is the option left unwritten', () => {
  for (const variant of VARIANTS) {
    test(variant, () => {
      const fields = YamlSchemaFactory[variant].fields();
      for (const key of FALSE_OPTIONS.filter((option) => fields.includes(option))) {
        const said = parse(variant, { [key]: false });
        assert.deepEqual(said.errors, [], key);
        assert.deepEqual(said.config, parse(variant, {}).config, key);
      }
    });
  }

  test('false keeps its own meaning where it has one', () => {
    const config = { trend_indicator: false, center_zero: false, value_sign: false, watermark: { low: false } };
    assert.deepEqual(withoutNo(config), config);
  });
});

test('a card starting from a YAML base leaves one of its options out', () => {
  const { cards } = loadYaml(
    `
cards:
  - &base
    type: custom:entity-progress-card
    entity: ${ENTITY}
    theme: optimal_when_high
    alert_when: { below: 20 }
  - <<: *base
    alert_when: false
`,
    { schema: CORE_SCHEMA.withTags(mergeTag) },
  ) as { cards: Rec[] };
  const [base, other] = cards.map((card) => parse('card', card).config as Rec);
  assert.deepEqual(base?.alert_when !== undefined && other?.alert_when === undefined, true);
  assert.equal(other?.theme, base?.theme);
});

describe('noValueOf', () => {
  test('its own word first, then the default', () => {
    assert.equal(noValueOf(YamlSchemaFactory.multiRow, 'bar_color'), 'state');
    assert.equal(noValueOf(YamlSchemaFactory.multiRow, 'icon_animation'), false, "not 'none', deprecated");
    assert.equal(noValueOf(YamlSchemaFactory.multiRow, 'trend_indicator'), false);
    assert.equal(noValueOf(YamlSchemaFactory.multiRow, 'bar_scale'), 'linear');
    assert.equal(noValueOf(YamlSchemaFactory.multiRow, 'max_value'), false, "not 100: the entity's own maximum");
  });

  test("a Multi-Feature hides its icon and name unless told otherwise: that is its row's no", () => {
    assert.deepEqual(noValueOf(YamlSchemaFactory.multiRow, 'hide'), []);
    assert.deepEqual(noValueOf(YamlSchemaFactory.multiFeatureRow, 'hide'), ['icon', 'name']);
  });
});
