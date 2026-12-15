import { is } from '../../utils/common-checks.js';
import { CARD, HA_CONTEXT } from '../../utils/parameters.js';
import { EntityHelper } from '../values/entity-helper.js';

// A min/max/watermark/alert_when end: a number, an entity, or nothing (unset,
// or fed by a Jinja subscription). Decided once, from the config.
type Bound = EntityHelper | number | null;

// number (legacy) | {entity, attribute} | {jinja}
type BoundConfig = number | { entity?: string; attribute?: string; jinja?: string } | null | undefined;

function boundFrom(cfg: BoundConfig, fallback: number | null): Bound {
  const fields = is.plainObject(cfg) ? cfg : null;
  const value = fields ? (fields.jinja ? null : (fields.entity ?? fallback)) : ((cfg as number | null) ?? fallback);
  if (is.string(value)) {
    const entity = new EntityHelper();
    entity.entityId = value;
    entity.attribute = fields?.attribute ?? null;
    return entity;
  }
  return is.number(value) ? value : null;
}

const isEntityBound = (bound: Bound): bound is EntityHelper => bound instanceof EntityHelper;

function boundValue(bound: Bound): number | null {
  return isEntityBound(bound) ? bound.current : bound;
}

const isFaultState = (state: string | null): state is string => {
  const { unavailable, unknown } = HA_CONTEXT.entity.state;
  return state === unavailable || state === unknown || state === CARD.config.entityNotFound;
};

// An attribute gone (a device turned off) reads as unavailable: Tile shows no
// error for it.
const boundState = (bound: Bound): string | null => {
  if (!isEntityBound(bound)) return null;
  if (bound.attributeState === 'missing' && !isFaultState(bound.state)) return HA_CONTEXT.entity.state.unavailable;
  return bound.state;
};

// The fixed colour of a missing entity or an unreadable min/max; the
// entity's own unavailable/unknown follow Tile (ViewCore._tileColor).
const faultColor = (state: string | null): string | null => {
  if (state === HA_CONTEXT.entity.state.unavailable) return CARD.style.color.unavailable;
  return state === CARD.config.entityNotFound ? CARD.style.color.notFound : null;
};

// Only an entity can be in a fault state: a number or nothing is always usable.
const boundUsable = (bound: Bound): boolean => !isFaultState(boundState(bound));

// A bound in a fault state reads as unset: its 0 is not a value.
const usableBoundValue = (bound: Bound) => (boundUsable(bound) ? boundValue(bound) : null);

// durationUnit: the main entity's, so a duration bound reads in the same unit.
function refreshBound(bound: Bound, durationUnit: string | null = null): void {
  if (!isEntityBound(bound)) return;
  bound.durationUnit = durationUnit;
  bound.refresh();
}

export {
  boundFrom,
  boundValue,
  boundState,
  boundUsable,
  usableBoundValue,
  isFaultState,
  faultColor,
  refreshBound,
  isEntityBound,
};
export type { Bound, BoundConfig };
