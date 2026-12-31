/*
 * HassProviderSingleton: the single shared access point to the live Home
 * Assistant hass object (entity/device/area lookups, localization, number
 * formatting) - every class that needs hass state reads it from here instead of
 * holding its own reference.
 */

import { CARD_CONTEXT, HA_CONTEXT, CARD, SEV, VERSION } from './parameters.js';
import { TRANSLATION_KEYS, EDITOR_KEY_START, TRANSLATIONS_CARD, TRANSLATIONS_EDITOR_EN } from './translations.js';
import { is, has, getOrCreate, textOf } from './common-checks.js';
import { Logger, type LoggerInstance } from './log.js';
import { relativeAge } from './clock.js';

// Phantom brand, absent at runtime: no other typed value (an entityId) fits a
// HomeAssistant slot. `any` still does.
declare const hassBrand: unique symbol;

// Only the fields the card reads: a typo fails to compile, any other HA field
// still fits.
type EntityRegistryEntry = { name?: string; device_id?: string; area_id?: string } & Record<string, unknown>;
type DeviceRegistryEntry = { name?: string; name_by_user?: string | null; area_id?: string } & Record<string, unknown>;
type AreaRegistryEntry = { name?: string; floor_id?: string } & Record<string, unknown>;
type FloorRegistryEntry = { name?: string } & Record<string, unknown>;

type HomeAssistant = {
  readonly [hassBrand]: true;
  language: string;
  locale: { number_format?: string } & Record<string, unknown>;
  config: { version?: string } & Record<string, unknown>;
  connection: EventTarget & {
    subscribeMessage: (callback: (msg: unknown) => void, msg: Record<string, unknown>) => Promise<() => void>;
    sendMessagePromise: (msg: Record<string, unknown>) => Promise<unknown>;
  } & Record<string, unknown>;
  states: Record<string, EntityState>;
  entities: Record<string, EntityRegistryEntry>;
  devices: Record<string, DeviceRegistryEntry>;
  areas: Record<string, AreaRegistryEntry>;
  floors: Record<string, FloorRegistryEntry>;
  themes?: { theme?: string; darkMode?: boolean } & Record<string, unknown>;
  // Optional on purpose: HA always provides it, but a key it cannot resolve
  // returns '' (their localize.ts), which is what resolveLabel above leans on.
  localize?: (key: string, ...args: unknown[]) => string;
  formatEntityState?: (stateObj: EntityState) => string;
  hassUrl?: (path: string) => string;
  formatEntityAttributeValue?: (stateObj: EntityState | null, attribute: string) => string;
} & Record<string, unknown>;

// Same phantom-brand pattern, for a single entity's state object
// (`hass.states[entityId]`) - distinct from `HomeAssistant` so the two can't
// be swapped positionally, e.g. in
// `this.#hass?.formatEntityAttributeValue?.(stateObj, prop)` below.
// HA's own websocket client splits this the same way: a stable envelope
// around an `attributes` bag that varies per domain and stays untyped even
// in HA's official types - modeled the same way here, tightened to
// `unknown` values so every read has to narrow.
declare const entityStateBrand: unique symbol;
type EntityState = {
  readonly [entityStateBrand]: true;
  entity_id: string;
  state: string;
  last_changed: string;
  last_updated: string;
  context?: { id: string; user_id: string | null; parent_id: string | null };
  attributes: Record<string, unknown>;
} & Record<string, unknown>;

// One language's editor half, as shipped beside the bundle: the same
// positional array the card half uses, sentinels included.
type EditorRow = readonly (string | 0)[];

// 0 is the "same as English" sentinel (see translations.js). Cached per
// language - base.ts's hass-not-loaded-yet fallback can call this per field.
// The entry is replaced, not mutated, once a language's editor file arrives,
// so a tree already handed out keeps showing what it was built with until its
// holder asks again.
const translationTreeCache = new Map<string, Record<string, unknown>>();

// A value shaped "@<HA key>|<English fallback>" is a label Home Assistant
// already names everywhere else in the interface: translations/ stores the
// pointer, not a copy, so the editor speaks HA's vocabulary in every language
// it supports and follows its rewordings without an update here. Their
// localize() returns '' for a key it doesn't know (their localize.ts), which
// is exactly what makes the fallback fire.
const HA_LABEL_MARKER = '@';
type Localize = (key: string) => string;

function resolveLabel(value: string | number, localize?: Localize): string | number {
  if (!is.string(value) || value[0] !== HA_LABEL_MARKER) return value;
  const separator = value.indexOf('|');
  const haKey = separator === -1 ? value.slice(1) : value.slice(1, separator);
  const fallback = separator === -1 ? haKey : value.slice(separator + 1);
  return localize?.(haKey) || fallback;
}

