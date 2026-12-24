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
