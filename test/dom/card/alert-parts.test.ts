/*
 * alert_when's layers (the ping and blink copy of the card, the tint, the
 * pill's ping) are built for a config that can use them, and for no other.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import '../../../src/index.js';

type CardEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown };

const PARTS = '.alert-layer, .alert-tint, .status-label-ping, .icon-ping';

const partsOf = async (extra: Record<string, unknown>) => {
  const el = document.createElement('entity-progress-card') as CardEl;
  el.setConfig?.({ type: 'custom:entity-progress-card', entity: TEST_ENTITY, ...extra });
  document.body.appendChild(el);
  el.hass = makeHass();
  await flushFrames();
  return [...(el.shadowRoot?.querySelectorAll(PARTS) ?? [])].map((part) => part.classList[0]);
};

describe('alert_when layers', () => {
  const CASES: [string, Record<string, unknown>, string[]][] = [
    ['no alert', {}, []],
    ['a status label alone', { status_label: '{{ "Low" }}' }, []],
    ['border blink', { alert_when: { above: 10 } }, ['alert-layer']],
    ['border static', { alert_when: { above: 10, animation: 'static' } }, []],
    ['background static', { alert_when: { above: 10, highlight: 'background' } }, ['alert-tint']],
    [
      'background ping',
      { alert_when: { above: 10, highlight: 'background', animation: 'ping' } },
      ['alert-layer', 'alert-tint'],
    ],
    [
      'label ping',
      { alert_when: { above: 10, highlight: 'label', label: 'High', animation: 'ping' } },
      ['status-label-ping'],
    ],
    [
      'a template, which may ask for any look',
      { alert_when: { jinja: '{{ x }}' } },
      ['alert-layer', 'alert-tint', 'status-label-ping'],
    ],
  ];

  for (const [label, config, expected] of CASES) {
    test(label, async () => {
      assert.deepEqual(await partsOf(config), expected);
    });
  }
});