// English is the fallback dictionary for both halves: the card half ships in
// every language, the editor half only in English (see translations.js).
// Markers are resolved here rather than at each read, so no caller can reach
// a label without them - the editor half is only ever built from
// ensureEditorTranslations, with HA's lovelace fragment loaded.
function buildTranslationTree(
  lang: string,
  localize?: Localize,
  editorValues?: EditorRow | null,
): Record<string, unknown> {
  const cardValues = TRANSLATIONS_CARD[lang as keyof typeof TRANSLATIONS_CARD];
  const tree: Record<string, unknown> = {};
  TRANSLATION_KEYS.forEach((key, i) => {
    const isEditorKey = i >= EDITOR_KEY_START;
    const index = isEditorKey ? i - EDITOR_KEY_START : i;
    const value = isEditorKey ? editorValues?.[index] : cardValues[index];
    const english = isEditorKey ? TRANSLATIONS_EDITOR_EN[index] : TRANSLATIONS_CARD.en[index];
    const segments = key.split('.');
    const leaf = segments.pop() ?? key;
    let node = tree;
    for (const segment of segments) node = (node[segment] ??= {}) as Record<string, unknown>;
    node[leaf] = resolveLabel((value === 0 ? english : (value ?? english)) ?? key, localize);
  });
  return tree;
}

// Languages whose cached tree carries an editor half built with an editor
// open - the only moment HA's lovelace translation fragment is guaranteed
// loaded, and therefore the only moment its labels resolve.
const editorReady = new Set<string>();

// Resolving a locale builds Intl.NumberFormat objects, the costliest step of
// a refresh - and its two inputs change once a session at most.
const numberLocaleCache = new Map<string, string>();

// hass.entities is replaced only when the registry changes: the object itself
// keys its index, and a stale index is freed along with it.
const deviceIndexCache = new WeakMap<object, Map<string, string[]>>();

const entitiesByDevice = (entities: Record<string, EntityRegistryEntry>): Map<string, string[]> =>
  getOrCreate(deviceIndexCache, entities, () => {
    const index = new Map<string, string[]>();
    for (const [entityId, entry] of Object.entries(entities)) {
      const deviceId = entry?.device_id;
      if (deviceId) getOrCreate(index, deviceId, () => []).push(entityId);
    }
    return index;
  });

// Every other entity of entityId's own device. An entity without a unique_id
// is absent from the registry, and so has no device to share.
const sameDeviceEntities = (entities: Record<string, EntityRegistryEntry> | undefined, entityId: string): string[] => {
  const deviceId = entities?.[entityId]?.device_id;
  if (!entities || !deviceId) return [];
  return (entitiesByDevice(entities).get(deviceId) ?? []).filter((id) => id !== entityId);
};

// Last resort when the bundle's own URL can't be read: HACS installs this card
// under its repository name.
const HACS_DIRECTORY = '/hacsfiles/lovelace-entity-progress-card/';
// An editor that has to wait is worse than an editor in English.
const EDITOR_FETCH_TIMEOUT_MS = 4000;

// A file shipped beside the bundle (the editor, its language files): same
// directory, same query - HACS's hacstag or a dev's ?v= - plus the version.
function sidecarUrl(name: string, bundleUrl: string = CARD_CONTEXT.moduleUrl): string {
  const file = `${CARD_CONTEXT.bundleStem}-${name}`;
  try {
    const url = new URL(file, bundleUrl);
    const query = new URL(bundleUrl).searchParams;
    query.set('version', VERSION);
    url.search = query.toString();
    return url.href;
  } catch {
    return `${HACS_DIRECTORY}${file}?version=${encodeURIComponent(VERSION)}`;
  }
}

// One import per page, however many editors open: Home Assistant's own cards
// load theirs the same way. A failed one is retried at the next opening.
let editorModule: Promise<unknown> | null = null;
let editorFile: { status: 'not loaded yet' | 'loading' | 'loaded' | 'failed'; error?: string } = {
  status: 'not loaded yet',
};
const loadEditor = (): Promise<unknown> => {
  if (!editorModule) {
    editorFile = { status: 'loading' };
    editorModule = import(sidecarUrl('editor.js')).then(
      (module: unknown) => {
        editorFile = { status: 'loaded' };
        return module;
      },
      (error: unknown) => {
        editorModule = null;
        editorFile = { status: 'failed', error: (error as Error)?.message ?? String(error) };
        throw error;
      },
    );
  }
  return editorModule;
};

