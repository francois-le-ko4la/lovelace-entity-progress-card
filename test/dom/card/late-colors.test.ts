/*
 * A Multi-Card's rows connect before their <ha-card> frame has rendered its
 * slot: the browser computes no style there, so the colors read off the page
 * (text_effect: contrast, the pill) come back empty on the first paint. They
 * are asked again once, on the next frame, not at the next state change.
 */

import { test, describe, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import { CARD } from '../../../src/utils/parameters.js';
import { ThemeManager } from '../../../src/card/color/theme-manager.js';
import '../../../src/index.js';

const CARD_TAG = 'entity-progress-card';
const TEMPLATE_TAG = 'entity-progress-card-template';
const TEXT_BOX = '.ellipsis-wrapper';
const INK_FILL = '--ink-fill';
const CONTRAST = 'contrast';
const OVERLAY = 'overlay';
type MultiEl = HTMLElement & { setConfig: (c: unknown) => void; hass: unknown };
type Components = ReturnType<typeof ThemeManager.resolveColorOn>;

const YELLOW = { r: 255, g: 235, b: 59, h: 54, s: 100, l: 62 } as unknown as Components;
const original = ThemeManager.resolveColorOn;

// Nothing computes until the frame after `emptyCalls` reads.
const stubColors = (emptyCalls: number) => {
  const reads = { count: 0 };
  ThemeManager.resolveColorOn = () => {
    reads.count += 1;
    return reads.count > emptyCalls ? YELLOW : (null as unknown as Components);
  };
  return reads;
};

const mountRow = async (options: Record<string, unknown>) => {
  const multi = document.createElement('entity-progress-multi-card') as MultiEl;
  multi.setConfig({ type: 'custom:entity-progress-multi-card', entities: [TEST_ENTITY], ...options });
  multi.hass = makeHass();
  document.body.append(multi);
  await flushFrames();
  await flushFrames();
  const row = multi.shadowRoot?.querySelector(CARD_TAG)?.shadowRoot as ShadowRoot;
  return { multi, row };
};

afterEach(() => {
  ThemeManager.resolveColorOn = original;
});

// The text over a bar: its inks, and whether its glyphs were handed to them.
const mountCard = async (tag: string, options: Record<string, unknown>) => {
  const el = document.createElement(tag) as MultiEl;
  el.setConfig({ type: `custom:${tag}`, bar_position: OVERLAY, text_effect: CONTRAST, ...options });
  el.hass = makeHass();
  document.body.append(el);
  await flushFrames();
  const text = el.shadowRoot?.querySelector(TEXT_BOX) as HTMLElement;
  return { el, fill: text.style.getPropertyValue(INK_FILL), isInked: text.classList.contains('inked') };
};

describe('text_effect: contrast never leaves a text without a color', () => {
  const { ResizeObserver: RealObserver } = globalThis;
  const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');

  // Laid out: happy-dom gives no size and never calls an observer.
  before(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { value: 100, configurable: true });
    const noop = () => undefined;
    const laidOut = (callback: () => void) => ({
      observe: () => requestAnimationFrame(callback),
      unobserve: noop,
      disconnect: noop,
    });
    globalThis.ResizeObserver = function observer(callback: () => void) {
      return laidOut(callback);
    } as unknown as typeof ResizeObserver;
  });
  after(() => {
    globalThis.ResizeObserver = RealObserver;
    if (width) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', width);
  });

  test('a Template without any color reads the one its bar draws', async () => {
    const asked: string[] = [];
    ThemeManager.resolveColorOn = (_el, color) => {
      asked.push(color);
      return YELLOW;
    };
    const { fill, isInked } = await mountCard(TEMPLATE_TAG, { name: 'x', percent: '{{ 42 }}' });
    assert.deepEqual(asked, [CARD.style.dynamic.progressBar.color.default]);
    assert.match(fill, /#000/);
    assert.equal(isInked, true);
  });

  test('a mistyped bar_color: the text keeps its own', async () => {
    stubColors(0);
    const { supports } = CSS;
    CSS.supports = () => false;
    const { fill, isInked } = await mountCard(CARD_TAG, { entity: TEST_ENTITY, bar_color: 'nonsense' });
    CSS.supports = supports;
    assert.equal(fill, '');
    assert.equal(isInked, false);
  });

  test('a color that never computes: the text keeps its own', async () => {
    stubColors(Infinity);
    const { isInked } = await mountCard(CARD_TAG, { entity: TEST_ENTITY });
    assert.equal(isInked, false);
  });

  test("any other text_effect asks the bar's colors once per repaint", async () => {
    const { el } = await mountCard(CARD_TAG, { entity: TEST_ENTITY, text_effect: 'none' });
    const card = el as unknown as { _cardView: object; _updateCSS: () => void };
    let reads = 0;
    Object.defineProperty(card._cardView, 'barColor', {
      get: () => {
        reads += 1;
        return 'red';
      },
    });
    card._updateCSS();
    assert.equal(reads, 1);
  });
});

describe('a color the page cannot compute yet', () => {
  test('contrast colors the text of a Multi row without waiting for a state change', async () => {
    stubColors(1);
    const { row } = await mountRow({ bar_position: OVERLAY, text_effect: CONTRAST });
    const text = row.querySelector(TEXT_BOX) as HTMLElement;
    assert.match(text.style.getPropertyValue(INK_FILL), /#000/);
  });

  test('a stacked bar is read color by color, not as one', async () => {
    const asked: string[] = [];
    ThemeManager.resolveColorOn = (_el, color) => {
      asked.push(color);
      return YELLOW;
    };
    await mountRow({
      bar_position: OVERLAY,
      text_effect: CONTRAST,
      bar_color: 'blue',
      bar_stack: { mode: 'stacked', entities: [{ entity: TEST_ENTITY, color: 'red' }] },
    });
    assert.ok(asked.length > 1);
    assert.equal(
      asked.some((color) => color.includes('gradient(')),
      false,
    );
  });

  test('a Template bar colors its text as well', async () => {
    stubColors(0);
    const el = document.createElement(TEMPLATE_TAG) as MultiEl;
    const shared = { entity: TEST_ENTITY, name: 'x', percent: '{{ 42 }}', bar_position: OVERLAY };
    el.setConfig({ type: 'custom:entity-progress-card-template', ...shared, text_effect: CONTRAST });
    el.hass = makeHass();
    document.body.append(el);
    await flushFrames();
    const text = el.shadowRoot?.querySelector(TEXT_BOX) as HTMLElement;
    assert.match(text.style.getPropertyValue(INK_FILL), /#000/);
  });

  test('the alert pill of a Multi row takes its color too', async () => {
    stubColors(2);
    const { row } = await mountRow({ alert_when: { below: 1000, highlight: 'label', label: 'LOW' } });
    const pill = row.querySelector('.status-label') as HTMLElement;
    assert.match(pill.getAttribute('style') ?? '', /255/);
  });

  test('one that never computes is asked again once, not on every frame', async () => {
    const reads = stubColors(Infinity);
    const { multi } = await mountRow({ bar_position: OVERLAY, text_effect: CONTRAST });
    const settled = reads.count;
    for (let frame = 0; frame < 5; frame += 1) await flushFrames();
    assert.equal(reads.count, settled);
    multi.remove();
  });
});
