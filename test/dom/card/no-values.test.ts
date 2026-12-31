/*
 * A no is drawn as nothing written: on a row that leaves out what the others
 * share, and `false` on any card.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import { YamlSchemaFactory, noValueOf, withoutNo, type SchemaVariant } from '../../../src/card/config/schema.js';
import { META } from '../../../src/utils/meta.js';
import '../../../src/index.js';

type Rec = Record<string, unknown>;
type CardEl = HTMLElement & { setConfig: (c: unknown) => void; hass: unknown };
type RowEl = CardEl & { _cardView?: { config: Rec } };

const NUMBER = 'number.own_range';
const LIGHT = 'light.lamp';
const TIMER = 'timer.tea';
const hass = () => {
  const at = '2026-01-01T00:00:00Z';
  const entity = (entity_id: string, attributes: Rec) => ({
    entity_id,
    state: '42',
    attributes,
    last_changed: at,
    last_updated: at,
  });
  return makeHass({
    states: {
      [TEST_ENTITY]: entity(TEST_ENTITY, { unit_of_measurement: '%', device_class: 'battery' }),
      [NUMBER]: entity(NUMBER, { min: 20, max: 60 }),
      [LIGHT]: { ...entity(LIGHT, { brightness: 100 }), state: 'on' },
      [TIMER]: { ...entity(TIMER, { duration: '0:10:00' }), state: 'idle' },
    },
  });
};

// Tags, attributes and texts, in an order of their own: a render writes the
// same style and the same attributes one way or the other.
const inOrder = (style: string) =>
  style
    .split(';')
    .map((rule) => rule.trim())
    .sort()
    .join(';');
const markupOf = (root: ParentNode | null | undefined) =>
  [...(root?.querySelectorAll('*') ?? [])]
    .filter(({ localName }) => localName !== 'style')
    .map((el) => {
      const attributes = [...el.attributes].map(
        ({ name, value }) => `${name}=${name === 'style' ? inOrder(value) : value}`,
      );
      const text = el.children.length === 0 ? el.textContent : '';
      return [el.localName, ...attributes.sort(), text].join(' ');
    })
    .join('\n');

const mount = async (variant: string, config: Rec) => {
  const tag = (META.types as Record<string, { typeName: string }>)[variant]?.typeName ?? '';
  const el = document.createElement(tag) as CardEl;
  el.setConfig({ type: `custom:${tag}`, ...config });
  el.hass = hass();
  document.body.append(el);
  await flushFrames();
  await flushFrames();
  return el;
};

const rowsOf = (multi: HTMLElement): RowEl[] =>
  [...(multi.shadowRoot?.querySelectorAll('*') ?? [])].filter((el): el is RowEl => '_cardView' in el);

const firstRow = async (variant: string, shared: Rec, own: Rec, entity = TEST_ENTITY) => {
  const multi = await mount(variant, { ...shared, entities: [{ entity, ...own }, TEST_ENTITY] });
  const markup = markupOf(rowsOf(multi)[0]?.shadowRoot);
  multi.remove();
  return markup;
};

// What the rows share: something each option shows.
const SHARED: Rec = {
  alert_when: { above: 5 },
  badge_color: 'red',
  badge_icon: 'mdi:star',
  bar_color: 'red',
  bar_color_mode: 'segment',
  bar_effect: ['shimmer'],
  bar_max_width: '50%',
  bar_orientation: 'rtl',
  bar_scale: 'log',
  bar_segments: 5,
  bar_size: 'large',
  bar_stack: { entities: [{ entity: NUMBER }] },
  center_zero: true,
  color: 'red',
  content_order: ['value', 'name', 'bar'],
  custom_info: 'info',
  custom_theme: [
    { min: 0, max: 50, color: 'red' },
    { min: 50, max: 100, color: 'blue' },
  ],
  decimal: 2,
  force_circular_background: true,
  hide: ['value'],
  bar_aligned: false,
  hold_action: { action: 'toggle' },
  icon_animation: 'spin',
  icon_tap_action: { action: 'more-info' },
  max_value: 60,
  min_value: 10,
  name_info: 'info',
  state_content: ['state'],
  status_label: { jinja: 'x' },
  tap_action: { action: 'none' },
  theme: 'optimal_when_low',
  trend_indicator: true,
  unit: 'x',
  unit_position: 'before',
  value_sign: true,
  watermark: { low: 5 },
};

describe("a row's no draws it as if nothing were shared", () => {
  for (const [variant, row] of [
    ['multiCard', 'multiRow'],
    ['multiFeature', 'multiFeatureRow'],
  ] as [SchemaVariant, SchemaVariant][]) {
    test(variant, async () => {
      const fields = YamlSchemaFactory[row].fields();
      const bare = await firstRow(variant, {}, {});
      let shown = 0;
      for (const [key, value] of Object.entries(SHARED)) {
        // Alignment is with the other rows: the entities below check it.
        if (!fields.includes(key) || key === 'bar_aligned') continue;
        if ((await firstRow(variant, { [key]: value }, {})) !== bare) shown += 1;
        assert.equal(
          await firstRow(variant, { [key]: value }, { [key]: noValueOf(YamlSchemaFactory[row], key) }),
          bare,
          key,
        );
      }
      assert.ok(shown > 15, `only ${shown} shared options change the row: nothing to say no to`);
    });
  }
});

// What a row uses when it says nothing depends on its entity: a light's icon
// toggles it, a number has its own range.
describe("a row's no, whatever its entity", () => {
  const rowConfig = async (entity: string, shared: Rec, own: Rec) => {
    const multi = await mount('multiCard', { ...shared, entities: [{ entity, ...own }, TEST_ENTITY] });
    const { config } = rowsOf(multi)[0]?._cardView ?? { config: {} };
    multi.remove();
    // An empty list and an absent key are drawn the same.
    return Object.fromEntries(
      Object.entries(config).filter(([, value]) => value !== undefined && !(Array.isArray(value) && !value.length)),
    );
  };

  for (const entity of [LIGHT, TIMER, NUMBER]) {
    test(entity, async () => {
      const bare = await rowConfig(entity, {}, {});
      const markup = await firstRow('multiCard', {}, {}, entity);
      for (const [key, value] of Object.entries(SHARED)) {
        const no = { [key]: noValueOf(YamlSchemaFactory.multiCard, key) };
        assert.deepEqual(await rowConfig(entity, { [key]: value }, no), bare, key);
        assert.equal(await firstRow('multiCard', { [key]: value }, no, entity), markup, key);
      }
    });
  }
});

describe("a Multi-Feature's rows hide their icon and name by default", () => {
  test('unless told otherwise, at the top or on a row', async () => {
    const hidden = async (shared: Rec, own: Rec) => {
      const markup = await firstRow('multiFeature', shared, own);
      return ['hide-icon', 'hide-name'].map((name) => markup.includes(name));
    };
    assert.deepEqual(await hidden({}, {}), [true, true]);
    assert.deepEqual(await hidden({ hide: [] }, {}), [false, false]);
    assert.deepEqual(await hidden({}, { hide: [] }), [false, false]);
    assert.deepEqual(await hidden({}, { hide: ['icon'] }), [true, false]);
  });

  test('a Multi-Card shows them', async () => {
    assert.equal((await firstRow('multiCard', {}, {})).includes('hide-icon'), false);
  });
});

describe('false on any card is the option left unwritten', () => {
  const SAID = Object.keys(SHARED).filter((key) => !(key in withoutNo({ [key]: false })));
  const BASE: Rec = { entity: TEST_ENTITY };

  for (const variant of ['card', 'template', 'badge', 'badgeTemplate', 'feature']) {
    test(variant, async () => {
      const bare = markupOf((await mount(variant, BASE)).shadowRoot);
      assert.notEqual(bare, '');
      for (const key of SAID) {
        const el = await mount(variant, { ...BASE, [key]: false });
        assert.equal(markupOf(el.shadowRoot), bare, key);
        el.remove();
      }
    });
  }

  test("min_value and max_value: the entity's own range", async () => {
    const percentOf = async (config: Rec) => {
      const el = (await mount('card', { entity: NUMBER, ...config })) as RowEl & { _cardView: { percent: number } };
      return el._cardView.percent;
    };
    // 42 between 20 and 60.
    assert.equal(await percentOf({ min_value: false, max_value: false }), 55);
    assert.equal(await percentOf({}), 55);
  });
});
