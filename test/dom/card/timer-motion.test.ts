/*
 * A timer's bar is one animation over the whole timer: placed where the timer
 * is, held on pause, never sent back for the second Home Assistant rounds.
 */

import { test, describe, mock, before, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';

import { flushFrames } from '../../dom-setup.js';
import { makeHass } from '../../ha-stubs.js';
import { HassProviderSingleton, type HomeAssistant } from '../../../src/utils/hass-provider.js';
import '../../../src/index.js';

type CardEl = HTMLElement & { setConfig?: (c: unknown) => void; hass?: unknown; _onAutoRefreshTick?: () => void };

const TIMER = 'timer.oven';
const TAG = 'entity-progress-card';
const START = Date.parse('2026-12-28T12:00:00Z');
const MINUTE = 60_000;
const EMPTY = 'translate(-100%, 0%)';

type Frame = { transform?: string; '--ink-shown'?: string };

// happy-dom has no Web Animations: just what the card asks of one.
class FakeAnimation {
  static all: FakeAnimation[] = [];
  state = 'running';
  #rate = 1;
  #held = 0;
  #since = Date.now();
  readonly transforms: string[];
  readonly timing: { duration: number };
  // text_effect: contrast's own move, empty on the bar's.
  readonly inks: string[];

  constructor(frames: Frame[], timing: { duration: number }) {
    this.transforms = frames.map(({ transform }) => transform ?? '');
    this.inks = frames.flatMap((frame) => frame['--ink-shown'] ?? []);
    this.timing = timing;
    FakeAnimation.all.push(this);
  }

  get currentTime() {
    const moved = this.state === 'running' ? (Date.now() - this.#since) * this.#rate : 0;
    return Math.min(this.timing.duration, this.#held + moved);
  }

  set currentTime(time: number) {
    this.#held = time;
    this.#since = Date.now();
  }

  get playbackRate() {
    return this.#rate;
  }

  set playbackRate(rate: number) {
    this.currentTime = Number(this.currentTime);
    this.#rate = rate;
  }

  #enter(state: string) {
    this.currentTime = Number(this.currentTime);
    this.state = state;
  }

  play() {
    this.#enter('running');
  }

  pause() {
    this.#enter('paused');
  }

  cancel() {
    this.#enter('canceled');
  }
}

const live = () => FakeAnimation.all.filter(({ state }) => state !== 'canceled');
const timerAnimation = () => live()[0];
const wait = (ms: number) => mock.timers.setTime(Date.now() + ms);

const timer = (state: string, elapsedS: number, minutes = 1) => {
  const left = minutes * 60 - elapsedS;
  const clock = (s: number) => new Date(s * 1000).toISOString().slice(11, 19);
  const finishes = state === 'active' ? { finishes_at: new Date(Date.now() + left * 1000).toISOString() } : {};
  const at = new Date(Date.now()).toISOString();
  const attributes = { duration: clock(minutes * 60), remaining: clock(left), ...finishes };
  return { entity_id: TIMER, state, attributes, last_changed: at, last_updated: at };
};

const mount = async (option: Record<string, unknown> = {}, state = timer('active', 0)) => {
  const el = document.createElement(TAG) as CardEl;
  const set = async (next: unknown) => {
    el.hass = makeHass({ states: { [TIMER]: next } });
    await flushFrames();
  };
  // Shared by every card: left as is, this one starts on the last test's timer.
  HassProviderSingleton.getInstance().hass = makeHass({ states: { [TIMER]: state } }) as unknown as HomeAssistant;
  el.setConfig?.({ type: `custom:${TAG}`, entity: TIMER, ...option });
  document.body.appendChild(el);
  await set(state);
  const tick = async (ms = 1000) => {
    wait(ms);
    el._onAutoRefreshTick?.();
    await flushFrames();
  };
  return { el, set, tick };
};

before(() => {
  Object.assign(Element.prototype, {
    animate: (frames: Frame[], timing: { duration: number }) => new FakeAnimation(frames, timing),
  });
});
beforeEach(() => {
  document.body.replaceChildren();
  FakeAnimation.all = [];
  mock.timers.enable({ apis: ['Date'], now: START });
});
afterEach(() => mock.timers.reset());

describe("a timer's bar", () => {
  test('one animation, started where the timer is, left alone by the ticks', async () => {
    const { tick } = await mount({}, timer('active', 12));
    const animation = timerAnimation();
    assert.equal(animation?.timing.duration, MINUTE - 12_000);
    await tick();
    await tick();
    assert.deepEqual(FakeAnimation.all, [animation]);
    assert.equal(animation?.currentTime, 2000);
    assert.equal(animation?.playbackRate, 1);
  });

  test('sweeps in from empty to where the timer will be by then', async () => {
    await mount({}, timer('active', 30));
    const [from, to, end] = timerAnimation()?.transforms ?? [];
    assert.equal(from, EMPTY);
    assert.match(to ?? '', /^translate\(-49\.1\d*%, 0%\)$/);
    assert.equal(end, 'translate(0%, 0%)');
  });

  test('text_effect: contrast moves its inks along with the fill', async () => {
    const registered = CSS.registerProperty;
    Object.assign(CSS, { registerProperty: () => undefined });
    await mount({ bar_position: 'overlay', text_effect: 'contrast' }, timer('active', 30));
    Object.assign(CSS, { registerProperty: registered });
    const [bar, ...texts] = live();
    assert.equal(bar?.inks.length, 0);
    assert.ok(texts.length > 0);
    for (const { inks, timing } of texts) {
      assert.deepEqual(timing, bar?.timing);
      assert.deepEqual([inks[0], inks.at(-1)], ['0', '1']);
      assert.match(inks[1] ?? '', /^0\.508/);
    }
  });

  test('held on pause, and on time at the end once resumed', async () => {
    const { set } = await mount();
    const animation = timerAnimation();
    wait(20_900);
    await set(timer('paused', 20));
    wait(5000);
    assert.equal(animation?.currentTime, 20_900);
    await set(timer('active', 20));
    assert.equal(timerAnimation(), animation);
    assert.equal(animation?.currentTime, 20_900);
    wait(40_000);
    assert.equal(Math.round(animation?.currentTime ?? 0), MINUTE);
  });

  test('started again, or back from a sleep: a new sweep to the right place', async () => {
    const { set, tick } = await mount({}, timer('active', 40));
    await set(timer('active', 0));
    assert.equal(live().length, 1);
    assert.equal(timerAnimation()?.timing.duration, MINUTE);
    const animation = timerAnimation();
    if (animation) animation.currentTime = -10_000;
    await tick();
    assert.equal(live().length, 1);
    assert.equal(timerAnimation()?.timing.duration, MINUTE - 1000);
  });

  test('over: every animation goes', async () => {
    const { set } = await mount();
    await set(timer('idle', 0));
    assert.equal(live().length, 0);
  });

  test('taken off the page: none left running, one again once back', async () => {
    const { el } = await mount({}, timer('active', 10));
    el.remove();
    assert.equal(live().length, 0);
    wait(5000);
    document.body.appendChild(el);
    await flushFrames();
    assert.equal(live().length, 1);
    assert.equal(timerAnimation()?.timing.duration, MINUTE - 15_000);
  });
});

// happy-dom lays nothing out: a marker 10 px wide on a 200 px bar.
const withSizes = async (act: (size: (name: string, px: () => number) => void) => Promise<void>) => {
  const names = ['offsetWidth', 'clientWidth'];
  const proto = HTMLElement.prototype;
  const before = names.map((name) => [name, Object.getOwnPropertyDescriptor(proto, name)] as const);
  const size = (name: string, px: () => number) => Object.defineProperty(proto, name, { get: px, configurable: true });
  size('offsetWidth', () => 10);
  size('clientWidth', () => 200);
  try {
    await act(size);
  } finally {
    for (const [name, descriptor] of before) if (descriptor) Object.defineProperty(proto, name, descriptor);
  }
};
const markerStops = () => timerAnimation()?.transforms.map((value) => Number(/translate\(([\d.]+)px/.exec(value)?.[1]));
const FULL_SCALE = { bar_color_mode: 'rainbow_full', theme: 'critical_when_high' };

describe('a timer that starts', () => {
  test('at its start, or a moment late: one steady speed, nothing to catch up', async () => {
    for (const elapsed of [0, 1, 2]) {
      FakeAnimation.all = [];
      const { el } = await mount({}, timer('active', elapsed));
      assert.deepEqual(timerAnimation()?.transforms, [EMPTY, 'translate(0%, 0%)'], `${elapsed} s`);
      assert.equal(timerAnimation()?.timing.duration, MINUTE - elapsed * 1000);
      el.remove();
    }
  });
});

describe("a timer's bar, by option", () => {
  test('reverse: from full to empty', async () => {
    await mount({ reverse: true });
    assert.equal(timerAnimation()?.transforms.at(-1), EMPTY);
  });

  test('upright: from the bottom, or from the top', async () => {
    for (const [bar_orientation, y] of [
      ['up', 100],
      ['down', -100],
    ] as const) {
      FakeAnimation.all = [];
      await mount({ bar_orientation, bar_position: 'overlay', layout: 'vertical' });
      assert.equal(timerAnimation()?.transforms[0], `translate(0%, ${y}%)`);
    }
  });

  test('gradient: stretched, its layer with it, until it is over', async () => {
    const { el, set } = await mount({ bar_effect: 'gradient' });
    const fill = el.shadowRoot?.querySelector('.inner.positive') as HTMLElement;
    assert.equal(live().length, 1);
    assert.equal(timerAnimation()?.transforms[0], 'scale(0, 1)');
    assert.deepEqual([fill.style.transformOrigin, fill.style.getPropertyValue('--inner-size')], ['0% 50%', '1']);
    await set(timer('idle', 0));
    assert.deepEqual([fill.style.transformOrigin, fill.style.getPropertyValue('--inner-size')], ['', '']);
  });

  test("a theme's zones stand still behind the moving edge", async () => {
    const { el, set, tick } = await mount({ bar_color_mode: 'segment', theme: 'critical_when_high' });
    const layer = () => el.shadowRoot?.querySelector<HTMLElement>('.inner.positive > .timer-zones');
    const [fill, zones] = live();
    assert.deepEqual([fill?.transforms.at(0), zones?.transforms.at(0)], [EMPTY, 'translate(100%, 0%)']);
    assert.match(layer()?.getAttribute('style') ?? '', /linear-gradient/);
    await tick();
    assert.equal(live().length, 2);
    await set(timer('idle', 0));
    assert.equal(live().length, 0);
    assert.equal(layer(), null);
  });

  test('rainbow: blended again on each tick, the same animations going on', async () => {
    const { el, tick } = await mount({ bar_color_mode: 'rainbow', theme: 'optimal_when_low' }, timer('active', 20));
    const zones = () => el.shadowRoot?.querySelector('.inner.positive > .timer-zones')?.getAttribute('style');
    const [before, animations] = [zones(), live()];
    assert.match(before ?? '', /linear-gradient/);
    await tick(3000);
    assert.notEqual(zones(), before);
    assert.deepEqual(live(), animations);
  });

  test('the ring: its value itself, up to two minutes', async () => {
    const previous = globalThis.CSS;
    Object.assign(globalThis, { CSS: { escape: String, registerProperty: () => undefined } });
    try {
      const { el, set } = await mount({ bar_position: 'icon' });
      const arcs = el.shadowRoot?.querySelector<SVGElement>('.ring-svg > *');
      assert.equal(live().length, 1);
      assert.equal(arcs?.style.getPropertyValue('--progress-bar-value'), 'var(--entity-progress-ring-value)');
      await set(timer('idle', 0));
      assert.equal(live().length, 0);
      assert.equal(arcs?.style.getPropertyValue('--progress-bar-value'), '');
      await set(timer('active', 0, 3));
      assert.equal(live().length, 0);
    } finally {
      Object.assign(globalThis, { CSS: previous });
    }
  });
});

describe("a timer's bar, full scale", () => {
  test('the marker moves in px, bends at both ends', () =>
    withSizes(async () => {
      const { set } = await mount(FULL_SCALE);
      assert.equal(live().length, 1);
      assert.deepEqual(markerStops(), [5, 5, 195, 195]);
      await set(timer('idle', 0));
      assert.equal(live().length, 0);
    }));

  test('the marker sweeps in from the start, once laid out', () =>
    withSizes(async (size) => {
      let reads = 0;
      size('offsetWidth', () => (++reads > 1 ? 10 : 0));
      await mount(FULL_SCALE, timer('active', 30));
      assert.equal(live().length, 1);
      assert.equal(markerStops()?.[0], 5);
      assert.ok(Number(markerStops()?.[1]) > 95);
    }));
});

describe('a timer whose bar keeps its steps', () => {
  for (const [name, option, minutes] of [
    ['a tick too small to see', {}, 30],
    ['segments', { bar_segments: 5 }, 1],
    ['a gradient with round ends', { bar_effect: ['gradient', 'radius'] }, 1],
    ['the ring without typed properties', { bar_position: 'icon' }, 1],
    ['wave', { bar_effect: 'wave', bar_orientation: 'up', bar_position: 'overlay', layout: 'vertical' }, 1],
  ] as const) {
    test(`${name}`, async () => {
      const { tick } = await mount(option, timer('active', 0, minutes));
      await tick();
      assert.equal(live().length, 0);
    });
  }
});
