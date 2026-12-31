/*
 * What the editors show and write, not only that they build: the value a
 * config puts in a field, and the config a field sends back. The -100 a Multi
 * row editor showed for center_zero's min_value, while its card drew from -30,
 * is the kind of drift only this layer sees.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import { assertUndefined, visibleFields, type FieldTree } from '../../helpers.js';

import { EditorFactory } from '../../../src/editor/factory.js';
import '../../../src/index.js';
import '../../../src/editor/entry.js';

type EditorEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown };
type FieldEl = HTMLElement & { value?: unknown; placeholder?: unknown };
type SentConfig = Record<string, unknown>;

const CARD_EDITOR = 'entity-progress-card-editor';
const CARD_TYPE = 'custom:entity-progress-card';
const MULTI_EDITOR = 'entity-progress-multi-card-editor';
const MULTI_ROW_EDITOR = 'entity-progress-multi-card-row-editor';
const MULTI_TYPE = 'custom:entity-progress-multi-card';
const PRESET = 'optimal_when_low';
const SEGMENT = 'segment';
const BAR_COLOR_MODE = 'bar_color_mode';
const INTERPOLATE = 'interpolate';
const BACKGROUND = 'background';
const VALUE_CHANGED = 'value-changed';
const CONFIG_CHANGED = 'config-changed';
const MIGRATE = '_migrate_config';

const mountEditor = async (tag: string, config: Record<string, unknown>) => {
  const el = document.createElement(tag) as EditorEl;
  el.hass = makeHass();
  el.setConfig?.({ entity: TEST_ENTITY, ...config });
  document.body.appendChild(el);
  await flushFrames();

  const sent: SentConfig[] = [];
  el.addEventListener(CONFIG_CHANGED, (e) => sent.push((e as CustomEvent).detail.config));
  const field = (name: string): FieldEl => {
    const found = (el.shadowRoot as ShadowRoot).querySelector(`[id="${name}"]`) as FieldEl | null;
    assert.ok(found, `no field named ${name}`);
    return found;
  };
  // A user edit: the field's own value-changed, then the frame the editor
  // batches its config-changed into.
  const write = async (name: string, value: unknown): Promise<SentConfig> => {
    const detail = { value };
    field(name).dispatchEvent(new CustomEvent(VALUE_CHANGED, { detail, bubbles: true, composed: true }));
    await flushFrames();
    const last = sent.at(-1);
    assert.ok(last, `writing ${name} sent no config`);
    return last;
  };
  // A hidden field leaves the DOM (EditorDOMHelper.updateVisibility).
  const shown = (name: string) => (el.shadowRoot as ShadowRoot).querySelector(`[id="${name}"]`) !== null;
  return { field, shown, write };
};

describe('an unset min_value hints what the card will draw from', () => {
  const cases: { label: string; config: Record<string, unknown>; min: number }[] = [
    { label: 'mirrors a numeric max_value', config: { center_zero: true, max_value: 30 }, min: -30 },
    {
      label: "starts at a raw-value theme's bottom",
      config: { center_zero: true, max_value: 30, theme: 'temperature' },
      min: -50,
    },
    { label: 'stays at 0 without center_zero', config: { max_value: 30 }, min: 0 },
  ];
  const editors = [CARD_EDITOR, MULTI_ROW_EDITOR, 'entity-progress-multi-feature-row-editor'];

  for (const tag of editors) {
    for (const { label, config, min } of cases) {
      test(`${tag}: ${label}`, async () => {
        const { field } = await mountEditor(tag, config);
        assert.equal(field('min_value').value, '');
        assert.equal(field('min_value').placeholder, String(min));
      });
    }
  }
});

describe('center_zero round-trips through its two sub-fields', () => {
  test('value and growth_percent write the object, and fold back to true', async () => {
    const { write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, center_zero: true });
    const value = 'center_zero_value';
    const growth = 'center_zero_growth_percent';
    assert.deepEqual((await write(value, 10)).center_zero, { value: 10, growth_percent: false });
    assert.deepEqual((await write(growth, true)).center_zero, { value: 10, growth_percent: true });
    assert.deepEqual((await write(value, 0)).center_zero, { value: 0, growth_percent: true });
    assert.equal((await write(growth, false)).center_zero, true);
  });
});

describe('a theme takes what it drives with it', () => {
  test('clearing the preset drops bar_color_mode and interpolate', async () => {
    const { write } = await mountEditor(CARD_EDITOR, {
      type: CARD_TYPE,
      theme: PRESET,
      bar_color_mode: SEGMENT,
      interpolate: true,
    });
    const sent = await write('theme', '');
    for (const key of ['theme', BAR_COLOR_MODE, INTERPOLATE]) {
      assert.equal(key in sent, false, `${key} should leave with the theme`);
    }
  });

  test('a trip to custom and back restores the preset and its color mode', async () => {
    const { write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, theme: PRESET, bar_color_mode: SEGMENT });
    const custom = await write('theme_mode', 'custom');
    assert.deepEqual(custom.custom_theme, []);
    assert.equal(BAR_COLOR_MODE in custom, false, 'a custom theme with no zone yet colors nothing');
    const preset = await write('theme_mode', 'preset');
    assert.equal(preset.theme, PRESET);
    assertUndefined(preset.custom_theme);
    assert.equal(preset.bar_color_mode, SEGMENT, 'the parked color mode came back with the preset');
  });
});

// A '' saved as is stays in the YAML, where the schema warns about a value
// nobody typed.
describe('an emptied field unsets its option', () => {
  test('a select leaves the config', async () => {
    const { write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, bar_position: 'top' });
    assert.equal('bar_position' in (await write('bar_position', '')), false);
  });

  test('a nested field leaves its parent, which stays to keep the section on', async () => {
    const { write } = await mountEditor(CARD_EDITOR, {
      type: CARD_TYPE,
      alert_when: { highlight: 'label', label: 'Hot' },
    });
    assert.deepEqual((await write('alert_when.label', '')).alert_when, { highlight: 'label' });
    assert.deepEqual((await write('alert_when.highlight', '')).alert_when, {});
  });

  test('a switch turned off leaves the YAML; a false written by hand and not touched stays', async () => {
    const { write } = await mountEditor(CARD_EDITOR, {
      type: CARD_TYPE,
      theme: PRESET,
      interpolate: true,
      frameless: false,
    });
    const off = await write(INTERPOLATE, false);
    assert.equal(INTERPOLATE in off, false);
    assert.equal(off.frameless, false);
  });

  test('an option turned off with false reads as not set, and can be set again', async () => {
    const { shown, write } = await mountEditor(CARD_EDITOR, {
      type: CARD_TYPE,
      theme: false,
      alert_when: false,
      bar_segments: false,
    });
    assert.ok(shown('color'), 'no theme: the color is offered');
    const sent = await write('alert_when.toggle', 'enabled');
    assert.equal(typeof sent.alert_when, 'object');
    assert.deepEqual([sent.theme, sent.bar_segments], [false, false]);
  });

  test('a template being typed stays as typed, next to an option turned off', async () => {
    for (const typed of ['{{', '{{ states(', '{% if x %}', 'false']) {
      const { field, write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, theme: false, name_info: typed });
      assert.equal(field('name_info').value, typed);
      assert.equal((await write('name_info', `${typed} `)).name_info, `${typed} `);
    }
  });

  test('0 is a value, not empty', async () => {
    const { write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, trend_indicator: { threshold: 2 } });
    const trend = (await write('trend_indicator.threshold', 0)).trend_indicator as SentConfig;
    assert.equal(trend.threshold, 0);
  });
});

// An option that loses its effect leaves the YAML but not the session: parked,
// and back as soon as it has an effect again (schema.ts's INERT_OPTIONS).
describe('an option with no effect is parked, not lost', () => {
  const TEXT_EFFECT = 'text_effect';
  const POSITION = 'bar_position';

  test('a theme taken away and put back brings its colour mode back', async () => {
    const { write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, theme: PRESET, bar_color_mode: SEGMENT });
    const cleared = await write('theme', '');
    assert.equal(BAR_COLOR_MODE in cleared, false);
    assert.equal(
      Object.keys(cleared).some((key) => key.startsWith('_')),
      false,
      'a parked value leaked into the YAML',
    );
    assert.equal((await write('theme', PRESET)).bar_color_mode, SEGMENT);
  });

  test('overlay → default → overlay keeps text_effect', async () => {
    const { write } = await mountEditor(CARD_EDITOR, {
      type: CARD_TYPE,
      [POSITION]: 'overlay',
      [TEXT_EFFECT]: 'shadow',
    });
    assert.equal(TEXT_EFFECT in (await write(POSITION, 'default')), false);
    assert.equal((await write(POSITION, 'overlay')).text_effect, 'shadow');
  });

  test('compact_below holds on a card that never wrote its layout', async () => {
    const { write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE });
    assert.equal((await write(POSITION, 'compact_below')).bar_position, 'compact_below');
  });

  test('hiding the bar parks the ring, showing it again brings it back', async () => {
    const { write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, [POSITION]: 'icon' });
    // The chips: the Jinja `hide` field is out of the DOM for a list.
    assert.equal(POSITION in (await write('hide_chips', ['progress_bar'])), false);
    assert.equal((await write('hide_chips', [])).bar_position, 'icon');
  });

  test('a value set anew in between wins over the parked one', async () => {
    const { write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, [POSITION]: 'compact_below' });
    assert.equal(POSITION in (await write('layout', 'vertical')), false);
    await write(POSITION, 'top');
    assert.equal((await write('layout', 'horizontal')).bar_position, 'top');
  });
});

// The editor writes what schema.ts's densityOverrides forces - minus the
// defaults, which leave no key behind.
describe('a density takes over what shares its row', () => {
  const MULTILINE = 'multiline';

  test('compact moves the bar off the text row and drops a multiline it ignores', async () => {
    const { write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, bar_position: 'below', [MULTILINE]: true });
    const sent = await write('density', 'compact');
    assert.equal(sent.bar_position, 'top');
    assert.equal(MULTILINE in sent, false);
  });

  test('single_line forces only defaults, so it writes none of them', async () => {
    const { write } = await mountEditor(CARD_EDITOR, {
      type: CARD_TYPE,
      layout: 'vertical',
      bar_position: 'top',
      [MULTILINE]: true,
    });
    const sent = await write('density', 'single_line');
    for (const key of ['layout', 'bar_position', MULTILINE]) assert.equal(key in sent, false, key);
  });
});

describe('bar_segments takes an integer of 2 or more', () => {
  test('a half-typed or refused number is never written, the next good one is', async () => {
    const { field, write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, bar_segments: 5 });
    const type = (value: unknown) =>
      field('bar_segments').dispatchEvent(new CustomEvent(VALUE_CHANGED, { detail: { value }, bubbles: true }));
    for (const refused of [1, 2.5, 0]) type(refused);
    assert.equal((await write('decimal', 1)).bar_segments, 5);
    assert.equal((await write('bar_segments', 12)).bar_segments, 12);
  });

  test('leaving the field on a refused number shows the one in use', async () => {
    const { field } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, bar_segments: 5 });
    const input = field('bar_segments');
    input.value = 1;
    input.dispatchEvent(new CustomEvent(VALUE_CHANGED, { detail: { value: 1 }, bubbles: true }));
    input.dispatchEvent(new Event('focusout', { bubbles: true }));
    await flushFrames();
    await flushFrames();
    assert.equal(input.value, 5);
  });

  test('emptied, the option goes', async () => {
    const { write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, bar_segments: 5 });
    assertUndefined((await write('bar_segments', '')).bar_segments);
  });
});

describe('leaving a density brings back what it had replaced', () => {
  const pick = async (config: SentConfig, density: string) => {
    const { write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, ...config });
    await write('density', density);
    return write;
  };

  test('the position, whichever density replaced it', async () => {
    for (const density of ['single_line', 'compact']) {
      const write = await pick({ bar_position: 'below', multiline: true }, density);
      const sent = await write('density', 'default');
      assert.equal(sent.bar_position, 'below', density);
      assert.equal(sent.multiline, true, density);
      assertUndefined(sent.density);
    }
  });

  test('through another density, and the orientation of a column', async () => {
    const write = await pick({ layout: 'vertical', bar_position: 'top', bar_orientation: 'rtl' }, 'single_column');
    assert.equal((await write('density', 'compact')).bar_position, 'top');
    const sent = await write('density', 'default');
    assert.equal(sent.bar_position, 'top');
    assert.equal(sent.bar_orientation, 'rtl');
  });

  test('an unset position is unset again, one chosen meanwhile stays', async () => {
    const plain = await pick({}, 'compact');
    assertUndefined((await plain('density', 'default')).bar_position);
    const chosen = await pick({ bar_position: 'below' }, 'compact');
    await chosen('bar_position', 'bottom');
    assert.equal((await chosen('density', 'default')).bar_position, 'bottom');
  });
});

// The same rules schema.ts's postProcess resets by (HAS_EFFECT): an option the
// card would throw away is not offered in the first place.
describe('an option the card would reset is not offered', () => {
  const tree = EditorFactory.build({ template: false, badge: false }) as unknown as FieldTree;
  const shows = (config: Record<string, unknown>, field: string) => visibleFields(tree, config).has(field);
  const TEXT_EFFECT = 'text_effect';
  const MAX_WIDTH = 'bar_max_width_toggle';

  test('overlay and background decide bar_single_line and text_effect', () => {
    assert.equal(shows({ bar_position: 'overlay' }, 'bar_single_line'), true);
    assert.equal(shows({ bar_position: 'overlay' }, TEXT_EFFECT), true);
    assert.equal(shows({ bar_position: BACKGROUND }, 'bar_single_line'), false);
    assert.equal(shows({ bar_position: BACKGROUND }, TEXT_EFFECT), true);
    assert.equal(shows({ bar_position: 'default' }, TEXT_EFFECT), false);
  });

  test('bar_size is gone where the position sets the thickness', () => {
    for (const position of ['top', 'bottom', 'overlay', BACKGROUND]) {
      assert.equal(shows({ bar_position: position }, 'bar_size'), false, position);
    }
    assert.equal(shows({}, 'bar_size'), true);
  });

  test('bar_max_width and reverse_secondary_info_row need the default horizontal row', () => {
    assert.equal(shows({}, MAX_WIDTH), true);
    assert.equal(shows({ bar_size: 'xlarge' }, MAX_WIDTH), false);
    assert.equal(shows({ bar_position: 'top' }, MAX_WIDTH), false);
    assert.equal(shows({}, 'reverse_secondary_info_row'), true);
    assert.equal(shows({ layout: 'vertical' }, 'reverse_secondary_info_row'), false);
  });

  test('a density decides as the card does, whatever layout and position say', () => {
    const row = { density: 'single_line', layout: 'vertical', bar_position: 'top' };
    for (const field of [MAX_WIDTH, 'reverse_secondary_info_row', 'bar_size', 'bar_position'])
      assert.equal(shows(row, field), true, field);
    const behind = { density: 'single_line', bar_position: 'overlay' };
    for (const field of [MAX_WIDTH, 'reverse_secondary_info_row', 'bar_size', 'bar_single_line'])
      assert.equal(shows(behind, field), false, field);
    assert.equal(shows(behind, TEXT_EFFECT), true);
  });

  test('single_line offers a bar beside the texts or behind them, on Card and Template', () => {
    for (const template of [false, true]) {
      const sections = Object.values(EditorFactory.build({ template, badge: false })) as unknown as {
        fields: Record<string, { type: (c: unknown) => string }>;
      }[];
      const typeOf = (config: Record<string, unknown>) =>
        sections.map(({ fields }) => fields.bar_position?.type(config)).find(Boolean);
      assert.equal(typeOf({ density: 'single_line' }), 'bar_position_column');
      assert.equal(typeOf({ density: 'single_column' }), 'bar_position_column');
      assert.equal(typeOf({ density: 'compact' }), 'bar_position_density_compact');
    }
  });

  test('a horizontal Multi-Card takes overlay, with no bar left to align', async () => {
    const multi = { type: MULTI_TYPE, entities: [TEST_ENTITY] };
    const { shown, write } = await mountEditor(MULTI_EDITOR, multi);
    assert.ok(shown('bar_position'));
    assert.ok(shown('bar_aligned'));
    const sent = await write('bar_position', 'overlay');
    assert.equal(sent.bar_position, 'overlay');
    const overlaid = await mountEditor(MULTI_EDITOR, { ...multi, bar_position: 'overlay' });
    assert.equal(overlaid.shown('bar_aligned'), false);
  });

  test('an edit leaves alone what the density makes work', async () => {
    const working = { density: 'single_line', layout: 'vertical', bar_max_width: '50px' };
    const { write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, ...working });
    const sent = await write('decimal', 1);
    for (const [key, value] of Object.entries(working)) assert.equal(sent[key], value, key);
  });

  test('trend_indicator gives way to a status_label template', () => {
    const toggle = 'trend_indicator.toggle';
    assert.equal(shows({}, toggle), true);
    assert.equal(shows({ status_label: { jinja: '{{ 1 }}' } }, toggle), false);
  });

  test('bar_color_mode needs a theme, interpolate an auto color mode too', () => {
    assert.equal(shows({}, BAR_COLOR_MODE), false);
    assert.equal(shows({ theme: PRESET }, BAR_COLOR_MODE), true);
    assert.equal(shows({ theme: PRESET }, INTERPOLATE), true);
    assert.equal(shows({ theme: PRESET, bar_color_mode: SEGMENT }, INTERPOLATE), false);
  });
});

// "Migrate config" shows whenever hasDeprecatedOptions flags the config, so it
// has to migrate every one of those - on a Multi and on one of its rows too,
// or it stays on screen doing nothing.
describe('Migrate config clears what made it appear', () => {
  test('an option without effect shows the button, and the click clears it', async () => {
    const { shown, write } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, text_effect: 'shadow' });
    assert.ok(shown(MIGRATE), 'text_effect off overlay should offer a clean-up');
    assert.equal('text_effect' in (await write(MIGRATE, true)), false);
    assert.equal(shown(MIGRATE), false);
  });

  for (const { label, config } of [
    { label: 'Migrate config', config: { disable_unit: true } },
    { label: 'Clean up config', config: { bar_effect: ['wave'] } },
    { label: 'Migrate and clean up config', config: { disable_unit: true, bar_effect: ['wave'] } },
  ]) {
    test(`the button reads "${label}"`, async () => {
      const { field } = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, ...config });
      assert.equal(field(MIGRATE).textContent, label);
    });
  }

  test('one click migrates, drops the ignored effects and leaves a Jinja list alone', async () => {
    const { write } = await mountEditor(CARD_EDITOR, {
      type: CARD_TYPE,
      disable_unit: true,
      bar_effect: ['wave', 'radius'],
    });
    const sent = await write(MIGRATE, true);
    assert.deepEqual([sent.hide, sent.bar_effect], [['unit'], ['radius']]);

    const jinja = "{{ ['wave'] }}";
    const template = await mountEditor(CARD_EDITOR, { type: CARD_TYPE, disable_unit: true, bar_effect: jinja });
    assert.equal((await template.write(MIGRATE, true)).bar_effect, jinja);
  });

  // Home Assistant does so for a YAML pasted into a new card.
  test('a config set a frame before the editor is inserted still labels the button', async () => {
    const el = document.createElement(CARD_EDITOR) as EditorEl;
    el.hass = makeHass();
    el.setConfig?.({ type: CARD_TYPE, entity: TEST_ENTITY, disable_unit: true });
    await flushFrames();
    document.body.appendChild(el);
    await flushFrames();
    assert.equal(el.shadowRoot?.querySelector(`[id="${MIGRATE}"]`)?.textContent, 'Migrate config');
  });

  test('a clean card offers nothing to migrate', async () => {
    const { shown } = await mountEditor(CARD_EDITOR, {
      type: CARD_TYPE,
      bar_position: 'overlay',
      text_effect: 'shadow',
    });
    assert.equal(shown(MIGRATE), false);
  });

  test('a Multi row: disable_unit folds into hide', async () => {
    const { write } = await mountEditor(MULTI_ROW_EDITOR, { disable_unit: true });
    const sent = await write(MIGRATE, true);
    assert.deepEqual(sent.hide, ['unit']);
    assertUndefined(sent.disable_unit);
  });

  test('a Multi Card: value_position becomes reverse_secondary_info_row', async () => {
    const { write } = await mountEditor(MULTI_EDITOR, {
      type: MULTI_TYPE,
      entities: [TEST_ENTITY, TEST_ENTITY],
      value_position: 'right',
    });
    const sent = await write(MIGRATE, true);
    assert.equal(sent.reverse_secondary_info_row, true);
    assertUndefined(sent.value_position);
  });

  test("a Multi Card: a card option's old form at the shared level migrates too", async () => {
    const { write } = await mountEditor(MULTI_EDITOR, {
      type: MULTI_TYPE,
      entities: [TEST_ENTITY, TEST_ENTITY],
      disable_unit: true,
    });
    const sent = await write(MIGRATE, true);
    assert.deepEqual(sent.hide, ['unit']);
    assertUndefined(sent.disable_unit);
  });
});

// The row editor opens behind the list's pencil and writes back through its
// host, which settles the shared level: agreement moves up, rows drop it.
describe('a Multi row edit settles through its host', () => {
  test('a row is judged in the shape the Multi gives it, which is never written', async () => {
    const host = document.createElement(MULTI_EDITOR) as EditorEl;
    host.hass = makeHass();
    host.setConfig?.({
      type: MULTI_TYPE,
      layout: 'vertical',
      entities: [{ entity: TEST_ENTITY, bar_effect: ['boil'] }, { entity: 'sensor.other' }],
    });
    document.body.appendChild(host);
    await flushFrames();
    const sent: SentConfig[] = [];
    host.addEventListener(CONFIG_CHANGED, (e) => sent.push((e as CustomEvent).detail.config));
    host.dispatchEvent(new CustomEvent('epb-edit-row', { detail: { index: 0 } }));
    await flushFrames();
    const row = host.shadowRoot?.querySelector(MULTI_ROW_EDITOR)?.shadowRoot;
    assert.equal(Boolean(row?.querySelector(`[id="${MIGRATE}"]`)), false, 'nothing to clean up');
    const field = row?.querySelector('[id="bar_color"]');
    // Not composed: happy-dom does not retarget it, so the host would take it
    // for one of its own fields.
    field?.dispatchEvent(new CustomEvent(VALUE_CHANGED, { detail: { value: 'red' }, bubbles: true }));
    await flushFrames();
    await flushFrames();
    const [first] = sent.at(-1)?.entities as SentConfig[];
    assert.deepEqual(first, { entity: TEST_ENTITY, bar_effect: ['boil'], bar_color: 'red' });
  });

  test('a value every row now agrees on moves up to the shared level', async () => {
    const host = document.createElement(MULTI_EDITOR) as EditorEl;
    host.hass = makeHass();
    host.setConfig?.({
      type: MULTI_TYPE,
      entities: [{ entity: TEST_ENTITY, bar_color: 'red' }, { entity: 'sensor.other' }],
    });
    document.body.appendChild(host);
    await flushFrames();
    const sent: SentConfig[] = [];
    host.addEventListener(CONFIG_CHANGED, (e) => sent.push((e as CustomEvent).detail.config));

    host.dispatchEvent(new CustomEvent('epb-edit-row', { detail: { index: 1 } }));
    const row = host.shadowRoot?.querySelector(MULTI_ROW_EDITOR);
    assert.ok(row, 'the pencil opened no row editor');
    const field = row.shadowRoot?.querySelector('[id="bar_color"]');
    assert.ok(field, 'the row editor has no bar_color field');
    field.dispatchEvent(new CustomEvent(VALUE_CHANGED, { detail: { value: 'red' }, bubbles: true, composed: true }));
    await flushFrames();
    await flushFrames();

    const last = sent.at(-1);
    assert.ok(last, 'the host sent no config');
    assert.equal(last.bar_color, 'red', 'the value both rows share belongs to the shared level');
    for (const entry of last.entities as Record<string, unknown>[]) assertUndefined(entry.bar_color);
  });
});
