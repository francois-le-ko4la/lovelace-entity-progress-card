import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AutoRefresh } from '../../../src/card/core/core/auto-refresh.js';

test('a tick that throws does not stop the countdown', () => {
  let due: (() => void) | null = null;
  let armed = 0;
  const refresh = new AutoRefresh({
    view: () => ({ nextTickAt: (now: number) => now }),
    resourceManager: () => ({
      has: () => due !== null,
      remove: () => undefined,
      setTimeout: (handler: () => void) => {
        armed += 1;
        due = handler;
      },
    }),
    onTick: () => {
      throw new Error('boom');
    },
  } as unknown as ConstructorParameters<typeof AutoRefresh>[0]);

  refresh.manage();
  assert.equal(armed, 1);
  const fire = due as unknown as () => void;
  due = null; // a fired timer is no longer held
  assert.throws(fire, /boom/);
  assert.equal(armed, 2);
});

test('a deadline months away is waited for, not fired in a loop', () => {
  const at = Date.now() + 365 * 86400000;
  const delays: number[] = [];
  const handlers: (() => void)[] = [];
  let ticks = 0;
  const refresh = new AutoRefresh({
    view: () => ({ nextTickAt: () => at }),
    resourceManager: () => ({
      has: () => false,
      remove: () => undefined,
      setTimeout: (handler: () => void, delay: number) => {
        handlers.push(handler);
        delays.push(delay);
      },
    }),
    onTick: () => {
      ticks += 1;
    },
  } as unknown as ConstructorParameters<typeof AutoRefresh>[0]);

  refresh.manage();
  handlers[0]?.();
  assert.deepEqual(delays, [2147483647, 2147483647]);
  assert.equal(ticks, 0);
});
