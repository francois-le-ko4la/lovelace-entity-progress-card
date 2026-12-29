/*
 * bar_position: icon draws the bar as a ring round the icon (styles.ts): no
 * straight bar is built, the ring's layers sit in the shape, and the bar's own
 * marks reach their ring twins through the same shown/wm-* classes.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import '../../../src/index.js';
import { RING_CSS } from '../../../src/utils/styles/ring.js';

type CardEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown };

const CARD = 'entity-progress-card';
const RING = { bar_position: 'icon' };

const mount = async (tag: string, extra: Record<string, unknown>) => {
  const el = document.createElement(tag) as CardEl;
  el.setConfig?.({ type: `custom:${tag}`, entity: TEST_ENTITY, ...extra });
  document.body.appendChild(el);
  el.hass = makeHass();
  await flushFrames();
  return el;
};

const haCard = (el: Element) => el.shadowRoot?.querySelector('ha-card') ?? null;

describe('bar_position: icon', () => {
  test('a ring instead of a bar: no bar container, the layers in the shape', async () => {
    const everything = {
      watermark: { low: 20, high: 80 },
      peak_marker: { range: true, min: true, max: true, average: true },
      theme: 'optimal_when_high',
      bar_color_mode: 'rainbow_full',
    };
    const root = (await mount(CARD, { ...RING, ...everything })).shadowRoot;
    assert.ok(haCard(root?.host as Element)?.classList.contains('bar-around-icon'));
    assert.equal(root?.querySelector('.bar-container'), null, 'a straight bar was built');
    for (const layer of ['ring-low', 'ring-high', 'ring-range', 'ring-min', 'ring-max', 'ring-avg', 'ring-mark']) {
      assert.ok(root?.querySelector(`.shape .${layer}`), `no ${layer} in the shape`);
    }
  });

  test('a layer nothing asks for is not built', async () => {
    const root = (await mount(CARD, { ...RING, watermark: { low: 20, high: false } })).shadowRoot;
    const layers = [...(root?.querySelectorAll('.ring-layer, .ring-mark, .ring-zero') ?? [])].map(
      (el) => el.classList[0],
    );
    assert.deepEqual(layers, ['ring-low']);
  });

  test('one arc from the start, two from the zero, each as the stroke and as the stencil', async () => {
    const arcs = async (extra: Record<string, unknown>) => {
      const root = (await mount(CARD, { ...RING, ...extra })).shadowRoot;
      return ['.ring-stroke', '.ring-stencil'].map(
        (copy) => root?.querySelectorAll(`g${copy} > .ring-arc:not(.ring-cap)`).length,
      );
    };
    assert.deepEqual(await arcs({}), [1, 1]);
    assert.deepEqual(await arcs({ center_zero: true, min_value: -100 }), [2, 2]);
  });

  // An SVG stroke cannot take a gradient: the painted disc is shown instead.
  test('the painted disc for a gradient only, whatever writes it', async () => {
    const isPainted = async (extra: Record<string, unknown>) =>
      haCard(await mount(CARD, { ...RING, ...extra }))?.classList.contains('ring-gradient');
    const theme = 'optimal_when_high';
    assert.equal(await isPainted({ bar_color: 'red' }), false);
    assert.equal(await isPainted({ theme }), false, 'a theme in its auto mode is one color');
    assert.equal(await isPainted({ theme, bar_color_mode: 'rainbow' }), true);
    assert.equal(await isPainted({ bar_color: 'conic-gradient(red, blue)' }), true);
    assert.equal(await isPainted({ bar_position: 'default', theme, bar_color_mode: 'rainbow' }), false);
  });
});

describe('bar_position: icon, what it tells and how it sits', () => {
  test('a screen reader still gets a progressbar, kept at the value', async () => {
    const progress = (await mount(CARD, RING)).shadowRoot?.querySelector('[role="progressbar"]');
    assert.ok(progress, 'no progressbar left once the bar is a ring');
    assert.equal(progress.getAttribute('aria-valuenow'), '42');
  });

  test('it is named after the card, and signed under center_zero, as the bar is', async () => {
    const attributes = async (extra: Record<string, unknown>) => {
      const progress = (await mount(CARD, extra)).shadowRoot?.querySelector('[role="progressbar"]');
      return ['aria-labelledby', 'aria-valuemin', 'aria-valuemax'].map((name) => progress?.getAttribute(name));
    };
    for (const extra of [{}, { center_zero: true, min_value: -100 }])
      assert.deepEqual(await attributes({ ...RING, ...extra }), await attributes(extra));
  });

  // Firefox draws nothing for an SVG mask holding a clip-path.
  test('no clip-path on what the stencil holds', () => {
    const rules = RING_CSS.split('}').filter((rule) => rule.includes('clip-path:') && !rule.includes('.ring-progress'));
    assert.deepEqual(rules, []);
  });

  // Chrome 92 runs no transition on a typed property: the pill jumped there.
  test('every transition is on a plain property, the pill on its transform', () => {
    const rules = RING_CSS.split('}').filter((rule) => rule.includes('transition:'));
    assert.deepEqual(
      rules.filter((rule) => /transition:\s*--/.test(rule)),
      [],
    );
    const pill = rules.find((rule) => rule.includes('.transition-ready .ring-mark'));
    assert.match(pill ?? '', /transition: transform var\(--progress-transition\)/);
  });

  test('never the class "icon": the icon element owns it', async () => {
    const el = await mount(CARD, RING);
    assert.equal(haCard(el)?.classList.contains('icon'), false);
  });

  test("a watermark reaches its ring twin, shown and typed like the bar's own", async () => {
    const el = await mount(CARD, { ...RING, watermark: { low: 20, high: 80, type: 'line' } });
    const low = el.shadowRoot?.querySelector('.ring-low');
    assert.ok(low?.classList.contains('shown'), 'the low mark is not shown');
    assert.ok(low?.classList.contains('wm-line'), 'the low mark lost its type');
  });

  test('xlarge thickens the ring, it adds no grid row', async () => {
    const ring = await mount(CARD, { ...RING, bar_size: 'xlarge' });
    const plain = await mount(CARD, {});
    const rows = (el: Element) =>
      (el as unknown as { _cardView: { grid: { minRows: number } } })._cardView.grid.minRows;
    assert.equal(rows(ring), rows(plain));
  });

  test('a badge takes it too, and nothing past default and icon', async () => {
    const badge = await mount('entity-progress-badge', RING);
    assert.ok(haCard(badge)?.classList.contains('bar-around-icon'));
    const top = await mount('entity-progress-badge', { bar_position: 'top' });
    assert.equal(haCard(top)?.classList.contains('top'), false, 'a badge accepted bar_position: top');
  });
});
