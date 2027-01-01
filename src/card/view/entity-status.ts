import { HA_CONTEXT, CARD } from '../../utils/parameters.js';
import type { Config } from '../../utils/types.js';
import { is } from '../../utils/common-checks.js';
import { HassProviderSingleton } from '../../utils/hass-provider.js';
import { jinjaOf } from '../config/schema.js';
import type { EntityHelper } from '../values/entity-helper.js';
import { boundState, isEntityBound, isFaultState, type Bound } from './bound-value.js';
import type { JinjaState } from './jinja-state.js';

type RangeRole = 'max_value' | 'min_value';

// `jinja`: a failed Jinja field's message ('' if none); absent for an entity.
type EntityFault = { role: 'entity' | RangeRole; state: string; jinja?: string };

type EntityStatusDeps = {
  config: () => Config;
  reading: () => EntityHelper;
  bound: (role: RangeRole) => Bound;
  hasListedValue: () => boolean;
  jinjaState: JinjaState;
};

// Whether the bar can be drawn, and who to blame when it cannot.
export class EntityStatus {
  readonly #deps: EntityStatusDeps;

  constructor(deps: EntityStatusDeps) {
    this.#deps = deps;
  }

  // The entities the bar cannot be drawn without, blamed in this order. The
  // watermark and alert_when ones only lose their own mark or alert.
  get fault(): EntityFault | null {
    const reading = this.#deps.reading();
    const own = reading.state;
    if (isFaultState(own)) return { role: 'entity', state: own };
    const range = this.#faultyRange('max_value') ?? this.#faultyRange('min_value');
    if (range) return range;
    // As Tile: an attribute gone (a device turned off) shows the entity's
    // state, no error. In a bar_stack, it only leaves the total, as any other.
    return is.nonEmptyString(this.#deps.config().attribute) &&
      reading.attributeState === 'missing' &&
      !this.#deps.hasListedValue()
      ? { role: 'entity', state: own ?? HA_CONTEXT.entity.state.unknown }
      : null;
  }

  // A timer runs on its own range: its min_value/max_value are not read.
  #faultyRange(role: RangeRole): EntityFault | null {
    if (this.#deps.reading().isTimer) return null;
    const state = boundState(this.#deps.bound(role));
    if (isFaultState(state)) return { role, state };
    const jinja = this.#deps.jinjaState.failure(role);
    return jinja === null ? null : { role, state: HA_CONTEXT.entity.state.unavailable, jinja };
  }

  // The range is Jinja and HA has not answered yet: the card waits.
  get isRangePending(): boolean {
    if (this.#deps.reading().isTimer) return false;
    const { jinjaState } = this.#deps;
    const { min_value: min, max_value: max } = this.#deps.config();
    return (
      (is.nonEmptyString(jinjaOf(max)) && jinjaState.maxValue === null && jinjaState.failure('max_value') === null) ||
      (is.nonEmptyString(jinjaOf(min)) && jinjaState.minValue === null && jinjaState.failure('min_value') === null)
    );
  }

  get isUnknown(): boolean {
    return this.fault?.state === HA_CONTEXT.entity.state.unknown;
  }

  get isUnavailable(): boolean {
    return this.fault?.state === HA_CONTEXT.entity.state.unavailable;
  }

  get isNotFound(): boolean {
    return this.fault?.state === CARD.config.entityNotFound;
  }

  get isAvailable(): boolean {
    return this.#deps.reading().isUsable && this.fault === null && !this.isRangePending;
  }

  // The entity's own unknown/unavailable is an HA state, not an error: it is
  // shown as state_content, as Tile does (#154). Not found stays an error.
  get isOwnHaState(): boolean {
    return this.fault?.role === 'entity' && !this.isMissing;
  }

  get isMissing(): boolean {
    return this.#deps.reading().isMissing;
  }

  // The state the card shows in place of its value, naming a bound's entity.
  label({ role, state, jinja }: EntityFault): string | null {
    if (jinja !== undefined) return `${role} · JINJA ${jinja || 'unavailable'}`;
    if (role === 'entity') return this.#deps.reading().formatedEntityState;
    const bound = this.#deps.bound(role);
    if (!isEntityBound(bound)) return state;
    const shown = HassProviderSingleton.getInstance().formatEntityStateAs(bound.entityId ?? '', state);
    return `${bound.name || bound.entityId} · ${shown || state}`;
  }
}

export type { EntityFault };
