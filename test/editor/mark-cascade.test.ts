/*
 * A family value moves with its majority, and never changes what a mark is
 * drawn in - the band included. And the editor offers each mark exactly the
 * fields the card reads, both going by the one table (MARK_FIELDS).
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { EditorFactory } from '../../src/editor/factory.js';
import { MARK_FACTORIZATION, MARK_FIELDS, SCHEMA_DEFAULTS, YamlSchemaFactory } from '../../src/card/config/schema.js';
import { assertUndefined } from '../helpers.js';
import { HassProviderSingleton } from '../../src/utils/hass-provider.js';
import type { LovelaceConfig } from '../../src/utils/types.js';

const TEST_ENTITY = 'sensor.x';
const CARD_TYPE = 'custom:entity-progress-card';
const MIN_COLOR = 'peak_marker.min_color';

HassProviderSingleton.getInstance().hass = {
  states: { [TEST_ENTITY]: { entity_id: TEST_ENTITY, state: '42', attributes: {} } },
  locale: { language: 'en', number_format: 'comma_decimal' },
  config: { unit_system: { temperature: '°C' } },
  entities: {},
  devices: {},
  areas: {},
  floors: {},
} as never;

type Field = { onVirtualChange?: (value: unknown, config: LovelaceConfig) => LovelaceConfig };

// The field built under `name`, wherever in the form it sits.
const fieldNamed = (tree: unknown, name: string): Field | null => {
  if (!tree || typeof tree !== 'object') return null;
  const node = tree as Record<string, unknown>;
  if (name in node && typeof node[name] === 'object') return node[name] as Field;
  for (const child of Object.values(node)) {
    const found = fieldNamed(child, name);
    if (found) return found;
  }
  return null;
};

const FORM = EditorFactory.build({ template: false, badge: false });

const setColor = (config: LovelaceConfig, mark: string, color: string) => {
  const field = fieldNamed(FORM, `peak_marker.${mark}_color`);
  assert.ok(field?.onVirtualChange, `no colour field for ${mark}`);
  return field.onVirtualChange(color, config);
};

const START = {
  type: CARD_TYPE,
  entity: TEST_ENTITY,
  peak_marker: { min: true, max: true, average: true, range: true, color: 'red' },
} as unknown as LovelaceConfig;

const peakOf = (config: LovelaceConfig) => config.peak_marker as Record<string, unknown>;
const rangeColor = (config: LovelaceConfig) => {
  const range = peakOf(config).range as string | Record<string, unknown>;
  return typeof range === 'string' ? range : range.color;
};

describe('a family value the band still reads', () => {
  test('no majority left: it goes, and the band writes down the one it used', () => {
    let config = START;
    for (const [mark, color] of [
      ['min', 'blue'],
      ['max', 'green'],
      ['average', 'yellow'],
    ])
      config = setColor(config, mark, color);
    assertUndefined(peakOf(config).color, 'no two marks agree, the family colour should go');
    assert.equal(rangeColor(config), 'red', 'the band lost the colour it was drawn in');
  });

  test('a new majority: it becomes the rule, the band keeps the old one as its own', () => {
    let config = START;
    for (const mark of ['min', 'max', 'average']) config = setColor(config, mark, 'blue');
    assert.equal(peakOf(config).color, 'blue', 'three marks agree, their colour should move up');
    assert.equal(rangeColor(config), 'red', 'the band was repainted in the marks colour');
  });
});

describe('emptying the colour of a mark', () => {
  const marksWith = (watermark: Record<string, unknown>) =>
    ({ type: CARD_TYPE, entity: TEST_ENTITY, watermark }) as unknown as LovelaceConfig;
  const emptied = (config: LovelaceConfig, name: string) =>
    fieldNamed(FORM, name)?.onVirtualChange?.('', config) as LovelaceConfig;

  test('its own: back to the one the family shares', () => {
    const out = emptied(
      marksWith({ color: 'red', low: { value: 20, color: 'blue' }, high: 80 }),
      'watermark.low_color',
    );
    const { color, low, high } = out.watermark as Record<string, unknown>;
    assert.equal(color, 'red');
    assert.deepEqual([low, high], [{ value: 20 }, 80]);
  });

  test("the family's: this mark goes without, the other keeps it", () => {
    const out = emptied(marksWith({ color: 'red', low: 20, high: 80 }), 'watermark.low_color');
    assert.deepEqual(out.watermark, { low: 20, high: { value: 80, color: 'red' } });
  });

  const PEAKS = (own: Record<string, unknown>) =>
    ({
      type: CARD_TYPE,
      entity: TEST_ENTITY,
      peak_marker: { min: true, max: true, average: true, range: true, ...own },
    }) as unknown as LovelaceConfig;

  test('one peak mark of four: the value stays shared, that one writes the default', () => {
    const out = emptied(PEAKS({ opacity: 0.3, line_size: '4px' }), 'peak_marker.min_line_size');
    const { line_size, min } = out.peak_marker as Record<string, unknown>;
    assertUndefined(line_size);
    assert.equal(min, true, 'two others: each its own, no word needed');
    const faded = emptied(PEAKS({ opacity: 0.3 }), 'peak_marker.min_opacity').peak_marker as Record<string, unknown>;
    assert.equal(faded.opacity, 0.3);
    assert.deepEqual(faded.min, { opacity: SCHEMA_DEFAULTS.peakMarker.opacity });
    assert.equal(faded.max, true);
  });

  test('peak marks, a color: the shared one stays, that mark says false', () => {
    const out = emptied(START, MIN_COLOR);
    const { color, min, max } = out.peak_marker as Record<string, unknown>;
    assert.deepEqual([color, min, max], ['red', { color: false }, true]);
    const field = fieldNamed(FORM, MIN_COLOR) as unknown as {
      resolveVirtual: (c: LovelaceConfig) => unknown;
    };
    assertUndefined(field.resolveVirtual(out));
    assert.deepEqual(emptied(out, MIN_COLOR), out, 'emptied again, nothing moves');
  });

  test('that false is read by the card: no message, and the normal color', () => {
    const config = { entity: TEST_ENTITY, peak_marker: { color: 'red', min: { color: false }, max: true } };
    const parsed = YamlSchemaFactory.card.parse(config) as { config: Record<string, unknown>; errors: unknown[] };
    assert.deepEqual(parsed.errors, []);
    const colorOf = (id: string) => MARK_FACTORIZATION.peak_marker.resolve(parsed.config, id, 'color');
    assertUndefined(colorOf('min'));
    assert.equal(colorOf('max'), 'red');
  });
});

// The card resolves marks by MARK_FIELDS; the editor must offer exactly that.
describe('the editor offers each mark the fields the card reads', () => {
  for (const [family, marks] of Object.entries(MARK_FIELDS))
    for (const [mark, rules] of Object.entries(marks))
      test(`${family}.${mark}`, () => {
        for (const field of ['type', 'line_size', 'opacity', 'color', 'as'])
          assert.equal(
            fieldNamed(FORM, `${family}.${mark}_${field}`) !== null,
            field in rules,
            `${family}.${mark}_${field}: editor and card disagree`,
          );
      });
});
