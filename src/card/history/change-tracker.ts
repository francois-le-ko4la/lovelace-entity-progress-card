/*
 * ChangeTracker: detects whether a hass update actually changed anything this
 * card watches, so a redundant refresh can be skipped.
 */

import { CARD_CONTEXT, HA_CONTEXT, SEV } from '../../utils/parameters.js';
import { is } from '../../utils/common-checks.js';
import { Logger, traceInstance, type LoggerInstance } from '../../utils/log.js';
import { sameDeviceEntities, type EntityState, type HomeAssistant } from '../../utils/hass-provider.js';

// What the display reads from hass besides states. HA replaces each only when
// it changes - its formatters a moment after the language they speak.
const CONTEXT_KEYS = [
  'language',
  'locale',
  'localize',
  'formatEntityState',
  'formatEntityAttributeValue',
  'devices',
  'areas',
  'floors',
  'config',
] as const;

class ChangeTracker {
  readonly #log: LoggerInstance;
  #firstTime = true;
  readonly #watchedEntities = new Set<string>();
  readonly #sameDeviceOf = new Set<string>();
  #entityCache: Record<string, EntityState | null> = {};
  #registryCache: Record<string, unknown[]> = {};
  #contextCache: unknown[] = [];
  #awaited: ((hass: HomeAssistant) => boolean) | null = null;
  readonly #templateEntities: () => string[];
  #startup: string | null = null;

  // templateEntities: what the card's templates read, not known to the config.
  constructor(templateEntities: () => string[] = () => []) {
    this.#templateEntities = templateEntities;
    this.#log = Logger.create('ChangeTracker', CARD_CONTEXT.debug.hass ? SEV.debug : SEV.info);
    traceInstance('ChangeTracker', CARD_CONTEXT.debug.instances);
  }

  // ─── PUBLIC API METHODS ───────────────────────────────────────────────────

  // true when this hass changed something the card watches.
  update(hass: HomeAssistant): boolean {
    if (!hass || !this.#hasChanged(hass)) return false;
    this.#updateCache(hass);
    this.#log.debug('HASS need update...!');
    return true;
  }

  // ─── PRIVATE METHODS ──────────────────────────────────────────────────────

  #hasChanged(newHass: HomeAssistant): boolean {
    if (this.#firstTime) {
      this.#firstTime = false;
      return true;
    }
    if (this.#startupOf(newHass) !== this.#startup) return true;
    // CF5 - issue (perf) resolved - a card with no watched entity (Jinja-only)
    // refreshed on every hass update; its content arrives by push only.
    if (!is.nonEmptySet(this.#watchedEntities)) return false;
    if (this.#awaited?.(newHass)) return true;
    if (CONTEXT_KEYS.some((key, index) => newHass?.[key] !== this.#contextCache[index])) return true;

    for (const entityId of this.#entitiesToCheck(newHass)) {
      // CF5 - issue (perf) resolved - HA swaps a state object on change: a
      // reference check replaces two JSON.stringify per entity.
      if ((newHass?.states?.[entityId] ?? null) !== this.#entityCache?.[entityId]) return true;
      // CF5 - issue (medium) resolved - registry fields compared by value,
      // normalized like the cache (undefined vs null read as a change).
      const entry = newHass?.entities?.[entityId];
      const cached = this.#registryCache[entityId];
      if (HA_CONTEXT.registryFields.some((field, index) => (entry?.[field] ?? null) !== cached?.[index])) return true;
    }

    return false;
  }

  // While HA loads, which template entities it has so far; null once it runs.
  #startupOf(hass: HomeAssistant): string | null {
    if (hass.config?.state !== HA_CONTEXT.notRunning) return null;
    return this.#templateEntities()
      .map((entityId) => `${entityId}:${Boolean(hass.states?.[entityId])}`)
      .join();
  }

  #updateCache(hass: HomeAssistant) {
    this.#startup = this.#startupOf(hass);
    this.#entityCache = {};
    this.#registryCache = {};
    this.#contextCache = CONTEXT_KEYS.map((key) => hass?.[key]);
    for (const entityId of this.#entitiesToCheck(hass)) {
      this.#entityCache[entityId] = hass.states?.[entityId] ?? null;
      const entry = hass.entities?.[entityId];
      this.#registryCache[entityId] = HA_CONTEXT.registryFields.map((field) => entry?.[field] ?? null);
    }
  }

  #entitiesToCheck(hass: HomeAssistant): Set<string> {
    if (this.#sameDeviceOf.size === 0) return this.#watchedEntities;
    const entityIds = new Set(this.#watchedEntities);
    for (const entityId of this.#sameDeviceOf) {
      for (const sibling of sameDeviceEntities(hass?.entities, entityId)) entityIds.add(sibling);
    }
    return entityIds;
  }

  watchEntity(entityId: string) {
    if (entityId) {
      this.#watchedEntities.add(entityId);
    }
  }

  // For a detection that reads a status entity on entityId's device rather
  // than entityId itself (washing_machine, battery_charging).
  watchSameDevice(entityId: string) {
    if (entityId) this.#sameDeviceOf.add(entityId);
  }

  // For what hass gives later without replacing anything watched here: one
  // refresh once `ready`, null when there is nothing left to wait for.
  awaitHass(ready: ((hass: HomeAssistant) => boolean) | null) {
    this.#awaited = ready;
  }

  resetWatchedEntities() {
    this.#watchedEntities.clear();
    this.#sameDeviceOf.clear();
  }
}

export { ChangeTracker };