// What EPB.doctor.dump() says about it: "the editor won't open" starts here.
const editorFileReport = (): string =>
  `${editorFile.status}${editorFile.error ? ` (${editorFile.error})` : ''} — ${sidecarUrl('editor.js')}`;

async function fetchEditorRow(lang: string): Promise<EditorRow | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), EDITOR_FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(sidecarUrl(`${lang}.json`), { signal: controller.signal });
    if (!response.ok) return null;
    const row: unknown = await response.json();
    // A file left over from another version would shift every label by one.
    if (!is.array(row) || row.length !== TRANSLATION_KEYS.length - EDITOR_KEY_START) return null;
    return row as EditorRow;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function cachedTranslationTree(lang: string, localize?: Localize): Record<string, unknown> {
  return getOrCreate(translationTreeCache, lang, () => buildTranslationTree(lang, localize));
}

const rtfCache = new Map<string, Intl.RelativeTimeFormat>();

// invalidTypeNumber, invalidTypePositiveIntegerMin2.
const TYPE_CODE_RE = /^invalidType([A-Z][A-Za-z]*?)(?:Min(\d+))?$/;

// getInstance() only: every consumer shares one instance and one hass.
class HassProviderSingleton {
  static #instance: HassProviderSingleton | null = null;
  static readonly #stateProps = new Set(['state', 'last_changed', 'last_updated']);
  readonly #debug = CARD_CONTEXT.debug.hass;
  readonly #log: LoggerInstance | null = null;
  #hass: HomeAssistant | null = null;
  #translations: Record<string, unknown> = {};

  private constructor() {
    this.#log = Logger.create('HassProviderSingleton', this.#debug ? SEV.debug : SEV.info);
  }

  // ─── PUBLIC GETTERS / SETTERS ─────────────────────────────────────────────

