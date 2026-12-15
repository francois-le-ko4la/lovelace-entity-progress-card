/*
 * EntityHelper: resolves a single entity (state, attributes, name tokens,
 * value kind) into renderable values.
 */

import { CARD, CARD_CONTEXT, HA_CONTEXT } from '../../utils/parameters.js';
import type { ValueKind } from '../../utils/ha-context.js';
import { assertDefined, has, is } from '../../utils/common-checks.js';
import { resolveDurationUnit } from '../../utils/display-defaults.js';
import { traceInstance } from '../../utils/log.js';
import { HassProviderSingleton } from '../../utils/hass-provider.js';
import { NumberFormatter } from './formatting.js';
import { domainProfile, entityProfile, isStateActive, stateColor } from './ha-state.js';
import { attributeStateOf, type AttributeState } from './attribute-state.js';
import { computeIsBatteryCharging, isWashingSensorActive } from './device-probes.js';

// The schema's `name` validator is keyed off this too: a token added here with
// no resolver below is a compile error, not a silently dropped part of a name.
type NameTokenType = 'text' | 'entity' | 'device' | 'area' | 'floor';

// One entry of the `name` config option's composition array (see
// EditorFieldsType.entityName / types.stateContent in schema.ts).
type NameToken = { type: NameTokenType; text?: string };

const KINDS_WITHOUT_HISTORY: ReadonlySet<ValueKind> = new Set(['timer', 'counter']);

// A duration (device class or time unit) converts its own state only.
const valueKindOf = (entityId: string, attribute: unknown): ValueKind => {
  const kind = entityProfile(entityId).kind;
  if (kind) return kind;
  if (is.nonEmptyString(attribute)) return 'default';
  const hass = HassProviderSingleton.getInstance();
  const isDuration =
    hass.getEntityProp(entityId, HA_CONTEXT.attributes.deviceClass) === HA_CONTEXT.deviceClasses.duration ||
    has.own(CARD.config.duration.secondsPerUnit, hass.getEntityProp(entityId, HA_CONTEXT.attributes.unit));
  return isDuration ? 'duration' : 'default';
};

// One unit of a duration's state in the card's working unit; 1 otherwise.
const durationFactorOf = (entityId: string, configUnit: string | undefined): number => {
  if (valueKindOf(entityId, null) !== 'duration') return 1;
  const unit = HassProviderSingleton.getInstance().getEntityProp<string>(entityId, HA_CONTEXT.attributes.unit);
  const target = resolveDurationUnit(configUnit);
  return is.nullish(unit) || target === null ? 1 : (NumberFormatter.convertDurationUnit(1, unit, target) ?? 1);
};

// The range an entity carries itself (input_number, number, counter), shared by
// the card's reading and the editor's min_value/max_value hint.
const ownRangeOf = (entityId: unknown): { min: unknown; max: unknown } | null => {
  const range = entityProfile(entityId).range;
  if (!range || !is.string(entityId)) return null;
  const hass = HassProviderSingleton.getInstance();
  return { min: hass.getEntityAttribute(entityId, range[0]), max: hass.getEntityAttribute(entityId, range[1]) };
};

// What an entity reads as, by value kind: a timer runs on its own clock, a
// counter or number carries its own range, anything else is one number.
type Reading =
  | { kind: 'timer'; current: number; min: number; max: number; state: string | null; startedAt: number | null }
  | { kind: 'ranged'; current: number; min: unknown; max: unknown }
  | { kind: 'scalar'; value: number };

const scalarReading = (value: number): Reading => ({ kind: 'scalar', value });

