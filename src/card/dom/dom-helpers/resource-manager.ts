import { CARD_CONTEXT } from '../../../utils/parameters.js';
import { is } from '../../../utils/common-checks.js';
import { initLogger, type LoggerInstance } from '../../../utils/log.js';

type CleanupFn = () => void;

class ResourceManager {
  readonly #debug = CARD_CONTEXT.debug.ressourceManager;
  readonly #log: LoggerInstance | null = null;
  readonly #resources = new Map<string, CleanupFn>();
  readonly #throttles = new Map<string, { lastCall: number }>();

  constructor() {
    this.#log = initLogger(this, 'ResourceManager', this.#debug, ['add', 'remove', 'cleanup']);
  }

  // ─── PUBLIC API METHODS ───────────────────────────────────────────────────

  add(cleanupFn: CleanupFn, id?: string): string {
    if (!is.func(cleanupFn)) {
      throw new Error('Resource must be a function');
    }
    const finalId = id || this.#generateUniqueId();
    if (this.#resources.has(finalId)) {
      this.remove(finalId);
      this.#log?.debug(`Remove: ${finalId}`);
    }
    this.#resources.set(finalId, cleanupFn);
    this.#log?.debug(`Set: ${finalId}`);

    return finalId;
  }

  has(id: string): boolean {
    return this.#resources.has(id);
  }

  setTimeout(handler: () => void, timeout: number, id?: string): string {
    this.#log?.debug('Starting timeout with id:', id);
    const finalId = id || this.#generateUniqueId();
    // Dropped before the handler runs, which may re-arm the same id.
    const timerId = setTimeout(() => {
      this.#resources.delete(finalId);
      handler();
    }, timeout);
    this.#log?.debug('Timeout started with timerId:', timerId);
    return this.add(() => clearTimeout(timerId), finalId);
  }

  addEventListener(
    target: EventTarget,
    event: string,
    handler: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
    id?: string,
  ): string {
    target.addEventListener(event, handler, options);
    return this.add(() => target.removeEventListener(event, handler, options), id);
  }

  addSubscription(unsubscribeFn: () => void, id?: string): string {
    return this.add(() => {
      unsubscribeFn();
    }, id);
  }

  throttleDebounce(fn: () => void, delay: number, id: string) {
    const now = Date.now();
    const keys = {
      throttle: `${id}-throttle`,
      debounce: `${id}-debounce`,
    };

    // Throttle — exec if time is over
    const context = this.#throttleState(keys.throttle);

    // CF5 - issue (medium) resolved - trailing run only for throttled calls,
    // and a leading run cancels it: an isolated call ran fn() twice.
    if (now - context.lastCall >= delay) {
      context.lastCall = now;
      if (this.#resources.has(keys.debounce)) this.remove(keys.debounce);
      fn();
      this.#log?.debug('ThrottleDebounce immediate - ', id);
      return;
    }

    // Debounce — catch up throttled calls after delay
    if (this.#resources.has(keys.debounce)) {
      this.remove(keys.debounce);
    }
    this.setTimeout(
      () => {
        context.lastCall = Date.now();
        fn();
        this.#log?.debug('ThrottleDebounce trailing - ', id);
      },
      delay,
      keys.debounce,
    );
  }

  resetThrottle(id: string) {
    this.#throttles.delete(id);
  }

  #throttleState(id: string): { lastCall: number } {
    let state = this.#throttles.get(id);
    if (!state) {
      state = { lastCall: 0 };
      this.#throttles.set(id, state);
      this.add(() => this.resetThrottle(id), id);
    }
    return state;
  }

  remove(id: string) {
    const cleanupFn = this.#resources.get(id);
    if (cleanupFn) {
      try {
        cleanupFn();
      } catch (e) {
        console.error(`[ResourceManager] Error while removing '${id}'`, e);
      }
      this.#resources.delete(id);
      this.#log?.debug(`Removed: ${id}`);
    }
  }

  cleanup() {
    for (const [id, cleanupFn] of this.#resources) {
      try {
        cleanupFn();
      } catch (e) {
        console.error(`[ResourceManager] Error while clearing '${id}'`, e);
      }
      this.#log?.debug(`Cleared: ${id}`);
    }
    this.#resources.clear();
    this.#throttles.clear();
    this.#log?.debug('All resources cleared.');
  }

  // ─── PRIVATE METHODS ──────────────────────────────────────────────────────

  #generateUniqueId(): string {
    let id: string;
    do {
      id = Math.random().toString(36).slice(2, 8);
    } while (this.#resources.has(id));
    return id;
  }
}

export { ResourceManager };
