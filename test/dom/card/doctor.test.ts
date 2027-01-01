/*
 * EPB.doctor.cards() and .inspect(): our cards found through every shadow root
 * - a Multi's rows included - and one of them reached from a number or from
 * any element inside it, the way $0 points at one in the DevTools.
 */

import { test, describe, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';

import '../../../src/index.js';
import { SETTLED_KEYS } from '../../../src/card/config/schema.js';
import { cards, copy, inspect, issueReportFor } from '../../../src/card/diagnostics/doctor.js';
import { HassProviderSingleton } from '../../../src/utils/hass-provider.js';
import type { LovelaceConfig } from '../../../src/utils/types.js';

type CardEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown };

const CARD = 'entity-progress-card';
const MULTI = 'entity-progress-multi-card';

const CARD_TYPE = 'custom:entity-progress-card';
const GONE_ENTITY = 'sensor.nope';
const mount = (tag: string, config: Record<string, unknown>): CardEl => {
  const el = document.createElement(tag) as CardEl;
  el.setConfig?.({ type: `custom:${tag}`, ...config });
  document.body.appendChild(el);
  el.hass = makeHass();
  return el;
};

describe('EPB.doctor - the cards on this page', () => {
  let card: CardEl;

  // A browser console shows an element as a node; Node's walks happy-dom's
  // whole window into it and runs out of memory. The returns are what we test.
  const muted = { info: console.info, table: Reflect.get(console, 'table') as unknown };
  before(() => {
    console.info = () => undefined;
    Reflect.set(console, 'table', () => undefined);
  });
  // dom-setup empties the page after every test.
  beforeEach(async () => {
    card = mount(CARD, { entity: TEST_ENTITY });
    mount(MULTI, { entities: [TEST_ENTITY, TEST_ENTITY] });
    await flushFrames();
  });
  after(() => {
    Object.assign(console, muted);
  });

  test("cards() finds a card, a Multi and the Multi's own rows", () => {
    const found = cards().map((element) => element.localName);
    assert.equal(found.filter((tag) => tag === MULTI).length, 1);
    assert.equal(found.filter((tag) => tag === CARD).length, 3, 'the card and its two Multi rows');
  });

  test('inspect() climbs from an element inside the card to the card', () => {
    const inner = card.shadowRoot?.querySelector('ha-card');
    assert.ok(inner, 'no ha-card inside the card');
    const report = inspect(inner);
    assert.ok(report?.element === card, 'inspect() reached another element');
    assert.equal(report?.entity, TEST_ENTITY);
    const drawnFrom = report?.drawnFrom as { value: number; min: number; max: number };
    assert.deepEqual([drawnFrom.value, drawnFrom.min, drawnFrom.max], [42, 0, 100]);
    const kept = Object.keys(report?.keptConfig as object);
    assert.ok(kept.includes('entity') && !kept.some((key) => SETTLED_KEYS.includes(key)), kept.join());
  });

  test('inspect() sums up what the bar is drawn from on one line, empty when nothing computes', async () => {
    const missing = mount(CARD, { entity: 'sensor.missing' });
    const flat = mount(CARD, { entity: TEST_ENTITY, min_value: 50, max_value: 50 });
    await flushFrames();
    assert.equal(inspect(card)?.drawn, 'min 0 · max 100 · value 42 · 42%');
    assert.equal(inspect(missing)?.drawn, '');
    assert.equal(inspect(flat)?.drawn, '');
  });

  test('inspect() takes the number cards() lists, and says so when nothing matches', () => {
    assert.ok(inspect(cards().indexOf(card))?.element === card, 'inspect(n) reached another element');
    assert.equal(inspect(document.body), null);
  });

  test('a Multi row says which card it sits in', () => {
    const row = cards().find((element) => element.getRootNode() !== document);
    assert.equal(inspect(row)?.inside, MULTI);
  });

  test('a sound card, an entity not found, a deprecated option: each says so', async () => {
    const missing = mount(CARD, { entity: 'sensor.missing' });
    const deprecated = mount(CARD, { entity: TEST_ENTITY, disable_unit: true });
    await flushFrames();
    assert.deepEqual([inspect(card)?.config, inspect(card)?.['entity state']], ['✅ ok', '✅ ok']);
    assert.equal(inspect(missing)?.['entity state'], '🚫 not found');
    const report = inspect(deprecated);
    assert.equal(report?.config, '⚠️ deprecated');
    assert.match(String(report?.details), /deprecated: disable_unit/);
  });

  test('a dropped bar_effect is no effect, on a card and on the Multi row that drops it', async () => {
    const dropped = mount(CARD, { entity: TEST_ENTITY, bar_effect: ['wave'] });
    const multi = mount(MULTI, { entities: [TEST_ENTITY, { entity: TEST_ENTITY, bar_effect: ['wave'] }] });
    await flushFrames();
    assert.equal(inspect(dropped)?.config, '🧹 no effect');
    const rows = cards().filter((element) => (element.getRootNode() as ShadowRoot).host === multi);
    assert.deepEqual(
      rows.map((row) => inspect(row)?.config),
      ['✅ ok', '🧹 no effect'],
    );
  });

  test('a Multi is judged and copied as written, its deprecated options included', async () => {
    const multi = mount(MULTI, { value_position: 'right', entities: [TEST_ENTITY, TEST_ENTITY] });
    await flushFrames();
    assert.equal(inspect(multi)?.config, '⚠️ deprecated');
    const report = copy(multi) ?? '';
    assert.match(report, /migrate config : yes/);
    assert.match(report, /value_position: right {2}# deprecated/);
  });
});

describe('EPB.doctor - the issue report', () => {
  test('an attribute the entity lacks is said in the report, never as a cleanup', () => {
    const missing = { entity: TEST_ENTITY, attribute: 'nope' };
    const reportOf = (config: Record<string, unknown>) => issueReportFor(config as unknown as LovelaceConfig);
    const NOTE = 'attribute: nope {2}# not on the entity right now';
    const card = reportOf({ type: CARD_TYPE, ...missing, max_value: missing });
    assert.equal(card.match(new RegExp(NOTE, 'g'))?.length, 2);
    assert.match(card, /migrate config : no\ncleanup config : no\n(?!editor button)/);
    const multi = reportOf({ type: `custom:${MULTI}`, attribute: 'nope', entities: [TEST_ENTITY, missing] });
    assert.match(multi, new RegExp(`\\n${NOTE} on row 1\\n`));
    assert.match(multi, new RegExp(`\\n +${NOTE}\\n`));
    const unknownEntity = { entity: GONE_ENTITY, attribute: 'nope' };
    assert.doesNotMatch(reportOf({ type: CARD_TYPE, ...unknownEntity }), /right now/);
  });

  test('every error the card meets in Home Assistant is marked at its key, never as a cleanup', () => {
    const gone = { entity: GONE_ENTITY };
    const reportOf = (config: Record<string, unknown>) =>
      issueReportFor({ type: CARD_TYPE, ...config } as unknown as LovelaceConfig);
    const NOT_FOUND = 'entity: sensor.nope {2}# entity not found';
    assert.match(reportOf(gone), new RegExp(`\\n${NOT_FOUND}`));
    const card = reportOf({
      entity: TEST_ENTITY,
      attribute: 'friendly_name',
      max_value: gone,
      watermark: { high: { value: gone } },
      alert_when: { above: gone },
      bar_stack: { entities: [gone] },
    });
    assert.equal(card.match(new RegExp(NOT_FOUND, 'g'))?.length, 4);
    assert.match(card, /\nattribute: friendly_name {2}# present · text; invalid · number expected\n/);
    assert.match(card, /migrate config : no\ncleanup config : no\n(?!editor button)/);
    const multi = reportOf({ type: `custom:${MULTI}`, max_value: gone, entities: [TEST_ENTITY, GONE_ENTITY, gone] });
    assert.match(multi, /\n +- sensor\.nope {2}# entity not found\n/);
    assert.match(multi, new RegExp(`\\n +- ${NOT_FOUND}`));
    assert.match(multi, new RegExp(`\\n +${NOT_FOUND}`));
  });

  test('a refused value reads without a second colon, an absent key is named', () => {
    const report = issueReportFor({ type: CARD_TYPE, decimal: -1 } as unknown as LovelaceConfig);
    assert.match(report, /\ndecimal: -1 {2}# invalid · positive integer expected\n/);
    const segments = issueReportFor({ type: CARD_TYPE, bar_segments: 1 } as unknown as LovelaceConfig);
    assert.match(segments, /\nbar_segments: 1 {2}# invalid · positive integer ≥ 2 expected\n/u);
    assert.match(report, /\n# invalid · entity is missing\n/);
  });

  test('a failed template is marked from the live card: its message, or what it returned', () => {
    const config = { type: CARD_TYPE, entity: TEST_ENTITY, name_info: '{{ x }}' };
    const live = Object.assign(document.createElement('div'), {
      _cardView: { jinjaState: { failure: (key: string) => (key === 'max_value' ? '' : null) } },
      _jinjaSubscriptions: {
        diagnose: () => [
          { field: 'name_info', error: "UndefinedError: 'x' is undefined." },
          { field: 'max_value', error: '', result: 'unavailable' },
          { field: 'watermark.low', error: '', result: 12 },
        ],
      },
    });
    const max = { max_value: { jinja: '{{ y }}' }, watermark: { low: { jinja: '{{ z }}' } } };
    const report = issueReportFor({ ...config, ...max } as unknown as LovelaceConfig, live);
    assert.match(report, /name_info: .+# template failed · 'x' is undefined\n/);
    assert.match(report, /\n +jinja: .+# template failed · not a number \(unavailable\)\n/);
    assert.equal(report.match(/# template failed/g)?.length, 2);
  });

  test("a Multi's issue report sends to the editor of the row to clean", () => {
    const entities = [TEST_ENTITY, { entity: TEST_ENTITY, bar_effect: ['wave'] }];
    const config = { type: `custom:${MULTI}`, hide: ['icon'], entities } as unknown as LovelaceConfig;
    const report = issueReportFor(config);
    assert.match(report, /migrate config : no\ncleanup config : yes\neditor button {2}: Clean up config \(row 2\)/);
  });
});

describe('EPB.doctor - what the report found in Home Assistant', () => {
  const WASHER = 'sensor.washer';
  const BLIND = 'cover.blind';
  const entityOf = (id: string, state: string, attributes = {}) => ({ [id]: { entity_id: id, state, attributes } });
  after(() => {
    HassProviderSingleton.getInstance().hass = makeHass() as never;
  });

  test('what is there is described at its key too: the state, the type, never the value', () => {
    const provider = HassProviderSingleton.getInstance();
    const attributes = { left: 42, size: '12 kg', hot: true, steps: [1], more: { a: 1 } };
    provider.hass = makeHass({
      states: {
        ...entityOf(WASHER, 'secret_program', attributes),
        ...entityOf('sensor.off', 'unavailable'),
        ...entityOf('sensor.new', 'unknown'),
        ...entityOf('number.limit', '8765'),
      },
    }) as never;
    const attribute = (name: string) => ({ entity: WASHER, attribute: name });
    const report = issueReportFor({
      type: CARD_TYPE,
      ...attribute('left'),
      min_value: { entity: 'sensor.off' },
      max_value: { entity: 'number.limit' },
      watermark: { high: { entity: 'sensor.new' } },
      bar_stack: { entities: ['size', 'hot', 'steps', 'more'].map(attribute) },
    } as unknown as LovelaceConfig);
    for (const line of [
      'entity: sensor.washer  # available',
      'attribute: left  # present · number',
      'entity: sensor.off  # unavailable',
      'entity: number.limit  # available · number',
      'entity: sensor.new  # unknown',
      'attribute: size  # present · text read as a number',
      'attribute: hot  # present · true/false; invalid · number expected',
      'attribute: steps  # present · list; invalid · number expected',
      'attribute: more  # present · object; invalid · number expected',
    ])
      assert.ok(report.includes(`${line}\n`), line);
    assert.doesNotMatch(report, /secret_program|8765|12 kg/);
  });

  test('without an attribute, the one the card reads on its own is named', () => {
    HassProviderSingleton.getInstance().hass = makeHass({
      states: {
        ...entityOf(BLIND, 'open', { current_position: 65 }),
        ...entityOf('light.lamp', 'off'),
        ...entityOf('timer.tea', 'idle'),
        ...entityOf(WASHER, 'run'),
      },
    }) as never;
    const reportOf = (config: Record<string, unknown>) =>
      issueReportFor({ type: CARD_TYPE, ...config } as unknown as LovelaceConfig);
    const blind = 'entity: cover.blind  # available · automatic attribute current_position · number\n';
    assert.ok(reportOf({ entity: BLIND }).includes(blind));
    // Everywhere an entity is read, not on the card's own alone.
    const marks = reportOf({ entity: WASHER, watermark: { high: { entity: BLIND } } });
    assert.ok(marks.includes(blind));
    assert.match(marks, /\nentity: sensor\.washer {2}# available · text\n/);
    assert.match(
      reportOf({ entity: 'light.lamp' }),
      /light\.lamp {2}# available · automatic attribute brightness · not on the entity right now\n/,
    );
    assert.match(reportOf({ entity: 'timer.tea' }), /timer\.tea {2}# available · timer\n/);
    // A template's percent reads neither.
    assert.match(reportOf({ type: `${CARD_TYPE}-template`, entity: BLIND }), /cover\.blind {2}# available\n/);
  });
});