  set hass(hass: HomeAssistant) {
    if (!hass) return;
    const firstHass = this.#hass === null;
    const previousLanguage = this.language;
    this.#hass = hass;
    const currentLanguage = this.language;
    if (firstHass || previousLanguage !== currentLanguage) this.#loadTranslations(currentLanguage);
    if (firstHass) {
      this.#log?.debug(
        `first HASS: HA core=${this.#version ?? '?'}, lang=${currentLanguage}, connected=${textOf(hass.connection?.connected ?? '?')}`,
      );
    } else if (previousLanguage !== currentLanguage) {
      this.#log?.debug(`language changed: ${previousLanguage} → ${currentLanguage}`);
    } else {
      this.#log?.debug('HASS updated');
    }
  }

  get hass(): HomeAssistant | null {
    return this.#hass;
  }

  get language(): string {
    const lang = this.#hass?.language;
    return lang && has.own(TRANSLATIONS_CARD, lang) ? lang : CARD.config.language;
  }

  getMessage(code: string | null): string {
    // Tile's own wording first; ours on HA releases without the key (localize
    // returns '').
    const haText =
      code === CARD.config.entityNotFoundCode ? this.#hass?.localize?.(HA_CONTEXT.localizeKeys.entityNotFound) : null;
    if (haText) return haText;
    const msg = this.localizeGroup('card.msg');

    const [, typeName, min] = code?.match(TYPE_CODE_RE) ?? [];
    if (typeName) {
      const type = this.localizeGroup('card.msg.words.types')[typeName.toLowerCase()];
      if (msg.invalidType && type) return msg.invalidType.replace('{type}', min ? `${type} ≥ ${min}` : type);
    }

    return msg[code ?? ''] || `Unknown message code: ${code}`;
  }

  // As Tile (createEntityNotFoundWarning): HA's own text while it loads its
  // entities, null once it runs.
  get startingMessage(): string | null {
    if (this.#hass?.config?.state !== HA_CONTEXT.notRunning) return null;
    return this.#hass.localize?.(HA_CONTEXT.localizeKeys.starting) || null;
  }

  // For a badge, as wide as its text; the long one on HA releases without it.
  get shortStartingMessage(): string | null {
    const message = this.startingMessage;
    return message && (this.#hass?.localize?.(HA_CONTEXT.localizeKeys.startingShort) || message);
  }

  get numberFormat(): string {
    const userDef = this.#hass?.locale?.number_format;
    const key = `${userDef ?? ''}\u0000${this.language}`;
    return getOrCreate(numberLocaleCache, key, () => this.#resolveNumberLocale(userDef));
  }

  #resolveNumberLocale(userDef: string | undefined): string {
    const localeFromLang = (lang: string) => {
      try {
        return new Intl.NumberFormat(lang).resolvedOptions().locale;
      } catch {
        return 'en-US';
      }
    };
    const numberFormatMap: Record<string, string> = {
      ...HA_CONTEXT.numberFormat,
      system: Intl.NumberFormat().resolvedOptions().locale,
    };
    return (userDef && numberFormatMap[userDef]) || localeFromLang(this.language);
  }

  #shapeStrategy: { version: string; isNew: boolean } | null = null;

  get #version(): string | null {
    const version = this.#hass?.config?.version;
    return is.string(version) ? version : null;
  }

  // Climate has no unit_of_measurement - HA's global unit setting instead.
  get temperatureUnit(): string | null {
    const unitSystem = this.#hass?.config?.unit_system;
    return is.plainObject(unitSystem) && is.nonEmptyString(unitSystem.temperature) ? unitSystem.temperature : null;
  }

  // Read on every refresh; the version string only changes with a HA upgrade.
  get hasNewShapeStrategy(): boolean {
    const version = this.#version ?? '0.0';
    if (this.#shapeStrategy?.version !== version) {
      const [year = 0, month = 0] = version.split('.').map(Number);
      this.#shapeStrategy = { version, isNew: year > 2025 || (year === 2025 && month >= 3) };
    }
    return this.#shapeStrategy.isNew;
  }

  // The editor's labels are not in the bundle: one JSON per language sits
  // beside it (scripts/build.js), fetched the first time an editor opens. The
  // promise is the lock - seven element types opening in a row share one
  // request, and the browser cache answers the next page load.
  static readonly #editorRows = new Map<string, Promise<EditorRow | null>>();

  /**
   * Resolves once the active language's editor labels are available. English
   * needs nothing - it ships in the bundle - and a failed or timed-out fetch
   * resolves all the same, leaving that language's editor in English rather
   * than blocking it. Awaited by HACore.getConfigElement, which Home Assistant
   * awaits in turn, so no editor is ever built against a half-loaded tree.
   */
  async ensureEditorTranslations(): Promise<void> {
    const lang = this.language;
    if (editorReady.has(lang)) return;
    let row: EditorRow | null = TRANSLATIONS_EDITOR_EN;
    if (lang !== CARD.config.language) {
      row = await getOrCreate(HassProviderSingleton.#editorRows, lang, () => fetchEditorRow(lang));
      this.#log?.debug(`editor translations for ${lang}: ${row ? 'loaded' : 'unavailable, staying in English'}`);
    }
    if (editorReady.has(lang)) return;
    editorReady.add(lang);
    // Rebuilt even when the fetch failed, and even for English: what changes
    // here is that HA's own labels finally resolve.
    translationTreeCache.set(lang, buildTranslationTree(lang, this.#hass?.localize, row));
    if (this.language === lang) this.#loadTranslations(lang);
  }

  // ─── PUBLIC API METHODS ───────────────────────────────────────────────────

  // Walks the dot-path into the (dynamically-shaped) translations tree; the
  // leaf is a string, an intermediate node a sub-tree. localize() returns the
  // leaf (or the key as fallback); localizeGroup() returns a node's children.
  #resolveTranslation(key: string): unknown {
    return key.split('.').reduce<unknown>((obj, k) => (obj as Record<string, unknown>)?.[k], this.#translations);
  }

  localize(key: string): string {
    return (this.#resolveTranslation(key) ?? key) as string;
  }

  localizeGroup(key: string): Record<string, string> {
    return (this.#resolveTranslation(key) ?? {}) as Record<string, string>;
  }

  static getInstance(): HassProviderSingleton {
    return (HassProviderSingleton.#instance ??= new HassProviderSingleton());
  }

  getEntityProp<T = unknown>(entityId: string, prop: string, format = false): T {
    return (format ? this.#formatEntityProp(entityId, prop) : this.#resolveEntityProp(entityId, prop)) as T;
  }

  // state: one the entity is not in (a bound whose attribute is gone), else
  // its own.
  formatEntityStateAs(entityId: string, state?: string): string {
    const stateObj = this.getEntityStateObj(entityId);
    if (!stateObj) return this.getMessage(CARD.config.entityNotFoundCode);
    return this.#hass?.formatEntityState?.(state ? { ...stateObj, state } : stateObj) ?? '';
  }

  #resolveEntityProp(entityId: string, prop: string): unknown {
    if (prop === 'display_precision') return this.#entityEntry(entityId)?.[prop] ?? null;
    if (HassProviderSingleton.#stateProps.has(prop)) return this.getEntityStateObj(entityId)?.[prop] ?? null;
    return this.getEntityAttribute(entityId, prop);
  }

  #formatEntityProp(entityId: string, prop: string): string {
    if (HA_CONTEXT.timestampProps.has(prop))
      return this.#relativeTime(this.#resolveEntityProp(entityId, prop) as string | null);

    if (prop === 'state') return this.formatEntityStateAs(entityId);
    const stateObj = this.getEntityStateObj(entityId);

    return this.#hass?.formatEntityAttributeValue?.(stateObj, prop) ?? '';
  }

  hasEntity(entityId: string): boolean {
    return entityId in (this.#hass?.states || {});
  }

  getEntityStateObj(entityId: string): EntityState | null {
    return this.#hass?.states?.[entityId] ?? null;
  }

  #getAttributes(entityId: string): Record<string, unknown> {
    return this.getEntityStateObj(entityId)?.attributes ?? {};
  }

  getEntityAttribute<T = unknown>(entityId: string, attribute: string): T {
    return (this.#getAttributes(entityId)[attribute] ?? null) as T;
  }

  // CF5 - issue (critical) resolved - an entity without a unique_id is absent
  // from hass.entities: every registry read goes through here.
  #entityEntry(entityId: string): Record<string, unknown> | undefined {
    return this.#hass?.entities?.[entityId];
  }

  getEntityName(entityId: string): string | null {
    return (this.#entityEntry(entityId)?.name as string) ?? null;
  }

  #deviceEntry(entityId: string): DeviceRegistryEntry | undefined {
    const deviceId = this.#entityEntry(entityId)?.device_id;
    return deviceId ? this.#hass?.devices?.[deviceId as string] : undefined;
  }

  getEntityDevice(entityId: string): string | null {
    const device = this.#deviceEntry(entityId);
    // CF5 - issue (medium) resolved - a renamed device shows its new name, as
    // HA's computeDeviceNameDisplay.
    return device?.name_by_user || device?.name || null;
  }

  // Every other entity of the card's device: siblings are matched by state,
  // never by id (the Companion App's charging sensor is battery_state).
  getSameDeviceEntities(entityId: string): string[] {
    return sameDeviceEntities(this.#hass?.entities, entityId);
  }

  // Shared by getEntityArea/getEntityFloor below - an entity's own area_id,
  // falling back to its device's.
  #resolveAreaId(entityId: string): string | null {
    const entityAreaId = this.#entityEntry(entityId)?.area_id as string | undefined;
    return entityAreaId || (this.#deviceEntry(entityId)?.area_id ?? null);
  }

  getEntityArea(entityId: string): string | null {
    const areaId = this.#resolveAreaId(entityId);
    return areaId ? (this.#hass?.areas?.[areaId]?.name ?? null) : null;
  }

  getEntityFloor(entityId: string): string | null {
    const areaId = this.#resolveAreaId(entityId);
    if (!areaId) return null;
    const floorId = this.#hass?.areas?.[areaId]?.floor_id;
    return floorId ? (this.#hass?.floors?.[floorId]?.name ?? null) : null;
  }

  static getEntityDomain(entityId: unknown): string | null {
    return is.string(entityId) && entityId.includes('.') ? (entityId.split('.')[0] ?? null) : null;
  }

  isEntityAvailable(entityId: string): boolean {
    const state = this.getEntityStateObj(entityId)?.state;
    const { unavailable, unknown } = HA_CONTEXT.entity.state;
    return state !== unavailable && state !== unknown;
  }

  #relativeTime(curTime: string | null): string {
    const age = Date.now() - new Date(curTime || '').getTime();
    if (!Number.isFinite(age)) return '';
    const { value, unit } = relativeAge(age);
    const lang = this.language;
    const rtf = getOrCreate(rtfCache, lang, () => new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }));
    return rtf.format(-value, unit);
  }

  getNumericAttributes(entityId: string): Record<string, number> {
    return Object.fromEntries(
      Object.entries(this.#getAttributes(entityId))
        .filter(([, val]) => is.number(val) || is.numericString(val))
        .map(([key, val]) => [key, is.number(val) ? val : parseFloat(val as string)]),
    );
  }

  // lang is always this.language, already checked against the shipped ones.
  #loadTranslations(lang: string) {
    this.#translations = cachedTranslationTree(lang, this.#hass?.localize);
  }
}

// For a console helper run before any card of ours holds hass: the page's root
// element always does (home-assistant.ts).
const currentHass = (): HomeAssistant | null =>
  HassProviderSingleton.getInstance().hass ??
  (document.querySelector('home-assistant') as { hass?: HomeAssistant } | null)?.hass ??
  null;

export { HassProviderSingleton, buildTranslationTree, sameDeviceEntities, sidecarUrl };
export { loadEditor, editorFileReport, currentHass };
export type { HomeAssistant, EntityState };
