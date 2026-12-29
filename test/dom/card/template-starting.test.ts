/*
 * While Home Assistant loads, an entity a Template names or reads may not exist
 * yet: the card says so, then draws again with its templates subscribed anew.
 */

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass, TEST_ENTITY } from '../../ha-stubs.js';
import { HassProviderSingleton, type HomeAssistant } from '../../../src/utils/hass-provider.js';
import '../../../src/index.js';

type CardEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown };
type Send = (message: unknown) => void;

const LATE = 'sensor.late';
const STARTING = /(warning|startup_progress)\.starting/;
const TAGS = ['entity-progress-card-template', 'entity-progress-badge-template'];
const RESULTS: Record<string, string> = { '{{ name }}': 'Pump', '{{ icon }}': 'mdi:pump', '{{ percent }}': '30' };
const TEMPLATES = { name: '{{ name }}', icon: '{{ icon }}', percent: '{{ percent }}' };

// The Jinja process (300 ms) and render (80 ms) debounces, in real time.
const settle = async () => {
  await new Promise((resolve) => {
    setTimeout(resolve, 500);
  });
  await flushFrames();
};

// Home Assistant answers each subscription with the entities it read.
const mount = (tag: string, option: Record<string, unknown>, reads: string[]) => {
  const base = makeHass();
  const connection = base.connection as Record<string, unknown>;
  const live = new Set<string>();
  connection.connected = true;
  connection.subscribeMessage = (send: Send, { template }: { template: string }) => {
    live.add(template);
    setTimeout(() => send({ result: RESULTS[template], listeners: { entities: reads } }), 0);
    return Promise.resolve(() => live.delete(template));
  };
  const states = base.states as Record<string, unknown>;
  const loaded = { ...states, [LATE]: { ...(states[TEST_ENTITY] as object), entity_id: LATE } };
  // Shared by every card: left as is, this one subscribes on the last test's.
  HassProviderSingleton.getInstance().hass = base as unknown as HomeAssistant;
  const el = document.createElement(tag) as CardEl;
  el.setConfig?.({ type: `custom:${tag}`, ...TEMPLATES, ...option });
  document.body.appendChild(el);
  const during = async (state: string, isLoaded: boolean) => {
    el.hass = { ...base, states: isLoaded ? loaded : states, config: { version: '2026.9.0', state } };
    await settle();
    return el.shadowRoot?.textContent ?? '';
  };
  return { el, during, live };
};

const assertDrawn = (el: CardEl, live: Set<string>, text: string) => {
  assert.doesNotMatch(text, STARTING);
  assert.match(text, /Pump/);
  assert.equal(el.shadowRoot?.querySelector('.bar-container')?.getAttribute('aria-valuenow'), '30');
  assert.deepEqual([...live].sort(), Object.keys(RESULTS).sort());
};

describe('a Template while Home Assistant starts', () => {
  for (const tag of TAGS) {
    for (const [name, option, reads] of [
      ['its own entity', { entity: LATE }, []],
      ['an entity its templates read', {}, [LATE]],
    ] as const) {
      test(`${tag}: ${name} is not loaded yet`, async () => {
        const { el, during, live } = mount(tag, option, [...reads]);
        assertDrawn(el, live, await during('RUNNING', true));
        assert.match(await during('NOT_RUNNING', false), STARTING);
        assert.equal(live.size, 0);
        assertDrawn(el, live, await during('NOT_RUNNING', true));
        assert.match(await during('NOT_RUNNING', false), STARTING);
        assertDrawn(el, live, await during('RUNNING', true));
      });
    }

    test(`${tag}: drawn when nothing it reads is missing, or HA runs`, async () => {
      const loaded = mount(tag, {}, [TEST_ENTITY]);
      assertDrawn(loaded.el, loaded.live, await loaded.during('NOT_RUNNING', false));
      const missing = mount(tag, { entity: LATE }, [LATE]);
      assertDrawn(missing.el, missing.live, await missing.during('RUNNING', false));
    });
  }
});