class EntityHelper {
  #hassProvider: HassProviderSingleton = HassProviderSingleton.getInstance();
  #isValid = false;
  #reading: Reading = scalarReading(0);
  #entityId: string | null = null;
  #attribute: string | null = null;
  // The configured one: #attribute also takes the domain's default
  // (brightness).
  #configAttribute: string | null = null;
  #attributeState: AttributeState = 'ok';
  #color: string | null = null;
  #subtract = false;
  #isMain = false;
  #state: string | null = null;
  #domain: string | null = null;
  #valueKind: ValueKind | null = null;
  // null: the entity's own unit.
  #durationUnit: string | null = null;
  #workingUnit: string | null = null;
  // undefined: not resolved since the last refresh.
  #defaultColor: string | null | undefined = undefined;
  #stateContent: string[] = [];
  #nameTokens: NameToken[] | null = null;
  static #refreshByKind: Record<ValueKind, (self: EntityHelper) => void> = {
    timer: (self) => self._manageTimerEntity(),
    duration: (self) => self._manageDurationEntity(),
    counter: (self) => self._manageRangedEntity(),
    number: (self) => self._manageRangedEntity(),
    default: (self) => self._manageStdEntity(),
  };

  constructor() {
    traceInstance('EntityHelper', CARD_CONTEXT.debug.instances);
  }

  // ─── PUBLIC GETTERS / SETTERS ─────────────────────────────────────────────

  set entityId(newValue: string) {
    this.#entityId = newValue;
    this.#nameTokens = null;
    this.#valueKind = null;
    this.#defaultColor = undefined;
    this.#reading = scalarReading(0);
    this.#domain = HassProviderSingleton.getEntityDomain(newValue);
    this.#isValid = this.#hassProvider.hasEntity(this.#entity);
  }

  get entityId(): string | null {
    return this.#entityId;
  }

  // A card without an entity (Template) holds an unbound helper: '' matches
  // nothing in hass, so every read answers its empty default.
  get #entity(): string {
    return this.#entityId ?? '';
  }

  set attribute(newValue: string | null) {
    this.#attribute = newValue;
    this.#configAttribute = newValue;
    this.#valueKind = null;
  }

  get attribute(): string | null {
    return this.#attribute;
  }

  // The attribute read: the configured one, else the domain's default (a
  // light's brightness).
  get attributeState(): AttributeState {
    return this.#attributeState;
  }

  set color(newValue: string | null) {
    this.#color = newValue ?? null;
  }

  get color(): string | null {
    return this.#color;
  }

  set subtract(newValue: unknown) {
    this.#subtract = Boolean(newValue);
  }

  get subtract(): boolean {
    return this.#subtract;
  }

  set isMain(newValue: unknown) {
    this.#isMain = Boolean(newValue);
  }

  get isMain(): boolean {
    return this.#isMain;
  }

  set durationUnit(newValue: string | null) {
    this.#durationUnit = newValue;
  }

  get durationUnit(): string | null {
    return this.#durationUnit;
  }

  set nameTokens(tok: unknown) {
    this.#nameTokens = is.nonEmptyArray(tok) ? (tok as NameToken[]) : null;
  }

  get nameTokens(): NameToken[] | null {
    return this.#nameTokens;
  }

  set stateContent(val: string[]) {
    this.#stateContent = val;
  }

  get stateContent(): string[] {
    return this.#stateContent;
  }

  get reading(): Reading {
    return this.#isValid ? this.#reading : scalarReading(0);
  }

  // The one number the entity stands for; null when it is not finite.
  get current(): number | null {
    const reading = this.reading;
    const current = reading.kind === 'scalar' ? reading.value : reading.current;
    return is.number(current) ? current : null;
  }

  get state(): string | null {
    return this.#state;
  }

  get isValid(): boolean {
    return this.#isValid;
  }

  // A running timer pushes no hass state each second, nor HA's render_template
  // for a now() field (#127): the local tick has to.
  get isActiveTimer(): boolean {
    return this.isTimer && this.#state === HA_CONTEXT.entity.state.active;
  }

  get isIdleTimer(): boolean {
    return this.isTimer && this.#state === HA_CONTEXT.entity.state.idle;
  }

  get isTimer(): boolean {
    return this.valueKind === 'timer';
  }

  get isDuration(): boolean {
    return this.valueKind === 'duration';
  }

  get isMissing(): boolean {
    return this.#state === CARD.config.entityNotFound;
  }

  // A same-device scan: once per hass, and only when something reads it.
  #batteryCharging: { hass: unknown; value: boolean } | null = null;

  get isBatteryCharging(): boolean {
    const { hass } = this.#hassProvider;
    if (this.#batteryCharging?.hass !== hass) {
      this.#batteryCharging = { hass, value: computeIsBatteryCharging(this.#entity) };
    }
    return this.#batteryCharging.value;
  }

  // The 'run'/'in_use' status sits on another sensor of the device, with no
  // name shared across brands.
  get isWashingMachineActive(): boolean {
    return this.isActive || isWashingSensorActive(this.#entity);
  }

  get isAvailable(): boolean {
    return this.#hassProvider.isEntityAvailable(this.#entity);
  }

  get isUsable(): boolean {
    return this.#entityId !== null && (this.isAvailable || this.isValid);
  }

  get attributes(): Record<string, number> {
    return this.#isValid && this.valueKind === 'default' ? this.#hassProvider.getNumericAttributes(this.#entity) : {};
  }

  get #percentMapping() {
    return domainProfile(this.#domain).percent;
  }

  get name(): string {
    return this.#hassProvider.getEntityProp(this.#entity, HA_CONTEXT.attributes.friendlyName);
  }

  #nameResolver(): string {
    const resolvers: Record<NameTokenType, (item: NameToken) => string | null> = {
      text: (item) => item.text ?? null,
      entity: () => this.#hassProvider.getEntityName(this.#entity),
      device: () => this.#hassProvider.getEntityDevice(this.#entity),
      area: () => this.#hassProvider.getEntityArea(this.#entity),
      floor: () => this.#hassProvider.getEntityFloor(this.#entity),
    };

    const tokens = assertDefined(this.#nameTokens, 'EntityHelper.#nameResolver() called with no tokens set');

    return tokens
      .map((item) => {
        const resolver = resolvers[item.type];
        if (!resolver) return null;
        try {
          return resolver(item);
        } catch {
          return null;
        }
      })
      .filter((v) => is.nonEmptyString(v))
      .join(' ');
  }

  get nameComposition(): string {
    return this.#nameTokens ? this.#nameResolver() : this.name;
  }

  get formatedEntityState(): string {
    return this.#hassProvider.getEntityProp(this.#entity, 'state', true);
  }

  get unit(): string | null {
    if (!this.#isValid) return null;
    if (this.valueKind === 'timer') return CARD.config.unit.flexTimer;
    if (this.valueKind === 'duration') return this.#workingUnit;
    if (this.valueKind === 'counter') return CARD.config.unit.disable;
    // Neither carries unit_of_measurement: climate uses the global unit
    // system, weather its own per-attribute `<attr>_unit` key.
    const mapping = this.#percentMapping;
    if (mapping?.unit === 'system_temperature') return this.#hassProvider.temperatureUnit;
    if (mapping?.unit === 'attribute_suffix') {
      const attr = this.#attribute || mapping.attribute;
      const unitAttr = this.#hassProvider.getEntityAttribute<unknown>(this.#entity, `${attr}_unit`);
      return is.nonEmptyString(unitAttr) ? unitAttr : null;
    }

    return this.#hassProvider.getEntityProp(this.#entity, HA_CONTEXT.attributes.unit);
  }

  get precision(): number | null {
    return this.#isValid
      ? (this.#hassProvider.getEntityProp(this.#entity, HA_CONTEXT.attributes.displayPrecision) ?? null)
      : null;
  }

  get valueKind(): ValueKind {
    this.#valueKind ??= valueKindOf(this.#entity, this.#attribute);
    return this.#valueKind;
  }

  // HA's own active/inactive split, which Tile's color follows.
  get isStateActive(): boolean {
    return this.#domain === null || isStateActive(this.#domain, String(this.#state ?? ''));
  }

  // icon_animation needs a domain with a real working state (fan spinning,
  // media playing): a battery sensor's numeric state would animate forever.
  get isActive(): boolean {
    if (!this.isUsable || this.#domain === null) return false;
    const traits = domainProfile(this.#domain);
    const state = String(this.#state ?? '').toLowerCase();
    return (
      traits.animatable === true &&
      state !== '' &&
      !traits.stillStates?.includes(state) &&
      isStateActive(this.#domain, state)
    );
  }

  // Read five times per render: resolved once per refresh.
  get defaultColor(): string | null {
    if (this.#defaultColor === undefined) {
      this.#defaultColor =
        this.#domain === null || this.#state === null
          ? null
          : stateColor(
              this.#domain,
              this.#hassProvider.getEntityProp<string>(this.#entity, HA_CONTEXT.attributes.deviceClass) ?? null,
              this.#state,
              this.#hassProvider.getEntityAttribute<unknown>(this.#entity, HA_CONTEXT.attributes.entityId),
              this.#hassProvider.getEntityAttribute<unknown>(this.#entity, HA_CONTEXT.attributes.rgbColor),
            );
    }
    return this.#defaultColor;
  }

  get stateContentToString(): string {
    // Two exceptions, and everything else - 'state' included - read as a
    // plain property. The registry lookups are the only ones that can answer
    // null and need a blank of their own.
    const results = this.#stateContent.map((attr) => {
      if (attr === 'device_name') return this.#hassProvider.getEntityDevice(this.#entity) ?? '';
      if (attr === 'area_name') return this.#hassProvider.getEntityArea(this.#entity) ?? '';
      return this.#hassProvider.getEntityProp(this.#entity, attr, true);
    });

    // An unavailable entity loses its attributes: their blank is dropped.
    return results.filter(Boolean).join(CARD.config.separator);
  }

  // ─── PUBLIC API METHODS ───────────────────────────────────────────────────

  refresh() {
    if (this.#entityId === null) return;
    this.#defaultColor = undefined;
    this.#isValid = this.#hassProvider.hasEntity(this.#entity);
    this.#attributeState = 'ok';

    if (!this.#isValid) {
      this.#state = CARD.config.entityNotFound;
      return;
    }

    const defaultAttribute = this.valueKind === 'default' ? (this.#percentMapping?.attribute ?? null) : null;
    const readAttribute = this.#configAttribute ?? defaultAttribute;
    if (readAttribute)
      this.#attributeState = attributeStateOf(this.#hassProvider.getEntityAttribute(this.#entity, readAttribute));

    if (this.#attribute)
      // CF5 - issue (major) resolved - getEntityAttribute returns null, never
      // undefined: an invalid attribute produced NaN.
      this.#isValid = this.#hassProvider.getEntityAttribute(this.#entity, this.#attribute) !== null;

    this.#state = this.#hassProvider.getEntityProp(this.#entity, 'state');
    if (!this.isValid || !this.isAvailable) return;

    EntityHelper.#refreshByKind[this.valueKind](this);
  }

  // ─── PRIVATE METHODS ──────────────────────────────────────────────────────

  _manageStdEntity() {
    const mapping = this.#percentMapping;
    this.#attribute = this.#attribute || (mapping?.attribute ?? null);
    if (!this.#attribute) {
      this.#reading = scalarReading(parseFloat(this.#state as string) || 0);
      return;
    }

    const attrValue = this.#hassProvider.getEntityAttribute(this.#entity, this.#attribute);

    if (is.numericString(attrValue) || is.number(attrValue)) {
      let value = parseFloat(String(attrValue));
      // Only the domain's own default attribute carries the declared scale -
      // any other attribute the user picks is read as-is.
      if (mapping?.scale && this.#attribute === mapping.attribute) {
        value = (100 * value) / mapping.scale;
      }
      this.#reading = scalarReading(value);
    } else {
      this.#reading = scalarReading(0);
      this.#isValid = false;
    }
  }

  _manageTimerEntity() {
    let duration: number;
    let elapsed: number;
    let startedAt: number | null = null;
    switch (this.#state) {
      case HA_CONTEXT.entity.state.idle: {
        // No timer running: the [0, 100] placeholder, pre-multiplied so the
        // shared msFactor division keeps it (a watermark read [0, 0.1]).
        elapsed = CARD.config.value.min * CARD.config.msFactor;
        duration = CARD.config.value.max * CARD.config.msFactor;
        break;
      }
      case HA_CONTEXT.entity.state.active: {
        const finished_at = new Date(
          this.#hassProvider.getEntityProp(this.#entity, HA_CONTEXT.attributes.timer.finishesAt),
        ).getTime();
        duration = NumberFormatter.convertDuration(
          this.#hassProvider.getEntityProp(this.#entity, HA_CONTEXT.attributes.timer.duration),
        );
        startedAt = finished_at - duration;
        elapsed = Date.now() - startedAt;
        break;
      }
      case HA_CONTEXT.entity.state.paused: {
        const remaining = NumberFormatter.convertDuration(
          this.#hassProvider.getEntityProp(this.#entity, HA_CONTEXT.attributes.timer.remaining),
        );
        duration = NumberFormatter.convertDuration(
          this.#hassProvider.getEntityProp(this.#entity, HA_CONTEXT.attributes.timer.duration),
        );
        elapsed = duration - remaining;
        break;
      }
      default:
        throw new Error('Timer entity - Unknown case');
    }
    this.#reading = {
      kind: 'timer',
      current: elapsed / CARD.config.msFactor,
      min: CARD.config.value.min,
      max: duration / CARD.config.msFactor,
      state: this.#state,
      startedAt,
    };
  }

  _manageRangedEntity() {
    const { min, max } = assertDefined(ownRangeOf(this.#entity), `EntityHelper: no range for '${this.#domain}'`);
    // #150: an explicit attribute replaces the state, never the own range.
    const raw = this.#attribute ? this.#hassProvider.getEntityAttribute(this.#entity, this.#attribute) : this.#state;
    const current = is.numericString(raw) || is.number(raw) ? parseFloat(String(raw)) : NaN;
    if (Number.isNaN(current)) this.#isValid = false;
    this.#reading = { kind: 'ranged', current: Number.isNaN(current) ? 0 : current, min, max };
  }

  _manageDurationEntity() {
    const unit = this.#hassProvider.getEntityProp<string>(this.#entity, HA_CONTEXT.attributes.unit);
    const value = parseFloat(this.#state as string);
    // CF5 - issue (critical) resolved - getEntityProp returns null, never
    // undefined: a missing unit crashed durationToSeconds.
    const target = is.nullish(unit) ? null : (this.#durationUnit ?? unit);
    const converted = target === null ? null : NumberFormatter.convertDurationUnit(value, unit, target);
    this.#workingUnit = converted === null ? null : target;
    this.#reading = scalarReading(converted ?? 0);
    this.#isValid = converted !== null;
  }
}

// The one rule for a usable numeric history (no attribute, timer or counter):
// the card fetches by it, the editor offers peak_marker by it.
const hasUsableHistory = (entity: unknown, attribute?: unknown): entity is string =>
  is.nonEmptyString(entity) &&
  !is.nonEmptyString(attribute) &&
  !KINDS_WITHOUT_HISTORY.has(valueKindOf(entity, attribute));

export { EntityHelper, durationFactorOf, hasUsableHistory, ownRangeOf };
export type { Reading, NameTokenType };
