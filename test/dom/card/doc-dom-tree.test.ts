/*
 * theme.md draws the DOM for card-mod/UIX selectors: every tree, and every
 * element of its table, is held against the card that is really built.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import { META } from '../../../src/utils/meta.js';
import '../../../src/index.js';

type Rec = Record<string, unknown>;
type Node = { selector: string; children: Node[] };
type CardEl = HTMLElement & { setConfig: (c: unknown) => void; hass: unknown };
type Case = [variant: keyof typeof META.types, config: Rec];

const ELLIPSIS = '…';
const text = fs.readFileSync('docs/theme.md', 'utf8');
const section = text.split('\n### DOM\n')[1]?.split(/^#{1,3} /m)[0] ?? '';

// A level is four characters wide; what follows the selector is a comment.
const parse = (block: string): Node => {
  const root: Node = { selector: '', children: [] };
  const path = [root];
  for (const line of block.trimEnd().split('\n')) {
    const at = line.search(/[^\s│├└─]/u);
    const node: Node = { selector: line.slice(at).split(' ')[0] ?? '', children: [] };
    path.length = at / 4 + 1;
    path.at(-1)?.children.push(node);
    path.push(node);
  }
  return root.children[0] ?? root;
};
const trees = [...section.matchAll(/^```text\n([\s\S]*?)^```$/gm)].map(([, block = '']) => parse(block));

const nameOf = (el: Element) => [el.localName, ...el.classList].join('.');

const compare = (node: Node, el: Element, where: string) => {
  const here = `${where} > ${node.selector}`;
  assert.ok(el.matches(node.selector), `${here}: the card has ${nameOf(el)}`);
  const drawn = node.children.filter(({ selector }) => selector !== ELLIPSIS);
  const real = [...el.children];
  // An ellipsis closes a list: the tree stops there.
  if (drawn.length === node.children.length) {
    assert.deepEqual(real.slice(drawn.length).map(nameOf), [], `${here}: missing from the page`);
  }
  drawn.forEach((child, index) => {
    const match = real[index];
    assert.ok(match, `${here} > ${child.selector}: not in the card`);
    compare(child, match, here);
  });
};

// On: an icon only moves while its entity is active.
const LAMP = 'light.lamp';
const hass = () => {
  const stub = makeHass();
  const lamp = { entity_id: LAMP, state: 'on', attributes: { brightness: 100 } };
  return { ...stub, states: { ...(stub as { states: Rec }).states, [LAMP]: lamp } };
};

const mount = async ([variant, config]: Case) => {
  const tag = META.types[variant].typeName;
  const el = document.createElement(tag) as CardEl;
  el.setConfig({ type: `custom:${tag}`, ...config });
  el.hass = hass();
  document.body.append(el);
  await flushFrames();
  await flushFrames();
  return el;
};

const card = (config: Rec): Case => ['card', { entity: TEST_ENTITY, ...config }];
const watermark = { low: 10, high: 90 };
const everyPeak = { min: true, max: true, average: true, range: true };
const alert = (highlight: string, animation?: string) => ({ above: 1, highlight, ...(animation && { animation }) });
const template = { name: 'a', secondary: 'b', percent: '50' };

const FULL_SCALE = { theme: 'critical_when_high', bar_color_mode: 'rainbow_full' };
// A token with no text behind it has no element.
const TEXTS = { name: 'a', name_info: 'b', custom_info: 'c', state_content: ['last_changed'] };

// In the page's order.
const TREES: [title: string, config: Case][] = [
  ['card', card({ trend_indicator: true, watermark, peak_marker: everyPeak, alert_when: alert('background') })],
  ['vertical', card({ layout: 'vertical' })],
  ['below', card({ bar_position: 'below' })],
  ['background', card({ bar_position: 'background' })],
  ['overlay', card({ bar_position: 'overlay' })],
  ['compact_below', card({ bar_position: 'compact_below' })],
  ['single_line', card({ density: 'single_line' })],
  ['icon', card({ bar_position: 'icon', watermark, peak_marker: everyPeak })],
  ['center_zero', card({ center_zero: true, watermark })],
  ['multiline', card({ multiline: true })],
  [
    'content_order',
    card({
      ...TEXTS,
      content_order: [
        ['name', 'name_info', 'value'],
        ['info', 'state_content', 'bar'],
      ],
    }),
  ],
  ['template', ['template', template]],
  ['badge', ['badge', { entity: TEST_ENTITY }]],
  ['feature', ['feature', { entity: TEST_ENTITY }]],
  ['multi', ['multiCard', { entities: [TEST_ENTITY, TEST_ENTITY] }]],
];

describe('theme.md DOM trees', () => {
  test('one config per tree', () => assert.equal(trees.length, TREES.length));

  TREES.forEach(([title, config], index) =>
    test(title, async () => {
      const el = await mount(config);
      const tree = trees[index];
      assert.ok(tree);
      const root = el.shadowRoot?.querySelector(tree.selector);
      assert.ok(root, `${tree.selector} is not in the card`);
      compare(tree, root, title);
      el.remove();
    }),
  );
});

// By the last class of the page's selector.
const ADDED: Record<string, Case> = {
  'status-label-container': card({ status_label: 'x' }),
  'status-label': card({ status_label: 'x' }),
  'status-label-ping': card({ status_label: 'x', alert_when: alert('label', 'ping') }),
  'alert-layer': card({ alert_when: alert('border', 'ping') }),
  'icon-ping': card({ entity: LAMP, icon_animation: 'ping' }),
  'value-mark-track': card(FULL_SCALE),
  'value-mark': card(FULL_SCALE),
  'segment-cell': card({ bar_segments: 3 }),
  'wave-bubble': card({ bar_position: 'background', bar_orientation: 'up', bar_effect: 'wave' }),
};

describe('theme.md elements an option adds', () => {
  const rows = [...section.matchAll(/^\| `([^`]+)`/gm)].map(([, selector = '']) => selector);
  const keyOf = (selector: string) => selector.split('.').at(-1) ?? '';

  test('every row is checked', () => assert.deepEqual(rows.map(keyOf), Object.keys(ADDED)));

  rows.forEach((selector) =>
    test(selector, async () => {
      const added = ADDED[keyOf(selector)];
      assert.ok(added);
      const [plain, el] = [await mount(card({})), await mount(added)];
      assert.ok(el.shadowRoot?.querySelector(selector), 'not in the card');
      assert.equal(plain.shadowRoot?.querySelector(selector), null, 'there without the option');
      plain.remove();
      el.remove();
    }),
  );
});
